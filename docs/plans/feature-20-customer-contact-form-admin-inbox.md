# Feature 20 — Customer contact form and admin inbox (optional)

Status: `verified`

## 1. Goal
- Visitor (public `/contact`): sees the existing CMS-managed contact/location/hours content and can submit a contact form (name, email, optional subject, message) without an account. On success sees a clear confirmation; on invalid/abusive submission sees safe field errors or a generic safe error. Submitted text is rendered as plain text only (never HTML).
- Admin (`/admin/messages`, protected): can review persisted contact submissions in a paginated inbox list, open a detail view, mark a message read/unread, and archive/unarchive it. Guests/non-admins cannot read or mutate inbox records.

## 2. Files

### Validation
- `validations/contact-message.ts` — **create**. Zod schemas for:
  - public submission: `name` (trimmed, required, max 80), `email` (trimmed/lowercased, required, valid email, max 254), `subject` (trimmed, optional, max 120, empty string allowed), `message` (trimmed, required, min 10, max 2000), `website` honeypot (optional string; must be empty to accept). Export safe input type + form state type.
  - admin inbox mutations: message id schema (`z.coerce.number().int().positive()`), read/archive toggle payloads as needed (small explicit schemas; no raw FormData passed to Prisma).

### Model
- `models/contact-message.ts` — **create**. Plain Prisma functions only:
  - `createContactMessage(data)` — insert persisted submission (name/email/subject/message; `isRead=false`, `isArchived=false`).
  - `listContactMessages({ take, skip, archived? })` — bounded/paginated admin list select (id, name, email, subject, createdAt, isRead, isArchived; message preview optional but prefer detail view for full body). Ordered newest first.
  - `countContactMessages({ archived? })` — for pagination.
  - `getContactMessageById(id)` — full record for admin detail view.
  - `setContactMessageRead(id, isRead)` / `setContactMessageArchived(id, isArchived)` — explicit state updates.
  No Prisma outside models.

### Action
- `actions/contact-form.ts` — **create** (`"use server"`, **public**). `submitContactMessage(_prev, formData)` (no `requireAdmin`): honeypot check (empty `website`; if filled return generic success-like no-op without persisting), in-memory rate-limit check (see Security), Zod `safeParse`, call `createContactMessage`, return success/error state. Never log message content/secrets. No raw DB error text to client.
- `lib/contact-rate-limit.ts` — **create**. Small in-memory fixed-window limiter (per-email + global cap) used by the public submit action; exports test reset helper (not a server action).
- `actions/contact-message.ts` — **create** (`"use server"`, admin-only mutations).
  - `markContactMessageRead(formData)` / `markContactMessageUnread(formData)` — `await requireAdmin()` first; validate id; update; `revalidatePath('/admin/messages')` and detail path.
  - `archiveContactMessage(formData)` / `unarchiveContactMessage(formData)` — same protection/validation/revalidation.
  Split keeps the existing admin-authorization coverage test strict (all exports in protected action files require admin) while keeping the public contact submission explicit.

### Pages/Components
- `app/(site)/contact/page.tsx` — **update**. Keep existing CMS contact/location/hours rendering. Add a contact-form section (below/alongside existing content) rendered by a small client form component. Pass no secrets.
- `components/site/contact-form.tsx` — **create** (client, `"use client"`). Uses `useActionState` + `<form action={...}>`, accessible labels, field errors next to fields, pending state, success state, honeypot field visually hidden but present in DOM for bots (not `type="hidden"` value-only assumption; use an innocuous labeled-but-hidden input pattern) with safe accessible handling. No JS-only submission requirement beyond progressive enhancement-friendly action form.
- `app/admin/messages/page.tsx` — **create** (server). `await requireAdmin()` first. Read bounded/paginated inbox list (`page` search param validated). Render list/table with sender, subject, date, read/unread, archived state, link to detail. Empty state.
- `app/admin/messages/[id]/page.tsx` — **create** (server). `await requireAdmin()` first. Validate route id; load message; `notFound()` if missing. Render full message as plain text, metadata (name/email/subject/date), read/archive controls.
- `components/admin/message-status-actions.tsx` — **not needed** (used plain server-action form buttons in the detail page instead; simpler, no extra client JS).
- `components/admin/admin-nav-items.ts` — **update**. Add `Messages` / `Inbox` nav item (`/admin/messages`, `ready: true`).
- `components/site/public-nav.ts` — **no change** (Contact already enabled).

