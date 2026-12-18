import fs from 'node:fs'
import path from 'node:path'
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from '@whiskeysockets/baileys'
import QRCode from 'qrcode'
import {
  mockChats,
  mockGroups,
  mockInstances,
  mockMessages,
  mockWebhookQueue,
  normalizeWhatsAppJid,
  upsertInstanceChat,
} from '@/lib/mock-data'
import { loadInstancesFromDisk, saveInstancesToDisk } from '@/lib/instance-store'
import type { Group, MessageType } from '@/types'

interface LiveSessionEntry {
  instanceId: string
  sock: WASocket | null
  qrString: string | null
  qrDataUrl: string | null
  qrExpiresAt: string | null
  status: 'disconnected' | 'connecting' | 'qr' | 'open' | 'error'
  lastError: string | null
  waiters: Array<(result: QrWaitResult) => void>
}

export interface QrWaitResult {
  ok: boolean
  connected?: boolean
  qr_base64?: string
  expires_at?: string
  error?: string
}

const silentLogger = {
  level: 'silent',
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  fatal: () => {},
  child: () => silentLogger,
}

const globalForWa = globalThis as typeof globalThis & {
  __chennaiTechWaSessions?: Map<string, LiveSessionEntry>
}

const sessions: Map<string, LiveSessionEntry> =
  globalForWa.__chennaiTechWaSessions ??
  (globalForWa.__chennaiTechWaSessions = new Map())

function getSessionDir(instanceId: string): string {
  return path.join(process.cwd(), '.wa-sessions', instanceId.replace(/[^a-zA-Z0-9_-]/g, '_'))
}

