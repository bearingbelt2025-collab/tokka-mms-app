'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/auth-context'
import { WoStatusBadge } from '@/components/wo-status-badge'
import { PriorityBadge } from '@/components/priority-badge'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { ClipboardList, Plus, Search, Loader2, Eye, Pencil } from 'lucide-react'
import { WO_STATUSES, WO_PRIORITIES, ISSUE_TYPES } from '@/lib/constants'
import { mutate } from '@/lib/supabase/mutations'
import { formatDistanceToNow, format } from 'date-fns'
import type { Database } from '@/types/database'

type WorkOrder = Database['public']['Tables']['work_orders']['Row'] & {
  machines: { name: string; location: string } | null
  profiles: { name: string } | null
}
type Machine = Database['public']['Tables']['machines']['Row']
type Profile = Database['public']['Tables']['profiles']['Row']

export default function WorkOrdersPage() {
  const supabase = createClient()
  const { profile, user } = useAuth()
  const { toast } = useToast()
  const isAdmin = profile?.role === 'admin'

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [technicians, setTechnicians] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    machine_id: '',
    issue_type: 'mechanical',
    priority: 'medium',
    description: '',
    assigned_to: '',
  })

  const fetchData = useCallback(async () => {
    const [woRes, machRes, profRes] = await Promise.all([
      supabase
        .from('work_orders')
        .select('*, machines(name, location), profiles(name)')
        .order('created_at', { ascending: false }),
      supabase.from('machines').select('*').order('name'),
      supabase.from('profiles').select('*').eq('role', 'technician'),
    ])
    if (woRes.data) setWorkOrders(woRes.data as WorkOrder[])
    if (machRes.data) setMachines(machRes.data)
    if (profRes.data) setTechnicians(profRes.data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchData()
    const channel = supabase
      .channel('wo-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_orders' }, fetchData)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchData, supabase])

  const filtered = workOrders.filter(wo => {
    const matchSearch =
      wo.machines?.name.toLowerCase().includes(search.toLowerCase()) ||
      wo.description.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || wo.status === statusFilter
    const matchPriority = priorityFilter === 'all' || wo.priority === priorityFilter
    return matchSearch && matchStatus && matchPriority
  })

  const handleCreate = async () => {
    if (!form.machine_id || !form.description) {
      toast({ title: 'Required fields missing', description: 'Machine and description are required.', variant: 'destructive' })
      return
    }
    setSaving(true)
    const { error } = await mutate(
      supabase.from('work_orders').insert({
        machine_id: form.machine_id,
        issue_type: form.issue_type as WorkOrder['issue_type'],
        priority: form.priority as WorkOrder['priority'],
        description: form.description,
        assigned_to: form.assigned_to || null,
        created_by: user!.id,
        status: 'open',
      })
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else {
      toast({ title: 'Work order created' })
      setCreateOpen(false)
      setForm({ machine_id: '', issue_type: 'mechanical', priority: 'medium', description: '', assigned_to: '' })
      fetchData()
    }
    setSaving(false)
  }

  const handleStatusUpdate = async (woId: string, newStatus: WorkOrder['status']) => {
    const updateData: Partial<WorkOrder> = { status: newStatus }
    if (newStatus === 'in_progress' && !selectedWO?.started_at) {
      updateData.started_at = new Date().toISOString()
    }
    if (newStatus === 'closed') {
      updateData.completed_at = new Date().toISOString()
    }
    const { error } = await mutate(
      supabase.from('work_orders').update(updateData).eq('id', woId)
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else {
      toast({ title: 'Status updated' })
      fetchData()
      setViewOpen(false)
    }
  }

  if (loading) return <LoadingSkeleton />

  return (
    <div className="p-4 lg:p-6 space-y-4">
      <PageHeader
        title="Work Orders"
        subtitle={`${workOrders.length} total`}
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-1" /> New WO
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search work orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {WO_STATUSES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            {WO_PRIORITIES.map(p => (
              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        {filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No work orders found" />
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Machine</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((wo) => (
                  <TableRow key={wo.id}>
                    <TableCell className="font-medium">{wo.machines?.name ?? '—'}</TableCell>
                    <TableCell className="max-w-xs">
                      <p className="truncate text-sm">{wo.description}</p>
                      <p className="text-xs text-muted-foreground capitalize">{wo.issue_type.replace('_', ' ')}</p>
                    </TableCell>
                    <TableCell><PriorityBadge priority={wo.priority} /></TableCell>
                    <TableCell><WoStatusBadge status={wo.status} /></TableCell>
                    <TableCell className="text-sm">{wo.profiles?.name ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(wo.created_at), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setSelectedWO(wo); setViewOpen(true) }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2">
        {filtered.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No work orders found" />
        ) : (
          filtered.map((wo) => (
            <Card
              key={wo.id}
              className="cursor-pointer hover:bg-secondary/50 transition-colors"
              onClick={() => { setSelectedWO(wo); setViewOpen(true) }}
            >
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-sm">{wo.machines?.name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{wo.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(wo.created_at), { addSuffix: true })}
                      {wo.profiles?.name && ` · ${wo.profiles.name}`}
                    </p>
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

      {/* Create WO Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Work Order</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Machine *</Label>
              <Select value={form.machine_id} onValueChange={v => setForm(f => ({ ...f, machine_id: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select machine..." />
                </SelectTrigger>
                <SelectContent>
                  {machines.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Issue Type</Label>
                <Select value={form.issue_type} onValueChange={v => setForm(f => ({ ...f, issue_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ISSUE_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WO_PRIORITIES.map(p => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Describe the issue..."
                rows={3}
              />
            </div>
            {isAdmin && (
              <div className="space-y-1.5">
                <Label>Assign To</Label>
                <Select value={form.assigned_to} onValueChange={v => setForm(f => ({ ...f, assigned_to: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Unassigned</SelectItem>
                    {technicians.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Work Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View/Edit WO Dialog */}
      {selectedWO && (
        <Dialog open={viewOpen} onOpenChange={setViewOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Work Order Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Machine</p>
                  <p className="font-medium">{selectedWO.machines?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Location</p>
                  <p className="font-medium">{selectedWO.machines?.location ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Issue Type</p>
                  <p className="font-medium capitalize">{selectedWO.issue_type.replace('_', ' ')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Priority</p>
                  <PriorityBadge priority={selectedWO.priority} />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <WoStatusBadge status={selectedWO.status} />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Assigned To</p>
                  <p className="font-medium">{selectedWO.profiles?.name ?? 'Unassigned'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground text-xs">Description</p>
                  <p className="font-medium">{selectedWO.description}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Created</p>
                  <p className="font-medium text-xs">{format(new Date(selectedWO.created_at), 'dd MMM yyyy HH:mm')}</p>
                </div>
                {selectedWO.completed_at && (
                  <div>
                    <p className="text-muted-foreground text-xs">Completed</p>
                    <p className="font-medium text-xs">{format(new Date(selectedWO.completed_at), 'dd MMM yyyy HH:mm')}</p>
                  </div>
                )}
              </div>

              {/* Status Actions */}
              {selectedWO.status !== 'closed' && selectedWO.status !== 'cancelled' && (
                <div className="border-t pt-3">
                  <p className="text-xs text-muted-foreground mb-2">Update Status</p>
                  <div className="flex gap-2 flex-wrap">
                    {selectedWO.status === 'open' && (
                      <Button size="sm" onClick={() => handleStatusUpdate(selectedWO.id, 'in_progress')}>
                        Start Work
                      </Button>
                    )}
                    {selectedWO.status === 'in_progress' && (
                      <>
                        <Button size="sm" onClick={() => handleStatusUpdate(selectedWO.id, 'on_hold')}>
                          Put On Hold
                        </Button>
                        <Button size="sm" variant="default" onClick={() => handleStatusUpdate(selectedWO.id, 'closed')}>
                          Mark Complete
                        </Button>
                      </>
                    )}
                    {selectedWO.status === 'on_hold' && (
                      <Button size="sm" onClick={() => handleStatusUpdate(selectedWO.id, 'in_progress')}>
                        Resume
                      </Button>
                    )}
                    {isAdmin && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(selectedWO.id, 'cancelled')}>
                        Cancel WO
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
