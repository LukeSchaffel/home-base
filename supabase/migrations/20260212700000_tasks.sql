-- ---------- TASKS ----------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  name text not null,
  description text,
  due_at timestamptz,
  recurrence_type text check (recurrence_type in ('daily', 'weekly', 'monthly')),
  recurrence_days int[],
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

create policy "Members can view tasks"
  on public.tasks for select
  using (public.is_household_member(household_id));

create policy "Members can create tasks"
  on public.tasks for insert
  to authenticated
  with check (
    public.is_household_member(household_id)
    and created_by = auth.uid()
  );

create policy "Members can update tasks"
  on public.tasks for update
  to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "Members can delete tasks"
  on public.tasks for delete
  to authenticated
  using (public.is_household_member(household_id));

create index idx_tasks_household on public.tasks (household_id);
create index idx_tasks_created_at on public.tasks (created_at desc);

create trigger set_tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------- TASK ASSIGNMENTS ----------
create table public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  household_id uuid not null references public.households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  unique (task_id, user_id)
);

alter table public.task_assignments enable row level security;

create policy "Members can view task assignments"
  on public.task_assignments for select
  using (public.is_household_member(household_id));

create policy "Members can create task assignments"
  on public.task_assignments for insert
  to authenticated
  with check (public.is_household_member(household_id));

create policy "Members can delete task assignments"
  on public.task_assignments for delete
  to authenticated
  using (public.is_household_member(household_id));

create index idx_task_assignments_task on public.task_assignments (task_id);
create index idx_task_assignments_user on public.task_assignments (user_id);

-- ---------- TASK COMPLETIONS ----------
create table public.task_completions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  household_id uuid not null references public.households on delete cascade,
  completed_by uuid not null references auth.users on delete cascade,
  notes text,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.task_completions enable row level security;

create policy "Members can view task completions"
  on public.task_completions for select
  using (public.is_household_member(household_id));

create policy "Members can create task completions"
  on public.task_completions for insert
  to authenticated
  with check (
    public.is_household_member(household_id)
    and completed_by = auth.uid()
  );

create policy "Members can delete task completions"
  on public.task_completions for delete
  to authenticated
  using (public.is_household_member(household_id));

create index idx_task_completions_task on public.task_completions (task_id);
create index idx_task_completions_completed_at on public.task_completions (completed_at desc);
