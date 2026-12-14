# Feature 12 — Shop contact, location, and opening-hours management

Status: `verified`

## 1. Goal

- **Visitor (public, later Feature 18):** no public contact page in this feature. This feature prepares safe, CMS-managed contact/location/hours data (phone, email, address, map link, approved social links, regular opening hours, configured timezone, optional temporary notice) for Feature 18 to render.
- **Admin:** can open a protected `/admin/contact` page to edit public phone, email, physical address, map/directions URL, approved social profile URLs, regular opening hours by day (including explicit closed days), shop timezone, and an optional temporary closure/holiday notice. The page validates before save and shows a simple read-only preview of the saved contact/hours/notice.

## 2. Files

### Validation
- `validations/shop-contact.ts` — **new**. Zod schemas/types (single source of truth).
  - `openingHourSchema`: `dayOfWeek` int 0..6 (0=Monday ... 6=Sunday, documented), `isClosed` checkbox boolean, `openTime`/`closeTime` trimmed `HH:mm` 24h strings (or empty). Super-refine: if closed, times must be empty; if open, both required, valid `HH:mm`, and `closeTime` > `openTime` (overnight hours out of scope).
  - `shopContactSchema`: `phone` trimmed string max 30, optional but if present must match safe phone chars (`digits space + ( ) - .`, min 7 chars); `email` trimmed lowercase email max 254 or empty; `address` trimmed string max 300 or empty; `mapUrl` trimmed `https://`/`http://` URL max 500 or empty; social URLs (`facebookUrl`, `instagramUrl`, `tiktokUrl`, `xUrl`) each optional valid `https://` URL max 500 or empty; `timezone` required IANA timezone string validated against `Intl.supportedValuesOf("timeZone")` (Node >=24 runtime) with safe default `"UTC"`; `temporaryNotice` trimmed string max 240 or empty; `temporaryNoticeEnabled` checkbox boolean; `hours` array of exactly 7 `openingHourSchema` entries covering days 0..6 once each.
  - Export `ShopContactInput`, `OpeningHourInput`, `ShopContactFormState`-friendly field-error shape expectation, and `DAY_LABELS` constant for UI/model ordering.
  - No raw HTML fields; all text treated as plain text.

### Model
- `models/shop-contact.ts` — **new** (Prisma only). Exports:
  - `DAY_LABELS`/day ordering constant (Monday-first, 0..6) used consistently.
  - `getShopContact()` / `getOrCreateShopContact()` — returns singleton contact + 7 opening-hour rows ordered by `dayOfWeek`; creates singleton + default 7 day rows (all closed, timezone `UTC`) when missing.
  - `updateShopContact(data: ShopContactInput)` — transaction: upsert singleton `ShopContact` (id=1) and upsert each `OpeningHour` by unique `(shopContactId, dayOfWeek)`.
  - `getPublicShopContact()` — public-safe read (no internal timestamps/IDs except stable dayOfWeek if needed; no secrets). Returns phone/email/address/map/social URLs/timezone/notice only when enabled + non-empty, and opening hours as explicit `{ dayOfWeek, label, isClosed, openTime, closeTime }`. Returns safe defaults when row missing.

### Action
- `actions/shop-contact.ts` — **new** (`"use server"`). Exports `saveShopContact(prev, formData): Promise<ShopContactFormState>`.
  - `await requireAdmin()` first.
  - Build input by reading fixed form fields (no JSON trust): scalar fields + 7 day blocks (`hours.${day}.isClosed/openTime/closeTime`).
  - Validate with `shopContactSchema.safeParse`; return flattened field errors on failure.
  - Call `updateShopContact(parsed.data)`.
  - Revalidate `/admin/contact` and `/contact` (future-safe for Feature 18). Do **not** use `revalidatePath("/", "layout")` unless layout actually consumes contact data (it currently does not) — keep revalidation minimal/accurate.
  - Return `{ success: "Contact details saved." }` or safe generic form error; never leak DB/internal error details.

### Pages / Components
- `components/admin/admin-nav-items.ts` — **modify**. Mark `Contact details` ready with `href: "/admin/contact"`.
- `app/admin/contact/page.tsx` — **new**. Server Component. `await requireAdmin()`; loads `getOrCreateShopContact()`; renders heading + `ShopContactForm`.
- `components/admin/shop-contact-form.tsx` — **new** (`"use client"`). Uses `useActionState(saveShopContact, null)`.
  - Sections: Contact details (phone/email), Location (address/map URL), Social links (fixed approved fields), Opening hours (7 rows with day label, closed checkbox, open/close time inputs; time inputs disabled/cleared when closed), Temporary notice (enabled checkbox + text), Timezone (select/input constrained to supported IANA values passed from server or a small curated common list plus current value; server remains source of truth).
  - Shows field errors next to fields; form-level success/error.
  - Simple read-only preview panel (client-side, derived from current form values / saved props) that renders plain text only (no `dangerouslySetInnerHTML`) so admin can confirm what visitors will see before/after save.
  - No new shadcn installs expected; use existing `Input`, `Label`, `Button`, `Textarea` if present or plain `textarea` styled consistently.

