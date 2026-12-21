-- Relay database schema, part 2: security.
-- Row Level Security (RLS) on every table, plus trusted functions for actions that must be
-- validated on the server (accepting invitations, event registration, QR attendance).
-- The browser only ever holds the publishable key; these rules decide what it can reach.

-- ---------------------------------------------------------------------------
-- Helper functions. SECURITY DEFINER lets them read membership tables without
-- triggering RLS recursion. They only ever answer questions about auth.uid().
-- ---------------------------------------------------------------------------
create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_platform_admin from public.profiles where id = auth.uid()), false)
$$;

create function public.is_club_member(p_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_memberships
                 where club_id = p_club and user_id = auth.uid() and status = 'active')
$$;

create function public.is_club_lead(p_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_memberships
                 where club_id = p_club and user_id = auth.uid() and status = 'active' and role = 'club_lead')
$$;

create function public.dept_club_id(p_dept uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select club_id from public.departments where id = p_dept
$$;

create function public.is_department_member(p_dept uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.department_memberships where department_id = p_dept and user_id = auth.uid())
$$;

create function public.is_department_lead(p_dept uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.department_memberships dm
                 join public.club_memberships cm on cm.user_id = dm.user_id and cm.club_id = public.dept_club_id(dm.department_id)
                 where dm.department_id = p_dept and dm.user_id = auth.uid() and dm.is_lead and cm.status = 'active')
$$;

create function public.event_club_id(p_event uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select club_id from public.events where id = p_event
$$;

-- Can the signed-in user create, change or assign this task?
create function public.can_manage_task(p_task uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tasks t where t.id = p_task
                 and (public.is_club_lead(t.club_id) or (t.department_id is not null and public.is_department_lead(t.department_id))))
$$;

-- Can the signed-in user see this task? Leads, the department lead, assignees,
-- and department members (only for department-wide tasks with no individual assignee).
create function public.can_view_task(p_task uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tasks t where t.id = p_task and (
      public.is_club_lead(t.club_id)
      or (t.department_id is not null and public.is_department_lead(t.department_id))
      or exists (select 1 from public.task_assignments a where a.task_id = t.id and a.user_id = auth.uid())
      or (t.department_id is not null and public.is_department_member(t.department_id)
          and not exists (select 1 from public.task_assignments a where a.task_id = t.id))
    ))
$$;

create function public.task_assignee_in_club(p_task uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tasks t join public.club_memberships cm on cm.club_id = t.club_id
                 where t.id = p_task and cm.user_id = p_user and cm.status = 'active')
$$;

-- Does the target user belong to a club where the signed-in user is a lead?
create function public.i_lead_a_club_of(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_memberships mine
                 join public.club_memberships theirs on theirs.club_id = mine.club_id
                 where mine.user_id = auth.uid() and mine.role = 'club_lead' and mine.status = 'active'
                   and theirs.user_id = p_user)
$$;

-- A department member must also be a member of the department's club.
create function public.enforce_department_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.club_memberships cm
                 where cm.club_id = public.dept_club_id(new.department_id) and cm.user_id = new.user_id) then
    raise exception 'User is not a member of this department''s club';
  end if;
  return new;
end $$;
create trigger department_memberships_check before insert or update on public.department_memberships
  for each row execute function public.enforce_department_member();

-- ---------------------------------------------------------------------------
-- New account: create the profile row automatically.
-- ---------------------------------------------------------------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, college_id)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          (select id from public.colleges order by created_at limit 1));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.colleges enable row level security;
alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.club_memberships enable row level security;
alter table public.departments enable row level security;
alter table public.department_memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.tasks enable row level security;
alter table public.task_assignments enable row level security;
alter table public.task_comments enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.resources enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- colleges: public directory; only the platform admin changes it.
create policy colleges_read on public.colleges for select to anon, authenticated using (true);
create policy colleges_admin on public.colleges for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- profiles: your own, a platform admin, or leads of a club the person belongs to.
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_platform_admin() or public.i_lead_a_club_of(id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- clubs: a public directory; created by the platform admin; edited by admin or the club's lead.
create policy clubs_read on public.clubs for select to anon, authenticated using (status = 'active' or public.is_club_lead(id));
create policy clubs_insert on public.clubs for insert to authenticated with check (public.is_platform_admin());
create policy clubs_update on public.clubs for update to authenticated
  using (public.is_platform_admin() or public.is_club_lead(id)) with check (public.is_platform_admin() or public.is_club_lead(id));
create policy clubs_delete on public.clubs for delete to authenticated using (public.is_platform_admin());

-- club_memberships: you see your own; leads see their club's; only admin adds directly
-- (everyone else joins through an invitation).
create policy memberships_read on public.club_memberships for select to authenticated
  using (user_id = auth.uid() or public.is_club_lead(club_id) or public.is_platform_admin());
create policy memberships_insert on public.club_memberships for insert to authenticated with check (public.is_platform_admin());
create policy memberships_update on public.club_memberships for update to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));
create policy memberships_delete on public.club_memberships for delete to authenticated
  using (public.is_club_lead(club_id) or user_id = auth.uid());

