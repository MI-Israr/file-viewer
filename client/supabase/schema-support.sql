-- =====================================================================
-- FileViewerHub - support assistant, tickets and admin roles
-- =====================================================================
-- Run after schema.sql. Re-runnable.
--
-- Retention model (deliberate, and different per audience):
--  * Anonymous visitors: their conversation never reaches this database.
--    It lives in their own browser (IndexedDB) and is never uploaded.
--  * Signed-in users: the conversation is stored so it survives a reload and
--    so an admin can see what the assistant already tried on a ticket. Purged
--    after 90 days by purge_old_support_chats().
-- =====================================================================

-- ---------------------------------------------------------------------
-- Admin roles
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists role text not null default 'user';

do $block$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('user', 'admin'));
  end if;
end
$block$;

/*
 * Is the caller an admin?
 *
 * security definer so it can read profiles from inside another table's
 * policy without that policy needing its own access to profiles. Kept
 * minimal and with a pinned search_path because it is used in policies.
 *
 * Note: the application ALSO honours an ADMIN_EMAILS environment allowlist as
 * a bootstrap and break-glass path. The database cannot see that list, so
 * admin API routes verify the caller in application code and then read
 * through the service role. This function is what protects direct table
 * access from the browser.
 */
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $func$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$func$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Admins may read every profile, for the user-management screen.
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
  for select using (public.is_admin());

-- A user must never be able to promote themselves. The existing
-- profiles_update_own policy allows updating own row, so role changes are
-- blocked with a trigger rather than a policy (policies cannot compare to
-- the previous row value).
create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $func$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'role can only be changed by an admin';
  end if;
  return new;
end;
$func$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.prevent_self_role_change();

-- ---------------------------------------------------------------------
-- support_chats  (signed-in users only, by design)
-- ---------------------------------------------------------------------
create table if not exists public.support_chats (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  -- The transcript. Attachments are never stored: an image arrives as a
  -- multi-megabyte data URI, so it is recorded as a count instead.
  messages    jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists support_chats_user_idx
  on public.support_chats (user_id, created_at desc);

-- Supports the retention purge.
create index if not exists support_chats_updated_idx
  on public.support_chats (updated_at);

alter table public.support_chats enable row level security;

drop policy if exists "support_chats_own" on public.support_chats;
create policy "support_chats_own" on public.support_chats
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "support_chats_select_admin" on public.support_chats;
create policy "support_chats_select_admin" on public.support_chats
  for select using (public.is_admin());

drop trigger if exists support_chats_touch on public.support_chats;
create trigger support_chats_touch
  before update on public.support_chats
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- support_tickets
-- ---------------------------------------------------------------------
-- user_id is nullable because a visitor with no account can raise one, and
-- email is required so there is always some way to reply.
create table if not exists public.support_tickets (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid null references auth.users (id) on delete set null,

  -- A per-ticket secret so an anonymous visitor can still receive the reply.
  -- The widget keeps it in localStorage; knowing it is the only authority
  -- needed, which is why it is random and never appears in a URL.
  access_key            text null,

  email                 text not null,
  name                  text null,
  subject               text not null,
  message               text not null,

  -- Snapshot of the chat when the ticket was raised, so an admin can see
  -- what the assistant already tried. Text only.
  transcript            jsonb not null default '[]'::jsonb,
  page_url              text null,
  account_summary       text null,
  -- Browser/OS, for reproducing viewer problems.
  user_agent            text null,

  status                text not null default 'open'
                          check (status in ('open', 'in_progress', 'waiting', 'resolved')),
  replies               jsonb not null default '[]'::jsonb,
  internal_note         text null,
  unread_for_customer   integer not null default 0,

  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- The admin queue is "open tickets, newest first".
create index if not exists support_tickets_status_idx
  on public.support_tickets (status, created_at desc);

-- The widget asks "any replies for me?" on open.
create index if not exists support_tickets_user_idx
  on public.support_tickets (user_id, created_at desc);

create index if not exists support_tickets_access_key_idx
  on public.support_tickets (access_key) where access_key is not null;

alter table public.support_tickets enable row level security;

-- A signed-in user sees their own tickets and may add a reply.
drop policy if exists "support_tickets_select_own" on public.support_tickets;
create policy "support_tickets_select_own" on public.support_tickets
  for select using (auth.uid() = user_id);

-- Anonymous tickets are never readable from the browser: they are reached
-- only through the server, which checks the access key. Creation likewise
-- goes through the server so rate limits and validation apply.
drop policy if exists "support_tickets_admin_all" on public.support_tickets;
create policy "support_tickets_admin_all" on public.support_tickets
  for all using (public.is_admin()) with check (public.is_admin());

drop trigger if exists support_tickets_touch on public.support_tickets;
create trigger support_tickets_touch
  before update on public.support_tickets
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Retention: purge stored transcripts after 90 days
-- ---------------------------------------------------------------------
-- Called by the /api/support/purge route (protected by CRON_SECRET) so the
-- deployment does not need pg_cron. Ticket transcripts are left alone: a
-- ticket is a support record, and its own lifecycle is the admin's.
create or replace function public.purge_old_support_chats(p_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $func$
declare
  removed integer;
begin
  delete from public.support_chats
  where updated_at < now() - (p_days || ' days')::interval;
  get diagnostics removed = row_count;
  return removed;
end;
$func$;

revoke all on function public.purge_old_support_chats(integer) from public;

-- ---------------------------------------------------------------------
-- Admin analytics helpers
-- ---------------------------------------------------------------------
-- Counts for the dashboard overview. security definer because an admin needs
-- aggregates across all users, and the caller is checked by is_admin().
create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $func$
declare
  result json;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  select json_build_object(
    'users_total',        (select count(*) from auth.users),
    'users_today',        (select count(*) from auth.users where created_at > now() - interval '1 day'),
    'users_7d',           (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d',          (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'files_opened',       (select count(*) from public.file_records),
    'files_saved',        (select count(*) from public.file_records where is_saved),
    'files_uploaded',     (select count(*) from public.file_records where storage_path is not null),
    'storage_bytes',      (select coalesce(sum(size_bytes), 0) from public.file_records where storage_path is not null),
    'shares_active',      (select count(*) from public.file_records where share_visibility <> 'private'),
    'embeds_active',      (select count(*) from public.file_records where embed_enabled),
    'embed_views',        (select coalesce(sum(view_count), 0) from public.file_records),
    'tickets_open',       (select count(*) from public.support_tickets where status <> 'resolved'),
    'tickets_total',      (select count(*) from public.support_tickets),
    'chats_stored',       (select count(*) from public.support_chats)
  ) into result;

  return result;
end;
$func$;

revoke all on function public.admin_overview() from public;
grant execute on function public.admin_overview() to authenticated;

-- Viewer popularity, from recorded history. Signed-in users only, which is
-- what file_records covers; anonymous usage needs the events pipeline.
create or replace function public.admin_top_viewers(p_limit integer default 20)
returns table (viewer_id text, viewer_slug text, opens bigint, saves bigint)
language plpgsql
stable
security definer
set search_path = public
as $func$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  return query
  select fr.viewer_id,
         min(fr.viewer_slug) as viewer_slug,
         count(*) as opens,
         count(*) filter (where fr.is_saved) as saves
  from public.file_records fr
  group by fr.viewer_id
  order by count(*) desc
  limit p_limit;
end;
$func$;

revoke all on function public.admin_top_viewers(integer) from public;
grant execute on function public.admin_top_viewers(integer) to authenticated;
