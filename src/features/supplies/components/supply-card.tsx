import { SupplyStatusBadge } from '@/features/supplies/components/supply-status-badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical, Trash2 } from 'lucide-react'
import { useUpdateSupplyStatus, useDeleteSupply } from '@/features/supplies/supplies.queries'
import type { Supply, SupplyStatus } from '@/types/app'

const STATUS_CYCLE: SupplyStatus[] = ['stocked', 'low', 'out']

export function SupplyCard({ supply }: { supply: Supply }) {
  const updateStatus = useUpdateSupplyStatus()
  const deleteSupply = useDeleteSupply()

  function cycleStatus() {
    const currentIdx = STATUS_CYCLE.indexOf(supply.status)
    const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length]
    updateStatus.mutate({ id: supply.id, status: nextStatus })
  }

  return (
    <div className="flex items-center justify-between rounded-lg border bg-card p-3 transition-colors hover:bg-accent/50">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={cycleStatus}
          className="shrink-0 cursor-pointer"
          title="Click to cycle status"
        >
          <SupplyStatusBadge status={supply.status} />
        </button>
        <div className="min-w-0">
          <p className="font-medium truncate">{supply.name}</p>
          {supply.quantity && (
            <p className="text-sm text-muted-foreground">{supply.quantity}</p>
          )}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {STATUS_CYCLE.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => updateStatus.mutate({ id: supply.id, status: s })}
              disabled={supply.status === s}
            >
              Mark as {s === 'stocked' ? 'Stocked' : s === 'low' ? 'Running Low' : 'Out'}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => deleteSupply.mutate(supply.id)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
