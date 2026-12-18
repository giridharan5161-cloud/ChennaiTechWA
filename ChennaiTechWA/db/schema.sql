-- WhatsApp Gateway Console Schema
-- Postgres on Neon, managed by Drizzle ORM
-- RLS policies for Supabase Auth integration

-- Enable required extensions
create extension if not exists "pgcrypto";      -- gen_random_uuid()
create extension if not exists "pg_trgm";       -- trigram search
create extension if not exists "btree_gin";     -- GIN indexes on scalar types

-- ============================================
-- Enums
-- ============================================

create type instance_status as enum (
  'unauthorized', 'connecting', 'authorized', 'blocked', 'suspended'
);

create type webhook_type as enum (
  'http', 'websocket', 'none'
);

create type message_marking as enum (
  'read', 'unread', 'none'
);

create type message_direction as enum (
  'incoming', 'outgoing'
);

create type message_status as enum (
  'queued', 'sending', 'sent', 'delivered', 'read', 'failed'
);

create type message_type as enum (
  'text', 'image', 'video', 'document', 'audio', 'sticker',
  'location', 'contact', 'buttons', 'list', 'poll', 'reaction',
  'extended_text', 'quoted', 'template', 'order', 'product'
);

create type queue_status as enum (
  'pending', 'processing', 'done', 'failed'
);

create type tariff_code as enum (
  'developer', 'business', 'ultra', 'boost', 'partner', 'partner_ultra'
);

create type invoice_status as enum (
  'pending', 'paid', 'failed', 'refunded'
);

create type subscription_status as enum (
  'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired'
);

-- ============================================
-- Core tables
-- ============================================

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text,                    -- null for OAuth-only users
  name text,
  avatar_url text,
  timezone text default 'UTC',
  language text default 'en',
  theme text default 'system',           -- 'light' | 'dark' | 'system'
  is_partner boolean not null default false,
  partner_key text unique,               -- for partner API auth
  two_fa_enabled boolean not null default false,
  two_fa_secret text,                    -- encrypted TOTP secret
  two_fa_backup_codes text[],            -- encrypted backup codes
  email_verified boolean not null default false,
  email_verification_token text,
  password_reset_token text,
  password_reset_expires timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on users (email);
create index on users (partner_key) where partner_key is not null;

create table tariffs (
  id uuid primary key default gen_random_uuid(),
  code tariff_code not null unique,
  name text not null,
  description text,
  price_monthly_cents integer not null,
  price_yearly_cents integer not null,
  currency text not null default 'USD',
  limits jsonb not null default '{}',    -- {messages, chats, whatsapp_checks, statuses, calls, file_size_mb, instances}
  features jsonb not null default '{}',  -- {webhook, api_mgmt, whitelabel, dedicated_server, partner_dashboard}
  is_partner_only boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Default tariffs (matching WAapi pricing)
insert into tariffs (code, name, price_monthly_cents, price_yearly_cents, limits, features, is_partner_only, sort_order) values
  ('developer', 'Developer', 0, 0,
   '{"messages": 1000, "chats": 3, "whatsapp_checks": 100, "statuses": 10, "calls": 3, "file_size_mb": 100, "instances": 1}',
   '{"webhook": true, "api_mgmt": false, "whitelabel": false, "dedicated_server": false, "partner_dashboard": false}',
   false, 1),
  ('business', 'Business', 690, 6900,
   '{"messages": -1, "chats": -1, "whatsapp_checks": 30000, "statuses": 100, "calls": 10, "file_size_mb": 100, "instances": 5}',
   '{"webhook": true, "api_mgmt": false, "whitelabel": false, "dedicated_server": false, "partner_dashboard": false}',
   false, 2),
  ('ultra', 'Ultra', 1982, 19820,
   '{"messages": -1, "chats": -1, "whatsapp_checks": -1, "statuses": -1, "calls": -1, "file_size_mb": 100, "instances": 20}',
   '{"webhook": true, "api_mgmt": true, "whitelabel": false, "dedicated_server": false, "partner_dashboard": false}',
   false, 3),
  ('boost', 'Boost', 4990, 49900,
   '{"messages": -1, "chats": -1, "whatsapp_checks": -1, "statuses": -1, "calls": -1, "file_size_mb": 100, "instances": 50}',
   '{"webhook": true, "api_mgmt": true, "whitelabel": true, "dedicated_server": true, "partner_dashboard": false}',
   false, 4),
  ('partner', 'Partner', 690, 6900,
   '{"messages": -1, "chats": -1, "whatsapp_checks": -1, "statuses": -1, "calls": -1, "file_size_mb": 100, "instances": 100}',
   '{"webhook": true, "api_mgmt": true, "whitelabel": false, "dedicated_server": false, "partner_dashboard": true}',
   true, 5),
  ('partner_ultra', 'Partner Ultra', 1982, 19820,
   '{"messages": -1, "chats": -1, "whatsapp_checks": -1, "statuses": -1, "calls": -1, "file_size_mb": 100, "instances": -1}',
   '{"webhook": true, "api_mgmt": true, "whitelabel": true, "dedicated_server": true, "partner_dashboard": true}',
   true, 6);

create table instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  partner_id uuid references users(id) on delete set null,  -- for partner-created client instances
  name text not null,
  token text not null unique,              -- API token for WAapi calls
  id_instance text not null unique,        -- WAapi instance ID (numeric string)
  status instance_status not null default 'unauthorized',
  tariff_id uuid not null references tariffs(id) on delete restrict,
  webhook_url text,
  webhook_type webhook_type not null default 'none',
  webhook_secret text,                     -- for verifying webhook signatures
  marking message_marking not null default 'none',
  proxy text,                              -- proxy URL for outgoing requests
  phone_number text,                       -- connected WhatsApp phone (E.164)
  wa_name text,                            -- WhatsApp profile name
  wa_avatar_url text,                      -- WhatsApp profile avatar
  qr_code text,                            -- current QR code (base64)
  qr_expires_at timestamptz,
  expires_at timestamptz,                  -- tariff expiry / trial end
  waapi_created_at timestamptz,        -- when instance was created in WAapi
  last_status_check timestamptz,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_user_instance_name unique (user_id, name)
);

