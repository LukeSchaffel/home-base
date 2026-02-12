import { Badge } from '@/components/ui/badge'
import { getTaskDueStatus, getTaskType, getRecurrenceLabel, isCompletedInCurrentCycle } from '@/features/tasks/tasks.utils'
import type { TaskDueStatus } from '@/features/tasks/tasks.utils'
import type { TaskWithDetails } from '@/features/tasks/tasks.api'

const dueConfig: Record<TaskDueStatus, { label: string; className: string }> = {
  overdue: {
    label: 'Overdue',
    className: 'bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400',
  },
  'due-today': {
    label: 'Due Today',
    className: 'bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400',
  },
  'due-soon': {
    label: 'Due Soon',
    className: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400',
  },
  upcoming: {
    label: 'Upcoming',
    className: 'bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400',
  },
  'no-schedule': {
    label: 'No Schedule',
    className: 'bg-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-gray-800/30 dark:text-gray-400',
  },
}

export function TaskDueBadge({ task }: { task: TaskWithDetails }) {
  const taskType = getTaskType(task)

  if (taskType === 'recurring') {
    const label = getRecurrenceLabel(task.recurrence_type, task.recurrence_days)
    const completed = isCompletedInCurrentCycle(task)
    return (
      <div className="flex items-center gap-1.5">
        <Badge
          variant="secondary"
          className="bg-purple-100 text-purple-800 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400"
        >
          {label}
        </Badge>
        {completed && (
          <Badge
            variant="secondary"
            className="bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400"
          >
            Done
          </Badge>
        )}
      </div>
    )
  }

  const status = getTaskDueStatus(task)
  const c = dueConfig[status]
  return (
    <Badge variant="secondary" className={c.className}>
      {c.label}
    </Badge>
  )
}
