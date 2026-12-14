-- =====================================================================
-- FileViewerHub - feedback, audit log, alerts
-- =====================================================================
-- Run after schema-events.sql. Re-runnable.
-- =====================================================================

-- ---------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------
-- Deliberately separate from support_tickets. A ticket is a conversation
-- somebody is waiting on; feedback is a backlog item nobody expects a reply
-- to. Mixing them makes the support queue unusable, because feature requests
-- never reach "resolved" and bury the people who actually need help.
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'other'
                check (kind in ('bug', 'feature', 'viewer_request', 'praise', 'other')),
  message     text not null,
  -- Optional: someone can leave feedback without offering a way to reply.
  email       text,
  user_id     uuid references auth.users (id) on delete set null,
  page_url    text,
  user_agent  text,
  -- The format they wanted, when the kind is viewer_request.
  extension   text,
  status      text not null default 'new'
                check (status in ('new', 'reviewing', 'planned', 'done', 'declined')),
  admin_note  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists feedback_status_idx
  on public.feedback (status, created_at desc);

create index if not exists feedback_kind_idx
  on public.feedback (kind, created_at desc);

alter table public.feedback enable row level security;

-- Submission goes through the API (rate limited, validated). A signed-in
-- user may read their own; admins read everything.
drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own" on public.feedback
  for select using (auth.uid() = user_id);

drop policy if exists "feedback_admin_all" on public.feedback;
create policy "feedback_admin_all" on public.feedback
  for all using (public.is_admin()) with check (public.is_admin());

