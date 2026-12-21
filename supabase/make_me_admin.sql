-- Run ONCE in the Supabase SQL Editor after you have signed up in Relay.
-- Replace the email below with the email you signed up with.
-- This makes you the platform admin and the lead of E-Cell (a development setup step).
update public.profiles set is_platform_admin = true where email = 'you@example.com';

insert into public.club_memberships (club_id, user_id, role)
select c.id, p.id, 'club_lead'
from public.clubs c, public.profiles p
where c.slug = 'e-cell' and p.email = 'you@example.com'
on conflict (club_id, user_id) do update set role = 'club_lead', status = 'active';
