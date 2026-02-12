-- ============================================================
-- HomeBase: Household Invites
-- ============================================================

create type public.invite_status as enum ('pending', 'accepted', 'expired');

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  email text not null,
  token uuid not null default gen_random_uuid(),
  status public.invite_status not null default 'pending',
  invited_by uuid not null references auth.users on delete set null,
  accepted_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  updated_at timestamptz not null default now(),
  unique (token)
);

alter table public.household_invites enable row level security;

create index idx_household_invites_household on public.household_invites (household_id);
create index idx_household_invites_token on public.household_invites (token);
create index idx_household_invites_email on public.household_invites (email);

-- Members can view invites for their household
create policy "Members can view household invites"
  on public.household_invites for select
  using (
    public.is_household_member(household_id)
    -- OR the invite is for the current user's email (so they can look it up)
    or (
      email = (select email from auth.users where id = auth.uid())
      and status = 'pending'
    )
  );

-- Members can create invites for their household
create policy "Members can create invites"
  on public.household_invites for insert
  with check (public.is_household_member(household_id));

-- Members can update invites (e.g. cancel)
create policy "Members can update invites"
  on public.household_invites for update
  using (public.is_household_member(household_id));

-- updated_at trigger
create trigger set_household_invites_updated_at before update on public.household_invites
  for each row execute function public.set_updated_at();

-- ============================================================
-- RPC: Accept an invite by token
-- This runs as security definer so it can insert into household_members
-- even though the user isn't a member yet.
-- ============================================================
create or replace function public.accept_invite(invite_token uuid)
returns jsonb
language plpgsql
security definer set search_path = ''
as $$
declare
  v_invite record;
  v_user_id uuid := auth.uid();
  v_household record;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  -- Look up the invite
  select * into v_invite
  from public.household_invites
  where token = invite_token
    and status = 'pending'
    and expires_at > now();

  if not found then
    raise exception 'Invite not found, expired, or already used';
  end if;

  -- Check the user isn't already in this household
  if exists (
    select 1 from public.household_members
    where household_id = v_invite.household_id
      and user_id = v_user_id
  ) then
    raise exception 'You are already a member of this household';
  end if;

  -- Add user to household
  insert into public.household_members (household_id, user_id, role)
  values (v_invite.household_id, v_user_id, 'member');

  -- Mark invite as accepted
  update public.household_invites
  set status = 'accepted', accepted_by = v_user_id
  where id = v_invite.id;

  -- Return the household info
  select * into v_household
  from public.households
  where id = v_invite.household_id;

  return jsonb_build_object(
    'household_id', v_household.id,
    'household_name', v_household.name
  );
end;
$$;

-- Also fix the household_members insert policy.
-- The current policy requires is_household_member which fails for new members joining.
-- The accept_invite RPC handles that case with security definer,
-- but we also need to allow the household creator to add themselves as first member.
drop policy if exists "Owners can add members" on public.household_members;

create policy "Users can join households"
  on public.household_members for insert
  with check (
    -- The user creating the household adds themselves (no members yet)
    (
      user_id = auth.uid()
      and exists (
        select 1 from public.households
        where id = household_id and created_by = auth.uid()
      )
    )
    -- Or existing owners can add members
    or exists (
      select 1 from public.household_members m
      where m.household_id = household_members.household_id
        and m.user_id = auth.uid()
        and m.role = 'owner'
    )
  );
