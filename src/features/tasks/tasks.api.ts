import { supabase } from '@/lib/supabase'
import type { Task, TaskInsert, TaskUpdate, TaskCompletion } from '@/types/app'

// ── Enriched types ──

export interface TaskAssigneeInfo {
  user_id: string
  display_name: string
  avatar_url: string | null
}

export interface TaskWithDetails extends Task {
  assignees: TaskAssigneeInfo[]
  last_completed_at: string | null
  completion_count: number
}

export interface TaskCompletionWithAuthor extends TaskCompletion {
  author_display_name: string
  author_avatar_url: string | null
}

// ── Read ──

export async function fetchTasks(householdId: string): Promise<TaskWithDetails[]> {
  const { data: tasks, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!tasks || tasks.length === 0) return []

  const taskIds = tasks.map((t) => t.id)

  // Fetch assignments
  const { data: assignments, error: assignError } = await supabase
    .from('task_assignments')
    .select('task_id, user_id')
    .in('task_id', taskIds)

  if (assignError) throw assignError

  // Fetch profiles for assignees
  const assigneeUserIds = [...new Set((assignments ?? []).map((a) => a.user_id))]
  let profileMap = new Map<string, { display_name: string; avatar_url: string | null }>()

  if (assigneeUserIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', assigneeUserIds)

    if (profilesError) throw profilesError

    profileMap = new Map(
      (profiles ?? []).map((p) => [p.id, { display_name: p.display_name, avatar_url: p.avatar_url }])
    )
  }

  // Build assignee map per task
  const assigneeMap = new Map<string, TaskAssigneeInfo[]>()
  for (const a of assignments ?? []) {
    const profile = profileMap.get(a.user_id)
    const info: TaskAssigneeInfo = {
      user_id: a.user_id,
      display_name: profile?.display_name ?? 'Unknown',
      avatar_url: profile?.avatar_url ?? null,
    }
    const list = assigneeMap.get(a.task_id) ?? []
    list.push(info)
    assigneeMap.set(a.task_id, list)
  }

  // Fetch latest completion per task + count
  const { data: completions, error: compError } = await supabase
    .from('task_completions')
    .select('task_id, completed_at')
    .in('task_id', taskIds)
    .order('completed_at', { ascending: false })

  if (compError) throw compError

  const lastCompletionMap = new Map<string, string>()
  const completionCountMap = new Map<string, number>()
  for (const c of completions ?? []) {
    completionCountMap.set(c.task_id, (completionCountMap.get(c.task_id) ?? 0) + 1)
    if (!lastCompletionMap.has(c.task_id)) {
      lastCompletionMap.set(c.task_id, c.completed_at)
    }
  }

  return tasks.map((task) => ({
    ...task,
    assignees: assigneeMap.get(task.id) ?? [],
    last_completed_at: lastCompletionMap.get(task.id) ?? null,
    completion_count: completionCountMap.get(task.id) ?? 0,
  }))
}

export async function fetchTaskCompletions(
  taskId: string,
  householdId: string
): Promise<TaskCompletionWithAuthor[]> {
  const { data: completions, error } = await supabase
    .from('task_completions')
    .select('*')
    .eq('task_id', taskId)
    .eq('household_id', householdId)
    .order('completed_at', { ascending: false })

  if (error) throw error
  if (!completions || completions.length === 0) return []

  const userIds = [...new Set(completions.map((c) => c.completed_by))]

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds)

  if (profilesError) throw profilesError

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, { display_name: p.display_name, avatar_url: p.avatar_url }])
  )

  return completions.map((c) => {
    const profile = profileMap.get(c.completed_by)
    return {
      ...c,
      author_display_name: profile?.display_name ?? 'Unknown',
      author_avatar_url: profile?.avatar_url ?? null,
    }
  })
}

// ── Write ──

export async function createTask(input: {
  householdId: string
  userId: string
  name: string
  description?: string
  due_at?: string
  recurrence_type?: string
  recurrence_days?: number[]
  assignee_ids?: string[]
}): Promise<Task> {
  const row: TaskInsert = {
    household_id: input.householdId,
    created_by: input.userId,
    name: input.name,
    description: input.description ?? null,
    due_at: input.due_at ?? null,
    recurrence_type: input.recurrence_type ?? null,
    recurrence_days: input.recurrence_days ?? null,
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert(row)
    .select()
    .single()

  if (error) throw error
  const task = data as Task

  // Create assignments if provided
  if (input.assignee_ids && input.assignee_ids.length > 0) {
    const assignments = input.assignee_ids.map((userId) => ({
      task_id: task.id,
      household_id: input.householdId,
      user_id: userId,
    }))

    const { error: assignError } = await supabase
      .from('task_assignments')
      .insert(assignments)

    if (assignError) throw assignError
  }

  return task
}

export async function updateTask(input: {
  id: string
  householdId: string
  updates: TaskUpdate
  assignee_ids?: string[]
}): Promise<void> {
  const { error } = await supabase
    .from('tasks')
    .update(input.updates)
    .eq('id', input.id)

  if (error) throw error

  // Replace assignments if provided
  if (input.assignee_ids !== undefined) {
    const { error: deleteError } = await supabase
      .from('task_assignments')
      .delete()
      .eq('task_id', input.id)

    if (deleteError) throw deleteError

    if (input.assignee_ids.length > 0) {
      const assignments = input.assignee_ids.map((userId) => ({
        task_id: input.id,
        household_id: input.householdId,
        user_id: userId,
      }))

      const { error: insertError } = await supabase
        .from('task_assignments')
        .insert(assignments)

      if (insertError) throw insertError
    }
  }
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw error
}

export async function completeTask(input: {
  taskId: string
  householdId: string
  userId: string
  notes?: string
}): Promise<void> {
  const { error } = await supabase.from('task_completions').insert({
    task_id: input.taskId,
    household_id: input.householdId,
    completed_by: input.userId,
    notes: input.notes ?? null,
  })

  if (error) throw error
}

export async function deleteTaskCompletion(id: string): Promise<void> {
  const { error } = await supabase.from('task_completions').delete().eq('id', id)
  if (error) throw error
}
