-- Relay: AUTH-ONLY SETUP for the demo.
-- Paste this whole file into Supabase > SQL Editor > New query > Run. It is safe to run more than once.
--
-- What it gives you: a profile row for every account (created automatically at sign-up), and rules so each
-- person can read and edit ONLY their own profile. It does not create clubs, events or anything else:
-- those still use sample data in the app. The full database design lives in supabase/migrations/ and will be
-- applied later, on a fresh project (it defines these same tables, so don't run both on one project).

create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text,
  created_at timestamptz not null default now()
);
insert into public.colleges (name, short_name) values ('JSPM RSCOE, Tathawade', 'JSPM RSCOE') on conflict (name) do nothing;

create table if not exists public.profiles (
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

-- Row Level Security: nobody can read or change anyone else's profile.
alter table public.profiles enable row level security;
alter table public.colleges enable row level security;
drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists colleges_read on public.colleges;
create policy colleges_read on public.colleges for select to anon, authenticated using (true);

-- Column-level limits: a person may change only these fields. In particular they can NEVER make themselves an admin.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, branch, year_of_study, avatar_url) on public.profiles to authenticated;
grant select on public.colleges to anon, authenticated;

-- A new sign-up creates its profile automatically (name comes from the sign-up form).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, college_id)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          (select id from public.colleges order by created_at limit 1))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Accounts created before this script ran get a profile too.
insert into public.profiles (id, email, full_name, college_id)
select u.id, coalesce(u.email, ''), coalesce(u.raw_user_meta_data ->> 'full_name', ''), (select id from public.colleges order by created_at limit 1)
from auth.users u
on conflict (id) do nothing;
