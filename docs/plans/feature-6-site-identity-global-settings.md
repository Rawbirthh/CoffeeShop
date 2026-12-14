# Feature 6 — Site identity and global website settings

Status: `verified`

## 1. Goal

- **Visitor (public):** sees the coffee shop name and logo (when configured) in the public site header/footer branding. If settings are missing/empty, safe defaults keep the site readable (`CoffeeShop` name, no broken logo/image). No arbitrary admin-injected styles/scripts are rendered.
- **Admin:** can open a protected Site settings page to edit the coffee shop name, tagline, optional logo image, optional favicon image, and a small documented set of brand colors (primary/accent hex). Media is selected from the existing Media Library (no pasted file paths). Saving shows clear success/error feedback.

## 2. Files

### Validation
- `validations/site-settings.ts` (new): Zod schema for the settings form. Rules: `siteName` required trim 1..80, `tagline` optional trim max 160, `logoMediaId` / `faviconMediaId` optional positive-int-or-empty (coerced to `number | null`), `primaryColor` / `accentColor` optional hex color (`#RGB`/`#RRGGBB`) or empty -> null. Reject unknown/non-hex color strings; no raw CSS/HTML fields.

### Model
- `models/site-settings.ts` (new): plain Prisma functions only.
  - `getSiteSettings()` returns the singleton settings row (or `null`).
  - `getOrCreateSiteSettings()` returns existing row or creates defaults (safe for empty DB / first visit).
  - `updateSiteSettings(data)` upserts/updates the singleton row.
  - `getPublicSiteSettings()` returns only public-safe fields for public layout/metadata: `siteName`, `tagline`, logo media (`id`, `storedFilename`, `altText`) and favicon media (same shape) when present, `primaryColor`, `accentColor`. No internal IDs beyond needed media references, no timestamps required by public UI.
- `models/media.ts` (edit): add `getMediaByIdForSettings(id)`/reuse `getMediaById(id)` (already exists) for server-side media reference validation; no schema change. (If no new function needed, no edit.)

### Action
- `actions/site-settings.ts` (new): `"use server"` action `saveSiteSettings(_prev, formData)`.
  - Calls `requireAdmin()` first.
  - Validates with Zod schema.
  - Verifies selected logo/favicon IDs exist in Media table (`getMediaById`); rejects missing IDs with field error.
  - Calls model `updateSiteSettings`.
  - `revalidatePath("/")`, `revalidatePath("/admin/settings")`, and any public layout paths that read settings (root/public layout covered by `/` revalidation; add explicit path if needed during implementation).
  - Returns typed `FormState` (`errors`, `success`) like existing actions.

### Pages / Components
- `app/admin/settings/page.tsx` (new): protected Server Component. `await requireAdmin()` first line. Loads current settings (`getOrCreateSiteSettings`) and media list (`listMedia`) for pickers. Renders settings form.
- `components/admin/site-settings-form.tsx` (new): `"use client"` form using `useActionState(saveSiteSettings, null)`. Fields: site name, tagline, logo picker, favicon picker, primary color, accent color, Save button. Shows field errors + success message. Uses existing `MediaPicker` pattern (adapted for two selections) or two small picker sections; no new dependency.
- `components/admin/admin-nav-items.ts` (edit): mark `Site settings` ready with `href: "/admin/settings"`.
- `app/(site)/layout.tsx` (edit, minimal): read `getPublicSiteSettings()` server-side; render site name and logo (if selected) in header/footer instead of hard-coded `CoffeeShop`; fall back to defaults. Keep layout simple and accessible (`next/image` for logo with alt text). No full Feature 13 nav/footer redesign.
- `app/layout.tsx` (edit, minimal): optionally use site name for default metadata title template fallback only if safe/simple; otherwise leave static and note Feature 19 owns metadata. (Prefer minimal/no metadata behavior change beyond safe fallback.)
- `app/(site)/page.tsx` (edit, minimal): replace hard-coded "CoffeeShop" hero text with settings name/default where appropriate, or keep copy generic; avoid expanding into Feature 14.