### Tests
- `tests/contact-message-validation.test.ts` — **create**. Zod happy path + invalid email/missing name/short/long message/overlength subject/honeypot non-empty handling rule.
- `tests/contact-message-actions.test.ts` — **create**. Public submit: valid persists + returns success; invalid input does not persist; honeypot does not persist real message; rate-limit rejects excess attempts safely; DB error returns generic message. Admin actions: `requireAdmin()` enforced (rejects when unauthorized), invalid id rejected, read/archive updates call model and revalidate paths.
- `tests/contact-message-model.test.ts` — **create** (mock Prisma). create/list/get/count/update state use expected Prisma args/select/order/pagination; no secret fields exposed.
- `tests/admin-messages-page.test.tsx` — **create**. Admin page renders inbox records/empty state; denies/redirect behavior covered by `requireAdmin` mock/contract where testable.
- `tests/public-contact-page.test.tsx` — **update**. Existing assertions remain; add coverage that contact form is rendered (fields/submit button) and page still renders CMS contact/location info.

### Database
- `prisma/schema.prisma` — **update**. Add `ContactMessage` model:
  - `id Int @id @default(autoincrement())`
  - `name String @db.VarChar(80)`
  - `email String @db.VarChar(254)`
  - `subject String @default("") @db.VarChar(120)`
  - `message String @db.Text`
  - `isRead Boolean @default(false)`
  - `isArchived Boolean @default(false)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`
  - indexes for admin list: `@@index([isArchived, createdAt])`, `@@index([isRead, createdAt])` (or equivalent minimal useful index).
- `prisma/migrations/<timestamp>_feature_20_contact_messages/migration.sql` — **create** (generated/applied via Prisma migrate after approval).

## 3. Security and authorization
- **Public submission (`submitContactMessage`)**: no admin auth (public form) but treated as untrusted input boundary. Server-side Zod validation required before any DB write. Honeypot (`website`) must be empty; filled submissions are treated as spam (no DB insert). In-memory rate limit (fixed window / cooldown per source key) to reduce abuse; generic safe error on limit hit. No raw DB/stack errors returned.
- **Admin inbox pages/actions**: every admin page (`/admin/messages`, `/admin/messages/[id]`) and every inbox mutation action calls `requireAdmin()` itself (defense in depth). No layout-only protection.
- **Data exposure**: public contact page never receives inbox records. Admin inbox selects only needed fields; no secrets/tokens/passwords exist in this feature. Message content is plain text and rendered as text (React escaping) — no `dangerouslySetInnerHTML`, no HTML storage/rendering.
- **IDOR / input trust**: message IDs validated with Zod/coercion; actions operate only on validated IDs after admin auth. No owner field needed (single-admin CMS scope) but no public access path to records.
- **CSRF / origin**: form submissions use Next.js Server Actions with default same-origin protections kept intact. No custom mutating Route Handler planned; if added later, must use `assertSameOrigin()` per AGENTS.
- **Abuse/logging**: do not log submitted message bodies or PII beyond minimal operational need; avoid exposing whether delivery/email exists (no email delivery in this plan). Rate limit is in-memory (single-process) — same trade-off as login throttle; documented, not a multi-instance guarantee.
- **Auth/JWT/Argon2/session**: no changes to JWT claims, cookie settings, Argon2id, session model, login/logout, or `requireAdmin()` behavior.

## 4. Vitest cases
Happy path / valid:
- `contact-message-validation`: accepts valid public submission; trims/normalizes email+fields; accepts empty subject; accepts empty honeypot.
- `contact-message-actions`: valid public submission creates message and returns success state.
- `contact-message-model`: creates/list/count/get/update with expected args.
- `admin-messages-page` (or action/model tests): admin can list and view message detail data; mark read/unread and archive/unarchive update state.

