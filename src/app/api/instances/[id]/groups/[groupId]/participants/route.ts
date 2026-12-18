import { NextRequest, NextResponse } from 'next/server'
import { mockChats, mockGroups } from '@/lib/mock-data'

export async function POST(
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
    const incoming: string[] = Array.isArray(body.participants) ? body.participants : []
    if (incoming.length === 0) {
      return NextResponse.json({ error: 'At least one participant is required' }, { status: 400 })
    }

    const group = mockGroups[index]
    if (group.participants.length + incoming.length > 256) {
      return NextResponse.json({ error: 'Group size limit (256 max)' }, { status: 400 })
    }

    const existingJids = new Set(group.participants.map((p) => p.jid))
    const added: Array<{ jid: string; name: string; is_admin: boolean }> = []

    for (const raw of incoming) {
      const jid = String(raw).trim()
      if (!jid || existingJids.has(jid)) continue
      const contact = mockChats.find((c) => c.instance_id === id && c.jid === jid)
      added.push({
        jid,
        name: contact?.name || jid.split('@')[0],
        is_admin: false,
      })
      existingJids.add(jid)
    }

    mockGroups[index] = {
      ...group,
      participants: [...group.participants, ...added],
      updated_at: new Date().toISOString(),
    }

    return NextResponse.json({ group: mockGroups[index], added }, { status: 201 })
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
  const jid = request.nextUrl.searchParams.get('jid')
  if (!jid) {
    return NextResponse.json({ error: 'Participant jid is required' }, { status: 400 })
  }

  const index = mockGroups.findIndex(
    (g) => g.instance_id === id && (g.id === decodedGroupId || g.jid === decodedGroupId)
  )
  if (index === -1) {
    return NextResponse.json({ error: 'Group not found' }, { status: 404 })
  }

  const group = mockGroups[index]
  mockGroups[index] = {
    ...group,
    participants: group.participants.filter((p) => p.jid !== jid),
    admins: group.admins.filter((a) => a !== jid),
    updated_at: new Date().toISOString(),
  }

  return NextResponse.json({ group: mockGroups[index] })
}
