# Architecture: WhatsApp Gateway Console (a rebuild of WAapi Console's core features)

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js 14 (App Router) + TypeScript | Managed, zero-config, great DX, server components for SEO/auth, built-in API routes |
| database | Postgres on Neon | Serverless Postgres, auto-scaling, branching for preview deploys, cheap at zero users |
| ORM | Drizzle ORM | Type-safe, fast, minimal overhead, works great with Neon, schema as code |
| auth | Supabase Auth (email/password, Google OAuth, 2FA) | Managed, supports all needed providers, row-level security integration, cheap |
| payments | Stripe Checkout + Billing | Subscriptions, metered billing, webhooks, customer portal, global |
| email | Resend | Developer-friendly, great deliverability, React Email templates, simple API |
| jobs | Trigger.dev | Background jobs with retries, scheduling, observability, runs on Vercel/anywhere |
| files | Cloudflare R2 | S3-compatible, zero egress fees, cheap, good for media message storage |
| hosting | Vercel | Native Next.js support, edge functions, preview deploys, global CDN |
| realtime | Supabase Realtime (Postgres changes) | Built on Postgres, auth-aware subscriptions, no separate WebSocket server |
| styling | Tailwind CSS + design tokens (from replica-design) | Utility-first, consistent, works with design tokens |

## Schema

Tables: 12. Access rules: Supabase RLS on all user-owned tables + data-layer checks for partner/admin actions.

```sql
-- See replica/schema.sql for full migration
```

