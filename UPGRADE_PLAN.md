# ChennaiTechWA — Architecture Status & Roadmap

## 1. Current Stack (Verified)

| Layer | Current Version | Status |
| --- | --- | --- |
| Node.js | `v24.21.0` (`engines >= 20.0.0`) | Current |
| Next.js | `16.5.3` (App Router + Turbopack + `cacheComponents`) | Current |
| React / React DOM | `19.3.1` | Current |
| TypeScript | `^5` | Current |
| Tailwind CSS | `4.3.3` (`@tailwindcss/turbopack`) | Current |
| WhatsApp Engine | `@whiskeysockets/baileys` `^7.2.4` + `qrcode` | Live |
| Database Driver | `pg` (PostgreSQL with auto-schema initialization) | Live |
| UI Primitives | Radix UI + Lucide Icons | Current |
| E2E Testing | Playwright `^1.66.0` + `@axe-core/playwright` | Installed |

---

## 2. Already Completed

- **Rebranding & Unlimited Plan:** Removed `green-api` branding in favor of `ChennaiTechWA` / `WAapi`, updated logo (`/ChennaiTechLogo.jpeg`), removed paid dollar tiers.
- **Dynamic Multi-Host URL Resolution (`src/app/api/instances/route.ts`, `instance-detail-tabs.tsx`):** Zero hardcoded hosting domain—Base API URL and Webhook URLs adapt automatically from live request headers (`x-forwarded-host`, `host`) or optional `NEXT_PUBLIC_APP_URL`.
- **Instant Navigation & Performance (`src/lib/client-cache.ts`, `instance-detail-tabs.tsx`, `groups/route.ts`):** Stale-while-revalidate client cache removes blank skeleton flashes, duplicate instance fetch removed, background prefetching for Chats/Groups tabs, and non-blocking `/groups` API load (`?refresh=1` triggers live WhatsApp sync). Production builds (`npm run build && npm run start`) pre-compile all routes with zero `"Compiling..."` delay on click.
- **PostgreSQL Persistence (`src/lib/db.ts`, `src/lib/persistence.ts`, `src/lib/baileys-pg-auth.ts`):**
  - Auto-creates `ctwa_users`, `ctwa_instances`, `ctwa_chats`, `ctwa_messages`, `ctwa_groups`, `ctwa_baileys_auth`, and `ctwa_webhooks` when `DATABASE_URL` is configured.
  - Persists Baileys auth keys (`creds` + Signal keys) in Postgres so WhatsApp QR sessions survive restarts.
- **Live WhatsApp Engine (`src/lib/whatsapp-manager.ts`):**
  - Real WhatsApp QR generation, refresh, phone pairing code, auto-reconnect on transient disconnects, `remoteJidAlt` handling for `@lid` chats, `onWhatsApp` checks, 60s cached group sync, and strict request timeouts (`withTimeout`) to prevent `504` gateway hangs.
  - Honest `503` failure reporting when the WhatsApp socket is disconnected instead of falsely showing `sent`.
- **Green-API Compatibility (`src/app/[waInstance]/[method]/[[...extra]]/route.ts`):**
  - Supports `sendMessage`, `sendFileByUrl`, `getStateInstance`, `getSettings`, `getChats`, `getContacts`, `getGroupData`, `receiveNotification`, and `deleteNotification` (whitelisted in `src/proxy.ts`).
- **WhatsApp Split-Pane Chat UI (`src/app/dashboard/instances/[id]/instance-detail-tabs.tsx`):**
  - Live left/right WhatsApp Web layout inside the **Chats** tab with visibility-aware polling.

---

## 3. Future Enhancements

1. **Tooling & Automated E2E Tests:**
   - Align `eslint` (`^9`) with `eslint-config-next@16.5.3` so `npm run lint` runs cleanly.
   - Add `playwright.config.ts` and API integration tests covering PostgreSQL round-trips.
2. **Hardening & Multi-Tenancy:**
   - Hash admin passwords with `scrypt` / `argon2` and sign session cookies with HMAC/JWT (`AUTH_SECRET`).
   - Scope instances/chats/groups by authenticated `user.id`.
   - Validate request bodies with Zod schemas.
3. **Media Uploads & Webhook Delivery:**
   - Persist uploaded chat attachments to S3 / Cloudflare R2 instead of browser object URLs.
   - Deliver outbound webhooks to external `webhook_url` targets asynchronously with exponential backoff retries.
