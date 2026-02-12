-- Allow household members to read each other's profiles (for Family page, avatars, display names)
create policy "Household members can read each other's profiles"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.household_members hm_me
      join public.household_members hm_other on hm_me.household_id = hm_other.household_id
      where hm_me.user_id = auth.uid() and hm_other.user_id = profiles.id
    )
  );