### Tests
- `tests/site-settings-validation.test.ts` (new): schema happy/invalid cases.
- `tests/site-settings-actions.test.ts` (new): mocked Prisma/model/session action tests.
- `tests/site-settings-model.test.ts` (new, small): model mapping/public-safe selection/default behavior (mocked Prisma).
- `tests/admin-settings-page.test.tsx` (new): RTL render test for form fields, existing values, validation/success messages.
- `tests/admin-shell.test.tsx` (edit only if needed): nav already has "Site settings" label; update expectation if it becomes a ready link.
- `tests/admin-authorization.test.ts` (no change expected): existing guard pattern should cover new admin page/action exports.

### Database
- `prisma/schema.prisma` (edit): add `SiteSettings` singleton model and relation to `Media` for logo/favicon.
- `prisma/migrations/<timestamp>_add_site_settings/migration.sql` (new, generated only after approval).
- `prisma/seed.ts` (no required change): defaults handled by `getOrCreateSiteSettings()`; no secrets.

## 3. Security and authorization

- **Protected entry points:** `app/admin/settings/page.tsx` calls `await requireAdmin()` before loading data. `saveSiteSettings` in `actions/site-settings.ts` calls `await requireAdmin()` before reading/validating `FormData` or touching Prisma. No public mutation endpoint.
- **Role/ownership checks:** only active ADMIN passes `requireAdmin()` (existing JWT + DB session + active-role check). No ownership IDs from client are trusted; singleton update targets only the known settings row.
- **Input validation:** all fields validated server-side with Zod. Color values allow only strict hex (`#RGB`/`#RRGGBB`) to prevent CSS injection. Text lengths bounded. Logo/favicon IDs must be positive ints or null and must reference existing `Media` rows; missing media => field error. Empty optional fields become null/defaults.
- **Sensitive data handling:** action returns only field errors/success message; no DB errors, secrets, JWT/session data, password hashes, or internal stack traces. Public settings reader exposes only public-safe fields (name/tagline/colors + selected media filename/alt needed for rendering). No admin-only metadata.
- **Auth/session/JWT/Argon2 impact:** none. No User/Session schema change, no cookie/JWT changes, no password handling.
- **CSRF / origin:** mutation uses Next.js Server Action (built-in same-origin protection retained). No custom mutating Route Handler added. `assertSameOrigin()` remains available for future handlers.
- **Cache/revalidation:** after save, revalidate `/` and `/admin/settings` (and any specific public paths/layout dependencies used) so branding updates appear without stale public content.

## 4. Vitest cases

### Happy path
- Validation accepts valid name/tagline/empty optionals/valid hex colors/valid media IDs.
- `saveSiteSettings` (admin mocked) validates, confirms media IDs exist, upserts settings, revalidates paths, returns success.
- `getPublicSiteSettings()` returns defaults when no row exists.
- `getPublicSiteSettings()` returns only public-safe fields and resolves selected logo/favicon media reference shape.
- Admin settings form renders existing values, logo/favicon pickers, and save button.

### Invalid input
- Missing/blank site name rejected.
- Over-length name/tagline rejected.
- Invalid color (`red; background:url(...)`, `#12`, `javascript:`, random text) rejected.
- Invalid media ID format (negative, float, non-number string) rejected.
- Non-existent logo/favicon media ID rejected with clear field error.
- Unknown/non-image media ID is not possible because ID must exist in Media table; missing record is rejected.

### Failure / edge cases
- DB/model failure returns safe generic form error (no raw error leakage).
- `getOrCreateSiteSettings()` creates defaults once and returns row.
- Empty optional fields save as null and defaults render on public side.

### Security / authorization
- `saveSiteSettings` rejects when `requireAdmin()` denies/redirects; no validation/model write runs.
- Admin settings page guard is covered by existing admin authorization source test (and page starts with `requireAdmin()`).
- Public-safe settings payload does not include secrets/session/JWT/passwordHash/internal error details.
- Color/media inputs cannot inject raw CSS/HTML/script values (schema-level rejection).

