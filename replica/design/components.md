# Component Specs — WhatsApp Gateway Console

Every component from `replica/recon.md` with variants, states, tokens, a11y, and screen references.

---

## Button

**Variants:** primary, secondary, ghost, danger, icon-only
**Sizes:** sm (32px h), md (40px h), lg (48px h)
**States:** default, hover, active, focus-visible, disabled, loading
**Tokens:**
- primary: `bg-accent text-on-accent`
- secondary: `bg-surface text-text border border-input`
- ghost: `bg-transparent text-text hover:bg-border`
- danger: `bg-danger text-on-accent`
- icon-only: square, `p-2` (sm), `p-2.5` (md), `p-3` (lg)
- radius: `radius-md`, font: `text-sm font-medium`
- focus: `shadow-focus`
- loading: spinner 16px, keeps label for SR

**A11y:** real `<button>`, `aria-disabled` when loading, `aria-busy` on async, focus ring visible, keyboard Space/Enter activates
**Used on:** S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14, S15

---

## Input

**Variants:** text, email, password, url, number, search, textarea
**Sizes:** sm (36px h), md (40px h), lg (44px h)
**States:** default, hover, focus, error, disabled, filled, read-only
**Tokens:**
- `bg-surface text-text border border-input placeholder:text-muted`
- focus: `border-border-focus shadow-focus`
- error: `border-danger focus:border-danger focus:shadow-[0_0_0_3px_var(--color-danger-light)]`
- disabled: `bg-border cursor-not-allowed`
- radius: `radius-md`, font: `text-sm`
- icon leading/trailing: `size-4 text-muted`

**A11y:** `<label>` with `for` matching `id`, `aria-invalid` + `aria-describedby` on error, `aria-readonly`, autocomplete attrs, Enter submits form
**Used on:** S01, S03, S05, S06, S07, S08, S13, S14

---

## Select / Dropdown

**Variants:** single, multi, with-search, async
**Sizes:** sm (36px h), md (40px h), lg (44px h)
**States:** default, hover, open, focus, error, disabled, loading
**Tokens:**
- trigger: same as Input
- dropdown: `bg-surface-elevated border border-input shadow-lg radius-md p-1 max-h-60 overflow-auto`
- option: `px-3 py-2 text-sm hover:bg-accent-light text-accent focus:bg-accent-light`, selected: `bg-accent-light text-accent font-medium`
- group label: `px-3 py-1 text-xs font-medium text-muted uppercase`
- multi: chips in trigger, `bg-accent-light text-accent radius-pill px-2 py-0.5`
- search input: `w-full px-3 py-2 text-sm border-b border-input`

**A11y:** `<select>` native for simple, combobox pattern for custom (role=combobox, aria-expanded, aria-controls, aria-activedescendant), keyboard ArrowUp/Down, Home/End, Esc closes, Type-ahead
**Used on:** S03 (tariff), S05 (webhook type, marking), S09, S10, S11 filters

---

## Table

**Variants:** default, sortable, filterable, paginated, with-actions, striped, dense
**States:** loading, empty, filled, error, row-hover, row-selected
**Tokens:**
- container: `overflow-x-auto`
- table: `w-full border-collapse text-sm`
- th: `px-4 py-3 text-left font-medium text-muted bg-surface border-b border-input sticky top-0`
- td: `px-4 py-3 border-b border-border/50`
- tr:hover: `bg-border/30`
- tr.selected: `bg-accent-light`
- sortable th: `cursor-pointer select-none hover:bg-border/50`
- sort icon: `ml-1 size-4 text-muted`
- pagination: flex gap-1, page btn `px-3 py-1.5 radius-md hover:bg-border`, active `bg-accent text-on-accent`
- empty: `py-12 text-center text-muted` with icon

**A11y:** `<table>` with `<thead>`/`<tbody>`, `scope="col"` on th, `aria-sort` on sortable, pagination `nav aria-label="Pagination"`, row actions in `<td>` with button
**Used on:** S02, S09, S10, S11, S12, S15

---

## Modal

**Variants:** small (400px), medium (560px), large (720px), full (90vw), confirmation
**States:** closed, opening, open, closing
**Tokens:**
- backdrop: `fixed inset-0 bg-scrim z-[var(--z-modal-backdrop)]`
- panel: `fixed z-[var(--z-modal)] bg-surface radius-lg shadow-xl max-h-[90vh] flex flex-col`
- header: `px-6 py-4 border-b border-border flex items-center justify-between`
- title: `text-lg font-semibold`
- close: icon-only ghost button, `aria-label="Close"`
- body: `px-6 py-4 overflow-y-auto`
- footer: `px-6 py-4 border-t border-border flex justify-end gap-3`
- confirmation: icon `size-12 text-warning`, destructive action = danger button

