import { Card, CardContent } from '@/components/ui/card'
import { StatusBadge } from '@/components/status-badge'
import { cn } from '@/lib/utils'
import { MapPin, Hash, Info } from 'lucide-react'
import type { Database } from '@/types/database'

type Machine = Database['public']['Tables']['machines']['Row']

const statusBorderMap: Record<Machine['status'], string> = {
  running: 'border-green-500/30',
  maintenance_due: 'border-amber-500/30',
  breakdown: 'border-red-500/30',
}

export function MachineCard({
  machine,
  compact = false,
  actions,
}: {
  machine: Machine
  compact?: boolean
  actions?: React.ReactNode
}) {
  return (
    <Card className={cn('transition-colors', statusBorderMap[machine.status])}>
      <CardContent className={cn('px-4', compact ? 'py-3' : 'py-4')}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className={cn('font-semibold truncate', compact ? 'text-sm' : 'text-base')}>
              {machine.name}
            </p>
            {machine.model && (
              <p className="text-xs text-muted-foreground truncate">{machine.model}</p>
            )}
          </div>
          <StatusBadge status={machine.status} />
        </div>

        {!compact && (
          <div className="mt-3 space-y-1.5">
            {machine.location && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{machine.location}</span>
              </div>
            )}
            {machine.serial_number && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Hash className="w-3 h-3 flex-shrink-0" />
                <span>{machine.serial_number}</span>
              </div>
            )}
            {machine.notes && (
              <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <Info className="w-3 h-3 flex-shrink-0 mt-0.5" />
                <span className="line-clamp-2">{machine.notes}</span>
              </div>
            )}
          </div>
        )}

        {compact && machine.location && (
          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{machine.location}</span>
          </div>
        )}

        {actions && <div className="mt-3">{actions}</div>}
      </CardContent>
    </Card>
  )
}
