# Feature 10 — About/story page content management

Status: `verified` (agent-ran `pnpm run verify` passed: 34 files / 233 tests, lint 0 errors/11 pre-existing warnings, typecheck clean, build passed; migration `20261214123144_add_about_content` applied to local DB via `prisma migrate deploy`; manual browser checklist remains for owner)

## 1. Goal

- **Visitor (public):** can open `/about` and read the coffee shop story managed by admins: page title/intro, hero image (optional), story sections (text + optional image, in saved order), and optional mission/values blocks. Empty optional fields/sections are hidden; no broken images or admin-only data are shown.
- **Admin:** can open a protected `/admin/about` editor to update About page fields, add/edit/remove/reorder a small set of structured story sections (with optional images), and see a clear saved-content/public-preview summary before/after save.

## 2. Files

### Validation
- `validations/about.ts` — **new**. Zod schemas/types for the singleton About editor.
  - `aboutSectionInputSchema`: `id` optional positive int (existing section) or omitted (new), `heading` required trimmed max 120, `body` required trimmed max 2000, `imageMediaId` nullable positive int, `displayOrder` int 0..99 (or derived by submitted order; keep explicit for consistency).
  - `aboutContentSchema`: `title` required trimmed max 120, `intro` required trimmed max 600, `heroImageMediaId` nullable positive int, `missionTitle` optional trimmed max 120, `missionBody` optional trimmed max 1200, `valuesTitle` optional trimmed max 120, `valuesBody` optional trimmed max 1200, `sections` array max 8 (dedupe/normalize as needed). Super-refine rule: mission title/body must be both empty or both filled? (prefer allowing body-only? keep simple: allow either optional but trim; no unsafe content). Better rule: if one of title/body is provided require the other not empty only when title present — keep minimal and explicit in schema; final choice: mission/values title+body are independent optional trimmed fields (empty string allowed) to avoid admin friction.
  - Export `AboutContentInput`, `AboutSectionInput`.

### Model
- `models/about.ts` — **new** (Prisma only). Exports:
  - `getOrCreateAboutContent()` (admin editor read; singleton id=1; includes sections ordered by `displayOrder`, then `id`).
  - `getPublicAboutContent()` (public-safe read; explicit select only public fields; excludes timestamps/internal IDs except stable section IDs not required — prefer no internal IDs in payload; include safe media refs `{ id, storedFilename, altText }`).
  - `updateAboutContent(data: AboutContentInput)` transaction: upsert singleton id=1, replace section rows to match submitted ordered sections (delete rows not present, create/update submitted rows) so add/edit/remove/reorder is saved atomically. Enforce max 8 sections.
  - Types for admin/public records.
- `models/media.ts` — **update** `countMediaReferences(id)` to also count `aboutContent` hero image refs and `aboutSection` image refs (Promise.all addition). Blocks deleting media still used by About page.

### Action
- `actions/about.ts` — **new** (`"use server"`).
  - `saveAboutContent(_prev, formData): Promise<AboutFormState>`.
  - Flow: `await requireAdmin()` → parse/normalize FormData (including repeated section fields / indexed section payload) → `aboutContentSchema.safeParse` → on invalid return flattened field errors → verify hero media exists when provided (`getMediaById`) → verify every section image media exists when provided → `updateAboutContent(parsed.data)` in model (transaction) → `revalidatePath("/about")` and `revalidatePath("/admin/about")` → `redirect("/admin/about?saved=1")` outside try/catch. Catch DB errors and return safe generic form error (no raw DB message).

### Pages/Components
- `app/admin/about/page.tsx` — **new** protected Server Component. `await requireAdmin()`; read `searchParams.saved`; load `getOrCreateAboutContent()` and `listMedia({ take: 100 })`; render editor + compact "current public preview" summary/link to `/about`.
- `components/admin/about-form.tsx` — **new** client component (`"use client"`, `useActionState`). Sections/fieldsets: Page intro (title/intro/hero image), Story sections (repeatable rows with heading/body/image/display order; add/remove/reorder controls in local form state before submit; submits ordered hidden/indexed inputs), Mission/Values (optional text blocks). Uses existing `MediaPicker` pattern, labels, inline errors, pending state, no decorative animation. Renders plain-text preview summary only (no raw HTML).
- `components/admin/admin-nav-items.ts` — **update** About page item to `href: "/admin/about", ready: true`.
- `app/(site)/about/page.tsx` — **new** minimal public Server Component (Feature 16 will later refine design/layout). Reads `getPublicAboutContent()` (and optionally site settings for fallback name/metadata). Renders safe plain text and `next/image` via `/media/[filename]`; hides empty optional blocks/sections; no `dangerouslySetInnerHTML`; no admin controls. Simple responsive layout consistent with current site shell.
- `app/(site)/layout.tsx` / `app/(site)/page.tsx` — **no change required** (no nav/footer system yet; Feature 13/16 handles shared nav/footer polish).

