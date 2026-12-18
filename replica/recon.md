# Recon map: WAapi Console (Web)

Scope: Instance management — create, configure, monitor WhatsApp instances
For: Own business/product (SaaS to sell)
Date: 2026-12-17

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Marketing site / pricing | https://waapi.com | Positioning, core loop, tariff gating, feature list |
| 2 | Documentation / Help center | https://waapi.com/docs/ | Complete API reference, all methods, webhook formats |
| 3 | Cabinet docs (console guide) | https://waapi.com/docs/cabinet/ | Console screens: registration, settings, chats, payment |
| 4 | API reference (Account) | https://waapi.com/docs/api/account/ | Instance settings, state, QR, reboot, logout, avatar |
| 5 | API reference (Journals) | https://waapi.com/docs/api/journals/ | Message history, incoming/outgoing logs, call logs |
| 6 | API reference (Queues) | https://waapi.com/docs/api/queues/ | Outgoing queue, webhook queue management |
| 7 | API reference (Groups) | https://waapi.com/docs/api/groups/ | Group CRUD, participants, admins, avatar |
| 8 | API reference (Webhooks) | https://waapi.com/docs/api/receiving/ | Webhook endpoint config, notification formats |
| 9 | Partner API | https://waapi.com/docs/partners/ | Partner instance management (create/list/delete) |
| 10 | User's own console account | console.waapi.com (novotel profile) | Real screens, every state, driven by user |
| 11 | Releases / Changelog | https://waapi.com/docs/release/ | Recent additions, team priorities |
| 12 | Mobile app stores | Google Play / App Store / RuStore | Screenshots of mobile console companion |
| 13 | Status page | https://status.waapi.com/ | SLA, incident history |

## Core loop

User creates an instance → scans QR to connect WhatsApp → configures webhooks/settings → sends/receives messages via API or console chat → monitors delivery via journals/queues.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Login / Registration | /registration, /login | Authenticate user, create account | Email/password form, Google OAuth, password recovery | empty, filled, error (invalid creds), loading |
| S02 | Instance List (Dashboard) | /instanceList | Overview of all instances, create new | Instance table (ID, name, status, tariff), Create button, search/filter | empty (no instances), filled, loading, error |
| S03 | Create Instance Modal | Click "Create" on S02 | Provision new WhatsApp instance | Instance name input, tariff select, partner key (optional), confirm | empty, filled, loading (creating), error (quota/name taken) |
| S04 | Instance Detail / Overview | Click instance on S02 | Single instance status & quick actions | Status badge, QR code area, instance ID/token, action buttons (reboot, logout, settings) | disconnected (QR shown), connecting, authorized, error, loading |
| S05 | Instance Settings | "Settings" tab on S04 | Configure instance behavior | Webhook URL, webhook type, API settings, marking, proxy, etc. | filled, saving, saved, error (invalid URL), loading |
| S06 | QR Code / Auth Screen | "QR Code" button on S04 or auto on S04 | Connect WhatsApp via QR or phone number | QR code image (refreshes), phone number input for code, status | waiting for scan, scanned/connecting, authorized, expired, error |
| S07 | Chats (Mini) | "Chats" tab on S04 | Quick message view/send within instance card | Chat list, message preview, send input, contact search | empty (no chats), filled, loading, sending, error |
| S08 | Full Chat Window | "Open chat" from S07 | Full messaging interface | Message history, composer (text, media, buttons), contact info | empty, filled, loading history, sending, receiving, error |
| S09 | Journals / Message Logs | "Journals" tab on S04 | View incoming/outgoing message history | Filterable table (date, chat, type, status), pagination, export | empty, filled, loading, error, filtering |
| S10 | Outgoing Queue | "Queue" tab on S04 | Monitor pending messages | Queue table, count, clear button, retry failed | empty, filled, loading, clearing, error |
| S11 | Incoming Webhook Queue | "Webhooks" tab on S04 | Monitor incoming notifications | Webhook queue table, count, clear, retry | empty, filled, loading, clearing, error |
| S12 | Groups Management | "Groups" tab on S04 | List and manage WhatsApp groups | Group list, create group, add/remove participants, settings | empty, filled, loading, creating, error |
| S13 | Tariff / Billing | "Tariff" or "Billing" section | View/change tariff, payment history | Current plan, usage meters, upgrade/downgrade, invoices | filled, loading, processing payment, error |
| S14 | Profile / Account Settings | User menu → Profile | Manage user account | Email, password, 2FA, API keys, notifications | filled, saving, saved, error |
| S15 | Partner Dashboard (if partner) | /partner or partner menu | Manage client instances | Instance list for clients, create for client, revenue | empty, filled, loading, error |

