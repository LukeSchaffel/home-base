import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'
import {
  fetchTasks,
  fetchTaskCompletions,
  createTask,
  updateTask,
  deleteTask,
  completeTask,
  deleteTaskCompletion,
} from '@/features/tasks/tasks.api'
import type { TaskWithDetails, TaskCompletionWithAuthor } from '@/features/tasks/tasks.api'
import type { TaskUpdate } from '@/types/app'
import { getTaskDueStatus } from '@/features/tasks/tasks.utils'

// ── Queries ──

export function useTasks() {
  const { household } = useHousehold()

  return useQuery<TaskWithDetails[]>({
    queryKey: ['tasks', household?.id],
    queryFn: () => fetchTasks(household!.id),
    enabled: !!household,
  })
}

export function useDueAndOverdueTasks(limit?: number) {
  const { household } = useHousehold()

  return useQuery<TaskWithDetails[]>({
    queryKey: ['tasks', household?.id, 'due', limit],
    queryFn: async () => {
      const tasks = await fetchTasks(household!.id)
      const dueOrOverdue = tasks.filter((t) => {
        const status = getTaskDueStatus(t)
        return status === 'overdue' || status === 'due-today' || status === 'due-soon'
      })
      return limit ? dueOrOverdue.slice(0, limit) : dueOrOverdue
    },
    enabled: !!household,
  })
}

export function useTaskCompletions(taskId: string) {
  const { household } = useHousehold()

  return useQuery<TaskCompletionWithAuthor[]>({
    queryKey: ['task-completions', household?.id, taskId],
    queryFn: () => fetchTaskCompletions(taskId, household!.id),
    enabled: !!household && !!taskId,
  })
}

// ── Mutations ──

export function useCreateTask() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: {
      name: string
      description?: string
      due_at?: string
      recurrence_type?: string
      recurrence_days?: number[]
      assignee_ids?: string[]
    }) => {
      if (!household || !user) throw new Error('No household')
      return createTask({ householdId: household.id, userId: user.id, ...input })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', household?.id] })
    },
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (input: {
      id: string
      updates: TaskUpdate
      assignee_ids?: string[]
    }) => {
      if (!household) throw new Error('No household')
      return updateTask({ id: input.id, householdId: household.id, updates: input.updates, assignee_ids: input.assignee_ids })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', household?.id] })
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => deleteTask(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', household?.id] })
    },
  })
}

export function useCompleteTask() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: { taskId: string; notes?: string }) => {
      if (!household || !user) throw new Error('No household')
      return completeTask({
        taskId: input.taskId,
        householdId: household.id,
        userId: user.id,
        notes: input.notes,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', household?.id] })
      qc.invalidateQueries({ queryKey: ['task-completions', household?.id] })
    },
  })
}

export function useDeleteTaskCompletion() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => deleteTaskCompletion(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', household?.id] })
      qc.invalidateQueries({ queryKey: ['task-completions', household?.id] })
    },
  })
}
