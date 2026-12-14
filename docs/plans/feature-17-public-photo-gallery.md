# Feature 17 — Public photo gallery

Status: `verified`

## 1. Goal

- Visitor can open `/gallery` and see a polished, responsive gallery of coffee shop photos managed in the CMS (Feature 11), with meaningful alt text and captions when present.
- Only visible gallery entries appear, in the saved display order. Hidden entries and internal/admin fields are never exposed.
- Missing optional captions and empty gallery state are handled gracefully (clear empty state, no broken layout).
- Admin does nothing new in this feature: existing Feature 11 admin editor/actions already manage gallery entries and revalidate `/gallery`.

## 2. Files

### Validation

- No change. Reuse `validations/gallery.ts` (admin-only input rules). Public gallery is read-only.

### Model

- `models/gallery.ts` — **update** to add a public-safe read function (e.g. `getPublicGalleryEntries()`).
  - Query only `isVisible: true`, ordered by `displayOrder asc, createdAt desc` (same saved order used by admin).
  - Explicit `select` only safe public fields needed by the page: caption, altText, displayOrder (or stable key for render), and related `imageMedia` safe fields (`storedFilename`, `altText`).
  - Do not expose `createdAt`/`updatedAt` or other internal/admin-only fields.
- `models/gallery.ts` existing admin functions remain unchanged.

### Action

- No new Server Actions. No existing action changes.
- Confirmed existing behavior: `actions/gallery.ts` already requires admin, validates, mutates safely, and revalidates `/admin/gallery` and `/gallery` (no code change).

### Pages/Components

- `app/(site)/gallery/page.tsx` — **create** read-only public Server Component page.
  - Load public gallery entries (and `getPublicSiteSettings()` only if needed for heading/metadata context) with server-side data access.
  - Render a responsive image grid/list with `next/image`, meaningful `alt` (`entry.altText`), optional caption only when non-empty, and safe media URL pattern `/media/${encodeURIComponent(storedFilename)}` (same pattern as existing public pages).
  - Include page heading/intro copy consistent with the CoffeeShop public style (simple, specific), visible focus styles, and no layout-breaking empty states.
  - Add page metadata (`title`/`description`) using site settings/CMS-safe fallback (no Feature 19 admin metadata controls).
  - No lightbox (simpler, meets acceptance criteria); images/captions remain directly visible.
- `components/site/public-nav.ts` — **update** to enable Gallery (`/gallery`, `enabled: true`) now that the route exists.
- `components/site/reveal.tsx` — **reuse only** if a subtle entrance is used; respect reduced motion (existing component already does).

### Tests

- `tests/public-gallery-page.test.tsx` — **create** (Vitest + React Testing Library, `@vitest-environment jsdom`).
- `tests/gallery-model.test.ts` — **update** to cover the new public-safe read function.
- `tests/site-layout.test.tsx` — **update** nav assertions because Gallery becomes an enabled implemented route.
- `tests/gallery-actions.test.ts` / `tests/gallery-validation.test.ts` / `tests/admin-gallery-page.test.tsx` — **no change expected**; re-run as regression.

### Database

- No Prisma schema change. No migration.

## 3. Security and authorization

- Public page is read-only; no new mutations or Route Handlers.
- No auth/session/JWT/Argon2 changes. No `requireAdmin()` needed in the public page because it exposes only published/public-safe gallery content.
- Existing admin gallery actions remain protected by `requireAdmin()` + Zod validation + safe media-reference checks (already implemented; unchanged).
- Public model query enforces `isVisible: true` server-side and uses explicit `select` to return only safe fields (caption, alt text, safe image filename/alt). No internal timestamps, admin flags beyond the visibility filter, secrets, or storage internals beyond the controlled public media filename.
- Images render through existing controlled media route (`/media/[filename]`) with safe URL encoding; no user-supplied path is used as a filesystem path.
- No `dangerouslySetInnerHTML`; React text escaping only.
- Enabling nav only exposes an implemented public route; no admin links/data added.

## 4. Vitest cases

### `tests/gallery-model.test.ts` (update)

- `getPublicGalleryEntries()` returns only visible entries, ordered by `displayOrder asc, createdAt desc`.
- Uses explicit safe select including related image media safe fields; does not select internal timestamps/admin-only fields.

