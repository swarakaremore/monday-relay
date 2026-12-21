-- Permission tests for 20261221000001_meetings_content.sql. Run on a scratch database AFTER the three migrations
-- (on plain PostgreSQL you need a stub for auth.users and auth.uid(); on Supabase it just works). Every check
-- raises an exception on failure, so a clean run means everything below held. Nothing is left behind (rolled back).
begin;
create function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), true); execute 'set local role authenticated'; end $$;
create function pg_temp.back() returns void language plpgsql as $$ begin execute 'reset role'; end $$;
create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin if not ok then raise exception 'FAILED: %', label; end if; raise notice 'ok: %', label; end $$;

insert into public.colleges (name) values ('Test College');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'lead@t'), ('00000000-0000-0000-0000-00000000000b', 'design@t'),
  ('00000000-0000-0000-0000-00000000000c', 'ops@t'), ('00000000-0000-0000-0000-00000000000d', 'outsider@t'),
  ('00000000-0000-0000-0000-00000000000e', 'designer@t'), ('00000000-0000-0000-0000-00000000000f', 'evmgr@t'),
  ('00000000-0000-0000-0000-0000000000a1', 'otherlead@t');
insert into public.clubs (id, college_id, name, slug) select '10000000-0000-0000-0000-000000000001', id, 'Club A', 'a' from public.colleges;
insert into public.clubs (id, college_id, name, slug) select '10000000-0000-0000-0000-000000000002', id, 'Club B', 'b' from public.colleges;
insert into public.club_memberships (club_id, user_id, role) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'club_lead'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'member'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'member'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000e', 'member'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000f', 'member'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', 'club_lead');
insert into public.departments (id, club_id, name) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Design'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Ops');
insert into public.department_memberships (department_id, user_id) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000c');
insert into public.events (id, club_id, title, starts_at, status) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Event 1', now() + interval '2 days', 'published'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Event 2', now() + interval '3 days', 'published');
insert into public.meetings (id, club_id, title, starts_at, participant_department_ids) values
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'All hands', now() + interval '1 hour', null),
  ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Design only', now() + interval '1 hour', array['20000000-0000-0000-0000-000000000001'::uuid]);
insert into public.content_permissions (club_id, user_id, permission, event_ids) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000e', 'branding', null),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000f', 'event_visuals', array['30000000-0000-0000-0000-000000000001'::uuid]);

-- ---- meetings are private and department-scoped ----
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect('design member sees both meetings', (select count(*) from public.meetings) = 2);
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect('ops member sees only the all-hands meeting', (select count(*) from public.meetings) = 1);
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.expect('outsider sees no meetings', (select count(*) from public.meetings) = 0);
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect('another club''s lead sees no meetings of club A', (select count(*) from public.meetings) = 0);
select pg_temp.back();
select pg_temp.as_user(null);
select pg_temp.expect('anonymous sees no meetings', (select count(*) from public.meetings) = 0);
select pg_temp.back();

-- ---- only leads write meetings ----
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin
  begin insert into public.meetings (club_id, title, starts_at) values ('10000000-0000-0000-0000-000000000001', 'x', now());
    raise exception 'FAILED: member inserted a meeting';
  exception when insufficient_privilege or check_violation then null; end;
end $$;
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin insert into public.meetings (club_id, title, starts_at) values ('10000000-0000-0000-0000-000000000001', 'x', now());
    raise exception 'FAILED: another club''s lead inserted a meeting into club A';
  exception when insufficient_privilege or check_violation then null; end;
end $$;
select pg_temp.back();
select pg_temp.expect('meeting writes limited to the club''s lead', true);

