'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/auth-context'
import { PageHeader } from '@/components/page-header'
import { LoadingSkeleton } from '@/components/loading-skeleton'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { Calendar, Plus, Loader2, CheckCircle2, AlertCircle, Clock } from 'lucide-react'
import { PM_FREQUENCIES } from '@/lib/constants'
import { mutate } from '@/lib/supabase/mutations'
import { format, isPast, isToday, addDays, addWeeks, addMonths } from 'date-fns'
import type { Database } from '@/types/database'

type PMSchedule = Database['public']['Tables']['pm_schedules']['Row'] & {
  machines: { name: string; location: string } | null
}
type Machine = Database['public']['Tables']['machines']['Row']

export default function PMSchedulePage() {
  const supabase = createClient()
  const { profile } = useAuth()
  const { toast } = useToast()
  const isAdmin = profile?.role === 'admin'

  const [schedules, setSchedules] = useState<PMSchedule[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    machine_id: '',
    task_name: '',
    frequency: 'monthly' as PMSchedule['frequency'],
    next_due: '',
    notes: '',
  })

  const fetchData = useCallback(async () => {
    const [pmRes, machRes] = await Promise.all([
      supabase
        .from('pm_schedules')
        .select('*, machines(name, location)')
        .order('next_due', { ascending: true }),
      supabase.from('machines').select('*').order('name'),
    ])
    if (pmRes.data) setSchedules(pmRes.data as PMSchedule[])
    if (machRes.data) setMachines(machRes.data)
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchData() }, [fetchData])

  const getNextDue = (freq: string, fromDate: Date = new Date()): Date => {
    switch (freq) {
      case 'daily': return addDays(fromDate, 1)
      case 'weekly': return addWeeks(fromDate, 1)
      case 'monthly': return addMonths(fromDate, 1)
      case 'quarterly': return addMonths(fromDate, 3)
      case 'yearly': return addMonths(fromDate, 12)
      default: return addMonths(fromDate, 1)
    }
  }

  const handleCreate = async () => {
    if (!form.machine_id || !form.task_name || !form.next_due) {
      toast({ title: 'Required fields missing', variant: 'destructive' })
      return
    }
    setSaving(true)
    const { error } = await mutate(
      supabase.from('pm_schedules').insert({
        machine_id: form.machine_id,
        task_name: form.task_name,
        frequency: form.frequency,
        next_due: new Date(form.next_due).toISOString(),
        notes: form.notes || null,
        status: 'pending',
      })
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else {
      toast({ title: 'PM schedule created' })
      setCreateOpen(false)
      setForm({ machine_id: '', task_name: '', frequency: 'monthly', next_due: '', notes: '' })
      fetchData()
    }
    setSaving(false)
  }

  const handleComplete = async (schedule: PMSchedule) => {
    const nextDue = getNextDue(schedule.frequency ?? 'monthly')
    const { error } = await mutate(
      supabase.from('pm_schedules').update({
        status: 'completed',
        last_completed: new Date().toISOString(),
        next_due: nextDue.toISOString(),
      }).eq('id', schedule.id)
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else toast({ title: 'PM marked complete', description: `Next due: ${format(nextDue, 'dd MMM yyyy')}` })
    fetchData()
  }

  const getDueStatus = (nextDue: string) => {
    const date = new Date(nextDue)
    if (isPast(date) && !isToday(date)) return 'overdue'
    if (isToday(date)) return 'today'
    return 'upcoming'
  }

  if (loading) return <LoadingSkeleton />

  return (
    <div className="p-4 lg:p-6 space-y-4">
      <PageHeader
        title="PM Schedule"
        subtitle={`${schedules.length} schedules`}
        action={isAdmin ? (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-1" /> Add Schedule
          </Button>
        ) : undefined}
      />

      {schedules.length === 0 ? (
        <EmptyState icon={Calendar} title="No PM schedules" description="Add preventive maintenance schedules to track recurring tasks." />
      ) : (
        <div className="space-y-2">
          {schedules.map((schedule) => {
            const dueStatus = getDueStatus(schedule.next_due)
            return (
              <Card key={schedule.id} className={dueStatus === 'overdue' ? 'border-destructive/50' : ''}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5">
                        {dueStatus === 'overdue' ? (
                          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                        ) : dueStatus === 'today' ? (
                          <Clock className="w-5 h-5 text-amber-500 flex-shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm">{schedule.task_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {schedule.machines?.name} · {schedule.machines?.location}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs capitalize">
                            {schedule.frequency}
                          </Badge>
                          <span className={`text-xs font-medium ${
                            dueStatus === 'overdue' ? 'text-destructive' :
                            dueStatus === 'today' ? 'text-amber-500' : 'text-muted-foreground'
                          }`}>
                            {dueStatus === 'overdue' ? 'OVERDUE · ' : ''}
                            Due: {format(new Date(schedule.next_due), 'dd MMM yyyy')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={dueStatus === 'overdue' ? 'destructive' : 'outline'}
                      onClick={() => handleComplete(schedule)}
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1" /> Done
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Schedule Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add PM Schedule</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Machine *</Label>
              <Select value={form.machine_id} onValueChange={v => setForm(f => ({ ...f, machine_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select machine..." /></SelectTrigger>
                <SelectContent>
                  {machines.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Task Name *</Label>
              <Input
                value={form.task_name}
                onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))}
                placeholder="e.g. Lubricate bearings"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v as PMSchedule['frequency'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PM_FREQUENCIES.map(f => (
                      <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Next Due *</Label>
                <Input
                  type="date"
                  value={form.next_due}
                  onChange={e => setForm(f => ({ ...f, next_due: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Optional notes..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
