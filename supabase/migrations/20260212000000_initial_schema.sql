-- ============================================================
-- HomeBase: Initial Schema
-- ============================================================

-- ---------- PROFILES ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- HOUSEHOLDS ----------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.households enable row level security;

-- ---------- HOUSEHOLD MEMBERS ----------
create type public.household_role as enum ('owner', 'member');

create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.household_role not null default 'member',
  joined_at timestamptz not null default now(),
  unique (household_id, user_id)
);

alter table public.household_members enable row level security;

-- Helper: check if the current user is a member of a given household
create or replace function public.is_household_member(h_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.household_members
    where household_id = h_id and user_id = auth.uid()
  );
$$;

-- Household policies
create policy "Members can view their households"
  on public.households for select
  using (public.is_household_member(id));

create policy "Authenticated users can create households"
  on public.households for insert
  with check (auth.uid() = created_by);

create policy "Owners can update households"
  on public.households for update
  using (
    exists (
      select 1 from public.household_members
      where household_id = id and user_id = auth.uid() and role = 'owner'
    )
  );

create policy "Owners can delete households"
  on public.households for delete
  using (
    exists (
      select 1 from public.household_members
      where household_id = id and user_id = auth.uid() and role = 'owner'
    )
  );

-- Household members policies
create policy "Members can view household members"
  on public.household_members for select
  using (public.is_household_member(household_id));

create policy "Owners can add members"
  on public.household_members for insert
  with check (
    public.is_household_member(household_id)
    and (
      -- owners can add anyone
      exists (
        select 1 from public.household_members
        where household_id = household_members.household_id
        and user_id = auth.uid() and role = 'owner'
      )
      -- or users can add themselves (for joining via invite)
      or user_id = auth.uid()
    )
  );

create policy "Owners can remove members"
  on public.household_members for delete
  using (
    exists (
      select 1 from public.household_members m
      where m.household_id = household_members.household_id
      and m.user_id = auth.uid() and m.role = 'owner'
    )
    -- or members can remove themselves
    or user_id = auth.uid()
  );

-- ---------- SUPPLY CATEGORIES ----------
create table public.supply_categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  name text not null,
  icon text, -- emoji or lucide icon name
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.supply_categories enable row level security;

create policy "Members can view supply categories"
  on public.supply_categories for select
  using (public.is_household_member(household_id));

create policy "Members can manage supply categories"
  on public.supply_categories for insert
  with check (public.is_household_member(household_id));

create policy "Members can update supply categories"
  on public.supply_categories for update
  using (public.is_household_member(household_id));

create policy "Members can delete supply categories"
  on public.supply_categories for delete
  using (public.is_household_member(household_id));

-- ---------- SUPPLIES ----------
create type public.supply_status as enum ('stocked', 'low', 'out');

create table public.supplies (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  category_id uuid references public.supply_categories on delete set null,
  name text not null,
  status public.supply_status not null default 'stocked',
  quantity text, -- freeform (e.g. "2 cans", "half a bag")
  notes text,
  updated_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.supplies enable row level security;

create policy "Members can view supplies"
  on public.supplies for select
  using (public.is_household_member(household_id));

create policy "Members can add supplies"
  on public.supplies for insert
  with check (public.is_household_member(household_id));

create policy "Members can update supplies"
  on public.supplies for update
  using (public.is_household_member(household_id));

create policy "Members can delete supplies"
  on public.supplies for delete
  using (public.is_household_member(household_id));

-- ---------- SHOPPING LISTS ----------
create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  name text not null,
  is_archived boolean not null default false,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shopping_lists enable row level security;

create policy "Members can view shopping lists"
  on public.shopping_lists for select
  using (public.is_household_member(household_id));

create policy "Members can create shopping lists"
  on public.shopping_lists for insert
  with check (public.is_household_member(household_id));

create policy "Members can update shopping lists"
  on public.shopping_lists for update
  using (public.is_household_member(household_id));

create policy "Members can delete shopping lists"
  on public.shopping_lists for delete
  using (public.is_household_member(household_id));

-- ---------- SHOPPING LIST ITEMS ----------
create table public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  shopping_list_id uuid not null references public.shopping_lists on delete cascade,
  household_id uuid not null references public.households on delete cascade,
  supply_id uuid references public.supplies on delete set null, -- linked supply, or null for ad-hoc
  name text not null,
  quantity text, -- e.g. "2", "1 pack"
  is_checked boolean not null default false,
  added_by uuid references auth.users on delete set null,
  checked_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shopping_list_items enable row level security;

create policy "Members can view shopping list items"
  on public.shopping_list_items for select
  using (public.is_household_member(household_id));

create policy "Members can add shopping list items"
  on public.shopping_list_items for insert
  with check (public.is_household_member(household_id));

create policy "Members can update shopping list items"
  on public.shopping_list_items for update
  using (public.is_household_member(household_id));

create policy "Members can delete shopping list items"
  on public.shopping_list_items for delete
  using (public.is_household_member(household_id));

-- ---------- INDEXES ----------
create index idx_household_members_user on public.household_members (user_id);
create index idx_household_members_household on public.household_members (household_id);
create index idx_supplies_household on public.supplies (household_id);
create index idx_supplies_category on public.supplies (category_id);
create index idx_supply_categories_household on public.supply_categories (household_id);
create index idx_shopping_lists_household on public.shopping_lists (household_id);
create index idx_shopping_list_items_list on public.shopping_list_items (shopping_list_id);
create index idx_shopping_list_items_household on public.shopping_list_items (household_id);

-- ---------- SEED DEFAULT CATEGORIES FUNCTION ----------
-- Called when a household is created to seed default categories
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.supply_categories (household_id, name, icon, sort_order)
  values
    (new.id, 'Baby',      'baby',      1),
    (new.id, 'Food',      'utensils',  2),
    (new.id, 'Drinks',    'cup-soda',  3),
    (new.id, 'Cleaning',  'sparkles',  4),
    (new.id, 'Bathroom',  'bath',      5),
    (new.id, 'Pet',       'paw-print', 6),
    (new.id, 'Other',     'package',   7);
  return new;
end;
$$;

create trigger on_household_created
  after insert on public.households
  for each row execute function public.seed_default_categories();

-- ---------- UPDATED_AT TRIGGER ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_households_updated_at before update on public.households
  for each row execute function public.set_updated_at();
create trigger set_supplies_updated_at before update on public.supplies
  for each row execute function public.set_updated_at();
create trigger set_shopping_lists_updated_at before update on public.shopping_lists
  for each row execute function public.set_updated_at();
create trigger set_shopping_list_items_updated_at before update on public.shopping_list_items
  for each row execute function public.set_updated_at();
