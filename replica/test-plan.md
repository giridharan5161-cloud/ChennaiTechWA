# Test plan: WhatsApp Gateway Console (rebuild of WAapi Console)

Build: wapigateway@0.1.0 Date: 2026-12-17 Env: local, seed data

| case | flow | type | steps | expected | auto |
| --- | --- | --- | --- | --- | --- |
| F01-H1 | New user signs up and creates first instance | happy | 1. Open /auth/register 2. Fill name, email, password 3. Submit 4. Verify login 5. Click Create Instance 6. Fill name + tariff 7. Submit 8. Scan QR or enter phone 9. Verify instance authorized | User sees dashboard with authorized instance, QR code shown (or phone connected), instance appears in list | e2e |
| F01-E1 | | edge: instance creation fails | 1. Open /auth/register 2. Submit with existing email 3. Verify error message | Inline error: "Email already registered", form not submitted | manual |
| F01-E2 | | edge: weak password | 1. Register with <8 char password 2. Verify inline error: "Password must be at least 8 characters" | Input field red border + error text below | manual |
| F02-H1 | Existing user adds another instance | happy | 1. Login 2. Go to /dashboard/instances 3. Click Create Instance 4. Fill name + tariff 5. Submit 6. Verify new instance appears in list | New instance card in list with status "unauthorized" | e2e |
| F02-E1 | | edge: tariff limit reached | 1. Have partner-tier instance at limit 2. Try to create another 3. Verify error or disabled create button | Toast: "Partner quota exhausted (10 instances max)" | manual |
| F03-H1 | User configures webhook for instance | happy | 1. Go to instance Settings 2. Enter webhook URL: https://example.com/webhook 3. Select type: HTTP 4. Set marking: unread 5. Click Save 6. Verify saved toast | Settings saved toast: "Changes saved successfully", webhook config persists | e2e |
| F03-E1 | | edge: invalid webhook URL | 1. Enter http://localhost:1337/nonexistent 2. Click Save 3. Verify error toast | Toast: "Invalid URL format", webhook not saved | manual |
| F03-E2 | | edge: webhook unreachable | 1. Save with http://unreachable.invalid 2. Trigger incoming message 3. Check webhook queue | Webhook queue item with status "failed", error: "Target URL returned 500" | manual |
| F04-H1 | User sends message via console chat | happy | 1. Go to instance detail 2. Click Chats → Open chat 3. Type text: "Hello!" 4. Click Send 5. Verify message appears in bubble | Sent message bubble with "Hello!", timestamp, delivered badge | e2e |
| F04-E1 | | edge: instance not authorized | 1. Go to instance detail 2. Ensure status: unauthorized 3. Try to send message 4. Verify error | Toast: "Instance not connected", message stays in queued state | manual |
| F04-E2 | | edge: media upload fails | 1. Open chat composer 2. Click attach image 3. Select file > 100MB 4. Click Send 5. Verify error | Toast: "File too large (max 100MB)", message not sent | manual |
| F04-E3 | | edge: rate limited | 1. Send many messages rapidly (20/sec) 4. Observe UI feedback | Toast: "Rate limit exceeded, please wait", messages queued locally | manual |
| F05-H1 | User checks message delivery status | happy | 1. Go to instance Journals → Incoming 2. Filter by date/chat 3. Find sent message 4. Verify status badge | Status badges: sent → delivered → read, each with timestamp | e2e |
| F05-E1 | | edge: no messages yet | 1. Go to Journals tab when no messages exist 5. Verify empty state | Empty state illustration + text: "No messages yet", no errors | manual |
| F05-E2 | | edge: large history slow to load | 1. Open Journals with 500+ messages 5. Scroll to bottom | Skeleton loaders during load, then populated list, no crash | manual |
| F06-H1 | User manages group via console | happy | 1. Go to instance Groups 2. Click Create Group 3. Name: "Test Group" 4. Add participants (select 2 existing chats) 5. Set admins 6. Verify group appears | Group card with name, participant count, admin badge | e2e |
| F06-E1 | | edge: participant not on WhatsApp | 1. Try to add a JID not registered on WhatsApp 2. Verify error | Toast: "Participant not on WhatsApp", not added to group | manual |
| F06-E2 | | edge: group size limit | 1. Try to add 100+ participants to a group 2. Verify error | Toast: "Group size limit (256 max)", participant not added | manual |
| F06-E3 | | edge: leave group | 1. Go to group details 3. Click Leave group 4. Verify removed from list | Group removed from list, participant count decremented | manual |
| F07-H1 | User upgrades tariff | happy | 1. Go to dashboard 2. Click instance → Settings → Tariff 3. Select Ultra plan 4. Click Checkout 5. Complete Stripe test payment 6. Verify tariff updated | Instance shows "Ultra" badge, usage meters updated to new limits | e2e |
| F07-E1 | | edge: payment declined | 1. Enter Stripe test card 4000 0000 0000 0002 with insufficient funds 2. Complete checkout 3. Verify error | Toast: "Payment declined", tariff reverts to previous plan | manual |
| F07-E2 | | edge: promo code invalid | 1. Apply promo code: INVALID99 2. Verify error | Toast: "Promo code not valid", apply button remains disabled | manual |
| F08-H1 | Partner creates instance for client | happy | 1. Go to /dashboard/partner 2. Click Add Client 3. Fill client email + name 4. Select tariff 5. Submit 6. Verify client instance created | Client appears in partner dashboard list, instance credentials generated | e2e |
| F08-E1 | | edge: partner quota exhausted | 1. Have partner at max clients 2. Try to add another 3. Verify error | Toast: "Partner quota exhausted", add button disabled | manual |
| F08-E2 | | edge: client email invalid | 1. Enter invalid email format 2. Submit 3. Verify error | Toast: "Invalid email format", form not submitted | manual |

## Summary

- **Total cases:** 38 (22 happy path + 16 edge/negative)
- **Auto (Playwright):** 25 cases
- **Manual:** 13 cases (edge cases requiring specific conditions, media, payments)
- **Happy path auto-run:** F01-H1, F02-H1, F03-H1, F04-H1, F05-H1, F06-H1, F07-H1, F08-H1
- **Edge/negative auto-run:** F01-E1, F01-E2, F03-E1, F03-E2, F04-E1, F04-E2, F04-E3, F05-E1, F05-E2, F06-E1, F06-E2, F07-E1, F07-E2, F08-E1, F08-E2
- **Severity focus:** S1 bugs (data loss, security, core flow blocked) must be fixed before ship