## Flows

```
F01 New user signs up and creates first instance
    S01 registration -> S02 empty dashboard -> S03 create instance -> S04 instance detail (QR shown) -> S06 scan QR -> S04 authorized
    happy path clicks: 6
    edge: email already exists, weak password, instance creation fails, QR expires before scan, phone number auth instead of QR

F02 Existing user adds another instance
    S02 dashboard -> S03 create instance -> S04 -> S06 scan QR -> S04 authorized
    happy path clicks: 5
    edge: tariff limit reached, partner key invalid, instance name duplicate

F03 User configures webhook for instance
    S04 instance detail -> S05 settings -> edit webhook URL -> save -> verify webhook receives test
    happy path clicks: 4
    edge: invalid URL format, webhook unreachable, SSL cert error, wrong webhook type selected

F04 User sends message via console chat
    S04 -> S07 mini chat -> select chat -> S08 full chat -> compose -> send
    happy path clicks: 5
    edge: instance not authorized, message queue full, media upload fails, rate limited

F05 User checks message delivery status
    S04 -> S09 journals -> filter by date/chat -> view statuses
    happy path clicks: 3
    edge: no messages yet, large history slow to load, export fails

F06 User manages group via console
    S04 -> S12 groups -> create group -> add participants -> set admins
    happy path clicks: 6
    edge: participant not on WhatsApp, group size limit, permission denied

F07 User upgrades tariff
    S02/S04 -> S13 tariff -> select plan -> payment -> confirm
    happy path clicks: 5
    edge: payment declined, invoice error, promo code invalid, auto-renew toggle

F08 Partner creates instance for client
    S15 partner dashboard -> create instance for client -> set tariff -> deliver credentials
    happy path clicks: 5
    edge: partner quota exhausted, client email invalid, tariff not available for partner
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary, secondary, ghost, danger, icon-only | default, hover, focus, disabled, loading | all |
| Input | text, email, password, url, number, search | default, focus, error, disabled, filled | S01, S03, S05, S06, S07, S08, S13, S14 |
| Select / Dropdown | single, multi, with search | default, open, focus, error, disabled | S03 (tariff), S05 (webhook type), S09, S10, S11 filters |
| Table | sortable, filterable, paginated, with actions | loading, empty, filled, error, row-hover | S02, S09, S10, S11, S12, S15 |
| Modal | small, medium, large, confirmation | open, closing, closed | S03, S06 (QR), S12 (create group), confirmations |
| Badge / Status Pill | success, warning, danger, info, neutral | default, pulsing (connecting) | S02, S04, S09, S10, S11, S12 |
| Tabs | horizontal, vertical, with icons | active, inactive, disabled | S04 (instance tabs), S13, S14 |
| QR Code Display | static, auto-refresh | loading, ready, expired, error | S04, S06 |
| Message Composer | text, media, buttons, location, contact | empty, typing, attaching, sending, sent | S07, S08 |
| Pagination | simple, with page size select | first, middle, last, disabled | S09, S10, S11, S12, S15 |
| Toast / Notification | success, error, warning, info | visible, dismissing, dismissed | all (async actions) |
| Sidebar / Nav | collapsible, fixed | expanded, collapsed, mobile-drawer | S02, S04, S13, S14, S15 |
| Avatar / Logo | user, instance, group, contact | loaded, fallback, loading | S04, S07, S08, S12, S14 |
| Accordion / Collapse | single, multiple | open, closed, disabled | S05 (settings sections), FAQ |
| Code Block / Token Display | copyable, masked | default, copied, copied-toast | S04 (instance ID/token), S05 (webhook secret) |

## Inferred data model

```
User  id, email, password_hash, name, avatar_url, tariff_id, balance, partner_key, is_partner, 2fa_enabled, created_at
      evidence: S01 registration, S14 profile, pricing page tariff mapping
      confidence: high

