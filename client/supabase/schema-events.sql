-- =====================================================================
-- FileViewerHub - the events pipeline
-- =====================================================================
-- Run after schema.sql, schema-support.sql and schema-analytics.sql.
-- Re-runnable.
--
-- This is the foundation the rest of the admin dashboard was blocked on.
-- Until now, usage telemetry went to GA4 and errors went to Sentry, neither
-- of which can be joined against our own tables. Everything here is ours and
-- queryable.
--
-- ---------------------------------------------------------------------
-- Privacy shape, chosen deliberately and worth reading before extending
-- ---------------------------------------------------------------------
--  * NEVER stored: filenames, file contents, file paths, IP addresses, raw
--    parser error strings. The API strips or rejects all of these.
--  * session_id is a random value held in sessionStorage. It dies when the
--    tab closes, is not a cookie, and cannot link two visits. It exists so
--    the conversion funnel and "how many people, not how many events" can be
--    answered at all. It is not a persistent visitor id and must not become
--    one.
--  * user_id is attached only for signed-in users, who have already been
--    told their file history is recorded.
--  * search terms ARE stored, because "what are people looking for that we
--    do not have" is the single most useful question here. They are
--    truncated and lowercased. This is the one field a visitor could type
--    something personal into, so it is disclosed in the privacy policy.
--  * Browser and OS are coarse families ("Firefox", "Windows"), derived
--    server-side. No full user-agent string is kept.
-- =====================================================================

create table if not exists public.events (
  id          bigserial primary key,

  -- Allowlisted by the API; an unknown name is rejected, so this column
  -- cannot become a dumping ground.
  name        text not null,

  -- Tab-scoped random value. Null when the browser blocked sessionStorage.
  session_id  text,
  user_id     uuid references auth.users (id) on delete set null,

  viewer_id   text,
  -- Pathname only. Query strings and hashes are stripped by the API.
  route       text,

  extension   text,
  size_bucket text,

  -- For errors: our own error code and pipeline phase, never a raw message.
  error_code  text,
  phase       text,

  duration_ms integer,

  -- Where an interaction came from: "nav", "home", "megamenu", "toolbox",
  -- "search", "blog".
  source      text,
  -- Bounded free text: a search term, or a blog slug.
  label       text,
  -- Result count for a search, so zero-result searches are findable.
  value       integer,

  browser     text,
  os          text,
  device      text,

  created_at  timestamptz not null default now()
);

create index if not exists events_name_created_idx
  on public.events (name, created_at desc);

create index if not exists events_viewer_created_idx
  on public.events (viewer_id, created_at desc) where viewer_id is not null;

create index if not exists events_created_idx
  on public.events (created_at desc);

create index if not exists events_session_idx
  on public.events (session_id) where session_id is not null;

alter table public.events enable row level security;

-- Writes happen through the API with the service role, which validates and
-- rate limits. Nothing is readable or writable from the browser.
drop policy if exists "events_admin_read" on public.events;
create policy "events_admin_read" on public.events
  for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- Retention
-- ---------------------------------------------------------------------
-- Aggregates stay useful for a year; individual rows do not need to. Called
-- by the same cron endpoint that purges chat transcripts.
create or replace function public.purge_old_events(p_days integer default 180)
returns integer
language plpgsql
security definer
set search_path = public
as $func$
declare
  removed integer;
begin
  delete from public.events
  where created_at < now() - (p_days || ' days')::interval;
  get diagnostics removed = row_count;
  return removed;
end;
$func$;

revoke all on function public.purge_old_events(integer) from public;

