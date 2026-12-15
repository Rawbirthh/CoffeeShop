# Feature 23 — Announcements, events, and promotions management

## 1. Goal
- **Visitor sees:** a new "Announcements & events" section on the public homepage showing only visible, admin-curated announcements/events/promotions in saved order (title, short description, optional event-date text, optional image, optional CTA link). If none are visible, the section is hidden and the homepage layout stays clean.
- **Admin can do:** create, edit, hide/show, reorder, and remove announcement entries from a protected `/admin/announcements` CMS screen (bounded list + form), including optional image selection from the Media Library and optional CTA link/date-display text.

## 2. Files

### Validation
- `validations/announcement.ts` — new Zod schema (single source of truth): `title` required (max 120), `description` required (max 800), `eventDateText` optional (max 80, plain display text like "Saturday, May 10 · 10:00 AM"), `imageMediaId` optional nullable positive int, `ctaLabel` optional (max 60), `ctaHref` optional safe link (`""` or relative `/...` or `https://`, max 300), `isVisible` checkbox boolean, `displayOrder` int 0..9999. Super-refine: CTA label/href must both be filled or both empty. Export `announcementSchema`, `announcementIdSchema`, `reorderAnnouncementSchema`, and inferred types.

### Model
- `models/announcement.ts` — new plain Prisma functions: `listAnnouncements({take,skip})`, `getAnnouncementById(id)`, `createAnnouncement(data)`, `updateAnnouncement(id,data)`, `setAnnouncementVisible(id,isVisible)`, `updateAnnouncementOrder(id,displayOrder)`, `deleteAnnouncement(id)`, `getPublicAnnouncements()`. Admin select includes fields needed for list/form; public select includes only safe fields + safe image fields (`storedFilename`, `altText`). Public query filters `isVisible: true`, orders by `displayOrder asc, createdAt desc`.
- `models/media.ts` — extend `countMediaReferences(id)` to include `prisma.announcement.count({ where: { imageMediaId: id } })` in the parallel count and total (prevents deleting referenced announcement images).

### Action
- `actions/announcement.ts` — `"use server"`; exports `AnnouncementFormState` and actions `saveAnnouncement`, `toggleAnnouncementVisible`, `reorderAnnouncement`, `removeAnnouncement`. Each action starts with `await requireAdmin()`. `saveAnnouncement` validates with Zod, verifies optional `imageMediaId` exists via `getMediaById`, creates/updates via model, catches errors with safe generic messages, then `revalidatePath("/admin/announcements")` and `revalidatePath("/")` and `redirect("/admin/announcements")` (outside try/catch). Toggle/reorder/remove validate IDs, handle missing records safely (no throw for benign not-found on toggle/remove/reorder), never delete media files/records, revalidate `/admin/announcements` and `/`.

### Pages / Components
- `app/admin/announcements/page.tsx` — server component; `await requireAdmin()` first; reads `searchParams.edit`; loads announcements + media + selected record in parallel; renders list + create/edit form (same single-page pattern as testimonials).
- `components/admin/announcement-form.tsx` — `"use client"` form using `useActionState(saveAnnouncement, null)`; fields for title, description, event date text, image select (Media Library), CTA label/href, visible checkbox, display order, hidden id; field-level errors + pending state; accessible labels/help text.
- `components/site/announcements-section.tsx` — server-safe presentational component (no client JS) rendering visible announcement cards/list; plain text only; image via `next/image` + `/media/[filename]` when present; CTA rendered as safe internal `Link` or external `https` link (`target="_blank" rel="noreferrer noopener"`); no section render when empty.
- `app/(site)/page.tsx` — load `getPublicAnnouncements()` in parallel with existing homepage data; render `<AnnouncementsSection ... />` on the homepage (after existing announcement banner / in a clear position) without changing the existing singleton homepage announcement behavior.
- `components/admin/admin-nav-items.ts` — add `{ label: "Announcements", href: "/admin/announcements", ready: true }` (placed near Homepage/Testimonials/Contact content group).

### Tests
- `tests/announcement-validation.test.ts` — new.
- `tests/announcement-model.test.ts` — new.
- `tests/announcement-actions.test.ts` — new.
- `tests/admin-announcements-page.test.tsx` — new.
- `tests/public-homepage.test.tsx` — update for announcements section rendering/empty-state.
- `tests/media-model.test.ts` — update reference-count coverage for announcement image refs.

### Database
- `prisma/schema.prisma` — add `Announcement` model and `Media` back-relation `announcementImages Announcement[] @relation("AnnouncementImage")`.
- `prisma/migrations/<timestamp>_add_announcements/migration.sql` — migration creating `Announcement` table + FK/index.

## 3. Security and authorization
- **Protected entry points:** `app/admin/announcements/page.tsx` calls `requireAdmin()` itself. Every announcement Server Action (`saveAnnouncement`, `toggleAnnouncementVisible`, `reorderAnnouncement`, `removeAnnouncement`) calls `requireAdmin()` itself. No public mutation route is added.
- **Role/ownership checks:** `requireAdmin()` enforces active DB session + current ADMIN/active account (existing JWT/Argon2id/session system unchanged). No ownership model needed (single-admin CMS content); IDs are validated with Zod before use.
- **Input validation:** all action inputs parsed with Zod before any model write. `imageMediaId` is server-verified to exist in `Media`. CTA links restricted to relative path or `https://` (reject `javascript:`, `http:`, `//`, etc.). Text is trimmed and length-bounded. Display order bounded integer.
- **Sensitive data handling:** public query returns only safe display fields (no internal admin metadata beyond what is needed for rendering; no secrets). Text rendered as plain React text (no `dangerouslySetInnerHTML`). Image paths use existing safe `/media/[filename]` route. No JWT/session/Argon2id logic changes.
- **Media deletion safety:** deleting a media file/record remains blocked when referenced by an announcement image (`countMediaReferences` updated). Removing an announcement deletes only the announcement row.

