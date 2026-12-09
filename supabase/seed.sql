-- Demo data for the Launchpad portfolio build.
-- Run this after creating the demo@example.com account and running 001_init.sql.
-- This replaces the demo account's existing projects.

do $$
declare
  demo_user uuid;
begin
  select id into demo_user
  from auth.users
  where email = 'demo@example.com'
  limit 1;

  if demo_user is null then
    raise notice 'No user found for demo@example.com. Create that account first, then run this seed again.';
    return;
  end if;

  delete from public.projects where user_id = demo_user;

  insert into public.projects (user_id, name, status, progress, due_date)
  values
    (demo_user, 'Fieldnote — Mobile app launch', 'in_progress', 45, current_date - 5),
    (demo_user, 'Harbor & Finch — Website redesign', 'in_progress', 72, current_date + 38),
    (demo_user, 'Meridian Health — Onboarding flow', 'planned', 10, current_date + 93),
    (demo_user, 'Juniper Lane — Brand identity', 'planned', 0, current_date + 114),
    (demo_user, 'Aster Coffee — Packaging system', 'shipped', 100, current_date - 11),
    (demo_user, 'Saltbox Studio — Campaign microsite', 'shipped', 100, current_date - 18);
end $$;
