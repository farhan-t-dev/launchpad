# Launchpad

A focused workspace for a design studio to track client projects from kickoff through handoff. Search and filter engagements, update their status and progress, and keep upcoming due dates in view.

Built with Next.js (App Router, TypeScript), Tailwind CSS, and Supabase (Auth + Postgres). The interface pairs a garden-map-inspired status overview with a responsive project list.

## Highlights

- Scan planned, active, and shipped work at a glance.
- Search projects and filter the list by status.
- Update project status inline; create projects and undo accidental deletion.
- Responsive dashboard and sign-in experience with keyboard and reduced-motion support.
- Supabase row-level security scopes project data to the signed-in user.

## Stack

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS 4
- Supabase Auth (email + password) and Postgres with row level security
- Vercel-ready

## Local setup

Requires Node.js 20.9 or newer.

### 1. Create a Supabase project

Go to [supabase.com/dashboard](https://supabase.com/dashboard), create a new project, and wait for it to finish provisioning.

### 2. Run the SQL

Open **SQL Editor → New query**, paste the contents of [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql), and click **Run**.

This creates the `projects` table, enables row level security, and adds owner-only select, insert, update, and delete policies.

### 3. Disable email confirmation

In Supabase, open **Authentication → Sign In / Providers → Email** and turn **Confirm email** off. Save the setting.

This lets the demo sign-up return a session immediately instead of waiting for an inbox click. You can turn it back on for a real product.

### 4. Configure the environment

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and fill in both values from **Project Settings → API Keys** (or the **Connect** dialog):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Use the anon/public key only. If your project shows a publishable key (`sb_publishable_…`) instead of the legacy anon key, it works in the same variable. Never put the service role key in a `NEXT_PUBLIC_` variable or in client code.

Start the app:

```bash
npm run dev
```

### 5. Create the demo account and seed data

1. Open [http://localhost:3000](http://localhost:3000).
2. Choose **Create an account** and sign up as `demo@example.com` with a password of your choice (at least 6 characters).
3. In the Supabase **SQL Editor**, paste and run [`supabase/seed.sql`](supabase/seed.sql).
4. Refresh the dashboard.

The seed finds the `demo@example.com` user, **deletes that account’s existing projects**, and inserts six sample projects with a mix of statuses and due dates. Use it only for a demo account. If it reports that no user exists, create the account first and run it again.

Sign back in with `demo@example.com` and the password you chose to take screenshots.

## Deploy to Vercel

1. Push the project to a GitHub repository.
2. In Vercel, choose **Add New Project** and import the repository. Keep the default Next.js framework preset and build command (`npm run build`).
3. Under **Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Add them to Production (and Preview/Development if you want those deployments to work too).
5. Click **Deploy**. If you add or change environment variables later, trigger a new deployment.

The repository does not include a hosted backend or demo credentials. To publish a live demo, connect the deployment to your own Supabase project, create a demo account, and seed its sample data. Optionally set Supabase **Authentication → URL Configuration → Site URL** to your Vercel URL.

## How auth and data access work

- `proxy.ts` is Next.js 16's middleware (it was renamed from `middleware.ts` in Next 16). It verifies the Supabase session and redirects signed-out visitors from `/dashboard` to `/login`. Signed-in visitors on `/login` are sent to `/dashboard`.
- The login page supports email/password sign-up, sign-in, and sign-out. No service role key is ever used or exposed.
- Every `projects` query runs with the signed-in user's JWT. RLS only returns or mutates rows where `auth.uid() = user_id`, so the UI is never the security boundary.
- The dashboard status dropdown, new project drawer, and delete/undo action write directly to Supabase.

## Project structure

```text
app/
  dashboard/page.tsx          Workspace overview, searchable/filterable project list
  dashboard/project-form.tsx  New project drawer
  login/page.tsx              Responsive sign-in / sign-up experience
  layout.tsx                  Inter font + metadata
  globals.css                 Design tokens, dashboard/auth layouts, dialog, motion
  page.tsx                    Root redirect
components/
  logo.tsx
lib/
  projects.ts                 Types, status metadata, sorting
  supabase.ts                 Browser Supabase client
proxy.ts                      Auth-aware middleware
supabase/
  migrations/001_init.sql     Table, RLS, policies
  seed.sql                    Six demo projects for demo@example.com
```

## Scripts

```bash
npm run dev     # local development
npm run build   # production build (passes)
npm run lint    # eslint
npm start       # serve the production build
```
