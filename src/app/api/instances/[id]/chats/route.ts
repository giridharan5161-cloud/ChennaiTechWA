import { NextRequest, NextResponse } from 'next/server'
import {
  getChatsByInstance,
  mockMessages,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { ensureStoreHydrated, persistChat } from '@/lib/persistence'

function backfillChatsFromMessages(instanceId: string) {
  for (const msg of mockMessages) {
    if (msg.instance_id !== instanceId || !msg.chat_id || msg.chat_id === 'status@broadcast') {
      continue
    }
    upsertInstanceChat({
      instanceId,
      jid: msg.chat_id,
      lastMessageId: msg.id,
      updatedAt: msg.timestamp,
    })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const q = searchParams.get('q') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 50

  backfillChatsFromMessages(id)

  let chats = getChatsByInstance(id)

  if (q) {
    const query = q.toLowerCase()
    chats = chats.filter(
      (c) => c.name?.toLowerCase().includes(query) || c.jid.toLowerCase().includes(query)
    )
  }

  chats = chats.map((chat) => {
    const normalizedJid = normalizeWhatsAppJid(chat.jid)
    const messages = mockMessages
      .filter(
        (m) =>
          m.instance_id === id &&
          (m.chat_id === chat.id || m.chat_id === chat.jid || m.chat_id === normalizedJid)
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    const lastMessage = messages[messages.length - 1]
    return { ...chat, last_message: lastMessage }
  })

  chats.sort((a, b) => {
    const aTime = a.last_message
      ? new Date(a.last_message.timestamp).getTime()
      : new Date(a.updated_at).getTime()
    const bTime = b.last_message
      ? new Date(b.last_message.timestamp).getTime()
      : new Date(b.updated_at).getTime()
    return bTime - aTime
  })

  const total = chats.length
  const start = (page - 1) * limit
  const paginated = chats.slice(start, start + limit)

  return NextResponse.json({ chats: paginated, total, page, limit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  try {
    const body = await request.json()
    const rawTarget = String(body.jid || body.phone || '').trim()
    if (!rawTarget) {
      return NextResponse.json({ error: 'Phone number or JID is required' }, { status: 400 })
    }
    const chat = upsertInstanceChat({
      instanceId: id,
      jid: rawTarget,
      name: body.name ? String(body.name).trim() : undefined,
    })
    await persistChat(chat)
    return NextResponse.json({ chat }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}