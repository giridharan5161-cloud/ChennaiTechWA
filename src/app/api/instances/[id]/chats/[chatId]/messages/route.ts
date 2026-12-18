import { NextRequest, NextResponse } from 'next/server'
import { getMessagesByChat, mockChats, mockMessages } from '@/lib/mock-data'
import { sendLiveWhatsAppMessage } from '@/lib/whatsapp-manager'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chatId: string }> }
) {
  const { chatId } = await params
  const searchParams = request.nextUrl.searchParams
  const before = searchParams.get('before')
  const limit = parseInt(searchParams.get('limit') || '50')

  let messages = getMessagesByChat(chatId)

  if (before) {
    const beforeDate = new Date(before).getTime()
    messages = messages.filter((m) => new Date(m.timestamp).getTime() < beforeDate)
  }

  messages = messages.slice(-limit).reverse()

  const hasMore = getMessagesByChat(chatId).length > limit

  return NextResponse.json({ messages, has_more: hasMore })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chatId: string }> }
) {
  const { id: instanceId, chatId } = await params

  try {
    const body = await request.json()
    const { type, content, media_url, media_size, media_mime_type, quoted_message_id } = body

    const MAX_MEDIA_BYTES = 100 * 1024 * 1024
    if (typeof media_size === 'number' && media_size > MAX_MEDIA_BYTES) {
      return NextResponse.json({ error: 'File too large (max 100MB)' }, { status: 413 })
    }

    let waMessageId: string | null = null
    let status: 'queued' | 'sent' = 'queued'
    if ((!type || type === 'text') && content?.body) {
      const chat = mockChats.find((c) => c.id === chatId && c.instance_id === instanceId)
      if (chat?.jid) {
        const live = await sendLiveWhatsAppMessage(instanceId, chat.jid, String(content.body))
        if (live.sent) {
          waMessageId = live.waMessageId || null
          status = 'sent'
        }
      }
    }

    const newMessage = {
      id: `msg-${Date.now()}`,
      instance_id: instanceId,
      chat_id: chatId,
      type: type || 'text',
      direction: 'outgoing' as const,
      status,
      content: content || { body: '' },
      timestamp: new Date().toISOString(),
      message_id_wa: waMessageId,
      quoted_message_id: quoted_message_id || null,
      media_url: media_url || null,
      media_size: media_size ?? null,
      media_mime_type: media_mime_type ?? null,
      error_message: null,
      is_from_me: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    mockMessages.push(newMessage)

    return NextResponse.json({ message_id: newMessage.id, status }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}