-- ---- attendance flow ----
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect('member cannot start attendance', (public.start_meeting_attendance('40000000-0000-0000-0000-000000000001') ->> 'reason') = 'not_allowed');
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect('other club''s lead cannot start attendance', (public.start_meeting_attendance('40000000-0000-0000-0000-000000000001') ->> 'reason') = 'not_allowed');
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
create temp table started as select public.start_meeting_attendance('40000000-0000-0000-0000-000000000002', 15) as r;
grant select on started to authenticated;
select pg_temp.expect('lead starts attendance', (select (r ->> 'ok')::boolean from started));
select pg_temp.expect('a second session for the same meeting is refused', (public.start_meeting_attendance('40000000-0000-0000-0000-000000000002') ->> 'reason') = 'already_started');
select pg_temp.back();

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect('ops member cannot check in to a Design-only meeting', (public.check_in_attendance((select r ->> 'token' from started)) ->> 'reason') = 'not_participant');
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.expect('outsider cannot check in', (public.check_in_attendance((select r ->> 'token' from started)) ->> 'reason') = 'not_member');
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect('design member checks in', (public.check_in_attendance((select r ->> 'token' from started)) ->> 'ok')::boolean);
select pg_temp.expect('duplicate check-in refused', (public.check_in_attendance((select r ->> 'token' from started)) ->> 'reason') = 'already_checked_in');
select pg_temp.expect('wrong token refused', (public.check_in_attendance('nope') ->> 'reason') = 'invalid');
do $$ begin
  begin insert into public.attendance_records (session_id, club_id, user_id)
    select id, club_id, auth.uid() from public.attendance_sessions limit 1;
    raise exception 'FAILED: member wrote an attendance record directly';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect('lead closes attendance', public.close_attendance((select (r ->> 'session_id')::uuid from started)));
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
update public.attendance_sessions set closed_at = null; -- member cannot reopen
select pg_temp.back();
select pg_temp.expect('member cannot reopen a closed session', (select closed_at is not null from public.attendance_sessions limit 1));

-- ---- content permissions ----
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect('plain member cannot change branding', not public.set_club_branding('10000000-0000-0000-0000-000000000001', 'Hacked', null, null, null));
select pg_temp.expect('plain member cannot change event images', not public.set_event_images('30000000-0000-0000-0000-000000000001', 'x', null));
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect('designer (branding grant) can change branding', public.set_club_branding('10000000-0000-0000-0000-000000000001', 'Club A', 'desc', 'logo.png', 'cover.png'));
select pg_temp.expect('designer cannot change event images (separate permission)', not public.set_event_images('30000000-0000-0000-0000-000000000001', 'x', null));
select pg_temp.expect('designer cannot change another club''s branding', not public.set_club_branding('10000000-0000-0000-0000-000000000002', 'Hacked', null, null, null));
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000f');
select pg_temp.expect('event manager can change their own event', public.set_event_images('30000000-0000-0000-0000-000000000001', 'cover1.png', 'thumb1.png'));
select pg_temp.expect('event manager cannot change another event', not public.set_event_images('30000000-0000-0000-0000-000000000002', 'x', null));
select pg_temp.expect('event manager cannot change branding', not public.set_club_branding('10000000-0000-0000-0000-000000000001', 'Hacked', null, null, null));
select pg_temp.expect('can_write_media: own event folder allowed', public.can_write_media('10000000-0000-0000-0000-000000000001/events/30000000-0000-0000-0000-000000000001/cover.jpg'));
select pg_temp.expect('can_write_media: other event folder denied', not public.can_write_media('10000000-0000-0000-0000-000000000001/events/30000000-0000-0000-0000-000000000002/cover.jpg'));
select pg_temp.expect('can_write_media: branding folder denied', not public.can_write_media('10000000-0000-0000-0000-000000000001/branding/cover.jpg'));
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect('lead can change branding', public.set_club_branding('10000000-0000-0000-0000-000000000001', 'Club A', 'd', null, null));
select pg_temp.expect('lead can change any event image', public.set_event_images('30000000-0000-0000-0000-000000000002', 'c2.png', null));
select pg_temp.expect('thumbnail removal: carousel falls back to the cover', (select carousel_thumbnail_url is null and cover_image_url = 'c2.png' from public.events where id = '30000000-0000-0000-0000-000000000002'));
select pg_temp.back();
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin
  begin insert into public.content_permissions (club_id, user_id, permission) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'branding');
    raise exception 'FAILED: member granted themselves a permission';
  exception when insufficient_privilege or check_violation then null; end;
end $$;
select pg_temp.back();
select pg_temp.expect('members cannot grant themselves permissions', true);
rollback;
