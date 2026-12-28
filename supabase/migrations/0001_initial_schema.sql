-- FlowOS MVP Initial Schema, RLS Policies, Triggers, Realtime, and Storage
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('provider', 'client')),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete set null,
  invited_email text,
  status text not null default 'on_track' check (status in ('on_track', 'at_risk', 'completed')),
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  assignee_id uuid references public.profiles(id) on delete set null,
  due_date date,
  estimate_hours numeric(6,2),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  file_url text,
  file_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  file_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'changes_requested')),
  feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_projects_owner_id on public.projects(owner_id);
create index if not exists idx_projects_client_id on public.projects(client_id);
create index if not exists idx_projects_invited_email on public.projects(lower(invited_email));
create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_milestones_project_id on public.milestones(project_id);
create index if not exists idx_messages_project_created on public.messages(project_id, created_at);
create index if not exists idx_deliverables_project_id on public.deliverables(project_id);
create index if not exists idx_invoices_project_id on public.invoices(project_id);

-- ============================================================================
-- 2. AUTH TRIGGER: AUTO-CREATE PROFILE & ATTACH PENDING PROJECT INVITES
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_name text;
  user_role text;
begin
  user_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1)
  );
  user_role := case
    when (new.raw_user_meta_data ->> 'role') in ('provider', 'client')
      then (new.raw_user_meta_data ->> 'role')
    else 'client'
  end;

  insert into public.profiles (id, name, email, role)
  values (new.id, user_name, lower(new.email), user_role)
  on conflict (id) do update
    set name = excluded.name,
        email = excluded.email,
        role = excluded.role;

  -- If a provider already invited this client email before signup, link them now
  if user_role = 'client' then
    update public.projects
    set client_id = new.id
    where lower(invited_email) = lower(new.email)
      and client_id is null;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill profiles for any users who signed up before this migration ran
insert into public.profiles (id, name, email, role)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1)),
  lower(u.email),
  case
    when (u.raw_user_meta_data ->> 'role') in ('provider', 'client')
      then (u.raw_user_meta_data ->> 'role')
    else 'client'
  end
from auth.users u
on conflict (id) do nothing;

-- ============================================================================
-- 3. RLS HELPER FUNCTIONS (SECURITY DEFINER TO AVOID RECURSION)
-- ============================================================================

create or replace function public.is_provider()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'provider'
  );
$$;

create or replace function public.is_project_owner(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and owner_id = auth.uid()
  );
$$;

create or replace function public.is_project_client(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and client_id = auth.uid()
  );
$$;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_project_owner(p_project_id) or public.is_project_client(p_project_id);
$$;

-- Restrict client updates on deliverables to only status (approved/changes_requested) & feedback
create or replace function public.enforce_client_deliverable_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_project_owner(old.project_id) then
    return new;
  end if;

  -- Client may only change status and feedback
  if new.id <> old.id
     or new.project_id <> old.project_id
     or new.title <> old.title
     or coalesce(new.file_url, '') <> coalesce(old.file_url, '') then
    raise exception 'Clients can only update deliverable approval status and feedback.';
  end if;

  if new.status not in ('approved', 'changes_requested') then
    raise exception 'Clients can only set status to approved or changes_requested.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_client_deliverable_update on public.deliverables;
create trigger trg_enforce_client_deliverable_update
  before update on public.deliverables
  for each row execute procedure public.enforce_client_deliverable_update();

-- ============================================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.messages enable row level security;
alter table public.deliverables enable row level security;
alter table public.invoices enable row level security;

-- PROFILES
create policy "Users can view own profile or project member profiles"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.projects p
      where (p.owner_id = auth.uid() and p.client_id = profiles.id)
         or (p.client_id = auth.uid() and p.owner_id = profiles.id)
    )
  );

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- PROJECTS
create policy "Providers manage own projects"
  on public.projects for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and public.is_provider());

create policy "Clients view assigned projects"
  on public.projects for select
  to authenticated
  using (client_id = auth.uid());

-- MILESTONES
create policy "Providers manage milestones on own projects"
  on public.milestones for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view milestones on assigned projects"
  on public.milestones for select
  to authenticated
  using (public.is_project_client(project_id));

-- TASKS (clients are strictly read-only)
create policy "Providers manage tasks on own projects"
  on public.tasks for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view tasks on assigned projects"
  on public.tasks for select
  to authenticated
  using (public.is_project_client(project_id));

-- MESSAGES (both provider and client can read & post)
create policy "Project members view messages"
  on public.messages for select
  to authenticated
  using (public.is_project_member(project_id));

create policy "Project members send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_project_member(project_id)
  );

-- DELIVERABLES
create policy "Providers manage deliverables on own projects"
  on public.deliverables for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view deliverables on assigned projects"
  on public.deliverables for select
  to authenticated
  using (public.is_project_client(project_id));

create policy "Clients approve or request changes on deliverables"
  on public.deliverables for update
  to authenticated
  using (public.is_project_client(project_id))
  with check (public.is_project_client(project_id));

-- INVOICES (clients are read-only)
create policy "Providers manage invoices on own projects"
  on public.invoices for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view invoices on assigned projects"
  on public.invoices for select
  to authenticated
  using (public.is_project_client(project_id));

-- ============================================================================
-- 5. REALTIME PUBLICATION
-- ============================================================================

alter publication supabase_realtime add table public.messages;

-- ============================================================================
-- 6. STORAGE BUCKETS & POLICIES (path prefix: <project_id>/filename)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('chat-attachments', 'chat-attachments', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('deliverables', 'deliverables', false)
on conflict (id) do nothing;

create policy "Project members read chat attachments"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'chat-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "Project members upload chat attachments"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "Project members read deliverable files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'deliverables'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "Project owners upload deliverable files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'deliverables'
    and public.is_project_owner((storage.foldername(name))[1]::uuid)
  );

-- ============================================================================
-- 7. SCHEMA & TABLE GRANTS (RLS still enforces row-level authorization)
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
