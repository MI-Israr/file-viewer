-- =====================================================================
-- FileViewerHub - accounts, file history and sharing
-- =====================================================================
-- Run this once against your Supabase project (SQL Editor, or
-- `supabase db push`). It is written to be re-runnable.
--
-- Design notes
--  * A row in public.file_records is created for every file a signed-in
--    user opens (subject to profiles.keep_history). It stores METADATA
--    ONLY by default - never file contents.
--  * storage_path is non-null only when the user explicitly opted in to
--    uploading that file to their account.
--  * Sharing/embedding is opt-in per file and off by default.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  avatar_url    text,
  -- When false, no history rows are written for this user at all.
  keep_history  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Create a profile row automatically for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $func$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$func$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- file_records
-- ---------------------------------------------------------------------
create table if not exists public.file_records (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,

  -- Identity of the opened file (metadata only).
  filename            text not null,
  extension           text,
  mime_type           text,
  size_bytes          bigint not null default 0,
  viewer_id           text not null,
  viewer_slug         text not null,

  -- "Saved" = the user pinned it. Independent of where the bytes live.
  is_saved            boolean not null default false,

  -- Browser-local copy (IndexedDB). Present on the saving device only.
  local_key           text,

  -- Opt-in server copy. Null means the bytes never left the browser.
  storage_path        text,
  uploaded_at         timestamptz,

  -- Sharing / embedding (opt-in, off by default).
  share_token         text unique,
  share_visibility    text not null default 'private'
                        check (share_visibility in ('private', 'unlisted', 'public')),
  share_password_hash text,
  embed_enabled       boolean not null default false,
  share_expires_at    timestamptz,
  view_count          integer not null default 0,

  viewed_at           timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists file_records_user_viewed_idx
  on public.file_records (user_id, viewed_at desc);

create index if not exists file_records_user_saved_idx
  on public.file_records (user_id, is_saved, viewed_at desc);

create index if not exists file_records_share_token_idx
  on public.file_records (share_token) where share_token is not null;

alter table public.file_records enable row level security;

drop policy if exists "file_records_select_own" on public.file_records;
create policy "file_records_select_own" on public.file_records
  for select using (auth.uid() = user_id);

drop policy if exists "file_records_insert_own" on public.file_records;
create policy "file_records_insert_own" on public.file_records
  for insert with check (auth.uid() = user_id);

drop policy if exists "file_records_update_own" on public.file_records;
create policy "file_records_update_own" on public.file_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "file_records_delete_own" on public.file_records;
create policy "file_records_delete_own" on public.file_records
  for delete using (auth.uid() = user_id);

-- Keep updated_at honest.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $func$
begin
  new.updated_at = now();
  return new;
end;
$func$;

drop trigger if exists file_records_touch on public.file_records;
create trigger file_records_touch
  before update on public.file_records
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Storage: opt-in uploads
-- ---------------------------------------------------------------------
-- Private bucket. Objects are keyed <user_id>/<record_id>/<filename>, so the
-- first path segment is the owner and policies can compare it to auth.uid().
insert into storage.buckets (id, name, public, file_size_limit)
values ('saved-files', 'saved-files', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = 26214400;

drop policy if exists "saved_files_read_own" on storage.objects;
create policy "saved_files_read_own" on storage.objects
  for select using (
    bucket_id = 'saved-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "saved_files_insert_own" on storage.objects;
create policy "saved_files_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'saved-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "saved_files_update_own" on storage.objects;
create policy "saved_files_update_own" on storage.objects
  for update using (
    bucket_id = 'saved-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "saved_files_delete_own" on storage.objects;
create policy "saved_files_delete_own" on storage.objects
  for delete using (
    bucket_id = 'saved-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------
-- Account storage usage helper
-- ---------------------------------------------------------------------
create or replace function public.account_storage_used(p_user uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $func$
  select coalesce(sum(size_bytes), 0)::bigint
  from public.file_records
  where user_id = p_user and storage_path is not null;
$func$;

revoke all on function public.account_storage_used(uuid) from public;
grant execute on function public.account_storage_used(uuid) to authenticated;
