# Feature 18 — Public contact and location page

Status: `verified`

## 1. Goal

- Visitor can open `/contact` and see the coffee shop's public contact and visit information: phone, email, address, directions/map link, approved social links, opening hours, closed days, and a temporary notice when enabled.
- Missing optional fields are hidden gracefully (no broken/empty blocks). Phone/email/map/social use safe click/open behavior.
- Opening hours show the configured shop timezone and explicit closed-day values. No "open now" claim/calculation.
- Admin does nothing new in this feature: Feature 12 admin editor/actions already manage this content and already revalidate `/contact`.

## 2. Files

### Validation

- No change. No form submission. Reuse existing `validations/shop-contact.ts` rules on the admin side only.

### Model

- No change expected. Reuse `models/shop-contact.ts#getPublicShopContact()` which already returns public-safe fields only (no internal timestamps/secrets/admin-only fields), normalizes 7-day hours, hides disabled/empty temporary notice, and provides safe defaults when no record exists.
- `models/shop-contact.ts#updateShopContact()` / admin read remain unchanged.

### Action

- No new Server Actions. No change. Existing `actions/shop-contact.ts#saveShopContact()` already requires admin, validates with Zod, updates via model, and revalidates `/admin/contact` and `/contact`.

### Pages/Components

- `app/(site)/contact/page.tsx` — **create** read-only public Server Component page.
  - Load `getPublicShopContact()` and `getPublicSiteSettings()` in parallel.
  - Render clear sections/cards: contact details (phone `tel:`, email `mailto:`), address + directions link (`mapUrl`, external `https/http` link with `target="_blank"` + `rel="noreferrer noopener"`), social links (only configured URLs, same safe external-link attrs), opening hours list (day label, `Closed` or `open-close`, timezone note), and temporary notice only when present.
  - Use existing public UI patterns (`Reveal`, max-width container, typography/classes consistent with other `(site)` pages). No third-party map embed/API.
  - Add page metadata (`title`/`description`) from site settings/safe fallback (no Feature 19 metadata controls).
  - No cart/order/reservation/booking UI. No `dangerouslySetInnerHTML`.
- `components/site/public-nav.ts` — **update** to enable Contact (`/contact`, `enabled: true`) now that the route exists.
- `components/site/site-header.tsx`, `components/site/mobile-nav.tsx`, `components/site/site-footer.tsx` — **no code change expected** (they already render enabled nav items / footer contact data); covered by updated tests.

### Tests

- `tests/public-contact-page.test.tsx` — **create** (`@vitest-environment jsdom`, RTL).
- `tests/site-layout.test.tsx` — **update** assertions for Contact now being an enabled implemented route (desktop/mobile nav + no broken placeholder links).
- `tests/shop-contact-model.test.ts`, `tests/shop-contact-actions.test.ts`, `tests/shop-contact-validation.test.ts`, `tests/admin-contact-page.test.tsx` — **no change expected**; re-run as regression.

### Database

- No Prisma schema change. No migration. No seed change.

## 3. Security and authorization

- Public page is read-only; no new mutations, no Route Handlers, no form submissions.
- No auth/session/JWT/Argon2 changes. No `requireAdmin()` in the public page because it exposes only published/public-safe contact content.
- Existing admin contact action remains protected by `requireAdmin()` + Zod server-side validation + safe error handling (unchanged).
- Data exposure: page uses `getPublicShopContact()` explicit public selection only (phone/email/address/map/social/timezone/notice/opening hours). No internal timestamps, IDs beyond what is not returned, secrets, password/session/JWT data, or admin-only fields.
- Input/output safety: no untrusted HTML rendering (`dangerouslySetInnerHTML` forbidden); all values rendered as React text. External links rendered only when value is non-empty; social/map links use `rel="noreferrer noopener"` and `target="_blank"`. `tel:` href is normalized to digits/+ (same safe pattern as footer); `mailto:` uses the stored email value.
- No open-now calculation (avoids incorrect timezone/business-status claims). Closed days are shown explicitly from stored `isClosed` values.

## 4. Vitest cases

### `tests/public-contact-page.test.tsx` (new)

- **Happy path:** renders heading, phone/email/address, map/directions link, social links, opening hours (including a closed day), timezone note, and temporary notice when present. Confirms `tel:`/`mailto:` hrefs, external links have `target="_blank"` and `rel` containing `noreferrer` + `noopener`.
- **Missing optional content:** empty phone/email/address/map/social/notice produce no broken empty links/blocks; page still renders hours and a clear contact fallback where appropriate.
- **Closed-day / notice behavior:** closed day renders `Closed` (not blank times); disabled/missing notice is not shown.
- **Security/data exposure:** no admin controls (`edit/save/delete/dashboard`), no `dangerouslySetInnerHTML` usage surface in rendered content, and no forbidden strings (`passwordHash`, `JWT_SECRET`, `sessionId`, `createdAt`, `updatedAt`, `temporaryNoticeEnabled`).

### `tests/site-layout.test.tsx` (update)

- **Nav includes Contact:** enabled nav contains Home/Menu/About/Gallery/Contact with `/contact` href (desktop + mobile nav rendering path as currently tested).
- **No broken placeholder links:** Contact is no longer absent; existing implemented-route assertions remain.
- **Safety unchanged:** no admin controls/data leak in public header/nav.

### Regression (existing, no code change expected)

- `tests/shop-contact-model.test.ts` — public-safe/default/normalization behavior still passes.
- `tests/shop-contact-actions.test.ts` — admin auth/validation/revalidate behavior still passes.
- `tests/shop-contact-validation.test.ts` — URL/phone/email/timezone/hours rules still pass.
- `tests/admin-contact-page.test.tsx` — admin page still passes.

## 5. Needs approval

- New packages: **none**.
- Database/schema/migration changes: **none**.
- New folders: `app/(site)/contact/` (new public route folder, follows existing App Router pattern).
- External services/map API: **none** (directions uses configured map URL link only).
- Auth/session/JWT/Argon2 changes: **none**.
- Out-of-scope product decisions already constrained: no contact form/inbox (Feature 20, optional), no booking/reservation, no open-now badge.

## 6. Out of scope

- Contact form submission / admin inbox (Feature 20, optional, separate approval).
- Third-party map embed, geocoding, live traffic, or map API keys.
- "Open now" / live business-status calculation.
- Reservation/booking/delivery/order flows.
- Multi-location/branch contact data.
- Admin CMS/schema/action/model changes for contact data (already delivered by Feature 12).
- Page metadata admin controls (Feature 19).
- New dependencies.

## 7. How to verify

Exact command (focused first, then full gate):

```bash
pnpm exec vitest run tests/public-contact-page.test.tsx tests/site-layout.test.tsx tests/shop-contact-model.test.ts tests/shop-contact-actions.test.ts tests/shop-contact-validation.test.ts tests/admin-contact-page.test.tsx
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`.)

Manual browser checklist (owner):

- Open `/contact` on mobile and desktop widths: layout is readable, no horizontal overflow, no broken empty sections.
- Confirm phone opens dialer (`tel:`), email opens mail client (`mailto:`), map/social links open correct destinations in a new tab safely.
- Confirm opening hours show every day, closed days say `Closed`, and timezone note is visible.
- Confirm temporary notice appears only when enabled in admin; optional empty fields are hidden cleanly.
- Confirm header/footer nav shows Contact and active navigation works on desktop and mobile.
- Keyboard check: skip link, nav, and all contact links/buttons have visible focus and are reachable.
- Confirm no admin controls appear on public page.

## 8. Status

`awaiting approval`
