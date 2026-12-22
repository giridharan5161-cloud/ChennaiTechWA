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
import { isDatabaseEnabled } from '@/lib/db'
import {
  clearPostgresAuthState,
  hasPostgresAuthCreds,
  usePostgresAuthState,
} from '@/lib/baileys-pg-auth'
import {
  clearInstanceRuntimeDataFromDb,
  ensureStoreHydrated,
  persistChat,
  persistGroup,
  persistInstance,
  persistMessage,
  persistWebhookItem,
  pruneStaleGroupsInDb,
} from '@/lib/persistence'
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
  openWaiters: Array<(sock: WASocket | null) => void>
  reconnectAttempts: number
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
  __chennaiTechWaGroupSyncAt?: Map<string, number>
}

const sessions: Map<string, LiveSessionEntry> =
  globalForWa.__chennaiTechWaSessions ??
  (globalForWa.__chennaiTechWaSessions = new Map())

const groupSyncTimestamps: Map<string, number> =
  globalForWa.__chennaiTechWaGroupSyncAt ??
  (globalForWa.__chennaiTechWaGroupSyncAt = new Map())

function getSessionDir(instanceId: string): string {
  return path.join(process.cwd(), '.wa-sessions', instanceId.replace(/[^a-zA-Z0-9_-]/g, '_'))
}

async function hasSavedAuth(instanceId: string): Promise<boolean> {
  if (isDatabaseEnabled() && (await hasPostgresAuthCreds(instanceId))) {
    return true
  }
  return fs.existsSync(path.join(getSessionDir(instanceId), 'creds.json'))
}

function resolvePreferredJid(key: { remoteJid?: string | null; remoteJidAlt?: string | null }): string {
  const remoteJid = key.remoteJid || ''
  const remoteJidAlt = key.remoteJidAlt || ''
  if (remoteJid.endsWith('@lid') && remoteJidAlt.endsWith('@s.whatsapp.net')) {
    return remoteJidAlt
  }
  return remoteJid
}