### Tests
- `tests/about-validation.test.ts` — **new**.
- `tests/about-model.test.ts` — **new** (mocked Prisma).
- `tests/about-actions.test.ts` — **new** (mocked session/media/models/revalidate/redirect).
- `tests/admin-about-page.test.tsx` — **new**.
- `tests/media-model.test.ts` — **update** to assert About hero/section image references are counted.
- `tests/admin-shell.test.tsx` — **update** nav assertion for About page ready link.
- `tests/public-about-page.test.tsx` — **new** (minimal server-render test for safe rendering/empty-state hiding; follows existing public-page test style if present, otherwise simple RTL/server-component test pattern used in repo).

### Database
- `prisma/schema.prisma` — **update**.
  - `model AboutContent` singleton: `id Int @id @default(1)`, `title String @default("")`, `intro String @default("") @db.Text`, `heroImageMediaId Int?`, `heroImage Media? @relation("AboutHeroImage", fields: [heroImageMediaId], references: [id], onDelete: SetNull)`, `missionTitle String @default("")`, `missionBody String @default("") @db.Text`, `valuesTitle String @default("")`, `valuesBody String @default("") @db.Text`, timestamps, `sections AboutSection[]`.
  - `model AboutSection`: `id Int @id @default(autoincrement())`, `aboutContentId Int @default(1)`, `aboutContent AboutContent @relation(fields: [aboutContentId], references: [id], onDelete: Cascade)`, `heading String`, `body String @db.Text`, `imageMediaId Int?`, `imageMedia Media? @relation("AboutSectionImage", fields: [imageMediaId], references: [id], onDelete: SetNull)`, `displayOrder Int @default(0)`, timestamps, `@@index([aboutContentId, displayOrder])`.
  - `model Media` — add reverse relations `heroAboutImages AboutContent[] @relation("AboutHeroImage")` and `aboutSectionImages AboutSection[] @relation("AboutSectionImage")`.
- `prisma/migrations/<timestamp>_add_about_content/migration.sql` — **new** (created by Prisma migrate; SQL reviewed before apply).

## 3. Security and authorization

- **Protected entry points:** `app/admin/about/page.tsx` calls `await requireAdmin()` before loading data. `saveAboutContent` in `actions/about.ts` calls `await requireAdmin()` before parsing/validation/DB work. No new Route Handlers; if one were added later it would need its own `requireAdmin()`/`assertSameOrigin()` as applicable.
- **Role/ownership checks:** admin-only CMS mutation; no owner ID accepted from client. Singleton row is fixed to id=1 server-side. Section updates apply only to submitted/known records under the about singleton in a transaction.
- **Input validation:** all fields validated server-side with Zod (`safeParse`) before model calls. Length limits on all text; section count capped (8). `imageMediaId` values coerced to positive ints or null and verified against existing `Media` records. Unknown/missing media IDs return safe field errors. No raw FormData/JSON passed to Prisma.
- **Sensitive data handling:** no passwords/tokens/session data involved. Public read model returns only safe display fields/media refs (no internal timestamps/secret fields). Admin errors are generic for DB failures; no raw DB errors leaked.
- **Rendering safety:** no `dangerouslySetInnerHTML`; all admin-entered text rendered as plain React text. Image URLs use existing controlled `/media/[filename]` route.
- **JWT/Argon2/session implications:** none. No auth/session/token code changes. Existing DB-session + JWT cookie + `requireAdmin()` pattern is reused unchanged.

## 4. Vitest cases

### `tests/about-validation.test.ts` (happy/invalid/bounds)
- accepts valid payload with hero + mission/values + ordered sections (happy path).
- accepts empty optional mission/values/hero image and zero sections.
- rejects missing/empty title or intro.
- rejects over-limit lengths (title/intro/section heading/body/mission/values).
- rejects invalid section image/media IDs (non-int/negative).
- rejects more than 8 sections.
- rejects malformed section payload (missing heading/body).