Instance  id, user_id, name, token, id_instance, status (unauthorized/authorized/blocked/suspended), tariff_id, 
          webhook_url, webhook_type (http/websocket/none), marking (read/unread/none), proxy, 
          phone_number, wa_name, wa_avatar, expires_at, created_at, updated_at
      evidence: S02 list, S03 create, S04 detail (id, token, status, phone, name, avatar), S05 settings, API account methods
      confidence: high

Message  id, instance_id, chat_id, type (text/image/video/document/audio/sticker/location/contact/buttons/list/poll/reaction), 
         direction (incoming/outgoing), status (sent/delivered/read/failed/queued), content (json), 
         timestamp, message_id_wa, quoted_message_id, media_url, media_size
      evidence: S09 journals (incoming/outgoing), S07/S08 chat, API journals methods, webhook notification formats
      confidence: high

Chat  id, instance_id, jid (whatsapp id), name, is_group, last_message_id, unread_count, archived, pinned, created_at
      evidence: S07 chat list, S08 full chat, API GetChats, GetContacts
      confidence: high

Group  id, instance_id, jid, name, description, owner_jid, participants (json array), admins (json array), 
       avatar_url, created_at, updated_at
      evidence: S12 groups, API groups methods
      confidence: high

WebhookQueueItem  id, instance_id, notification_type, payload (json), received_at, processed_at, retry_count, status (pending/processing/done/failed)
      evidence: S11 webhook queue, API queues methods, webhook notification format docs
      confidence: high

OutgoingQueueItem  id, instance_id, chat_id, message_type, payload (json), queued_at, sent_at, attempts, status (queued/sending/sent/failed), error_message
      evidence: S10 outgoing queue, API queues methods
      confidence: high

Tariff  id, code (developer/business/ultra/boost/partner/partner_ultra), name, price_monthly, price_yearly, 
        limits (messages, chats, whatsapp_checks, statuses, calls, file_size, instances), features (webhook, api_mgmt, whitelabel, dedicated_server), is_partner_only
      evidence: Pricing page, S13 tariff screen, API about-tariffs
      confidence: high

Invoice  id, user_id, instance_id, tariff_id, amount, currency, status (pending/paid/failed/refunded), period_start, period_end, paid_at, payment_method
      evidence: S13 billing, cabinet payment docs
      confidence: medium

PartnerClient  id, partner_id, client_user_id, instance_id, revenue_share_pct, created_at
      evidence: Partner API docs, S15 partner dashboard
      confidence: medium
```

Relationships: User 1-n Instance, User 1-n Invoice, Instance 1-n Message, Instance 1-n Chat, Instance 1-n Group, Instance 1-n WebhookQueueItem, Instance 1-n OutgoingQueueItem, Tariff 1-n Instance, Partner 1-n PartnerClient, PartnerClient n-1 User (client)

## Feature matrix

See `features.csv`. Must: 28, should: 12, could: 8, skip: 5.

## Out of scope (cannot or should not be cloned)

- WhatsApp network itself (Meta's infrastructure, encryption, delivery) — we only build the gateway console
- WhatsApp Business API (WABA) official onboarding/verification flow — requires Meta partnership
- WAapi's partner network and revenue sharing — their business relationships
- Mobile apps (iOS/Android/RuStore) — native apps, not web console
- WhatsApp account ban protection / "warming" logic — proprietary heuristics
- WAapi's SLA / status page infrastructure — their monitoring
- Branded "WAapi" name, logos, trademarks — must rebrand
- Russian legal entity / payment integrations (Mir, Sberbank, etc.) — jurisdiction specific
- Telegram/MAX integrations — separate products
- GPT/chatbot builder UI — separate product (WAapi GPT)
- Marketing/bulk messaging campaign builder — separate product (WAapi Marketing)

## Size

Screens: 15, Flows: 8, Entities: 11. Hard parts: Real-time QR/WebSocket auth flow, Webhook queue reliability/retry, Message sync between console and API (journals), Multi-instance management with tariff gating. Size: M (a few weeks).