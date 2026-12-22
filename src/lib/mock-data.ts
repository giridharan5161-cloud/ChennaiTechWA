import {
  User,
  Tariff,
  Instance,
  Chat,
  Message,
  Group,
  WebhookQueueItem,
  OutgoingQueueItem,
  Invoice,
  Subscription,
  UsageMeter,
} from '@/types'
import { generateQrSvgDataUrl } from '@/lib/qr'

export const mockTariffs: Tariff[] = [
  {
    id: 'tariff-unlimited',
    code: 'unlimited',
    name: 'Unlimited',
    description: 'All features included — unlimited instances, messages, chats, and webhooks',
    price_monthly_cents: 0,
    price_yearly_cents: 0,
    currency: 'USD',
    limits: { messages: -1, chats: -1, whatsapp_checks: -1, statuses: -1, calls: -1, file_size_mb: 100, instances: -1 },
    features: { webhook: true, api_mgmt: true, whitelabel: true, dedicated_server: true, partner_dashboard: true },
    is_partner_only: false,
    is_active: true,
    sort_order: 1,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
]

export function generateMockQrDataUrl(seed: string): string {
  return generateQrSvgDataUrl(`waapi://pair?ref=${encodeURIComponent(seed)}&ts=${Date.now()}`)
}

const defaultAdminEmail = process.env.ADMIN_EMAIL || 'admin@chennaitechwa.local'
const defaultAdminPassword = process.env.ADMIN_PASSWORD || ''
const defaultAdminName = process.env.ADMIN_NAME || 'ChennaiTechWA'
const defaultAdminPartnerId = process.env.ADMIN_PARTNER_ID || 'CTWA-PARTNER-001'

export const mockUser: User = {
  id: 'user-1',
  email: defaultAdminEmail,
  name: defaultAdminName,
  avatar_url: '/ChennaiTechLogo.jpeg',
  timezone: 'Asia/Kolkata',
  language: 'en',
  theme: 'system',
  role: 'super_admin',
  is_primary_admin: true,
  is_partner: true,
  partner_id: defaultAdminPartnerId,
  partner_key: 'pk_live_ctwa_001',
  two_fa_enabled: false,
  email_verified: true,
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z',
}

const initialUsers: Array<User & { password: string }> = [
  { ...mockUser, password: defaultAdminPassword },
]

export interface MockPartnerClientEntry {
  id: string
  name: string
  email: string
  instance_id: string
  instance_name: string
  tariff_id: string
  revenue_share_pct: number
  created_at: string
  revenue_this_month: number
}

const initialPartnerClientsList: MockPartnerClientEntry[] = [
  {
    id: 'client-1',
    name: 'Acme Corp',
    email: 'billing@acme.com',
    instance_id: 'inst-101',
    instance_name: 'Acme WhatsApp',
    tariff_id: 'tariff-unlimited',
    revenue_share_pct: 0,
    created_at: '2024-02-15T10:00:00Z',
    revenue_this_month: 0,
  },
  {
    id: 'client-2',
    name: 'Beta Inc',
    email: 'admin@beta.io',
    instance_id: 'inst-102',
    instance_name: 'Beta Support',
    tariff_id: 'tariff-unlimited',
    revenue_share_pct: 0,
    created_at: '2024-03-20T14:00:00Z',
    revenue_this_month: 0,
  },
  {
    id: 'client-3',
    name: 'Gamma LLC',
    email: 'ops@gamma.co',
    instance_id: 'inst-103',
    instance_name: 'Gamma Marketing',
    tariff_id: 'tariff-unlimited',
    revenue_share_pct: 0,
    created_at: '2024-04-10T09:00:00Z',
    revenue_this_month: 0,
  },
]

export const DEMO_INSTANCE_IDS = new Set(['inst-1', 'inst-2', 'inst-3'])

const initialInstances: Instance[] = []

const initialChats: Chat[] = []

const initialMessages: Message[] = []

const initialGroups: Group[] = []

const initialWebhookQueue: WebhookQueueItem[] = []

const initialOutgoingQueue: OutgoingQueueItem[] = []

export const mockInvoices: Invoice[] = [
  {
    id: 'inv-1',
    user_id: 'user-1',
    instance_id: 'inst-1',
    tariff_id: 'tariff-unlimited',
    stripe_invoice_id: null,
    stripe_subscription_id: null,
    amount_cents: 0,
    currency: 'USD',
    status: 'paid',
    period_start: '2024-11-01T00:00:00Z',
    period_end: '2024-12-01T00:00:00Z',
    paid_at: '2024-11-01T10:00:00Z',
    payment_method: 'unlimited',
    metadata: {},
    created_at: '2024-11-01T10:00:00Z',
    updated_at: '2024-11-01T10:00:00Z',
  },
]

const initialSubscriptions: Subscription[] = [
  {
    id: 'sub-1',
    user_id: 'user-1',
    instance_id: 'inst-1',
    tariff_id: 'tariff-unlimited',
    stripe_customer_id: 'free_unlimited',
    stripe_subscription_id: 'sub_unlimited_1',
    stripe_price_id: 'price_unlimited',
    status: 'active',
    interval: 'month',
    current_period_start: '2024-12-01T00:00:00Z',
    current_period_end: '2099-12-31T00:00:00Z',
    cancel_at_period_end: false,
    canceled_at: null,
    trial_start: null,
    trial_end: null,
    metadata: {},
    created_at: '2024-01-15T10:30:00Z',
    updated_at: '2024-12-01T00:00:00Z',
  },
]

export const mockUsageMeters: UsageMeter[] = [
  {
    id: 'um-1',
    instance_id: 'inst-1',
    date: new Date().toISOString().split('T')[0],
    messages_sent: 45,
    messages_received: 38,
    chats_active: 3,
    whatsapp_checks: 12,
    statuses_sent: 83,
    calls_incoming: 0,
    calls_outgoing: 0,
    media_uploaded_bytes: 1048576,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'um-2',
    instance_id: 'inst-3',
    date: new Date().toISOString().split('T')[0],
    messages_sent: 1200,
    messages_received: 950,
    chats_active: 12,
    whatsapp_checks: 45,
    statuses_sent: 2150,
    calls_incoming: 3,
    calls_outgoing: 2,
    media_uploaded_bytes: 52428800,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

type WaapiMockStore = {
  users: Array<User & { password: string }>
  partnerClientsList: MockPartnerClientEntry[]
  instances: Instance[]
  chats: Chat[]
  messages: Message[]
  groups: Group[]
  webhookQueue: WebhookQueueItem[]
  outgoingQueue: OutgoingQueueItem[]
  subscriptions: Subscription[]
}

const globalForMock = globalThis as typeof globalThis & { __chennaiTechWaStoreV4?: WaapiMockStore }

const store: WaapiMockStore =
  globalForMock.__chennaiTechWaStoreV4 ??
  (globalForMock.__chennaiTechWaStoreV4 = {
    users: initialUsers,
    partnerClientsList: initialPartnerClientsList,
    instances: initialInstances,
    chats: initialChats,
    messages: initialMessages,
    groups: initialGroups,
    webhookQueue: initialWebhookQueue,
    outgoingQueue: initialOutgoingQueue,
    subscriptions: initialSubscriptions,
  })

if (!store.chats) {
  store.chats = initialChats
}

export const mockUsers = store.users
export const mockPartnerClientsList = store.partnerClientsList
export const mockInstances = store.instances
export const mockChats = store.chats
export const mockMessages = store.messages
export const mockGroups = store.groups
export const mockWebhookQueue = store.webhookQueue
export const mockOutgoingQueue = store.outgoingQueue
export const mockSubscriptions = store.subscriptions

export function normalizeWhatsAppJid(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return trimmed
  if (trimmed.includes('@c.us')) {
    return trimmed.replace(/@c\.us$/i, '@s.whatsapp.net')
  }
  if (trimmed.includes('@')) return trimmed
  const digits = trimmed.replace(/\D/g, '')
  return digits ? `${digits}@s.whatsapp.net` : trimmed
}

export function upsertInstanceChat(params: {
  instanceId: string
  jid: string
  name?: string | null
  lastMessageId?: string | null
  incrementUnread?: boolean
  updatedAt?: string
}): Chat {
  const normalizedJid = normalizeWhatsAppJid(params.jid)
  const isGroup = normalizedJid.endsWith('@g.us')
  const now = params.updatedAt || new Date().toISOString()

  const existing = mockChats.find(
    (c) =>
      c.instance_id === params.instanceId &&
      (c.id === params.jid ||
        c.jid === params.jid ||
        c.id === normalizedJid ||
        c.jid === normalizedJid)
  )

  if (existing) {
    if (params.name && (!existing.name || existing.name === existing.jid || existing.name.startsWith('+'))) {
      existing.name = params.name
    }
    if (params.lastMessageId) {
      existing.last_message_id = params.lastMessageId
    }
    if (params.incrementUnread) {
      existing.unread_count = (existing.unread_count || 0) + 1
    }
    existing.updated_at = now
    return existing
  }

  const displayName =
    params.name?.trim() ||
    (isGroup ? normalizedJid.split('@')[0] : `+${normalizedJid.split('@')[0]}`)

  const chat: Chat = {
    id: normalizedJid,
    instance_id: params.instanceId,
    jid: normalizedJid,
    name: displayName,
    is_group: isGroup,
    last_message_id: params.lastMessageId || null,
    unread_count: params.incrementUnread ? 1 : 0,
    archived: false,
    pinned: false,
    created_at: now,
    updated_at: now,
  }
  mockChats.unshift(chat)
  return chat
}

export function getInstanceById(id: string): Instance | undefined {
  return mockInstances.find((i) => i.id === id)
}

export function getInstancesByUser(userId: string): Instance[] {
  return mockInstances.filter((i) => i.user_id === userId)
}

export function getChatsByInstance(instanceId: string): Chat[] {
  return mockChats.filter((c) => c.instance_id === instanceId)
}

export function getMessagesByChat(chatId: string): Message[] {
  return mockMessages.filter((m) => m.chat_id === chatId).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
}

export function getGroupsByInstance(instanceId: string): Group[] {
  return mockGroups.filter((g) => g.instance_id === instanceId)
}

export function getWebhookQueueByInstance(instanceId: string): WebhookQueueItem[] {
  return mockWebhookQueue.filter((w) => w.instance_id === instanceId).sort((a, b) => new Date(b.received_at).getTime() - new Date(a.received_at).getTime())
}

export function getOutgoingQueueByInstance(instanceId: string): OutgoingQueueItem[] {
  return mockOutgoingQueue.filter((o) => o.instance_id === instanceId).sort((a, b) => new Date(b.queued_at).getTime() - new Date(a.queued_at).getTime())
}

export function getInvoicesByUser(userId: string): Invoice[] {
  return mockInvoices.filter((i) => i.user_id === userId).sort((a, b) => new Date(b.period_start).getTime() - new Date(a.period_start).getTime())
}

export function getSubscriptionByInstance(instanceId: string): Subscription | undefined {
  return mockSubscriptions.find((s) => s.instance_id === instanceId)
}

export function getUsageByInstance(instanceId: string, date?: string): UsageMeter | undefined {
  const targetDate = date || new Date().toISOString().split('T')[0]
  return mockUsageMeters.find((u) => u.instance_id === instanceId && u.date === targetDate)
}