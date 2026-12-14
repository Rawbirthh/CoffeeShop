# Feature 9 — Homepage content management

Status: `verified` (owner-reported: DB migration applied, `pnpm run verify` passed, manual browser checklist completed; not independently rerun by agent after migration)

## 1. Goal

- **Visitor (public):** sees the homepage content managed by admins on `/` (hero headline/supporting text/image, primary/optional secondary CTA, optional announcement banner, featured menu items, and a short shop introduction/teaser) in the configured section order. Optional hidden sections do not render. Featured items show only eligible public menu items (visible, not archived, in an active category); unavailable featured items may still show an "Unavailable" label, not an order action.
- **Admin:** can open a protected Homepage editor, update hero/announcement/intro text and image references, set CTA labels/links, choose featured menu items from existing eligible items, control visibility and display order for the supported homepage sections, and see a clear "current public preview" summary before/after save.

## 2. Files

### Validation
- `validations/homepage.ts` — new. Zod schemas/types: `homepageContentSchema` (singleton editor input). Fields: `heroHeadline` (required, trimmed, max 120), `heroSubheadline` (required, trimmed, max 280), `heroImageMediaId` (nullable positive int), `primaryCtaLabel` (required, max 60), `primaryCtaHref` (required safe link), `secondaryCtaLabel`/`secondaryCtaHref` (optional pair: both empty or both valid/present), `announcementText` (optional, max 200), `announcementLinkLabel`/`announcementLinkHref` (optional pair), `announcementVisible`, `heroVisible`, `introVisible`, `featuredVisible` (checkbox `"on"` booleans), `heroDisplayOrder`/`announcementDisplayOrder`/`featuredDisplayOrder`/`introDisplayOrder` (int 0..99), `introHeading` (optional, max 120), `introBody` (optional, max 1200), `introImageMediaId` (nullable positive int), `featuredHeading` (optional, max 120), `featuredMenuItemIds` (ordered array of positive ints from form; dedupe/preserve order; max 12). Export `HomepageContentInput = z.infer<typeof homepageContentSchema>`.
- `validations/homepage.ts` — include `safeLinkSchema` helper: allow empty string for optional fields, otherwise allow relative path starting with `/` (not `//`) or absolute `https://` URL; reject `javascript:`, `data:`, protocol-relative, and malformed URLs. Reuse for CTA/announcement links.

### Model
- `models/homepage.ts` — new (plain Prisma functions only). Exports: `getHomepageContent()` (singleton row + featured item refs ordered by displayOrder, explicit select), `getOrCreateHomepageContent()` for admin editor, `updateHomepageContent(data: HomepageContentInput)` (upsert singleton id=1; replace featured join rows in a transaction), `getPublicHomepageContent()` (public-safe read: only fields needed by `/`; filters featured items to eligible public items: `isVisible=true`, `isArchived=false`, category `isActive=true`; orders by featured displayOrder then item displayOrder/name; includes safe media refs and safe category name/slug needed for display). No secrets/internal admin metadata beyond timestamps not exposed publicly.
- `models/media.ts` — update `countMediaReferences(id)` to include `prisma.homepageContent.count({ where: { OR: [{ heroImageMediaId: id }, { introImageMediaId: id }] } })` so homepage-referenced images cannot be deleted.
- `models/menu-item.ts` — no behavior change required (existing `listMenuItems`/`getMenuItemById` used by admin selection/validation). Optionally add a small `listEligibleFeaturedMenuItems()` helper only if it keeps page/action simple; otherwise filter in action/page using existing model.

