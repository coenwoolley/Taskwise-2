-- Taskwise: baseline RLS policies for Supabase Postgres.
-- Apply this file in Supabase SQL editor (or Supabase CLI migrations).
--
-- Notes:
-- - This assumes Prisma created tables in the `public` schema.
-- - We use `public.users.auth_user_id` to link to `auth.users.id`.
-- - Current app uses a single `team_id` on `public.users` for membership.
--   This is a good MVP baseline; for multi-team orgs, evolve to a memberships table.

-- Helper: current app user id (cuid) from Supabase auth uid (uuid string)
create or replace function public.current_app_user_id()
returns text
language sql
stable
as $$
  select u.id
  from public."User" u
  where u."authUserId" = auth.uid()::text
  limit 1
$$;

-- Helper: current app team id
create or replace function public.current_team_id()
returns text
language sql
stable
as $$
  select u."teamId"
  from public."User" u
  where u."authUserId" = auth.uid()::text
  limit 1
$$;

-- Enable RLS
alter table public."User" enable row level security;
alter table public."Team" enable row level security;
alter table public."Todo" enable row level security;
alter table public."Meeting" enable row level security;
alter table public."MeetingParticipant" enable row level security;
alter table public."MeetingActionItem" enable row level security;
alter table public."MeetingActionItemEmail" enable row level security;
alter table public."TeamMembership" enable row level security;
alter table public."Notification" enable row level security;
alter table public."OutboundMessage" enable row level security;
alter table public."TodoFollowUp" enable row level security;
alter table public."AgentInstallation" enable row level security;

-- Users: a user can read/update their own row.
create policy "user can select own user row"
on public."User"
for select
to authenticated
using ("authUserId" = auth.uid()::text);

create policy "user can update own user row"
on public."User"
for update
to authenticated
using ("authUserId" = auth.uid()::text)
with check ("authUserId" = auth.uid()::text);

-- Teams: members can select their team; boss can update.
create policy "team members can select their team"
on public."Team"
for select
to authenticated
using (id = public.current_team_id());

create policy "team boss can update their team"
on public."Team"
for update
to authenticated
using ("bossId" = public.current_app_user_id())
with check ("bossId" = public.current_app_user_id());

-- Todos: user can CRUD their own todos.
create policy "user can select own todos"
on public."Todo"
for select
to authenticated
using ("userId" = public.current_app_user_id());

create policy "user can insert own todos"
on public."Todo"
for insert
to authenticated
with check ("userId" = public.current_app_user_id());

create policy "user can update own todos"
on public."Todo"
for update
to authenticated
using ("userId" = public.current_app_user_id())
with check ("userId" = public.current_app_user_id());

create policy "user can delete own todos"
on public."Todo"
for delete
to authenticated
using ("userId" = public.current_app_user_id());

-- Meetings: creator (boss) can manage meetings they created.
create policy "creator can select meetings"
on public."Meeting"
for select
to authenticated
using ("createdById" = public.current_app_user_id());

create policy "creator can insert meetings"
on public."Meeting"
for insert
to authenticated
with check ("createdById" = public.current_app_user_id());

create policy "creator can update meetings"
on public."Meeting"
for update
to authenticated
using ("createdById" = public.current_app_user_id())
with check ("createdById" = public.current_app_user_id());

-- Meeting participants: visible to meeting creator.
create policy "creator can select meeting participants"
on public."MeetingParticipant"
for select
to authenticated
using (
  exists (
    select 1
    from public."Meeting" m
    where m.id = "meetingId"
      and m."createdById" = public.current_app_user_id()
  )
);

-- Action items: visible to meeting creator; assignee can read if a todo was created for them.
create policy "creator can select meeting action items"
on public."MeetingActionItem"
for select
to authenticated
using (
  exists (
    select 1
    from public."Meeting" m
    where m.id = "meetingId"
      and m."createdById" = public.current_app_user_id()
  )
  or (
    "createdTodoId" is not null
    and exists (
      select 1
      from public."Todo" t
      where t.id = "createdTodoId"
        and t."userId" = public.current_app_user_id()
    )
  )
);

-- Email queue rows: visible to meeting creator only.
create policy "creator can select meeting email queue"
on public."MeetingActionItemEmail"
for select
to authenticated
using (
  exists (
    select 1
    from public."MeetingActionItem" ai
    join public."Meeting" m on m.id = ai."meetingId"
    where ai.id = "actionItemId"
      and m."createdById" = public.current_app_user_id()
  )
);

-- TeamMemberships: user can see memberships for their own team; team boss can manage.
create policy "team members can select memberships for their team"
on public."TeamMembership"
for select
to authenticated
using ("teamId" = public.current_team_id());

create policy "team boss can insert memberships"
on public."TeamMembership"
for insert
to authenticated
with check (
  exists (
    select 1
    from public."Team" t
    where t.id = "teamId"
      and t."bossId" = public.current_app_user_id()
  )
);

create policy "team boss can update memberships"
on public."TeamMembership"
for update
to authenticated
using (
  exists (
    select 1
    from public."Team" t
    where t.id = "teamId"
      and t."bossId" = public.current_app_user_id()
  )
)
with check (
  exists (
    select 1
    from public."Team" t
    where t.id = "teamId"
      and t."bossId" = public.current_app_user_id()
  )
);

-- Notifications: user can see/update their own notifications.
create policy "user can select own notifications"
on public."Notification"
for select
to authenticated
using ("userId" = public.current_app_user_id());

create policy "user can update own notifications"
on public."Notification"
for update
to authenticated
using ("userId" = public.current_app_user_id())
with check ("userId" = public.current_app_user_id());

-- Outbound messages: server-side only (no client access).
-- Keep RLS enabled with no authenticated policies. Use service role to read/write.

-- Todo follow-ups: user can select follow-ups for their own todos.
create policy "user can select followups for own todos"
on public."TodoFollowUp"
for select
to authenticated
using (
  exists (
    select 1
    from public."Todo" t
    where t.id = "todoId"
      and t."userId" = public.current_app_user_id()
  )
);

-- Agent installations: user can select their own installations; boss can select team installs.
create policy "user can select own agent installations"
on public."AgentInstallation"
for select
to authenticated
using ("installedById" = public.current_app_user_id());

