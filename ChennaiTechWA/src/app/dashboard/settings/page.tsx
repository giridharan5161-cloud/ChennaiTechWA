'use client'

import * as React from 'react'
import { User, Mail, Lock, Shield, Bell, Palette, Globe, Download, Trash2, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Avatar } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { cn, getInitials } from '@/lib/utils'
import { mockUser } from '@/lib/mock-data'

const languages = [
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt', name: 'Português' },
  { code: 'zh', name: '中文' },
  { code: 'ar', name: 'العربية' },
]

const timezones = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Dubai',
  'Australia/Sydney',
]

export default function SettingsPage() {
  const [user, setUser] = React.useState(mockUser)
  const [activeTab, setActiveTab] = React.useState<'profile' | 'security' | 'notifications' | 'appearance' | 'danger'>('profile')
  const [saving, setSaving] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(user.avatar_url)
  const avatarInputRef = React.useRef<HTMLInputElement>(null)
  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmNewPassword, setConfirmNewPassword] = React.useState('')
  const [passwordSaving, setPasswordSaving] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState('')
  const [passwordSuccess, setPasswordSuccess] = React.useState('')
  const [emailPrefs, setEmailPrefs] = React.useState<Record<string, boolean>>({
    billing: true,
    usage: true,
    security: true,
    marketing: false,
  })
  const [appPrefs, setAppPrefs] = React.useState<Record<string, boolean>>({
    incoming: true,
    delivery: true,
    queue: true,
    webhook: true,
    autoCollapse: true,
    collapsedTooltips: true,
  })

  React.useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab')
    if (tabParam && ['profile', 'security', 'notifications', 'appearance', 'danger'].includes(tabParam)) {
      setActiveTab(tabParam as typeof activeTab)
    }
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user)
          setAvatarPreview(data.user.avatar_url)
        }
      })
      .catch(() => {})
  }, [])

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
    if (theme === 'system') {
      localStorage.removeItem('theme')
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.classList.toggle('dark', prefersDark)
    } else {
      localStorage.setItem('theme', theme)
      document.documentElement.classList.toggle('dark', theme === 'dark')
    }
  }

  const handleSaveProfile = async (data: Partial<typeof user>) => {
    setSaving(true)
    setSaved(false)
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (res.ok) {
        const json = await res.json()
        if (json.user) setUser(json.user)
      } else {
        setUser((prev) => ({ ...prev, ...data }))
      }
      if (data.theme) {
        applyTheme(data.theme)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      alert('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    setPasswordSaving(true)
    try {
      const res = await fetch('/api/user/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPasswordError(data.error || 'Failed to update password')
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setPasswordSuccess('Password updated successfully')
    } catch {
      setPasswordError('Failed to update password')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const result = event.target?.result as string
        setAvatarPreview(result)
        handleSaveProfile({ avatar_url: result })
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-text">Settings</h1>
        <p className="text-text-muted">Manage your account preferences and security.</p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="profile">
            <User className="mr-2 h-4 w-4" aria-hidden="true" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="mr-2 h-4 w-4" aria-hidden="true" />
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="mr-2 h-4 w-4" aria-hidden="true" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette className="mr-2 h-4 w-4" aria-hidden="true" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="danger">
            <AlertCircle className="mr-2 h-4 w-4" aria-hidden="true" />
            Danger Zone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Your public profile details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="relative">
                      <Avatar
                        name={user.name || 'User'}
                        src={avatarPreview || (user.avatar_url ?? undefined)}
                        size="2xl"
                      />
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="sr-only"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="absolute bottom-0 right-0 h-10 w-10 rounded-full"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change avatar"
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </Button>
                </div>
                <div className="flex-1 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="full-name">Full name</Label>
                      <Input
                        id="full-name"
                        value={user.name || ''}
                        onChange={(e) => setUser((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Alex Morgan"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={user.email}
                        readOnly
                        disabled
                      />
                      <p className="text-xs text-text-muted">Email changes require verification</p>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Select value={user.timezone} onValueChange={(v) => handleSaveProfile({ timezone: v })}>
                        <SelectTrigger id="timezone">
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          {timezones.map((tz) => (
                            <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="profile-partner-id">Partner ID</Label>
                      <Input
                        id="profile-partner-id"
                        value={user.partner_id || 'CTWA-PARTNER-001'}
                        readOnly
                        className="font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <CardFooter>
                <Button onClick={() => handleSaveProfile(user)} loading={saving}>
                  {saved ? <CheckCircle className="mr-2 h-4 w-4" /> : null}
                  {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
                </Button>
                {saved && <span className="text-sm text-success ml-4">Changes saved</span>}
              </CardFooter>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Localization</CardTitle>
              <CardDescription>Language and regional preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="language">Language</Label>
                  <Select value={user.language} onValueChange={(v) => handleSaveProfile({ language: v })}>
                    <SelectTrigger id="language">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      {languages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>Change your account password.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4 max-w-md" onSubmit={handleChangePassword}>
                <div className="space-y-1.5">
                  <Label htmlFor="current-password">Current password</Label>
                  <Input
                    id="current-password"
                    type="password"
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                  <p className="text-xs text-text-muted">At least 8 characters</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-new-password">Confirm new password</Label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    placeholder="••••••••"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>
                {passwordError && (
                  <p className="text-sm text-danger" role="alert">{passwordError}</p>
                )}
                {passwordSuccess && (
                  <p className="text-sm text-success" role="status">{passwordSuccess}</p>
                )}
                <Button type="submit" loading={passwordSaving}>Update Password</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>Add an extra layer of security to your account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-text">Authenticator App</p>
                  <p className="text-sm text-text-muted">
                    {user.two_fa_enabled ? 'Enabled — Use your authenticator app to generate codes' : 'Disabled — Recommended for enhanced security'}
                  </p>
                </div>
                <Button variant={user.two_fa_enabled ? 'outline' : 'primary'} onClick={() => alert('2FA setup flow (demo)')}>
                  {user.two_fa_enabled ? 'Manage' : 'Enable 2FA'}
                </Button>
              </div>
              {!user.two_fa_enabled && (
                <div className="p-4 bg-bg border border-border rounded-lg">
                  <p className="text-sm text-text-muted">
                    Scan the QR code with your authenticator app (Google Authenticator, Authy, 1Password, etc.) to enable 2FA.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Sessions</CardTitle>
              <CardDescription>Manage your active login sessions.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Device</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Current</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
                          <svg className="h-5 w-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                        </span>
                        <div>
                          <p className="font-medium">This Device</p>
                          <p className="text-sm text-text-muted">Chrome on Windows</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>New York, US</TableCell>
                    <TableCell>Just now</TableCell>
                    <TableCell><Badge variant="success">Current</Badge></TableCell>
                    <TableCell>—</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="h-8 w-8 rounded-lg bg-border flex items-center justify-center">
                          <svg className="h-5 w-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                        </span>
                        <div>
                          <p className="font-medium">Mobile App</p>
                          <p className="text-sm text-text-muted">iOS App</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>New York, US</TableCell>
                    <TableCell>2 hours ago</TableCell>
                    <TableCell>—</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => alert('Session revoked (demo)')}>
                        <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              <div className="mt-4">
                <Button variant="outline" onClick={() => alert('All other sessions revoked (demo)')}>
                  Revoke All Other Sessions
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Notifications</CardTitle>
              <CardDescription>Choose what emails you'd like to receive.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { id: 'billing', label: 'Billing & Invoices', desc: 'Invoice receipts, payment confirmations, and billing updates' },
                { id: 'usage', label: 'Usage Alerts', desc: 'Warnings when approaching plan limits' },
                { id: 'security', label: 'Security Alerts', desc: 'New login notifications, 2FA changes, password resets' },
                { id: 'marketing', label: 'Product Updates', desc: 'New features, tips, and occasional newsletters' },
              ].map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                  <div>
                    <p className="font-medium text-text">{item.label}</p>
                    <p className="text-sm text-text-muted">{item.desc}</p>
                  </div>
                  <Switch
                    checked={emailPrefs[item.id] ?? false}
                    onCheckedChange={(checked) =>
                      setEmailPrefs((prev) => ({ ...prev, [item.id]: checked }))
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>In-App Notifications</CardTitle>
              <CardDescription>Configure real-time notifications in the dashboard.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { id: 'incoming', label: 'New Messages', desc: 'Notify when new messages arrive' },
                { id: 'delivery', label: 'Delivery Status', desc: 'Notify when messages are delivered/read' },
                { id: 'queue', label: 'Queue Alerts', desc: 'Notify when queue items fail or need attention' },
                { id: 'webhook', label: 'Webhook Failures', desc: 'Notify when webhook delivery fails' },
              ].map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                  <div>
                    <p className="font-medium text-text">{item.label}</p>
                    <p className="text-sm text-text-muted">{item.desc}</p>
                  </div>
                  <Switch
                    checked={appPrefs[item.id] ?? true}
                    onCheckedChange={(checked) =>
                      setAppPrefs((prev) => ({ ...prev, [item.id]: checked }))
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>Choose your preferred color scheme.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                {['light', 'dark', 'system'].map((theme) => (
                  <Button
                    key={theme}
                    variant={user.theme === theme ? 'primary' : 'outline'}
                    className="flex flex-col items-center gap-3 p-6"
                    onClick={() => handleSaveProfile({ theme: theme as 'light' | 'dark' | 'system' })}
                  >
                    <div className={`w-24 h-16 rounded-lg border-2 ${theme === 'dark' ? 'bg-text' : theme === 'light' ? 'bg-surface border-border' : 'bg-gradient-to-r from-surface to-text'}`} aria-hidden="true" />
                    <span className="capitalize font-medium">{theme}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sidebar</CardTitle>
              <CardDescription>Configure sidebar behavior.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-border/50">
                <div>
                  <p className="font-medium text-text">Auto-collapse on mobile</p>
                  <p className="text-sm text-text-muted">Automatically collapse sidebar on screens smaller than 1024px</p>
                </div>
                <Switch
                  checked={appPrefs.autoCollapse}
                  onCheckedChange={(checked) =>
                    setAppPrefs((prev) => ({ ...prev, autoCollapse: checked }))
                  }
                />
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-text">Show tooltips on collapsed</p>
                  <p className="text-sm text-text-muted">Show navigation labels as tooltips when sidebar is collapsed</p>
                </div>
                <Switch
                  checked={appPrefs.collapsedTooltips}
                  onCheckedChange={(checked) =>
                    setAppPrefs((prev) => ({ ...prev, collapsedTooltips: checked }))
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger" className="space-y-6">
          <Card className="border-danger/20">
            <CardHeader>
              <CardTitle className="text-danger flex items-center gap-2">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                Danger Zone
              </CardTitle>
              <CardDescription>Irreversible actions. Please read carefully before proceeding.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 border border-danger/20 rounded-lg bg-danger-light/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-danger">Delete Account</p>
                    <p className="text-sm text-text-muted">
                      Permanently delete your account and all associated data including instances, messages, and billing history. This action cannot be undone.
                    </p>
                  </div>
                  <Button variant="danger" onClick={() => { if (confirm('Are you absolutely sure you want to delete your account? This cannot be undone.')) alert('Account deleted (demo)') }}>
                    <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Delete Account
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="p-4 border border-border rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-text">Export Data</p>
                    <p className="text-sm text-text-muted">Download a copy of all your data in JSON format.</p>
                  </div>
                  <Button variant="outline" onClick={() => alert('Data export started (demo)')}>
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                    Export Data
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}