### `tests/about-model.test.ts` (mocked Prisma)
- `getOrCreateAboutContent()` upserts/selects singleton id=1 with ordered sections.
- `updateAboutContent()` uses transaction to upsert singleton and replace sections in submitted order (add/edit/remove/reorder behavior).
- `updateAboutContent()` maps only validated fields (no unexpected fields).
- `getPublicAboutContent()` returns safe public shape/default when missing.
- `getPublicAboutContent()` does not expose internal timestamps/admin-only fields.

### `tests/about-actions.test.ts` (mocked)
- rejects unauthenticated/unauthorized admin check (`requireAdmin` rejection) before validation/write.
- invalid input returns field errors; does not call write/revalidate/redirect.
- missing hero media ID returns safe field error.
- missing section image media ID returns safe field error.
- valid save verifies media, writes content, revalidates `/about` and `/admin/about`, redirects to `/admin/about?saved=1`.
- DB failure returns safe generic form error (no raw message).

### `tests/admin-about-page.test.tsx`
- protected page calls `requireAdmin()` and renders editor with loaded content/media.
- shows saved confirmation when `saved=1`.
- renders empty/new-about state safely.

### `tests/public-about-page.test.tsx`
- renders CMS-managed title/intro/sections/mission/values and image alt text.
- hides empty optional blocks/sections (no broken empty markup/images).
- does not render unsafe HTML/script from content (plain text only).

### `tests/media-model.test.ts` (update)
- `countMediaReferences()` includes About hero and About section image references in total (blocks deletion).

### `tests/admin-shell.test.tsx` (update)
- nav includes About page as ready link (`/admin/about`).

### Regression/safety checks
- no test claims JWT/session behavior changed; existing auth tests remain green.
- direct action test proves `requireAdmin()` is the gate (negative path).

## 5. Needs approval

- **Database/schema/migration (required):** add `AboutContent` singleton and `AboutSection` table + Media reverse relations; create/apply Prisma migration `add_about_content`. I will not run migration without your explicit approval.
- **New packages:** none.
- **New folders/files:** normal feature files listed above (`app/admin/about/`, `app/(site)/about/`, model/action/validation/tests/plan) — no new top-level architecture folders.
- **External services:** none.
- **Small scope note needing confirmation:** include a minimal public `/about` page now (functional CMS render, plain/simple styling) so Feature 10 acceptance can be verified end-to-end; Feature 16 will later polish public layout/design integration.

## 6. Out of scope

- Public site nav/footer/layout redesign (Feature 13) and full public About page polish (Feature 16).
- General-purpose page builder, arbitrary block types, drag-and-drop, or rich text/WYSIWYG/HTML rendering.
- Arbitrary scripts/CSS/HTML injection.
- Staff directory, careers, testimonials, multilingual content, revisions/draft workflow.
- Gallery/contact/menu/homepage/auth behavior changes unrelated to About content/media reference counting.
- New packages, E2E framework, or service/repository abstractions.

## 7. How to verify

**Targeted Vitest (during development):**
```bash
pnpm exec vitest run tests/about-validation.test.ts tests/about-model.test.ts tests/about-actions.test.ts tests/admin-about-page.test.tsx tests/public-about-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx
```

**Required full gate before done (one-shot, no watch):**
```bash
pnpm run verify
```
(`verify` = `pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`)

**DB checks (only with explicit approval for migration):**
```bash
pnpm exec prisma migrate dev --name add_about_content
pnpm exec prisma generate
```

**Manual browser checklist (owner):**
1. Sign in as admin and open `/admin/about` — editor loads existing/default content.
2. Save valid title/intro/hero image/mission/values and 2+ story sections with images; confirm success message.
3. Reorder sections, remove one section, add a new section, save — public `/about` reflects new order/content and removed section is gone.
4. Leave optional mission/values or a section image empty — `/about` hides empty blocks without broken layout/image.
5. Try invalid input (empty title/intro, too-long text, too many sections) — field errors shown; no save.
6. Confirm media used by About cannot be deleted from `/admin/media` (reference-count protection).
7. Sign out / open `/admin/about` in signed-out session — redirected/denied.
8. Visit `/about` as a public visitor — content renders as plain text (no script/HTML execution), images load.

## 8. Status

`awaiting approval`

## Simpler alternative (if preferred)

Use a singleton-only model (no `AboutSection` table): fixed fields for title/intro/hero/story/mission/values plus 2-3 fixed image slots. This is smaller, but it would **not** fully satisfy the roadmap's "add/edit/remove/reorder a small set of structured content sections" requirement. The planned singleton + `AboutSection` child table is the smallest shape that meets that requirement.