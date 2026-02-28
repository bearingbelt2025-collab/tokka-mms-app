'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/auth-context'
import { MachineCard } from '@/components/machine-card'
import { StatusBadge } from '@/components/status-badge'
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
import { useToast } from '@/hooks/use-toast'
import { Factory, Plus, Search, Loader2, Pencil, Trash2 } from 'lucide-react'
import { MACHINE_STATUSES } from '@/lib/constants'
import { mutate } from '@/lib/supabase/mutations'
import type { Database } from '@/types/database'

type Machine = Database['public']['Tables']['machines']['Row']
type MachineInsert = Database['public']['Tables']['machines']['Insert']

const emptyForm: MachineInsert = {
  name: '',
  model: '',
  serial_number: '',
  location: '',
  status: 'running',
  notes: '',
}

export default function MachinesPage() {
  const supabase = createClient()
  const { profile } = useAuth()
  const { toast } = useToast()
  const isAdmin = profile?.role === 'admin'

  const [machines, setMachines] = useState<Machine[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingMachine, setEditingMachine] = useState<Machine | null>(null)
  const [form, setForm] = useState<MachineInsert>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const fetchMachines = useCallback(async () => {
    const { data } = await supabase.from('machines').select('*').order('name')
    if (data) setMachines(data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchMachines()
    const channel = supabase
      .channel('machines-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'machines' }, fetchMachines)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchMachines, supabase])

  const filtered = machines.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.location?.toLowerCase().includes(search.toLowerCase()) ||
      m.model?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || m.status === statusFilter
    return matchSearch && matchStatus
  })

  const openCreate = () => {
    setEditingMachine(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (machine: Machine) => {
    setEditingMachine(machine)
    setForm({
      name: machine.name,
      model: machine.model ?? '',
      serial_number: machine.serial_number ?? '',
      location: machine.location ?? '',
      status: machine.status,
      notes: machine.notes ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name || !form.location) {
      toast({ title: 'Required fields missing', description: 'Name and location are required.', variant: 'destructive' })
      return
    }
    setSaving(true)
    if (editingMachine) {
      const { error } = await mutate(
        supabase.from('machines').update(form).eq('id', editingMachine.id)
      )
      if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
      else toast({ title: 'Machine updated' })
    } else {
      const { error } = await mutate(
        supabase.from('machines').insert(form)
      )
      if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
      else toast({ title: 'Machine added' })
    }
    setSaving(false)
    setDialogOpen(false)
    fetchMachines()
  }

  const handleDelete = async (id: string) => {
    const { error } = await mutate(
      supabase.from('machines').delete().eq('id', id)
    )
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' })
    else toast({ title: 'Machine deleted' })
    setDeleteConfirm(null)
    fetchMachines()
  }

  if (loading) return <LoadingSkeleton />

  return (
    <div className="p-4 lg:p-6 space-y-4">
      <PageHeader
        title="Machines"
        subtitle={`${machines.length} registered`}
        action={isAdmin ? (
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1" /> Add Machine
          </Button>
        ) : undefined}
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search machines..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {MACHINE_STATUSES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Machine Grid */}
      {filtered.length === 0 ? (
        <EmptyState icon={Factory} title="No machines found" description="Try adjusting your search or filters." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((machine) => (
            <MachineCard
              key={machine.id}
              machine={machine}
              actions={isAdmin ? (
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(machine)}>
                    <Pencil className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button variant="destructive" size="sm" className="flex-1" onClick={() => setDeleteConfirm(machine.id)}>
                    <Trash2 className="w-3 h-3 mr-1" /> Delete
                  </Button>
                </div>
              ) : undefined}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingMachine ? 'Edit Machine' : 'Add Machine'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Name *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Wire Drawing Machine #1" />
              </div>
              <div className="space-y-1.5">
                <Label>Model</Label>
                <Input value={form.model ?? ''} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} placeholder="e.g. WD-500" />
              </div>
              <div className="space-y-1.5">
                <Label>Serial Number</Label>
                <Input value={form.serial_number ?? ''} onChange={e => setForm(f => ({ ...f, serial_number: e.target.value }))} placeholder="SN-XXXXX" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Location *</Label>
                <Input value={form.location ?? ''} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Building A, Line 1" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status ?? 'running'} onValueChange={v => setForm(f => ({ ...f, status: v as Machine['status'] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MACHINE_STATUSES.map(s => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Notes</Label>
                <Textarea value={form.notes ?? ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." rows={3} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingMachine ? 'Save Changes' : 'Add Machine'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Machine?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete the machine and all related records. This cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