## 4. Vitest cases
Concrete cases to add/update:

### Validation (`tests/announcement-validation.test.ts`)
- Happy path: valid complete payload (title/description/date text/image/CTA/visible/order) parses.
- Happy path: minimal payload (title + description only, optional fields empty/null) parses with defaults/coercions.
- Invalid: missing title, missing description, title/description too long, eventDateText too long.
- Invalid: bad CTA URL (`javascript:alert(1)`, `http://`, `//evil`, over max length); CTA label without href and href without label rejected.
- Invalid: bad image id / bad display order / bad reorder direction.

### Model (`tests/announcement-model.test.ts`)
- `getPublicAnnouncements()` filters `isVisible: true` and orders by `displayOrder asc, createdAt desc` with safe select.
- `createAnnouncement` / `updateAnnouncement` map validated fields (including nullable image/date text/CTA) to Prisma.
- `deleteAnnouncement` deletes by id only (no media delete).

### Actions (`tests/announcement-actions.test.ts`)
- Happy path: admin can create announcement (valid input) -> model create called, revalidatePath `/admin/announcements` and `/`, redirect.
- Happy path: admin can update existing announcement; toggle visibility; reorder swap; remove deletes row only.
- Invalid input: missing/invalid fields return field errors; no model write.
- Invalid image ref: nonexistent `imageMediaId` returns safe image field error; no write.
- Auth/guard: unauthenticated/non-admin/requireAdmin rejection blocks save/toggle/reorder/remove (actions reject before mutation).
- Failure: model throws -> safe generic error result (no raw DB error leak).

### UI (`tests/admin-announcements-page.test.tsx`, `tests/public-homepage.test.tsx`)
- Admin page renders list + form for authorized admin; empty state shown.
- Public homepage renders visible announcements section with title/description/date/CTA/image alt-safe content; hidden announcements absent.
- Public homepage hides announcements section when there are no visible announcements.
- External CTA uses safe `rel` attrs; internal CTA uses internal link (covered by render assertions).

### Media refs (`tests/media-model.test.ts`)
- `countMediaReferences` includes announcement image reference count (blocks delete when referenced).

## 5. Needs approval
- **Database/schema/migration change (required):** add `Announcement` model + `Media.announcementImages` relation and create/apply migration `add_announcements`. (Needs explicit approval before install/migration commands.)
- **New packages:** none.
- **New folders/files:** normal feature folders already exist (`app/admin/announcements/` page route is a new route folder consistent with existing pattern; no new top-level architecture folder).
- **External services:** none.
- **Product decision (confirm in approval):** public placement is a homepage section only (no new `/events` public page, no nav/metadata/routing expansion). The existing singleton homepage "announcement banner" (Feature 9) remains unchanged; Feature 23 adds a separate multi-entry announcements list/section.

## 6. Out of scope
- No dedicated public `/events` page, no public nav/footer metadata changes for announcements (homepage section only in this slice).
- No online ordering promotions, coupon/discount codes, checkout/payment integration, or customer-targeted campaigns.
- No automated email/SMS marketing, external calendar sync, or complex scheduling workflow.
- No automatic date-based publish/expiry (manual visible/hidden control only). Event date/time is plain display text; no timezone/date parsing logic.
- No public submission/comments/likes, no rich text/HTML, no multi-language content.
- No change to existing singleton homepage announcement banner behavior/data model (Feature 9).

## 7. How to verify
Run after implementation (one-shot Vitest mode, no watch):

```powershell
pnpm exec vitest run tests/announcement-validation.test.ts tests/announcement-model.test.ts tests/announcement-actions.test.ts tests/admin-announcements-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts
pnpm run verify
```

`pnpm run verify` must pass as the full gate (`pnpm run test` + `pnpm run lint` + `pnpm run typecheck` + `pnpm run build`).

**Manual browser checklist (owner):**
- Sign in as admin; open `/admin/announcements`; confirm empty state.
- Create an announcement with title/description/date text/image/CTA/visible checked/order 0; confirm it appears in list and on homepage.
- Edit the announcement; confirm changes persist.
- Hide/show toggle removes/restores homepage visibility.
- Reorder two announcements; confirm homepage order matches.
- Remove an announcement; confirm row removed but Media Library image still exists.
- Try deleting a media item referenced by an announcement; confirm delete is blocked with the existing "still used" protection.
- Confirm invalid CTA (`javascript:` / label-without-link) shows field error.
- Confirm `/` hides announcements section when no visible announcements exist.
- Check homepage mobile/tablet/desktop layout, keyboard focus, and visible CTA/link behavior.
- Confirm signed-out access to `/admin/announcements` is denied/redirected and public site has no admin controls.

## 8. Status
`verified`

Verification (agent-run, 2026-12-15):
- `pnpm exec vitest run tests/announcement-validation.test.ts tests/announcement-model.test.ts tests/announcement-actions.test.ts tests/admin-announcements-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts` -> exit 0 (6 files, 52 tests passed)
- `pnpm run verify` -> exit 0 (`pnpm run test`: 65 files / 453 tests passed; `pnpm run lint`: exit 0, 0 errors / 15 warnings pre-existing pattern incl. 1 new test mock warning same as existing; `pnpm run typecheck`: clean; `pnpm run build`: passed, `/admin/announcements` present)
- Migration SQL created (`prisma/migrations/20261215150000_add_announcements/migration.sql`) and Prisma client generated; **migration not applied to local DB in this session** (DB apply is a local environment step). Manual browser smoke still required.
