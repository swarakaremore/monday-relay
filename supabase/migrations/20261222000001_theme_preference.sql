-- Theme preference (Settings > Appearance). The front end stores it in localStorage today and will sync it here once
-- the backend is connected. Existing RLS on public.profiles already limits each user to their own row; this only adds a column.
alter table public.profiles
  add column if not exists theme_preference text not null default 'system'
  check (theme_preference in ('light', 'dark', 'system'));