Invalid input / failure:
- `contact-message-validation`: rejects missing name/email/message, invalid email, too-short/too-long message, too-long name/subject, non-empty honeypot signal (schema or action-level rule as designed).
- `contact-message-actions`: invalid submission returns field errors and does not call `createContactMessage`; DB failure returns generic safe error (no raw DB message leak).
- `contact-message-actions`: rate-limit exceeded returns safe error and does not persist.

Security / authorization:
- `contact-message-actions`: admin inbox mutations reject when `requireAdmin()` fails (signed-out/non-admin path) and do not call model updates.
- `contact-message-actions`: invalid message id rejected before model update.
- `public-contact-page.test.tsx`: form renders; no inbox/admin data rendered. Existing contact details still render.
- Regression: no `dangerouslySetInnerHTML` path (covered by implementation review / plain rendering).

## 5. Needs approval
- **Database/schema/migration change (required):** add `ContactMessage` table/model and create/apply Prisma migration. I will only run migration after explicit owner approval.
- **New packages:** none.
- **New folders/files:** normal feature folders/files only (`app/admin/messages/`, new model/action/validation/components/tests) — no new top-level architecture folders.
- **External services:** none. **No email notification** in this plan (DB inbox is source of truth). A mail provider/notification would be a separate approved follow-up.
- **Rate-limit trade-off:** in-memory single-process limiter (consistent with current login throttle). Shared-store limiter is out of scope unless approved.

## 6. Out of scope
- Email notifications / mail provider integration (optional future follow-up only when configured/approved).
- Customer accounts, live chat, CRM, marketing lists, attachments, CAPTCHA vendor integration.
- Public admin registration, multi-role permission editor.
- Rich text/HTML message rendering or admin reply workflow.
- Soft-delete beyond archive/read state, spam scoring service, or multi-instance distributed rate limiting.
- Playwright/browser E2E framework.

## 7. How to verify
Exact commands (after implementation):
- `pnpm exec vitest run tests/contact-message-validation.test.ts tests/contact-message-model.test.ts tests/contact-message-actions.test.ts tests/admin-messages-page.test.tsx tests/public-contact-page.test.tsx`
- `pnpm run verify` (runs `vitest run`, `lint`, `typecheck`, `build` per `package.json`)

Manual browser checklist (owner):
- As signed-out visitor on `/contact`: confirm existing contact/location/hours render; submit invalid form (missing/invalid fields) and see field errors; submit valid message and see success confirmation; refresh and confirm no inbox data is exposed.
- Submit honeypot/rate-limit scenario only if test hook is available (otherwise rely on automated tests) — do not require exposing internal limiter controls.
- As admin: open `/admin/messages`, confirm new message appears; open detail, mark read/unread, archive/unarchive; confirm states persist after refresh.
- As signed-out user: direct visit to `/admin/messages` and `/admin/messages/[id]` redirects to `/login`; direct action invocation is protected by automated test.
- Confirm public page renders message text safely (no HTML execution) and admin shell still shows nav link.

## Verification record
- pnpm exec prisma generate � exit 0.
- pnpm exec prisma migrate deploy � exit 0 (applied 20261215130000_feature_20_contact_messages).
- pnpm exec vitest run tests/contact-message-validation.test.ts tests/contact-message-model.test.ts tests/contact-message-actions.test.ts tests/admin-messages-page.test.tsx tests/public-contact-page.test.tsx tests/admin-shell.test.tsx tests/admin-authorization.test.ts � exit 0 (7 files / 47 tests).
- pnpm run verify � exit 0 (itest run: 57 files / 370 tests passed; eslint: 0 errors / 13 warnings pre-existing; 	sc --noEmit: clean; 
ext build: success). Routes include /admin/messages and /admin/messages/[id].
- Note: ctions/contact-form.ts is the intentional public exception (validated + honeypot + in-memory rate-limited, no admin auth). Admin inbox mutations remain in ctions/contact-message.ts with equireAdmin() on every action; 	ests/admin-authorization.test.ts allowlist updated narrowly for the public contact-form action only.
