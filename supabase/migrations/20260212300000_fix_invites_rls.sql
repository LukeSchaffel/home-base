-- ============================================================
-- Fix: household_invites SELECT policy references auth.users
-- which the authenticated role cannot read. Use auth.email()
-- (available since Supabase Auth v2) instead.
-- ============================================================

drop policy if exists "Members can view household invites" on public.household_invites;

create policy "Members can view household invites"
  on public.household_invites for select
  using (
    public.is_household_member(household_id)
    or (
      email = auth.email()
      and status = 'pending'
    )
  );
