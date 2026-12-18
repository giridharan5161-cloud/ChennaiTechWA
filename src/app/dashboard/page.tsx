'use client'

import * as React from 'react'
import Link from 'next/link'
import { Smartphone, Wifi, MessageSquare, CreditCard, ArrowRight, Plus } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SkeletonCard } from '@/components/ui/skeleton'
import { Instance, InstanceStatus } from '@/types'
import { formatRelativeTime } from '@/lib/utils'

const statusBadgeVariant: Record<InstanceStatus, 'default' | 'success' | 'warning' | 'danger'> = {
  unauthorized: 'default',
  connecting: 'warning',
  authorized: 'success',
  blocked: 'danger',
  suspended: 'danger',
}

export default function DashboardOverviewPage() {
  const [instances, setInstances] = React.useState<Instance[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/instances')
        if (res.ok) {
          const data = await res.json()
          setInstances(data.instances || [])
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const connectedCount = instances.filter((i) => i.status === 'authorized').length
  const connectingCount = instances.filter((i) => i.status === 'connecting').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text">Dashboard</h1>
          <p className="text-text-muted">Overview of your WhatsApp Gateway workspace.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/instances">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Manage Instances
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-text-muted">Total Instances</CardTitle>
              <Smartphone className="h-4 w-4 text-text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-text">{instances.length}</div>
              <p className="text-xs text-text-muted">Provisioned in workspace</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-text-muted">Connected</CardTitle>
              <Wifi className="h-4 w-4 text-success" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{connectedCount}</div>
              <p className="text-xs text-text-muted">{connectingCount} connecting</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-text-muted">Active Channels</CardTitle>
              <MessageSquare className="h-4 w-4 text-text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-text">{instances.filter((i) => i.webhook_type !== 'none').length}</div>
              <p className="text-xs text-text-muted">With webhooks enabled</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-text-muted">Billing</CardTitle>
              <CreditCard className="h-4 w-4 text-text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-text">Active</div>
              <Link href="/dashboard/billing" className="text-xs text-accent hover:underline">
                View plans &amp; invoices
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Instances</CardTitle>
            <CardDescription>Quick access to your WhatsApp API instances.</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/instances">
              View all
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {instances.length === 0 ? (
            <p className="text-sm text-text-muted py-6 text-center">No instances provisioned yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {instances.slice(0, 5).map((instance) => (
                <div key={instance.id} className="flex items-center justify-between py-3 gap-4">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/instances/${instance.id}`}
                      className="font-medium text-text hover:text-accent transition-colors truncate block"
                    >
                      {instance.name}
                    </Link>
                    <p className="text-xs text-text-muted font-mono">
                      {instance.id_instance} • {instance.last_message_at ? `Last activity ${formatRelativeTime(instance.last_message_at)}` : 'No messages yet'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant={statusBadgeVariant[instance.status]}>{instance.status}</Badge>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/dashboard/instances/${instance.id}`}>Open</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
