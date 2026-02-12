import { supabase } from '@/lib/supabase'
import type { HouseholdRole } from '@/types/app'

export interface FamilyMember {
  user_id: string
  role: HouseholdRole
  joined_at: string
  display_name: string
  avatar_url: string | null
}

export async function fetchFamilyMembers(householdId: string): Promise<FamilyMember[]> {
  const { data: members, error: membersError } = await supabase
    .from('household_members')
    .select('user_id, role, joined_at')
    .eq('household_id', householdId)
    .order('joined_at')

  if (membersError) throw membersError
  if (!members || members.length === 0) return []

  const userIds = [...new Set(members.map((m) => m.user_id))]

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds)

  if (profilesError) throw profilesError

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, { display_name: p.display_name, avatar_url: p.avatar_url }])
  )

  return members.map((m) => {
    const profile = profileMap.get(m.user_id)
    return {
      user_id: m.user_id,
      role: m.role,
      joined_at: m.joined_at,
      display_name: profile?.display_name ?? 'Unknown',
      avatar_url: profile?.avatar_url ?? null,
    }
  })
}
