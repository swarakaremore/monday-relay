# Relay

Relay is a college club management platform, built first for JSPM RSCOE Tathawade. Each club gets a private workspace for members, departments, events, tasks, attendance, resources and analytics. WhatsApp stays the chat tool; Relay holds the operational records.

**Status:** Phase 2 (foundation and design system). Login and sign-up are placeholders until Supabase auth is connected in Phase 5.

## Tech stack
React, JavaScript, HTML, CSS, Vite. Backend (from Phase 5): Supabase (PostgreSQL, Auth, Row Level Security). Deployment: Vercel.

## Installation
1. Install Node.js (LTS) from nodejs.org.
2. In this folder, run:
   ```
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Start the local dev server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Environment variables
Copy `.env.example` to `.env` and fill in the values. Never commit `.env`. Only the Supabase **anon** key may be used in frontend code, never the service-role key.

## Database setup
Added in Phase 5. Schema changes live in `supabase/migrations/`.

## Deployment
Push to GitHub, import the repo in Vercel (framework preset: Vite) and add the environment variables in the Vercel project settings.

## Project structure
```
src/
  pages/       one file per route
  components/  reusable UI pieces
  features/    feature modules (events, tasks, attendance, ...)
  services/    Supabase queries and API calls
  auth/        session handling and route protection
  styles/      design tokens and global CSS
  tests/       tests
supabase/migrations/  database migrations
```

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
