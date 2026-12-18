'use client'

import * as React from 'react'
import { CheckCircle, Download, Infinity as InfinityIcon, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { SkeletonCard } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import { mockTariffs, mockInvoices, mockSubscriptions, mockUsageMeters, mockInstances } from '@/lib/mock-data'
import { Invoice, Subscription } from '@/types'

export default function BillingPage() {
  const [invoices, setInvoices] = React.useState<Invoice[]>([])
  const [subscriptions, setSubscriptions] = React.useState<Subscription[]>([])
  const [loading, setLoading] = React.useState(true)
  const [activeTab, setActiveTab] = React.useState<'overview' | 'invoices' | 'plans'>('overview')

  const fetchBilling = React.useCallback(async () => {
    try {
      const [invRes, subRes] = await Promise.all([
        fetch('/api/billing/invoices'),
        fetch('/api/billing/current'),
      ])
      const [invData, subData] = await Promise.all([invRes.json(), subRes.json()])
      setInvoices(invData.invoices || [])
      setSubscriptions(subData.subscriptions || [])
    } catch {
      setInvoices(mockInvoices)
      setSubscriptions(mockSubscriptions)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchBilling()
  }, [fetchBilling])

  const unlimitedTariff = mockTariffs[0]

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid gap-6 md:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-text">Plan &amp; Usage</h1>
        <p className="text-text-muted">All workspaces run on the Free Unlimited Plan with full access.</p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'overview' | 'invoices' | 'plans')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="invoices">Activity</TabsTrigger>
          <TabsTrigger value="plans">Unlimited Plan</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Current Plan</CardTitle>
                <Badge variant="success">Active</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-text">{unlimitedTariff?.name || 'Unlimited'}</div>
                <p className="text-text-muted">Free Unlimited Tier — No Limits</p>
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setActiveTab('plans')}>
                  View Features
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Quotas</CardTitle>
                <InfinityIcon className="h-4 w-4 text-accent" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-text">Unlimited</div>
                <p className="text-text-muted">Instances, messages, chats &amp; webhooks</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-muted">Hosting Mode</CardTitle>
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-text">Render Free</div>
                <p className="text-text-muted">No billing or card required</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Usage This Month</CardTitle>
              <CardDescription>All instances have unlimited messaging and chat capacity.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Instance</TableHead>
                    <TableHead>Messages Sent</TableHead>
                    <TableHead>Messages Received</TableHead>
                    <TableHead>Active Chats</TableHead>
                    <TableHead>WhatsApp Checks</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockInstances.map((inst) => {
                    const meter = mockUsageMeters.find((m) => m.instance_id === inst.id)
                    return (
                      <TableRow key={inst.id}>
                        <TableCell className="font-medium">{inst.name}</TableCell>
                        <TableCell>{meter?.messages_sent.toLocaleString() || '0'}</TableCell>
                        <TableCell>{meter?.messages_received.toLocaleString() || '0'}</TableCell>
                        <TableCell>{meter?.chats_active || 0}</TableCell>
                        <TableCell>{meter?.whatsapp_checks || 0}</TableCell>
                        <TableCell>
                          <Badge variant="success">Unlimited</Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Entitlements</CardTitle>
              <CardDescription>Your unlimited plan allocations.</CardDescription>
            </CardHeader>
            <CardContent>
              {subscriptions.length === 0 ? (
                <div className="py-8 text-center text-text-muted">Unlimited plan enabled</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Instance</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Valid Until</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <span className="font-medium">Instance {sub.instance_id.slice(-6)}</span>
                        </TableCell>
                        <TableCell>Unlimited</TableCell>
                        <TableCell>Free Forever</TableCell>
                        <TableCell>
                          <Badge variant="success">{sub.status}</Badge>
                        </TableCell>
                        <TableCell>No Expiry</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Plan Records</CardTitle>
              <CardDescription>Downloadable workspace plan summaries.</CardDescription>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <div className="py-8 text-center text-text-muted">No records yet</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell>{formatDate(invoice.created_at)}</TableCell>
                        <TableCell>{formatDate(invoice.period_start)} – {formatDate(invoice.period_end)}</TableCell>
                        <TableCell className="font-medium">Unlimited (Free)</TableCell>
                        <TableCell>
                          <Badge variant="success">active</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" asChild aria-label={`Download record ${invoice.id}`}>
                            <a href={`/api/billing/invoices/${invoice.id}/download`} download>
                              <Download className="h-4 w-4" aria-hidden="true" />
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans" className="space-y-4">
          <Card className="max-w-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{unlimitedTariff.name} Plan</CardTitle>
                <Badge variant="success">Active &amp; Free</Badge>
              </div>
              <CardDescription>{unlimitedTariff.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-3xl font-bold text-text">
                Free <span className="text-text-muted text-base font-normal">/ unlimited</span>
              </div>
              <ul className="space-y-2 text-sm text-text-muted">
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-success" /> Unlimited instances</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-success" /> Unlimited messages &amp; chats</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-success" /> Unlimited WhatsApp checks &amp; calls</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-success" /> Auto-generated host webhooks included</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-success" /> API management, groups &amp; partner access included</li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button className="w-full" disabled>
                Current Plan (Unlimited)
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