drop trigger if exists feedback_touch on public.feedback;
create trigger feedback_touch
  before update on public.feedback
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- admin_audit_log
-- ---------------------------------------------------------------------
-- Append-only record of what admins did. Exists so "who changed this" has an
-- answer, which matters more as soon as there is more than one admin.
create table if not exists public.admin_audit_log (
  id          bigserial primary key,
  admin_id    uuid references auth.users (id) on delete set null,
  -- Denormalised on purpose: the email at the time of the action, which
  -- survives the account being deleted or the address being changed.
  admin_email text,
  action      text not null,
  target_type text,
  target_id   text,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists admin_audit_created_idx
  on public.admin_audit_log (created_at desc);

create index if not exists admin_audit_admin_idx
  on public.admin_audit_log (admin_id, created_at desc);

alter table public.admin_audit_log enable row level security;

-- Readable by admins, never writable from the browser, and never updatable
-- or deletable by anyone: an audit log that can be edited is not one.
drop policy if exists "audit_admin_read" on public.admin_audit_log;
create policy "audit_admin_read" on public.admin_audit_log
  for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- alert_events
-- ---------------------------------------------------------------------
-- Fired alerts, so a condition is announced once rather than on every check,
-- and so there is a history of when things broke.
create table if not exists public.alert_events (
  id          bigserial primary key,
  rule        text not null,
  severity    text not null default 'warning'
                check (severity in ('info', 'warning', 'critical')),
  message     text not null,
  detail      jsonb not null default '{}'::jsonb,
  -- A fingerprint of what fired, so the same ongoing problem is not
  -- re-announced every time the checker runs.
  fingerprint text not null,
  notified    boolean not null default false,
  fired_at    timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists alert_events_fired_idx
  on public.alert_events (fired_at desc);

create unique index if not exists alert_events_open_fingerprint_idx
  on public.alert_events (fingerprint) where resolved_at is null;

alter table public.alert_events enable row level security;

drop policy if exists "alerts_admin_read" on public.alert_events;
create policy "alerts_admin_read" on public.alert_events
  for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- Alert conditions
-- ---------------------------------------------------------------------
-- Evaluated in SQL rather than by pulling rows into the app, because each of
-- these is an aggregate over a window and the answer is a handful of rows.
--
-- Thresholds are arguments so they can be tuned without a migration.
create or replace function public.admin_alert_conditions(
  p_hours              integer default 24,
  p_min_attempts       integer default 10,
  p_error_rate_pct     numeric default 25,
  p_slow_ms            integer default 20000,
  p_ticket_backlog     integer default 5,
  p_ticket_age_hours   integer default 48
)
returns table (
  rule        text,
  severity    text,
  fingerprint text,
  message     text,
  detail      jsonb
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

  -- 1. A viewer failing more than it should.
  return query
  select 'viewer_error_rate'::text,
         case when rate >= 50 then 'critical' else 'warning' end::text,
         ('viewer_error_rate:' || v.viewer_id)::text,
         format('%s is failing %s%% of the time (%s of %s attempts in the last %sh)',
                v.viewer_id, rate, failures, attempts, p_hours),
         jsonb_build_object('viewer_id', v.viewer_id, 'rate', rate,
                            'failures', failures, 'attempts', attempts)
  from (
    select e.viewer_id,
           count(*) filter (where e.name in ('parse_success', 'parse_error')) as attempts,
           count(*) filter (where e.name = 'parse_error') as failures,
           round(100.0 * count(*) filter (where e.name = 'parse_error')
                 / greatest(count(*) filter (where e.name in ('parse_success', 'parse_error')), 1), 1) as rate
    from public.events e
    where e.viewer_id is not null
      and e.created_at > now() - (p_hours || ' hours')::interval
    group by e.viewer_id
  ) v
  where v.attempts >= p_min_attempts and v.rate >= p_error_rate_pct;

  -- 2. A viewer that has become unusably slow.
  return query
  select 'viewer_slow'::text,
         'warning'::text,
         ('viewer_slow:' || s.viewer_id)::text,
         format('%s is taking %sms at the 95th percentile (over %sms) across %s parses',
                s.viewer_id, s.p95, p_slow_ms, s.samples),
         jsonb_build_object('viewer_id', s.viewer_id, 'p95_ms', s.p95, 'samples', s.samples)
  from (
    select e.viewer_id,
           percentile_disc(0.95) within group (order by e.duration_ms)::integer as p95,
           count(*) as samples
    from public.events e
    where e.name = 'parse_success'
      and e.duration_ms is not null
      and e.created_at > now() - (p_hours || ' hours')::interval
    group by e.viewer_id
  ) s
  where s.samples >= p_min_attempts and s.p95 >= p_slow_ms;

  -- 3. Support piling up.
  return query
  select 'ticket_backlog'::text,
         'warning'::text,
         'ticket_backlog'::text,
         format('%s support tickets are unresolved', c.open_count),
         jsonb_build_object('open', c.open_count)
  from (
    select count(*) as open_count
    from public.support_tickets
    where status <> 'resolved'
  ) c
  where c.open_count >= p_ticket_backlog;

  -- 4. Somebody has been waiting too long. Separate from the backlog rule:
  -- one old ticket matters even when the queue is short.
  return query
  select 'ticket_stale'::text,
         'critical'::text,
         ('ticket_stale:' || t.id::text)::text,
         format('Ticket "%s" has been waiting %s hours',
                left(t.subject, 60),
                round(extract(epoch from (now() - t.created_at)) / 3600)),
         jsonb_build_object('ticket_id', t.id, 'subject', left(t.subject, 120))
  from public.support_tickets t
  where t.status <> 'resolved'
    and t.created_at < now() - (p_ticket_age_hours || ' hours')::interval;

  -- 5. A format being asked for repeatedly is a build signal, not a fault.
  return query
  select 'format_demand'::text,
         'info'::text,
         ('format_demand:' || f.extension)::text,
         format('%s attempts to open .%s, which is not supported', f.attempts, f.extension),
         jsonb_build_object('extension', f.extension, 'attempts', f.attempts)
  from (
    select fr.extension, count(*) as attempts
    from public.format_requests fr
    where fr.created_at > now() - interval '30 days'
    group by fr.extension
    having count(*) >= 25
  ) f;
end;
$func$;

revoke all on function public.admin_alert_conditions(integer, integer, numeric, integer, integer, integer) from public;
grant execute on function public.admin_alert_conditions(integer, integer, numeric, integer, integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Feedback summary
-- ---------------------------------------------------------------------
create or replace function public.admin_feedback_summary()
returns json
language plpgsql stable security definer set search_path = public
as $func$
declare
  result json;
begin
  if not public.is_admin_or_service() then raise exception 'admin only'; end if;

  select json_build_object(
    'total',     count(*),
    'new',       count(*) filter (where status = 'new'),
    'by_kind', (
      select coalesce(json_agg(row_to_json(k)), '[]'::json) from (
        select kind, count(*) as items
        from public.feedback
        group by kind
        order by count(*) desc
      ) k
    ),
    'top_requested_formats', (
      select coalesce(json_agg(row_to_json(x)), '[]'::json) from (
        select extension, count(*) as requests
        from public.feedback
        where kind = 'viewer_request' and extension is not null
        group by extension
        order by count(*) desc
        limit 15
      ) x
    )
  ) into result
  from public.feedback;

  return result;
end;
$func$;

revoke all on function public.admin_feedback_summary() from public;
grant execute on function public.admin_feedback_summary() to authenticated;