### Tests
- `tests/shop-contact-validation.test.ts` — **new**.
- `tests/shop-contact-actions.test.ts` — **new**.
- `tests/shop-contact-model.test.ts` — **new** (mocked Prisma).
- `tests/admin-contact-page.test.tsx` — **new** (render smoke / key fields / requireAdmin boundary where practical).
- `tests/admin-shell.test.tsx` — **modify** if needed to reflect Contact details nav now ready.

### Database
- `prisma/schema.prisma` — **modify**. Add:
  - `model ShopContact` singleton (`id Int @id @default(1)`, `phone`, `email`, `address`, `mapUrl`, `facebookUrl`, `instagramUrl`, `tiktokUrl`, `xUrl`, `timezone` default `"UTC"`, `temporaryNotice` default `""`, `temporaryNoticeEnabled` default `false`, timestamps, `openingHours OpeningHour[]`).
  - `model OpeningHour` (`id`, `shopContactId` FK to ShopContact id=1, `dayOfWeek Int`, `isClosed Boolean @default(true)`, `openTime String?` @db.VarChar(5), `closeTime String?` @db.VarChar(5), timestamps). Unique `@@unique([shopContactId, dayOfWeek])`, index on `shopContactId`. Relation `onDelete: Cascade` from contact to hours.
- Migration: `prisma/migrations/<timestamp>_add_shop_contact/migration.sql` — **new** (created with `prisma migrate dev --create-only`, then applied with `prisma migrate deploy` after owner approval).

## 3. Security and authorization

- **Protected entry points:** `app/admin/contact/page.tsx` calls `await requireAdmin()` itself. `saveShopContact` calls `await requireAdmin()` before reading/validating/saving. No public mutation.
- **Role/ownership:** only active `ADMIN` (enforced by existing `requireAdmin()` / DB-backed session+role check). No ownership IDs from client; singleton id is fixed server-side (`id: 1`).
- **Input validation (server-side, Zod before model):**
  - Phone/email/URLs validated and length-bounded; map/social URLs restricted to `http/https` (map/social preferably `https:`); empty allowed for optional fields.
  - Timezone validated against supported IANA timezone names; invalid value rejected (prevents arbitrary string injection into time-formatting logic).
  - Opening hours: exactly 7 days, no duplicates/missing days, explicit `isClosed`; open days require both times, `HH:mm` format, `closeTime > openTime`; closed days cannot carry ambiguous times.
  - Temporary notice is plain text, length-limited; enabled flag is explicit boolean.
  - No `dangerouslySetInnerHTML`; no raw HTML/CSS/JS fields.
- **Sensitive data handling:** no passwords/tokens/secrets/JWT/session data involved. Public-safe read excludes internal timestamps and any future admin-only fields. Do not log form secrets (none expected). Generic DB/save errors returned to client.
- **Auth/session/JWT/Argon2 impact:** none. No changes to `lib/auth.ts`, `lib/session.ts`, login/logout, cookie/JWT claims, or password hashing.
- **CSRF/origin:** Server Action uses Next.js built-in same-origin protections (kept intact). No new mutating Route Handler; `assertSameOrigin` not needed.
- **Cache/revalidation:** revalidate `/admin/contact` and `/contact` after save (future-safe). No layout-wide revalidation unless needed.

## 4. Vitest cases

### `tests/shop-contact-validation.test.ts` (happy/invalid/edge)
- Accepts valid full payload (all fields, 7 days, some closed, some open) and normalizes/trims values.
- Accepts minimal payload (all optional contact fields empty, all days closed, timezone `UTC`, notice disabled).
- Rejects invalid email, invalid phone characters/too short, invalid map URL scheme (`javascript:`), invalid social URL scheme.
- Rejects invalid timezone (not in supported IANA list) and empty timezone.
- Rejects missing/duplicate day entries or not exactly 7 days.
- Rejects open day missing times; rejects malformed time (`9:00`, `24:00`, `ab:cd`).
- Rejects closeTime <= openTime for open day.
- Rejects closed day that includes open/close times (ambiguous state) — explicit closed-day rule.
- Rejects over-length notice/address/URL/phone values.

### `tests/shop-contact-actions.test.ts` (auth/validation/failure/success)
- Rejects when `requireAdmin()` fails (throws/redirects) — save not called.
- Returns Zod field errors for invalid input; `updateShopContact` not called.
- Returns safe form error when model throws; error message does not leak DB details.
- Happy path: valid input calls `requireAdmin()`, calls `updateShopContact()` with normalized data, revalidates `/admin/contact` and `/contact`, returns success state.
- Includes a case proving closed-day explicitness survives action parsing (closed day with blank times accepted; open day without times rejected).

