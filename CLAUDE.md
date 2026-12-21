# CLAUDE.md: Relay project instructions

## Product
Relay is a college club management platform (initially JSPM RSCOE only, architected for multiple colleges). Clubs have separate, private workspaces. Club membership is invitation-only. Public event registration and club-level attendance are separate systems.

## Stack and limits
React + JavaScript + Vite + plain CSS. Backend: Supabase (PostgreSQL, Auth, RLS). Do NOT add TypeScript, Tailwind or new frameworks/dependencies without approval.

## Roles
Platform Admin, Club Lead, Department Lead, Club Member, Public User. Roles are per club: a role in one club never applies to another. No hardcoded or fake roles or authentication.

## Architecture rules
- Modular: pages in `src/pages`, reusable UI in `src/components`, feature logic in `src/features`, all database calls in `src/services`, auth in `src/auth`.
- Every sensitive table needs Row Level Security. Schema changes only through `supabase/migrations/`.
- Never expose the service-role key in frontend code. Secrets go in `.env` (see `.env.example`).
- Attendance (QR sessions) is validated server-side, with expiring, unpredictable tokens and one record per member per session.
- Analytics must come from real database data. Seed data must be clearly labelled as development data.

## Code conventions
- Descriptive file and variable names; comment non-obvious logic.
- Colours, type and spacing come from `src/styles/tokens.css`. No hardcoded hex values in components.
- Design: white background, charcoal text, restrained mineral-yellow accent, calm and minimal. Avoid gradients, generic illustrations and card overload.
- Preserve working features; ask before major architectural changes.

## Phases
1 Audit, 2 Structure and design system, 3 Member workspace, 4 Club lead workspace, 5 Auth and database, 6 Feature integration, 7 Attendance and security, 8 Testing and deployment.

## Roles (three only)

- **Student**: anyone with an account. Browses events and clubs, registers for events, sees My Registrations, Notifications, Profile.
- **Member** and **Lead** are *per-club* roles stored on the person's membership in that club, never on the person or the club. One account can be a member of one club and a lead of another. Registering for an event never makes someone a member.
- Public (no login): Landing, Events, Discover Clubs, public event pages, public club pages.
- Club workspace (`/club/:clubId`): Home, Tasks, Calendar (with an Events tab), Resources and Attendance for everyone in the club; People and Settings for leads only. Leads see extra controls inside the shared pages (create tasks, manage events, full attendance), not a different menu.
- Platform admin (`/admin`) is separate and not a club role.

## Layout

One sidebar for everything: Events, Clubs, then each of your clubs with its pages. Notifications (bell) and Profile (avatar) are in the top bar. My registrations is a tab on Events; My clubs is a tab on Clubs.

## Dev preview (development only)

Real sign-in is not connected until the Supabase backend is added. In `npm run dev` a small "Dev preview" box (bottom left) switches between sample accounts. It does not exist in production builds, which always start signed out.

## Security note

Route guards only decide what the screen shows. Real permission checks must be enforced by Supabase Row Level Security (see `supabase/`). Never put a service-role key in front-end code.

## Tests

`npm test` runs the role and access tests.

## Calendar

One calendar module (`src/features/calendar`) powers both the club calendar (`/club/:id/calendar`) and the college calendar (`/calendar`). Day, Week, Month and Agenda read the same items built by `buildCalendarItems`, which applies club isolation. Leads create, edit and delete events, meetings and deadlines for their own clubs only; members and visitors are read-only. Tasks appear on it but are edited on the Tasks page.

## Meetings, attendance and content (latest)

- Meetings (`/club/:id/meetings`, `/meetings/:meetingId`) are separate from Attendance. Leads schedule, edit, reschedule and cancel; "Start attendance" opens a time-limited QR session linked to the meeting. Members check in at `/checkin/:clubId/:meetingId/:token`.
- Attendance page = dashboard, defaulters, history and meeting-wise report only. It does not schedule meetings.
- Content & Branding (`/club/:id/content`): club identity, workspace cover, per-event cover, optional carousel thumbnail (falls back to the event cover), and content permissions (`branding` and `event-visuals` are granted separately; leads can do everything).
- Lead = Club Admin. Members receive grants.
- Backend: `supabase/migrations/20261221000001_meetings_content.sql`, tests in `supabase/tests/meetings_content_rls.sql`. NOT yet wired to the front end. Browser demo check-in is client-side only; real check-in must go through `check_in_attendance(token)`.
- Dependency added: `qrcode` (run `npm install`).

## Motion and calendar layout

- `src/styles/motion.css` holds all animation (one easing, three durations, opacity/transform only, disabled under `prefers-reduced-motion`). Pages fade in via the `.route` wrapper in `AppShell`; changed images use `key={src}` + `.img-fade`.
- Calendar fills the viewport on wide screens: `CalendarApp` measures its real top offset and sets `--cal-h`; `calendar.css` passes the height down through flex columns. Below 960px it stays a natural scrolling layout.

## Auth pages

`AuthLayout` (in `pages/AuthShell.jsx`) is a layout route for /login, /signup, /forgot-password: brand panel stays, only the form side transitions. Styles in `styles/auth.css`; fields in `components/AuthFields.jsx`. Sign-in is still not connected (the short wait only demonstrates the loading state).

## Dark mode

- Preference (`light` | `dark` | `system`, default system) is chosen ONLY in Settings > Appearance (`/settings`, avatar menu > Settings). No toggle in the navbar or on the login page.
- `features/theme` holds the logic; `index.html` applies the saved theme before first paint; `styles/dark.css` redefines tokens under `:root[data-theme=dark]` (cards use `--surface`).
- Saved in localStorage (`relay.theme`). Backend: `profiles.theme_preference` (migration 20261222000001); `loadRemotePreference`/`saveRemotePreference` in `theme.js` are the no-op seams to fill in.
- New UI must use tokens (`--color-*`, `--surface`) instead of hex so dark mode keeps working.

## Landing hero motion

`styles/landing-motion.css` animates the hero only (headline lines, background orb and outline, workspace preview). Pure CSS, removed under prefers-reduced-motion, reduced on phones. The preview stays static sample content; its "glance" tint changes no data.

## Real authentication (Supabase)

- With `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` set, sign-up, login, logout, session persistence and profiles are REAL (`src/services/authService.js`, `src/auth/AuthContext.jsx`). Without them the dev sample-account preview runs. The Dev preview switcher is off whenever Supabase is configured. Tests never use the real backend.
- Everything else (clubs, events, calendar, tasks, attendance, analytics) is still sample data; a real account is a Student with no club memberships until memberships are stored.
- Setup: `docs/AUTH_SETUP.md`. SQL: `supabase/auth_demo_setup.sql` (auth-only; the full design in `supabase/migrations/` is for a fresh project later).
- Pages must not call Supabase directly; use `src/services`.
