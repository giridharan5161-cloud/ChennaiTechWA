# ChennaiTechWA

WhatsApp API Gateway & Instance Management Console built with Next.js 16 (`Turbopack`), React 19, TypeScript, Tailwind CSS v4, `@whiskeysockets/baileys`, and PostgreSQL.

## Automatic Domain Detection (Zero Hardcoded URLs)

There is **no hardcoded hosting URL** anywhere in the codebase. Wherever you deploy—**Render Free**, **AWS (EC2 / Lightsail / ECS)**, **Oracle Cloud**, **Koyeb**, or your own custom domain—all URLs adapt automatically:

- **API URL & Send Message URL:** Built automatically from the active domain (`window.location.origin`).
- **Auto-Generated Webhook URL:** Built automatically from `NEXT_PUBLIC_APP_URL` (optional) or the incoming `Host` / `X-Forwarded-Host` and `X-Forwarded-Proto` headers (`https://your-domain.com/api/webhooks/waapi/<instanceId>`).
- **Green-API Compatible Endpoints:**
  - `POST https://your-domain.com/waInstance{idInstance}/sendMessage/{token}`
  - `POST https://your-domain.com/waInstance{idInstance}/sendFileByUrl/{token}`
  - `GET  https://your-domain.com/waInstance{idInstance}/getStateInstance/{token}`
  - `GET  https://your-domain.com/waInstance{idInstance}/getSettings/{token}`
  - `GET  https://your-domain.com/waInstance{idInstance}/getChats/{token}` & `getContacts/{token}`
  - `GET  https://your-domain.com/waInstance{idInstance}/receiveNotification/{token}` & `DELETE .../deleteNotification/{token}/{receiptId}`
  - `POST https://your-domain.com/api/v1/{idInstance}/sendMessage/{token}`

*(If you migrate an existing PostgreSQL database to a new domain, click **Auto-generate from host** + **Save** once on existing instances to refresh their saved webhook URL; new instances always use the new domain automatically.)*

---

## Features

- **Live WhatsApp Web (`@whiskeysockets/baileys`):** Real QR pairing, QR refresh, phone pairing code, auto-reconnect on transient drops, and persistent Baileys auth keys in PostgreSQL.
- **WhatsApp-Style Split-Pane Chat Box & Group Sync:** Live two-column WhatsApp chat interface in the **Chats** tab, quick phone chat creation, honest `503` / `Failed` status when disconnected, and real WhatsApp group sync.
- **PostgreSQL Persistence (`DATABASE_URL`):** Auto-creates `ctwa_users`, `ctwa_instances`, `ctwa_chats`, `ctwa_messages`, `ctwa_groups`, `ctwa_baileys_auth`, and `ctwa_webhooks` automatically on first request (no manual SQL migration needed). Falls back to memory when `DATABASE_URL` is empty.
- **Admin Management & Unlimited Plan:** Partner ID assignment, secondary admin creation, password updates, Main Admin delete protection (`403`), and all features unlocked.

---

## PostgreSQL Database Setup

Connecting PostgreSQL preserves all admin accounts, password changes, instances, API tokens, WhatsApp QR sessions, chats, messages, and groups across restarts or domain migrations.

### Option A — Managed Cloud PostgreSQL (Neon / Supabase / AWS RDS)

