import { supabase } from '@/lib/supabase'
import type { Announcement } from '@/types/app'

export interface AnnouncementWithAuthor extends Announcement {
  author_display_name: string
  author_avatar_url: string | null
}

async function enrichWithAuthors(rows: Announcement[]): Promise<AnnouncementWithAuthor[]> {
  if (rows.length === 0) return []

  const userIds = [...new Set(rows.map((r) => r.created_by).filter(Boolean))] as string[]

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds)

  if (profilesError) throw profilesError

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, { display_name: p.display_name, avatar_url: p.avatar_url }])
  )

  return rows.map((row) => {
    const profile = row.created_by ? profileMap.get(row.created_by) : null
    return {
      ...row,
      author_display_name: profile?.display_name ?? 'Unknown',
      author_avatar_url: profile?.avatar_url ?? null,
    }
  })
}

export async function fetchAnnouncements(householdId: string): Promise<AnnouncementWithAuthor[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return enrichWithAuthors(data ?? [])
}

export async function fetchRecentAnnouncements(
  householdId: string,
  limit = 5
): Promise<AnnouncementWithAuthor[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return enrichWithAuthors(data ?? [])
}

export async function createAnnouncement(input: {
  householdId: string
  userId: string
  title: string
  body: string
}): Promise<Announcement> {
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      household_id: input.householdId,
      created_by: input.userId,
      title: input.title,
      body: input.body,
    })
    .select()
    .single()

  if (error) throw error
  return data as Announcement
}

export async function updateAnnouncement(input: {
  id: string
  title: string
  body: string
}): Promise<void> {
  const { error } = await supabase
    .from('announcements')
    .update({ title: input.title, body: input.body })
    .eq('id', input.id)

  if (error) throw error
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id)

  if (error) throw error
}
