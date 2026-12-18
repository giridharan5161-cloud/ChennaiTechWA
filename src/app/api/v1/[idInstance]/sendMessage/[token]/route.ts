import { NextRequest, NextResponse } from 'next/server'
import {
  mockInstances,
  mockMessages,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { ensureStoreHydrated, persistChat, persistMessage } from '@/lib/persistence'
import { sendLiveWhatsAppMessage } from '@/lib/whatsapp-manager'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ idInstance: string; token: string }> }
) {
  await ensureStoreHydrated()
  const { idInstance, token } = await params
  const instance = mockInstances.find(
    (inst) => inst.id_instance === idInstance && inst.token === token
  )

  if (!instance) {
    return NextResponse.json({ error: 'Invalid instance ID or API token' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const rawChatId = String(body.chatId || body.phone || '').trim()
    const messageText = String(body.message || '').trim()

    if (!rawChatId || !messageText) {
      return NextResponse.json(
        { error: 'chatId (or phone) and message are required' },
        { status: 400 }
      )
    }

    const targetJid = normalizeWhatsAppJid(rawChatId)
    const live = await sendLiveWhatsAppMessage(instance.id, targetJid, messageText)

    const now = new Date().toISOString()
    const chat = upsertInstanceChat({
      instanceId: instance.id,
      jid: targetJid,
      updatedAt: now,
    })

    const msgId = `msg-${Date.now()}`
    const newMessage = {
      id: msgId,
      instance_id: instance.id,
      chat_id: chat.id,
      type: 'text' as const,
      direction: 'outgoing' as const,
      status: live.sent ? ('sent' as const) : ('failed' as const),
      content: { body: messageText },
      timestamp: now,
      message_id_wa: live.waMessageId || null,
      quoted_message_id: null,
      media_url: null,
      media_size: null,
      media_mime_type: null,
      error_message: live.sent ? null : live.error || 'WhatsApp session is not connected',
      is_from_me: true,
      created_at: now,
      updated_at: now,
    }
    mockMessages.push(newMessage)
    chat.last_message_id = msgId
    await Promise.all([persistMessage(newMessage), persistChat(chat)])

    if (!live.sent) {
      return NextResponse.json(
        {
          idMessage: msgId,
          chatId: targetJid,
          status: 'failed',
          error: live.error || 'WhatsApp session is not connected',
        },
        { status: 503 }
      )
    }

    return NextResponse.json({
      idMessage: live.waMessageId || msgId,
      chatId: targetJid,
      status: 'sent',
    })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }
}