1. Provision a PostgreSQL database (for example [neon.tech](https://neon.tech) free tier, [supabase.com](https://supabase.com), or **AWS RDS PostgreSQL**).
2. Copy the PostgreSQL connection URI (`postgresql://user:password@host:5432/dbname?sslmode=require`).
3. Set `DATABASE_URL` in your hosting environment variables (or `.env.local` locally).
4. Start the app — all tables are created **automatically** by `ensureDatabaseSchema()` in `src/lib/db.ts`.

### Option B — Local PostgreSQL (Docker)

```bash
docker run --name ctwa-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=chennaitechwa -p 5432:5432 -d postgres:16
```

Set in `.env.local`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/chennaitechwa?sslmode=disable
```

---

## Local Setup & How to Check Locally

> **Fast local testing (no `"Compiling..."` wait):** Use `npm run build && npm run start` instead of `npm run dev` so every page and API route is pre-compiled, matching paid production hosting speed.

### 1. Configure `.env.local`

```bash
cp .env.example .env.local
```

Set your credentials:

```env
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=your-strong-password
ADMIN_NAME=ChennaiTechWA
ADMIN_PARTNER_ID=CTWA-PARTNER-001
# Optional: leave empty for automatic domain detection
NEXT_PUBLIC_APP_URL=
# Optional: PostgreSQL URI (leave empty for local in-memory mode)
DATABASE_URL=
```

### 2. Install & Run

```bash
npm install
npm run dev
```

For production check before deploying:

```bash
npx next typegen
npx tsc --noEmit
npm run build
npm run start
```

Open `http://localhost:3000`.

### 3. Local Verification Checklist

1. **Check Health & Database Status (`/api/health`):**
   ```bash
   curl http://localhost:3000/api/health
   ```
   - With `DATABASE_URL`: `{"ok":true,"status":"healthy","database":"postgresql","timestamp":"..."}`
   - Without `DATABASE_URL`: `{"ok":true,"status":"healthy","database":"memory","timestamp":"..."}`
2. **Verify Persistence Across Restarts:**
   Sign in at `http://localhost:3000/auth/login`, create an instance or admin, restart the server (`Ctrl+C` then `npm run start`), and confirm everything stays saved when `DATABASE_URL` is configured.
3. **Verify Live WhatsApp QR, Chats & Groups:**
   - Open an instance → **Overview** → scan the **QR code** via WhatsApp mobile (**Linked Devices → Link a Device**).
   - Open **Groups** → click **Sync Groups** to verify joined `@g.us` groups load.
   - Open **Chats** → click **+** to start a chat or send a message from another phone and watch the WhatsApp split-pane thread update.
4. **Verify Green-API Endpoints Locally:**
   ```bash
   curl http://localhost:3000/waInstance<ID_INSTANCE>/getStateInstance/<TOKEN>
   curl http://localhost:3000/waInstance<ID_INSTANCE>/getChats/<TOKEN>
   curl -X POST http://localhost:3000/waInstance<ID_INSTANCE>/sendMessage/<TOKEN> \
     -H "Content-Type: application/json" \
     -d '{"chatId":"919876543210@s.whatsapp.net","message":"Hello from ChennaiTechWA!"}'
   ```

---

## Deploying Easily (Render Free for Testing / Paid Always-On Host for Production)

### Option 1 — Render (Free Plan — Testing Only)

Use Render Free only for initial testing (it sleeps after 15 minutes idle). For live customers, use an always-on paid Node.js host (Option 2).

1. Push to GitHub and create a Web Service from `render.yaml`.
2. Add environment variables in Render Dashboard: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATABASE_URL`, and `NODE_OPTIONS=--max-old-space-size=460`.
3. Optionally add a free 5-minute uptime check hitting `https://your-domain.com/api/health` while testing on Render Free.

### Option 2 — Paid Always-On Hosting (AWS EC2 / Lightsail / VPS — Recommended for Production)

Moving to AWS EC2/Lightsail (Ubuntu + Node 20+) requires **no code changes** — just 4 automatic steps:

1. **Install Node 20+, clone repo, and set `.env.local` (or systemd env vars):**
   ```bash
   git clone https://github.com/nicoomr14-art/ChennaiTechWA.git
   cd ChennaiTechWA
   cp .env.example .env.local
   # Set ADMIN_EMAIL, ADMIN_PASSWORD, DATABASE_URL (and optionally NEXT_PUBLIC_APP_URL=https://your-domain.com)
   ```
2. **Build and run continuously with PM2:**
   ```bash
   npm ci
   npm run build
   npm install -g pm2
   pm2 start npm --name chennaitechwa -- run start
   pm2 save
   ```
3. **Point your domain via Nginx / ALB HTTPS reverse proxy** to `http://127.0.0.1:3000` forwarding `Host` and `X-Forwarded-Proto`:
   ```nginx
   location / {
     proxy_pass http://127.0.0.1:3000;
     proxy_set_header Host $host;
     proxy_set_header X-Forwarded-Host $host;
     proxy_set_header X-Forwarded-Proto $scheme;
     proxy_http_version 1.1;
     proxy_set_header Upgrade $http_upgrade;
     proxy_set_header Connection "upgrade";
   }
   ```
4. All **API URLs** and **Webhook URLs** automatically use `https://your-domain.com` immediately.

### Option 3 — External Green-API App Configuration

In any external site using **Provider: `GreenAPI`**:
- **API URL:** `https://your-domain.com` *(base domain only — never append `/api/v1/...` or `/sendMessage/...`)*
- **Instance ID:** copied from Instance **Overview**
- **Token:** copied from Instance **Overview**

> **Note on Vercel:** Vercel uses short-lived serverless functions without persistent WebSockets, so live `@whiskeysockets/baileys` WhatsApp sockets require a continuous Node.js server (Render Free + keep-alive ping, AWS EC2/Lightsail, Koyeb, or Oracle Cloud VM).