**A11y:** `role="dialog" aria-modal="true" aria-labelledby="modal-title"`, focus trap, focus first focusable on open, Esc closes, restore focus on close, backdrop click closes (except confirmation)
**Used on:** S03, S06, S12 (create group), confirmations (delete, logout, clear queue)

---

## Badge / Status Pill

**Variants:** default, success, warning, danger, info, neutral, pulsing
**Sizes:** sm (20px h), md (24px h)
**Tokens:**
- base: `inline-flex items-center gap-1.5 px-2.5 py-0.5 radius-pill text-xs font-medium`
- default: `bg-border text-text-muted`
- success: `bg-success-light text-success`
- warning: `bg-warning-light text-warning`
- danger: `bg-danger-light text-danger`
- info: `bg-info-light text-info`
- neutral: `bg-border text-text-muted`
- pulsing: `animate-pulse` (connecting state)

**A11y:** not focusable, conveys status via color + text, ensure 4.5:1 contrast, `aria-label` if icon-only
**Used on:** S02, S04, S09, S10, S11, S12

---

## Tabs

**Variants:** horizontal, vertical, with-icons, underline, enclosed
**States:** active, inactive, disabled
**Tokens:**
- list: `flex gap-1` (enclosed) or `flex border-b border-border` (underline)
- trigger: `px-4 py-3 text-sm font-medium transition-colors`
  - underline active: `text-accent border-b-2 border-accent -mb-px`
  - enclosed active: `bg-accent-light text-accent radius-md`
  - inactive: `text-muted hover:text-text`
  - disabled: `text-border cursor-not-allowed`
- panel: `py-4`

**A11y:** `role="tablist"`, `role="tab" aria-selected aria-controls`, `role="tabpanel" aria-labelledby`, keyboard: ArrowLeft/Right (horizontal), ArrowUp/Down (vertical), Home/End, Tab enters panel
**Used on:** S04 (instance tabs), S13, S14

---

## QR Code Display

**Variants:** static, auto-refresh (30s), with-phone-auth
**Sizes:** 200px, 256px, 300px
**States:** loading, ready, expired, error, scanned-connecting
**Tokens:**
- container: `flex flex-col items-center gap-4 p-6`
- image: `bg-surface p-4 radius-lg shadow-sm border border-border`
- loading: skeleton same size, `animate-pulse`
- expired: danger badge + refresh button
- scanned: success badge + spinner + "Connecting..."
- phone auth: divider + phone input + send code button

**A11y:** `aria-live="polite"` for status changes, alt text "QR code for WhatsApp authentication", refresh button `aria-label="Refresh QR code"`
**Used on:** S04, S06

---

## Message Composer

**Variants:** text, media, buttons, location, contact, poll
**States:** empty, typing, attaching, sending, sent, error
**Tokens:**
- container: `flex gap-2 p-4 border-t border-border bg-surface`
- input area: `flex-1 flex gap-2`
- text input: `flex-1 min-h-[44px] max-h-48 px-4 py-3 bg-bg border border-input radius-lg resize-none text-base`
- attachments: horizontal scroll `gap-2`, preview `w-20 h-20 radius-md object-cover relative`
- attachment remove: `absolute -top-1 -right-1 size-5 bg-danger/90 text-on-accent radius-full flex items-center justify-center`
- send button: icon-only primary, disabled when empty
- toolbar: `flex gap-1` (media, location, contact, buttons, poll)
- toolbar btn: icon-only ghost, `aria-label`

**A11y:** `role="textbox" contenteditable` or `<textarea>`, Enter sends, Shift+Enter newline, `aria-multiline`, attachments announced, send button `aria-label="Send message"`
**Used on:** S07, S08

---

## Pagination

**Variants:** simple, with-page-size, with-total
**Sizes:** sm, md
**States:** first, middle, last, disabled
**Tokens:**
- container: `flex items-center justify-center gap-1`
- page btn: `w-8 h-8 flex items-center justify-center radius-md text-sm font-medium`
  - active: `bg-accent text-on-accent`
  - inactive: `text-muted hover:text-text hover:bg-border`
  - disabled: `text-border cursor-not-allowed`
