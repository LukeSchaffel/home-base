import { useState } from 'react'
import { Check, MoreVertical, Trash2, Pencil, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { TaskDueBadge } from '@/features/tasks/components/task-due-badge'
import { CompleteTaskDialog } from '@/features/tasks/components/complete-task-dialog'
import { CreateTaskDialog } from '@/features/tasks/components/create-task-dialog'
import { TaskDetailSheet } from '@/features/tasks/components/task-detail-sheet'
import { useCompleteTask, useDeleteTask } from '@/features/tasks/tasks.queries'
import type { TaskWithDetails } from '@/features/tasks/tasks.api'

function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function TaskCard({ task }: { task: TaskWithDetails }) {
  const [completeOpen, setCompleteOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const quickComplete = useCompleteTask()
  const deleteTask = useDeleteTask()

  return (
    <>
      <div className="flex items-center justify-between rounded-lg border bg-card p-3 transition-colors hover:bg-accent/50">
        <div
          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
          onClick={() => setDetailOpen(true)}
        >
          <TaskDueBadge task={task} />
          <div className="min-w-0 flex-1">
            <p className="font-medium truncate">{task.name}</p>
            {task.description && (
              <p className="text-sm text-muted-foreground truncate">{task.description}</p>
            )}
          </div>
          {task.assignees.length > 0 && (
            <div className="flex -space-x-2 shrink-0">
              {task.assignees.slice(0, 3).map((a) => (
                <Avatar key={a.user_id} className="h-6 w-6 border-2 border-background">
                  <AvatarImage src={a.avatar_url ?? undefined} alt={a.display_name} />
                  <AvatarFallback className="text-[10px]">
                    {getInitials(a.display_name)}
                  </AvatarFallback>
                </Avatar>
              ))}
              {task.assignees.length > 3 && (
                <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-medium">
                  +{task.assignees.length - 3}
                </div>
              )}
            </div>
          )}
          {task.completion_count > 0 && (
            <span className="text-xs text-muted-foreground shrink-0">
              {task.completion_count}x
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Quick complete"
            onClick={() => quickComplete.mutate({ taskId: task.id })}
            disabled={quickComplete.isPending}
          >
            <Check className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setCompleteOpen(true)}>
                <Check className="mr-2 h-4 w-4" />
                Complete with notes
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDetailOpen(true)}>
                <History className="mr-2 h-4 w-4" />
                View history
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => deleteTask.mutate(task.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CompleteTaskDialog task={task} open={completeOpen} onOpenChange={setCompleteOpen} />
      <CreateTaskDialog task={task} open={editOpen} onOpenChange={setEditOpen} />
      <TaskDetailSheet task={task} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  )
}
