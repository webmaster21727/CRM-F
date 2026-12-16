# Supabase Team Access Setup

## 1. Create the team table

Open Supabase Dashboard -> SQL Editor -> New query, then run [supabase/team_access.sql](./supabase/team_access.sql).

This creates `public.team_members`. Passwords are not stored in this table. Supabase Auth stores them securely.
If the table already exists, you can rerun the SQL file; it also applies the required table permissions.

## 2. Create the Admin account

In Supabase Dashboard:

1. Open Authentication -> Users -> Add user.
2. Add email: `admin@femora.local`
3. Set the Admin password.
4. Run this SQL in SQL Editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"Admin"}'::jsonb,
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"name":"Admin"}'::jsonb
where email = 'admin@femora.local';
```

Login with username `admin` and the password created in Supabase Auth.

## 3. Configure environment variables

Copy `.env.example` to `.env.local` and set:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code or `PUBLIC_*` variables.
CRM order and customer data is available only after signing in with a Supabase account.

For Vercel, add the same variables in Project Settings -> Environment Variables.

## 4. Deploy and test

1. Deploy/restart the CRM.
2. Login with username `admin` and the Supabase Auth password. With Supabase configured, the Supabase password is required; the browser's saved local demo accounts are not Supabase accounts.
3. Open Settings -> Team Access.
4. Add a member with username, password and role.
5. Logout and login with that username/password.
6. Members created here are saved in Supabase and can sign in from another computer. Existing local-only demo members need to be added again here.
7. Staff users cannot see or manage Team Access.

Team API routes verify the logged-in Supabase user and its role before changing team accounts. The session is restored after refreshing the same browser tab; signing out or closing the tab ends that session. New website orders are checked automatically every 15 seconds while the CRM is open.

If adding a member shows `permission denied for table team_members`, rerun the SQL file in Supabase SQL Editor and confirm Vercel's `SUPABASE_SERVICE_ROLE_KEY` contains the server-only service-role secret—not the anon or publishable key. Never share that key in chat or browser code. Redeploy after changing Vercel environment variables.