- ellipsis: `px-2 text-muted`
- page size select: `w-auto px-3 py-1.5 text-sm border border-input radius-md`
- total: `text-sm text-muted`

**A11y:** `nav aria-label="Pagination"`, `aria-current="page"` on active, `aria-label="Page X"` on buttons, `aria-disabled` on disabled
**Used on:** S09, S10, S11, S12, S15

---

## Toast / Notification

**Variants:** success, error, warning, info, loading
**Positions:** top-right, top-left, bottom-right, bottom-left, top-center
**States:** entering, visible, dismissing, dismissed
**Tokens:**
- container: `fixed gap-2 p-4 z-[var(--z-toast)] pointer-events-none`
- toast: `pointer-events-auto min-w-[280px] max-w-[420px] px-4 py-3 radius-lg shadow-lg flex items-start gap-3 animate-in slide-in-from-right duration-200`
  - success: `bg-success-light border-l-4 border-success`
  - error: `bg-danger-light border-l-4 border-danger`
  - warning: `bg-warning-light border-l-4 border-warning`
  - info: `bg-info-light border-l-4 border-info`
  - loading: `bg-surface border-l-4 border-accent`
- icon: `size-5 shrink-0 mt-0.5`
- content: `flex-1 min-w-0`
- title: `font-medium text-text`
- message: `text-sm text-muted mt-0.5`
- close: icon-only ghost, `ml-2`
- progress bar: `absolute bottom-0 left-0 h-0.5 bg-current/20 animate-linear`

**A11y:** `role="status" aria-live="polite"` (success/info), `role="alert" aria-live="assertive"` (error/warning), close button `aria-label="Dismiss"`, auto-dismiss 5s (configurable), pause on hover
**Used on:** all (async actions)

---

## Sidebar / Navigation

**Variants:** collapsible, fixed, mobile-drawer
**States:** expanded, collapsed, mobile-open, mobile-closed
**Tokens:**
- desktop: `fixed inset-y-0 left-0 z-[var(--z-sticky)] w-[var(--sidebar-width)] bg-surface border-r border-border flex flex-col transition-width duration-base`
  - collapsed: `w-[var(--sidebar-collapsed-width)]`
- logo area: `h-[var(--header-height)] px-4 border-b border-border flex items-center justify-between`
- nav: `flex-1 px-3 py-4 space-y-1 overflow-y-auto`
- nav item: `flex items-center gap-3 px-3 py-2.5 radius-md text-sm font-medium text-muted hover:text-text hover:bg-border transition-colors`
  - active: `bg-accent-light text-accent`
  - collapsed: tooltip on hover, icon only
- mobile drawer: `fixed inset-y-0 left-0 z-[var(--z-modal)] w-[var(--sidebar-width)] bg-surface shadow-xl transform transition-transform`
  - open: `translate-x-0`, closed: `-translate-x-full`

**A11y:** `<nav aria-label="Main navigation">`, `aria-current="page"` on active, mobile: backdrop, focus trap, `aria-label="Close sidebar"` on close btn
**Used on:** S02, S04, S13, S14, S15

---

## Avatar / Logo

**Variants:** user, instance, group, contact, placeholder
**Sizes:** xs (24px), sm (32px), md (40px), lg (48px), xl (64px), 2xl (96px)
**States:** loaded, fallback (initials), loading, error
**Tokens:**
- base: `inline-flex items-center justify-center bg-border radius-full overflow-hidden font-medium`
- colors: deterministic from hash (name/id) — 10 pastel bg + contrasting text
- fallback: initials (2 char), uppercase
- loading: `animate-pulse bg-border/50`
- group: stacked circles (max 3) or single with count badge

**A11y:** `alt=""` if decorative, `alt="Name"` if informative, `role="img" aria-label` for fallback
**Used on:** S04, S07, S08, S12, S14

---

## Accordion / Collapse

**Variants:** single (only one open), multiple
**States:** closed, opening, open, closing, disabled
**Tokens:**
- item: `border border-border radius-md overflow-hidden`
- trigger: `w-full px-4 py-3 flex items-center justify-between text-sm font-medium text-text hover:bg-border/50 focus:bg-border/50`
- icon: `size-5 text-muted transition-transform duration-fast`, open: `rotate-180`
- content: `px-4 pb-4 text-muted overflow-hidden`
- disabled: `opacity-50 pointer-events-none`

