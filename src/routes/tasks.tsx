import { createFileRoute } from '@tanstack/react-router'
import { ClipboardCheck } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useTasks } from '@/features/tasks/tasks.queries'
import { TaskCard } from '@/features/tasks/components/task-card'
import { CreateTaskDialog } from '@/features/tasks/components/create-task-dialog'
import { getTaskDueStatus } from '@/features/tasks/tasks.utils'

export const Route = createFileRoute('/tasks')({
  component: TasksPage,
})

function TasksPage() {
  const { data: tasks, isLoading } = useTasks()

  const overdueCount = tasks?.filter((t) => getTaskDueStatus(t) === 'overdue').length ?? 0
  const dueTodayCount = tasks?.filter((t) => getTaskDueStatus(t) === 'due-today').length ?? 0
  const totalCount = tasks?.length ?? 0

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            {totalCount === 0
              ? 'No tasks yet.'
              : `${totalCount} task${totalCount !== 1 ? 's' : ''}${
                  overdueCount > 0 ? ` · ${overdueCount} overdue` : ''
                }${dueTodayCount > 0 ? ` · ${dueTodayCount} due today` : ''}`}
          </p>
        </div>
        <CreateTaskDialog />
      </div>

      {tasks && tasks.length > 0 ? (
        <div className="space-y-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <ClipboardCheck className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium">No tasks yet</h3>
          <p className="text-muted-foreground mt-1">
            Create your first recurring household task to get started.
          </p>
        </div>
      )}
    </div>
  )
}
