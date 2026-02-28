import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type MachineStatus = Database['public']['Tables']['machines']['Row']['status']

const statusConfig: Record<MachineStatus, { label: string; className: string }> = {
  running: {
    label: 'Running',
    className: 'bg-green-500/20 text-green-400 border-green-500/30',
  },
  maintenance_due: {
    label: 'Maint. Due',
    className: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  },
  breakdown: {
    label: 'Breakdown',
    className: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
}

export function StatusBadge({ status }: { status: MachineStatus }) {
  const config = statusConfig[status] ?? statusConfig.running
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
      config.className
    )}>
      {config.label}
    </span>
  )
}
