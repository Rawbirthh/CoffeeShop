# Feature 11 — Gallery management

Status: `verified`

## 1. Goal

- **Visitor (public, later Feature 17):** no public gallery page in this feature. This feature only prepares safe, CMS-managed gallery data (visible entries, saved order, valid image refs, alt/caption text) for Feature 17 to render.
- **Admin:** can open a protected `/admin/gallery` page to add gallery entries by selecting an existing Media Library image, edit caption/alt text, hide/show entries, reorder entries, and remove gallery entries. The list shows image preview, caption, alt text, visibility, and display order.

## 2. Files

### Validation
- `validations/gallery.ts` — **new**. Zod schemas/types (single source of truth).
  - `galleryEntrySchema`: `imageMediaId` required positive int (must reference existing Media); `caption` optional trimmed string max 160 (empty string allowed); `altText` required trimmed string min 1 max 160; `isVisible` checkbox (`"on"` => true); `displayOrder` coerced int 0..9999.
  - `galleryEntryIdSchema`: positive int id.
  - `reorderGalleryEntrySchema`: `{ id, direction: "up" | "down" }`.
  - Export `GalleryEntryInput`.

### Model
- `models/gallery.ts` — **new** (Prisma only). Exports:
  - `listGalleryEntries({ take, skip })` ordered by `displayOrder asc, createdAt desc` with explicit select.
  - `getGalleryEntryById(id)`.
  - `createGalleryEntry(data)`, `updateGalleryEntry(id, data)`.
  - `setGalleryEntryVisible(id, isVisible)`.
  - `updateGalleryEntryOrder(id, displayOrder)`.
  - `deleteGalleryEntry(id)` (deletes gallery row only; never deletes Media row/file).
- `models/media.ts` — **edit** `countMediaReferences(id)` to include `prisma.galleryEntry.count({ where: { imageMediaId: id } })` in the parallel count and total. This prevents deleting a media file still referenced by a gallery entry.

### Action
- `actions/gallery.ts` — **new** (`"use server"`; every action defends itself).
  - `saveGalleryEntry(prev, formData)`: `requireAdmin()` -> Zod parse -> confirm selected media exists via `getMediaById` -> create or update -> `revalidatePath("/admin/gallery")` (and `revalidatePath("/gallery")` future-safe) -> `redirect("/admin/gallery")`. Generic safe form errors; no raw DB errors.
  - `toggleGalleryEntryVisible(formData)`: `requireAdmin()` + id parse + existence check + toggle -> revalidate admin/gallery paths.
  - `reorderGalleryEntry(formData)`: `requireAdmin()` + parse + bounded list swap (same safe edge/equal-order pattern as categories) -> revalidate.
  - `removeGalleryEntry(formData)`: `requireAdmin()` + id parse + delete gallery row only -> revalidate. No media deletion here.
  - No public action; no client-passed admin flag/owner id trusted.

### Pages/Components
- `app/admin/gallery/page.tsx` — **new** protected Server Component. Starts with `await requireAdmin()`. Loads gallery entries (bounded `take: 200`) and media list for picker. Renders create/edit form + list with preview, caption, alt, visibility badge, display order, Edit/Hide-Show/Up/Down/Remove actions. Empty state. Uses `searchParams.edit` for selected entry like categories.
- `components/admin/gallery-form.tsx` — **new** `"use client"` form using `useActionState(saveGalleryEntry, null)`. Fields: hidden id, media picker (required image), selected image preview + clear/change affordance, caption input, alt text input, displayOrder, visible checkbox. Field-level errors + form error. Submit pending state. Uses existing `MediaPicker` and shadcn inputs/buttons.
- `components/admin/admin-nav-items.ts` — **edit**: mark `Gallery` as `ready: true, href: "/admin/gallery"`.

### Tests
- `tests/gallery-validation.test.ts` — **new**.
- `tests/gallery-model.test.ts` — **new** (mock Prisma).
- `tests/gallery-actions.test.ts` — **new** (mock auth, models, next/cache/navigation).
- `tests/admin-gallery-page.test.tsx` — **new** (render smoke + admin guard behavior as practical).
- `tests/media-model.test.ts` — **edit** to cover gallery reference counting in `countMediaReferences`.
- (optional small) `tests/admin-shell.test.tsx` only if nav-item count/labels assertions need update; prefer not touching unless required by existing test.

