# Feature 19 — Page metadata and social sharing controls

Status: `verified`

## 1. Goal

- Visitor sees correct browser/social metadata on public pages (Home, Menu, About, Gallery, Contact) using Next.js Metadata API: title, description, and social/share image with sensible fallbacks when admin leaves fields blank.
- Admin can manage default site metadata (default title, description, share image) and page-specific metadata (title, description, social image) for the 5 supported public pages from one protected admin page.
- Admin can also rely on existing site identity/page content fallbacks (site name/tagline/page headings) without broken or private metadata.

## 2. Files

### Validation

- `validations/page-metadata.ts` — **create**. Zod schema for one save payload: default meta title/description/share-image ID + per-page entries (fixed keys: `home`, `menu`, `about`, `gallery`, `contact`). Rules: trim; bounded lengths (title <= 120, description <= 320, matching DB); empty string allowed (means fallback); optional media IDs coerced to positive int/null like existing media ID pattern; page key restricted to the supported enum/list; reject unknown keys/duplicate page keys. No raw HTML field (plain text only).

### Model

- `models/page-metadata.ts` — **create**. Plain Prisma functions: `getPageMetadataForAdmin()` (loads default metadata from SiteSettings + all PageMetadata rows for the 5 keys, creates missing page rows by upsert-in-read or returns defaults in code; no secrets/internal-only fields beyond needed IDs/timestamps for admin form), `getPublicPageMetadata(pageKey)` / `getPublicMetadataMap()` (public-safe select only: title/description/social image filename/alt; no timestamps/admin IDs beyond safe media ref), `savePageMetadata(input)` (transaction/upsert SiteSettings default fields + upsert each page key row). Explicit `select` objects.
- `models/site-settings.ts` — **update** public/admin selects/types to include default metadata fields and default share image relation used by metadata fallback; keep existing settings behavior intact.
- `models/media.ts` — **update** `countMediaReferences()` to count `SiteSettings.defaultShareImageMediaId` and `PageMetadata.socialImageMediaId` references so used share images cannot be deleted (defense-in-depth with FK `onDelete: SetNull` choice noted below).

### Action

- `actions/page-metadata.ts` — **create** `savePageMetadataAction` Server Action (`"use server"`). Flow: `await requireAdmin()` -> Zod `safeParse` -> validate each referenced media ID exists via model (`getMediaById`) for default + per-page image fields (field-specific errors) -> call model save -> `revalidatePath` for `/admin/metadata`, `/`, `/menu`, `/about`, `/gallery`, `/contact` (and `revalidatePath("/", "layout")` for shared metadata/layout consumers) -> return success/error state. No raw form/DB errors leaked.

### Pages/Components

- `app/admin/metadata/page.tsx` — **create** protected admin Server Component. Calls `requireAdmin()` first, loads metadata + media list, renders `PageMetadataForm`.
- `components/admin/page-metadata-form.tsx` — **create** client form (`useActionState`) with sections: Default metadata, then one section per supported public page (Home/Menu/About/Gallery/Contact). Uses existing `MediaPicker` + selected-image preview pattern; clear buttons; field errors; pending/success states; accessible labels/help text.
- `components/admin/admin-nav-items.ts` — **update** add `Page metadata` (`/admin/metadata`, ready).
- `app/layout.tsx` — **update** static `metadata` export to `generateMetadata()` (or equivalent) that reads public-safe default settings/site metadata; sets safe defaults when DB/config missing. No secret exposure.
- `app/(site)/page.tsx` — **update** to `generateMetadata()` using CMS page metadata for `home` with fallbacks (home meta -> default meta -> site name/tagline existing content). Keep page rendering logic unchanged except metadata source.
- `app/(site)/menu/page.tsx` — **update** static metadata to `generateMetadata()` for `menu` key with fallbacks.
- `app/(site)/about/page.tsx` — **update** existing `generateMetadata()` to prefer CMS page metadata for `about`, then existing about title/intro, then defaults.
- `app/(site)/gallery/page.tsx` — **update** existing `generateMetadata()` to prefer CMS page metadata for `gallery`, then defaults.
- `app/(site)/contact/page.tsx` — **update** existing `generateMetadata()` to prefer CMS page metadata for `contact`, then defaults.
- `lib/site-metadata.ts` — **create** small pure helper(s) for composing Next.js `Metadata` objects (title/description/openGraph/twitter/canonical/image URL resolution) from public-safe metadata + fallbacks. No DB/auth/service layer; just deterministic formatting. (Justified to avoid duplicating the same fallback/OG composition across 6 pages.)

### Tests