function updateMockInstance(
  instanceId: string,
  patch: Partial<(typeof mockInstances)[number]>
) {
  loadInstancesFromDisk()
  const idx = mockInstances.findIndex((i) => i.id === instanceId)
  if (idx !== -1) {
    mockInstances[idx] = {
      ...mockInstances[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    }
    saveInstancesToDisk()
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

function extractMessageInfo(msg: {
  message?: Record<string, any> | null
}): { type: MessageType; body: string } {
  const m = msg.message
  if (!m) return { type: 'text', body: '' }

  const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m
  if (inner.conversation) return { type: 'text', body: String(inner.conversation) }
  if (inner.extendedTextMessage?.text) {
    return { type: 'text', body: String(inner.extendedTextMessage.text) }
  }
  if (inner.imageMessage) {
    return { type: 'image', body: String(inner.imageMessage.caption || '[Image]') }
  }
  if (inner.videoMessage) {
    return { type: 'video', body: String(inner.videoMessage.caption || '[Video]') }
  }
  if (inner.documentMessage) {
    return {
      type: 'document',
      body: String(inner.documentMessage.caption || inner.documentMessage.fileName || '[Document]'),
    }
  }
  if (inner.audioMessage) {
    return { type: 'audio', body: '[Audio message]' }
  }
  if (inner.stickerMessage) {
    return { type: 'sticker', body: '[Sticker]' }
  }
  if (inner.buttonsResponseMessage?.selectedDisplayText) {
    return { type: 'text', body: String(inner.buttonsResponseMessage.selectedDisplayText) }
  }
  if (inner.listResponseMessage?.title) {
    return { type: 'text', body: String(inner.listResponseMessage.title) }
  }
  return { type: 'text', body: '' }
}

function notifyWaiters(entry: LiveSessionEntry, result: QrWaitResult) {
  const list = entry.waiters.splice(0, entry.waiters.length)
  for (const resolve of list) {
    resolve(result)
  }
}

async function startSocket(instanceId: string): Promise<LiveSessionEntry> {
  const existing = sessions.get(instanceId)
  if (existing?.sock) {
    try {
      existing.sock.end(undefined)
    } catch {
      // ignore cleanup error
    }
  }

  const entry: LiveSessionEntry = {
    instanceId,
    sock: null,
    qrString: null,
    qrDataUrl: null,
    qrExpiresAt: null,
    status: 'connecting',
    lastError: null,
    waiters: existing?.waiters || [],
  }
  sessions.set(instanceId, entry)

  const sessionDir = getSessionDir(instanceId)
  fs.mkdirSync(sessionDir, { recursive: true })

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir)

  let version: [number, number, number] = [2, 3000, 1027934701]
  try {
    const latest = await withTimeout(fetchLatestBaileysVersion(), 4000, 'WhatsApp version check')
    if (latest?.version) version = latest.version
  } catch {
    // fallback version when offline or fetch times out
  }

  const sock = makeWASocket({
    version,
    auth: state,
    browser: Browsers.ubuntu('ChennaiTechWA'),
    logger: silentLogger as never,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    qrTimeout: 30000,
    connectTimeoutMs: 12000,
    defaultQueryTimeoutMs: 12000,
  })

  entry.sock = sock

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      try {
        const dataUrl = await QRCode.toDataURL(qr, {
          width: 320,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#0f172a', light: '#ffffff' },
        })
        const expiresAt = new Date(Date.now() + 25_000).toISOString()
        entry.qrString = qr
        entry.qrDataUrl = dataUrl
        entry.qrExpiresAt = expiresAt
        entry.status = 'qr'
        entry.lastError = null

        updateMockInstance(instanceId, {
          status: 'connecting',
          qr_code: dataUrl,
          qr_expires_at: expiresAt,
          last_status_check: new Date().toISOString(),
        })

        notifyWaiters(entry, {
          ok: true,
          qr_base64: dataUrl,
          expires_at: expiresAt,
        })
      } catch (err) {
        entry.lastError = err instanceof Error ? err.message : 'Failed to encode QR'
      }
    }

    if (connection === 'open') {
      entry.status = 'open'
      entry.qrString = null
      entry.qrDataUrl = null
      entry.qrExpiresAt = null
      entry.lastError = null

      const rawId = sock.user?.id || ''
      const phoneDigits = rawId.split(':')[0]?.split('@')[0] || ''
      const formattedPhone = phoneDigits ? `+${phoneDigits}` : null
      const waName = sock.user?.name || 'WhatsApp Connected'

      updateMockInstance(instanceId, {
        status: 'authorized',
        qr_code: null,
        qr_expires_at: null,
        phone_number: formattedPhone,
        wa_name: waName,
        last_status_check: new Date().toISOString(),
      })

      notifyWaiters(entry, { ok: true, connected: true })
      void syncLiveWhatsAppGroups(instanceId)
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)
        ?.output?.statusCode
      const errorMsg =
        lastDisconnect?.error instanceof Error
          ? lastDisconnect.error.message
          : 'WhatsApp connection closed'

      // 515 restartRequired happens automatically right after scanning the QR code
      if (statusCode === DisconnectReason.restartRequired) {
        void startSocket(instanceId)
        return
      }

      if (statusCode === DisconnectReason.loggedOut) {
        fs.rmSync(sessionDir, { recursive: true, force: true })
        entry.status = 'disconnected'
        entry.qrString = null
        entry.qrDataUrl = null
        entry.qrExpiresAt = null
        updateMockInstance(instanceId, {
          status: 'unauthorized',
          qr_code: null,
          qr_expires_at: null,
          phone_number: null,
          wa_name: null,
          last_status_check: new Date().toISOString(),
        })
        notifyWaiters(entry, { ok: false, error: 'Session logged out. Click Refresh QR to pair again.' })
        return
      }

      entry.status = 'error'
      entry.lastError = errorMsg
      notifyWaiters(entry, {
        ok: false,
        error: `WhatsApp connection unavailable (${errorMsg}). Click Refresh QR to retry.`,
      })
    }
  })

  sock.ev.on('chats.upsert', (chats) => {
    for (const c of chats) {
      if (!c.id || c.id === 'status@broadcast') continue
      upsertInstanceChat({
        instanceId,
        jid: c.id,
        name: c.name || undefined,
      })
    }
  })

  sock.ev.on('contacts.upsert', (contacts) => {
    for (const contact of contacts) {
      if (!contact.id || contact.id === 'status@broadcast') continue
      const displayName = contact.name || contact.notify || contact.verifiedName
      if (displayName) {
        const existing = mockChats.find(
          (ch) => ch.instance_id === instanceId && (ch.jid === contact.id || ch.id === contact.id)
        )
        if (existing) {
          existing.name = displayName
        }
      }
    }
  })

  sock.ev.on('messaging-history.set', ({ chats, messages }) => {
    for (const c of chats) {
      if (!c.id || c.id === 'status@broadcast') continue
      upsertInstanceChat({
        instanceId,
        jid: c.id,
        name: c.name || undefined,
      })
    }
    for (const msg of messages) {
      const remoteJid = msg.key?.remoteJid
      if (!msg.key?.id || !remoteJid || remoteJid === 'status@broadcast') continue
      const msgId = `msg-${msg.key.id}`
      if (mockMessages.some((m) => m.id === msgId)) continue
      const { type, body } = extractMessageInfo(msg as { message?: Record<string, any> | null })
      if (!body) continue
      const ts = msg.messageTimestamp
        ? new Date(Number(msg.messageTimestamp) * 1000).toISOString()
        : new Date().toISOString()
      upsertInstanceChat({
        instanceId,
        jid: remoteJid,
        name: msg.pushName || undefined,
        lastMessageId: msgId,
        updatedAt: ts,
      })
      mockMessages.push({
        id: msgId,
        instance_id: instanceId,
        chat_id: remoteJid,
        type,
        direction: msg.key.fromMe ? 'outgoing' : 'incoming',
        status: 'delivered',
        content: { body },
        timestamp: ts,
        message_id_wa: msg.key.id,
        quoted_message_id: null,
        media_url: null,
        media_size: null,
        media_mime_type: null,
        error_message: null,
        is_from_me: Boolean(msg.key.fromMe),
        created_at: ts,
        updated_at: ts,
      })
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const inst = mockInstances.find((i) => i.id === instanceId)
    for (const msg of messages) {
      const remoteJid = msg.key?.remoteJid
      if (!msg.key?.id || !remoteJid || remoteJid === 'status@broadcast') continue

      const { type, body: text } = extractMessageInfo(msg as { message?: Record<string, any> | null })
      const now = new Date().toISOString()
      const msgId = `msg-${msg.key.id}`

      const chat = upsertInstanceChat({
        instanceId,
        jid: remoteJid,
        name: !msg.key.fromMe ? msg.pushName || undefined : undefined,
        lastMessageId: msgId,
        incrementUnread: !msg.key.fromMe,
        updatedAt: now,
      })

      if (text && !mockMessages.some((m) => m.id === msgId)) {
        mockMessages.push({
          id: msgId,
          instance_id: instanceId,
          chat_id: chat.id,
          type,
          direction: msg.key.fromMe ? 'outgoing' : 'incoming',
          status: 'delivered',
          content: { body: text },
          timestamp: now,
          message_id_wa: msg.key.id,
          quoted_message_id: null,
          media_url: null,
          media_size: null,
          media_mime_type: null,
          error_message: null,
          is_from_me: Boolean(msg.key.fromMe),
          created_at: now,
          updated_at: now,
        })
      }

      if (inst?.webhook_url && inst.webhook_type === 'http') {
        const payload = {
          typeWebhook: msg.key.fromMe ? 'outgoingMessageReceived' : 'incomingMessageReceived',
          instanceId,
          chatId: remoteJid,
          idMessage: msg.key.id,
          text,
          timestamp: now,
        }
        mockWebhookQueue.unshift({
          id: `whq-${Date.now()}`,
          instance_id: instanceId,
          notification_type: payload.typeWebhook,
          payload,
          received_at: now,
          processed_at: now,
          retry_count: 0,
          status: 'done',
          error_message: null,
          created_at: now,
          updated_at: now,
        })
      }
    }
  })

  return entry
}

