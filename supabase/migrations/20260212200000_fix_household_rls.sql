-- ============================================================
-- Fix: Allow household creators to SELECT their own household.
--
-- The original SELECT policy only allows is_household_member(id),
-- which fails at creation time because the user hasn't been added
-- to household_members yet. This caused:
--   1) .insert().select() on households to fail (RETURNING needs SELECT)
--   2) household_members INSERT policy subquery against households to fail
--      (RLS blocks the lookup of the newly created household)
-- ============================================================

-- Creators can always see their own household
create policy "Creators can view own household"
  on public.households for select
  using (auth.uid() = created_by);
