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
import { mockInstances, mockMessages, mockWebhookQueue } from '@/lib/mock-data'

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
  const idx = mockInstances.findIndex((i) => i.id === instanceId)
  if (idx !== -1) {
    mockInstances[idx] = {
      ...mockInstances[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    }
  }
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
    const latest = await fetchLatestBaileysVersion()
    if (latest?.version) version = latest.version
  } catch {
    // fallback version when offline or fetch fails
  }

  const sock = makeWASocket({
    version,
    auth: state,
    browser: Browsers.ubuntu('ChennaiTechWA'),
    logger: silentLogger as never,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    qrTimeout: 30000,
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

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const inst = mockInstances.find((i) => i.id === instanceId)
    for (const msg of messages) {
      if (!msg.key?.id) continue
      const text =
        msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        ''
      const now = new Date().toISOString()
      if (text) {
        mockMessages.push({
          id: `msg-${msg.key.id}`,
          instance_id: instanceId,
          chat_id: msg.key.remoteJid || 'unknown',
          type: 'text',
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
          chatId: msg.key.remoteJid,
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

export async function sendLiveWhatsAppMessage(
  instanceId: string,
  jid: string,
  text: string
): Promise<{ sent: boolean; waMessageId?: string | null }> {
  const entry = sessions.get(instanceId)
  if (!entry?.sock || entry.status !== 'open') {
    return { sent: false, waMessageId: null }
  }
  try {
    const sent = await entry.sock.sendMessage(jid, { text })
    return { sent: true, waMessageId: sent?.key?.id || null }
  } catch {
    return { sent: false, waMessageId: null }
  }
}
