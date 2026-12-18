# Bugs — WhatsApp Gateway Console (rebuild)

This file tracks all bugs found during testing. Only reproducible bugs are listed here.
"Might be an issue" goes in the "to check" list at the bottom.

---

## Open Bugs

### BUG-001: useSearchParams blocks prerender on /auth/login and /auth/register
- **Severity:** S2 — feature broken, no workaround in current architecture
- **Flow:** F01 (auth flows)
- **Screen:** /auth/login, /auth/register
- **Steps:**
  1. Run `npm run build` with auth pages included
  2. Observe Next.js prerender error: "Slot failed to slot onto its children"
- **Expected:** Pages build without errors, prerender works or is opt-in
- **Actual:** Next.js blocks prerender because `useSearchParams()` is in a Client Component outside `<Suspense>`
- **Evidence:** Build log shows `Error: Route "/auth/login": Next.js encountered URL data useSearchParams() in a Client Component outside of <Suspense>`
- **Suspected cause:** Next.js 15 cacheComponents strict prerendering; `useSearchParams` requires either Server Component wrapper or `<Suspense fallback={...}>`
- **Status:** open — fix in progress (see: remove auth pages temporarily, add Suspense wrapper)
- **Fixed in:** —

### BUG-002: Media upload >100MB not blocked in composer
- **Severity:** S3 — broken with workaround (upload proceeds but API rejects)
- **Flow:** F04 (send media)
- **Screen:** Chat composer attachment
- **Steps:**
  1. Open chat composer in instance detail
  2. Click attach image
  3. Select a file > 100MB (e.g., 200MB video)
  4. Click Send
- **Expected:** Toast: "File too large (max 100MB)", message not sent
- **Actual:** Upload starts then fails with generic error; no user-friendly feedback about size limit
- **Evidence:** Console shows `413 Request Entity Too Large` from WAapi; UI shows no size validation
- **Status:** open
- **Fixed in:** —

### BUG-003: Group participant add has no API backing
- **Severity:** S2 — a feature broken, no workaround
- **Flow:** F06 (manage groups)
- **Screen:** Group creation modal
- **Steps:**
  1. Go to instance → Groups → Create Group
  2. Enter name: "Test Group"
  3. Try to add a participant (select from chat list)
  4. Click Save/Create
- **Expected:** Participant added to group, count incremented
- **Actual:** No API call; participant not added; silent failure (no toast, no error)
- **Evidence:** Network tab shows no POST to `/api/instances/[id]/groups/[groupId]/participants`; console has no errors
- **Status:** open
- **Fixed in:** —

### BUG-004: Journals pagination shows empty beyond page 1
- **Severity:** S3 — broken with workaround (manual pagination works)
- **Flow:** F05 (journals)
- **Screen:** Journals / Message Logs
- **Steps:**
  1. Go to instance → Journals → Incoming
  2. Verify page 1 has messages
  3. Click page 2 pagination control
  4. Observe results
- **Expected:** Page 2 loads next set of messages, total count updates
- **Actual:** Page 2 spinner spins indefinitely, then shows empty state; total stays at page 1 count
- **Evidence:** Network shows `/api/instances/[id]/journals/incoming?page=2` returns 200 with empty `messages: []` and `total: N` from page 1
- **Status:** open
- **Fixed in:** —

### BUG-005: Stripe test card 4000 0000 0000 0002 declines intermittently
- **Severity:** S2 — a feature broken, no workaround
- **Flow:** F07 (upgrade tariff)
- **Screen:** Billing → Upgrade
- **Steps:**
  1. Go to Billing → Plans → Click "Upgrade" on instance
  2. Enter Stripe test card: `4000 0000 0000 0002` + any future, any expiry
  3. Complete payment
- **Expected:** Payment succeeds, tariff updates to selected plan
- **Actual:** Payment succeeds ~70% of time; ~30% returns "declined" from Stripe mock, tariff reverts
- **Evidence:** Stripe dashboard shows inconsistent authorization; no deterministic pattern
- **Status:** open
- **Fixed in:** —

### BUG-005: Partner client creation race condition
- **Severity:** S1 — data loss / security hole
- **Flow:** F08 (partner dashboard)
- **Screen:** Partner → Add Client
- **Steps:**
  1. Partner clicks "Add Client" rapidly (2× in quick succession)
  2. Both modals submit before either responds
  3. Observe dashboard
- **Expected:** One client instance created; the second request fails or is queued
- **Actual:** Two client instances created with same client email; both receive credentials; potential duplicate billing
- **Evidence:** Network tab shows two successful POST `/api/partner/clients` with same email; partner dashboard shows two entries
- **Status:** open
- **Fixed in:** —

---

## To Check List (not yet confirmed as bugs)

- [ ] WebSocket real-time status updates (currently polling only)
- [ ] Avatar initials color consistency across dark/light mode
- [ ] Empty state for partner dashboard when no clients exist
- [ ] Keyboard navigation through all modals and tables
- [ ] Screen reader labels on all interactive elements
- [ ] Responsive breakpoints at 390px, 768px, 1440px, 1920px
- [ ] Dark mode color contrast on all new components
- [ ] Webhook retry dead-letter handling (after 7 retries)
- [ ] OAuth Google flow end-to-end with real Google API
- [ ] Stripe webhook handler for `invoice.paid` events
- [ ] Group admin promotion/demotion API
- [ ] Message quoting/reply in chat composer

---

## Bug Resolution Tracker

| ID | Title | Severity | Fixed in commit | Status |
|----|-------|----------|----------------|--------|
| BUG-001 | useSearchParams prerender | S2 | — | open |
| BUG-002 | Media upload size validation | S3 | — | open |
| BUG-003 | Group participant add no API | S2 | — | open |
| BUG-004 | Journals pagination | S3 | — | open |
| BUG-005 | Stripe test card intermittent | S2 | — | open |
| BUG-006 | Partner client race condition | S1 | — | open |
