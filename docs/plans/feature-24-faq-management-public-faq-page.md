# Feature 24 — FAQ management and public FAQ page

## 1. Goal
- **Visitor sees:** a public `/faq` page with clear, CMS-managed questions and answers in saved order (visible entries only). The page has a calm empty state when no FAQs are published and includes FAQ in the main public navigation.
- **Admin can do:** create, edit, hide/show, reorder, and remove FAQ entries from a protected `/admin/faq` screen (question, answer, visibility, display order) without code changes.

## 2. Files

### Validation
- `validations/faq.ts` — new Zod schema (single source of truth): `question` required trim/min 1/max 160, `answer` required trim/min 1/max 1200, `isVisible` checkbox (`"on"` -> boolean), `displayOrder` coerced int 0..9999. Export `faqSchema`, `faqIdSchema`, `reorderFaqSchema`, and inferred types. (No image/URL/category field in v1; keeps scope small and safe.)

### Model
- `models/faq.ts` — new plain Prisma functions: `listFaqEntries({take,skip})`, `getFaqEntryById(id)`, `createFaqEntry(data)`, `updateFaqEntry(id,data)`, `setFaqEntryVisible(id,isVisible)`, `updateFaqEntryOrder(id,displayOrder)`, `deleteFaqEntry(id)`, `getPublicFaqEntries()`. Admin select returns fields needed for list/form; public select returns only safe fields (`id, question, answer, displayOrder`) for visible rows ordered by `displayOrder asc, createdAt desc`.

### Action
- `actions/faq.ts` — `"use server"`; exports `FaqFormState` and `saveFaqEntry`, `toggleFaqEntryVisible`, `reorderFaqEntry`, `removeFaqEntry`. Every action starts with `await requireAdmin()`. `saveFaqEntry` validates with Zod, handles create/update by validated id, catches errors with safe generic messages, then `revalidatePath("/admin/faq")`, `revalidatePath("/faq")`, and `redirect("/admin/faq")` (redirect outside try/catch). Toggle/reorder/remove validate ids, handle missing/edge records safely (no throw on benign no-op), and revalidate `/admin/faq` + `/faq`.

### Pages / Components
- `app/admin/faq/page.tsx` — server component; `await requireAdmin()` first; reads `searchParams.edit`; loads FAQ list + selected entry in parallel; renders bounded admin list + create/edit form.
- `components/admin/faq-form.tsx` — `"use client"` form using `useActionState(saveFaqEntry, null)`; fields for question, answer (textarea), visible checkbox, display order, hidden id; field-level errors + pending/disabled state; accessible labels/help text; plain-text only.
- `app/(site)/faq/page.tsx` — public server page; loads public site settings + FAQ entries + page metadata in parallel; renders accessible FAQ list/accordion-like sections using native semantic markup (`section`/`h1`/`dl` or button+region pattern chosen for keyboard simplicity) with safe plain-text rendering and a clear empty state. Uses `Reveal` for the same restrained visual treatment as other public pages.
- `components/site/public-nav.ts` — add FAQ route to the single public nav source: `{ label: "FAQ", href: "/faq", enabled: true }` (enabled only because route is implemented in this feature). Header/mobile nav consume this automatically; footer currently has no page-link list so no footer code change.
- `components/admin/admin-nav-items.ts` — add `{ label: "FAQ", href: "/admin/faq", ready: true }`.

### Metadata integration (consistency with Feature 19)
- `validations/page-metadata.ts` — add `"faq"` to `PAGE_METADATA_KEYS`/labels so admin can manage FAQ page metadata.
- `lib/site-metadata.ts` — extend `buildPageMetadata` path union to include `"/faq"`.
- `models/page-metadata.ts` — no logic change expected (key-driven), but verify type flow after key addition.
- `app/(site)/faq/page.tsx` — uses `getPublicPageMetadataByKey("faq")` + `buildPageMetadata(..., path: "/faq")` with sensible fallback title/description.
- Existing public metadata/admin metadata pages/components/tests that enumerate page keys will be updated to include FAQ.