## 5. Needs approval

- **New packages:** none.
- **Database/schema/migration change (approval required):** add singleton `SiteSettings` model. Proposed fields:
  - `id Int @id @default(1)` (singleton row)
  - `siteName String @default("CoffeeShop")`
  - `tagline String @default("")`
  - `logoMediaId Int?` (FK -> `Media.id`, `onDelete: SetNull`)
  - `faviconMediaId Int?` (FK -> `Media.id`, `onDelete: SetNull`)
  - `primaryColor String?` (validated hex only)
  - `accentColor String?` (validated hex only)
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`
  Relations: optional `logoMedia` / `faviconMedia` to `Media`. Migration created/applied only after explicit approval.
- **New folders/files:** `app/admin/settings/` page folder and new validation/model/action/component/test files listed above. No new top-level folder.
- **External services:** none.
- **Small product/technical decision for approval:** use a typed singleton `SiteSettings` row (clearer for fixed fields) instead of a generic key-value `Setting` table. Public logo/name branding is updated in the existing minimal `(site)` layout to satisfy Feature 6 acceptance; full public nav/footer redesign remains Feature 13.

## 6. Out of scope

- No public navigation/footer redesign, homepage/menu/about/gallery/contact page builds (Features 9-19).
- No arbitrary custom CSS/JS/HTML injection, theme builder, per-page design controls, or font upload.
- No multi-location/multi-brand settings.
- No metadata editor UI (Feature 19), no opening-hours/contact fields (Feature 12), no menu/homepage/about/gallery CMS.
- No new auth/session/JWT/Argon2 behavior.
- No browser E2E framework.

## 7. How to verify

- **Exact Vitest command:** `pnpm run test`
- **Lint:** `pnpm run lint`
- **Typecheck:** `pnpm run typecheck`
- **Build:** `pnpm run build`
- **Full gate:** `pnpm run verify`
- **Migration checks (only after approved migration):** `pnpm exec prisma validate` and `pnpm exec prisma migrate status`

**Manual browser checklist (owner):**
1. Sign in as admin, open `/admin/settings` — form loads with defaults/current values.
2. Change site name/tagline, save — success message shown; values persist after refresh.
3. Select a logo from Media Library, save — logo appears in public site header/branding on `/`.
4. Clear logo/favicon/color fields, save — public site falls back to defaults without broken images/styles.
5. Enter invalid color (e.g. `red;` or `#12345`) or too-long name — clear field error, no save.
6. Try selecting/removing a media item used as logo (after feature references exist later) behaves safely; for now ensure missing/nonexistent media ID cannot be saved.
7. Signed-out visit to `/admin/settings` redirects to `/login`.
8. Check mobile width (~360px), keyboard focus, labels, and error/success message visibility.

## 8. Verification record

- pnpm exec prisma generate -> pass (client regenerated after SiteSettings schema).
- pnpm exec prisma migrate dev --name add_site_settings -> pass (migration 20261214063327_add_site_settings created/applied to local MySQL coffeeshop).
- pnpm run verify (full gate: test + lint + typecheck + build) -> pass.
  - Tests: 16 files passed, 120 tests passed (itest run).
  - Lint: eslint exit 0 (0 errors, 9 existing warnings).
  - Typecheck: 	sc --noEmit pass.
  - Build: 
ext build pass. Routes: /, /_not-found, /login static; /admin, /admin/media, /admin/settings, /media/[filename] dynamic.
- Manual browser checklist: not run by agent (owner should complete section 7 checklist).

## 9. Notes

- models/media.ts countMediaReferences() now counts SiteSettings logo/favicon references (data-integrity hook from Feature 5 is active).
- Public branding updated minimally in existing (site) layout/home page; full public nav/footer remains Feature 13.
- Favicon media reference is stored/validated/exposed; full metadata/favicon wiring remains Feature 19.
