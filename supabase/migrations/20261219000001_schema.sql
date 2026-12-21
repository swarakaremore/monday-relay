-- Relay database schema, part 1: tables, constraints and indexes.
-- Run order: this file, then 20261219000002_security.sql.
-- Every club-owned table carries a club_id so ownership is always clear.

create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text,
  created_at timestamptz not null default now()
);

-- One profile per sign-in account (created automatically by a trigger in part 2).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  college_id uuid references public.colleges (id),
  full_name text not null default '',
  email text not null default '',
  phone text,
  branch text,
  year_of_study text,
  avatar_url text,
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  name text not null,
  slug text not null,
  description text,
  about text,
  cover_image_url text,
  advisor_name text,
  meeting_schedule text,
  founded_year int,
  attendance_threshold int not null default 75 check (attendance_threshold between 0 and 100),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (college_id, slug)
);

-- A person's role is stored PER CLUB. A role in one club never applies to another.
create table public.club_memberships (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('club_lead', 'department_lead', 'member')),
  status text not null default 'active' check (status in ('active', 'inactive')), -- membership status, separate from attendance
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (club_id, user_id)
);
create index club_memberships_user_idx on public.club_memberships (user_id);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (club_id, name)
);

create table public.department_memberships (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  is_lead boolean not null default false,
  created_at timestamptz not null default now(),
  unique (department_id, user_id)
);
create index department_memberships_user_idx on public.department_memberships (user_id);

-- Membership is invitation-only. The token is secret, unique and unpredictable (two random UUIDs).
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  department_id uuid references public.departments (id) on delete set null,
  email text not null check (email = lower(email)),
  role text not null default 'member' check (role in ('club_lead', 'department_lead', 'member')),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  expires_at timestamptz not null default now() + interval '7 days',
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_club_idx on public.invitations (club_id);
create index invitations_email_idx on public.invitations (email);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  title text not null,
  description text,
  category text,
  venue text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  capacity int check (capacity is null or capacity > 0),
  cover_image_url text,
  image_urls text[] not null default '{}',
  members_only boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_club_idx on public.events (club_id);
create index events_start_idx on public.events (starts_at);

-- Public event registration. Completely separate from club attendance.
create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'registered' check (status in ('registered', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index event_registrations_user_idx on public.event_registrations (user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  department_id uuid references public.departments (id) on delete set null,
  title text not null,
  description text,
  due_at timestamptz,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  status text not null default 'open' check (status in ('open', 'done')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_club_idx on public.tasks (club_id);
create index tasks_department_idx on public.tasks (department_id);

-- A task with no assignments and a department is a department-wide task.
create table public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz,
  assigned_at timestamptz not null default now(),
  unique (task_id, user_id)
);
create index task_assignments_user_idx on public.task_assignments (user_id);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(body) > 0),
  created_at timestamptz not null default now()
);
create index task_comments_task_idx on public.task_comments (task_id);

-- Club-level attendance (meetings and activities). The token is what the QR code carries.
create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  title text not null default 'Club meeting',
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  closed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (expires_at > starts_at)
);
create index attendance_sessions_club_idx on public.attendance_sessions (club_id);

-- One row per member who checked in. Absent members simply have no row.
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  unique (session_id, user_id) -- a member can be marked present only once per session
);
create index attendance_records_club_user_idx on public.attendance_records (club_id, user_id);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  title text not null,
  kind text not null default 'link' check (kind in ('file', 'link', 'folder')),
  url text,
  storage_path text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index resources_club_idx on public.resources (club_id);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  title text not null,
  body text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index announcements_club_idx on public.announcements (club_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  club_id uuid references public.clubs (id) on delete cascade,
  type text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- Audit trail. Written only by trusted database functions, never directly by the app.
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index activity_logs_club_idx on public.activity_logs (club_id, created_at desc);

-- Keep updated_at fresh.
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger clubs_touch before update on public.clubs for each row execute function public.touch_updated_at();
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();
create trigger tasks_touch before update on public.tasks for each row execute function public.touch_updated_at();