function updateMockInstance(
  instanceId: string,
  patch: Partial<(typeof mockInstances)[number]>
) {
  const idx = mockInstances.findIndex((i) => i.id === instanceId)
  if (idx !== -1) {
    const updated = {
      ...mockInstances[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    }
    mockInstances[idx] = updated
    void persistInstance(updated)
  }
}

function notifyOpenWaiters(entry: LiveSessionEntry, sock: WASocket | null) {
  const list = entry.openWaiters.splice(0, entry.openWaiters.length)
  for (const resolve of list) {
    resolve(sock)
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

function removeWhere<T>(arr: T[], predicate: (item: T) => boolean): void {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (predicate(arr[i])) arr.splice(i, 1)
  }
}

async function clearInstanceRuntimeData(instanceId: string): Promise<void> {
  groupSyncTimestamps.delete(instanceId)
  removeWhere(mockGroups, (g) => g.instance_id === instanceId)
  removeWhere(mockChats, (c) => c.instance_id === instanceId)
  removeWhere(mockMessages, (m) => m.instance_id === instanceId)
  removeWhere(mockWebhookQueue, (w) => w.instance_id === instanceId)
  await clearInstanceRuntimeDataFromDb(instanceId)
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
    openWaiters: existing?.openWaiters || [],
    reconnectAttempts: existing?.reconnectAttempts || 0,
  }
  sessions.set(instanceId, entry)

  const sessionDir = getSessionDir(instanceId)
  const { state, saveCreds } = isDatabaseEnabled()
    ? await usePostgresAuthState(instanceId)
    : await (async () => {
        fs.mkdirSync(sessionDir, { recursive: true })
        return useMultiFileAuthState(sessionDir)
      })()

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
      entry.reconnectAttempts = 0

      const rawId = sock.user?.id || ''
      const phoneDigits = rawId.split(':')[0]?.split('@')[0] || ''
      const formattedPhone = phoneDigits ? `+${phoneDigits}` : null
      const waName = sock.user?.name || 'WhatsApp Connected'

      const existingInst = mockInstances.find((i) => i.id === instanceId)
      const previousPhone = existingInst?.phone_number || null
      if (previousPhone && formattedPhone && previousPhone !== formattedPhone) {
        await clearInstanceRuntimeData(instanceId)
      }

      updateMockInstance(instanceId, {
        status: 'authorized',
        qr_code: null,
        qr_expires_at: null,
        phone_number: formattedPhone,
        wa_name: waName,
        last_status_check: new Date().toISOString(),
      })

      notifyWaiters(entry, { ok: true, connected: true })
      notifyOpenWaiters(entry, sock)
      void syncLiveWhatsAppGroups(instanceId, { force: true })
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
        await clearPostgresAuthState(instanceId)
        await clearInstanceRuntimeData(instanceId)
        entry.status = 'disconnected'
        entry.qrString = null
        entry.qrDataUrl = null
        entry.qrExpiresAt = null
        entry.reconnectAttempts = 0
        updateMockInstance(instanceId, {
          status: 'unauthorized',
          qr_code: null,
          qr_expires_at: null,
          phone_number: null,
          wa_name: null,
          last_status_check: new Date().toISOString(),
        })
        notifyWaiters(entry, { ok: false, error: 'Session logged out. Click Refresh QR to pair again.' })
        notifyOpenWaiters(entry, null)
        return
      }

      entry.status = 'error'
      entry.lastError = errorMsg
      notifyWaiters(entry, {
        ok: false,
        error: `WhatsApp connection unavailable (${errorMsg}). Click Refresh QR to retry.`,
      })
      notifyOpenWaiters(entry, null)

      // Auto-reconnect transient drops if credentials exist
      if (entry.reconnectAttempts < 5 && (await hasSavedAuth(instanceId))) {
        entry.reconnectAttempts += 1
        const delayMs = Math.min(15000, entry.reconnectAttempts * 2500)
        setTimeout(() => {
          const current = sessions.get(instanceId)
          if (current === entry && current.status !== 'open') {
            void startSocket(instanceId)
          }
        }, delayMs)
      }
    }
  })

  sock.ev.on('chats.upsert', (chats) => {
    for (const c of chats) {
      if (!c.id || c.id === 'status@broadcast') continue
      const chat = upsertInstanceChat({
        instanceId,
        jid: c.id,
        name: c.name || undefined,
      })
      void persistChat(chat)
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
          void persistChat(existing)
        }
      }
    }
  })

  sock.ev.on('messaging-history.set', ({ chats, messages }) => {
    for (const c of chats) {
      if (!c.id || c.id === 'status@broadcast') continue
      const chat = upsertInstanceChat({
        instanceId,
        jid: c.id,
        name: c.name || undefined,
      })
      void persistChat(chat)
    }
    for (const msg of messages) {
      const remoteJid = resolvePreferredJid(msg.key as { remoteJid?: string | null; remoteJidAlt?: string | null })
      if (!msg.key?.id || !remoteJid || remoteJid === 'status@broadcast') continue
      const msgId = `msg-${msg.key.id}`
      if (mockMessages.some((m) => m.id === msgId)) continue
      const { type, body } = extractMessageInfo(msg as { message?: Record<string, any> | null })
      if (!body) continue
      const ts = msg.messageTimestamp
        ? new Date(Number(msg.messageTimestamp) * 1000).toISOString()
        : new Date().toISOString()
      const chat = upsertInstanceChat({
        instanceId,
        jid: remoteJid,
        name: msg.pushName || undefined,
        lastMessageId: msgId,
        updatedAt: ts,
      })
      const storedMsg = {
        id: msgId,
        instance_id: instanceId,
        chat_id: chat.id,
        type,
        direction: msg.key.fromMe ? ('outgoing' as const) : ('incoming' as const),
        status: 'delivered' as const,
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
      }
      mockMessages.push(storedMsg)
      void persistChat(chat)
      void persistMessage(storedMsg)
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const inst = mockInstances.find((i) => i.id === instanceId)
    for (const msg of messages) {
      const remoteJid = resolvePreferredJid(msg.key as { remoteJid?: string | null; remoteJidAlt?: string | null })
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
      void persistChat(chat)

      if (text && !mockMessages.some((m) => m.id === msgId)) {
        const storedMsg = {
          id: msgId,
          instance_id: instanceId,
          chat_id: chat.id,
          type,
          direction: msg.key.fromMe ? ('outgoing' as const) : ('incoming' as const),
          status: 'delivered' as const,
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
        }
        mockMessages.push(storedMsg)
        void persistMessage(storedMsg)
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
        const whItem = {
          id: `whq-${Date.now()}`,
          instance_id: instanceId,
          notification_type: payload.typeWebhook,
          payload,
          received_at: now,
          processed_at: now,
          retry_count: 0,
          status: 'done' as const,
          error_message: null,
          created_at: now,
          updated_at: now,
        }
        mockWebhookQueue.unshift(whItem)
        void persistWebhookItem(whItem)
      }
    }
  })

  return entry
}

export async function getLiveInstanceQr(
  instanceId: string,
  options: { forceRefresh?: boolean } = {}
): Promise<QrWaitResult> {
  await ensureStoreHydrated()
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
      await clearPostgresAuthState(instanceId)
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
  await clearPostgresAuthState(instanceId)
  await clearInstanceRuntimeData(instanceId)
}

