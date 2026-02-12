import { useState } from 'react'
import { format } from 'date-fns'
import { CalendarIcon, Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useCreateTask, useUpdateTask } from '@/features/tasks/tasks.queries'
import { useFamilyMembers } from '@/features/family/family.queries'
import { getTaskType } from '@/features/tasks/tasks.utils'
import type { TaskWithDetails } from '@/features/tasks/tasks.api'
import type { TaskType } from '@/features/tasks/tasks.utils'

interface CreateTaskDialogProps {
  task?: TaskWithDetails
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CreateTaskDialog({ task, open: controlledOpen, onOpenChange: controlledOnOpenChange }: CreateTaskDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = controlledOnOpenChange ?? setInternalOpen

  return open ? (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <DialogTrigger asChild>
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? 'Edit task' : 'Create a task'}</DialogTitle>
        </DialogHeader>
        <TaskForm task={task} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  ) : controlledOpen === undefined ? (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </DialogTrigger>
    </Dialog>
  ) : null
}

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: 'simple', label: 'Simple' },
  { value: 'due-date', label: 'Due Date' },
  { value: 'recurring', label: 'Recurring' },
]

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

function TaskForm({ task, onClose }: { task?: TaskWithDetails; onClose: () => void }) {
  const isEdit = !!task
  const initialType: TaskType = task ? getTaskType(task) : 'simple'

  const [name, setName] = useState(task?.name ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [taskType, setTaskType] = useState<TaskType>(initialType)

  // Due date state
  const [dueDate, setDueDate] = useState<Date | undefined>(
    task?.due_at ? new Date(task.due_at) : undefined
  )
  const [dueTime, setDueTime] = useState(
    task?.due_at ? format(new Date(task.due_at), 'HH:mm') : ''
  )

  // Recurrence state
  const [recurrenceType, setRecurrenceType] = useState<'daily' | 'weekly' | 'monthly'>(
    (task?.recurrence_type as 'daily' | 'weekly' | 'monthly') ?? 'daily'
  )
  const [weeklyDays, setWeeklyDays] = useState<number[]>(
    task?.recurrence_type === 'weekly' ? (task.recurrence_days ?? []) : []
  )
  const [monthlyDays, setMonthlyDays] = useState<number[]>(
    task?.recurrence_type === 'monthly' ? (task.recurrence_days ?? []) : []
  )

  const [selectedAssignees, setSelectedAssignees] = useState<string[]>(
    task?.assignees.map((a) => a.user_id) ?? []
  )

  const { data: familyMembers } = useFamilyMembers()
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()

  function toggleAssignee(userId: string) {
    setSelectedAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  function toggleWeeklyDay(day: number) {
    setWeeklyDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  function toggleMonthlyDay(day: number) {
    setMonthlyDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    // Build scheduling fields based on task type
    let due_at: string | undefined
    let recurrence_type: string | undefined
    let recurrence_days: number[] | undefined

    if (taskType === 'due-date' && dueDate) {
      const d = new Date(dueDate)
      if (dueTime) {
        const [h, m] = dueTime.split(':').map(Number)
        d.setHours(h, m, 0, 0)
      } else {
        d.setHours(23, 59, 59, 0)
      }
      due_at = d.toISOString()
    }

    if (taskType === 'recurring') {
      recurrence_type = recurrenceType
      if (recurrenceType === 'weekly' && weeklyDays.length > 0) {
        recurrence_days = weeklyDays
      } else if (recurrenceType === 'monthly' && monthlyDays.length > 0) {
        recurrence_days = monthlyDays
      }
    }

    if (isEdit && task) {
      await updateTask.mutateAsync({
        id: task.id,
        updates: {
          name: name.trim(),
          description: description.trim() || null,
          due_at: due_at ?? null,
          recurrence_type: recurrence_type ?? null,
          recurrence_days: recurrence_days ?? null,
        },
        assignee_ids: selectedAssignees,
      })
    } else {
      await createTask.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        due_at,
        recurrence_type,
        recurrence_days,
        assignee_ids: selectedAssignees.length > 0 ? selectedAssignees : undefined,
      })
    }

    onClose()
  }

  const isPending = createTask.isPending || updateTask.isPending

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Task type selector */}
      <div className="space-y-2">
        <Label>Task type</Label>
        <div className="flex gap-1">
          {TASK_TYPES.map((t) => (
            <Button
              key={t.value}
              type="button"
              variant={taskType === t.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTaskType(t.value)}
              className="flex-1"
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Common fields */}
      <div className="space-y-2">
        <Label htmlFor="task-name">Name</Label>
        <Input
          id="task-name"
          placeholder="e.g. Take out the trash"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="task-description">Description (optional)</Label>
        <Input
          id="task-description"
          placeholder="Any extra details..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {/* Due date fields */}
      {taskType === 'due-date' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Due date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !dueDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dueDate ? format(dueDate, 'PPP') : 'Pick a date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dueDate}
                  onSelect={setDueDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-time">Time (optional)</Label>
            <Input
              id="task-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Recurrence fields */}
      {taskType === 'recurring' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Frequency</Label>
            <div className="flex gap-1">
              {(['daily', 'weekly', 'monthly'] as const).map((freq) => (
                <Button
                  key={freq}
                  type="button"
                  variant={recurrenceType === freq ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setRecurrenceType(freq)}
                  className="flex-1 capitalize"
                >
                  {freq}
                </Button>
              ))}
            </div>
          </div>

          {recurrenceType === 'weekly' && (
            <div className="space-y-2">
              <Label>Days of week</Label>
              <div className="flex gap-1">
                {DAY_LABELS.map((label, i) => (
                  <Button
                    key={i}
                    type="button"
                    variant={weeklyDays.includes(i) ? 'default' : 'outline'}
                    size="sm"
                    className="h-9 w-9 p-0"
                    onClick={() => toggleWeeklyDay(i)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {recurrenceType === 'monthly' && (
            <div className="space-y-2">
              <Label>Days of month</Label>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <Button
                    key={day}
                    type="button"
                    variant={monthlyDays.includes(day) ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 w-full p-0 text-xs"
                    onClick={() => toggleMonthlyDay(day)}
                  >
                    {day}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assignees */}
      {familyMembers && familyMembers.length > 0 && (
        <div className="space-y-2">
          <Label>Assign to</Label>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {familyMembers.map((member) => (
              <label
                key={member.user_id}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Checkbox
                  checked={selectedAssignees.includes(member.user_id)}
                  onCheckedChange={() => toggleAssignee(member.user_id)}
                />
                <span className="text-sm">{member.display_name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || (taskType === 'due-date' && !dueDate)}>
          {isPending ? (isEdit ? 'Saving...' : 'Creating...') : isEdit ? 'Save' : 'Create Task'}
        </Button>
      </div>
    </form>
  )
}
