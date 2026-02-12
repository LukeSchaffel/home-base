import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { useCompleteTask } from '@/features/tasks/tasks.queries'
import type { TaskWithDetails } from '@/features/tasks/tasks.api'

interface CompleteTaskDialogProps {
  task: TaskWithDetails
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CompleteTaskDialog({ task, open, onOpenChange }: CompleteTaskDialogProps) {
  const [notes, setNotes] = useState('')
  const completeTask = useCompleteTask()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await completeTask.mutateAsync({
      taskId: task.id,
      notes: notes.trim() || undefined,
    })
    setNotes('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete: {task.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="completion-notes">Notes (optional)</Label>
            <Input
              id="completion-notes"
              placeholder="Any notes about this completion..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={completeTask.isPending}>
              {completeTask.isPending ? 'Completing...' : 'Mark Complete'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