create policy departments_read on public.departments for select to authenticated using (public.is_club_member(club_id));
create policy departments_write on public.departments for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));

create policy dept_memberships_read on public.department_memberships for select to authenticated
  using (user_id = auth.uid() or public.is_department_lead(department_id) or public.is_club_lead(public.dept_club_id(department_id)));
create policy dept_memberships_write on public.department_memberships for all to authenticated
  using (public.is_club_lead(public.dept_club_id(department_id))) with check (public.is_club_lead(public.dept_club_id(department_id)));

-- invitations: only the club's lead manages them. Invitees use the functions below with their token.
create policy invitations_lead on public.invitations for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));

-- events: published events are public (members-only ones need membership); drafts are lead-only.
create policy events_read on public.events for select to anon, authenticated
  using ((status = 'published' and (not members_only or public.is_club_member(club_id))) or public.is_club_lead(club_id));
create policy events_write on public.events for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));

-- event_registrations: read-only from the app; changes go through the functions below.
create policy registrations_read on public.event_registrations for select to authenticated
  using (user_id = auth.uid() or public.is_club_lead(public.event_club_id(event_id)));

-- tasks
create policy tasks_read on public.tasks for select to authenticated using (public.can_view_task(id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.is_club_lead(club_id)
              or (department_id is not null and public.is_department_lead(department_id) and club_id = public.dept_club_id(department_id)));
create policy tasks_update on public.tasks for update to authenticated
  using (public.can_manage_task(id))
  with check (public.is_club_lead(club_id)
              or (department_id is not null and public.is_department_lead(department_id) and club_id = public.dept_club_id(department_id)));
create policy tasks_delete on public.tasks for delete to authenticated using (public.can_manage_task(id));

create policy assignments_read on public.task_assignments for select to authenticated
  using (user_id = auth.uid() or public.can_manage_task(task_id));
create policy assignments_insert on public.task_assignments for insert to authenticated
  with check (public.can_manage_task(task_id) and public.task_assignee_in_club(task_id, user_id));
create policy assignments_delete on public.task_assignments for delete to authenticated using (public.can_manage_task(task_id));
create policy assignments_complete on public.task_assignments for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid()); -- column grant limits this to completed_at

create policy comments_read on public.task_comments for select to authenticated using (public.can_view_task(task_id));
create policy comments_insert on public.task_comments for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_task(task_id));
create policy comments_delete on public.task_comments for delete to authenticated
  using (user_id = auth.uid() or public.can_manage_task(task_id));

-- attendance: leads manage sessions; members read their own records; records are written only by check_in_attendance().
create policy sessions_lead on public.attendance_sessions for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));
create policy records_read on public.attendance_records for select to authenticated
  using (user_id = auth.uid() or public.is_club_lead(club_id));

create policy resources_read on public.resources for select to authenticated using (public.is_club_member(club_id));
create policy resources_write on public.resources for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));
create policy announcements_read on public.announcements for select to authenticated using (public.is_club_member(club_id));
create policy announcements_write on public.announcements for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));

create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

create policy logs_read on public.activity_logs for select to authenticated using (club_id is not null and public.is_club_lead(club_id));

-- ---------------------------------------------------------------------------
-- Table privileges. RLS still applies on top of these.
-- (New tables you add later need their own grants.)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.colleges, public.clubs, public.events to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke insert, delete on public.profiles from authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, phone, branch, year_of_study, avatar_url) on public.profiles to authenticated;

revoke update on public.club_memberships from authenticated;
grant update (role, status) on public.club_memberships to authenticated;

revoke update on public.task_assignments from authenticated;
grant update (completed_at) on public.task_assignments to authenticated;