export async function getLiveInstanceQr(
  instanceId: string,
  options: { forceRefresh?: boolean } = {}
): Promise<QrWaitResult> {
  const existing = sessions.get(instanceId)

  if (!options.forceRefresh && existing) {
    if (existing.status === 'open') {
      return { ok: true, connected: true }
    }
    if (
      existing.status === 'qr' &&
      existing.qrDataUrl &&
      existing.qrExpiresAt &&
      new Date(existing.qrExpiresAt).getTime() > Date.now() + 2000
    ) {
      return {
        ok: true,
        qr_base64: existing.qrDataUrl,
        expires_at: existing.qrExpiresAt,
      }
    }
  }

  if (options.forceRefresh) {
    if (existing?.sock) {
      try {
        existing.sock.end(undefined)
      } catch {
        // ignore
      }
    }
    const inst = mockInstances.find((i) => i.id === instanceId)
    if (inst?.status !== 'authorized') {
      fs.rmSync(getSessionDir(instanceId), { recursive: true, force: true })
    }
  }

  const entry =
    !options.forceRefresh && existing && existing.status === 'connecting'
      ? existing
      : await startSocket(instanceId)

  if (entry.status === 'open') return { ok: true, connected: true }
  if (entry.qrDataUrl && entry.qrExpiresAt) {
    return { ok: true, qr_base64: entry.qrDataUrl, expires_at: entry.qrExpiresAt }
  }

  return new Promise<QrWaitResult>((resolve) => {
    const timer = setTimeout(() => {
      const idx = entry.waiters.indexOf(onResult)
      if (idx !== -1) entry.waiters.splice(idx, 1)
      resolve({
        ok: false,
        error:
          entry.lastError ||
          'Timed out waiting for WhatsApp QR. Click Refresh QR to try again.',
      })
    }, 9000)

    const onResult = (result: QrWaitResult) => {
      clearTimeout(timer)
      resolve(result)
    }

    entry.waiters.push(onResult)
  })
}

