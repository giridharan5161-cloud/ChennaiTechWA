import { NextRequest, NextResponse } from 'next/server'
import {
  mockChats,
  mockMessages,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { ensureStoreHydrated, persistChat, persistMessage } from '@/lib/persistence'
import {
  sendLiveWhatsAppFileByUrl,
  sendLiveWhatsAppMediaBuffer,
  sendLiveWhatsAppMessage,
} from '@/lib/whatsapp-manager'
import type { MessageType } from '@/types'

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
    const contentTypeHeader = request.headers.get('content-type') || ''
    const MAX_MEDIA_BYTES = 100 * 1024 * 1024

    let type: MessageType = 'text'
    let content: Record<string, unknown> = { body: '' }
    let mediaUrl: string | null = null
    let mediaSize: number | null = null
    let mediaMimeType: string | null = null
    let quotedMessageId: string | null = null
    let uploadedBuffer: Buffer | null = null
    let uploadedFileName: string | null = null

    if (contentTypeHeader.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file')
      const caption = String(form.get('caption') || form.get('message') || '').trim()
      const requestedType = String(form.get('type') || '').trim()
      quotedMessageId = form.get('quoted_message_id') ? String(form.get('quoted_message_id')) : null

      if (file instanceof File) {
        if (file.size > MAX_MEDIA_BYTES) {
          return NextResponse.json({ error: 'File too large (max 100MB)' }, { status: 413 })
        }
        uploadedBuffer = Buffer.from(await file.arrayBuffer())
        uploadedFileName = String(form.get('fileName') || file.name || 'attachment')
        mediaMimeType = String(form.get('media_mime_type') || file.type || 'application/octet-stream')
        mediaSize = file.size
        type =
          requestedType === 'image' || requestedType === 'video' || requestedType === 'audio' || requestedType === 'document'
            ? (requestedType as MessageType)
            : mediaMimeType.startsWith('image/')
              ? 'image'
              : mediaMimeType.startsWith('video/')
                ? 'video'
                : mediaMimeType.startsWith('audio/')
                  ? 'audio'
                  : 'document'
        content = {
          body: caption || uploadedFileName,
          caption: caption || undefined,
          filename: uploadedFileName,
        }
      } else {
        type = 'text'
        content = { body: caption }
      }
    } else {
      const body = await request.json()
      type = (body.type || 'text') as MessageType
      content = body.content || { body: '' }
      mediaUrl = body.media_url || null
      mediaSize = typeof body.media_size === 'number' ? body.media_size : null
      mediaMimeType = body.media_mime_type || null
      quotedMessageId = body.quoted_message_id || null

      if (typeof mediaSize === 'number' && mediaSize > MAX_MEDIA_BYTES) {
        return NextResponse.json({ error: 'File too large (max 100MB)' }, { status: 413 })
      }
    }

    const chat =
      findChatForParam(instanceId, decodedChatId) ||
      upsertInstanceChat({ instanceId, jid: decodedChatId })
    const targetJid = chat.jid || normalizeWhatsAppJid(decodedChatId)

    let waMessageId: string | null = null
    let status: 'sent' | 'failed' | 'queued' = 'queued'
    let sendError: string | null = null
    const captionText =
      typeof content.caption === 'string' && content.caption.trim()
        ? content.caption.trim()
        : typeof content.body === 'string' && content.body.trim()
          ? content.body.trim()
          : undefined

    if (uploadedBuffer) {
      const live = await sendLiveWhatsAppMediaBuffer(instanceId, targetJid, uploadedBuffer, {
        mimeType: mediaMimeType,
        fileName: uploadedFileName,
        caption: captionText !== uploadedFileName ? captionText : undefined,
        type,
      })
      if (live.sent) {
        waMessageId = live.waMessageId || null
        status = 'sent'
        if (live.mediaType) type = live.mediaType
      } else {
        status = 'failed'
        sendError = live.error || 'WhatsApp session is not connected. Re-scan QR first.'
      }
    } else if (mediaUrl && mediaUrl.startsWith('data:')) {
      const match = mediaUrl.match(/^data:([^;]+);base64,(.+)$/)
      if (!match) {
        return NextResponse.json({ error: 'Invalid base64 data URL' }, { status: 400 })
      }
      const mime = match[1]
      const buf = Buffer.from(match[2], 'base64')
      const live = await sendLiveWhatsAppMediaBuffer(instanceId, targetJid, buf, {
        mimeType: mediaMimeType || mime,
        fileName: typeof content.filename === 'string' ? content.filename : undefined,
        caption: captionText,
        type,
      })
      if (live.sent) {
        waMessageId = live.waMessageId || null
        status = 'sent'
        if (live.mediaType) type = live.mediaType
      } else {
        status = 'failed'
        sendError = live.error || 'WhatsApp session is not connected. Re-scan QR first.'
      }
    } else if (mediaUrl && /^https?:\/\//i.test(mediaUrl)) {
      const live = await sendLiveWhatsAppFileByUrl(
        instanceId,
        targetJid,
        mediaUrl,
        typeof content.filename === 'string' ? content.filename : undefined,
        captionText
      )
      if (live.sent) {
        waMessageId = live.waMessageId || null
        status = 'sent'
        if (live.mediaType) type = live.mediaType
      } else {
        status = 'failed'
        sendError = live.error || 'Failed to send media URL'
      }
    } else if (type !== 'text' && mediaUrl?.startsWith('blob:')) {
      status = 'failed'
      sendError = 'Browser blob URL cannot be sent by server. Upload file using FormData.'
    } else if ((!type || type === 'text') && content?.body) {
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
      content,
      timestamp: now,
      message_id_wa: waMessageId,
      quoted_message_id: quotedMessageId,
      media_url: mediaUrl,
      media_size: mediaSize,
      media_mime_type: mediaMimeType,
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