export async function rebootLiveSession(instanceId: string): Promise<QrWaitResult> {
  return getLiveInstanceQr(instanceId, { forceRefresh: true })
}

async function waitForEntryOpen(entry: LiveSessionEntry, timeoutMs = 6000): Promise<WASocket | null> {
  if (entry.sock && entry.status === 'open') return entry.sock
  return new Promise<WASocket | null>((resolve) => {
    const timer = setTimeout(() => {
      const idx = entry.openWaiters.indexOf(onOpen)
      if (idx !== -1) entry.openWaiters.splice(idx, 1)
      resolve(entry.sock && entry.status === 'open' ? entry.sock : null)
    }, timeoutMs)
    const onOpen = (sock: WASocket | null) => {
      clearTimeout(timer)
      resolve(sock)
    }
    entry.openWaiters.push(onOpen)
  })
}

async function getOpenSocket(instanceId: string): Promise<WASocket | null> {
  await ensureStoreHydrated()
  let entry = sessions.get(instanceId)
  if (entry?.sock && entry.status === 'open') {
    return entry.sock
  }

  if (entry && entry.status === 'connecting') {
    return waitForEntryOpen(entry, 5000)
  }

  if (await hasSavedAuth(instanceId)) {
    entry = await startSocket(instanceId)
    return waitForEntryOpen(entry, 6000)
  }

  return null
}

export async function syncLiveWhatsAppGroups(
  instanceId: string,
  options: { force?: boolean } = {}
): Promise<Group[]> {
  const lastSync = groupSyncTimestamps.get(instanceId) || 0
  if (!options.force && Date.now() - lastSync < 60_000) {
    return mockGroups.filter((g) => g.instance_id === instanceId)
  }

  const sock = await getOpenSocket(instanceId)
  if (!sock) return []

  try {
    const metadataMap = await withTimeout(
      sock.groupFetchAllParticipating(),
      10000,
      'WhatsApp groups sync'
    )
    groupSyncTimestamps.set(instanceId, Date.now())
    const now = new Date().toISOString()
    const fetched: Group[] = []
    const activeJids = new Set<string>()

    for (const meta of Object.values(metadataMap)) {
      if (!meta?.id) continue
      activeJids.add(meta.id)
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
      void persistGroup(groupObj)

      const chat = upsertInstanceChat({
        instanceId,
        jid: meta.id,
        name: groupObj.name,
        updatedAt: now,
      })
      void persistChat(chat)

      fetched.push(groupObj)
    }

    // Prune stale groups/group chats belonging to a previous WhatsApp number or left groups
    removeWhere(
      mockGroups,
      (g) => g.instance_id === instanceId && !activeJids.has(g.jid)
    )
    removeWhere(
      mockChats,
      (c) =>
        c.instance_id === instanceId &&
        (c.is_group || c.jid.endsWith('@g.us')) &&
        !activeJids.has(c.jid)
    )
    await pruneStaleGroupsInDb(instanceId, Array.from(activeJids))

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
    void persistGroup(groupObj)
    return groupObj
  } catch {
    return null
  }
}

async function resolveTargetJid(
  sock: WASocket,
  jid: string
): Promise<{ ok: true; jid: string } | { ok: false; error: string }> {
  let targetJid = normalizeWhatsAppJid(jid)
  if (targetJid.endsWith('@s.whatsapp.net')) {
    try {
      const digits = targetJid.split('@')[0]
      const check = await withTimeout(sock.onWhatsApp(digits), 4000, 'WhatsApp number check')
      const hit = check?.[0]
      if (hit && hit.exists === false) {
        return { ok: false, error: `Number +${digits} is not registered on WhatsApp` }
      }
      if (hit?.jid) {
        targetJid = hit.jid
      }
    } catch {
      // proceed with normalized JID if onWhatsApp lookup times out
    }
  }
  return { ok: true, jid: targetJid }
}

function resolveMediaKind(
  mimeType?: string | null,
  fileName?: string | null,
  url?: string | null
): 'image' | 'video' | 'audio' | 'document' {
  const mime = (mimeType || '').toLowerCase()
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'

  const ref = `${fileName || ''} ${url || ''}`.toLowerCase()
  if (/\.(png|jpe?g|webp|gif|bmp)(\?|$|\s)/.test(ref)) return 'image'
  if (/\.(mp4|mov|mkv|webm|3gp)(\?|$|\s)/.test(ref)) return 'video'
  if (/\.(mp3|ogg|wav|m4a|opus)(\?|$|\s)/.test(ref)) return 'audio'
  return 'document'
}