create index on instances (user_id);
create index on instances (partner_id) where partner_id is not null;
create index on instances (id_instance);
create index on instances (token);
create index on instances (status);
create index on instances (tariff_id);
create index on instances (user_id, status);

create table chats (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  jid text not null,                       -- WhatsApp JID (e.g., 79991234567@c.us or 123456789-123456@g.us)
  name text,
  is_group boolean not null default false,
  last_message_id uuid,                    -- references messages(id), set by trigger
  unread_count integer not null default 0,
  archived boolean not null default false,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_instance_jid unique (instance_id, jid)
);

create index on chats (instance_id);
create index on chats (instance_id, is_group);
create index on chats (instance_id, updated_at desc);
create index on chats (instance_id, jid) where is_group = false;
create index on chats (instance_id, name) using gin (name gin_trgm_ops);

create table messages (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  chat_id uuid not null references chats(id) on delete cascade,
  type message_type not null,
  direction message_direction not null,
  status message_status not null default 'queued',
  content jsonb not null default '{}',     -- flexible payload per type
  timestamp timestamptz not null,
  message_id_wa text,                      -- WhatsApp message ID (for dedup)
  quoted_message_id uuid references messages(id) on delete set null,
  media_url text,                          -- R2 or WAapi media URL
  media_size bigint,                       -- bytes
  media_mime_type text,
  error_message text,                      -- if status = failed
  is_from_me boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index on messages (instance_id, message_id_wa) where message_id_wa is not null;
create index on messages (instance_id, chat_id, timestamp desc);
create index on messages (instance_id, direction, status);
create index on messages (instance_id, timestamp desc);
create index on messages (chat_id, timestamp desc);
create index on messages (message_id_wa) where message_id_wa is not null;
create index on messages using gin (content jsonb_path_ops);

create table groups (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  jid text not null,                       -- WhatsApp group JID
  name text not null,
  description text,
  owner_jid text not null,                 -- JID of group creator
  participants jsonb not null default '[]', -- array of {jid, name, is_admin}
  admins jsonb not null default '[]',       -- array of admin JIDs
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_instance_group_jid unique (instance_id, jid)
);

create index on groups (instance_id);
create index on groups (instance_id, owner_jid);

create table webhook_queue_items (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  notification_type text not null,         -- e.g., 'incomingMessageReceived', 'outgoingMessageStatus'
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  retry_count integer not null default 0,
  status queue_status not null default 'pending',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on webhook_queue_items (instance_id, status);
create index on webhook_queue_items (instance_id, received_at desc);
create index on webhook_queue_items (status, retry_count) where status in ('pending', 'failed');

create table outgoing_queue_items (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  chat_id uuid not null references chats(id) on delete cascade,
  idempotency_key text not null,           -- client-generated for dedup
  message_type message_type not null,
  payload jsonb not null,
  queued_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts integer not null default 0,
  status queue_status not null default 'pending',
  error_message text,
  waapi_message_id text,               -- ID returned by WAapi
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_instance_idempotency unique (instance_id, idempotency_key)
);

create index on outgoing_queue_items (instance_id, status);
create index on outgoing_queue_items (instance_id, queued_at);
create index on outgoing_queue_items (chat_id, queued_at desc);
create index on outgoing_queue_items (status, attempts) where status in ('pending', 'failed');

create table invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  instance_id uuid references instances(id) on delete set null,
  tariff_id uuid not null references tariffs(id) on delete restrict,
  stripe_invoice_id text unique,
  stripe_subscription_id text,
  amount_cents integer not null,
  currency text not null default 'USD',
  status invoice_status not null default 'pending',
  period_start timestamptz not null,
  period_end timestamptz not null,
  paid_at timestamptz,
  payment_method text,                     -- 'stripe', 'balance', 'manual'
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on invoices (user_id, created_at desc);
create index on invoices (instance_id);
create index on invoices (stripe_invoice_id) where stripe_invoice_id is not null;
create index on invoices (stripe_subscription_id) where stripe_subscription_id is not null;
create index on invoices (status);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  instance_id uuid not null references instances(id) on delete cascade,
  tariff_id uuid not null references tariffs(id) on delete restrict,
  stripe_customer_id text not null,
  stripe_subscription_id text not null unique,
  stripe_price_id text not null,
  status subscription_status not null,
  interval text not null,                  -- 'month' | 'year'
  current_period_start timestamptz not null,
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  trial_start timestamptz,
  trial_end timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on subscriptions (user_id);
create index on subscriptions (instance_id);
create index on subscriptions (stripe_customer_id);
create index on subscriptions (stripe_subscription_id);
create index on subscriptions (status);

create table partner_clients (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references users(id) on delete cascade,
  client_user_id uuid not null references users(id) on delete cascade,
  instance_id uuid not null references instances(id) on delete cascade,
  revenue_share_pct numeric(5,2) not null default 0,  -- e.g., 20.00 for 20%
  created_at timestamptz not null default now(),
  constraint unique_partner_client_instance unique (partner_id, instance_id)
);

create index on partner_clients (partner_id);
create index on partner_clients (client_user_id);
create index on partner_clients (instance_id);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  instance_id uuid references instances(id) on delete set null,
  action text not null,                    -- e.g., 'instance.create', 'token.regenerate', 'instance.delete'
  metadata jsonb not null default '{}',
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index on audit_logs (user_id, created_at desc);
create index on audit_logs (instance_id, created_at desc);
create index on audit_logs (action);

create table usage_meters (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references instances(id) on delete cascade,
  date date not null,
  messages_sent bigint not null default 0,
  messages_received bigint not null default 0,
  chats_active bigint not null default 0,
  whatsapp_checks bigint not null default 0,
  statuses_sent bigint not null default 0,
  calls_incoming bigint not null default 0,
  calls_outgoing bigint not null default 0,
  media_uploaded_bytes bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_instance_date unique (instance_id, date)
);

create index on usage_meters (instance_id, date desc);

-- ============================================
-- RLS Policies (Supabase Auth)
-- ============================================

alter table users enable row level security;
alter table instances enable row level security;
alter table chats enable row level security;
alter table messages enable row level security;
alter table groups enable row level security;
alter table webhook_queue_items enable row level security;
alter table outgoing_queue_items enable row level security;
alter table invoices enable row level security;
alter table subscriptions enable row level security;
alter table partner_clients enable row level security;
alter table audit_logs enable row level security;
alter table usage_meters enable row level security;

-- Users: can read/update own row
create policy "users_own" on users for all using (auth.uid() = id) with check (auth.uid() = id);

-- Instances: owner or partner can access
create policy "instances_owner" on instances for all
  using (auth.uid() = user_id or auth.uid() = partner_id)
  with check (auth.uid() = user_id or auth.uid() = partner_id);

-- Chats: via instance ownership
create policy "chats_instance_owner" on chats for all
  using (exists (select 1 from instances i where i.id = chats.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())))
  with check (exists (select 1 from instances i where i.id = chats.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Messages: via instance ownership
create policy "messages_instance_owner" on messages for all
  using (exists (select 1 from instances i where i.id = messages.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())))
  with check (exists (select 1 from instances i where i.id = messages.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Groups: via instance ownership
create policy "groups_instance_owner" on groups for all
  using (exists (select 1 from instances i where i.id = groups.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())))
  with check (exists (select 1 from instances i where i.id = groups.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Webhook queue: via instance ownership
create policy "webhook_queue_instance_owner" on webhook_queue_items for all
  using (exists (select 1 from instances i where i.id = webhook_queue_items.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())))
  with check (exists (select 1 from instances i where i.id = webhook_queue_items.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Outgoing queue: via instance ownership
create policy "outgoing_queue_instance_owner" on outgoing_queue_items for all
  using (exists (select 1 from instances i where i.id = outgoing_queue_items.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())))
  with check (exists (select 1 from instances i where i.id = outgoing_queue_items.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Invoices: user owns
create policy "invoices_user" on invoices for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Subscriptions: user owns
create policy "subscriptions_user" on subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Partner clients: partner owns
create policy "partner_clients_partner" on partner_clients for all using (auth.uid() = partner_id) with check (auth.uid() = partner_id);

-- Audit logs: user sees own, partner sees client-related
create policy "audit_logs_user" on audit_logs for select using (auth.uid() = user_id);
create policy "audit_logs_partner" on audit_logs for select using (
  exists (select 1 from partner_clients pc where pc.partner_id = auth.uid() and pc.instance_id = audit_logs.instance_id)
);

-- Usage meters: via instance ownership
create policy "usage_meters_instance_owner" on usage_meters for select
  using (exists (select 1 from instances i where i.id = usage_meters.instance_id and (i.user_id = auth.uid() or i.partner_id = auth.uid())));

-- Tariffs: public read
create policy "tariffs_public_read" on tariffs for select using (is_active = true);

-- ============================================
-- Triggers / Functions
-- ============================================

-- Updated at trigger
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger users_updated_at before update on users for each row execute function set_updated_at();
create trigger tariffs_updated_at before update on tariffs for each row execute function set_updated_at();
create trigger instances_updated_at before update on instances for each row execute function set_updated_at();
create trigger chats_updated_at before update on chats for each row execute function set_updated_at();
create trigger messages_updated_at before update on messages for each row execute function set_updated_at();
create trigger groups_updated_at before update on groups for each row execute function set_updated_at();
create trigger webhook_queue_items_updated_at before update on webhook_queue_items for each row execute function set_updated_at();
create trigger outgoing_queue_items_updated_at before update on outgoing_queue_items for each row execute function set_updated_at();
create trigger invoices_updated_at before update on invoices for each row execute function set_updated_at();
create trigger subscriptions_updated_at before update on subscriptions for each row execute function set_updated_at();
create trigger partner_clients_updated_at before update on partner_clients for each row execute function set_updated_at();
create trigger usage_meters_updated_at before update on usage_meters for each row execute function set_updated_at();

-- Update chat last_message_id and unread_count on message insert
create or replace function update_chat_on_message()
returns trigger language plpgsql as $$
begin
  if new.direction = 'incoming' then
    update chats set
      last_message_id = new.id,
      unread_count = unread_count + 1,
      updated_at = now()
    where id = new.chat_id;
  else
    update chats set
      last_message_id = new.id,
      updated_at = now()
    where id = new.chat_id;
  end if;
  return new;
end $$;

create trigger messages_update_chat after insert on messages
  for each row execute function update_chat_on_message();

-- Auto-create chat on incoming message if not exists
create or replace function ensure_chat_exists()
returns trigger language plpgsql as $$
declare
  chat_record chats%rowtype;
begin
  if new.direction = 'incoming' then
    insert into chats (instance_id, jid, is_group, name)
    values (new.instance_id, (new.content->>'chatId')::text, false, (new.content->>'senderName')::text)
    on conflict (instance_id, jid) do update set updated_at = now()
    returning * into chat_record;
    new.chat_id := chat_record.id;
  end if;
  return new;
end $$;

create trigger messages_ensure_chat before insert on messages
  for each row when (new.direction = 'incoming' and new.chat_id is null)
  execute function ensure_chat_exists();

-- Atomic usage increment with limit check
create or replace function increment_usage(p_instance_id uuid, p_field text, p_limit bigint)
returns boolean language plpgsql as $$
declare
  result boolean;
begin
  execute format('
    update usage_meters
    set %I = %I + 1, updated_at = now()
    where instance_id = $1 and date = current_date
    and (select limits->>%L from tariffs t join instances i on i.tariff_id = t.id where i.id = $1)::bigint > %I
    returning true', p_field, p_field, p_field, p_limit)
  into result using p_instance_id;
  return coalesce(result, false);
end $$;

-- ============================================
-- Helpful Views
-- ============================================

create view instance_with_tariff as
select i.*, t.code as tariff_code, t.name as tariff_name, t.limits as tariff_limits, t.features as tariff_features
from instances i
join tariffs t on i.tariff_id = t.id;

create view user_instance_summary as
select
  u.id as user_id,
  count(i.id) as total_instances,
  count(i.id) filter (where i.status = 'authorized') as authorized_instances,
  count(i.id) filter (where i.status = 'unauthorized') as unauthorized_instances,
  max(i.last_message_at) as last_activity
from users u
left join instances i on i.user_id = u.id
group by u.id;

create view instance_usage_today as
select
  i.id as instance_id,
  i.user_id,
  i.tariff_id,
  t.limits,
  um.messages_sent,
  um.messages_received,
  um.chats_active,
  um.whatsapp_checks,
  um.statuses_sent,
  um.calls_incoming + um.calls_outgoing as total_calls
from instances i
join tariffs t on i.tariff_id = t.id
left join usage_meters um on um.instance_id = i.id and um.date = current_date;