import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/app'

// ── Read ──

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

// ── Write ──

export async function updateProfile(input: {
  userId: string
  display_name?: string
  avatar_url?: string | null
}): Promise<Profile> {
  const updates: Record<string, unknown> = {}
  if (input.display_name !== undefined) updates.display_name = input.display_name
  if (input.avatar_url !== undefined) updates.avatar_url = input.avatar_url

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', input.userId)
    .select()
    .single()

  if (error) throw error
  return data as Profile
}

export async function uploadAvatar(input: {
  userId: string
  file: File
}): Promise<string> {
  const fileExt = input.file.name.split('.').pop()
  const filePath = `${input.userId}/avatar.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, input.file, { upsert: true })

  if (uploadError) throw uploadError

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath)

  return data.publicUrl
}
