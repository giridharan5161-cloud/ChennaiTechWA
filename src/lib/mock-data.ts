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

const initialInstances: Instance[] = [
  {
    id: 'inst-1',
    user_id: 'user-1',
    partner_id: null,
    name: 'Main Business',
    token: 'tok_abc123def456',
    id_instance: '110123456789',
    status: 'authorized',
    tariff_id: 'tariff-unlimited',
    webhook_url: '/api/webhooks/waapi/inst-1',
    webhook_type: 'http',
    webhook_secret: 'whsec_xyz789',
    marking: 'unread',
    proxy: null,
    phone_number: '+15551234567',
    wa_name: 'Acme Corp',
    wa_avatar_url: null,
    qr_code: null,
    qr_expires_at: null,
    expires_at: null,
    waapi_created_at: '2024-01-15T10:30:00Z',
    last_status_check: new Date().toISOString(),
    last_message_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    created_at: '2024-01-15T10:30:00Z',
    updated_at: new Date().toISOString(),
    tariff: mockTariffs[0],
  },
  {
    id: 'inst-2',
    user_id: 'user-1',
    partner_id: null,
    name: 'Support Bot',
    token: 'tok_def456ghi789',
    id_instance: '110987654321',
    status: 'unauthorized',
    tariff_id: 'tariff-unlimited',
    webhook_url: '/api/webhooks/waapi/inst-2',
    webhook_type: 'http',
    webhook_secret: 'whsec_sup456',
    marking: 'none',
    proxy: null,
    phone_number: null,
    wa_name: null,
    wa_avatar_url: null,
    qr_code: null,
    qr_expires_at: null,
    expires_at: null,
    waapi_created_at: '2024-01-20T14:00:00Z',
    last_status_check: new Date().toISOString(),
    last_message_at: null,
    created_at: '2024-01-20T14:00:00Z',
    updated_at: new Date().toISOString(),
    tariff: mockTariffs[0],
  },
  {
    id: 'inst-3',
    user_id: 'user-1',
    partner_id: null,
    name: 'Marketing Campaigns',
    token: 'tok_ghi789jkl012',
    id_instance: '110555555555',
    status: 'connecting',
    tariff_id: 'tariff-unlimited',
    webhook_url: '/api/webhooks/waapi/inst-3',
    webhook_type: 'websocket',
    webhook_secret: 'whsec_abc123',
    marking: 'read',
    proxy: 'http://proxy.example.com:8080',
    phone_number: '+15559876543',
    wa_name: 'Acme Marketing',
    wa_avatar_url: null,
    qr_code: null,
    qr_expires_at: null,
    expires_at: null,
    waapi_created_at: '2024-02-01T09:00:00Z',
    last_status_check: new Date().toISOString(),
    last_message_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    created_at: '2024-02-01T09:00:00Z',
    updated_at: new Date().toISOString(),
    tariff: mockTariffs[0],
  },
]

const initialChats: Chat[] = [
  {
    id: 'chat-1',
    instance_id: 'inst-1',
    jid: '15551234567@c.us',
    name: 'John Doe',
    is_group: false,
    last_message_id: 'msg-3',
    unread_count: 2,
    archived: false,
    pinned: true,
    created_at: '2024-01-16T09:00:00Z',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'chat-2',
    instance_id: 'inst-1',
    jid: '15552345678@c.us',
    name: 'Jane Smith',
    is_group: false,
    last_message_id: 'msg-5',
    unread_count: 0,
    archived: false,
    pinned: false,
    created_at: '2024-01-17T10:00:00Z',
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'chat-3',
    instance_id: 'inst-1',
    jid: '123456789-987654321@g.us',
    name: 'Project Team',
    is_group: true,
    last_message_id: 'msg-7',
    unread_count: 5,
    archived: false,
    pinned: false,
    created_at: '2024-01-18T11:00:00Z',
    updated_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
  {
    id: 'chat-4',
    instance_id: 'inst-1',
    jid: '15553456789@c.us',
    name: 'Bob Wilson',
    is_group: false,
    last_message_id: 'msg-9',
    unread_count: 0,
    archived: true,
    pinned: false,
    created_at: '2024-01-19T12:00:00Z',
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
]

const initialMessages: Message[] = [
  {
    id: 'msg-1',
    instance_id: 'inst-1',
    chat_id: 'chat-1',
    type: 'text',
    direction: 'incoming',
    status: 'read',
    content: { body: 'Hi there! Interested in your services.' },
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7H8',
    quoted_message_id: null,
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 'msg-2',
    instance_id: 'inst-1',
    chat_id: 'chat-1',
    type: 'text',
    direction: 'outgoing',
    status: 'delivered',
    content: { body: 'Hello! Thanks for reaching out. How can I help you today?' },
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2 + 1000 * 60).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7H9',
    quoted_message_id: 'msg-1',
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2 + 1000 * 60).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2 + 1000 * 60).toISOString(),
  },
  {
    id: 'msg-3',
    instance_id: 'inst-1',
    chat_id: 'chat-1',
    type: 'text',
    direction: 'incoming',
    status: 'delivered',
    content: { body: 'I\'d like to know more about your pricing.' },
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7I0',
    quoted_message_id: null,
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: false,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: 'msg-4',
    instance_id: 'inst-1',
    chat_id: 'chat-2',
    type: 'image',
    direction: 'incoming',
    status: 'read',
    content: { body: '', caption: 'Here\'s the screenshot you asked for' },
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7I1',
    quoted_message_id: null,
    media_url: 'https://picsum.photos/800/600',
    media_size: 245760,
    media_mime_type: 'image/jpeg',
    error_message: null,
    is_from_me: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'msg-5',
    instance_id: 'inst-1',
    chat_id: 'chat-2',
    type: 'text',
    direction: 'outgoing',
    status: 'read',
    content: { body: 'Perfect, thanks for sending that over!' },
    timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7I2',
    quoted_message_id: 'msg-4',
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: true,
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: 'msg-6',
    instance_id: 'inst-1',
    chat_id: 'chat-3',
    type: 'text',
    direction: 'incoming',
    status: 'read',
    content: { body: 'Meeting at 3pm today?' },
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7I3',
    quoted_message_id: null,
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: false,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: 'msg-7',
    instance_id: 'inst-1',
    chat_id: 'chat-3',
    type: 'text',
    direction: 'outgoing',
    status: 'sent',
    content: { body: 'Yes, 3pm works. See you there!' },
    timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    message_id_wa: '3EB0A1B2C3D4E5F6G7I4',
    quoted_message_id: 'msg-6',
    media_url: null,
    media_size: null,
    media_mime_type: null,
    error_message: null,
    is_from_me: true,
    created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
]