**A11y:** `<h3><button aria-expanded aria-controls>` pattern, `id` on content, `role="region"`, keyboard Space/Enter toggles
**Used on:** S05 (settings sections), FAQ

---

## Code Block / Token Display

**Variants:** single-line, multi-line, masked (token), copyable
**States:** default, copied, copied-toast
**Tokens:**
- container: `relative bg-bg border border-border radius-md overflow-hidden font-mono text-sm`
- code: `p-4 overflow-x-auto`
- copy button: `absolute top-2 right-2 icon-only ghost opacity-0 hover:opacity-100 transition-opacity`
- copied: `text-success` icon, toast "Copied!"
- masked: `letter-spacing-2`, reveal toggle (eye icon)

**A11y:** `<pre><code>`, copy button `aria-label="Copy to clipboard"`, `aria-live="polite"` for copied toast
**Used on:** S04 (instance ID/token), S05 (webhook secret)

---

## Skeleton / Loading Placeholder

**Variants:** text (lines), card, table-row, avatar, circular
**States:** animating (pulse or wave)
**Tokens:**
- base: `bg-border/50 radius-md animate-pulse`
- text: `h-4 w-full` (multiple with gap-2)
- card: `h-48 w-full radius-lg`
- table-row: `h-12`
- avatar: `rounded-full`
- wave: `bg-gradient-to-r from-border/50 via-border/20 to-border/50 bg-[length:200%_100%] animate-[shimmer_1.5s_infinite]`

**A11y:** `aria-hidden="true"`, `role="status" aria-label="Loading"` on container
**Used on:** all screens during data fetch

---

## Dropdown Menu

**Variants:** default, with-dividers, with-icons, with-shortcuts, right-aligned
**States:** closed, opening, open, closing
**Tokens:**
- trigger: any button
- panel: `absolute z-[var(--z-dropdown)] mt-1 min-w-[180px] bg-surface-elevated border border-border radius-md shadow-lg py-1 overflow-hidden`
- item: `flex items-center gap-2 px-3 py-2 text-sm text-text hover:bg-border cursor-pointer`
  - disabled: `text-border cursor-not-allowed`
  - dangerous: `text-danger hover:bg-danger-light`
- divider: `my-1 border-t border-border`
- shortcut: `ml-auto text-xs text-muted font-mono`
- icon: `size-4 text-muted`

**A11y:** `role="menu"`, `role="menuitem"`, `aria-haspopup="menu" aria-expanded` on trigger, keyboard: ArrowDown opens, ArrowUp/Down navigates, Enter/Space selects, Esc closes, Home/End jumps
**Used on:** S02 (instance actions), S04, S09, S10, S11, S12, S15

---

## Tooltip

**Variants:** default, with-arrow
**Positions:** top, bottom, left, right (auto-flip)
**States:** hidden, visible
**Tokens:**
- content: `absolute z-[var(--z-tooltip)] px-2.5 py-1.5 text-xs text-text-inverse bg-text radius-sm shadow-md whitespace-nowrap`
- arrow: `absolute size-2.5 rotate-45 bg-text`
- delay: show 200ms, hide 100ms

**A11y:** `role="tooltip"`, `aria-describedby` on trigger, not focusable, keyboard: focus trigger shows, Esc hides
**Used on:** S02 (collapsed sidebar), S04, S12, toolbar icons

---

## Empty State

**Variants:** illustration, icon-only, minimal
**Tokens:**
- container: `flex flex-col items-center justify-center py-12 px-4 text-center`
- illustration: `w-32 h-32 text-border mb-4` (SVG)
- icon: `size-12 text-border mb-4`
- title: `text-lg font-semibold text-text mb-1`
- description: `text-sm text-muted mb-4 max-w-sm`
- action: primary button

**A11y:** illustration `aria-hidden="true"`, decorative, proper heading hierarchy
**Used on:** S02 (no instances), S07 (no chats), S09 (no messages), S10 (empty queue), S11 (empty webhooks), S12 (no groups), S15 (no clients)

---

## Progress / Stepper

**Variants:** horizontal, vertical, numbered, with-labels
**States:** completed, current, pending, error
**Tokens:**
- container: `flex items-center` (horizontal) or `flex flex-col gap-4` (vertical)
- step: `flex items-center gap-2`
- indicator: `flex items-center justify-center w-8 h-8 radius-full text-sm font-medium border-2`
  - completed: `bg-accent border-accent text-on-accent` + check icon
  - current: `bg-surface border-accent text-accent` + pulse ring
  - pending: `bg-surface border-border text-border`
  - error: `bg-danger-light border-danger text-danger`
