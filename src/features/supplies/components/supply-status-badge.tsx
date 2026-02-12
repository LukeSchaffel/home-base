import { Badge } from '@/components/ui/badge'
import type { SupplyStatus } from '@/types/app'

const config: Record<SupplyStatus, { label: string; className: string }> = {
  stocked: {
    label: 'Stocked',
    className: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400',
  },
  low: {
    label: 'Running Low',
    className: 'bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400',
  },
  out: {
    label: 'Out',
    className: 'bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400',
  },
}

export function SupplyStatusBadge({ status }: { status: SupplyStatus }) {
  const c = config[status]
  return (
    <Badge variant="secondary" className={c.className}>
      {c.label}
    </Badge>
  )
}