### Tests
- `tests/faq-validation.test.ts` — new: required/trim/length bounds, displayOrder bounds/coercion, visibility checkbox transform, invalid id/reorder direction.
- `tests/faq-model.test.ts` — new: Prisma call args/select/order/where for admin/public queries and mutations (mocked Prisma).
- `tests/faq-actions.test.ts` — new: unauthorized denied (`requireAdmin` reject), invalid input, missing record handling, create/update success paths, reorder/toggle/remove behavior, revalidate/redirect expectations.
- `tests/admin-faq-page.test.tsx` — new: protected page render (admin-gated), list/form render, edit-state wiring.
- `tests/public-faq-page.test.tsx` — new: renders visible FAQs in order, empty state, safe plain-text rendering (no HTML injection), metadata/generateMetadata behavior.
- Update existing metadata tests impacted by new key: `tests/site-metadata-helper.test.ts`, `tests/page-metadata-validation.test.ts`, `tests/page-metadata-model.test.ts`, `tests/page-metadata-actions.test.ts`, and any admin/public tests asserting the fixed page-key list/count (confirm by grep before implementation).

### Database
- `prisma/schema.prisma` — add `FaqEntry` model:
  - `id Int @id @default(autoincrement())`
  - `question String @db.VarChar(160)`
  - `answer String @db.Text`
  - `isVisible Boolean @default(true)`
  - `displayOrder Int @default(0)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`
  - indexes: `@@index([isVisible, displayOrder])` (supports public ordered visible query)
- `prisma/migrations/<timestamp>_add_faq_entries/migration.sql` — migration creating `FaqEntry` table + index.

## 3. Security and authorization
- **Protected entry points:** `app/admin/faq/page.tsx` calls `requireAdmin()` itself. Every FAQ Server Action (`saveFaqEntry`, `toggleFaqEntryVisible`, `reorderFaqEntry`, `removeFaqEntry`) calls `requireAdmin()` itself. No public FAQ mutation endpoint exists.
- **Role/ownership checks:** `requireAdmin()` enforces signed JWT cookie + DB session not revoked/expired + current active ADMIN account (existing Argon2id/JWT/session design unchanged). No user-ownership model for FAQ; IDs are validated with Zod before DB use. Public reads use a dedicated public model query that selects only safe fields and filters `isVisible: true`.
- **Input validation:** all action inputs parsed with Zod before any model write. Question/answer are trimmed, required, and length-bounded. Display order bounded integer. Reorder direction constrained to enum. No URL/media ID fields in v1 (reduces attack surface).
- **Sensitive data handling:** no passwords/tokens/secrets/session data involved. Public page/model never exposes admin-only state except through intentional visibility filtering; no internal audit metadata needed by public UI. Answers/questions rendered as plain React text (no `dangerouslySetInnerHTML`, no raw HTML). No secrets/env reads added.
- **JWT/Argon2/session implications:** none. Auth/session code is not touched; existing `requireAdmin()` boundary is reused.

## 4. Vitest cases
Concrete cases to implement (Vitest + RTL where relevant; no browser E2E):

**Happy path**
- `faq-validation`: accepts valid create payload; trims values; coerces display order; checkbox `"on"` => visible true, missing => false.
- `faq-model`: `createFaqEntry`/`updateFaqEntry` pass validated data and select expected fields; `getPublicFaqEntries` filters `isVisible: true` and orders by `displayOrder asc, createdAt desc`.
- `faq-actions`: authorized admin can save new FAQ; save existing FAQ; toggle visibility; reorder up/down swaps/nudges order safely; remove deletes row; each mutating path revalidates `/admin/faq` and `/faq`.
- `admin-faq-page`: admin page renders FAQ list and form; edit query loads selected entry.
- `public-faq-page`: renders visible FAQs in saved order; renders accessible heading/content; empty state shown when no visible FAQs.

**Invalid input**
- `faq-validation`: rejects empty question, empty answer, too-long question (>160), too-long answer (>1200), negative/out-of-range/non-integer display order, invalid id, invalid reorder direction.
- `faq-actions`: invalid payload returns field errors and does not call create/update model; invalid id returns safe error/no-op as appropriate.

