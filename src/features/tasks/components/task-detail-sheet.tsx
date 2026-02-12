import { format, formatDistanceToNow } from 'date-fns'
import { Trash2 } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { TaskDueBadge } from '@/features/tasks/components/task-due-badge'
import { useTaskCompletions, useDeleteTaskCompletion } from '@/features/tasks/tasks.queries'
import { getTaskType, getRecurrenceLabel } from '@/features/tasks/tasks.utils'
import type { TaskWithDetails } from '@/features/tasks/tasks.api'

function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

interface TaskDetailSheetProps {
  task: TaskWithDetails
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TaskDetailSheet({ task, open, onOpenChange }: TaskDetailSheetProps) {
  const { data: completions, isLoading } = useTaskCompletions(task.id)
  const deleteCompletion = useDeleteTaskCompletion()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{task.name}</SheetTitle>
        </SheetHeader>

        <div className="space-y-4 mt-4">
          <div className="flex items-center gap-2">
            <TaskDueBadge task={task} />
            {getTaskType(task) === 'due-date' && task.due_at && (
              <span className="text-sm text-muted-foreground">
                Due {format(new Date(task.due_at), 'MMM d, yyyy h:mm a')}
              </span>
            )}
            {getTaskType(task) === 'recurring' && (
              <span className="text-sm text-muted-foreground">
                Repeats {getRecurrenceLabel(task.recurrence_type, task.recurrence_days)?.toLowerCase()}
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-sm text-muted-foreground">{task.description}</p>
          )}

          {task.assignees.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Assigned to</p>
              <div className="flex flex-wrap gap-2">
                {task.assignees.map((a) => (
                  <div key={a.user_id} className="flex items-center gap-1.5">
                    <Avatar className="h-5 w-5">
                      <AvatarImage src={a.avatar_url ?? undefined} alt={a.display_name} />
                      <AvatarFallback className="text-[9px]">
                        {getInitials(a.display_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{a.display_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Completion History ({task.completion_count})
            </p>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : completions && completions.length > 0 ? (
              <div className="space-y-2">
                {completions.map((c) => (
                  <div key={c.id} className="flex items-start gap-2 rounded-md border p-2.5">
                    <Avatar className="h-6 w-6 mt-0.5 shrink-0">
                      <AvatarImage src={c.author_avatar_url ?? undefined} alt={c.author_display_name} />
                      <AvatarFallback className="text-[10px]">
                        {getInitials(c.author_display_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium">{c.author_display_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(c.completed_at), { addSuffix: true })}
                        </span>
                      </div>
                      {c.notes && (
                        <p className="text-sm text-muted-foreground mt-0.5">{c.notes}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => deleteCompletion.mutate(c.id)}
                      disabled={deleteCompletion.isPending}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No completions yet.
              </p>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
