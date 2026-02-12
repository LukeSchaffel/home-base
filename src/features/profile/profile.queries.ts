import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/contexts/auth'
import { fetchProfile, updateProfile, uploadAvatar } from '@/features/profile/profile.api'
import type { Profile } from '@/types/app'

// ── Queries ──

export function useProfile() {
  const { user } = useAuth()

  return useQuery<Profile>({
    queryKey: ['profile', user?.id],
    queryFn: () => fetchProfile(user!.id),
    enabled: !!user,
  })
}

// ── Mutations ──

export function useUpdateProfile() {
  const qc = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: { display_name?: string; avatar_url?: string | null }) => {
      if (!user) throw new Error('Not authenticated')
      return updateProfile({ userId: user.id, ...input })
    },
    onSuccess: (data) => {
      qc.setQueryData(['profile', user?.id], data)
      qc.invalidateQueries({ queryKey: ['family-members'] })
    },
  })
}

export function useUploadAvatar() {
  const qc = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error('Not authenticated')

      // Upload the file and get the public URL
      const publicUrl = await uploadAvatar({ userId: user.id, file })

      // Update the profile with the new avatar URL (bust cache with timestamp)
      const avatarUrl = `${publicUrl}?t=${Date.now()}`
      return updateProfile({ userId: user.id, avatar_url: avatarUrl })
    },
    onSuccess: (data) => {
      qc.setQueryData(['profile', user?.id], data)
      qc.invalidateQueries({ queryKey: ['family-members'] })
    },
  })
}
