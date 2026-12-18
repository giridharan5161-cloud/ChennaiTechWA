export type InstanceStatus = 'unauthorized' | 'connecting' | 'authorized' | 'blocked' | 'suspended'

export type WebhookType = 'http' | 'websocket' | 'none'

export type MessageMarking = 'read' | 'unread' | 'none'

export type MessageDirection = 'incoming' | 'outgoing'

export type MessageStatus = 'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed'

export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'document'
  | 'audio'
  | 'sticker'
  | 'location'
  | 'contact'
  | 'buttons'
  | 'list'
  | 'poll'
  | 'reaction'
  | 'extended_text'
  | 'quoted'
  | 'template'
  | 'order'
  | 'product'

export type QueueStatus = 'pending' | 'processing' | 'done' | 'failed'

export type TariffCode = 'unlimited'

export type InvoiceStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'incomplete' | 'incomplete_expired'

export type AdminRole = 'super_admin' | 'admin'

export interface User {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  timezone: string
  language: string
  theme: 'light' | 'dark' | 'system'
  role?: AdminRole
  is_primary_admin?: boolean
  is_partner: boolean
  partner_id?: string | null
  partner_key: string | null
  two_fa_enabled: boolean
  email_verified: boolean
  created_at: string
  updated_at: string
}

export interface Tariff {
  id: string
  code: TariffCode
  name: string
  description: string | null
  price_monthly_cents: number
  price_yearly_cents: number
  currency: string
  limits: {
    messages: number
    chats: number
    whatsapp_checks: number
    statuses: number
    calls: number
    file_size_mb: number
    instances: number
  }
  features: {
    webhook: boolean
    api_mgmt: boolean
    whitelabel: boolean
    dedicated_server: boolean
    partner_dashboard: boolean
  }
  is_partner_only: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Instance {
  id: string
  user_id: string
  partner_id: string | null
  name: string
  token: string
  id_instance: string
  status: InstanceStatus
  tariff_id: string
  webhook_url: string | null
  webhook_type: WebhookType
  webhook_secret: string | null
  marking: MessageMarking
  proxy: string | null
  phone_number: string | null
  wa_name: string | null
  wa_avatar_url: string | null
  qr_code: string | null
  qr_expires_at: string | null
  expires_at: string | null
  waapi_created_at: string | null
  last_status_check: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
  tariff?: Tariff
}

export interface Chat {
  id: string
  instance_id: string
  jid: string
  name: string | null
  is_group: boolean
  last_message_id: string | null
  unread_count: number
  archived: boolean
  pinned: boolean
  created_at: string
  updated_at: string
  last_message?: Message
}

export interface Message {
  id: string
  instance_id: string
  chat_id: string
  type: MessageType
  direction: MessageDirection
  status: MessageStatus
  content: Record<string, unknown>
  timestamp: string
  message_id_wa: string | null
  quoted_message_id: string | null
  media_url: string | null
  media_size: number | null
  media_mime_type: string | null
  error_message: string | null
  is_from_me: boolean
  created_at: string
  updated_at: string
  chat?: Chat
}

export interface Group {
  id: string
  instance_id: string
  jid: string
  name: string
  description: string | null
  owner_jid: string
  participants: Array<{ jid: string; name: string; is_admin: boolean }>
  admins: string[]
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface WebhookQueueItem {
  id: string
  instance_id: string
  notification_type: string
  payload: Record<string, unknown>
  received_at: string
  processed_at: string | null
  retry_count: number
  status: QueueStatus
  error_message: string | null
  created_at: string
  updated_at: string
}

export interface OutgoingQueueItem {
  id: string
  instance_id: string
  chat_id: string
  idempotency_key: string
  message_type: MessageType
  payload: Record<string, unknown>
  queued_at: string
  sent_at: string | null
  attempts: number
  status: QueueStatus
  error_message: string | null
  waapi_message_id: string | null
  created_at: string
  updated_at: string
}

export interface Invoice {
  id: string
  user_id: string
  instance_id: string | null
  tariff_id: string
  stripe_invoice_id: string | null
  stripe_subscription_id: string | null
  amount_cents: number
  currency: string
  status: InvoiceStatus
  period_start: string
  period_end: string
  paid_at: string | null
  payment_method: string | null
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  user_id: string
  instance_id: string
  tariff_id: string
  stripe_customer_id: string
  stripe_subscription_id: string
  stripe_price_id: string
  status: SubscriptionStatus
  interval: 'month' | 'year'
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  canceled_at: string | null
  trial_start: string | null
  trial_end: string | null
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface PartnerClient {
  id: string
  partner_id: string
  client_user_id: string
  instance_id: string
  revenue_share_pct: number
  created_at: string
}

export interface AuditLog {
  id: string
  user_id: string | null
  instance_id: string | null
  action: string
  metadata: Record<string, unknown>
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

export interface UsageMeter {
  id: string
  instance_id: string
  date: string
  messages_sent: number
  messages_received: number
  chats_active: number
  whatsapp_checks: number
  statuses_sent: number
  calls_incoming: number
  calls_outgoing: number
  media_uploaded_bytes: number
  created_at: string
  updated_at: string
}

export interface InstanceWithTariff extends Instance {
  tariff_code: string
  tariff_name: string
  tariff_limits: Tariff['limits']
  tariff_features: Tariff['features']
}