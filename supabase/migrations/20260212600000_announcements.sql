-- ---------- ANNOUNCEMENTS ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  created_by uuid references auth.users on delete set null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "Members can view announcements"
  on public.announcements for select
  using (public.is_household_member(household_id));

create policy "Members can create announcements"
  on public.announcements for insert
  to authenticated
  with check (
    public.is_household_member(household_id)
    and created_by = auth.uid()
  );

create policy "Authors can update own announcement"
  on public.announcements for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "Authors can delete own announcement"
  on public.announcements for delete
  to authenticated
  using (created_by = auth.uid());

create index idx_announcements_household on public.announcements (household_id);
create index idx_announcements_created_at on public.announcements (created_at desc);

create trigger set_announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();