revoke insert, update, delete on public.event_registrations from authenticated;
revoke insert, update, delete on public.attendance_records from authenticated;
revoke insert, update, delete on public.activity_logs from authenticated;
revoke insert on public.notifications from authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Trusted actions, validated on the server.
-- ---------------------------------------------------------------------------
create function public.get_invitation(p_token text) returns table (club_name text, role text, email text, status text, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.name, i.role, i.email,
         case when i.status = 'pending' and i.expires_at < now() then 'expired' else i.status end,
         i.expires_at
  from public.invitations i join public.clubs c on c.id = i.club_id
  where i.token = p_token and auth.uid() is not null
$$;

create function public.accept_invitation(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.invitations%rowtype;
  v_email text;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  select * into v_inv from public.invitations where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if v_inv.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', v_inv.status); end if;
  if v_inv.expires_at < now() then
    update public.invitations set status = 'expired' where id = v_inv.id;
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is distinct from v_inv.email then return jsonb_build_object('ok', false, 'reason', 'wrong_account'); end if;

  insert into public.club_memberships (club_id, user_id, role) values (v_inv.club_id, auth.uid(), v_inv.role)
    on conflict (club_id, user_id) do update set status = 'active';
  if v_inv.department_id is not null then
    insert into public.department_memberships (department_id, user_id, is_lead)
      values (v_inv.department_id, auth.uid(), v_inv.role = 'department_lead') on conflict do nothing;
  end if;
  update public.invitations set status = 'accepted', accepted_by = auth.uid(), accepted_at = now() where id = v_inv.id;
  insert into public.activity_logs (club_id, actor_id, action, entity_type, entity_id)
    values (v_inv.club_id, auth.uid(), 'invitation_accepted', 'invitation', v_inv.id);
  return jsonb_build_object('ok', true, 'club_id', v_inv.club_id);
end $$;

create function public.register_for_event(p_event uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_event public.events%rowtype;
  v_count int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  select * into v_event from public.events where id = p_event for update; -- serialises concurrent sign-ups
  if not found or v_event.status <> 'published' then return jsonb_build_object('ok', false, 'reason', 'not_available'); end if;
  if v_event.members_only and not public.is_club_member(v_event.club_id) then return jsonb_build_object('ok', false, 'reason', 'members_only'); end if;
  if v_event.starts_at < now() then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if exists (select 1 from public.event_registrations where event_id = p_event and user_id = auth.uid() and status = 'registered') then
    return jsonb_build_object('ok', true, 'already', true);
  end if;
  select count(*) into v_count from public.event_registrations where event_id = p_event and status = 'registered';
  if v_event.capacity is not null and v_count >= v_event.capacity then return jsonb_build_object('ok', false, 'reason', 'full'); end if;
  insert into public.event_registrations (event_id, user_id) values (p_event, auth.uid())
    on conflict (event_id, user_id) do update set status = 'registered';
  insert into public.notifications (user_id, club_id, type, body, link)
    values (auth.uid(), v_event.club_id, 'registration', 'You’re registered for ' || v_event.title, '/app/events/' || v_event.id);
  return jsonb_build_object('ok', true);
end $$;

create function public.cancel_event_registration(p_event uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  update public.event_registrations set status = 'cancelled' where event_id = p_event and user_id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- QR check-in. Every rule is enforced here, on the server.
create function public.check_in_attendance(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_session public.attendance_sessions%rowtype;
  v_rows int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  select * into v_session from public.attendance_sessions where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if v_session.closed_at is not null or v_session.expires_at < now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if not public.is_club_member(v_session.club_id) then return jsonb_build_object('ok', false, 'reason', 'not_member'); end if;
  insert into public.attendance_records (session_id, club_id, user_id) values (v_session.id, v_session.club_id, auth.uid())
    on conflict (session_id, user_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return jsonb_build_object('ok', false, 'reason', 'already_checked_in'); end if;
  insert into public.activity_logs (club_id, actor_id, action, entity_type, entity_id)
    values (v_session.club_id, auth.uid(), 'attendance_check_in', 'attendance_session', v_session.id);
  return jsonb_build_object('ok', true, 'title', v_session.title);
end $$;

-- Only signed-in users may call the trusted actions.
revoke execute on function public.get_invitation(text), public.accept_invitation(text), public.register_for_event(uuid),
  public.cancel_event_registration(uuid), public.check_in_attendance(text) from public, anon;
grant execute on function public.get_invitation(text), public.accept_invitation(text), public.register_for_event(uuid),
  public.cancel_event_registration(uuid), public.check_in_attendance(text) to authenticated;
-- Policy helpers must be callable by the roles that run the policies.
grant execute on function public.is_platform_admin(), public.is_club_member(uuid), public.is_club_lead(uuid), public.dept_club_id(uuid),
  public.is_department_member(uuid), public.is_department_lead(uuid), public.event_club_id(uuid), public.can_manage_task(uuid),
  public.can_view_task(uuid), public.task_assignee_in_club(uuid, uuid), public.i_lead_a_club_of(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Notifications from real application events.
-- ---------------------------------------------------------------------------
create function public.notify_task_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_task public.tasks%rowtype;
begin
  select * into v_task from public.tasks where id = new.task_id;
  insert into public.notifications (user_id, club_id, type, body, link)
    values (new.user_id, v_task.club_id, 'task', 'You were assigned “' || v_task.title || '”', '/app/tasks');
  return new;
end $$;
create trigger task_assignment_notify after insert on public.task_assignments
  for each row execute function public.notify_task_assigned();

create function public.notify_event_published() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    insert into public.notifications (user_id, club_id, type, body, link)
      select cm.user_id, new.club_id, 'event', new.title || ' was published', '/app/events/' || new.id
      from public.club_memberships cm where cm.club_id = new.club_id and cm.status = 'active';
  end if;
  return new;
end $$;
create trigger event_publish_notify after insert or update of status on public.events
  for each row execute function public.notify_event_published();
