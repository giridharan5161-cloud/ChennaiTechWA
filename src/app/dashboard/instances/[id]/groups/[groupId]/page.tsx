'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, UserPlus, Trash2, Shield, ShieldOff, LogOut, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Avatar } from '@/components/ui/avatar'
import { SkeletonCard } from '@/components/ui/skeleton'
import { Group } from '@/types'

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const instanceId = params.id as string
  const rawGroupId = params.groupId as string
  const groupId = React.useMemo(() => encodeURIComponent(decodeURIComponent(rawGroupId)), [rawGroupId])

  const [group, setGroup] = React.useState<Group | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [participantJid, setParticipantJid] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')

  const fetchGroup = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/instances/${instanceId}/groups/${groupId}`)
      if (!res.ok) {
        setGroup(null)
        return
      }
      const data = await res.json()
      setGroup(data.group || null)
    } finally {
      setLoading(false)
    }
  }, [instanceId, groupId])

  React.useEffect(() => {
    fetchGroup()
  }, [fetchGroup])

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const jid = participantJid.trim()
    if (!jid) return
    setSubmitting(true)
    try {
      const normalized = jid.includes('@') ? jid : `${jid.replace(/\D/g, '')}@c.us`
      const res = await fetch(`/api/instances/${instanceId}/groups/${groupId}/participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participants: [normalized] }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to add participant')
        return
      }
      setGroup(data.group)
      setParticipantJid('')
    } catch {
      setError('Failed to add participant')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemoveParticipant = async (jid: string) => {
    setError('')
    const res = await fetch(
      `/api/instances/${instanceId}/groups/${groupId}/participants?jid=${encodeURIComponent(jid)}`,
      { method: 'DELETE' }
    )
    if (res.ok) {
      const data = await res.json()
      setGroup(data.group)
    }
  }

  const handleToggleAdmin = async (jid: string, makeAdmin: boolean) => {
    setError('')
    const res = await fetch(`/api/instances/${instanceId}/groups/${groupId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toggleAdminJid: jid, is_admin: makeAdmin }),
    })
    if (res.ok) {
      const data = await res.json()
      setGroup(data.group)
    }
  }

  const handleLeaveGroup = async () => {
    if (!confirm('Leave and remove this group from the console?')) return
    const res = await fetch(`/api/instances/${instanceId}/groups/${groupId}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      router.push(`/dashboard/instances/${instanceId}?tab=groups`)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (!group) {
    return (
      <div className="py-16 text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-border mx-auto" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-text">Group not found</h2>
        <Button asChild>
          <Link href={`/dashboard/instances/${instanceId}?tab=groups`}>Back to Groups</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild aria-label="Back to groups">
            <Link href={`/dashboard/instances/${instanceId}?tab=groups`}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <Avatar name={group.name} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-text">{group.name}</h1>
            <p className="text-xs text-text-muted font-mono">{group.jid}</p>
          </div>
        </div>
        <Button variant="danger" size="sm" onClick={handleLeaveGroup}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Leave Group
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add Participant</CardTitle>
          <CardDescription>Enter a WhatsApp JID or phone number (e.g. 15551234567).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddParticipant} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Label htmlFor="participant-jid" className="sr-only">Phone or JID</Label>
              <Input
                id="participant-jid"
                placeholder="15551234567@c.us or +1 555 123 4567"
                value={participantJid}
                onChange={(e) => setParticipantJid(e.target.value)}
                error={error}
              />
            </div>
            <Button type="submit" loading={submitting}>
              <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
              Add Participant
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Participants ({group.participants.length})</CardTitle>
          <CardDescription>{group.description || 'Manage group members and administrator roles.'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.participants.map((p) => (
                <TableRow key={p.jid}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={p.name || p.jid} size="sm" />
                      <div>
                        <p className="font-medium text-text">{p.name || p.jid}</p>
                        <p className="text-xs text-text-muted font-mono">{p.jid}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.is_admin ? 'success' : 'neutral'} size="sm">
                      {p.is_admin ? 'Admin' : 'Member'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleAdmin(p.jid, !p.is_admin)}
                      aria-label={p.is_admin ? `Demote ${p.name || p.jid}` : `Promote ${p.name || p.jid}`}
                    >
                      {p.is_admin ? <ShieldOff className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-danger"
                      onClick={() => handleRemoveParticipant(p.jid)}
                      aria-label={`Remove ${p.name || p.jid}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