## API

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| POST /api/auth/signup | Register user, create org | anon | {email, password, name} | {user, session} | F01 |
| POST /api/auth/login | Login user | anon | {email, password} | {user, session} | F01 |
| POST /api/auth/google | Google OAuth callback | anon | {code} | {user, session} | F01 |
| POST /api/auth/logout | End session | user | — | — | — |
| POST /api/auth/2fa/enable | Enable TOTP 2FA | user | — | {secret, qr} | — |
| POST /api/auth/2fa/verify | Verify TOTP code | user | {code} | {backup_codes} | — |
| GET /api/instances | List user's instances | user | ?q=&status=&page= | {instances[], total} | F01, F02 |
| POST /api/instances | Create new instance | user | {name, tariff_id, partner_key?} | {instance} | F01, F02 |
| GET /api/instances/:id | Get instance detail | user (owner) | — | {instance, qr?, status} | F01, F02, F03 |
| PATCH /api/instances/:id | Update instance settings | user (owner) | {webhook_url, webhook_type, marking, proxy} | {instance} | F03 |
| POST /api/instances/:id/reboot | Reboot instance | user (owner) | — | {status} | F02 |
| POST /api/instances/:id/logout | Disconnect WhatsApp | user (owner) | — | {status} | F02 |
| DELETE /api/instances/:id | Delete instance | user (owner) | — | — | F02 |
| POST /api/instances/:id/token/regenerate | Regenerate API token | user (owner) | — | {token} | — |
| GET /api/instances/:id/qr | Get current QR code (WS) | user (owner) | — | {qr_base64, expires_at} | F01, F02 |
| POST /api/instances/:id/auth/phone | Request phone auth code | user (owner) | {phone} | {sent: true} | F01, F02 |
| POST /api/instances/:id/auth/phone/verify | Verify phone auth code | user (owner) | {code} | {status} | F01, F02 |
| GET /api/instances/:id/chats | List chats for instance | user (owner) | ?q=&page= | {chats[], total} | F04 |
| GET /api/instances/:id/chats/:chatId | Get chat messages | user (owner) | ?before=&limit= | {messages[], has_more} | F04, F05 |
| POST /api/instances/:id/chats/:chatId/messages | Send message | user (owner) | {type, content, media?, quoted_id?} | {message_id, status} | F04 |
| GET /api/instances/:id/journals/incoming | Incoming message log | user (owner) | ?from=&to=&chat=&type=&page= | {messages[], total} | F05 |
| GET /api/instances/:id/journals/outgoing | Outgoing message log | user (owner) | ?from=&to=&chat=&status=&page= | {messages[], total} | F05 |
| GET /api/instances/:id/journals/calls/incoming | Incoming call log | user (owner) | ?from=&to=&page= | {calls[], total} | F05 |
| GET /api/instances/:id/journals/calls/outgoing | Outgoing call log | user (owner) | ?from=&to=&page= | {calls[], total} | F05 |
| GET /api/instances/:id/queue/outgoing | Outgoing message queue | user (owner) | ?status=&page= | {queue[], total, count} | F05 |
| POST /api/instances/:id/queue/outgoing/clear | Clear outgoing queue | user (owner) | — | {cleared: n} | — |
| POST /api/instances/:id/queue/outgoing/retry | Retry failed messages | user (owner) | — | {retried: n} | — |
| GET /api/instances/:id/queue/webhooks | Incoming webhook queue | user (owner) | ?status=&page= | {queue[], total, count} | — |
| POST /api/instances/:id/queue/webhooks/clear | Clear webhook queue | user (owner) | — | {cleared: n} | — |
| POST /api/instances/:id/queue/webhooks/retry | Retry failed webhooks | user (owner) | — | {retried: n} | — |
| GET /api/instances/:id/groups | List WhatsApp groups | user (owner) | ?page= | {groups[], total} | F06 |
| POST /api/instances/:id/groups | Create group | user (owner) | {name, participants[], description?} | {group} | F06 |
| PATCH /api/instances/:id/groups/:groupId | Update group | user (owner) | {name?, description?, avatar?} | {group} | F06 |
| POST /api/instances/:id/groups/:groupId/participants | Add participants | user (owner) | {participants[]} | {added[], failed[]} | F06 |
| DELETE /api/instances/:id/groups/:groupId/participants/:jid | Remove participant | user (owner) | — | — | F06 |
| POST /api/instances/:id/groups/:groupId/admins | Promote to admin | user (owner) | {jids[]} | {promoted[]} | F06 |
| DELETE /api/instances/:id/groups/:groupId/admins/:jid | Demote admin | user (owner) | — | — | F06 |
| POST /api/instances/:id/groups/:groupId/leave | Leave group | user (owner) | — | — | F06 |
| GET /api/tariffs | List available tariffs | user | — | {tariffs[]} | F07 |
| GET /api/billing/current | Current subscription + usage | user | — | {subscription, usage} | F07 |
| POST /api/billing/checkout | Create Stripe checkout session | user | {tariff_id, interval} | {url} | F07 |
| POST /api/billing/portal | Create Stripe billing portal session | user | — | {url} | F07 |
| GET /api/billing/invoices | List invoices | user | ?page= | {invoices[], total} | F07 |
| POST /api/billing/pay-from-balance | Pay instance from account balance | user | {instance_id} | {invoice} | F07 |
| GET /api/partner/clients | List partner's client instances | partner | ?page= | {clients[], total} | F08 |
| POST /api/partner/clients | Create instance for client | partner | {client_email, tariff_id, name} | {instance, credentials} | F08 |
| PATCH /api/partner/clients/:id | Update client instance tariff | partner | {tariff_id} | {instance} | F08 |
| GET /api/partner/revenue | Partner revenue/commission | partner | ?from=&to= | {summary, breakdown} | F08 |
| GET /api/user/profile | Get current user profile | user | — | {user} | — |
| PATCH /api/user/profile | Update profile | user | {name, avatar, language, theme} | {user} | — |
| POST /api/user/password | Change password | user | {current, new} | — | — |
| POST /api/user/api-keys | Create partner API key | partner | {name} | {key, key_id} | — |
| DELETE /api/user/api-keys/:id | Revoke API key | partner | — | — | — |

Webhooks in:
- POST /api/webhooks/stripe — Stripe events (checkout.completed, invoice.paid, subscription.updated, customer.subscription.deleted)
- POST /api/webhooks/waapi/:instanceId — WAapi incoming notifications (messages, statuses, calls, state changes) — **this is the outbound webhook FROM WAapi TO our console**

