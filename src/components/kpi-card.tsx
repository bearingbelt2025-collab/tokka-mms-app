import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

type Color = 'default' | 'green' | 'amber' | 'red'

const colorMap: Record<Color, string> = {
  default: 'text-muted-foreground',
  green: 'text-green-500',
  amber: 'text-amber-500',
  red: 'text-red-500',
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'default',
}: {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  color?: Color
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{title}</p>
            <p className={cn('text-2xl font-mono font-bold', colorMap[color])}>{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <Icon className={cn('w-5 h-5 mt-0.5', colorMap[color])} />
        </div>
      </CardContent>
    </Card>
  )
}
