import { NextRequest, NextResponse } from 'next/server'
import {
  getChatsByInstance,
  getGroupsByInstance,
  mockInstances,
  mockMessages,
  mockWebhookQueue,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { ensureStoreHydrated, persistChat, persistMessage } from '@/lib/persistence'
import {
  sendLiveWhatsAppFileByUrl,
  sendLiveWhatsAppMediaBuffer,
  sendLiveWhatsAppMessage,
  syncLiveWhatsAppGroups,
} from '@/lib/whatsapp-manager'

type RouteParams = {
  params: Promise<{ waInstance: string; method: string; extra?: string[] }>
}

async function resolveAuth(waInstance: string, extra?: string[]) {
  if (!waInstance.startsWith('waInstance')) {
    return { validPrefix: false as const, instance: undefined, token: '', arg: '' }
  }
  await ensureStoreHydrated()
  const idInstance = waInstance.slice('waInstance'.length)
  const token = extra?.[0] || ''
  const arg = extra?.[1] || ''
  const instance = mockInstances.find(
    (inst) => inst.id_instance === idInstance && inst.token === token
  )
  return { validPrefix: true as const, instance, token, arg }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { waInstance, method, extra } = await params
  const auth = await resolveAuth(waInstance, extra)
  if (!auth.validPrefix) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (!auth.instance) {
    return NextResponse.json({ error: 'Invalid instance ID or API token' }, { status: 401 })
  }

  const instance = auth.instance

  if (method === 'getStateInstance') {
    const stateInstance =
      instance.status === 'authorized'
        ? 'authorized'
        : instance.status === 'connecting'
          ? 'starting'
          : 'notAuthorized'
    return NextResponse.json({ stateInstance })
  }

  if (method === 'getSettings') {
    const digits = instance.phone_number?.replace(/\D/g, '') || instance.id_instance
    return NextResponse.json({
      wid: `${digits}@c.us`,
      webhookUrl: instance.webhook_url || '',
      webhookUrlToken: instance.webhook_secret || '',
      delaySendMessagesMilliseconds: 0,
      markIncomingMessagesReaded: instance.marking === 'read' ? 'yes' : 'no',
      incomingWebhook: instance.webhook_type === 'http' ? 'yes' : 'no',
      outgoingWebhook: 'yes',
      outgoingMessageWebhook: 'yes',
      stateWebhook: 'yes',
    })
  }

  if (method === 'getChats' || method === 'getContacts') {
    try {
      await syncLiveWhatsAppGroups(instance.id, { force: true })
    } catch {
      // continue with cached chats/groups
    }

    const groups = getGroupsByInstance(instance.id)
    const chats = getChatsByInstance(instance.id)
    const byJid = new Map<string, { id: string; name: string; isGroup: boolean; archived: boolean }>()

    for (const g of groups) {
      byJid.set(g.jid, { id: g.jid, name: g.name, isGroup: true, archived: false })
    }
    for (const c of chats) {
      if (!byJid.has(c.jid)) {
        byJid.set(c.jid, {
          id: c.jid,
          name: c.name || c.jid,
          isGroup: c.is_group,
          archived: c.archived,
        })
      }
    }

    const list = Array.from(byJid.values())
    if (method === 'getContacts') {
      return NextResponse.json(
        list.map((item) => ({
          id: item.id,
          name: item.name,
          type: item.isGroup ? 'group' : 'user',
        }))
      )
    }

    return NextResponse.json(
      list.map((item) => ({
        id: item.id,
        name: item.name,
        archive: item.archived,
        notSpam: true,
        ephemeralExpiration: 0,
        ephemeralSettingTimestamp: 0,
      }))
    )
  }

  if (method === 'receiveNotification') {
    const queue = mockWebhookQueue.filter((item) => item.instance_id === instance.id)
    const nextItem = queue[0]
    if (!nextItem) {
      return NextResponse.json(null)
    }
    return NextResponse.json({
      receiptId: 1,
      body: nextItem.payload,
    })
  }

  return NextResponse.json({ error: `Unsupported Green-API GET method: ${method}` }, { status: 404 })
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { waInstance, method, extra } = await params
  const auth = await resolveAuth(waInstance, extra)
  if (!auth.validPrefix) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (!auth.instance) {
    return NextResponse.json({ error: 'Invalid instance ID or API token' }, { status: 401 })
  }

  const instance = auth.instance

  if (method === 'sendMessage') {
    try {
      const body = await request.json()
      const rawChatId = String(body.chatId || body.phone || '').trim()
      const messageText = String(body.message || '').trim()

      if (!rawChatId || !messageText) {
        return NextResponse.json(
          { error: 'chatId and message are required' },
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
        quoted_message_id: body.quotedMessageId || null,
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
            error: live.error || 'WhatsApp session is not connected',
            idMessage: msgId,
            status: 'failed',
          },
          { status: 503 }
        )
      }

      return NextResponse.json({
        idMessage: live.waMessageId || msgId,
      })
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
    }
  }

  if (method === 'sendFileByUrl') {
    try {
      const body = await request.json()
      const rawChatId = String(body.chatId || '').trim()
      const urlFile = String(body.urlFile || '').trim()
      const fileName = body.fileName ? String(body.fileName) : undefined
      const caption = body.caption ? String(body.caption) : undefined

      if (!rawChatId || !urlFile) {
        return NextResponse.json(
          { error: 'chatId and urlFile are required' },
          { status: 400 }
        )
      }

      const targetJid = normalizeWhatsAppJid(rawChatId)
      const live = await sendLiveWhatsAppFileByUrl(
        instance.id,
        targetJid,
        urlFile,
        fileName,
        caption
      )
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
        type: (live.mediaType || 'document') as 'image' | 'video' | 'audio' | 'document',
        direction: 'outgoing' as const,
        status: live.sent ? ('sent' as const) : ('failed' as const),
        content: { body: caption || fileName || urlFile, caption: caption || undefined, filename: fileName || undefined },
        timestamp: now,
        message_id_wa: live.waMessageId || null,
        quoted_message_id: null,
        media_url: urlFile,
        media_size: null,
        media_mime_type: null,
        error_message: live.sent ? null : live.error || 'Failed to send file',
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
            error: live.error || 'Failed to send file',
            idMessage: msgId,
            status: 'failed',
          },
          { status: 503 }
        )
      }

      return NextResponse.json({ idMessage: live.waMessageId || msgId })
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
    }
  }

  if (method === 'sendFileByUpload') {
    try {
      const form = await request.formData()
      const rawChatId = String(form.get('chatId') || '').trim()
      const file = form.get('file')
      const fileName = form.get('fileName') ? String(form.get('fileName')) : undefined
      const caption = form.get('caption') ? String(form.get('caption')) : undefined

      if (!rawChatId || !(file instanceof File)) {
        return NextResponse.json(
          { error: 'chatId and file (multipart upload) are required' },
          { status: 400 }
        )
      }

      const targetJid = normalizeWhatsAppJid(rawChatId)
      const buffer = Buffer.from(await file.arrayBuffer())
      const live = await sendLiveWhatsAppMediaBuffer(instance.id, targetJid, buffer, {
        mimeType: file.type || null,
        fileName: fileName || file.name || 'attachment',
        caption,
      })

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
        type: (live.mediaType || 'document') as 'image' | 'video' | 'audio' | 'document',
        direction: 'outgoing' as const,
        status: live.sent ? ('sent' as const) : ('failed' as const),
        content: { body: caption || fileName || file.name, caption: caption || undefined, filename: fileName || file.name },
        timestamp: now,
        message_id_wa: live.waMessageId || null,
        quoted_message_id: null,
        media_url: null,
        media_size: file.size,
        media_mime_type: file.type || null,
        error_message: live.sent ? null : live.error || 'Failed to upload/send file',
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
            error: live.error || 'Failed to send file',
            idMessage: msgId,
            status: 'failed',
          },
          { status: 503 }
        )
      }

      return NextResponse.json({ idMessage: live.waMessageId || msgId })
    } catch {
      return NextResponse.json({ error: 'Invalid multipart upload payload' }, { status: 400 })
    }
  }

  if (method === 'getGroupData') {
    try {
      const body = await request.json().catch(() => ({}))
      const groupId = String(body.groupId || '')
      await syncLiveWhatsAppGroups(instance.id)
      const group = getGroupsByInstance(instance.id).find(
        (g) => g.jid === groupId || g.id === groupId
      )
      if (!group) {
        return NextResponse.json({ error: 'Group not found' }, { status: 404 })
      }
      return NextResponse.json({
        groupId: group.jid,
        subject: group.name,
        owner: group.owner_jid,
        creation: group.created_at,
        participants: group.participants.map((p) => ({
          id: p.jid,
          isAdmin: p.is_admin,
          isSuperAdmin: false,
        })),
      })
    } catch {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
  }

  return NextResponse.json({ error: `Unsupported Green-API POST method: ${method}` }, { status: 404 })
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { waInstance, method, extra } = await params
  const auth = await resolveAuth(waInstance, extra)
  if (!auth.validPrefix) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (!auth.instance) {
    return NextResponse.json({ error: 'Invalid instance ID or API token' }, { status: 401 })
  }

  if (method === 'deleteNotification') {
    const idx = mockWebhookQueue.findIndex((item) => item.instance_id === auth.instance!.id)
    if (idx !== -1) {
      mockWebhookQueue.splice(idx, 1)
    }
    return NextResponse.json({ result: true })
  }

  return NextResponse.json({ error: `Unsupported Green-API DELETE method: ${method}` }, { status: 404 })
}
