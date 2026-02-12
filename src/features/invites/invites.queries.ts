import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'
import {
  fetchHouseholdInvites,
  createInvite,
  cancelInvite,
} from '@/features/invites/invites.api'
import type { HouseholdInvite } from '@/types/app'

// ── Queries ──

export function useHouseholdInvites() {
  const { household } = useHousehold()

  return useQuery<HouseholdInvite[]>({
    queryKey: ['household-invites', household?.id],
    queryFn: () => fetchHouseholdInvites(household!.id),
    enabled: !!household,
  })
}

// ── Mutations ──

export function useCreateInvite() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (email: string) => {
      if (!household || !user) throw new Error('No household')
      return createInvite({ householdId: household.id, userId: user.id, email })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['household-invites', household?.id] })
    },
  })
}

export function useCancelInvite() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (inviteId: string) => cancelInvite(inviteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['household-invites', household?.id] })
    },
  })
}