-- ---------------------------------------------------------------------
-- Viewer analytics, for ALL visitors
-- ---------------------------------------------------------------------
-- The figure the dashboard could not show before: usage by everyone, not
-- just the signed-in minority that file_records covers.
create or replace function public.admin_viewer_stats(
  p_days  integer default 30,
  p_limit integer default 40
)
returns table (
  viewer_id     text,
  opens         bigint,
  successes     bigint,
  failures      bigint,
  success_rate  numeric,
  avg_ms        integer,
  p95_ms        integer,
  sessions      bigint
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
  select e.viewer_id,
         count(*) filter (where e.name = 'viewer_open')          as opens,
         count(*) filter (where e.name = 'parse_success')         as successes,
         count(*) filter (where e.name = 'parse_error')           as failures,
         -- Null rather than zero when nothing was attempted, so the UI can
         -- show a dash instead of implying a 0% success rate.
         case
           when count(*) filter (where e.name in ('parse_success', 'parse_error')) = 0
             then null
           else round(
             100.0 * count(*) filter (where e.name = 'parse_success')
             / count(*) filter (where e.name in ('parse_success', 'parse_error')),
             1)
         end                                                      as success_rate,
         avg(e.duration_ms) filter (where e.name = 'parse_success')::integer as avg_ms,
         percentile_disc(0.95) within group (order by e.duration_ms)
           filter (where e.name = 'parse_success' and e.duration_ms is not null)::integer as p95_ms,
         count(distinct e.session_id)                             as sessions
  from public.events e
  where e.viewer_id is not null
    and e.created_at > now() - (p_days || ' days')::interval
  group by e.viewer_id
  order by count(*) filter (where e.name = 'viewer_open') desc, count(*) desc
  limit p_limit;
end;
$func$;

revoke all on function public.admin_viewer_stats(integer, integer) from public;
grant execute on function public.admin_viewer_stats(integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Error log, grouped
-- ---------------------------------------------------------------------
-- Grouped rather than a raw feed: 400 copies of one broken viewer is one
-- problem, and a list of 400 rows hides that.
create or replace function public.admin_error_log(
  p_days  integer default 30,
  p_limit integer default 60
)
returns table (
  viewer_id   text,
  error_code  text,
  phase       text,
  occurrences bigint,
  sessions    bigint,
  browsers    text,
  extensions  text,
  first_seen  timestamptz,
  last_seen   timestamptz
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
  select e.viewer_id,
         coalesce(e.error_code, 'unknown') as error_code,
         coalesce(e.phase, 'unknown')      as phase,
         count(*)                          as occurrences,
         count(distinct e.session_id)      as sessions,
         -- Which browsers it happens in is usually the whole diagnosis.
         (select string_agg(distinct coalesce(b.browser, 'unknown'), ', ')
            from public.events b
           where b.name = 'parse_error'
             and b.viewer_id = e.viewer_id
             and coalesce(b.error_code, 'unknown') = coalesce(e.error_code, 'unknown')
             and b.created_at > now() - (p_days || ' days')::interval
         ) as browsers,
         (select string_agg(distinct coalesce(x.extension, 'unknown'), ', ')
            from public.events x
           where x.name = 'parse_error'
             and x.viewer_id = e.viewer_id
             and coalesce(x.error_code, 'unknown') = coalesce(e.error_code, 'unknown')
             and x.created_at > now() - (p_days || ' days')::interval
         ) as extensions,
         min(e.created_at) as first_seen,
         max(e.created_at) as last_seen
  from public.events e
  where e.name = 'parse_error'
    and e.created_at > now() - (p_days || ' days')::interval
  group by e.viewer_id, coalesce(e.error_code, 'unknown'), coalesce(e.phase, 'unknown')
  order by count(*) desc
  limit p_limit;
end;
$func$;

revoke all on function public.admin_error_log(integer, integer) from public;
grant execute on function public.admin_error_log(integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Clicks, searches, blogs, browsers
-- ---------------------------------------------------------------------
create or replace function public.admin_click_stats(p_days integer default 30)
returns table (source text, viewer_id text, clicks bigint)
language plpgsql stable security definer set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;
  return query
  select coalesce(e.source, 'unknown'), e.viewer_id, count(*)
  from public.events e
  where e.name = 'viewer_click'
    and e.created_at > now() - (p_days || ' days')::interval
  group by coalesce(e.source, 'unknown'), e.viewer_id
  order by count(*) desc
  limit 100;
end;
$func$;

revoke all on function public.admin_click_stats(integer) from public;
grant execute on function public.admin_click_stats(integer) to authenticated;

create or replace function public.admin_search_stats(p_days integer default 30)
returns table (term text, searches bigint, zero_results bigint, last_seen timestamptz)
language plpgsql stable security definer set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;
  return query
  select e.label,
         count(*),
         -- A search that found nothing is a content or viewer gap.
         count(*) filter (where coalesce(e.value, 0) = 0),
         max(e.created_at)
  from public.events e
  where e.name = 'search' and e.label is not null
    and e.created_at > now() - (p_days || ' days')::interval
  group by e.label
  order by count(*) desc
  limit 100;
end;
$func$;

revoke all on function public.admin_search_stats(integer) from public;
grant execute on function public.admin_search_stats(integer) to authenticated;

create or replace function public.admin_blog_stats(p_days integer default 30)
returns table (slug text, reads bigint, sessions bigint, viewer_clicks bigint)
language plpgsql stable security definer set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;
  return query
  select e.label,
         count(*) filter (where e.name = 'blog_read'),
         count(distinct e.session_id) filter (where e.name = 'blog_read'),
         -- Clicks from an article through to a viewer: does the blog convert?
         count(*) filter (where e.name = 'viewer_click' and e.source = 'blog')
  from public.events e
  where e.label is not null
    and e.name in ('blog_read', 'viewer_click')
    and e.created_at > now() - (p_days || ' days')::interval
  group by e.label
  having count(*) filter (where e.name = 'blog_read') > 0
  order by count(*) filter (where e.name = 'blog_read') desc
  limit 100;
end;
$func$;

revoke all on function public.admin_blog_stats(integer) from public;
grant execute on function public.admin_blog_stats(integer) to authenticated;

create or replace function public.admin_browser_stats(p_days integer default 30)
returns table (
  browser  text,
  os       text,
  device   text,
  sessions bigint,
  errors   bigint,
  error_rate numeric
)
language plpgsql stable security definer set search_path = public
as $func$
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;
  return query
  select coalesce(e.browser, 'unknown'),
         coalesce(e.os, 'unknown'),
         coalesce(e.device, 'unknown'),
         count(distinct e.session_id),
         count(*) filter (where e.name = 'parse_error'),
         case
           when count(*) filter (where e.name in ('parse_success', 'parse_error')) = 0
             then null
           else round(
             100.0 * count(*) filter (where e.name = 'parse_error')
             / count(*) filter (where e.name in ('parse_success', 'parse_error')),
             1)
         end
  from public.events e
  where e.created_at > now() - (p_days || ' days')::interval
  group by coalesce(e.browser, 'unknown'), coalesce(e.os, 'unknown'), coalesce(e.device, 'unknown')
  order by count(distinct e.session_id) desc
  limit 40;
end;
$func$;

revoke all on function public.admin_browser_stats(integer) from public;
grant execute on function public.admin_browser_stats(integer) to authenticated;

-- ---------------------------------------------------------------------
-- Conversion funnel
-- ---------------------------------------------------------------------
-- Counted in sessions, not events: "how many people got this far".
create or replace function public.admin_funnel(p_days integer default 30)
returns json
language plpgsql stable security definer set search_path = public
as $func$
declare
  result json;
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;

  select json_build_object(
    'sessions',       count(distinct session_id),
    'opened_viewer',  count(distinct session_id) filter (where name = 'viewer_open'),
    'parsed_ok',      count(distinct session_id) filter (where name = 'parse_success'),
    'signed_in',      count(distinct session_id) filter (where user_id is not null),
    'saved_file',     count(distinct session_id) filter (where name = 'file_saved'),
    'shared_file',    count(distinct session_id) filter (where name = 'file_shared')
  ) into result
  from public.events
  where session_id is not null
    and created_at > now() - (p_days || ' days')::interval;

  return result;
end;
$func$;

revoke all on function public.admin_funnel(integer) from public;
grant execute on function public.admin_funnel(integer) to authenticated;