function guessMimeType(kind: 'image' | 'video' | 'audio' | 'document', fileName?: string | null): string {
  const lower = (fileName || '').toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.mp4')) return 'video/mp4'
  if (lower.endsWith('.pdf')) return 'application/pdf'
  if (kind === 'image') return 'image/jpeg'
  if (kind === 'video') return 'video/mp4'
  if (kind === 'audio') return 'audio/ogg; codecs=opus'
  return 'application/octet-stream'
}

export async function sendLiveWhatsAppMessage(
  instanceId: string,
  jid: string,
  text: string
): Promise<{ sent: boolean; waMessageId?: string | null; jid?: string; error?: string }> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) {
    return { sent: false, waMessageId: null, error: 'WhatsApp session is not connected. Re-scan QR or wait for reconnect.' }
  }
  const target = await resolveTargetJid(sock, jid)
  if (!target.ok) {
    return { sent: false, waMessageId: null, error: target.error }
  }
  try {
    const sent = await withTimeout(
      sock.sendMessage(target.jid, { text }),
      12000,
      'WhatsApp sendMessage'
    )
    return { sent: true, waMessageId: sent?.key?.id || null, jid: target.jid }
  } catch (err) {
    return {
      sent: false,
      waMessageId: null,
      error: err instanceof Error ? err.message : 'Failed to send WhatsApp message',
    }
  }
}

export async function sendLiveWhatsAppMediaBuffer(
  instanceId: string,
  jid: string,
  buffer: Buffer,
  options: {
    mimeType?: string | null
    fileName?: string | null
    caption?: string | null
    type?: string | null
  } = {}
): Promise<{ sent: boolean; waMessageId?: string | null; jid?: string; mediaType?: 'image' | 'video' | 'audio' | 'document'; error?: string }> {
  const sock = await getOpenSocket(instanceId)
  if (!sock) {
    return { sent: false, waMessageId: null, error: 'WhatsApp session is not connected. Re-scan QR or wait for reconnect.' }
  }
  const target = await resolveTargetJid(sock, jid)
  if (!target.ok) {
    return { sent: false, waMessageId: null, error: target.error }
  }

  const explicitType = options.type === 'image' || options.type === 'video' || options.type === 'audio' || options.type === 'document'
    ? options.type
    : null
  const kind = explicitType || resolveMediaKind(options.mimeType, options.fileName)
  const mimetype = (options.mimeType && options.mimeType.trim()) || guessMimeType(kind, options.fileName)
  const caption = options.caption?.trim() ? options.caption.trim() : undefined
  const fileName = options.fileName?.trim() || (kind === 'image' ? 'image.jpg' : 'document')

  const payload =
    kind === 'image'
      ? { image: buffer, mimetype, ...(caption ? { caption } : {}) }
      : kind === 'video'
        ? { video: buffer, mimetype, ...(caption ? { caption } : {}) }
        : kind === 'audio'
          ? { audio: buffer, mimetype }
          : { document: buffer, fileName, mimetype, ...(caption ? { caption } : {}) }

  try {
    const sent = await withTimeout(
      sock.sendMessage(target.jid, payload),
      25000,
      'WhatsApp media send'
    )
    return { sent: true, waMessageId: sent?.key?.id || null, jid: target.jid, mediaType: kind }
  } catch (err) {
    return {
      sent: false,
      waMessageId: null,
      mediaType: kind,
      error: err instanceof Error ? err.message : 'Failed to send WhatsApp attachment',
    }
  }
}

export async function sendLiveWhatsAppFileByUrl(
  instanceId: string,
  jid: string,
  fileUrl: string,
  fileName?: string,
  caption?: string
): Promise<{ sent: boolean; waMessageId?: string | null; jid?: string; mediaType?: 'image' | 'video' | 'audio' | 'document'; error?: string }> {
  let fetchedBuffer: Buffer | null = null
  let contentType: string | null = null

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const res = await fetch(fileUrl, { signal: controller.signal })
      if (!res.ok) {
        return {
          sent: false,
          waMessageId: null,
          error: `Failed to download media URL (HTTP ${res.status})`,
        }
      }
      contentType = res.headers.get('content-type')?.split(';')[0]?.trim() || null
      fetchedBuffer = Buffer.from(await res.arrayBuffer())
    } finally {
      clearTimeout(timer)
    }
  } catch (err) {
    return {
      sent: false,
      waMessageId: null,
      error: err instanceof Error ? `Could not fetch media URL: ${err.message}` : 'Could not fetch media URL',
    }
  }

  const resolvedKind = resolveMediaKind(contentType, fileName, fileUrl)
  return sendLiveWhatsAppMediaBuffer(instanceId, jid, fetchedBuffer, {
    mimeType: contentType,
    fileName: fileName || fileUrl.split('?')[0].split('/').pop() || undefined,
    caption,
    type: resolvedKind,
  })
}
