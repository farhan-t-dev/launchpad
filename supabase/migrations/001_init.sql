-- Launchpad: projects table, row level security, and owner-only policies.
-- Run this in the Supabase SQL editor.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  status text not null default 'planned',
  progress int not null default 0,
  due_date date,
  created_at timestamptz not null default now(),
  constraint projects_name_check check (char_length(trim(name)) between 1 and 120),
  constraint projects_status_check check (status in ('planned', 'in_progress', 'shipped')),
  constraint projects_progress_check check (progress between 0 and 100)
);

create index if not exists projects_user_due_date_idx
  on public.projects (user_id, due_date);

alter table public.projects enable row level security;

drop policy if exists "Users can read their own projects" on public.projects;
create policy "Users can read their own projects"
  on public.projects
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own projects" on public.projects;
create policy "Users can create their own projects"
  on public.projects
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own projects" on public.projects;
create policy "Users can update their own projects"
  on public.projects
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own projects" on public.projects;
create policy "Users can delete their own projects"
  on public.projects
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
