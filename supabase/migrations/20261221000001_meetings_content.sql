-- Meetings, meeting-linked attendance, club content (branding and event images) and who may edit them.
-- Adds to the earlier migrations; changes nothing that exists except check_in_attendance (replaced, stricter).
-- NOT connected to the front end yet: the app currently keeps this data in the browser. This file is the
-- real rule set the backend will enforce. Review and test it before applying to a real project.

-- ---------- clubs: logo and cover (cover_image_url already exists) ----------
alter table public.clubs add column if not exists logo_url text;

-- ---------- events: optional carousel thumbnail. The carousel uses cover_image_url unless this is set. ----------
alter table public.events add column if not exists carousel_thumbnail_url text;

-- ---------- meetings ----------
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  starts_at timestamptz not null,
  location text,
  agenda text,
  -- null = every active member; otherwise only members of these departments (leads always see it)
  participant_department_ids uuid[],
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  cancel_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meetings_club_idx on public.meetings (club_id, starts_at);

-- One attendance session per meeting. Records already carry club_id and user_id via attendance_records.
alter table public.attendance_sessions add column if not exists meeting_id uuid references public.meetings (id) on delete cascade;
create unique index if not exists attendance_sessions_meeting_uidx on public.attendance_sessions (meeting_id) where meeting_id is not null;

-- ---------- content permissions ----------
-- Leads can edit all club content. Everyone else only what is granted here. The two kinds are independent:
-- 'branding' = logo, name, description and workspace cover; 'event_visuals' = event covers and carousel thumbnails.
-- event_ids null = every event of the club; otherwise only the listed events (an "event manager").
create table public.content_permissions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  permission text not null check (permission in ('branding', 'event_visuals')),
  event_ids uuid[],
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (club_id, user_id, permission),
  check (permission = 'event_visuals' or event_ids is null)
);

-- ---------- helpers (security definer, so policies can read membership and grants safely) ----------
create function public.meeting_visible_to_me(p_meeting uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.meetings m
    where m.id = p_meeting and (
      public.is_club_lead(m.club_id)
      or (public.is_club_member(m.club_id) and (
        m.participant_department_ids is null
        or exists (select 1 from public.department_memberships dm
                   where dm.user_id = auth.uid() and dm.department_id = any (m.participant_department_ids))))))
$$;

create function public.can_edit_branding(p_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_club_lead(p_club) or exists (
    select 1 from public.content_permissions
    where club_id = p_club and user_id = auth.uid() and permission = 'branding')
$$;

create function public.can_edit_event_visuals(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_club_lead(public.event_club_id(p_event)) or exists (
    select 1 from public.content_permissions cp
    where cp.club_id = public.event_club_id(p_event) and cp.user_id = auth.uid() and cp.permission = 'event_visuals'
      and (cp.event_ids is null or p_event = any (cp.event_ids)))
$$;

-- ---------- row level security ----------
alter table public.meetings enable row level security;
alter table public.content_permissions enable row level security;

-- Meetings are private to the club: public users and other clubs get nothing.
create policy meetings_read on public.meetings for select to authenticated using (public.meeting_visible_to_me(id));
create policy meetings_write on public.meetings for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id));

-- Leads manage grants; a person can see their own.
create policy content_permissions_read on public.content_permissions for select to authenticated
  using (user_id = auth.uid() or public.is_club_lead(club_id));
create policy content_permissions_write on public.content_permissions for all to authenticated
  using (public.is_club_lead(club_id)) with check (public.is_club_lead(club_id)
    and public.is_club_member(club_id)); -- a grant can only go to someone who is in the club

-- ---------- trusted actions ----------
-- Start a time-limited QR check-in for a meeting. Lead of that club only. One session per meeting.
create function public.start_meeting_attendance(p_meeting uuid, p_minutes int default 15) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m public.meetings%rowtype;
  s public.attendance_sessions%rowtype;
begin
  select * into m from public.meetings where id = p_meeting;
  if not found or not public.is_club_lead(m.club_id) then return jsonb_build_object('ok', false, 'reason', 'not_allowed'); end if;
  if m.status = 'cancelled' then return jsonb_build_object('ok', false, 'reason', 'cancelled'); end if;
  if m.starts_at > now() + interval '24 hours' or m.starts_at < now() - interval '24 hours' then
    return jsonb_build_object('ok', false, 'reason', 'outside_window');
  end if;
  if p_minutes < 1 or p_minutes > 120 then return jsonb_build_object('ok', false, 'reason', 'bad_duration'); end if;
  if exists (select 1 from public.attendance_sessions where meeting_id = p_meeting) then
    return jsonb_build_object('ok', false, 'reason', 'already_started');
  end if;
  insert into public.attendance_sessions (club_id, meeting_id, title, starts_at, expires_at, created_by)
    values (m.club_id, m.id, m.title, now(), now() + make_interval(mins => p_minutes), auth.uid())
    returning * into s;
  return jsonb_build_object('ok', true, 'token', s.token, 'expires_at', s.expires_at, 'session_id', s.id);
end $$;