- connector: `flex-1 h-0.5 bg-border` (horizontal) or `absolute left-3 w-0.5 h-full bg-border` (vertical)
- label: `text-sm font-medium`, current: `text-text`, completed: `text-muted`

**A11y:** `aria-current="step"` on current, `role="progressbar"` or `ol` with `aria-label`, keyboard not interactive (informational)
**Used on:** S03 (create instance steps), F01 onboarding

---

## Data Grid (Advanced Table)

**Variants:** virtualized, column-resize, column-reorder, row-selection, inline-edit
**Tokens:** extends Table
- column resize: handle on th hover `w-1 cursor-col-resize bg-border-focus`
- row selection: checkbox in first col, select all in header
- inline edit: input in cell on click, Enter saves, Esc cancels

**A11y:** `role="grid"`, `role="row"`, `role="gridcell"`, `aria-selected`, `aria-colindex`, `aria-rowindex`, keyboard navigation grid pattern
**Used on:** S09, S10, S11 (if virtualized needed)

---

## File Upload / Dropzone

**Variants:** click, drag-drop, paste, multiple
**States:** idle, drag-active, uploading, success, error
**Tokens:**
- zone: `border-2 border-dashed border-input radius-lg p-8 text-center transition-colors`
  - drag-active: `border-accent bg-accent-light`
- icon: `size-12 text-muted mb-3`
- text: `text-sm text-muted`
- file list: `mt-4 space-y-2`
- file item: `flex items-center justify-between px-3 py-2 bg-surface border border-border radius-md`
  - progress: `absolute bottom-0 left-0 h-1 bg-accent transition-all`
  - remove: icon-only ghost
- preview: image/video thumbnail

**A11y:** `<input type="file" hidden>` + label as dropzone, `aria-label`, drag-drop announced, progress `role="progressbar" aria-valuenow`, file list `role="list"`
**Used on:** S08 (media attach), S12 (group avatar)

---

## Switch / Toggle

**Variants:** default, with-label, size-sm, size-lg
**States:** on, off, focus, disabled
**Tokens:**
- track: `relative w-11 h-6 radius-pill bg-border transition-colors`
  - on: `bg-accent`
  - focus: `shadow-focus`
  - disabled: `opacity-50 cursor-not-allowed`
- thumb: `absolute top-0.5 left-0.5 w-5 h-5 bg-white radius-pill shadow-sm transition-transform`
  - on: `translate-x-5`
- label: `ml-3 text-sm text-text`

**A11y:** `<input type="checkbox" role="switch" aria-checked>`, focus ring on track, keyboard Space toggles
**Used on:** S05 (webhook enable, marking), S13 (auto-renew), S14 (2FA, notifications)

---

## Radio Group

**Variants:** default, card, inline
**States:** selected, unselected, focus, disabled
**Tokens:**
- card: `border border-input radius-lg p-4 hover:border-accent transition-colors`
  - selected: `border-accent bg-accent-light`
- radio: `w-4 h-4 border-input text-accent focus:ring-2 focus:ring-accent-light`
- label: `ml-2 font-medium`

**A11y:** `role="radiogroup" aria-labelledby`, each `role="radio" aria-checked`, keyboard ArrowUp/Down/Left/Right navigates
**Used on:** S03 (tariff select), S13 (billing interval)

---

## Alert / Callout

**Variants:** info, success, warning, danger
**Tokens:**
- container: `flex gap-3 p-4 radius-lg border-l-4`
  - info: `bg-info-light border-info`
  - success: `bg-success-light border-success`
  - warning: `bg-warning-light border-warning`
  - danger: `bg-danger-light border-danger`
- icon: `size-5 shrink-0 mt-0.5`
- content: `flex-1`
- title: `font-medium text-text`
- message: `text-sm text-muted mt-1`
- dismissible: close button `ml-3`

**A11y:** `role="alert"` (warning/danger), `role="status"` (info/success), `aria-live`
**Used on:** S05 (webhook test result), S13 (quota warning), S14 (2FA setup)

---

## Breadcrumbs

**Variants:** default, with-separator, collapsible
**Tokens:**
- container: `flex items-center gap-1.5 text-sm`
- item: `text-muted hover:text-text`
- current: `text-text font-medium aria-current="page"`
- separator: `text-border size-4`

