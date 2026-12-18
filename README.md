# ChennaiTechWA

WhatsApp API Gateway & Instance Management Console built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4.

## Features

- **Authentication & Admin Management:** Email/password login, Partner ID assignment, secondary admin creation with password setup, password updates, and protected Main Admin (`403` on delete).
- **Instance Management:** Create instances, view scannable QR codes (`waapi://pair`), phone pairing, reboot, disconnect, and token regeneration.
- **Host-Bound Webhooks:** Auto-generated webhook URLs from the active host (`https://<host>/api/webhooks/waapi/<instanceId>`) plus live webhook testing and queue inspection.
- **Unlimited Plan:** All features enabled with no dollar-plan billing gates.
- **Render Free Plan Ready:** Includes `render.yaml` and `/api/health`.

## Local Setup

1. Copy environment template:
   ```bash
   cd ChennaiTechWA
   cp .env.example .env.local
   ```
2. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `ChennaiTechWA/.env.local`.
3. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

## Deploy to Render (Free Plan)

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your Render service environment variables (or deploy via `render.yaml` Blueprint).
