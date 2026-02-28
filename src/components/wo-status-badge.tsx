import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type WOStatus = Database['public']['Tables']['work_orders']['Row']['status']

const statusConfig: Record<WOStatus, { label: string; className: string }> = {
  open: {
    label: 'Open',
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  },
  on_hold: {
    label: 'On Hold',
    className: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  },
  closed: {
    label: 'Closed',
    className: 'bg-green-500/20 text-green-400 border-green-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
}

export function WoStatusBadge({ status }: { status: WOStatus }) {
  const config = statusConfig[status] ?? statusConfig.open
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
      config.className
    )}>
      {config.label}
    </span>
  )
}
