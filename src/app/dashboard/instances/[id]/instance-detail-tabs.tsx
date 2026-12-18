'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Smartphone, QrCode, MessageSquare, ListChecks, Clock, Users, Settings, Copy, Check, AlertCircle, Loader2, Wifi, WifiOff, Trash2, RotateCcw, LogOut, ExternalLink, Download, Upload, FileText, RefreshCw, MoreVertical, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton, SkeletonText, SkeletonCard, SkeletonTableRow } from '@/components/ui/skeleton'
import { Avatar } from '@/components/ui/avatar'
import { ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription } from '@/components/ui/toast'
import { cn, formatRelativeTime, formatDateTime, truncate, getInitials } from '@/lib/utils'
import { mockInstances, mockTariffs, getInstanceById, getChatsByInstance, getMessagesByChat, getGroupsByInstance, getWebhookQueueByInstance, getOutgoingQueueByInstance, getInvoicesByUser, getSubscriptionByInstance, getUsageByInstance } from '@/lib/mock-data'
import { Instance, InstanceStatus, Tariff, Chat, Message, Group, WebhookQueueItem, OutgoingQueueItem } from '@/types'

const statusConfig: Record<InstanceStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info'; icon: React.ReactNode }> = {
  unauthorized: { label: 'Disconnected', variant: 'default', icon: <WifiOff className="h-4 w-4" /> },
  connecting: { label: 'Connecting', variant: 'warning', icon: <Loader2 className="h-4 w-4 animate-spin" /> },
  authorized: { label: 'Connected', variant: 'success', icon: <Wifi className="h-4 w-4" /> },
  blocked: { label: 'Blocked', variant: 'danger', icon: <AlertCircle className="h-4 w-4" /> },
  suspended: { label: 'Suspended', variant: 'danger', icon: <AlertCircle className="h-4 w-4" /> },
}

const tariffLabels: Record<string, string> = {
  unlimited: 'Unlimited',
}

const messageTypeIcons: Record<string, React.ReactNode> = {
  text: <MessageSquare className="h-4 w-4" />,
  image: <FileText className="h-4 w-4" />,
  video: <FileText className="h-4 w-4" />,
  document: <FileText className="h-4 w-4" />,
  audio: <FileText className="h-4 w-4" />,
  sticker: <FileText className="h-4 w-4" />,
  location: <FileText className="h-4 w-4" />,
  contact: <FileText className="h-4 w-4" />,
  buttons: <FileText className="h-4 w-4" />,
  list: <FileText className="h-4 w-4" />,
  poll: <FileText className="h-4 w-4" />,
  reaction: <FileText className="h-4 w-4" />,
  extended_text: <FileText className="h-4 w-4" />,
  quoted: <FileText className="h-4 w-4" />,
  template: <FileText className="h-4 w-4" />,
  order: <FileText className="h-4 w-4" />,
  product: <FileText className="h-4 w-4" />,
}

function StatusBadge({ instance }: { instance: Instance }) {
  const status = statusConfig[instance.status]
  return (
    <Badge variant={status.variant} className="gap-1.5">
      {status.icon}
      {status.label}
    </Badge>
  )
}

