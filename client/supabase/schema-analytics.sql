-- =====================================================================
-- FileViewerHub - requested file formats, auth stats, health
-- =====================================================================
-- Run after schema.sql and schema-support.sql. Re-runnable.
--
-- This is NOT the general events pipeline. It is the one signal worth
-- capturing before that exists, because it answers a question nothing else
-- can: which viewer should be built next.
--
-- Privacy shape, chosen deliberately:
--   * Extension and a coarse size bucket only.
--   * No filename. No user id. No IP address. No session.
-- The aggregate is just as useful for deciding what to build, and there is
-- nothing here that could identify a visitor or their file. That keeps the
-- promise in the privacy policy intact for anonymous visitors, who are the
-- majority of the people this records.
-- =====================================================================

create table if not exists public.format_requests (
  id          bigserial primary key,
  -- Lowercased, letters and digits only, max 12 chars. Enforced by the API.
  extension   text not null,
  -- Coarse: "under 1MB", "1-10MB", "10-100MB", "over 100MB", "unknown".
  size_bucket text,
  -- Where the visitor hit the wall: 'chat', 'dropzone', or 'nav'.
  source      text not null default 'unknown',
  created_at  timestamptz not null default now()
);

create index if not exists format_requests_extension_idx
  on public.format_requests (extension);

create index if not exists format_requests_created_idx
  on public.format_requests (created_at desc);

alter table public.format_requests enable row level security;

-- Nobody reads this from the browser. Writes go through the API (which rate
-- limits and validates), reads go through the admin aggregate below. No
-- policy is granted to anon or authenticated on purpose.
drop policy if exists "format_requests_admin_read" on public.format_requests;
create policy "format_requests_admin_read" on public.format_requests
  for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- Which formats are people actually asking for?
-- ---------------------------------------------------------------------
create or replace function public.admin_requested_formats(
  p_days  integer default 90,
  p_limit integer default 40
)
returns table (
  extension    text,
  requests     bigint,
  last_seen    timestamptz,
  from_chat    bigint,
  from_dropzone bigint
)
language plpgsql
stable
security definer
set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then
    raise exception 'admin only';
  end if;

  return query
  select fr.extension,
         count(*) as requests,
         max(fr.created_at) as last_seen,
         count(*) filter (where fr.source = 'chat') as from_chat,
         count(*) filter (where fr.source in ('dropzone', 'nav')) as from_dropzone
  from public.format_requests fr
  where fr.created_at > now() - (p_days || ' days')::interval
  group by fr.extension
  order by count(*) desc, max(fr.created_at) desc
  limit p_limit;
end;
$func$;

revoke all on function public.admin_requested_formats(integer, integer) from public;
grant execute on function public.admin_requested_formats(integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Authentication breakdown
-- ---------------------------------------------------------------------
-- auth.users is not exposed over PostgREST, so the provider split has to be
-- aggregated here rather than in application code over a paged user list.
create or replace function public.admin_auth_stats()
returns json
language plpgsql
stable
security definer
set search_path = public
as $func$
declare
  result json;
begin
  if not public.is_admin_or_service() then
    raise exception 'admin only';
  end if;

  select json_build_object(
    'by_provider', (
      select coalesce(json_agg(row_to_json(p)), '[]'::json) from (
        select coalesce(u.raw_app_meta_data ->> 'provider', 'email') as provider,
               count(*) as users
        from auth.users u
        group by coalesce(u.raw_app_meta_data ->> 'provider', 'email')
        order by count(*) desc
      ) p
    ),
    'confirmed',      (select count(*) from auth.users where email_confirmed_at is not null),
    'unconfirmed',    (select count(*) from auth.users where email_confirmed_at is null),
    -- "Ever signed in" separates a real account from an abandoned signup.
    'ever_signed_in', (select count(*) from auth.users where last_sign_in_at is not null),
    'active_7d',      (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'active_30d',     (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'admins',         (select count(*) from public.profiles where role = 'admin')
  ) into result;

  return result;
end;
$func$;

revoke all on function public.admin_auth_stats() from public;
grant execute on function public.admin_auth_stats() to authenticated;

-- ---------------------------------------------------------------------
-- Most-embedded viewers
-- ---------------------------------------------------------------------
-- Cheap to add here because file_records already carries embed_enabled and
-- view_count; it was listed as missing only for want of a query.
create or replace function public.admin_embed_stats(p_limit integer default 15)
returns table (
  viewer_id  text,
  embeds     bigint,
  views      bigint,
  shares     bigint
)
language plpgsql
stable
security definer
set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then
    raise exception 'admin only';
  end if;

  return query
  select fr.viewer_id,
         count(*) filter (where fr.embed_enabled) as embeds,
         coalesce(sum(fr.view_count), 0)::bigint as views,
         count(*) filter (where fr.share_visibility <> 'private') as shares
  from public.file_records fr
  where fr.embed_enabled or fr.share_visibility <> 'private'
  group by fr.viewer_id
  order by coalesce(sum(fr.view_count), 0) desc, count(*) desc
  limit p_limit;
end;
$func$;

revoke all on function public.admin_embed_stats(integer) from public;
grant execute on function public.admin_embed_stats(integer) to authenticated;
