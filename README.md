# ChennaiTechWA

WhatsApp API Gateway & Instance Management Console built with Next.js 16 (`Turbopack`), React 19, TypeScript, Tailwind CSS v4, `@whiskeysockets/baileys`, and PostgreSQL.

## Features

- **Live WhatsApp Web (`@whiskeysockets/baileys`):** Real scannable QR code pairing, QR refresh, phone pairing code, auto-reconnect on transient disconnects, and persistent Signal/Baileys session state.
- **WhatsApp-Style Split-Pane Chat Box & Group Sync:** Multi-pane live chat list + message thread in the **Chats** tab (plus full-page chat view), start-new-chat by phone number, real failed/sent delivery status (`503` when disconnected), and real WhatsApp group fetching (`groupFetchAllParticipating`).
- **Green-API Compatible Endpoints + Direct API:**
  - `POST /waInstance{idInstance}/sendMessage/{token}`
  - `POST /waInstance{idInstance}/sendFileByUrl/{token}`
  - `GET /waInstance{idInstance}/getStateInstance/{token}`
  - `GET /waInstance{idInstance}/getSettings/{token}`
  - `GET /waInstance{idInstance}/getChats/{token}` & `getContacts/{token}` (auto-discovers `@g.us` groups)
  - `GET /waInstance{idInstance}/receiveNotification/{token}` & `DELETE /waInstance{idInstance}/deleteNotification/{token}/{receiptId}`
  - `POST /api/v1/{idInstance}/sendMessage/{token}`
- **PostgreSQL Persistence (`DATABASE_URL`):** Auto-creates `ctwa_users`, `ctwa_instances`, `ctwa_chats`, `ctwa_messages`, `ctwa_groups`, `ctwa_baileys_auth`, and `ctwa_webhooks` tables automatically on startup (falls back to memory/`.wa-sessions` when `DATABASE_URL` is empty).
- **Authentication & Admin Management:** Email/password login, Partner ID assignment, secondary admin creation, password changes, and Main Admin delete protection (`403`).
- **Host-Bound Webhooks & Unlimited Plan:** Auto-generated webhook URLs (`https://<host>/api/webhooks/waapi/<instanceId>`), unlimited quota/features, and `render.yaml` deployment support.

---

## PostgreSQL Database Setup

Without `DATABASE_URL`, ChennaiTechWA runs in **in-memory + local `.wa-sessions/`** mode (resets when cloud hosts like Render Free sleep/restart). Connecting PostgreSQL keeps your logins, admins, instances, tokens, WhatsApp QR session, chats, messages, and groups permanent across restarts.

### Option A — Free Cloud PostgreSQL with Neon (Recommended for Render)

1. Go to [neon.tech](https://neon.tech) and create a free project (no 30-day expiry on free tier).
2. Copy the **Connection String** (looks like `postgresql://user:password@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`).
3. Add it to:
   - **Local testing:** `.env.local` → `DATABASE_URL=postgresql://...`
   - **Render deployment:** Render Dashboard → Your Service → **Environment** → Add `DATABASE_URL`.
4. Start or redeploy the app — tables (`ctwa_*`) are created **automatically** by `ensureDatabaseSchema()` in `src/lib/db.ts` (no manual SQL scripts required).

*(Supabase free Postgres connection strings work the same way — use the **Session pooler / Direct connection** URI in `DATABASE_URL`.)*

### Option B — Local PostgreSQL (Docker or Local Postgres)

If running PostgreSQL locally on Windows/macOS/Linux:

```bash
# Example using Docker
docker run --name ctwa-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=chennaitechwa -p 5432:5432 -d postgres:16
```

Set in `.env.local`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/chennaitechwa?sslmode=disable
```

---

## Local Setup & How to Check Locally

### 1. Configure `.env.local`

Copy `.env.example` to `.env.local` and set your credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=your-strong-password
ADMIN_NAME=ChennaiTechWA
ADMIN_PARTNER_ID=CTWA-PARTNER-001
DATABASE_URL=postgresql://...   # leave empty to run in local memory mode
```

### 2. Install & Run Locally

```bash
npm install
npm run dev
```

For production verification (recommended before pushing):

```bash
npx next typegen
npx tsc --noEmit
npm run build
npm run start
```

Open `http://localhost:3000`.

### 3. Local Verification Checklist

1. **Verify Server & Database Connection (`/api/health`):**
   Open `http://localhost:3000/api/health` or run:
   ```bash
   curl http://localhost:3000/api/health
   ```
   - Expected with `DATABASE_URL` set:
     `{"ok":true,"status":"healthy","database":"postgresql","timestamp":"..."}`
   - Expected without `DATABASE_URL`:
     `{"ok":true,"status":"healthy","database":"memory","timestamp":"..."}`

2. **Verify Admin Login & Persistence:**
   - Sign in at `http://localhost:3000/auth/login` using `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`.
   - Create an instance or secondary admin, then restart the server (`Ctrl+C`, `npm run start`) — if `DATABASE_URL` is configured, your admins, instances, and passwords remain intact.

3. **Verify Live WhatsApp QR Pairing & Chats / Groups:**
   - Open your instance → **Overview** → scan the **QR code** with WhatsApp mobile (**Linked Devices → Link a Device**).
   - Once **Connected**:
     - Open **Groups** tab → click **Sync Groups** to verify real `@g.us` groups appear.
     - Open **Chats** tab → click **+** to start a chat or send a test message from another phone and verify the split-pane thread updates.

4. **Verify Green-API Integration Locally:**
   Use Base API URL `http://localhost:3000`, your **Instance ID**, and **API Token**:

   ```bash
   # 1) Check state
   curl http://localhost:3000/waInstance<ID_INSTANCE>/getStateInstance/<TOKEN>

   # 2) Discover chats & groups
   curl http://localhost:3000/waInstance<ID_INSTANCE>/getChats/<TOKEN>

   # 3) Send message
   curl -X POST http://localhost:3000/waInstance<ID_INSTANCE>/sendMessage/<TOKEN> \
     -H "Content-Type: application/json" \
     -d '{"chatId":"919876543210@s.whatsapp.net","message":"Hello from local ChennaiTechWA!"}'
   ```

   *(If WhatsApp is disconnected, `sendMessage` honestly returns HTTP `503` with `status: "failed"` instead of faking delivery.)*

---

## Deploying to Render (Free Plan)

1. Push to GitHub and deploy using `render.yaml` Blueprint (or Node Web Service).
2. Add Environment Variables in Render:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
   - `DATABASE_URL` (Neon or Supabase Postgres URI)
   - `NODE_OPTIONS=--max-old-space-size=460`
3. **Prevent 15-Minute Render Free Sleep (Important):**
   - Create a free monitor in [UptimeRobot](https://uptimerobot.com) or [cron-job.org](https://cron-job.org) to ping `https://<your-service>.onrender.com/api/health` every **5 minutes**.
4. **Configuring External Green-API Clients:**
   - **Provider:** `GreenAPI`
   - **API URL:** `https://<your-service>.onrender.com` *(Base URL only — do NOT append `/api/v1/...` or `/sendMessage/...`)*
   - **Instance ID:** copied from Instance **Overview**
   - **Token:** copied from Instance **Overview**

---

## Hosting Note (Vercel vs Persistent Node Server)

- **Vercel** runs short-lived serverless functions with no persistent WebSocket or local disk, so it cannot host live `@whiskeysockets/baileys` WhatsApp sockets directly.
- Use a **persistent Node.js host** with `DATABASE_URL`: **Render Free (+ 5-min `/api/health` ping)**, **Koyeb**, or **Oracle Cloud Always Free VM**.
