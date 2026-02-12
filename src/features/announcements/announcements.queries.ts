import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'
import {
  fetchAnnouncements,
  fetchRecentAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '@/features/announcements/announcements.api'
import type { AnnouncementWithAuthor } from '@/features/announcements/announcements.api'

// ── Queries ──

export function useAnnouncements() {
  const { household } = useHousehold()

  return useQuery<AnnouncementWithAuthor[]>({
    queryKey: ['announcements', household?.id],
    queryFn: () => fetchAnnouncements(household!.id),
    enabled: !!household,
  })
}

export function useRecentAnnouncements(limit = 5) {
  const { household } = useHousehold()

  return useQuery<AnnouncementWithAuthor[]>({
    queryKey: ['announcements', household?.id, 'recent', limit],
    queryFn: () => fetchRecentAnnouncements(household!.id, limit),
    enabled: !!household,
  })
}

// ── Mutations ──

export function useCreateAnnouncement() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: { title: string; body: string }) => {
      if (!household || !user) throw new Error('No household')
      return createAnnouncement({
        householdId: household.id,
        userId: user.id,
        title: input.title,
        body: input.body,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['announcements', household?.id] })
    },
  })
}

export function useUpdateAnnouncement() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (input: { id: string; title: string; body: string }) => {
      return updateAnnouncement(input)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['announcements', household?.id] })
    },
  })
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => deleteAnnouncement(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['announcements', household?.id] })
    },
  })
}