### `tests/shop-contact-model.test.ts` (mocked Prisma)
- `getOrCreateShopContact()` creates singleton + 7 default closed days when absent.
- `updateShopContact()` uses transaction/upserts singleton and day rows with correct `dayOfWeek` mapping.
- `getPublicShopContact()` returns only public-safe fields/defaults (no internal timestamps), hides disabled/empty notice appropriately, preserves explicit closed/open day values.

### `tests/admin-contact-page.test.tsx` (UI/guard smoke)
- Protected page renders expected heading/fields when admin auth resolves and data loads.
- Form shows validation/error/success states accessibly (field error near input; status/alert role where used).
- Closed-day toggle disables/clears time inputs in UI (client behavior).

### Existing tests to keep/update
- `tests/admin-shell.test.tsx` — update nav expectation if it asserts Contact details is not ready.

## 5. Needs approval

- **Database/schema/migration change (required):** add `ShopContact` singleton and `OpeningHour` table + migration `add_shop_contact`. I will run `prisma migrate dev --create-only` and `prisma migrate deploy` only after explicit approval.
- **New dependency:** none.
- **New folders/files:** `app/admin/contact/` (new admin route, consistent with existing admin sections) and the files listed above. No new top-level architecture folders.
- **External service:** none. No map/geocoding API; map is a validated URL only.
- **Product/behavior decisions to confirm:**
  1. **Timezone UI:** use a curated IANA timezone list (small, common set) plus the saved value, validated server-side against `Intl.supportedValuesOf("timeZone")`. Default `UTC` until admin sets shop timezone. (Simpler than loading the full ~400-zone list into the client.)
  2. **Overnight hours:** not supported in v1 (`closeTime` must be after `openTime`). Overnight support can be a later approved enhancement if needed.
  3. **Social links scope:** fixed approved fields (Facebook, Instagram, TikTok, X) — covers common cases with simple validation; no arbitrary dynamic link list.

## 6. Out of scope

- Public `/contact` page rendering (Feature 18).
- Public layout/footer/nav showing contact details (Feature 13/18).
- Multiple branches/locations, reservations, delivery zones, geocoding, embedded/live map APIs.
- Live "open now" calculation (Feature 18/spec decision later; this feature stores data only).
- Automated holiday calendars.
- Rich-text notice, image upload for contact page, or arbitrary social-link builder.
- Email sending / contact form inbox (Feature 20, optional).
- Any auth/session/JWT/Argon2/password changes.

## 7. How to verify

Exact command (one-shot, Vitest non-watch):

```bash
pnpm run verify
```

(`verify` runs `pnpm run test` = `vitest run`, then `pnpm run lint`, `pnpm run typecheck`, then `pnpm run build`.)

Targeted tests during development:

```bash
pnpm exec vitest run tests/shop-contact-validation.test.ts tests/shop-contact-actions.test.ts tests/shop-contact-model.test.ts tests/admin-contact-page.test.tsx tests/admin-shell.test.tsx
```

DB checks after approval (migration):

```bash
pnpm exec prisma validate
pnpm exec prisma migrate dev --create-only --name add_shop_contact
pnpm exec prisma migrate deploy
pnpm exec prisma generate
```

Manual browser checklist (owner):
- Sign in as admin, open `/admin/contact`; confirm page is protected when signed out.
- Enter valid phone/email/address/map URL/social URLs/timezone; set mixed open/closed days and valid times; enable a temporary notice; save; confirm success message and values persist after refresh.
- Confirm closed day clears/disables times and cannot be saved with ambiguous times.
- Confirm invalid email/URL/timezone/bad time range show field errors and do not save.
- Confirm temporary notice preview renders as plain text (no HTML execution).
- Confirm `/contact` public page still does not exist (Feature 18 not implemented) and no public layout regression.

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec prisma validate` — pass.
- `pnpm exec prisma generate` — pass.
- `pnpm exec prisma migrate dev --create-only --name add_shop_contact` — created `prisma/migrations/20261214131418_add_shop_contact/migration.sql`.
- `pnpm exec prisma migrate deploy` — applied successfully (local DB).
- `pnpm exec vitest run tests/shop-contact-validation.test.ts tests/shop-contact-actions.test.ts tests/shop-contact-model.test.ts tests/admin-contact-page.test.tsx tests/admin-shell.test.tsx` — pass (5 files, 33 tests).
- `pnpm run verify` — pass (42 files, 296 tests; lint 0 errors/12 pre-existing warnings; `tsc --noEmit` clean; `next build` pass; `/admin/contact` present).
- Manual browser checklist: not run by agent (owner to verify).
