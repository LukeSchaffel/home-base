import { supabase } from '@/lib/supabase'
import type { HouseholdInvite } from '@/types/app'

// ── Read ──

export async function fetchHouseholdInvites(householdId: string): Promise<HouseholdInvite[]> {
  const { data, error } = await supabase
    .from('household_invites')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

// ── Write ──

export async function createInvite(input: {
  householdId: string
  userId: string
  email: string
}): Promise<HouseholdInvite> {
  const { data, error } = await supabase
    .from('household_invites')
    .insert({
      household_id: input.householdId,
      email: input.email,
      invited_by: input.userId,
    })
    .select()
    .single()

  if (error) throw error
  return data as HouseholdInvite
}

export async function cancelInvite(inviteId: string): Promise<void> {
  const { error } = await supabase
    .from('household_invites')
    .update({ status: 'expired' })
    .eq('id', inviteId)

  if (error) throw error
}