### Action
- `actions/homepage.ts` — new (`"use server"`). `saveHomepageContent(_prev, formData): Promise<HomepageFormState>` only.
  1. `await requireAdmin()`.
  2. Parse/normalize FormData into schema shape (including repeated `featuredMenuItemIds` values, checkbox booleans, optional empty strings).
  3. Validate with `homepageContentSchema.safeParse`; return field errors on failure.
  4. Verify `heroImageMediaId` / `introImageMediaId` exist when provided (`getMediaById`); return safe field errors when missing.
  5. Verify featured menu item IDs exist and are eligible for featuring (not archived, visible, category active). Reject hidden/ineligible IDs with a safe form/field error (prevents homepage from exposing hidden products by admin mistake or tampered request).
  6. Call `updateHomepageContent(parsed.data)`.
  7. `revalidatePath("/")` and `revalidatePath("/admin/homepage")`; redirect `/admin/homepage?saved=1` (or return success state consistent with existing form patterns; prefer redirect/success pattern used nearby for simple forms). No raw DB errors exposed.

### Pages/Components
- `app/admin/homepage/page.tsx` — new protected Server Component. `await requireAdmin()`. Loads homepage content (create default row if missing), eligible menu items for selection (visible, not archived, active category), and media list for pickers. Renders editor + current-public-preview summary.
- `app/admin/homepage/new/page.tsx` — not needed (singleton). Optional redirect to `/admin/homepage` only if consistent; prefer omitting.
- `components/admin/homepage-form.tsx` — new client component (`"use client"`, `useActionState`). Structured sections/fieldsets: Hero, Announcement, Featured menu items, Intro/teaser. Each section has visibility checkbox + display order input. Hero/intro image selection uses existing `MediaPicker` pattern. Featured items selected by ordered checklist/multi-select UI built from existing eligible menu items (no free-text IDs) with simple up/down ordering controls in form state before submit; submits ordered hidden inputs/field values. Shows field/form errors and pending state. Includes compact preview card/panel using current form state for clear indication.
- `components/admin/admin-nav-items.ts` — update Homepage item to `href: "/admin/homepage", ready: true`.
- `app/(site)/page.tsx` — update from placeholder to CMS-driven homepage. Server Component reads `getPublicHomepageContent()` and `getPublicSiteSettings()` (or uses homepage model payload that already includes needed data). Renders supported sections in configured display order, skipping hidden/empty optional sections. Uses safe text rendering only (no `dangerouslySetInnerHTML`), `next/image` for media refs via `/media/[filename]`, and safe CTA links (`/` relative or validated https). Featured items rendered as simple cards with image/name/description/price/Unavailable label; no cart/order controls.
- `app/(site)/layout.tsx` — no structural auth change. Keep existing site identity behavior. Only touch if needed for homepage visual consistency (prefer no change).

### Tests
- `tests/homepage-validation.test.ts` — new.
- `tests/homepage-model.test.ts` — new (mocked Prisma).
- `tests/homepage-actions.test.ts` — new (mocked session/models/revalidate/redirect).
- `tests/admin-homepage-page.test.tsx` — new.
- `tests/media-model.test.ts` — update to assert homepage hero/intro image refs are counted.
- `tests/admin-shell.test.tsx` — update nav assertion for Homepage ready link if present.

### Database
- `prisma/schema.prisma` — add:
  - `model HomepageContent` singleton (`id Int @id @default(1)`, hero/announcement/intro/featured section fields, visibility + displayOrder ints, optional media FKs `heroImageMediaId`/`introImageMediaId` with `onDelete: SetNull`, timestamps, relation to featured join rows).
  - `model HomepageFeaturedItem` (`id Int @id @default(autoincrement())`, `homepageId Int @default(1)`, `menuItemId Int`, `displayOrder Int @default(0)`, timestamps; relations to `HomepageContent` and `MenuItem` with `onDelete: Cascade` for homepage row and `onDelete: Restrict` or explicit guard for menu item deletion? prefer `onDelete: Cascade` on join when menu item is deleted only if product allows deletion — but menu items are archived, not hard-deleted; use `Restrict`/default and document; actual delete action does not exist). Add `@@unique([homepageId, menuItemId])`, `@@index([homepageId, displayOrder])`.
  - Relation fields on `Media` (`heroHomepageImages`, `introHomepageImages`) and on `MenuItem` (`homepageFeaturedEntries`).
