import { NextRequest, NextResponse } from 'next/server'
import {
  mockChats,
  mockMessages,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { ensureStoreHydrated, persistChat, persistMessage } from '@/lib/persistence'
import { sendLiveWhatsAppMessage } from '@/lib/whatsapp-manager'

function findChatForParam(instanceId: string, decodedChatId: string) {
  const normalized = normalizeWhatsAppJid(decodedChatId)
  return mockChats.find(
    (c) =>
      c.instance_id === instanceId &&
      (c.id === decodedChatId ||
        c.jid === decodedChatId ||
        c.id === normalized ||
        c.jid === normalized)
  )
}

function getMessagesForChatOrJid(instanceId: string, decodedChatId: string, chatJid?: string) {
  const normalized = normalizeWhatsAppJid(decodedChatId)
  return mockMessages
    .filter(
      (m) =>
        m.instance_id === instanceId &&
        (m.chat_id === decodedChatId ||
          m.chat_id === normalized ||
          (chatJid ? m.chat_id === chatJid : false))
    )
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chatId: string }> }
) {
  await ensureStoreHydrated()
  const { id: instanceId, chatId } = await params
  const decodedChatId = decodeURIComponent(chatId)
  const searchParams = request.nextUrl.searchParams
  const before = searchParams.get('before')
  const limit = parseInt(searchParams.get('limit') || '50')

  const chat = findChatForParam(instanceId, decodedChatId)
  let messages = getMessagesForChatOrJid(instanceId, decodedChatId, chat?.jid)

  if (before) {
    const beforeDate = new Date(before).getTime()
    messages = messages.filter((m) => new Date(m.timestamp).getTime() < beforeDate)
  }

  const totalCount = messages.length
  messages = messages.slice(-limit).reverse()

  const hasMore = totalCount > limit

  return NextResponse.json({ messages, has_more: hasMore })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chatId: string }> }
) {
  await ensureStoreHydrated()
  const { id: instanceId, chatId } = await params
  const decodedChatId = decodeURIComponent(chatId)

  try {
    const body = await request.json()
    const { type, content, media_url, media_size, media_mime_type, quoted_message_id } = body

    const MAX_MEDIA_BYTES = 100 * 1024 * 1024
    if (typeof media_size === 'number' && media_size > MAX_MEDIA_BYTES) {
      return NextResponse.json({ error: 'File too large (max 100MB)' }, { status: 413 })
    }

    const chat =
      findChatForParam(instanceId, decodedChatId) ||
      upsertInstanceChat({ instanceId, jid: decodedChatId })

    let waMessageId: string | null = null
    let status: 'sent' | 'failed' | 'queued' = 'queued'
    let sendError: string | null = null

    if ((!type || type === 'text') && content?.body) {
      const targetJid = chat.jid || normalizeWhatsAppJid(decodedChatId)
      const live = await sendLiveWhatsAppMessage(instanceId, targetJid, String(content.body))
      if (live.sent) {
        waMessageId = live.waMessageId || null
        status = 'sent'
      } else {
        status = 'failed'
        sendError = live.error || 'WhatsApp session is not connected. Re-scan QR first.'
      }
    }

    const now = new Date().toISOString()
    const newMessage = {
      id: `msg-${Date.now()}`,
      instance_id: instanceId,
      chat_id: chat.id,
      type: type || 'text',
      direction: 'outgoing' as const,
      status,
      content: content || { body: '' },
      timestamp: now,
      message_id_wa: waMessageId,
      quoted_message_id: quoted_message_id || null,
      media_url: media_url || null,
      media_size: media_size ?? null,
      media_mime_type: media_mime_type ?? null,
      error_message: sendError,
      is_from_me: true,
      created_at: now,
      updated_at: now,
    }

    mockMessages.push(newMessage)
    chat.last_message_id = newMessage.id
    chat.updated_at = now
    await Promise.all([persistMessage(newMessage), persistChat(chat)])

    if (status === 'failed') {
      return NextResponse.json(
        { message_id: newMessage.id, status: 'failed', error: sendError },
        { status: 503 }
      )
    }

    return NextResponse.json({ message_id: newMessage.id, status }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}