-- Replaces the earlier version. Adds: meeting must not be cancelled, and the member must be a participant.
create or replace function public.check_in_attendance(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_session public.attendance_sessions%rowtype;
  v_meeting public.meetings%rowtype;
  v_rows int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  select * into v_session from public.attendance_sessions where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if v_session.closed_at is not null or v_session.expires_at < now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if not public.is_club_member(v_session.club_id) then return jsonb_build_object('ok', false, 'reason', 'not_member'); end if;
  if v_session.meeting_id is not null then
    select * into v_meeting from public.meetings where id = v_session.meeting_id;
    if v_meeting.status = 'cancelled' then return jsonb_build_object('ok', false, 'reason', 'cancelled'); end if;
    if not public.meeting_visible_to_me(v_session.meeting_id) then return jsonb_build_object('ok', false, 'reason', 'not_participant'); end if;
  end if;
  insert into public.attendance_records (session_id, club_id, user_id) values (v_session.id, v_session.club_id, auth.uid())
    on conflict (session_id, user_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return jsonb_build_object('ok', false, 'reason', 'already_checked_in'); end if;
  insert into public.activity_logs (club_id, actor_id, action, entity_type, entity_id)
    values (v_session.club_id, auth.uid(), 'attendance_check_in', 'attendance_session', v_session.id);
  return jsonb_build_object('ok', true, 'title', v_session.title);
end $$;

-- A lead can close check-in early. (Sessions also expire by themselves at expires_at.)
create function public.close_attendance(p_session uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.attendance_sessions set closed_at = now()
    where id = p_session and closed_at is null and public.is_club_lead(club_id);
  return found;
end $$;

-- A lead can mark someone present by hand (dead phone, login problem). Audited.
create function public.mark_present(p_session uuid, p_user uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare s public.attendance_sessions%rowtype;
begin
  select * into s from public.attendance_sessions where id = p_session;
  if not found or not public.is_club_lead(s.club_id) then return false; end if;
  insert into public.attendance_records (session_id, club_id, user_id)
    select s.id, s.club_id, p_user
    where exists (select 1 from public.club_memberships where club_id = s.club_id and user_id = p_user and status = 'active')
    on conflict (session_id, user_id) do nothing;
  insert into public.activity_logs (club_id, actor_id, action, entity_type, entity_id)
    values (s.club_id, auth.uid(), 'attendance_marked_by_lead', 'attendance_session', s.id);
  return true;
end $$;

-- Branding and images are changed only through these two functions, so a content editor can change images
-- but never unrelated club or event fields (row level security cannot limit columns on its own).
create function public.set_club_branding(p_club uuid, p_name text, p_description text, p_logo_url text, p_cover_url text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_edit_branding(p_club) then return false; end if;
  update public.clubs set name = coalesce(nullif(trim(p_name), ''), name), description = p_description,
    logo_url = p_logo_url, cover_image_url = p_cover_url, updated_at = now() where id = p_club;
  return found;
end $$;

create function public.set_event_images(p_event uuid, p_cover_url text, p_thumbnail_url text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_edit_event_visuals(p_event) then return false; end if;
  -- thumbnail null = "use the cover": the carousel then follows the cover automatically
  update public.events set cover_image_url = p_cover_url, carousel_thumbnail_url = p_thumbnail_url, updated_at = now() where id = p_event;
  return found;
end $$;

revoke execute on function public.start_meeting_attendance(uuid, int), public.close_attendance(uuid), public.mark_present(uuid, uuid),
  public.set_club_branding(uuid, text, text, text, text), public.set_event_images(uuid, text, text) from public, anon;
grant execute on function public.start_meeting_attendance(uuid, int), public.close_attendance(uuid), public.mark_present(uuid, uuid),
  public.set_club_branding(uuid, text, text, text, text), public.set_event_images(uuid, text, text) to authenticated;

-- ---------- image storage (Supabase Storage) ----------
-- Bucket 'club-media', public read (images only). Object names must start with the club id, then either
-- 'branding/…' or 'events/<event id>/…'. Writes are checked against the same permission functions as above.
-- Size and type limits are set on the bucket itself (5 MB; jpeg, png, webp).
create function public.can_write_media(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  parts text[] := string_to_array(p_name, '/');
  v_club uuid;
begin
  begin v_club := parts[1]::uuid; exception when others then return false; end;
  if parts[2] = 'branding' then return public.can_edit_branding(v_club); end if;
  if parts[2] = 'events' and parts[3] is not null then
    begin
      return public.event_club_id(parts[3]::uuid) = v_club and public.can_edit_event_visuals(parts[3]::uuid);
    exception when others then return false; end;
  end if;
  return false;
end $$;

-- The storage schema only exists on Supabase. Skipped when this file is run on plain PostgreSQL.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('club-media', 'club-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
      on conflict (id) do nothing;
    execute $p$create policy club_media_read on storage.objects for select to anon, authenticated using (bucket_id = 'club-media')$p$;
    execute $p$create policy club_media_insert on storage.objects for insert to authenticated with check (bucket_id = 'club-media' and public.can_write_media(name))$p$;
    execute $p$create policy club_media_update on storage.objects for update to authenticated using (bucket_id = 'club-media' and public.can_write_media(name))$p$;
    execute $p$create policy club_media_delete on storage.objects for delete to authenticated using (bucket_id = 'club-media' and public.can_write_media(name))$p$;
  end if;
end $$;
