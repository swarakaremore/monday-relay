# Relay: turning on real sign-in (Supabase), step by step

Real: sign-up, log in, log out, staying signed in after a refresh, profiles, protected pages.
Still sample data: clubs, events, calendar, tasks, attendance, analytics.

## 1. Create the Supabase project (5 minutes)
1. Go to https://supabase.com, sign in, click **New project**. Pick any name and a database password (save it somewhere), choose the nearest region (Mumbai if offered).
2. Wait until the project says it is ready.

## 2. Create the profiles table
1. In Supabase, open **SQL Editor** (left menu) and click **New query**.
2. Open `supabase/auth_demo_setup.sql` from this project, copy everything, paste it in, click **Run**.
3. You should see "Success". It is safe to run again.

## 3. Make sign-up smooth for the demo
**Authentication > Sign In / Providers > Email**
- For a smooth live demo, turn **Confirm email** OFF. New people are then signed in straight after registering.
- If you leave it ON, Relay shows "check your email" after sign-up and the person must click the link before logging in. That also works, but email delivery on the free tier is slow and rate-limited (a few emails per hour), so it is risky for a demo.

## 4. Put the keys in the project
1. In Supabase open **Project Settings > API**. Copy **Project URL** and the **anon / public** key.
2. In the project folder, copy `.env.example` to a new file named `.env` (exact name, no .txt).
3. Fill in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...the anon key...
   ```
4. NEVER use the `service_role` key here. Relay refuses to start if it detects one.
5. Run `npm install` (a new package was added), then `npm run dev`. Stop and restart `npm run dev` whenever you change `.env`.

## 5. Try it
1. Open http://localhost:5173, click **Get started**, create an account.
2. You land on Events, signed in. Refresh: you stay signed in.
3. Avatar menu > **Profile** to edit name, branch and year. Avatar menu > **Sign out**.
4. In Supabase: **Authentication > Users** shows the account; **Table Editor > profiles** shows its profile row.

## 6. Deploying (Vercel)
Add the same two variables under Project Settings > Environment Variables, then redeploy. In Supabase, **Authentication > URL Configuration**, set Site URL to your Vercel address.

## Troubleshooting
- Login page says "Sign-in isn't connected yet": `.env` is missing, misnamed, or you did not restart `npm run dev`.
- "Your profile row is missing" on the Profile page: step 2 was not run (or an account was made before it). Run the SQL again; it adds missing profiles.
- "Invalid login credentials": wrong password, or the email is not confirmed yet (see step 3).
- "Too many attempts": Supabase rate limit. Wait a minute.
- A real account is a plain Student with no clubs. Club workspaces need club memberships, which are not stored yet.
