-- Phase 1: Advanced Project Workspace (Task Priorities, Start Dates, Dependencies, Comments, Attachments, Activity Logs)
-- Safe additive migration: preserves all existing data.

-- 1. Extend public.tasks with priority and start_date
alter table public.tasks
  add column if not exists priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  add column if not exists start_date date;

-- 2. Task Dependencies (within same project, no self-dependency)
create table if not exists public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint task_dep_no_self check (task_id <> depends_on_task_id),
  constraint task_dep_unique unique (task_id, depends_on_task_id)
);

-- 3. Task Comments (collaborative: provider & client project members can read & post)
create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

-- 4. Task Attachments (files stored in private task-attachments bucket)
create table if not exists public.task_attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

-- 5. Project Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_task_dependencies_project on public.task_dependencies(project_id);
create index if not exists idx_task_dependencies_task on public.task_dependencies(task_id);
create index if not exists idx_task_comments_task on public.task_comments(task_id, created_at);
create index if not exists idx_task_attachments_task on public.task_attachments(task_id);
create index if not exists idx_activity_logs_project on public.activity_logs(project_id, created_at desc);

-- Enable RLS
alter table public.task_dependencies enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_attachments enable row level security;
alter table public.activity_logs enable row level security;

-- RLS: task_dependencies (providers manage; clients read-only)
create policy "Providers manage task dependencies"
  on public.task_dependencies for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view task dependencies"
  on public.task_dependencies for select
  to authenticated
  using (public.is_project_client(project_id));

-- RLS: task_comments (all project members view & post; author can delete own)
create policy "Project members view task comments"
  on public.task_comments for select
  to authenticated
  using (public.is_project_member(project_id));

create policy "Project members post task comments"
  on public.task_comments for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.is_project_member(project_id)
  );

create policy "Authors delete own task comments"
  on public.task_comments for delete
  to authenticated
  using (author_id = auth.uid() and public.is_project_member(project_id));

-- RLS: task_attachments (providers manage; clients read-only)
create policy "Providers manage task attachments"
  on public.task_attachments for all
  to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

create policy "Clients view task attachments"
  on public.task_attachments for select
  to authenticated
  using (public.is_project_client(project_id));

-- RLS: activity_logs (all project members view & record their own actions)
create policy "Project members view activity logs"
  on public.activity_logs for select
  to authenticated
  using (public.is_project_member(project_id));

create policy "Project members insert activity logs"
  on public.activity_logs for insert
  to authenticated
  with check (
    (actor_id is null or actor_id = auth.uid())
    and public.is_project_member(project_id)
  );

-- Private Storage bucket for task attachments
insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', false)
on conflict (id) do nothing;

create policy "Project members read task attachment files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'task-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "Project owners upload task attachment files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'task-attachments'
    and public.is_project_owner((storage.foldername(name))[1]::uuid)
  );

create policy "Project owners delete task attachment files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'task-attachments'
    and public.is_project_owner((storage.foldername(name))[1]::uuid)
  );

-- Grants
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
