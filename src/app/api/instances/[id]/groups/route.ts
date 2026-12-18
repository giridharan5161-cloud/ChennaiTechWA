import { NextRequest, NextResponse } from 'next/server'
import { getGroupsByInstance, mockChats, mockGroups } from '@/lib/mock-data'
import { ensureStoreHydrated, persistGroup } from '@/lib/persistence'
import { createLiveWhatsAppGroup, syncLiveWhatsAppGroups } from '@/lib/whatsapp-manager'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const page = parseInt(searchParams.get('page') || '1')
  const force = searchParams.get('refresh') === '1'
  const limit = 50

  if (force) {
    try {
      await syncLiveWhatsAppGroups(id, { force: true })
    } catch {
      // fallback to cached groups if live socket is not active
    }
  } else {
    // Non-blocking background sync so page/tab load returns immediately
    void syncLiveWhatsAppGroups(id, { force: false }).catch(() => {})
  }

  const groups = getGroupsByInstance(id)

  groups.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())

  const total = groups.length
  const start = (page - 1) * limit
  const paginated = groups.slice(start, start + limit)

  return NextResponse.json({ groups: paginated, total, page, limit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const body = await request.json()
    const { name, participants, description } = body

    if (!name) {
      return NextResponse.json({ error: 'Group name is required' }, { status: 400 })
    }

    const liveGroup = await createLiveWhatsAppGroup(
      id,
      String(name).trim(),
      Array.isArray(participants) ? participants : []
    )
    if (liveGroup) {
      return NextResponse.json({ group: liveGroup }, { status: 201 })
    }

    const mappedParticipants = Array.isArray(participants)
      ? participants.map((p: string) => {
          const contact = mockChats.find((c) => c.instance_id === id && c.jid === p)
          return { jid: p, name: contact?.name || p.split('@')[0], is_admin: false }
        })
      : []

    const newGroup = {
      id: `group-${Date.now()}`,
      instance_id: id,
      jid: `${Math.floor(Math.random() * 1000000000)}-${Math.floor(Math.random() * 1000000000)}@g.us`,
      name: String(name).trim(),
      description: description || null,
      owner_jid: '15551234567@c.us',
      participants: mappedParticipants,
      admins: ['15551234567@c.us'],
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    mockGroups.push(newGroup)
    await persistGroup(newGroup)

    return NextResponse.json({ group: newGroup }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}