# Feature 22 — Curated testimonials management and public display

Status: `verified`

## 1. Goal
- **Visitor (public):** sees a curated “What guests say” testimonials section on the homepage showing only visible, admin-approved testimonials in saved order (quote, customer name/initials, optional context label, optional photo). If none are published, the section is hidden and the homepage layout remains clean.
- **Admin:** can create, edit, hide/show, reorder, and remove testimonial entries from a protected admin Testimonials screen, including selecting an optional avatar/photo from the Media Library.

## 2. Files

### Validation
- `validations/testimonial.ts` (new) — Zod schema for testimonial create/update (`name`, `quote`, `roleLabel`, `imageMediaId` nullable/optional, `isVisible`, `displayOrder`); id schema + reorder schema. Max lengths, trim, safe plain-text fields only.

### Model
- `models/testimonial.ts` (new) — Prisma queries only: `listTestimonials`, `getTestimonialById`, `createTestimonial`, `updateTestimonial`, `setTestimonialVisible`, `updateTestimonialOrder`, `deleteTestimonial`, `getPublicTestimonials` (visible only, ordered, safe select including optional media).
- `models/media.ts` (edit) — include `testimonialImageCount` in `countMediaReferences()` so media used by testimonials cannot be deleted.

### Action
- `actions/testimonial.ts` (new) — `"use server"` actions: `saveTestimonial`, `toggleTestimonialVisible`, `reorderTestimonial`, `removeTestimonial`. Each action starts with `await requireAdmin()`, validates with Zod, verifies media exists when `imageMediaId` is provided, catches errors safely, revalidates `/admin/testimonials` and `/`.

### Pages / Components
- `app/admin/testimonials/page.tsx` (new) — protected admin list/create/edit page (same pattern as gallery): calls `requireAdmin()`, loads testimonials + media, renders form + table with Edit/Hide-Show/Up/Down/Remove.
- `components/admin/testimonial-form.tsx` (new) — client form (`useActionState`) with name, quote, optional role/context label, optional media picker, visible checkbox, display order, field errors.
- `components/admin/admin-nav-items.ts` (edit) — add `Testimonials` nav item (`/admin/testimonials`, ready) in CMS section.
- `app/(site)/page.tsx` (edit) — load public testimonials and render a new homepage testimonials section (server-rendered). No homepage CMS singleton/order toggle added in this feature.
- `components/site/testimonials-section.tsx` (new) — small presentational server component for the public testimonials block (or equivalent inline section kept simple; extract only if it keeps `page.tsx` readable).

### Tests
- `tests/testimonial-validation.test.ts` (new) — schema happy/invalid cases.
- `tests/testimonial-model.test.ts` (new) — model query shapes/filters/order/visibility with mocked Prisma.
- `tests/testimonial-actions.test.ts` (new) — auth/validation/media-ref/revalidate/error-path behavior with mocked dependencies.
- `tests/admin-testimonials-page.test.tsx` (new) — admin page renders list/form and protected entry behavior (mocked session/model/action as per project pattern).
- `tests/public-homepage.test.tsx` (edit) — public homepage renders visible testimonials and hides empty section.
- `tests/media-model.test.ts` (edit) — update `countMediaReferences()` expectations to include testimonial references.

### Database
- `prisma/schema.prisma` (edit) — add `Testimonial` model (id, name, quote, roleLabel optional, imageMediaId nullable FK to Media `onDelete: SetNull`, isVisible default true, displayOrder default 0, timestamps, index on `[isVisible, displayOrder]`). Add reverse relation on `Media`.
- `prisma/migrations/<timestamp>_add_testimonials/migration.sql` (new, generated) — creates `Testimonial` table/constraints/indexes.

## 3. Security and authorization
- **Protected entry points:** `app/admin/testimonials/page.tsx` calls `requireAdmin()` directly. Every testimonial Server Action (`saveTestimonial`, `toggleTestimonialVisible`, `reorderTestimonial`, `removeTestimonial`) calls `requireAdmin()` itself before reading/mutating data. No public mutation endpoint.
- **Public read boundary:** `getPublicTestimonials()` returns only visible records and safe selected fields (no internal audit/admin-only fields beyond what is needed for display; no unpublished rows).
- **Input validation:** all action inputs validated server-side with Zod (`safeParse`) before model calls; IDs coerced/validated as positive ints; direction constrained to enum; display order bounded; name/quote/roleLabel trimmed and length-limited. Invalid/missing data returns safe field/global errors (no raw DB errors).
- **Media reference safety:** optional `imageMediaId` must reference an existing Media record (server-side lookup) before save. Testimonial image relation uses `onDelete: SetNull`; media deletion remains blocked when referenced (`countMediaReferences` updated). Alt text for meaningful avatar images uses Media alt text / safe fallback rule in UI (decorative only when name/quote already conveys meaning).
- **Rendering/XSS:** testimonial text rendered as plain React text (no `dangerouslySetInnerHTML`, no rich text/HTML). URLs not accepted.
- **CSRF/origin:** no new Route Handlers; mutations use existing Server Action pattern (Next.js Server Action origin protections retained). No `allowedOrigins`/CORS loosening.
- **Auth/session/JWT/Argon2 impact:** none. No changes to login, JWT claims/signing/verification, cookies, sessions, Argon2, or middleware/proxy auth logic.

## 4. Vitest cases

