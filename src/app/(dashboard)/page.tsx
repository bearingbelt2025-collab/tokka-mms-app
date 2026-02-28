'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { KpiCard } from '@/components/kpi-card'
import { MachineCard } from '@/components/machine-card'
import { StatusBadge } from '@/components/status-badge'
import { PriorityBadge } from '@/components/priority-badge'
import { WoStatusBadge } from '@/components/wo-status-badge'
import { PageHeader } from '@/components/page-header'
import { LoadingSkeleton } from '@/components/loading-skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Factory,
  ClipboardList,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import type { Database } from '@/types/database'

type Machine = Database['public']['Tables']['machines']['Row']
type WorkOrder = Database['public']['Tables']['work_orders']['Row'] & {
  machines: { name: string; location: string } | null
  profiles: { name: string } | null
}

export default function DashboardPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)

  // KPI state
  const [totalMachines, setTotalMachines] = useState(0)
  const [machinesRunning, setMachinesRunning] = useState(0)
  const [machinesBreakdown, setMachinesBreakdown] = useState(0)
  const [openWOs, setOpenWOs] = useState(0)
  const [overdueSchedules, setOverdueSchedules] = useState(0)
  const [activeDowntimes, setActiveDowntimes] = useState(0)
  const [machines, setMachines] = useState<Machine[]>([])
  const [recentWOs, setRecentWOs] = useState<WorkOrder[]>([])

  const fetchDashboard = useCallback(async () => {
    const [machinesRes, wosRes, pmRes, downtimeRes] = await Promise.all([
      supabase.from('machines').select('*').order('name'),
      supabase
        .from('work_orders')
        .select('*, machines(name, location), profiles(name)')
        .not('status', 'in', '(closed,cancelled)')
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('pm_schedules')
        .select('id')
        .lt('next_due', new Date().toISOString())
        .neq('status', 'completed'),
      supabase
        .from('downtime_logs')
        .select('id')
        .is('ended_at', null),
    ])

    if (machinesRes.data) {
      setMachines(machinesRes.data)
      setTotalMachines(machinesRes.data.length)
      setMachinesRunning(machinesRes.data.filter(m => m.status === 'running').length)
      setMachinesBreakdown(machinesRes.data.filter(m => m.status === 'breakdown').length)
    }
    if (wosRes.data) {
      setRecentWOs(wosRes.data as WorkOrder[])
      setOpenWOs(wosRes.data.length)
    }
    if (pmRes.data) setOverdueSchedules(pmRes.data.length)
    if (downtimeRes.data) setActiveDowntimes(downtimeRes.data.length)

    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchDashboard()

    // Realtime subscriptions
    const channel = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'machines' }, fetchDashboard)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_orders' }, fetchDashboard)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'downtime_logs' }, fetchDashboard)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetchDashboard, supabase])

  if (loading) return <LoadingSkeleton />

  const uptimePct = totalMachines > 0
    ? Math.round((machinesRunning / totalMachines) * 100)
    : 0

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <PageHeader title="Dashboard" subtitle="Live plant overview" />

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          title="Machines Running"
          value={`${machinesRunning}/${totalMachines}`}
          subtitle={`${uptimePct}% uptime`}
          icon={Factory}
          color="green"
        />
        <KpiCard
          title="Breakdowns"
          value={machinesBreakdown}
          subtitle={activeDowntimes > 0 ? `${activeDowntimes} active logs` : 'All clear'}
          icon={AlertTriangle}
          color={machinesBreakdown > 0 ? 'red' : 'green'}
        />
        <KpiCard
          title="Open Work Orders"
          value={openWOs}
          subtitle="Pending + in progress"
          icon={ClipboardList}
          color={openWOs > 5 ? 'amber' : 'default'}
        />
        <KpiCard
          title="Overdue PM"
          value={overdueSchedules}
          subtitle="Past due date"
          icon={Calendar}
          color={overdueSchedules > 0 ? 'amber' : 'green'}
        />
      </div>

      {/* Machine Grid + Recent WOs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Machine Status Grid */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Machine Status</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {machines.map((machine) => (
              <MachineCard key={machine.id} machine={machine} compact />
            ))}
          </div>
        </div>

        {/* Recent Work Orders */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Recent Work Orders</h2>
          <div className="space-y-2">
            {recentWOs.length === 0 ? (
              <Card>
                <CardContent className="flex items-center gap-3 py-4">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-sm text-muted-foreground">No open work orders</span>
                </CardContent>
              </Card>
            ) : (
              recentWOs.map((wo) => (
                <Card key={wo.id} className="hover:bg-secondary/50 transition-colors">
                  <CardContent className="py-3 px-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{wo.machines?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground truncate">{wo.description}</p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(wo.created_at), { addSuffix: true })}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <WoStatusBadge status={wo.status} />
                        <PriorityBadge priority={wo.priority} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
