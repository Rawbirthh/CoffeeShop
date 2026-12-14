# Feature 5 — Media library and secure image uploads

Status: `verified`

## 1. Goal

- **Visitor (public):** no visible page change in this feature. Uploaded image bytes are stored privately in the project (not in `public/`) and served only through a controlled media route when later CMS features reference them; no public media listing or admin data is exposed.
- **Admin:** a protected `/admin/media` workspace where an administrator can upload images (JPEG, PNG, WebP), see a bounded library list with preview/filename/size/date/alt text, edit alt text, replace an image file, and remove unused images. Later CMS forms will reuse a small media-picker component instead of pasting file paths.

## 2. Files

- **Validation (`validations/`)**
  - `validations/media.ts` (new): Zod schemas for `uploadMediaSchema` (file present, allowed type, max size 5 MB) and `updateMediaAltSchema` (`id`, `altText` max 160, trimmed). Export allowed-image constants/size limit.
- **Model (`models/`)**
  - `models/media.ts` (new): plain Prisma functions only — `listMedia({ take, skip })`, `getMediaById(id)`, `getMediaByStoredFilename(storedFilename)`, `createMedia(data)`, `updateMediaAlt(id, altText)`, `replaceMediaFile(id, data)`, `deleteMedia(id)`, `countMediaReferences(id)` (returns 0 for now; single place later features extend when menu/site/gallery reference media).
- **Action (`actions/`)**
  - `actions/media.ts` (new): `"use server"` actions `uploadMedia`, `updateMediaAlt`, `replaceMedia`, `removeMedia`. Each action calls `requireAdmin()` first, validates input, performs storage + model work, revalidates `/admin/media` (and later public paths that use the media URL when references exist), returns typed `FormState` errors.
- **Infrastructure / lib (`lib/`)**
  - `lib/media-storage.ts` (new): local private-disk helpers only (no Prisma): `detectImageType(buffer)` by magic bytes (JPEG/PNG/WebP), `saveMediaFile(buffer, detectedType)` generating opaque name (`crypto.randomUUID()` + extension), `deleteMediaFile(storedFilename)`, `readMediaFile(storedFilename)`, `mediaPublicPath(storedFilename) => /media/<name>`. Files stored under `storage/uploads/media/` (project private storage, outside `public/`). All path operations resolve and refuse escapes outside the storage directory.
- **Pages / Components / Route (`app/`, `components/`)**
  - `app/admin/media/page.tsx` (new): protected Server Component; calls `requireAdmin()`; loads media via model; renders library.
  - `app/media/[filename]/route.ts` (new): public **read-only GET** route handler that serves an image by opaque filename. It validates filename format (`^[a-f0-9-]+\.(jpg|png|webp)$`), looks up the Media DB record by `storedFilename`, reads the file from private storage, and returns bytes with correct `Content-Type` and safe cache headers. No admin data leaked. Returns 404 for unknown/missing records/files (no existence oracle beyond the opaque URL). No mutation; no auth cookie required for public image display.
  - `components/admin/media-library.tsx` (new): admin list/grid UI (preview, metadata, alt form, replace/remove controls, empty state) using existing shadcn/ui primitives.
  - `components/admin/media-upload-form.tsx` (new): `"use client"` form with `useActionState` for multipart upload (file + alt text), pending/error states.
  - `components/admin/media-picker.tsx` (new, small): `"use client"` picker for later CMS forms; selects an existing media record and returns its id/url via callback/hidden input pattern. No external dependency.
  - `components/admin/admin-nav-items.ts` (edit): mark `Media` ready with `href: "/admin/media"`.
- **Tests (`tests/`)**
  - `tests/media-validation.test.ts` (new): schema happy/invalid cases.
  - `tests/media-storage.test.ts` (new): magic-byte detection, allowed-type mapping, opaque filename/extension, path-traversal/invalid filename rejection.
  - `tests/media-actions.test.ts` (new): mocked-Prisma/storage action tests for auth/validation/success/failure/reference-blocked delete/cleanup behavior.
  - `tests/media-route.test.ts` (new): GET route handler tests for valid file serving, bad filename format, missing DB record, missing file -> 404/safe response.
  - `tests/admin-media-page.test.tsx` (new): RTL render test for empty/library states and form error display (component-level).