Webhooks out (our console → user's server):
- Configurable per instance via instance.settings.webhook_url
- Events: incoming_message, message_status, incoming_call, state_changed, quota_exceeded
- Retry: exponential backoff (1m, 5m, 15m, 1h, 6h, 24h), max 7 days, dead-letter after

Jobs:
- sync_instance_status — every 30s via Supabase Realtime + cron fallback — polls WAapi GetStateInstance, updates instance.status
- process_outgoing_queue — continuous (triggered by queue insert) — sends via WAapi, updates status
- process_webhook_queue — continuous — delivers to user webhook, retries on failure
- update_usage_meters — every 5m — aggregates message/chat/call counts per instance for billing
- check_tariff_limits — every 1m — blocks sending if over quota, sends warning email at 80%
- cleanup_old_queues — daily 03:00 — deletes processed queue items > 30 days
- cleanup_old_journals — daily 03:30 — archives messages > 90 days to cold storage (optional)
- send_usage_warnings — daily 09:00 — emails users near tariff limits
- expire_unpaid_invoices — hourly — cancels pending checkouts > 30 min

## The parts that bite

- **time zones**: All timestamps stored as `timestamptz` (UTC). User's timezone from profile or browser `Intl.DateTimeFormat().resolvedOptions().timeZone` for display. QR expiry and webhook retries use UTC.
- **idempotency**: WAapi webhooks can arrive twice. Use `message_id_wa` (WhatsApp message ID) as deduplication key on `messages` table (unique index). Outgoing queue items get idempotency key from client. Stripe webhooks use `event.id`.
- **races**: Instance creation + QR scan — use DB transaction with `SELECT FOR UPDATE` on instance row. Webhook queue processing — `FOR UPDATE SKIP LOCKED` to claim items. Tariff limit checks — atomic `UPDATE ... SET usage = usage + 1 WHERE usage < limit RETURNING *`.
- **rate limits**: WAapi enforces per-instance limits. Console must respect 429 responses, show retry-after, queue locally. Implement token bucket per instance in middleware.
- **file size limits**: WAapi max 100MB/file. Console validates client-side, uploads to R2 presigned URL, sends R2 URL to WAapi. Chunked upload for > 25MB.
- **search**: Full-text search on messages.content (jsonb) via GIN index. Chat search by name/JID via trigram (pg_trgm).
- **realtime**: Instance status (QR, authorized, blocked) via Supabase Realtime on `instances` table. Incoming messages via Realtime on `messages` table (filtered by instance_id). Queue counts via Realtime on queue tables.
- **offline**: Service worker caches static assets. Queue mutations (send message) persisted to IndexedDB, synced when online. Read-only views (journals, settings) work offline from cache.
- **email deliverability**: Resend with dedicated domain, DKIM/SPF/DMARC. Transactional (welcome, password reset, 2FA, invoice, usage warning). Unsubscribe header on marketing.
- **multi-tenancy**: Single schema, `user_id` on all user-owned tables. Partner tier adds `partner_id` on `instances` for client instances. RLS policies enforce isolation.
- **GDPR deletion**: `/api/user/delete` — anonymizes user data, deletes instances (cascades to messages, queues, groups), revokes tokens, cancels Stripe subscription, purges R2 files. 30-day grace period.

## Build order

1. **Vertical slice (core loop)**: F01 — Sign up → create instance → QR auth → send/receive one message → see in journals
   - Screens: S01, S02, S03, S04, S06, S07, S08, S09
   - Tables: users, instances, messages, chats, tariffs
   - Routes: auth signup/login, instances CRUD, QR WS, chats, messages send, journals

2. **Must-haves (instance management)**: F02, F03, F05, F06
   - Screens: S02, S03, S04, S05, S09, S10, S11, S12
   - Tables: + webhook_queue_items, outgoing_queue_items, groups
   - Routes: instance settings, reboot/logout/delete, token regen, queues, groups CRUD

3. **Must-haves (messaging)**: F04
   - Screens: S07, S08
   - Tables: (existing)
   - Routes: full chat, media upload to R2, send all message types

4. **Must-haves (billing)**: F07
   - Screens: S13
   - Tables: + invoices, subscriptions (Stripe)
   - Routes: tariffs, checkout, portal, invoices, pay from balance, usage meters

5. **Must-haves (partner)**: F08 (if partner tier)
   - Screens: S15
   - Tables: + partner_clients
   - Routes: partner dashboard, create for client, revenue

6. **Should-haves**: 2FA, phone auth, call logs, export, retry queues, avatar, marking, proxy, auto-renew, promo codes, audit log, theme, language, responsive

7. **Could-haves**: list message, poll, group avatar, bulk actions, keyboard shortcuts, API keys, notification prefs

8. **Fixes from replica-entrepreneur**: (after it runs)