- `tests/page-metadata-validation.test.ts` — **create**.
- `tests/page-metadata-model.test.ts` — **create**.
- `tests/page-metadata-actions.test.ts` — **create**.
- `tests/admin-metadata-page.test.tsx` — **create**.
- `tests/site-metadata-helper.test.ts` — **create** (pure helper behavior/fallback/canonical rules).
- Update existing tests affected by nav/metadata behavior as needed (minimal): `tests/admin-nav.test.tsx` (nav item present), public page tests that assert metadata (`tests/public-homepage.test.tsx`, `tests/public-menu-page.test.tsx` / if absent create none, `tests/public-about-page.test.tsx`, `tests/public-gallery-page.test.tsx`, `tests/public-contact-page.test.tsx`) only where metadata expectations are currently asserted/required; avoid broad rewrites.

### Database

- `prisma/schema.prisma` — **update** (approved migration required before implementation).
  - Extend `SiteSettings` with default metadata fields:
    - `defaultMetaTitle String @default("") @db.VarChar(120)`
    - `defaultMetaDescription String @default("") @db.VarChar(320)`
    - `defaultShareImageMediaId Int?`
    - `defaultShareImage Media? @relation("SiteSettingsDefaultShareImage", fields: [defaultShareImageMediaId], references: [id], onDelete: SetNull)`
  - Add `PageMetadata` model:
    - `id Int @id @default(autoincrement())`
    - `pageKey String @unique @db.VarChar(40)` // app-validated fixed keys: home/menu/about/gallery/contact
    - `title String @default("") @db.VarChar(120)`
    - `description String @default("") @db.VarChar(320)`
    - `socialImageMediaId Int?`
    - `socialImage Media? @relation("PageMetadataSocialImage", fields: [socialImageMediaId], references: [id], onDelete: SetNull)`
    - `createdAt DateTime @default(now())`
    - `updatedAt DateTime @updatedAt`
  - Extend `Media` reverse relations: `defaultShareForSettings SiteSettings[] @relation("SiteSettingsDefaultShareImage")`, `pageMetadataSocialImages PageMetadata[] @relation("PageMetadataSocialImage")`.
- Migration: `prisma/migrations/<timestamp>_feature_19_page_metadata/migration.sql` (or Prisma-generated name) adding columns/table/FKs/indexes. No data-destructive change.

## 3. Security and authorization

- Protected entry points (every call checks auth itself):
  - `app/admin/metadata/page.tsx` calls `requireAdmin()`.
  - `actions/page-metadata.ts#savePageMetadataAction` calls `requireAdmin()`.
  - No new Route Handlers. No public mutation endpoint.
- Role/ownership: admin-only (`requireAdmin()` enforces active DB session + active ADMIN user; JWT/session/Argon2 unchanged). No ownership resource beyond single-site admin CMS.
- Input validation: Zod server-side before any write; fixed allowlisted page keys; duplicate/unknown keys rejected; lengths bounded; media IDs must be positive ints or null and must reference existing Media records; empty strings normalized as "no override" (fallback) not rendered as unsafe HTML.
- Sensitive data handling / exposure:
  - Public metadata readers return only safe fields (title/description + safe image filename/alt). No timestamps, secrets, password hashes, JWT/session data, internal admin fields.
  - Media refs validated by ID; no arbitrary URLs accepted for social image.
  - No `dangerouslySetInnerHTML`; metadata values are passed as plain text to Next.js Metadata API.
  - Canonical/metadataBase only when a verified server-configured base URL is present (see Needs approval); otherwise omit canonical/absolute base to avoid leaking/wrong host. No user-supplied host.
- CSRF/origin: existing Server Action same-origin protections retained; no custom mutating Route Handler added.
- Cache/revalidation: saving metadata revalidates affected public pages/layout so metadata updates are visible.

## 4. Vitest cases

### `tests/page-metadata-validation.test.ts`

- Happy path: valid default + 5 page entries (empty optional overrides allowed) parses.
- Invalid: title/description too long, invalid page key, duplicate page key, invalid media ID (non-positive/float/string junk), unknown fields handled safely by schema choice.
- Empty-string normalization: blank title/description become `""` (fallback) not `null` surprises.

### `tests/page-metadata-model.test.ts`

- Happy path: `savePageMetadata` upserts default SiteSettings metadata + page rows for supported keys.
- Happy path: public read returns only safe metadata/image refs for a page key.
- Fallback behavior: missing page row / empty values produce empty override result (caller composes fallback).
- Security: public select does not expose timestamps/secret/internal fields; unsupported key returns safe null/default (no throw leaking internals).

### `tests/page-metadata-actions.test.ts`

- Happy path: authorized admin save validates, confirms media IDs exist, saves, revalidates expected paths, returns success.
- Auth failure: unauthenticated/unauthorized call denied (requireAdmin redirect/error path as per test harness pattern) and no write.
- Invalid input: bad key/length/media id returns field errors; no DB write.
- Failure: missing media reference returns safe field error; DB error returns generic safe error.

### `tests/admin-metadata-page.test.tsx`