export async function requestLivePairingCode(
  instanceId: string,
  phone: string
): Promise<{ ok: boolean; code?: string; error?: string }> {
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) {
    return { ok: false, error: 'Please enter a valid phone number with country code' }
  }

  let entry = sessions.get(instanceId)
  if (!entry || !entry.sock || entry.status === 'error' || entry.status === 'disconnected') {
    entry = await startSocket(instanceId)
    await new Promise((r) => setTimeout(r, 1500))
  }

  if (!entry.sock) {
    return { ok: false, error: 'WhatsApp socket not ready' }
  }

  try {
    const code = await entry.sock.requestPairingCode(digits)
    return { ok: true, code }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to request WhatsApp pairing code',
    }
  }
}

export async function disconnectLiveSession(instanceId: string): Promise<void> {
  const entry = sessions.get(instanceId)
  if (entry?.sock) {
    try {
      await entry.sock.logout()
    } catch {
      try {
        entry.sock.end(undefined)
      } catch {
        // ignore
      }
    }
  }
  sessions.delete(instanceId)
  fs.rmSync(getSessionDir(instanceId), { recursive: true, force: true })
}

export async function rebootLiveSession(instanceId: string): Promise<QrWaitResult> {
  return getLiveInstanceQr(instanceId, { forceRefresh: true })
}

async function getOpenSocket(instanceId: string): Promise<WASocket | null> {
  let entry = sessions.get(instanceId)
  if (entry?.sock && entry.status === 'open') {
    return entry.sock
  }

  const credsPath = path.join(getSessionDir(instanceId), 'creds.json')
  if (!entry && fs.existsSync(credsPath)) {
    entry = await startSocket(instanceId)
    await new Promise((r) => setTimeout(r, 2500))
    if (entry.sock && entry.status === 'open') {
      return entry.sock
    }
  }

  return null
}