**Failure / edge cases**
- `faq-actions`: missing FAQ on edit returns safe "not found" form error; missing record on toggle/remove/reorder is a safe no-op (no throw leak). Model/db error returns generic safe form error.
- `faq-model`: public query never requests hidden-only fields.
- `public-faq-page`: hidden entries absent when only public model result is supplied; empty-array state renders no broken list.

**Security / authorization**
- `faq-actions`: every action rejects when `requireAdmin()` denies (unauthenticated). Assert model write/delete not called on denied/invalid requests.
- `admin-faq-page`: protected route behavior follows existing admin-page pattern (server component calls `requireAdmin()`).
- `public-faq-page`: no `dangerouslySetInnerHTML`; user-provided text appears as escaped text content (RTL assertion with string containing `<script>`/markup).
- Metadata-key update tests: adding `"faq"` keeps schema/count/labels consistent and does not break existing page metadata save/load behavior.

## 5. Needs approval
- **Database/schema/migration change (required):** add `FaqEntry` model + migration `add_faq_entries` (new table/index). No existing table data modified.
- **New packages:** none.
- **New folders/files:** new route folders `app/admin/faq/` and `app/(site)/faq/` (normal Next.js route structure) plus new model/action/validation/component/test files listed above.
- **Existing-feature consistency update (code, no schema migration):** extend page-metadata keys to include `faq` so `/faq` participates in the existing metadata CMS; updates `validations/page-metadata.ts`, `lib/site-metadata.ts`, and affected metadata tests/pages that assume the fixed key set.
- **External services:** none.

## 6. Out of scope
- No FAQ categories/sections/tags in v1 (can be a follow-up if FAQ volume grows).
- No rich-text/Markdown/HTML answers; plain text only.
- No public question submission, search, voting, or analytics.
- No AI-generated answers.
- No automatic publish scheduling/expiry.
- No multilingual FAQ.
- No drag-and-drop reorder UI (simple up/down actions, matching existing CMS pattern).
- No change to auth/session/JWT/Argon2/rate-limit behavior.
- No browser E2E framework.

## 7. How to verify
Exact commands (after implementation):

```powershell
pnpm exec vitest run tests/faq-validation.test.ts tests/faq-model.test.ts tests/faq-actions.test.ts tests/admin-faq-page.test.tsx tests/public-faq-page.test.tsx tests/page-metadata-validation.test.ts tests/page-metadata-model.test.ts tests/page-metadata-actions.test.ts tests/site-metadata-helper.test.ts
pnpm run verify
```

`pnpm run verify` runs (per repo): `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).

Manual browser checklist (owner):
- Apply migration locally (`pnpm exec prisma migrate dev` or approved deploy flow) with DB running, then restart dev server.
- Sign in as admin; confirm FAQ appears in admin nav; open `/admin/faq`.
- Create a FAQ (visible), confirm it appears in list and on public `/faq` in order.
- Edit, hide/show, reorder up/down, and remove a FAQ; confirm admin list and public page update after refresh/navigation.
- Submit invalid FAQ (empty question/answer, too-long values) and confirm field errors; no crash.
- Confirm public `/faq` shows only visible entries, renders plain text safely, and has a clear empty state when none visible.
- Confirm public header/mobile nav shows `FAQ` and links to `/faq`; confirm keyboard focus/labels on FAQ form and public page.
- Spot-check `/admin/metadata` still works and includes FAQ page metadata entry (if metadata integration included).

## 8. Status
`verified`

Verification (2026-12-15): `pnpm exec prisma generate` exit 0. Focused Vitest (`tests/faq-validation.test.ts tests/faq-model.test.ts tests/faq-actions.test.ts tests/admin-faq-page.test.tsx tests/public-faq-page.test.tsx tests/page-metadata-validation.test.ts tests/page-metadata-model.test.ts tests/page-metadata-actions.test.ts tests/site-metadata-helper.test.ts`) exit 0 (9 files / 50 tests). Full `pnpm run verify` exit 0 — Vitest 70 files / 485 tests passed; ESLint 0 errors (15 pre-existing warnings); `tsc --noEmit` clean; `next build` passed (includes `/faq` and `/admin/faq`). Schema/migration files added for `FaqEntry` (DB migration not applied locally by agent).
