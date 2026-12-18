import { NextRequest, NextResponse } from 'next/server'
import { mockGroups } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; groupId: string }> }
) {
  const { id, groupId } = await params
  const decodedGroupId = decodeURIComponent(groupId)
  const group = mockGroups.find(
    (g) => g.instance_id === id && (g.id === decodedGroupId || g.jid === decodedGroupId)
  )
  if (!group) {
    return NextResponse.json({ error: 'Group not found' }, { status: 404 })
  }
  return NextResponse.json({ group })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; groupId: string }> }
) {
  const { id, groupId } = await params
  const decodedGroupId = decodeURIComponent(groupId)
  const index = mockGroups.findIndex(
    (g) => g.instance_id === id && (g.id === decodedGroupId || g.jid === decodedGroupId)
  )
  if (index === -1) {
    return NextResponse.json({ error: 'Group not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const current = mockGroups[index]

    let participants = current.participants
    let admins = current.admins

    if (body.toggleAdminJid) {
      const targetJid = String(body.toggleAdminJid)
      const makeAdmin = Boolean(body.is_admin)
      participants = participants.map((p) =>
        p.jid === targetJid ? { ...p, is_admin: makeAdmin } : p
      )
      admins = makeAdmin
        ? Array.from(new Set([...admins, targetJid]))
        : admins.filter((a) => a !== targetJid)
    }

    const updated = {
      ...current,
      ...(body.name !== undefined && { name: String(body.name).trim() }),
      ...(body.description !== undefined && { description: body.description }),
      participants,
      admins,
      updated_at: new Date().toISOString(),
    }

    mockGroups[index] = updated
    return NextResponse.json({ group: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; groupId: string }> }
) {
  const { id, groupId } = await params
  const decodedGroupId = decodeURIComponent(groupId)
  const index = mockGroups.findIndex(
    (g) => g.instance_id === id && (g.id === decodedGroupId || g.jid === decodedGroupId)
  )
  if (index === -1) {
    return NextResponse.json({ error: 'Group not found' }, { status: 404 })
  }

  mockGroups.splice(index, 1)
  return NextResponse.json({ success: true })
}