function InstanceHeader({ instance, onReboot, onLogout, onRegenerateToken, onDelete }: {
  instance: Instance
  onReboot: () => void
  onLogout: () => void
  onRegenerateToken: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
      <div className="flex items-start gap-4">
        <Avatar name={instance.wa_name ?? instance.name} src={instance.wa_avatar_url ?? undefined} size="xl" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-text truncate">{instance.name}</h1>
            <StatusBadge instance={instance} />
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-text-muted">
            <span className="font-mono">{instance.id_instance}</span>
            <Badge variant="neutral">{tariffLabels[instance.tariff?.code || ''] || 'Unknown'}</Badge>
            {instance.phone_number && <span className="font-mono">{instance.phone_number}</span>}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/instances/${instance.id}/settings`}>
            <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
            Settings
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <MoreVertical className="mr-2 h-4 w-4" aria-hidden="true" />
              Actions
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onReboot}>
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
              {instance.status === 'authorized' ? 'Reboot' : 'Retry Connection'}
            </DropdownMenuItem>
            {instance.status === 'authorized' && (
              <DropdownMenuItem onClick={onLogout} className="text-warning focus:text-warning">
                <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                Disconnect
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={onRegenerateToken}>
              <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
              Regenerate Token
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-danger focus:text-danger">
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Delete Instance
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

function QRCodeSection({
  instance,
  onLogout,
  onConnected,
}: {
  instance: Instance
  onLogout: () => void
  onConnected: (updated: Instance) => void
}) {
  const [qrCode, setQrCode] = React.useState<string | null>(instance.qr_code || null)
  const [expiresAt, setExpiresAt] = React.useState<string | null>(instance.qr_expires_at || null)
  const [secondsLeft, setSecondsLeft] = React.useState<number | null>(null)
  const [qrLoading, setQrLoading] = React.useState(false)
  const [qrError, setQrError] = React.useState('')

  const fetchQR = React.useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setQrLoading(true)
      setQrError('')
      try {
        const url = forceRefresh
          ? `/api/instances/${instance.id}/qr?refresh=1`
          : `/api/instances/${instance.id}/qr`
        const res = await fetch(url)
        const data = await res.json()
        if (res.ok) {
          if (data.connected && data.instance) {
            onConnected(data.instance)
            return
          }
          if (data.qr_base64) {
            setQrCode(data.qr_base64)
            setExpiresAt(data.expires_at || null)
          }
        } else {
          setQrError(data.error || 'Failed to load QR code')
        }
      } catch {
        setQrError('Failed to load QR code')
      } finally {
        setQrLoading(false)
      }
    },
    [instance.id, onConnected]
  )

  React.useEffect(() => {
    if (instance.status === 'authorized') return
    void fetchQR(false)
    const poll = setInterval(() => {
      void fetchQR(false)
    }, 3500)
    return () => clearInterval(poll)
  }, [instance.status, fetchQR])

  React.useEffect(() => {
    if (!expiresAt) {
      setSecondsLeft(null)
      return
    }
    const updateCountdown = () => {
      const diff = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
      setSecondsLeft(diff)
    }
    updateCountdown()
    const timer = setInterval(updateCountdown, 1000)
    return () => clearInterval(timer)
  }, [expiresAt])

  if (instance.status === 'authorized') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-success" aria-hidden="true" />
            WhatsApp Connected
          </CardTitle>
          <CardDescription>
            This instance is connected to <strong>{instance.wa_name ?? instance.phone_number ?? 'Unknown'}</strong>.
            Messages can be sent and received normally.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 py-4">
          <Avatar name={instance.wa_name ?? 'WA'} src={instance.wa_avatar_url ?? undefined} size="2xl" />
          <div className="text-center">
            <p className="font-medium text-text">{instance.wa_name ?? 'WhatsApp Account'}</p>
            <p className="text-sm text-text-muted font-mono">{instance.phone_number}</p>
          </div>
          <Button variant="outline" onClick={onLogout} className="w-full max-w-xs">
            <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
            Disconnect
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" aria-hidden="true" />
              Scan QR Code
            </CardTitle>
            <CardDescription>
              Open WhatsApp on your phone → Settings → Linked Devices → Link a Device
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => void fetchQR(true)} loading={qrLoading}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            Refresh QR
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {qrError && (
          <div className="mb-4 p-3 rounded-md bg-danger-light text-sm text-danger space-y-2" role="alert">
            <p>{qrError}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void fetchQR(true)} loading={qrLoading}>
              <RefreshCw className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              Try Refresh QR
            </Button>
          </div>
        )}
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-col items-center">
            {qrCode ? (
              <img
                src={qrCode}
                alt="QR code for WhatsApp authentication"
                className="w-64 h-64 rounded-lg border border-border bg-white p-3"
              />
            ) : (
              <div className="w-64 h-64 rounded-lg border border-dashed border-border bg-bg/50 flex flex-col items-center justify-center gap-2 p-4 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-hidden="true" />
                <span className="text-xs text-text-muted">Connecting to WhatsApp…</span>
              </div>
            )}
            <div className="mt-2 flex items-center gap-2 text-xs text-text-muted">
              <span>
                {secondsLeft === null
                  ? 'Waiting for QR…'
                  : secondsLeft > 0
                    ? `QR refreshes in ${secondsLeft}s`
                    : 'QR expired — click Refresh QR'}
              </span>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void fetchQR(true)}
            loading={qrLoading}
            className="w-full max-w-xs"
          >
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            Refresh QR Code
          </Button>
          <div className="w-full max-w-xs text-center">
            <Separator className="my-2" />
            <p className="text-sm text-text-muted mb-2">Or link with phone number</p>
            <PhoneAuthForm instanceId={instance.id} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function PhoneAuthForm({ instanceId }: { instanceId: string }) {
  const [phone, setPhone] = React.useState('')
  const [pairingCode, setPairingCode] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`/api/instances/${instanceId}/auth/phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to generate pairing code')
        return
      }
      setPairingCode(data.pairing_code || '')
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (pairingCode) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-bg p-3 text-center">
        <p className="text-xs text-text-muted">
          Enter this pairing code in WhatsApp → Linked Devices → Link with phone number:
        </p>
        <p className="font-mono text-xl font-bold tracking-widest text-accent">
          {pairingCode}
        </p>
        <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => setPairingCode('')}>
          Try another number
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSendCode} className="space-y-3">
      <div className="space-y-1.5 text-left">
        <Label htmlFor="phone-number">Phone number (with country code)</Label>
        <Input
          id="phone-number"
          type="tel"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={error}
          required
        />
      </div>
      <Button type="submit" className="w-full" loading={loading}>
        Get WhatsApp Pairing Code
      </Button>
    </form>
  )
}

