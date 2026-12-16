create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  username text not null unique,
  role text not null check (role in ('Admin', 'Manager', 'Staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.team_members enable row level security;

grant usage on schema public to authenticated, service_role;
grant select on public.team_members to authenticated;
grant all privileges on public.team_members to service_role;

create or replace function public.team_member_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.team_members
  where auth_user_id = auth.uid()
    and active = true
  limit 1;
$$;

drop policy if exists "team members can read own row" on public.team_members;
create policy "team members can read own row"
on public.team_members
for select
using (auth_user_id = auth.uid());

drop policy if exists "admins and managers can read team" on public.team_members;
create policy "admins and managers can read team"
on public.team_members
for select
using (
  public.team_member_role() in ('Admin', 'Manager')
  or coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'Admin'
);

drop policy if exists "admins and managers can manage team" on public.team_members;
create policy "admins and managers can manage team"
on public.team_members
for all
using (
  public.team_member_role() in ('Admin', 'Manager')
  or coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'Admin'
)
with check (
  public.team_member_role() in ('Admin', 'Manager')
  or coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'Admin'
);
