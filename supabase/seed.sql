-- DEVELOPMENT SEED DATA. Safe to run on a development project only.
-- Creates the college, two clubs and their departments. It creates no people:
-- real accounts come from signing up. After you sign up, run supabase/make_me_admin.sql.
insert into public.colleges (name, short_name) values ('JSPM RSCOE Tathawade', 'JSPM RSCOE')
  on conflict (name) do nothing;

insert into public.clubs (college_id, name, slug, description, about, advisor_name, meeting_schedule, founded_year)
select c.id, v.name, v.slug, v.description, v.about, v.advisor, v.meets, v.founded
from public.colleges c,
  (values
    ('E-Cell', 'e-cell', 'Helping student founders go from idea to first customer.',
     'E-Cell runs the campus startup ecosystem: speaker sessions, Pitch Night and founder mentorship.', 'Prof. Sameer Kulkarni', 'Fridays, 5:00 PM', 2016),
    ('Design Club', 'design-club', 'A studio for product, visual and interaction designers.',
     'Workshops, portfolio reviews and design sprints.', 'Prof. Anita Deshpande', 'Wednesdays, 4:00 PM', 2018)
  ) as v(name, slug, description, about, advisor, meets, founded)
where c.name = 'JSPM RSCOE Tathawade'
on conflict (college_id, slug) do nothing;

insert into public.departments (club_id, name)
select cl.id, d.name from public.clubs cl, (values ('Events'), ('Marketing'), ('Operations'), ('Design'), ('Tech')) as d(name)
where cl.slug = 'e-cell' on conflict do nothing;
insert into public.departments (club_id, name)
select cl.id, d.name from public.clubs cl, (values ('UX'), ('Visual'), ('Research')) as d(name)
where cl.slug = 'design-club' on conflict do nothing;
