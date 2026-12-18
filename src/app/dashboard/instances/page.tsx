'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Filter, Smartphone, Loader2, Trash2, RotateCcw, LogOut, Settings, MoreVertical, X, ChevronDown, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Skeleton, SkeletonTableRow } from '@/components/ui/skeleton'
import { cn, formatRelativeTime } from '@/lib/utils'
import { mockInstances, mockTariffs, getInstancesByUser } from '@/lib/mock-data'
import { getClientCache, setClientCache } from '@/lib/client-cache'
import { Instance, InstanceStatus, Tariff } from '@/types'

const statusConfig: Record<InstanceStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  unauthorized: { label: 'Disconnected', variant: 'default' },
  connecting: { label: 'Connecting', variant: 'warning' },
  authorized: { label: 'Connected', variant: 'success' },
  blocked: { label: 'Blocked', variant: 'danger' },
  suspended: { label: 'Suspended', variant: 'danger' },
}

const tariffLabels: Record<string, string> = {
  unlimited: 'Unlimited',
}

export default function InstancesPage() {
  const router = useRouter()
  const cachedInstances = getClientCache<Instance[]>('instances:list')
  const [instances, setInstances] = React.useState<Instance[]>(cachedInstances || [])
  const [loading, setLoading] = React.useState(!cachedInstances)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [showCreateModal, setShowCreateModal] = React.useState(false)
  const [newInstanceName, setNewInstanceName] = React.useState('')
  const [selectedTariff, setSelectedTariff] = React.useState<Tariff['id']>(mockTariffs[0].id)
  const [creating, setCreating] = React.useState(false)
  const [createError, setCreateError] = React.useState('')
  const [statusMessage, setStatusMessage] = React.useState('')

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initialQ = params.get('q')
    if (initialQ) setSearchQuery(initialQ)
    fetchInstances()
  }, [])

  const fetchInstances = async () => {
    if (instances.length === 0) setLoading(true)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('q', searchQuery)
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter)

      const res = await fetch(`/api/instances?${params.toString()}`)
      const data = await res.json()
      const list: Instance[] = data.instances || []
      setInstances(list)
      if (!searchQuery && statusFilter === 'all') {
        setClientCache('instances:list', list)
      }
    } catch {
      setInstances(getInstancesByUser('user-1'))
    } finally {
      setLoading(false)
    }
  }

  const handleCreateInstance = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')

    if (!newInstanceName.trim()) {
      setCreateError('Instance name is required')
      return
    }

    setCreating(true)
    try {
      const res = await fetch('/api/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newInstanceName.trim(), tariff_id: selectedTariff }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create instance')
        return
      }
      setInstances((prev) => {
        const next = [data.instance, ...prev]
        setClientCache('instances:list', next)
        return next
      })
      setShowCreateModal(false)
      setNewInstanceName('')
      setSelectedTariff(mockTariffs[0].id)
      setStatusMessage('Instance created successfully')
      setTimeout(() => setStatusMessage(''), 4000)
    } catch {
      setCreateError('Something went wrong. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const handleReboot = async (instanceId: string) => {
    try {
      await fetch(`/api/instances/${instanceId}/reboot`, { method: 'POST' })
      fetchInstances()
    } catch {
      alert('Failed to reboot instance')
    }
  }

  const handleLogout = async (instanceId: string) => {
    if (!confirm('Disconnect WhatsApp from this instance? You will need to scan the QR code again.')) return
    try {
      await fetch(`/api/instances/${instanceId}/logout`, { method: 'POST' })
      fetchInstances()
    } catch {
      alert('Failed to disconnect instance')
    }
  }

  const handleDelete = async (instanceId: string) => {
    if (!confirm('Delete this instance permanently? This action cannot be undone.')) return
    try {
      await fetch(`/api/instances/${instanceId}`, { method: 'DELETE' })
      setInstances((prev) => prev.filter((i) => i.id !== instanceId))
    } catch {
      alert('Failed to delete instance')
    }
  }

  const handleRegenerateToken = async (instanceId: string) => {
    if (!confirm('Regenerate API token? The old token will be invalidated immediately.')) return
    try {
      const res = await fetch(`/api/instances/${instanceId}/token/regenerate`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        navigator.clipboard.writeText(data.token)
        alert('New token generated and copied to clipboard')
        fetchInstances()
      }
    } catch {
      alert('Failed to regenerate token')
    }
  }

  const filteredInstances = instances.filter((instance) => {
    const matchesSearch =
      instance.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      instance.id_instance.includes(searchQuery)
    const matchesStatus = statusFilter === 'all' || !statusFilter || instance.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text">Instances</h1>
          <p className="text-text-muted">Manage your WhatsApp API instances</p>
        </div>
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Create Instance
            </Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Create new instance</DialogTitle>
              <DialogDescription>
                Choose a name and tariff plan for your new WhatsApp instance.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateInstance} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="instance-name">Instance name</Label>
                <Input
                  id="instance-name"
                  placeholder="My WhatsApp Instance"
                  value={newInstanceName}
                  onChange={(e) => setNewInstanceName(e.target.value)}
                  error={createError}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tariff-select">Tariff plan</Label>
                <Select value={selectedTariff} onValueChange={setSelectedTariff}>
                  <SelectTrigger id="tariff-select">
                    <SelectValue placeholder="Select a plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockTariffs.map((tariff) => (
                      <SelectItem key={tariff.id} value={tariff.id}>
                        {tariff.name} — Free (All features)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Instance
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        {statusMessage && (
          <div className="mx-6 mt-4 rounded-md bg-success-light px-4 py-2.5 text-sm text-success" role="status">
            {statusMessage}
          </div>
        )}
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
              <Input
                placeholder="Search instances…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                aria-label="Search instances"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="unauthorized">Disconnected</SelectItem>
                <SelectItem value="connecting">Connecting</SelectItem>
                <SelectItem value="authorized">Connected</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonTableRow key={i} columns={6} />
              ))}
            </div>
          ) : filteredInstances.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <Smartphone className="h-16 w-16 text-border mb-4" aria-hidden="true" />
              <h3 className="text-lg font-medium text-text mb-1">
                {searchQuery || (statusFilter && statusFilter !== 'all') ? 'No instances found' : 'No instances yet'}
              </h3>
              <p className="text-text-muted mb-6 max-w-sm">
                {searchQuery || (statusFilter && statusFilter !== 'all')
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Create your first WhatsApp instance to get started.'}
              </p>
              {!searchQuery && (!statusFilter || statusFilter === 'all') && (
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create Instance
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Instance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tariff</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Last Activity</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstances.map((instance) => {
                    const status = statusConfig[instance.status]
                    return (
                      <TableRow key={instance.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-text">{instance.name}</p>
                            <p className="text-xs text-text-muted font-mono">{instance.id_instance}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.variant} pulsing={instance.status === 'connecting'}>
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="neutral">{tariffLabels[instance.tariff?.code || ''] || 'Unknown'}</Badge>
                        </TableCell>
                        <TableCell>
                          {instance.phone_number ? (
                            <span className="font-mono text-sm">{instance.phone_number}</span>
                          ) : (
                            <span className="text-text-muted">Not connected</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {instance.last_message_at ? (
                            <span className="text-sm">{formatRelativeTime(instance.last_message_at)}</span>
                          ) : (
                            <span className="text-text-muted">Never</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label="More actions">
                                <MoreVertical className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <a href={`/dashboard/instances/${instance.id}`}>
                                  <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                                  Open Dashboard
                                </a>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {instance.status === 'authorized' && (
                                <>
                                  <DropdownMenuItem onClick={() => handleReboot(instance.id)}>
                                    <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                                    Reboot
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleLogout(instance.id)} className="text-warning focus:text-warning">
                                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                                    Disconnect
                                  </DropdownMenuItem>
                                </>
                              )}
                              {instance.status === 'unauthorized' && (
                                <DropdownMenuItem onClick={() => handleReboot(instance.id)}>
                                  <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                                  Retry Connection
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleRegenerateToken(instance.id)}>
                                <span className="mr-2 flex h-4 w-4 items-center justify-center text-xs font-mono">
                                  <Copy className="h-4 w-4" aria-hidden="true" />
                                </span>
                                Regenerate Token
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDelete(instance.id)} className="text-danger focus:text-danger">
                                <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}