const initialGroups: Group[] = [
  {
    id: 'group-1',
    instance_id: 'inst-1',
    jid: '123456789-987654321@g.us',
    name: 'Project Team',
    description: 'Main project discussion group',
    owner_jid: '15551234567@c.us',
    participants: [
      { jid: '15551234567@c.us', name: 'Alex Morgan', is_admin: true },
      { jid: '15552345678@c.us', name: 'Jane Smith', is_admin: true },
      { jid: '15553456789@c.us', name: 'Bob Wilson', is_admin: false },
      { jid: '15554567890@c.us', name: 'Carol Brown', is_admin: false },
    ],
    admins: ['15551234567@c.us', '15552345678@c.us'],
    avatar_url: null,
    created_at: '2024-01-18T11:00:00Z',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'group-2',
    instance_id: 'inst-1',
    jid: '123456789-111222333@g.us',
    name: 'Support Channel',
    description: 'Customer support escalations',
    owner_jid: '15551234567@c.us',
    participants: [
      { jid: '15551234567@c.us', name: 'Alex Morgan', is_admin: true },
      { jid: '15555555555@c.us', name: 'Support Bot', is_admin: false },
    ],
    admins: ['15551234567@c.us'],
    avatar_url: null,
    created_at: '2024-02-01T10:00:00Z',
    updated_at: new Date().toISOString(),
  },
]

const initialWebhookQueue: WebhookQueueItem[] = [
  {
    id: 'whq-1',
    instance_id: 'inst-1',
    notification_type: 'incomingMessageReceived',
    payload: { type: 'text', chatId: '15551234567@c.us', body: 'New message' },
    received_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    processed_at: new Date(Date.now() - 1000 * 60 * 10 + 1000).toISOString(),
    retry_count: 0,
    status: 'done',
    error_message: null,
    created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 10 + 1000).toISOString(),
  },
  {
    id: 'whq-2',
    instance_id: 'inst-1',
    notification_type: 'outgoingMessageStatus',
    payload: { messageId: '3EB0A1B2C3D4E5F6G7H9', status: 'delivered' },
    received_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    processed_at: new Date(Date.now() - 1000 * 60 * 5 + 500).toISOString(),
    retry_count: 0,
    status: 'done',
    error_message: null,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 5 + 500).toISOString(),
  },
  {
    id: 'whq-3',
    instance_id: 'inst-1',
    notification_type: 'incomingMessageReceived',
    payload: { type: 'image', chatId: '15552345678@c.us', caption: 'Photo' },
    received_at: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    processed_at: null,
    retry_count: 2,
    status: 'failed',
    error_message: 'Target URL returned 500',
    created_at: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
  },
]

const initialOutgoingQueue: OutgoingQueueItem[] = [
  {
    id: 'oq-1',
    instance_id: 'inst-1',
    chat_id: 'chat-1',
    idempotency_key: 'idem_abc123',
    message_type: 'text',
    payload: { body: 'Follow-up message' },
    queued_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    sent_at: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
    attempts: 1,
    status: 'done',
    error_message: null,
    waapi_message_id: '3EB0A1B2C3D4E5F6G7I5',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
  },
  {
    id: 'oq-2',
    instance_id: 'inst-1',
    chat_id: 'chat-2',
    idempotency_key: 'idem_def456',
    message_type: 'document',
    payload: { caption: 'Invoice.pdf', url: 'https://example.com/invoice.pdf' },
    queued_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    sent_at: null,
    attempts: 3,
    status: 'failed',
    error_message: 'Rate limit exceeded',
    waapi_message_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
  },
]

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