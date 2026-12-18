'use client'

import * as React from 'react'
import {
  ShieldCheck,
  UserPlus,
  KeyRound,
  Trash2,
  Pencil,
  Copy,
  Check,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Avatar } from '@/components/ui/avatar'
import { SkeletonTableRow } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import { User } from '@/types'

export default function AdminsPage() {
  const [admins, setAdmins] = React.useState<User[]>([])
  const [currentUser, setCurrentUser] = React.useState<User | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [statusMessage, setStatusMessage] = React.useState('')
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  // Create admin modal state
  const [showCreateModal, setShowCreateModal] = React.useState(false)
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [partnerId, setPartnerId] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [showCreatePass, setShowCreatePass] = React.useState(false)
  const [creating, setCreating] = React.useState(false)
  const [createError, setCreateError] = React.useState('')

  // Edit admin modal state
  const [editingAdmin, setEditingAdmin] = React.useState<User | null>(null)
  const [editName, setEditName] = React.useState('')
  const [editPartnerId, setEditPartnerId] = React.useState('')
  const [editError, setEditError] = React.useState('')
  const [savingEdit, setSavingEdit] = React.useState(false)

  // Change / set password modal state
  const [passwordTarget, setPasswordTarget] = React.useState<User | null>(null)
  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmNewPassword, setConfirmNewPassword] = React.useState('')
  const [showModalPass, setShowModalPass] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState('')
  const [savingPassword, setSavingPassword] = React.useState(false)

  const loadData = React.useCallback(async () => {
    try {
      const [adminsRes, meRes] = await Promise.all([
        fetch('/api/admins'),
        fetch('/api/auth/me'),
      ])
      if (adminsRes.ok) {
        const data = await adminsRes.json()
        setAdmins(data.admins || [])
      }
      if (meRes.ok) {
        const meData = await meRes.json()
        setCurrentUser(meData.user || null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const showToast = (msg: string) => {
    setStatusMessage(msg)
    setTimeout(() => setStatusMessage(''), 4000)
  }

  const copyPartnerId = (value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedId(value)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$'
    let pwd = ''
    for (let i = 0; i < 12; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setPassword(pwd)
    setConfirmPassword(pwd)
    setShowCreatePass(true)
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')

    if (password.length < 8) {
      setCreateError('Password must be at least 8 characters')
      return
    }
    if (password !== confirmPassword) {
      setCreateError('Passwords do not match')
      return
    }

    setCreating(true)
    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          partner_id: partnerId.trim(),
          password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create admin')
        return
      }
      setShowCreateModal(false)
      setName('')
      setEmail('')
      setPartnerId('')
      setPassword('')
      setConfirmPassword('')
      setShowCreatePass(false)
      showToast(`Admin ${data.admin.email} created`)
      await loadData()
    } catch {
      setCreateError('Failed to create admin')
    } finally {
      setCreating(false)
    }
  }

  const openEditModal = (admin: User) => {
    setEditingAdmin(admin)
    setEditName(admin.name || '')
    setEditPartnerId(admin.partner_id || '')
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAdmin) return
    setEditError('')
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/admins/${editingAdmin.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          partner_id: editPartnerId.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setEditError(data.error || 'Failed to update admin')
        return
      }
      setEditingAdmin(null)
      showToast('Admin updated successfully')
      await loadData()
    } catch {
      setEditError('Failed to update admin')
    } finally {
      setSavingEdit(false)
    }
  }

  const openPasswordModal = (admin: User) => {
    setPasswordTarget(admin)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmNewPassword('')
    setPasswordError('')
    setShowModalPass(false)
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordTarget) return
    setPasswordError('')

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    setSavingPassword(true)
    try {
      const res = await fetch(`/api/admins/${passwordTarget.id}/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(passwordTarget.is_primary_admin && { currentPassword }),
          newPassword,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPasswordError(data.error || 'Failed to update password')
        return
      }
      setPasswordTarget(null)
      showToast(`Password updated for ${passwordTarget.email}`)
    } catch {
      setPasswordError('Failed to update password')
    } finally {
      setSavingPassword(false)
    }
  }

  const handleDeleteAdmin = async (admin: User) => {
    if (admin.is_primary_admin || admin.id === 'user-1') return
    if (!confirm(`Delete admin ${admin.email}? This action cannot be undone.`)) return

    const res = await fetch(`/api/admins/${admin.id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      alert(data.error || 'Failed to delete admin')
      return
    }
    showToast(`Admin ${admin.email} deleted`)
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text">Admin &amp; Partner Management</h1>
          <p className="text-text-muted">Create admins, manage Partner IDs, and set or change passwords.</p>
        </div>

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
              Create Admin
            </Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Create new admin</DialogTitle>
              <DialogDescription>
                Add an admin user with a Partner ID and initial password.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-name">Full name</Label>
                <Input
                  id="admin-name"
                  placeholder="Admin Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="admin@chennaitechwa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-partner-id">Partner ID (optional)</Label>
                <Input
                  id="admin-partner-id"
                  placeholder="Auto-generated if empty (e.g. CTWA-PARTNER-101)"
                  value={partnerId}
                  onChange={(e) => setPartnerId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password">Set password</Label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Generate password
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showCreatePass ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                    aria-label={showCreatePass ? 'Hide password' : 'Show password'}
                  >
                    {showCreatePass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-confirm-password">Confirm password</Label>
                <Input
                  id="admin-confirm-password"
                  type={showCreatePass ? 'text' : 'password'}
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              {createError && (
                <div className="flex items-center gap-2 rounded-md bg-danger-light p-3 text-sm text-danger" role="alert">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Admin
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {statusMessage && (
        <div className="rounded-md bg-success-light px-4 py-3 text-sm text-success" role="status">
          {statusMessage}
        </div>
      )}

      {currentUser && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Your Active Partner ID</CardTitle>
              <CardDescription>
                Signed in as <span className="font-medium text-text">{currentUser.email}</span>
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2">
              <span className="font-mono text-sm font-semibold text-text">
                {currentUser.partner_id || 'CTWA-PARTNER-001'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => copyPartnerId(currentUser.partner_id || 'CTWA-PARTNER-001')}
                aria-label="Copy Partner ID"
              >
                {copiedId === (currentUser.partner_id || 'CTWA-PARTNER-001') ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Admins ({admins.length})</CardTitle>
          <CardDescription>
            The 1st (Main) Admin is protected and cannot be deleted.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonTableRow key={i} columns={5} />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admin</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Partner ID</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admins.map((admin) => {
                    const isMain = Boolean(admin.is_primary_admin || admin.id === 'user-1')
                    return (
                      <TableRow key={admin.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar name={admin.name || admin.email} src={admin.avatar_url ?? undefined} size="sm" />
                            <div>
                              <p className="font-medium text-text">{admin.name || 'Admin'}</p>
                              <p className="text-xs text-text-muted">{admin.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isMain ? (
                            <Badge variant="success">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Main Admin (Protected)
                            </Badge>
                          ) : (
                            <Badge variant="neutral">Admin</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-text">
                              {admin.partner_id || '—'}
                            </span>
                            {admin.partner_id && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => copyPartnerId(admin.partner_id!)}
                                aria-label={`Copy Partner ID for ${admin.email}`}
                              >
                                {copiedId === admin.partner_id ? (
                                  <Check className="h-3.5 w-3.5 text-success" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-text-muted">
                          {formatDate(admin.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(admin)}
                              aria-label={`Edit ${admin.email}`}
                            >
                              <Pencil className="mr-1.5 h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openPasswordModal(admin)}
                              aria-label={`Change password for ${admin.email}`}
                            >
                              <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                              Password
                            </Button>
                            {isMain ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs text-text-muted"
                                title="Main admin cannot be deleted"
                              >
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                Protected
                              </span>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-danger hover:text-danger"
                                onClick={() => handleDeleteAdmin(admin)}
                                disabled={currentUser?.id === admin.id}
                                aria-label={`Delete ${admin.email}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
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

      {/* Edit Admin Dialog */}
      <Dialog open={Boolean(editingAdmin)} onOpenChange={(open) => !open && setEditingAdmin(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Edit admin</DialogTitle>
            <DialogDescription>
              Update name or Partner ID for {editingAdmin?.email}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-admin-name">Name</Label>
              <Input
                id="edit-admin-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-admin-partner-id">Partner ID</Label>
              <Input
                id="edit-admin-partner-id"
                value={editPartnerId}
                onChange={(e) => setEditPartnerId(e.target.value)}
                required
              />
            </div>
            {editError && (
              <p className="text-sm text-danger" role="alert">{editError}</p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditingAdmin(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingEdit}>
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Set / Change Password Dialog */}
      <Dialog open={Boolean(passwordTarget)} onOpenChange={(open) => !open && setPasswordTarget(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>
              {passwordTarget?.is_primary_admin ? 'Change Main Admin Password' : 'Set Admin Password'}
            </DialogTitle>
            <DialogDescription>
              Update password for {passwordTarget?.email}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePassword} className="space-y-4">
            {passwordTarget?.is_primary_admin && (
              <div className="space-y-1.5">
                <Label htmlFor="target-current-password">Current password</Label>
                <Input
                  id="target-current-password"
                  type={showModalPass ? 'text' : 'password'}
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="target-new-password">New password</Label>
              <div className="relative">
                <Input
                  id="target-new-password"
                  type={showModalPass ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowModalPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                  aria-label={showModalPass ? 'Hide password' : 'Show password'}
                >
                  {showModalPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-confirm-password">Confirm new password</Label>
              <Input
                id="target-confirm-password"
                type={showModalPass ? 'text' : 'password'}
                placeholder="Repeat new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
            </div>
            {passwordError && (
              <div className="flex items-center gap-2 rounded-md bg-danger-light p-3 text-sm text-danger" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setPasswordTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingPassword}>
                Update Password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