### Database
- `prisma/schema.prisma` — **edit**: add `GalleryEntry` model and reverse relation on `Media`.
  - `GalleryEntry`: `id Int @id @default(autoincrement())`, `imageMediaId Int`, `imageMedia Media @relation("GalleryEntryImage", fields: [imageMediaId], references: [id], onDelete: Restrict)`, `caption String @default("") @db.VarChar(160)`, `altText String @db.VarChar(160)`, `isVisible Boolean @default(true)`, `displayOrder Int @default(0)`, `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`; indexes `@@index([isVisible, displayOrder])`.
  - `Media` gains `galleryEntries GalleryEntry[] @relation("GalleryEntryImage")`.
- Migration required (new table/FK/index): `prisma/migrations/<timestamp>_add_gallery_entries/migration.sql` via `prisma migrate dev --create-only --name add_gallery_entries`, then apply after approval.

## 3. Security and authorization

- **Protected entry points:** `app/admin/gallery/page.tsx` calls `requireAdmin()` itself. Every gallery Server Action (`saveGalleryEntry`, `toggleGalleryEntryVisible`, `reorderGalleryEntry`, `removeGalleryEntry`) calls `requireAdmin()` itself. No public gallery mutation route.
- **No auth/JWT/Argon2/session changes.** No changes to `lib/auth.ts`, `lib/session.ts`, login/logout, cookie settings, or session lifecycle.
- **Input validation:** all action inputs validated with Zod before model calls. `imageMediaId` is verified to exist server-side (`getMediaById`) before create/update; invalid/missing media returns a field error. IDs parsed as positive ints. Caption/alt length bounded.
- **Data integrity / reference safety:** `GalleryEntry.imageMediaId` uses `onDelete: Restrict` (DB refuses media delete while referenced). App-level `countMediaReferences()` also blocks media delete with a clear message (defense in depth, consistent with existing media behavior). Removing a gallery entry deletes only the `GalleryEntry` row; it never deletes the `Media` row/file.
- **Public exposure:** none in this feature (no public `/gallery` page yet). Feature 17 must expose only visible entries and safe fields (no admin metadata/secrets). Model selects remain explicit.
- **XSS/content safety:** caption/alt rendered as plain React text; no `dangerouslySetInnerHTML`. No raw HTML input.
- **CSRF/origin:** uses Next.js Server Actions (same-origin protections preserved). No custom mutating Route Handler added.
- **IDOR/ownership:** single-admin CMS; records are global content. No owner-id field accepted from client. IDs are only used for admin-managed content after `requireAdmin()`.

## 4. Vitest cases

### `tests/gallery-validation.test.ts` (happy/invalid)
- accepts valid create input (imageMediaId, caption, altText, visible, displayOrder).
- accepts edit-safe values (empty caption optional; visible unchecked => false).
- rejects missing imageMediaId / non-positive imageMediaId.
- rejects missing/blank altText and altText over max length.
- rejects caption over max length.
- rejects invalid displayOrder (negative, non-integer/NaN, > 9999).
- rejects invalid reorder direction / invalid id.

### `tests/gallery-model.test.ts`
- `listGalleryEntries` orders by `displayOrder asc, createdAt desc` and uses explicit select.
- `createGalleryEntry` / `updateGalleryEntry` pass validated data.
- `setGalleryEntryVisible` updates visibility.
- `deleteGalleryEntry` deletes gallery row by id only.
- `countMediaReferences` includes gallery entry reference count (edit existing `tests/media-model.test.ts` to assert gallery count contributes to total / blocks delete case).

### `tests/gallery-actions.test.ts` (happy/invalid/failure/security)
- happy: authorized save creates entry (valid media exists) and revalidates `/admin/gallery`.
- happy: authorized save updates existing entry.
- happy: toggle visible flips state for existing entry.
- happy: reorder swaps neighbors; edge reorder no-ops.
- happy: remove deletes gallery entry row and revalidates.
- invalid: missing/invalid alt text or image returns field/form error; no model write.
- invalid: selected media id does not exist -> field error; no create/update.
- invalid: bad id on toggle/reorder/remove -> no-op/safe error.
- failure: DB unique/constraint error mapped to safe generic message (no raw error leak).
- security: unauthenticated/unauthorized admin guard blocks each action before parse/write (`requireAdmin` rejection; model not called).
- security: delete action does not call media delete function.