- Happy path: protected page renders default + 5 page sections and save control for admin.
- Security: unauthenticated access follows existing admin protection behavior (redirect/deny via requireAdmin mock pattern).

### `tests/site-metadata-helper.test.ts`

- Fallback precedence: page override > page/content fallback > default metadata > site identity/default.
- OpenGraph/Twitter metadata includes safe title/description/image when present; no image field when absent.
- Canonical only when configured base URL is valid; omitted when missing/invalid.
- No private fields passed through.

### Regression / updates

- `tests/admin-nav.test.tsx` (or existing nav test): Page metadata item visible/linked.
- Existing public page tests keep passing; update only assertions directly affected by metadata source changes.
- `tests/media-actions.test.ts` / media-model tests (if needed): deletion blocked when media referenced by default/page metadata image.

## 5. Needs approval

- **Database/schema/migration change (required):** add SiteSettings default metadata columns + new `PageMetadata` table + Media relations; run Prisma migration. No destructive data change.
- **New env/config (small, recommended):** add optional server-only `SITE_URL` (or `NEXT_PUBLIC_SITE_URL` if you prefer; not a secret) placeholder to `.env.example` for canonical/absolute OG URL generation. Canonical is omitted when unset. I recommend server-only `SITE_URL`.
- **New folders/files:** `app/admin/metadata/`, `components/admin/page-metadata-form.tsx` (normal feature files). `lib/site-metadata.ts` small pure helper (justified; avoids duplication).
- **New packages:** none.
- **Auth/session/JWT/Argon2 changes:** none.
- **Out-of-scope boundary confirmation:** no sitemap/robots/search-console tooling, no analytics, no arbitrary script injection, no rich-text metadata editor.

## 6. Out of scope

- Sitemap.xml, robots.txt generation/submission, search console verification, keyword/ranking tooling, analytics/ad pixels.
- Arbitrary metadata scripts/JSON-LD injection by admin, raw HTML, or custom per-page head snippets.
- Per-product/per-category dynamic metadata (menu item/category detail pages do not exist in this roadmap).
- Multi-language metadata, A/B metadata, scheduled publishing.
- Non-public/admin page metadata customization.
- Canonical URLs when base URL is not configured/verified.

## 7. How to verify

Exact command (focused first, then full gate):

```bash
pnpm exec vitest run tests/page-metadata-validation.test.ts tests/page-metadata-model.test.ts tests/page-metadata-actions.test.ts tests/admin-metadata-page.test.tsx tests/site-metadata-helper.test.ts tests/admin-nav.test.tsx tests/public-homepage.test.tsx tests/public-about-page.test.tsx tests/public-gallery-page.test.tsx tests/public-contact-page.test.tsx
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`.)

Manual browser checklist (owner):

- Admin: sign in, open `/admin/metadata`, save default metadata and per-page overrides (including social images), confirm success/errors/field validation.
- Public: visit `/`, `/menu`, `/about`, `/gallery`, `/contact` and confirm browser titles/descriptions reflect saved values; clear an override and confirm fallback to page/default/site identity.
- Social preview: inspect page source/meta tags for `og:title/description/image` and `twitter` tags; confirm image resolves.
- Canonical: with no `SITE_URL` configured, no wrong canonical host; with valid `SITE_URL` configured, canonical points to expected URL.
- Security smoke: logged-out user cannot access `/admin/metadata` or save action directly; no private fields/secrets in page source.

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec prisma generate` -> exit 0 (Prisma Client 7.10.1 generated after schema change).
- `pnpm exec prisma migrate deploy` -> exit 0 (applied `20261215120000_feature_19_page_metadata` to local MySQL `coffeeshop` at 127.0.0.1:3309; 10 migrations found, all applied).
- `pnpm exec vitest run tests/page-metadata-validation.test.ts tests/page-metadata-model.test.ts tests/page-metadata-actions.test.ts tests/admin-metadata-page.test.tsx tests/site-metadata-helper.test.ts tests/site-settings-model.test.ts tests/site-settings-actions.test.ts tests/media-model.test.ts tests/media-actions.test.ts` -> exit 0 (9 files / 37 tests).
- `pnpm run verify` (full gate: `vitest run` + `eslint` + `tsc --noEmit` + `next build`) -> exit 0. Tests: 53 files / 348 tests passed. Lint: 0 errors, 13 warnings (all pre-existing). Typecheck: clean. Build: passed; `/admin/metadata` present as dynamic route.
- One implementation issue found and fixed during verification: existing `site-settings-actions` test expectation was accidentally broadened while aligning fixtures to the expanded `SiteSettingsRecord` type; reverted to the original expected payload (metadata fields are managed by the new page-metadata feature, not site-settings save).
- Optional `SITE_URL` env placeholder was **not** added to `.env.example` (not explicitly confirmed). Canonical/metadataBase remain omitted unless `SITE_URL` is configured with a valid http/https URL.
