import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type Priority = Database['public']['Tables']['work_orders']['Row']['priority']

const priorityConfig: Record<Priority, { label: string; className: string }> = {
  low: {
    label: 'Low',
    className: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  },
  medium: {
    label: 'Medium',
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  },
  high: {
    label: 'High',
    className: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  },
  critical: {
    label: 'CRITICAL',
    className: 'bg-red-500/20 text-red-400 border-red-500/30 font-bold',
  },
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const config = priorityConfig[priority] ?? priorityConfig.medium
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs border',
      config.className
    )}>
      {config.label}
    </span>
  )
}