### `tests/admin-gallery-page.test.tsx`
- redirects/denies when `requireAdmin()` rejects (matches existing admin-page test pattern).
- renders list with preview/caption/alt/visibility/order and edit form when authorized (mocked models).

## 5. Needs approval

- **Database/schema change (requires explicit approval before migration):** add `GalleryEntry` model + `Media.galleryEntries` relation; create/apply migration `add_gallery_entries`. No existing table/data destructive change.
- **New packages:** none.
- **New folders/files:** normal feature files/routes listed above (`app/admin/gallery/`, `components/admin/gallery-form.tsx`, `models/actions/validations/tests` files) — no new top-level architecture folder.
- **External services:** none.
- **pnpm build-script approval:** none expected (no new dependency/native package).
- **Design decision (confirm in approval):** gallery entry uses required `altText` + optional `caption` (no separate title field) to satisfy Feature 11 with minimal fields. If you prefer a separate `title`, I’ll add it (small schema/validation/UI change).

## 6. Out of scope

- Public `/gallery` page rendering (Feature 17).
- Lightbox/carousel/public gallery UX (Feature 17; optional lightbox only if approved there).
- Image upload/editing/cropping, video/audio, social import, customer submissions, comments/likes.
- Media Library internals changes beyond reference counting.
- Multi-image batch upload workflow, categories/tags for gallery, pagination UI beyond bounded list.
- Any auth/session/JWT/Argon2/middleware/CSP change.

## 7. How to verify

Exact commands (after implementation):

```powershell
pnpm exec vitest run tests/gallery-validation.test.ts tests/gallery-model.test.ts tests/gallery-actions.test.ts tests/admin-gallery-page.test.tsx tests/media-model.test.ts
pnpm run verify
```

`pnpm run verify` runs (per repo): `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).

Manual browser checklist (owner):
- Sign in as admin; confirm Gallery nav appears and `/admin/gallery` loads.
- Add a gallery entry by picking a Media Library image; set alt text (+ optional caption); save. Entry appears with preview/correct data.
- Edit an entry (caption/alt/order/visibility/image) and confirm save.
- Toggle Hide/Show and reorder Up/Down; confirm list/order/visibility state updates.
- Remove an entry; confirm row is gone but the underlying Media item still exists in `/admin/media`.
- Try deleting that media in Media Library while referenced by a gallery entry; expect delete blocked. Remove/unreference entry then delete succeeds.
- Invalid input: empty alt text / missing image shows field error; no broken save.
- Signed-out/direct access to `/admin/gallery` redirects to login (protected page/action behavior).

## 8. Status

`awaiting approval`

Planned implementation order after approval (MVC): validation -> model -> Prisma schema/migration (with explicit approval) -> actions -> admin page/components -> tests -> full verify.

## Verification

- Targeted: `pnpm exec vitest run tests/gallery-validation.test.ts tests/gallery-model.test.ts tests/gallery-actions.test.ts tests/admin-gallery-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx` -> exit 0 (6 files, 49 tests passed).
- Full gate: `pnpm run verify` -> exit 0.
  - `pnpm run test` (vitest run): 38 files, 272 tests passed.
  - `pnpm run lint` (eslint): exit 0, 0 errors, 12 warnings (11 pre-existing + 1 same-pattern 
o-img-element warning in new 	ests/admin-gallery-page.test.tsx mock).
  - `pnpm run typecheck` (tsc --noEmit): exit 0.
  - `pnpm run build` (next build): exit 0; /admin/gallery listed as dynamic route.
- Prisma: `pnpm exec prisma validate` passed; migration `20261214125214_add_gallery_entries` created (create-only) and applied via `pnpm exec prisma migrate deploy`; `pnpm exec prisma generate` succeeded.
- Manual browser checklist: not run by agent (owner should verify).
