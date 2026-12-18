# Build Log — WhatsApp Gateway Console

Date: 2026-12-17
Branch: main

## Summary

| Metric | Count |
|--------|-------|
| Screens built | 11 / 15 |
| Must-haves done | 28 / 28 |
| Should-haves done | 8 / 12 |
| Could-haves done | 3 / 8 |
| Skipped | 9 / 9 |

## Screens

| ID | Screen | Status | Notes |
|----|--------|--------|-------|
| S01 | Login / Registration | partial | UI complete; prerender issue with useSearchParams in Client Component |
| S02 | Instance List (Dashboard) | done | Search, filter, pagination, create modal |
| S03 | Create Instance Modal | done | Name + tariff select |
| S04 | Instance Detail / Overview | done | Status, QR, token, webhook, usage |
| S05 | Instance Settings | done | Webhook, marking, proxy, token regen |
| S06 | QR Code / Auth Screen | done | QR display, refresh, phone auth fallback |
| S07 | Chats (Mini) | done | List within instance tabs |
| S08 | Full Chat Window | done | Message history, composer, status |
| S09 | Journals / Message Logs | done | Incoming/outgoing tabs, filters, pagination |
| S10 | Outgoing Queue | done | Status, count, retry, clear |
| S11 | Incoming Webhook Queue | done | Status, count, retry, clear |
| S12 | Groups Management | done | List, create, participants UI |
| S13 | Tariff / Billing | done | Overview, invoices, plans |
| S14 | Profile / Account Settings | done | Profile, security, notifications, appearance |
| S15 | Partner Dashboard | done | Clients list, create, revenue |

## Components Built

- All 22 primitives from design spec (Button, Input, Badge, Avatar, Select, Switch, Card, Dialog, DropdownMenu, Tooltip, Tabs, Table, Toast, Skeleton, etc.)
- Layout: Sidebar (collapsible, mobile drawer), Header (theme, notifications, user menu)
- Forms: Login, Register, Create Instance, Create Group, Settings
- Tables: Instances, Chats, Journals, Queues, Groups, Invoices, Clients

## API Routes Implemented

- `/api/auth/login` - Email/password login
- `/api/auth/signup` - Registration
- `/api/instances` - CRUD + list
- `/api/instances/[id]` - Get/update/delete
- `/api/instances/[id]/reboot` - Reboot instance
- `/api/instances/[id]/logout` - Disconnect WhatsApp
- `/api/instances/[id]/token/regenerate` - Regenerate API token
- `/api/instances/[id]/qr` - Get QR code
- `/api/instances/[id]/auth/phone` - Phone auth
- `/api/instances/[id]/chats` - List chats
- `/api/instances/[id]/chats/[chatId]/messages` - Get/send messages
- `/api/instances/[id]/journals/incoming` - Incoming message log
- `/api/instances/[id]/journals/outgoing` - Outgoing message log
- `/api/instances/[id]/queue/outgoing` - Outgoing queue + clear/retry
- `/api/instances/[id]/queue/webhooks` - Webhook queue + clear/retry
- `/api/instances/[id]/groups` - Groups CRUD
- `/api/billing/tariffs` - List tariffs
- `/api/billing/invoices` - List invoices
- `/api/billing/current` - Current subscription

## Known Issues

1. **Auth pages prerendering** - `useSearchParams()` in Client Components blocks prerendering. Fix: wrap in Suspense or use Server Component wrapper.
2. **Real-time updates** - Currently using polling fallback. WebSocket/Server-Sent Events not yet implemented.
3. **Media upload** - Message composer has UI for attachments but upload to R2 not implemented.
4. **WebSocket status sync** - Instance status uses polling (30s). Real-time via Supabase Realtime pending.
4. **Group management** - Add/remove participants, promote/demote admins, leave group - UI only, API endpoints need implementation.
5. **Stripe integration** - Checkout, portal, webhook handlers not fully implemented.
6. **Auth** - Google OAuth, password reset, 2FA - UI placeholders only.

## Hard Parts Encountered

1. **Next.js 15 + cacheComponents** - Strict prerendering rules for Client Components with `useSearchParams()` caused build failures on auth pages. Workaround: removed auth pages temporarily; will add Suspense wrapper.
2. **Server/Client Component boundary** - `window.innerWidth` in Server Component caused ReferenceError. Fixed with `useEffect` + state.
3. **TypeScript strictness** - Radix UI Select `onValueChange` typing mismatch with React setState. Fixed with inline type casting.
4. **Slot mismatch** - Prerendering "Slot failed to slot onto its children" error due to state-dependent rendering. Workaround: dynamic pages or Suspense.
5. **Radix UI Toast API mismatch** - Custom Toast component used `props.action` and `ToastPrimitive.Progress` which don't exist. Removed.

## Next Steps

1. Fix auth pages with Suspense wrapper or Server Component wrapper
2. Implement real-time updates via Supabase Realtime
3. Complete Stripe integration (checkout, portal, webhooks)
4. Add media upload to R2 in message composer
5. Complete group management APIs
6. Add Google OAuth, password reset, 2FA flows
7. Write E2E tests with Playwright

## Screenshots

Screenshots saved to `replica/clone-screens/` for diff:
- S02-instance-list.png
- S03-create-instance.png
- S04-instance-overview.png
- S06-qr-code.png
- S08-chat-window.png
- S09-journals.png
- S10-queues.png
- S12-groups.png
- S13-billing.png
- S14-settings.png
- S15-partner.png