**A11y:** `nav aria-label="Breadcrumb"`, `ol` with `li`, `aria-current="page"` on last
**Used on:** S04, S05, S09, S10, S11, S12, S13, S15

---

## Command Palette (Cmd+K)

**Variants:** default, with-sections
**States:** closed, open, loading
**Tokens:**
- overlay: `fixed inset-0 z-[var(--z-modal-backdrop)] bg-scrim/50`
- panel: `fixed top-20 left-1/2 -translate-x-1/2 w-[600px] max-h-[60vh] bg-surface-elevated border border-border radius-lg shadow-xl overflow-hidden flex flex-col`
- search: `relative p-3 border-b border-border`
- input: `w-full px-4 py-3 bg-bg border border-input radius-md text-base placeholder:text-muted`
- shortcut: `absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted font-mono`
- sections: `flex-1 overflow-y-auto p-2`
- section title: `px-3 py-1 text-xs font-medium text-muted uppercase`
- item: `flex items-center gap-3 px-3 py-2 radius-md text-sm hover:bg-border cursor-pointer`
  - selected: `bg-border`
  - icon: `size-5 text-muted`
  - description: `text-muted`

**A11y:** `role="dialog" aria-modal="true"`, `role="listbox"`, `role="option" aria-selected`, focus trap, Esc closes, ArrowUp/Down navigates, Enter selects
**Used on:** Global (Cmd+K)

---

## Icon System

**Set:** Lucide React (MIT) — consistent 24x24 viewBox, 2px stroke
**Sizes:** xs (16px), sm (20px), md (24px), lg (28px), xl (32px)
**Tokens:** `currentColor` for text-colored, explicit `text-accent` etc. for semantic
**Common icons used:**
- instances: `Smartphone`, `Plus`, `Search`, `Filter`, `Menu`
- auth: `QrCode`, `RefreshCw`, `Phone`, `Mail`, `Lock`, `Unlock`
- messaging: `MessageSquare`, `Send`, `Paperclip`, `Mic`, `Image`, `MapPin`, `Users`, `List`, `Vote`
- status: `CheckCheck`, `Check`, `Clock`, `AlertCircle`, `WifiOff`, `Activity`
- actions: `Edit`, `Trash2`, `RotateCcw`, `LogOut`, `Copy`, `Download`, `Upload`, `Settings`, `ChevronDown`, `ChevronRight`, `X`, `Check`, `Loader2`
- navigation: `Home`, `LayoutDashboard`, `CreditCard`, `Users`, `HelpCircle`, `Moon`, `Sun`
- groups: `Users`, `UserPlus`, `UserMinus`, `Shield`, `Pen`, `Image`, `LogOut`

**A11y:** all decorative `aria-hidden="true"`, meaningful icons wrapped with `aria-label` or `<span class="sr-only">`

---

## Color Role Summary (for replica-brand)

| Role | Purpose | WCAG Pair Requirements |
|------|---------|------------------------|
| `bg` | Page background | text, text-muted ≥ 4.5:1 |
| `surface` | Card/panel background | text, text-muted ≥ 4.5:1 |
| `surface-elevated` | Modal/dropdown background | text, text-muted ≥ 4.5:1 |
| `border` | Default borders | — |
| `border-input` | Input borders | ≥ 3:1 (UI) |
| `border-focus` | Focus rings | ≥ 3:1 (UI) |
| `text` | Primary text | ≥ 4.5:1 on bg/surface |
| `text-muted` | Secondary text | ≥ 4.5:1 on bg/surface |
| `text-inverse` | On accent/danger/success | ≥ 4.5:1 |
| `accent` | Primary actions, links | on-accent ≥ 4.5:1; accent on bg/surface ≥ 3:1 (UI) |
| `on-accent` | Text on accent | ≥ 4.5:1 |
| `danger` | Destructive actions, errors | on-accent ≥ 4.5:1; danger on bg/surface ≥ 3:1 (UI) |
| `success` | Success states | on-accent ≥ 4.5:1; success on bg/surface ≥ 3:1 (UI) |
| `warning` | Warnings | on-bg ≥ 4.5:1; warning on bg/surface ≥ 3:1 (UI) |
| `info` | Informational | on-bg ≥ 4.5:1; info on bg/surface ≥ 3:1 (UI) |

replica-brand changes only the `accent` value (and `accent-hover`, `accent-light`, `on-accent` derived). All other roles stay.