export async function syncLiveWhatsAppGroups(instanceId: string): Promise<Group[]> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) return []

  try {
    const metadataMap = await withTimeout(
      sock.groupFetchAllParticipating(),
      10000,
      'WhatsApp groups sync'
    )
    const now = new Date().toISOString()
    const fetched: Group[] = []

    for (const meta of Object.values(metadataMap)) {
      if (!meta?.id) continue
      const participants = (meta.participants || []).map((p) => ({
        jid: p.id,
        name: p.name || p.notify || p.id.split('@')[0],
        is_admin: p.admin === 'admin' || p.admin === 'superadmin',
      }))
      const admins = participants.filter((p) => p.is_admin).map((p) => p.jid)
      const createdAt = meta.creation ? new Date(meta.creation * 1000).toISOString() : now

      const groupObj: Group = {
        id: meta.id,
        instance_id: instanceId,
        jid: meta.id,
        name: meta.subject || meta.id.split('@')[0],
        description: meta.desc || null,
        owner_jid: meta.owner || admins[0] || '',
        participants,
        admins,
        avatar_url: null,
        created_at: createdAt,
        updated_at: now,
      }

      const existingIdx = mockGroups.findIndex(
        (g) => g.instance_id === instanceId && (g.id === meta.id || g.jid === meta.id)
      )
      if (existingIdx !== -1) {
        mockGroups[existingIdx] = groupObj
      } else {
        mockGroups.unshift(groupObj)
      }

      upsertInstanceChat({
        instanceId,
        jid: meta.id,
        name: groupObj.name,
        updatedAt: now,
      })

      fetched.push(groupObj)
    }

    return fetched
  } catch {
    return []
  }
}

export async function createLiveWhatsAppGroup(
  instanceId: string,
  subject: string,
  participants: string[]
): Promise<Group | null> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) return null
  try {
    const normalizedParticipants = participants.map(normalizeWhatsAppJid).filter(Boolean)
    const meta = await sock.groupCreate(subject, normalizedParticipants)
    const now = new Date().toISOString()
    const mappedParticipants = (meta.participants || []).map((p) => ({
      jid: p.id,
      name: p.name || p.notify || p.id.split('@')[0],
      is_admin: p.admin === 'admin' || p.admin === 'superadmin',
    }))
    const admins = mappedParticipants.filter((p) => p.is_admin).map((p) => p.jid)
    const groupObj: Group = {
      id: meta.id,
      instance_id: instanceId,
      jid: meta.id,
      name: meta.subject || subject,
      description: meta.desc || null,
      owner_jid: meta.owner || admins[0] || '',
      participants: mappedParticipants,
      admins,
      avatar_url: null,
      created_at: now,
      updated_at: now,
    }
    mockGroups.unshift(groupObj)
    return groupObj
  } catch {
    return null
  }
}

export async function sendLiveWhatsAppMessage(
  instanceId: string,
  jid: string,
  text: string
): Promise<{ sent: boolean; waMessageId?: string | null; jid?: string; error?: string }> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) {
    return { sent: false, waMessageId: null, error: 'WhatsApp session is not connected' }
  }
  const targetJid = normalizeWhatsAppJid(jid)
  try {
    const sent = await withTimeout(
      sock.sendMessage(targetJid, { text }),
      12000,
      'WhatsApp sendMessage'
    )
    return { sent: true, waMessageId: sent?.key?.id || null, jid: targetJid }
  } catch (err) {
    return {
      sent: false,
      waMessageId: null,
      error: err instanceof Error ? err.message : 'Failed to send WhatsApp message',
    }
  }
}

export async function sendLiveWhatsAppFileByUrl(
  instanceId: string,
  jid: string,
  fileUrl: string,
  fileName?: string,
  caption?: string
): Promise<{ sent: boolean; waMessageId?: string | null; jid?: string; error?: string }> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) {
    return { sent: false, waMessageId: null, error: 'WhatsApp session is not connected' }
  }
  const targetJid = normalizeWhatsAppJid(jid)
  const lower = fileUrl.toLowerCase()
  try {
    const payload = lower.match(/\.(png|jpe?g|webp|gif)(\?|$)/)
      ? { image: { url: fileUrl }, caption }
      : lower.match(/\.(mp4|mov|mkv)(\?|$)/)
        ? { video: { url: fileUrl }, caption }
        : {
            document: { url: fileUrl },
            fileName: fileName || 'document',
            mimetype: 'application/octet-stream',
            caption,
          }
    const sent = await withTimeout(
      sock.sendMessage(targetJid, payload),
      15000,
      'WhatsApp sendFileByUrl'
    )
    return { sent: true, waMessageId: sent?.key?.id || null, jid: targetJid }
  } catch (err) {
    return {
      sent: false,
      waMessageId: null,
      error: err instanceof Error ? err.message : 'Failed to send WhatsApp file',
    }
  }
}