- **Database (`prisma/`)**
  - `prisma/schema.prisma` (edit): add `Media` model (section 5). Migration required.
  - `prisma/migrations/<timestamp>_add_media/migration.sql` (generated after approval).
- **Config / misc**
  - `.gitignore` (edit): ignore `storage/uploads/media/*` but keep `storage/uploads/media/.gitkeep`.
  - `storage/uploads/media/.gitkeep` (new): keep private runtime folder.
  - `README.md` (edit): document private media storage location, allowed formats/size, and serving route.

## 3. Security and authorization

- **Protected entry points:** `app/admin/media/page.tsx` calls `requireAdmin()` directly. Every Server Action in `actions/media.ts` (`uploadMedia`, `updateMediaAlt`, `replaceMedia`, `removeMedia`) calls `requireAdmin()` itself before reading FormData or touching storage/DB. No public mutation endpoint.
- **Role/ownership checks:** only active ADMIN sessions pass `requireAdmin()` (existing DB-session + role check). No per-user ownership model for this single-admin CMS; actions never trust client-supplied role/admin flags. Future reference checks prevent deleting media still used by content.
- **Input validation / file safety:** all fields validated with Zod. Uploads accept only real image bytes detected by magic-number signature for JPEG (`FF D8 FF`), PNG (`89 50 4E 47...`), WebP (`RIFF....WEBP`); browser MIME and filename extension are not trusted. Reject empty/oversized (>5 MB) files, unknown signatures, and SVG/HTML/executables. Stored filename is server-generated opaque UUID + safe extension mapped from detected type; never use user filename as a path. Storage helpers resolve paths with `path.resolve` and refuse paths outside `storage/uploads/media/` (path traversal guard). Alt text is plain text, length-limited.
- **Private storage / serving:** files live in `storage/uploads/media/` (outside `public/`), like Laravel private storage. The GET `/media/[filename]` route serves bytes only for a validated opaque filename that matches a Media DB record; it uses `Content-Type` from the record, `X-Content-Type-Options: nosniff`, and no directory listing. It does not expose admin metadata, DB errors, or filesystem paths.
- **Sensitive data handling:** no secrets, no JWT/session data, no storage credentials. DB stores metadata + opaque stored filename only. No raw DB/FS errors returned to client.
- **Auth/session/JWT/Argon2 impact:** none. No schema changes to User/Session, no cookie/JWT changes, no password handling.
- **CSRF / origin:** mutations use Server Actions (Next.js same-origin protection retained). The media serving route is GET-only (no state change). No custom mutating Route Handler planned; if added later it must call `assertSameOrigin()`.

## 4. Vitest cases

- **Happy path**
  - `uploadMediaSchema` / file guard accepts valid JPEG/PNG/WebP within size limit; alt text accepted (empty string allowed).
  - `detectImageType` returns correct type for valid JPEG/PNG/WebP buffers.
  - `uploadMedia` (admin mocked): validates, saves file to private storage, creates Media row, returns success / revalidates.
  - `updateMediaAlt` updates alt text for existing record.
  - `replaceMedia` swaps stored file, updates metadata, deletes old file.
  - `removeMedia` deletes unused record and file when `countMediaReferences` is 0.
  - GET `/media/[filename]` serves bytes with correct content type for a known DB record + existing file.
- **Invalid input**
  - missing file, zero-byte file, >5 MB file, unsupported/spoofed signature (GIF/SVG/PDF/HTML/renamed fake), alt text too long, invalid/non-integer id.
  - bad filename format in route (`../`, `%2e%2e`, wrong chars/extension) rejected.
- **Failure / edge cases**
  - storage write failure returns safe error and does not create DB row; DB create failure cleans up saved file (best-effort).
  - replace/delete tolerates missing old file on disk but keeps DB consistent (safe handling).
  - `countMediaReferences` > 0 blocks delete with clear error; file/row remain.
  - route returns 404 for unknown DB record or missing file; no path leakage.
