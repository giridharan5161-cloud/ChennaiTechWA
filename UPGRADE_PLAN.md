# WAapi Console — Upgrade & Production Roadmap

## 1. Current Language & Framework Stack (Verified)

Your current runtime and frontend stack in `ChennaiTechWA/package.json` is already modern and does **not** need a language or framework rewrite:

| Layer | Current Version | Status |
| --- | --- | --- |
| Node.js | `v24.21.0` | Current |
| Next.js | `16.5.3` (App Router + Turbopack + `cacheComponents`) | Current |
| React / React DOM | `19.3.1` | Current |
| TypeScript | `^5` | Current |
| Tailwind CSS | `4.3.3` (`@tailwindcss/turbopack`) | Current |
| UI Primitives | Radix UI + Lucide Icons | Current |
| E2E Testing | Playwright `^1.66.0` + `@axe-core/playwright` | Current |

---

## 2. Render Free Plan Readiness & Required Migrations

The repository now includes [`render.yaml`](render.yaml), `/api/health`, `0.0.0.0` host binding in `package.json`, and `src/proxy.ts`.

### What Works Today on Render Free Plan
- Full web console UI, Unlimited Plan, auth flow, auto-generated host webhook URLs (`https://<your-service>.onrender.com/api/webhooks/waapi/<instanceId>`), real scannable QR SVG generation, and demo pairing (`Simulate QR Scan` / Phone Code `123456`).

### What Requires Migration Before Live Production on Render Free
1. **Database Migration (In-Memory → External Postgres):**
   - Render Free Plan has an **ephemeral filesystem** and **spins down after 15 minutes of inactivity**. Anything created in `globalThis.__waapiStore` resets on sleep/redeploy.
   - Apply `ChennaiTechWA/db/schema.sql` to a free external Postgres database (Neon or Supabase) and migrate API routes to Drizzle ORM.
2. **Real WhatsApp Mobile QR Pairing (`@whiskeysockets/baileys`):**
   - Currently, the QR code encodes a real scannable QR matrix (`waapi://pair?...`), **not** a live WhatsApp WebSocket handshake. WhatsApp's "Link a Device" scanner only accepts live cryptographic keys from WhatsApp servers.
   - **Render Free constraint:** `whatsapp-web.js` (Chromium) exceeds Render Free's 512 MB RAM limit. Use `@whiskeysockets/baileys` (~60–100 MB RAM) with auth credentials stored in Postgres; note that Render Free's 15-minute idle sleep will disconnect active WhatsApp WebSockets unless hosted on an always-on worker/paid instance or kept awake.

---

## 3. Phase 1 — Tooling & Verification (Low Effort)

1. **Fix ESLint Runner**
   - `eslint` (`^10`) currently hangs with `eslint-config-next@16.5.3` in this environment.
   - Align `eslint` to a compatible version (`^9`) and verify `npm run lint` passes cleanly.
2. **Add `playwright.config.ts`**
   - Configure `testDir: './e2e'`, `baseURL: 'http://localhost:3000'`, and `webServer` so `npx playwright test` runs end-to-end and accessibility checks automatically.

---

## 3. Phase 2 — Real Database & Authentication (Replace In-Memory Mock Store)

Currently, `ChennaiTechWA/src/lib/mock-data.ts` stores data in an in-memory `globalThis.__waapiStore` object, which resets on server restart.

1. **Provision Postgres + Drizzle ORM**
   - Apply `ChennaiTechWA/db/schema.sql` to Neon or Supabase Postgres.
   - Create Drizzle schema & typed queries to replace `mockInstances`, `mockChats`, `mockMessages`, `mockGroups`, `mockWebhookQueue`, `mockOutgoingQueue`, `mockInvoices`, `mockSubscriptions`, and `mockPartnerClientsList`.
2. **Replace Mock Auth**
   - Replace hardcoded credentials and simple cookie string checks in `src/middleware.ts` and `src/app/api/auth/*` with Supabase Auth (or hashed passwords + signed HTTP-only JWT sessions).
   - Wire Google OAuth (`/api/auth/google`), password reset emails (Resend), and TOTP 2FA (`/api/auth/2fa/*`).
3. **Request Validation & Multi-Tenancy**
   - Validate all API payloads with Zod.
   - Scope every DB query by the authenticated `user.id` (instead of `'user-1'`).

---

## 4. Phase 3 — Live Integrations, Storage, Billing & Realtime

1. **WAapi Engine Integration**
   - Connect instance creation, QR code streaming, phone pairing, reboot, logout, token regeneration, message sending, and group management to your live WhatsApp gateway backend.
   - Add inbound webhook receiver (`/api/webhooks/waapi/[instanceId]`) with `message_id_wa` idempotency.
2. **Media Upload (Cloudflare R2)**
   - Replace browser object URLs in `chats/[chatId]/page.tsx` with presigned R2 uploads (keeping the 100 MB size validation and adding chunked upload for files > 25 MB).
3. **Billing & Subscriptions (Stripe)**
   - Wire `/api/billing/upgrade` and `/api/billing/invoices` to Stripe Checkout, Customer Portal, and verified webhook handlers (`checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`).
4. **Background Workers & Realtime**
   - Implement queue workers (Trigger.dev / BullMQ) for outgoing message rate-limiting (429 backoff), webhook delivery retries with exponential backoff + dead-lettering, and usage metering.
   - Enable Supabase Realtime or Server-Sent Events (SSE) so QR pairing, instance status, and incoming messages update live in the UI without manual refresh.