- `prisma/migrations/<timestamp>_add_homepage_content/` — migration created by `prisma migrate dev` (owner-approved before running). Prisma Client regenerated.

## 3. Security and authorization

- **Protected entry points:** `app/admin/homepage/page.tsx` calls `requireAdmin()` directly. `actions/homepage.ts` `saveHomepageContent` calls `requireAdmin()` before any read/write. No new public mutation endpoints.
- **Role/ownership checks:** admin-only CMS. No user-owned records. `requireAdmin()` keeps existing DB-backed session + active ADMIN check (JWT/Argon2/session logic unchanged).
- **Input validation:** all homepage fields validated server-side with Zod. Link fields allow only relative `/...` or `https://...` URLs (reject javascript/data/protocol-relative/malformed). Media IDs must exist. Featured menu item IDs must be positive ints, deduped, bounded (max 12), exist, and be eligible (visible, not archived, category active). Section display orders bounded ints. Text lengths bounded.
- **Sensitive data handling:** no passwords/tokens/session IDs/secrets in homepage data. Public read returns only public-safe fields/media refs/item display fields. No raw DB errors or stack traces returned to client. No `dangerouslySetInnerHTML`.
- **No auth/session changes:** no JWT claims/cookie settings/Argon2 params/session model/login/logout changes. Public sign-up remains disabled.
- **IDOR/integrity:** no client-supplied ownership ID trusted. Featured item selection cannot reference hidden/ineligible menu items; server rechecks eligibility (not just UI filtering). Media references verified server-side.
- **CSRF/origin:** mutation uses Server Action (Next built-in same-origin protections retained). No new mutating Route Handler; `assertSameOrigin` not needed.

## 4. Vitest cases

### `tests/homepage-validation.test.ts`
- Happy path: valid full payload parses (trimmed text, valid relative/https links, boolean checkboxes, display orders, nullable media IDs, ordered featured IDs).
- Happy path: optional secondary CTA/announcement link/intro fields empty.
- Invalid: missing required hero headline/subheadline/primary CTA label/href.
- Invalid: bad link protocol (`javascript:`, `data:`, `//evil.com`, malformed URL).
- Invalid: secondary CTA/announcement link half-filled pair (label without href or href without label).
- Invalid: over-max text lengths, out-of-range display order, invalid media ID.
- Invalid: too many featured IDs / duplicate IDs normalized or rejected per schema decision (documented in schema).

### `tests/homepage-model.test.ts`
- `getOrCreateHomepageContent` upserts singleton id=1 with explicit select.
- `updateHomepageContent` upserts singleton and replaces featured join rows in a transaction with ordered displayOrder values.
- `getPublicHomepageContent` returns safe defaults/null when missing and filters featured items to public-eligible records only.
- `countMediaReferences` (updated test) includes homepage hero/intro refs in total.

### `tests/homepage-actions.test.ts`
- Rejects when `requireAdmin()` fails (no model/media/menu-item calls).
- Invalid payload returns field errors; no DB write.
- Missing hero/intro media ID returns safe field error.
- Hidden/archived/inactive-category featured menu item ID is rejected; no save.
- Valid save verifies refs, calls `updateHomepageContent`, revalidates `/` and `/admin/homepage`, and redirects/returns success per implementation.
- DB error returns safe generic form error (no raw message leak).

### `tests/admin-homepage-page.test.tsx`
- Requires admin (unauthenticated/requireAdmin rejection path).
- Renders hero/announcement/featured/intro fields and section visibility/order controls for admin.
- Renders eligible featured menu item choices and current saved selection.
- Renders current public-preview/clear indication area.

### `tests/admin-shell.test.tsx` (update)
- Homepage nav item is a ready link to `/admin/homepage`.

## 5. Needs approval

