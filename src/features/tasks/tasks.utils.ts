import type { TaskWithDetails } from '@/features/tasks/tasks.api'

export type TaskDueStatus = 'overdue' | 'due-today' | 'due-soon' | 'upcoming' | 'no-schedule'

export type TaskType = 'simple' | 'due-date' | 'recurring'

export function getTaskType(task: Pick<TaskWithDetails, 'due_at' | 'recurrence_type'>): TaskType {
  if (task.recurrence_type) return 'recurring'
  if (task.due_at) return 'due-date'
  return 'simple'
}

export function getTaskDueStatus(task: TaskWithDetails): TaskDueStatus {
  const type = getTaskType(task)

  if (type === 'simple') return 'no-schedule'

  if (type === 'due-date' && task.due_at) {
    const dueDate = new Date(task.due_at)
    const now = new Date()
    const msUntilDue = dueDate.getTime() - now.getTime()
    const hoursUntilDue = msUntilDue / 3_600_000

    if (hoursUntilDue < 0) return 'overdue'
    if (hoursUntilDue < 24) return 'due-today'
    if (hoursUntilDue < 48) return 'due-soon'
    return 'upcoming'
  }

  // Recurring tasks don't have a due status — they use schedule labels instead
  return 'no-schedule'
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export function getRecurrenceLabel(
  recurrenceType: string | null,
  recurrenceDays: number[] | null
): string | null {
  if (!recurrenceType) return null

  if (recurrenceType === 'daily') return 'Daily'

  if (recurrenceType === 'weekly' && recurrenceDays && recurrenceDays.length > 0) {
    const sorted = [...recurrenceDays].sort((a, b) => a - b)
    return sorted.map((d) => SHORT_DAYS[d]).join(', ')
  }

  if (recurrenceType === 'monthly' && recurrenceDays && recurrenceDays.length > 0) {
    const sorted = [...recurrenceDays].sort((a, b) => a - b)
    return sorted.map((d) => ordinal(d)).join(', ')
  }

  // Fallback for weekly/monthly with no days specified
  if (recurrenceType === 'weekly') return 'Weekly'
  if (recurrenceType === 'monthly') return 'Monthly'

  return null
}

export function isCompletedInCurrentCycle(task: TaskWithDetails): boolean {
  if (!task.recurrence_type || !task.last_completed_at) return false

  const lastCompleted = new Date(task.last_completed_at)
  const now = new Date()

  if (task.recurrence_type === 'daily') {
    // Completed today (same calendar date)
    return (
      lastCompleted.getFullYear() === now.getFullYear() &&
      lastCompleted.getMonth() === now.getMonth() &&
      lastCompleted.getDate() === now.getDate()
    )
  }

  if (task.recurrence_type === 'weekly') {
    // Completed since last Sunday (start of week)
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)
    return lastCompleted >= startOfWeek
  }

  if (task.recurrence_type === 'monthly') {
    // Completed in the current month
    return (
      lastCompleted.getFullYear() === now.getFullYear() &&
      lastCompleted.getMonth() === now.getMonth()
    )
  }

  return false
}