### Happy path
- `testimonialSchema` accepts valid create input (name, quote, optional roleLabel, optional imageMediaId, visible, displayOrder).
- `saveTestimonial` creates a testimonial for an authorized admin with valid data; revalidates `/admin/testimonials` and `/`.
- `saveTestimonial` updates an existing testimonial for an authorized admin.
- `toggleTestimonialVisible` flips visibility for an authorized admin.
- `reorderTestimonial` swaps/adjusts order for valid up/down moves.
- `removeTestimonial` deletes the testimonial row (not the media record).
- `getPublicTestimonials` returns only visible testimonials in display order with safe fields.
- Admin testimonials page renders form/list for authorized admin.
- Public homepage renders visible testimonials section; hides section when no visible testimonials.

### Invalid input
- Schema rejects missing name, missing quote, over-max-length fields, invalid imageMediaId, invalid displayOrder, invalid reorder direction/id.
- `saveTestimonial` returns field errors for invalid input and does not write.
- `saveTestimonial` returns image field/form error when `imageMediaId` does not exist.
- Reorder/remove/toggle with invalid IDs return safely (no throw/crash).

### Failure / edge cases
- Model/action handles Prisma/database failure with safe generic error (no sensitive/internal leak).
- Reorder at list edge is a no-op.
- Missing optional roleLabel/photo is allowed.
- Hidden testimonials are excluded from public query.
- Media used by a testimonial is counted as referenced (delete blocked by existing media action behavior).

### Security / authorization
- Every testimonial action rejects missing/unauthenticated admin session (`requireAdmin` denial path).
- Direct action invocation without admin session does not call create/update/delete model mutations.
- Admin page denies/redirects when `requireAdmin` fails (per existing test pattern).
- Public homepage query/path does not expose hidden testimonials.
- No HTML/script payload is rendered; plain text assertion for quote/name/label.

## 5. Needs approval
- **New packages:** none.
- **Database/schema/migration change:** **YES (needs explicit approval before implementation).** Adds `Testimonial` model + `Media` relation and requires a Prisma migration (`prisma migrate dev` / deploy-appropriate command) after owner approval.
- **New folders/files:** new `app/admin/testimonials/` route folder (consistent with existing admin sections); new `components/site/testimonials-section.tsx` only if needed for readability.
- **External services:** none.
- **UI behavior decision:** testimonials rendered as a homepage public section (no new public nav route, no homepage CMS singleton section-toggle/order controls in this feature). Simpler alternative: homepage-only with hardcoded placement after intro and no admin reorder beyond displayOrder (even simpler UX); richer alternative: add dedicated `/testimonials` public page + nav/footer link and/or homepage CMS visibility/order controls (more files/schema/scope).

## 6. Out of scope
- Public testimonial submission, moderation queue for outside users, comments/replies/likes, customer accounts.
- Importing third-party reviews, verified-purchase badges, sentiment analysis.
- Ratings/stars (not approved/required).
- Dedicated public `/testimonials` page or public nav item (can be a follow-up).
- Homepage CMS singleton controls for testimonial section visibility/order.
- Rich-text/HTML testimonials, image upload inside testimonial form (Media Library selection only), media deletion behavior changes beyond reference counting.
- Pagination/search/filter in admin testimonials (bounded list is sufficient for small curated set).

## 7. How to verify
**Exact targeted Vitest command (new/affected tests):**
```bash
pnpm exec vitest run tests/testimonial-validation.test.ts tests/testimonial-model.test.ts tests/testimonial-actions.test.ts tests/admin-testimonials-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts
```

**Full gate (required before claiming done):**
```bash
pnpm run verify
```
(`verify` = `pnpm run test` -> `pnpm run lint` -> `pnpm run typecheck` -> `pnpm run build`)

**Manual browser checklist (owner):**
- Sign in as admin, open `/admin/testimonials`, create a testimonial (with and without optional photo/label), confirm it appears in list.
- Edit, hide/show, reorder (up/down), and remove an entry; confirm admin list updates and no raw errors.
- Confirm a media item used by a testimonial cannot be deleted in Media Library.
- Visit public homepage `/`: visible testimonials render in saved order; hidden/removed testimonials do not appear.
- Check mobile/desktop layout, keyboard focus on testimonial controls/links (if any), and that empty state does not leave a broken homepage gap.
- Confirm unauthenticated access to `/admin/testimonials` is redirected/denied as usual.

## 8. Status
`verified`

## 9. Verification record
- `pnpm exec prisma generate` -> exit 0 (Prisma Client generated).
- `pnpm exec prisma migrate dev --name add_testimonials --create-only` -> started but did not complete cleanly in this session (hung after datasource line / DB connection step). Manual migration SQL created at `prisma/migrations/20261215140000_add_testimonials/migration.sql` to match the approved schema; migration was **not applied** to the local DB in this session.
- `pnpm exec vitest run tests/testimonial-validation.test.ts tests/testimonial-model.test.ts tests/testimonial-actions.test.ts tests/admin-testimonials-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts` -> exit 0 (6 files, 48 tests passed).
- `pnpm run verify` -> exit 0 (`vitest run`: 61 files / 410 tests passed; `eslint`: 0 errors, 14 warnings pre-existing; `tsc --noEmit`: clean; `next build`: passed, `/admin/testimonials` present as dynamic route).
- Unrelated pre-existing dirty file not changed by this feature: `project-overview.md` (already modified before this work). Accidental duplicate migration folder `20261215034838_add_testimonials` from the interrupted migrate command was removed; kept `20261215140000_add_testimonials`.