- **Database/schema/migration (required):** add `HomepageContent` singleton + `HomepageFeaturedItem` join table + Media/MenuItem relations, then run `prisma migrate dev --name add_homepage_content` and regenerate Prisma client.
- **Public homepage behavior (scope boundary):** Feature 9 will make `app/(site)/page.tsx` render CMS-managed homepage sections (minimal functional layout) so "changes appear on the public homepage after save" is real. Feature 14 can further polish public homepage visual design/navigation composition. This avoids a fake admin-only feature while keeping Feature 14 focused on polish.
- **Featured-item eligibility rule (confirm):** only menu items that are `isVisible=true`, `isArchived=false`, and in an active category are selectable/publicly shown. Unavailable but visible items remain selectable and render with an "Unavailable" label.
- **Link policy (confirm):** CTA/announcement links allow relative internal paths (`/...`) or `https://` URLs only. No `mailto:`, `tel:`, or other schemes in this feature.
- **No new packages.** Uses existing Next/React/Prisma/Zod/shadcn/lucide/motion (motion only if a tiny existing reveal pattern is reused; not required).
- **No new top-level folders.**

## 6. Out of scope

- No full public-site polish pass (Feature 14 handles final homepage visual/navigation polish beyond minimal CMS-driven rendering).
- No general page builder, arbitrary blocks, drag-and-drop layout builder, or raw HTML/CSS/JS injection.
- No campaign scheduling, publish/unpublish calendar, or multi-language content.
- No new media upload/storage system (reuse Media Library).
- No menu item CRUD/category CRUD changes beyond reading/selecting eligible items and counting media refs.
- No metadata/social share editor (Feature 19).
- No auth/session/JWT/Argon2/rate-limit changes.

## 7. How to verify

Exact commands (after implementation):

```bash
pnpm exec vitest run tests/homepage-validation.test.ts tests/homepage-model.test.ts tests/homepage-actions.test.ts tests/admin-homepage-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build` per `package.json`.)

Manual browser checklist (owner):

- Sign in as admin, open `/admin/homepage`; confirm signed-out direct access redirects to `/login`.
- Save hero headline/subheadline, hero image, primary CTA, optional secondary CTA; confirm values persist after refresh.
- Enter invalid link (`javascript:alert(1)`, malformed URL) and confirm a clear field error; no save.
- Add announcement text/link and toggle announcement visibility off/on; confirm public `/` hides/shows it.
- Select featured menu items (only eligible items available), reorder selection, save; confirm public `/` shows selected items in order.
- Try selecting/keeping an ineligible item case (hidden/archived/inactive category via precondition) is blocked or filtered safely; public `/` never shows hidden/archived/inactive-category items.
- Upload/select intro image and edit intro text; remove optional sections and confirm public homepage has no broken empty blocks.
- Confirm media used by homepage cannot be deleted from Media Library.
- Check `/` on mobile and desktop widths for layout/readability; keyboard-focus and labels work in admin form.

## 8. Status

`verified`

Verification record:
- `pnpm exec prisma generate` → exit 0 (agent ran; Prisma Client generated from updated schema).
- `pnpm exec prisma migrate dev --name add_homepage_content` → exit 1 during agent session (P1001: local MySQL unreachable at 127.0.0.1:3309). Migration SQL file exists at `prisma/migrations/20261214114858_add_homepage_content/migration.sql`.
- `pnpm exec vitest run tests/homepage-validation.test.ts tests/homepage-model.test.ts tests/homepage-actions.test.ts tests/admin-homepage-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx` → exit 0 (agent ran; 6 files, 31 tests passed).
- `pnpm run verify` → exit 0 (agent ran before migration apply; 29 files / 210 tests passed; `eslint`: 0 errors, 11 pre-existing warnings; `tsc --noEmit`: clean; `next build`: success, includes `/admin/homepage`).
- Owner reported (not rerun by agent): DB migration applied successfully; `pnpm run verify` passed; manual browser checklist completed.