function TokenDisplay({ instance }: { instance: Instance }) {
  const [copied, setCopied] = React.useState<'token' | 'id' | 'url' | null>(null)
  const [origin, setOrigin] = React.useState('')

  React.useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const apiEndpoint = `${origin || 'https://your-host.example'}/api/v1/${instance.id_instance}/sendMessage/${instance.token}`

  const copyToClipboard = (text: string, type: 'token' | 'id' | 'url') => {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Copy className="h-5 w-5" aria-hidden="true" />
          API Credentials
        </CardTitle>
        <CardDescription>
          API URL receives your outbound commands (to send messages). Webhook URL sends inbound WhatsApp events back to your server.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="instance-id">Instance ID</Label>
          <div className="flex items-center gap-2">
            <Input
              id="instance-id"
              value={instance.id_instance}
              readOnly
              className="flex-1 bg-bg font-mono"
            />
            <Button variant="ghost" size="icon" onClick={() => copyToClipboard(instance.id_instance, 'id')}>
              {copied === 'id' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="api-token">API Token</Label>
          <div className="flex items-center gap-2">
            <Input
              id="api-token"
              type="password"
              value={instance.token}
              readOnly
              className="flex-1 bg-bg font-mono letter-spacing-wider"
            />
            <Button variant="ghost" size="icon" onClick={() => copyToClipboard(instance.token, 'token')}>
              {copied === 'token' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="api-url">API Endpoint URL (Send Message)</Label>
          <div className="flex items-center gap-2">
            <Input
              id="api-url"
              value={apiEndpoint}
              readOnly
              className="flex-1 bg-bg font-mono text-xs"
            />
            <Button variant="ghost" size="icon" onClick={() => copyToClipboard(apiEndpoint, 'url')}>
              {copied === 'url' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-bg p-4 text-sm text-text-muted">
          <p className="font-medium mb-2">Example API call:</p>
          <pre className="font-mono text-xs overflow-x-auto p-2 bg-surface rounded">
{`curl -X POST "${apiEndpoint}" \
  -H "Content-Type: application/json" \
  -d '{"chatId": "919876543210@s.whatsapp.net", "message": "Hello from API!"}'`}
          </pre>
        </div>
      </CardContent>
    </Card>
  )
}

function WebhookSettings({ instance }: { instance: Instance }) {
  const [webhookUrl, setWebhookUrl] = React.useState(instance.webhook_url || '')
  const [webhookType, setWebhookType] = React.useState<Instance['webhook_type']>(instance.webhook_type)
  const [marking, setMarking] = React.useState<Instance['marking']>(instance.marking)
  const [proxy, setProxy] = React.useState(instance.proxy || '')
  const [saving, setSaving] = React.useState(false)
  const [testing, setTesting] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const [testResult, setTestResult] = React.useState('')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    const defaultUrl = `${window.location.origin}/api/webhooks/waapi/${instance.id}`
    if (!instance.webhook_url || instance.webhook_url.startsWith('/')) {
      setWebhookUrl(defaultUrl)
      if (instance.webhook_type === 'none') {
        setWebhookType('http')
      }
    }
  }, [instance.id, instance.webhook_url, instance.webhook_type])

  const handleAutoGenerate = () => {
    setError('')
    setTestResult('')
    setWebhookUrl(`${window.location.origin}/api/webhooks/waapi/${instance.id}`)
    setWebhookType('http')
  }

  const validateUrl = (value: string): boolean => {
    if (!value.trim()) return true
    try {
      const parsed = new URL(value.trim())
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      return false
    }
  }

  const handleSave = async () => {
    setError('')
    setSaved(false)
    setTestResult('')

    if (!validateUrl(webhookUrl)) {
      setError('Invalid URL format')
      return
    }
    if (proxy.trim() && !validateUrl(proxy)) {
      setError('Invalid proxy URL format')
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/instances/${instance.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhook_url: webhookUrl.trim() || null,
          webhook_type: webhookType,
          marking,
          proxy: proxy.trim() || null,
        }),
      })
      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Failed to save settings')
      }
    } catch {
      setError('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const handleTestWebhook = async () => {
    setError('')
    setTestResult('')
    if (!webhookUrl.trim() || !validateUrl(webhookUrl)) {
      setError('Invalid URL format')
      return
    }
    setTesting(true)
    try {
      const res = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          typeWebhook: 'testPing',
          instanceId: instance.id,
          timestamp: new Date().toISOString(),
        }),
      })
      if (res.ok) {
        setTestResult('Test webhook delivered (200 OK)')
      } else {
        setError(`Webhook returned ${res.status}`)
      }
    } catch {
      setError('Could not reach webhook URL')
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ExternalLink className="h-5 w-5" aria-hidden="true" />
          Webhook Configuration
        </CardTitle>
        <CardDescription>
          Auto-generated from your current host site or set a custom HTTPS endpoint.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="webhook-url">Webhook URL</Label>
            <Button type="button" variant="ghost" size="sm" onClick={handleAutoGenerate} className="h-7 px-2 text-xs">
              Auto-generate from host
            </Button>
          </div>
          <Input
            id="webhook-url"
            type="url"
            placeholder="https://your-host.onrender.com/api/webhooks/waapi/..."
            value={webhookUrl}
            onChange={(e) => {
              setWebhookUrl(e.target.value)
              if (error) setError('')
            }}
            error={error}
          />
          <p className="text-sm text-text-muted">
            Automatically bound to your active host domain. Use HTTPS in production.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="webhook-type">Webhook Type</Label>
          <Select value={webhookType} onValueChange={(v) => setWebhookType(v as Instance['webhook_type'])} >
            <SelectTrigger id="webhook-type">
              <SelectValue placeholder="Select webhook type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="http">HTTP POST (recommended)</SelectItem>
              <SelectItem value="websocket">WebSocket</SelectItem>
              <SelectItem value="none">None (poll manually)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="marking">Message Marking</Label>
          <Select value={marking} onValueChange={(v) => setMarking(v as Instance['marking'])} >
            <SelectTrigger id="marking">
              <SelectValue placeholder="Select marking behavior" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (default)</SelectItem>
              <SelectItem value="read">Mark as read automatically</SelectItem>
              <SelectItem value="unread">Keep as unread</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="proxy">Proxy (optional)</Label>
          <Input
            id="proxy"
            type="url"
            placeholder="http://proxy.example.com:8080"
            value={proxy}
            onChange={(e) => setProxy(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border">
          <Button onClick={handleSave} loading={saving}>
            {saved ? <Check className="mr-2 h-4 w-4" /> : null}
            {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
          </Button>
          <Button type="button" variant="outline" onClick={handleTestWebhook} loading={testing}>
            Test Webhook
          </Button>
          {saved && <span className="text-sm text-success">Changes saved successfully</span>}
          {testResult && <span className="text-sm text-success">{testResult}</span>}
        </div>
      </CardContent>
    </Card>
  )
}

export function InstanceDetailTabs({ instanceId }: { instanceId: string }) {
  const router = useRouter()
  const [instance, setInstance] = React.useState<Instance | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [activeTab, setActiveTab] = React.useState<'overview' | 'chats' | 'journals' | 'queue' | 'groups' | 'settings'>('overview')

  React.useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab')
    if (tabParam && ['overview', 'chats', 'journals', 'queue', 'groups', 'settings'].includes(tabParam)) {
      setActiveTab(tabParam as typeof activeTab)
    }
  }, [])

  React.useEffect(() => {
    const fetchInstance = async () => {
      try {
        const res = await fetch(`/api/instances/${instanceId}`)
        const data = await res.json()
        if (res.ok) {
          setInstance(data.instance)
        }
      } catch {
        setInstance(getInstanceById(instanceId) || null)
      } finally {
        setLoading(false)
      }
    }
    fetchInstance()
  }, [instanceId])

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (!instance) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <AlertCircle className="h-12 w-12 text-border mb-4" aria-hidden="true" />
        <h2 className="text-xl font-medium text-text mb-2">Instance not found</h2>
        <p className="text-text-muted">This instance may have been deleted.</p>
      </div>
    )
  }

  const handleReboot = async () => {
    try {
      await fetch(`/api/instances/${instance.id}/reboot`, { method: 'POST' })
      const res = await fetch(`/api/instances/${instance.id}`)
      const data = await res.json()
      if (res.ok) setInstance(data.instance)
    } catch {
      alert('Failed to reboot instance')
    }
  }

  const handleLogout = async () => {
    if (!confirm('Disconnect WhatsApp from this instance?')) return
    try {
      await fetch(`/api/instances/${instance.id}/logout`, { method: 'POST' })
      const res = await fetch(`/api/instances/${instance.id}`)
      const data = await res.json()
      if (res.ok) setInstance(data.instance)
    } catch {
      alert('Failed to disconnect')
    }
  }

  const handleRegenerateToken = async () => {
    if (!confirm('Regenerate API token? The old token will be invalidated.')) return
    try {
      const res = await fetch(`/api/instances/${instance.id}/token/regenerate`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        navigator.clipboard.writeText(data.token)
        alert('New token generated and copied to clipboard')
        const instanceRes = await fetch(`/api/instances/${instance.id}`)
        const instanceData = await instanceRes.json()
        if (instanceRes.ok) setInstance(instanceData.instance)
      }
    } catch {
      alert('Failed to regenerate token')
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this instance permanently? This cannot be undone.')) return
    try {
      await fetch(`/api/instances/${instance.id}`, { method: 'DELETE' })
      router.push('/dashboard/instances')
    } catch {
      alert('Failed to delete instance')
    }
  }

  return (
    <div className="space-y-6">
      <InstanceHeader
        instance={instance}
        onReboot={handleReboot}
        onLogout={handleLogout}
        onRegenerateToken={handleRegenerateToken}
        onDelete={handleDelete}
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="chats">Chats</TabsTrigger>
          <TabsTrigger value="journals">Journals</TabsTrigger>
          <TabsTrigger value="queue">Queues</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <QRCodeSection
              instance={instance}
              onLogout={handleLogout}
              onConnected={(updated) => setInstance(updated)}
            />
            <TokenDisplay instance={instance} />
            <WebhookSettings instance={instance} />
          </div>
        </TabsContent>

        <TabsContent value="chats">
          <ChatsTab instanceId={instance.id} />
        </TabsContent>

        <TabsContent value="journals">
          <JournalsTab instanceId={instance.id} />
        </TabsContent>

        <TabsContent value="queue">
          <QueueTab instanceId={instance.id} />
        </TabsContent>

        <TabsContent value="groups">
          <GroupsTab instanceId={instance.id} />
        </TabsContent>

        <TabsContent value="settings">
          <SettingsTab instance={instance} onDelete={handleDelete} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function ChatsTab({ instanceId }: { instanceId: string }) {
  const router = useRouter()
  const [chats, setChats] = React.useState<Chat[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [newChatPhone, setNewChatPhone] = React.useState('')
  const [startingChat, setStartingChat] = React.useState(false)

  const fetchChats = React.useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      try {
        const res = await fetch(`/api/instances/${instanceId}/chats?q=${encodeURIComponent(searchQuery)}`)
        const data = await res.json()
        setChats(data.chats || [])
      } catch {
        setChats(getChatsByInstance(instanceId))
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [instanceId, searchQuery]
  )

  React.useEffect(() => {
    void fetchChats(true)
    const interval = setInterval(() => {
      void fetchChats(true)
    }, 5000)
    return () => clearInterval(interval)
  }, [fetchChats])

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newChatPhone.trim()) return
    setStartingChat(true)
    try {
      const res = await fetch(`/api/instances/${instanceId}/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: newChatPhone.trim() }),
      })
      const data = await res.json()
      if (res.ok && data.chat?.id) {
        setNewChatPhone('')
        router.push(`/dashboard/instances/${instanceId}/chats/${encodeURIComponent(data.chat.id)}`)
      }
    } finally {
      setStartingChat(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
            <Input
              placeholder="Search chats…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => void fetchChats()} disabled={refreshing} aria-label="Refresh chats">
            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
          </Button>
        </div>
        <form onSubmit={handleStartChat} className="flex gap-2">
          <Input
            placeholder="Start chat (+919876543210)"
            value={newChatPhone}
            onChange={(e) => setNewChatPhone(e.target.value)}
            className="w-56"
          />
          <Button type="submit" loading={startingChat} disabled={!newChatPhone.trim()}>
            Open Chat
          </Button>
        </form>
      </div>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))
      ) : chats.length === 0 ? (
        <Card className="py-12 text-center">
          <MessageSquare className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-text mb-1">No chats yet</h3>
          <p className="text-text-muted">Start a conversation to see it here.</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chat</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Last Message</TableHead>
                <TableHead>Unread</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {chats.map((chat) => {
                const lastMsg = chat.last_message
                return (
                  <TableRow key={chat.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar name={chat.name || 'Unknown'} size="md" />
                        <div>
                          <p className="font-medium text-text truncate max-w-xs">{chat.name || chat.jid}</p>
                          <p className="text-xs text-text-muted font-mono">{chat.jid}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={chat.is_group ? 'info' : 'neutral'} size="sm">
                        {chat.is_group ? 'Group' : 'Private'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {lastMsg ? (
                        <div className="flex items-center gap-2">
                          {messageTypeIcons[lastMsg.type] || messageTypeIcons.text}
                          <span className="truncate max-w-xs">
                            {lastMsg.type === 'text' ? lastMsg.content.body as string : `${lastMsg.type} message`}
                          </span>
                        </div>
                      ) : (
                        <span className="text-text-muted">No messages</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {chat.unread_count > 0 ? (
                        <Badge variant="success" size="sm">{chat.unread_count}</Badge>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" asChild aria-label={`Open chat with ${chat.name || chat.jid}`}>
                        <Link href={`/dashboard/instances/${instanceId}/chats/${encodeURIComponent(chat.id)}`}>
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}

function JournalsTab({ instanceId }: { instanceId: string }) {
  const [incoming, setIncoming] = React.useState<Message[]>([])
  const [outgoing, setOutgoing] = React.useState<Message[]>([])
  const [incomingTotal, setIncomingTotal] = React.useState(0)
  const [outgoingTotal, setOutgoingTotal] = React.useState(0)
  const [page, setPage] = React.useState(1)
  const [loading, setLoading] = React.useState(true)
  const [activeLog, setActiveLog] = React.useState<'incoming' | 'outgoing'>('incoming')
  const limit = 50

  React.useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true)
      try {
        const [incRes, outRes] = await Promise.all([
          fetch(`/api/instances/${instanceId}/journals/incoming?page=${page}`),
          fetch(`/api/instances/${instanceId}/journals/outgoing?page=${page}`),
        ])
        const [incData, outData] = await Promise.all([incRes.json(), outRes.json()])
        setIncoming(incData.messages || [])
        setOutgoing(outData.messages || [])
        setIncomingTotal(incData.total ?? (incData.messages?.length || 0))
        setOutgoingTotal(outData.total ?? (outData.messages?.length || 0))
      } catch {
        const fallbackInc = getMessagesByChat('chat-1').filter((m) => m.direction === 'incoming')
        const fallbackOut = getMessagesByChat('chat-1').filter((m) => m.direction === 'outgoing')
        setIncoming(fallbackInc)
        setOutgoing(fallbackOut)
        setIncomingTotal(fallbackInc.length)
        setOutgoingTotal(fallbackOut.length)
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [instanceId, page])

  const messages = activeLog === 'incoming' ? incoming : outgoing
  const total = activeLog === 'incoming' ? incomingTotal : outgoingTotal
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeLog}
          onValueChange={(v) => {
            setActiveLog(v as 'incoming' | 'outgoing')
            setPage(1)
          }}
        >
          <TabsList>
            <TabsTrigger value="incoming">Incoming ({incomingTotal})</TabsTrigger>
            <TabsTrigger value="outgoing">Outgoing ({outgoingTotal})</TabsTrigger>
          </TabsList>
        </Tabs>
        {total > limit && (
          <div className="flex items-center gap-2 text-sm text-text-muted">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span>
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <SkeletonTableRow key={i} columns={6} />
        ))
      ) : messages.length === 0 ? (
        <Card className="py-12 text-center">
          <ListChecks className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-text mb-1">No messages</h3>
          <p className="text-text-muted">Messages will appear here as they are sent and received.</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Chat</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Content</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>WhatsApp ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.map((msg) => {
                const chat = getChatsByInstance(instanceId).find(c => c.id === msg.chat_id)
                return (
                  <TableRow key={msg.id}>
                    <TableCell className="font-mono text-sm">{formatDateTime(msg.timestamp)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar name={chat?.name || 'Unknown'} size="xs" />
                        <span className="truncate max-w-xs">{chat?.name || msg.chat_id}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral" size="sm">{msg.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="truncate max-w-md">
                        {msg.type === 'text' ? msg.content.body as string : `[${msg.type}]`}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          msg.status === 'read' || msg.status === 'delivered' ? 'success' :
                          msg.status === 'sent' ? 'info' :
                          msg.status === 'failed' ? 'danger' :
                          'warning'
                        }
                        size="sm"
                      >
                        {msg.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-text-muted">
                      {msg.message_id_wa || '—'}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}

function QueueTab({ instanceId }: { instanceId: string }) {
  const [outgoingQueue, setOutgoingQueue] = React.useState<OutgoingQueueItem[]>([])
  const [webhookQueue, setWebhookQueue] = React.useState<WebhookQueueItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [activeQueue, setActiveQueue] = React.useState<'outgoing' | 'webhooks'>('outgoing')
  const [acting, setActing] = React.useState(false)

  const fetchQueues = React.useCallback(async () => {
    try {
      const [outRes, whRes] = await Promise.all([
        fetch(`/api/instances/${instanceId}/queue/outgoing`),
        fetch(`/api/instances/${instanceId}/queue/webhooks`),
      ])
      const [outData, whData] = await Promise.all([outRes.json(), whRes.json()])
      setOutgoingQueue(outData.queue || [])
      setWebhookQueue(whData.queue || [])
    } catch {
      setOutgoingQueue(getOutgoingQueueByInstance(instanceId))
      setWebhookQueue(getWebhookQueueByInstance(instanceId))
    } finally {
      setLoading(false)
    }
  }, [instanceId])

  React.useEffect(() => {
    fetchQueues()
  }, [fetchQueues])

  const handleQueueAction = async (action: 'retry' | 'clear') => {
    setActing(true)
    try {
      await fetch(`/api/instances/${instanceId}/queue/${activeQueue}?action=${action}`, {
        method: 'POST',
      })
      await fetchQueues()
    } finally {
      setActing(false)
    }
  }

  const queue = activeQueue === 'outgoing' ? outgoingQueue : webhookQueue
  const outgoingCount = outgoingQueue.filter((q) => q.status === 'pending' || q.status === 'processing' || q.status === 'failed').length
  const webhookCount = webhookQueue.filter((q) => q.status === 'pending' || q.status === 'processing' || q.status === 'failed').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={activeQueue} onValueChange={(v) => setActiveQueue(v as 'outgoing' | 'webhooks')}>
          <TabsList>
            <TabsTrigger value="outgoing">Outgoing Queue ({outgoingCount})</TabsTrigger>
            <TabsTrigger value="webhooks">Webhook Queue ({webhookCount})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={acting} onClick={() => handleQueueAction('retry')}>
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            Retry Failed
          </Button>
          <Button variant="outline" size="sm" disabled={acting} onClick={() => handleQueueAction('clear')}>
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Clear
          </Button>
        </div>
      </div>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <SkeletonTableRow key={i} columns={6} />
        ))
      ) : queue.length === 0 ? (
        <Card className="py-12 text-center">
          <Clock className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-text mb-1">Queue is empty</h3>
          <p className="text-text-muted">No pending items in the {activeQueue} queue.</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                {activeQueue === 'outgoing' ? (
                  <>
                    <TableHead>Queued</TableHead>
                    <TableHead>Chat</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Error</TableHead>
                  </>
                ) : (
                  <>
                    <TableHead>Received</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Retries</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Error</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.slice(0, 50).map((item) => {
                if (activeQueue === 'outgoing') {
                  const outItem = item as OutgoingQueueItem
                  const chat = getChatsByInstance(instanceId).find((c) => c.id === outItem.chat_id)
                  return (
                    <TableRow key={outItem.id}>
                      <TableCell className="font-mono text-sm">{formatDateTime(outItem.queued_at)}</TableCell>
                      <TableCell>
                        {chat ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={chat.name || 'Unknown'} size="xs" />
                            <span className="truncate max-w-xs">{chat.name || chat.jid}</span>
                          </div>
                        ) : (
                          <span className="text-text-muted">Unknown chat</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral" size="sm">{outItem.message_type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={outItem.attempts === 0 ? 'neutral' : 'warning'} size="sm">
                          {outItem.attempts}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            outItem.status === 'done' ? 'success' :
                            outItem.status === 'failed' ? 'danger' :
                            outItem.status === 'processing' ? 'info' :
                            'warning'
                          }
                          size="sm"
                        >
                          {outItem.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-text-muted text-sm max-w-xs truncate">
                        {outItem.error_message || '—'}
                      </TableCell>
                    </TableRow>
                  )
                }

                const whItem = item as WebhookQueueItem
                return (
                  <TableRow key={whItem.id}>
                    <TableCell className="font-mono text-sm">{formatDateTime(whItem.received_at)}</TableCell>
                    <TableCell>
                      <Badge variant="neutral" size="sm">{whItem.notification_type}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          whItem.retry_count === 0 ? 'neutral' :
                          whItem.retry_count < 3 ? 'warning' :
                          'danger'
                        }
                        size="sm"
                      >
                        {whItem.retry_count}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          whItem.status === 'done' ? 'success' :
                          whItem.status === 'failed' ? 'danger' :
                          whItem.status === 'processing' ? 'info' :
                          'warning'
                        }
                        size="sm"
                      >
                        {whItem.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-text-muted text-sm max-w-xs truncate">
                      {whItem.error_message || '—'}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}

function GroupsTab({ instanceId }: { instanceId: string }) {
  const [groups, setGroups] = React.useState<Group[]>([])
  const [loading, setLoading] = React.useState(true)
  const [syncing, setSyncing] = React.useState(false)
  const [showCreateModal, setShowCreateModal] = React.useState(false)
  const [newGroupName, setNewGroupName] = React.useState('')
  const [selectedParticipants, setSelectedParticipants] = React.useState<string[]>([])
  const [creating, setCreating] = React.useState(false)
  const [availableContacts, setAvailableContacts] = React.useState<Chat[]>([])

  const fetchGroups = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true)
    try {
      const [grpRes, chatRes] = await Promise.all([
        fetch(`/api/instances/${instanceId}/groups`),
        fetch(`/api/instances/${instanceId}/chats`),
      ])
      const grpData = await grpRes.json()
      const chatData = await chatRes.json()
      setGroups(grpData.groups || [])
      setAvailableContacts((chatData.chats || getChatsByInstance(instanceId)).filter((c: Chat) => !c.is_group))
    } catch {
      setGroups(getGroupsByInstance(instanceId))
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [instanceId])

  React.useEffect(() => {
    void fetchGroups()
  }, [fetchGroups])

  const toggleParticipant = (jid: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(jid) ? prev.filter((item) => item !== jid) : [...prev, jid]
    )
  }

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newGroupName.trim()) return
    setCreating(true)
    try {
      const res = await fetch(`/api/instances/${instanceId}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newGroupName.trim(),
          participants: selectedParticipants,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setGroups([data.group, ...groups])
        setShowCreateModal(false)
        setNewGroupName('')
        setSelectedParticipants([])
      }
    } catch {
      alert('Failed to create group')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-medium text-text">WhatsApp Groups</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void fetchGroups(true)} disabled={syncing}>
            <RefreshCw className={cn('mr-2 h-4 w-4', syncing && 'animate-spin')} aria-hidden="true" />
            Sync Groups
          </Button>
          <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button>
              <Users className="mr-2 h-4 w-4" aria-hidden="true" />
              Create Group
            </Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Create new group</DialogTitle>
              <DialogDescription>Enter a name and choose initial participants for the WhatsApp group.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="group-name">Group name</Label>
                <Input
                  id="group-name"
                  placeholder="My Group"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              {availableContacts.length > 0 && (
                <div className="space-y-2">
                  <Label>Participants</Label>
                  <div className="max-h-40 overflow-y-auto space-y-2 rounded-md border border-border p-2">
                    {availableContacts.map((contact) => (
                      <label key={contact.id} className="flex items-center gap-2 text-sm text-text cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedParticipants.includes(contact.jid)}
                          onChange={() => toggleParticipant(contact.jid)}
                          className="h-4 w-4 rounded border-border-input text-accent"
                        />
                        <span>{contact.name || contact.jid}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Group
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      {loading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))
      ) : groups.length === 0 ? (
        <Card className="py-12 text-center">
          <Users className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-text mb-1">No groups yet</h3>
          <p className="text-text-muted">Create a group to start managing participants.</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead>Participants</TableHead>
                <TableHead>Admins</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((group) => (
                <TableRow key={group.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={group.name} src={group.avatar_url ?? undefined} size="md" />
                      <div>
                        <p className="font-medium text-text">{group.name}</p>
                        <p className="text-xs text-text-muted font-mono">{group.jid}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{group.participants.length}</TableCell>
                  <TableCell>{group.admins.length}</TableCell>
                  <TableCell className="text-sm text-text-muted">{formatRelativeTime(group.created_at)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" asChild aria-label={`Manage ${group.name}`}>
                      <Link href={`/dashboard/instances/${instanceId}/groups/${encodeURIComponent(group.id)}`}>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}

function SettingsTab({ instance, onDelete }: { instance: Instance; onDelete: () => void }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Instance Information</CardTitle>
          <CardDescription>Basic details about this WhatsApp instance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-text-muted">Instance ID</dt>
              <dd className="font-mono text-sm text-text mt-1">{instance.id_instance}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Internal ID</dt>
              <dd className="font-mono text-sm text-text mt-1">{instance.id}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Tariff</dt>
              <dd className="mt-1">
                <Badge variant="neutral">{tariffLabels[instance.tariff?.code || ''] || 'Unknown'}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Status</dt>
              <dd className="mt-1"><StatusBadge instance={instance} /></dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Phone Number</dt>
              <dd className="font-mono text-sm text-text mt-1">{instance.phone_number || 'Not connected'}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">WhatsApp Name</dt>
              <dd className="text-sm text-text mt-1">{instance.wa_name ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Created</dt>
              <dd className="text-sm text-text mt-1">{formatDateTime(instance.waapi_created_at || instance.created_at)}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Last Status Check</dt>
              <dd className="text-sm text-text mt-1">{instance.last_status_check ? formatRelativeTime(instance.last_status_check) : 'Never'}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danger Zone</CardTitle>
          <CardDescription>Irreversible actions. Use with caution.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-danger/20 rounded-lg bg-danger-light/50">
            <div>
              <p className="font-medium text-danger">Delete Instance</p>
              <p className="text-sm text-text-muted">Permanently delete this instance and all its data. This cannot be undone.</p>
            </div>
            <Button variant="danger" onClick={onDelete}>
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Delete Instance
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}