- **Security / authorization**
  - every admin action rejects when `requireAdmin()` redirects/throws; model/storage not invoked on auth failure.
  - path traversal attempt rejected by storage helper and by route filename validation.
  - actions never pass raw FormData to Prisma; only validated/detected values.
  - responses contain no password/session/JWT/internal stack traces.

All tests use mocked Prisma/storage/fs (`vi.mock`) and Vitest one-shot mode; no real DB, no browser E2E.

## 5. Needs approval

- **New packages:** none. Uses Node `fs/promises`, `path`, `crypto` and existing Next.js/Prisma/Zod stack.
- **Database/schema/migration changes (approval required):** add `Media` model:
  - `id Int @id @default(autoincrement())`
  - `originalFilename String` (display only)
  - `storedFilename String @unique` (opaque server-generated)
  - `mimeType String`
  - `sizeBytes Int`
  - `altText String @default("")`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`
  - optional `uploadedById Int?` is **not proposed now** (YAGNI; single-admin site).
  Migration will be created/applied only after explicit owner approval.
- **New folders/files (approval required):** `storage/uploads/media/` private runtime storage directory (gitignored contents, `.gitkeep` tracked) — outside `public/`, Laravel-style private storage. New read route `app/media/[filename]/route.ts` serves media bytes.
- **External services:** none (local disk private storage only).
- **Confirmed direction (owner requested):** private storage in project + DB metadata (Laravel-like). Public `public/uploads` is not used.

## 6. Out of scope

- No menu item/category/site-settings/gallery/contact CMS features (Features 6-12) except making Media ready for reuse.
- No image cropping/editing, video/audio, multi-file drag-drop uploader, external object storage/CDN, or image optimization pipeline beyond Next.js defaults.
- No browser E2E framework.
- No public media gallery/listing endpoint.
- No soft-delete/trash, no audit log, no multi-admin ownership/permissions.
- No reference-only serving enforcement yet (no reference tables exist); the route serves valid Media DB records by opaque filename. Tightening to “referenced only” will be added when Features 6+ introduce references.

## 7. How to verify

- **Automated (exact):**
  - `pnpm run test` (or `pnpm run verify` for the full gate after implementation)
  - Full gate: `pnpm run verify` = `pnpm run test && pnpm run lint && pnpm run typecheck && pnpm run build`
  - Migration check (only after approved migration): `pnpm exec prisma validate` and `pnpm exec prisma migrate status`
- **Manual browser checklist (owner):**
  1. Sign in as admin, open `/admin/media` — page loads, empty state shown.
  2. Upload a valid JPEG/PNG/WebP with alt text — item appears with preview, filename, size, date.
  3. Try uploading a non-image / oversized file / renamed fake image — clear error, no broken record.
  4. Edit alt text and save — value persists after refresh.
  5. Replace an image — preview/metadata updates; old file no longer used.
  6. Delete an unused image — record removed and `/media/<filename>` returns 404.
  7. Confirm uploaded file exists under `storage/uploads/media/` (private project storage) and not under `public/`.
  8. Signed-out visit to `/admin/media` redirects to `/login`.
  9. Check keyboard focus/labels/errors on upload and edit controls; mobile width (360px) layout has no horizontal overflow.

## 8. Status

`awaiting approval`


## 9. Verification record

- `pnpm exec prisma generate` -> pass (client regenerated after Media schema).
- `pnpm exec prisma migrate dev --name add_media` -> pass (migration `20261214055452_add_media` created and applied to local MySQL `coffeeshop`).
- `pnpm run test` -> pass (12 files, 105 tests).
- `pnpm run verify` -> pass (test + lint + typecheck + build). Build routes: `/`, `/_not-found`, `/login` static; `/admin`, `/admin/media`, `/media/[filename]` dynamic.
- Manual browser checklist: not run by agent (owner should complete section 7 checklist).
