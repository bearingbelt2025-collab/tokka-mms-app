'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/auth-context'
import { PageHeader } from '@/components/page-header'
import { LoadingSkeleton } from '@/components/loading-skeleton'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { AlertTriangle, Plus, Loader2, Clock, CheckCircle2, Timer } from 'lucide-react'
import { mutate } from '@/lib/supabase/mutations'
import { format, formatDistanceToNow, differenceInMinutes } from 'date-fns'
import type { Database } from '@/types/database'

type DowntimeLog = Database['public']['Tables']['downtime_logs']['Row'] & {
  machines: { name: string; location: string } | null
  profiles: { name: string } | null
}
type Machine = Database['public']['Tables']['machines']['Row']

export default function DowntimePage() {
  const supabase = createClient()
  const { profile, user } = useAuth()
  const { toast } = useToast()

  const [logs, setLogs] = useState<DowntimeLog[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [now, setNow] = useState(new Date())

  const [form, setForm] = useState({
    machine_id: '',
    reason: '',
  })

  const fetchData = useCallback(async () => {
    const [logsRes, machRes] = await Promise.all([
      supabase
        .from('downtime_logs')
        .select('*, machines(name, location), profiles(name)')
        .order('started_at', { ascending: false }),
      supabase.from('machines').select('*').order('name'),
    ])
    if (logsRes.data) setLogs(logsRes.data as DowntimeLog[])
    if (machRes.data) setMachines(machRes.data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchData()
    // Live clock for active downtimes
    const interval = setInterval(() => setNow(new Date()), 60000)
    // Realtime
    const channel = supabase
      .channel('downtime-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'downtime_logs' }, fetchData)
      .subscribe()
    return () => {
      clearInterval(interval)
      supabase.removeChannel(channel)
    }
  }, [fetchData, supabase])

  const handleLogDowntime = async () => {
    if (!form.machine_id || !form.reason) {
      toast({ title: 'Required fields missing', description: 'Machine and reason are required.', variant: 'destructive' })
      return
    }
    setSaving(true)
    const { error } = await mutate(
      supabase.from('downtime_logs').insert({
        machine_id: form.machine_id,
        reason: form.reason,
        started_at: new Date().toISOString(),
        logged_by: user!.id,
      })
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else {
      toast({ title: 'Downtime logged' })
      setCreateOpen(false)
      setForm({ machine_id: '', reason: '' })
      fetchData()
    }
    setSaving(false)
  }

  const handleEndDowntime = async (log: DowntimeLog) => {
    const endedAt = new Date().toISOString()
    const durationMin = differenceInMinutes(new Date(endedAt), new Date(log.started_at))
    const { error } = await mutate(
      supabase.from('downtime_logs').update({
        ended_at: endedAt,
        duration_minutes: durationMin,
      }).eq('id', log.id)
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else toast({ title: 'Downtime ended', description: `Duration: ${durationMin} minutes` })
    fetchData()
  }

  const formatDuration = (log: DowntimeLog) => {
    if (log.duration_minutes) {
      const h = Math.floor(log.duration_minutes / 60)
      const m = log.duration_minutes % 60
      return h > 0 ? `${h}h ${m}m` : `${m}m`
    }
    if (!log.ended_at) {
      const mins = differenceInMinutes(now, new Date(log.started_at))
      const h = Math.floor(mins / 60)
      const m = mins % 60
      return h > 0 ? `${h}h ${m}m (live)` : `${m}m (live)`
    }
    return '—'
  }

  if (loading) return <LoadingSkeleton />

  const active = logs.filter(l => !l.ended_at)
  const resolved = logs.filter(l => l.ended_at)

  return (
    <div className="p-4 lg:p-6 space-y-4">
      <PageHeader
        title="Downtime"
        subtitle={`${active.length} active · ${resolved.length} resolved`}
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-1" /> Log Downtime
          </Button>
        }
      />

      {/* Active Downtimes */}
      {active.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-destructive uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Active Downtime ({active.length})
          </h2>
          {active.map((log) => (
            <Card key={log.id} className="border-destructive/50 bg-destructive/5">
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{log.machines?.name}</p>
                      <Badge variant="destructive" className="text-xs">LIVE</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{log.machines?.location}</p>
                    <p className="text-xs mt-1">{log.reason}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Started: {format(new Date(log.started_at), 'HH:mm dd/MM')}
                      </span>
                      <span className="flex items-center gap-1 text-destructive font-mono font-medium">
                        <Timer className="w-3 h-3" />
                        {formatDuration(log)}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => handleEndDowntime(log)}>
                    <CheckCircle2 className="w-4 h-4 mr-1" /> End
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Resolved</h2>
          {resolved.map((log) => (
            <Card key={log.id}>
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{log.machines?.name}</p>
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    </div>
                    <p className="text-xs text-muted-foreground">{log.machines?.location}</p>
                    <p className="text-xs mt-1">{log.reason}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                      <span>{format(new Date(log.started_at), 'dd MMM yyyy HH:mm')}</span>
                      <span className="font-mono font-medium text-foreground">{formatDuration(log)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {logs.length === 0 && (
        <EmptyState icon={AlertTriangle} title="No downtime logs" description="Log machine downtime to track availability and MTTR." />
      )}

      {/* Log Downtime Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Log Downtime</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Machine *</Label>
              <Select value={form.machine_id} onValueChange={v => setForm(f => ({ ...f, machine_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select machine..." /></SelectTrigger>
                <SelectContent>
                  {machines.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.name} — {m.location}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea
                value={form.reason}
                onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="Describe the reason for downtime..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleLogDowntime} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Log Downtime
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