### `tests/public-gallery-page.test.tsx` (create)

- Renders visible gallery entries with image alt text and captions when provided.
- Renders entries in model-provided order.
- Hidden entries are absent when model returns only visible rows (query contract) and page renders returned data only.
- Empty state renders when no visible entries exist (no broken layout).
- Missing caption is handled gracefully (image/alt still render).
- Uses safe media URL (`/media/<encoded filename>`) and meaningful image alt.
- Does not expose admin controls or sensitive/internal fields (`Edit`, `Save`, `Dashboard`, `passwordHash`, `JWT_SECRET`, `sessionId`, `isVisible`, `createdAt` not rendered as leaked labels/values).

### `tests/site-layout.test.tsx` (update)

- Gallery nav link is present/enabled and points to `/gallery`.
- Contact remains disabled until Feature 18.
- Existing public-layout safety/skip-link/mobile-nav assertions remain green.

### Regression (no code changes expected)

- `tests/gallery-actions.test.ts` still passes (admin auth, validation, revalidate `/gallery`).
- `tests/gallery-validation.test.ts` still passes.
- `tests/admin-gallery-page.test.tsx` still passes.

## 5. Needs approval

- New packages: **none**.
- Database/schema/migration changes: **none**.
- New folders: `app/(site)/gallery/` only (route folder for the new public page).
- External services: **none**.
- Note: lightbox/image enlargement is intentionally **not** included (simpler). If you want an accessible lightbox, approve it as a small follow-up design choice before implementation.

## 6. Out of scope

- No lightbox/modal image enlargement (unless separately approved).
- No admin gallery CRUD/validation/action behavior changes (Feature 11 already complete).
- No DB/schema/migration changes.
- No media upload/storage/route changes.
- No public contact page or enabling Contact nav (Feature 18).
- No SEO metadata CMS (Feature 19).
- No captions/comments/likes/social imports/video.
- No pagination/infinite scroll (reasonable small gallery; bounded by CMS-managed entries).

## 7. How to verify

Exact command:

```bash
pnpm exec vitest run tests/gallery-model.test.ts tests/public-gallery-page.test.tsx tests/site-layout.test.tsx tests/gallery-actions.test.ts tests/gallery-validation.test.ts tests/admin-gallery-page.test.tsx
```

Full gate (required before claiming done):

```bash
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`.)

Manual browser checklist (owner):

- Open `/gallery` on mobile, tablet, and desktop: grid/layout is responsive, no horizontal overflow, images do not cause obvious layout jumps.
- Confirm only visible CMS gallery entries appear, in saved order; hidden entries do not appear.
- Confirm captions show only when present; missing captions do not leave broken placeholders.
- Confirm image alt text is meaningful (inspect image or use screen reader).
- Confirm empty state looks clean when no visible gallery entries exist.
- Confirm header/nav shows Gallery and it routes correctly; Contact still not shown/enabled.
- Keyboard check: nav links and any interactive elements have visible focus and work without mouse.
- After admin gallery save/toggle/reorder/remove, refresh `/gallery` and confirm content updates (revalidation).

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec vitest run tests/gallery-model.test.ts tests/public-gallery-page.test.tsx tests/site-layout.test.tsx tests/gallery-actions.test.ts tests/gallery-validation.test.ts tests/admin-gallery-page.test.tsx` → exit 0 (6 files, 51 tests passed)
- `pnpm run verify` → exit 0
  - `pnpm run test` (`vitest run`): 47 files, 325 tests passed
  - `pnpm run lint` (`eslint`): exit 0 (0 errors, 13 warnings; all pre-existing)
  - `pnpm run typecheck` (`tsc --noEmit`): exit 0
  - `pnpm run build` (`next build`): exit 0; `/gallery` listed as dynamic route (`ƒ /gallery`)
- Legitimate test update (scope-adjacent): `tests/public-homepage.test.tsx` updated to expect `/gallery` as an implemented enabled route (Contact remains absent). This matches Feature 17 enabling Gallery in shared public nav.
- Blockers: none. Manual browser smoke still required (see checklist above).
