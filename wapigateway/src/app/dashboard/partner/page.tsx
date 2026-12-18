'use client'

import * as React from 'react'
import { Plus, Users, Infinity as InfinityIcon, Smartphone, CheckCircle, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SkeletonTableRow } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import { mockTariffs, mockPartnerClientsList, MockPartnerClientEntry } from '@/lib/mock-data'
import { Tariff } from '@/types'

export default function PartnerPage() {
  const [clients, setClients] = React.useState<MockPartnerClientEntry[]>([])
  const [loading, setLoading] = React.useState(true)
  const [showCreateModal, setShowCreateModal] = React.useState(false)
  const [newClientEmail, setNewClientEmail] = React.useState('')
  const [newClientName, setNewClientName] = React.useState('')
  const [selectedTariff, setSelectedTariff] = React.useState<Tariff['id']>(mockTariffs[0].id)
  const [creating, setCreating] = React.useState(false)
  const [createError, setCreateError] = React.useState('')
  const [partnerId, setPartnerId] = React.useState('CTWA-PARTNER-001')
  const [copiedPartnerId, setCopiedPartnerId] = React.useState(false)
  const creatingRef = React.useRef(false)

  React.useEffect(() => {
    const fetchClients = async () => {
      try {
        const [clientsRes, meRes] = await Promise.all([
          fetch('/api/partner/clients'),
          fetch('/api/auth/me'),
        ])
        const data = await clientsRes.json()
        setClients(data.clients || [])
        if (meRes.ok) {
          const meData = await meRes.json()
          if (meData.user?.partner_id) {
            setPartnerId(meData.user.partner_id)
          }
        }
      } catch {
        setClients(mockPartnerClientsList)
      } finally {
        setLoading(false)
      }
    }
    fetchClients()
  }, [])

  const totalClients = clients.length

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault()
    if (creatingRef.current) return
    setCreateError('')
    if (!newClientEmail.trim() || !newClientName.trim()) {
      setCreateError('Client name and email are required')
      return
    }
    creatingRef.current = true
    setCreating(true)
    try {
      const res = await fetch('/api/partner/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClientName.trim(),
          email: newClientEmail.trim(),
          tariff_id: selectedTariff,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create client instance')
        return
      }
      setClients((prev) => [data.client, ...prev])
      setShowCreateModal(false)
      setNewClientEmail('')
      setNewClientName('')
    } catch {
      setCreateError('Failed to create client instance')
    } finally {
      creatingRef.current = false
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-text">Partner Dashboard</h1>
        <p className="text-text-muted">Manage unlimited client instances across your workspace.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-text-muted" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-text">{totalClients}</div>
            <p className="text-text-muted">Active client instances</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Client Plan</CardTitle>
            <InfinityIcon className="h-4 w-4 text-accent" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-text">Unlimited</div>
            <p className="text-text-muted">All features free per client</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-text-muted">Your Partner ID</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => {
                navigator.clipboard.writeText(partnerId)
                setCopiedPartnerId(true)
                setTimeout(() => setCopiedPartnerId(false), 2000)
              }}
              aria-label="Copy Partner ID"
            >
              {copiedPartnerId ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4 text-text-muted" />}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold font-mono text-text truncate">{partnerId}</div>
            <p className="text-text-muted">Use for partner client provisioning</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Client Instances</CardTitle>
            <CardDescription>Provision unlimited WAapi instances for your clients.</CardDescription>
          </div>
          <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <DialogHeader>
                <DialogTitle>Create client instance</DialogTitle>
                <DialogDescription>
                  Provision a new unlimited WhatsApp instance for your client.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateClient} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="client-name">Client name</Label>
                  <Input
                    id="client-name"
                    placeholder="Acme Corporation"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="client-email">Client email</Label>
                  <Input
                    id="client-email"
                    type="email"
                    placeholder="billing@client.com"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="client-tariff">Plan</Label>
                  <Select value={selectedTariff} onValueChange={setSelectedTariff}>
                    <SelectTrigger id="client-tariff">
                      <SelectValue placeholder="Select plan" />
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
                {createError && (
                  <p className="text-sm text-danger" role="alert">{createError}</p>
                )}
                <DialogFooter>
                  <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={creating} disabled={creating}>
                    Create Instance
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <SkeletonTableRow key={i} columns={5} />
            ))
          ) : clients.length === 0 ? (
            <div className="py-12 text-center">
              <Smartphone className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
              <h3 className="text-lg font-medium text-text mb-1">No clients yet</h3>
              <p className="text-text-muted mb-6">Add your first client to provision an unlimited instance.</p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Add Client
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Instance</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Since</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => {
                  const tariff = mockTariffs.find((t) => t.id === client.tariff_id) || mockTariffs[0]
                  return (
                    <TableRow key={client.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-text">{client.name}</p>
                          <p className="text-sm text-text-muted">{client.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-text">{client.instance_name}</p>
                        <p className="text-sm text-text-muted font-mono">{client.instance_id}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="success">{tariff.name}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">Active</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-text-muted">{formatDate(client.created_at)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
