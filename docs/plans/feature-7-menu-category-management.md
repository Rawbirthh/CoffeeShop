# Feature 7 — Menu category management

Status: `verified`

## 1. Goal

- **Visitor (public):** no new public page in this feature. This feature creates the admin-managed category data that Feature 15 will render. Public-visibility rule for inactive categories is defined here so Feature 15 has no ambiguity.
- **Admin:** can open a protected Categories section, see a bounded/searchable category list, create a category, edit it, activate/deactivate it, and reorder it (display order). Category image is selected from the existing Media Library (no pasted path).

## 2. Files

### Validation
- `validations/category.ts` (new): Zod schemas for create/update and reorder/toggle actions.
  - `categorySchema`: `name` required trim 1..80; `slug` required trim/lowercase 1..80 matching `^[a-z0-9]+(?:-[a-z0-9]+)*$` (stable key); `description` optional trim max 300 (`""` allowed); `imageMediaId` optional positive-int-or-empty -> `number | null`; `isActive` checkbox string -> boolean; `displayOrder` coerced int min 0 max 9999.
  - `categoryIdSchema` for id-only actions (`z.coerce.number().int().positive()`).
  - Export inferred input types.

### Model
- `models/category.ts` (new): plain Prisma functions only.
  - `listCategories({ query?, take?, skip? })` — bounded admin list, ordered by `displayOrder asc, name asc`; optional name/slug contains search (`query` trimmed).
  - `getCategoryById(id)` — for edit page.
  - `getCategoryBySlug(slug)` / `getCategoryByName(name)` or uniqueness checks as needed for clear duplicate handling.
  - `createCategory(data)`.
  - `updateCategory(id, data)`.
  - `setCategoryActive(id, isActive)` (activate/deactivate; no hard delete).
  - `updateCategoryOrder(id, displayOrder)` or `moveCategory` support used by reorder action.
  - `countMenuItemsForCategory(id)` — returns `0` now (no MenuItem table yet) but is the explicit guard point; Feature 8 will replace/extend it with a real relation count. This makes the "no hard delete of referenced category" rule concrete and testable.
- `models/media.ts` (edit): extend `countMediaReferences(id)` to also count category image references (`prisma.menuCategory.count({ where: { imageMediaId: id } })` once schema exists). Keeps existing site-settings counts.

### Action
- `actions/category.ts` (new): `"use server"`; every exported async function calls `requireAdmin()` first.
  - `saveCategory(_prev, formData)` — create/update. Validates with Zod; confirms image media exists via `getMediaById` when provided; normalizes slug (trim + lowercase) before save; handles Prisma unique-constraint conflict as field error (`name`/`slug` already in use) without leaking DB internals; revalidates `/admin/categories` and (future-safe) `/menu`; returns typed `FormState`.
  - `toggleCategoryActive(formData)` — validates id, flips/sets active state through model; revalidates `/admin/categories` and `/menu`; no hard delete.
  - `reorderCategory(formData)` — validates id + direction (`up`|`down`) or target displayOrder; swaps/updates order server-side; revalidates `/admin/categories`.
  - No `deleteCategory` action (deactivate/archive only). This satisfies "referenced categories cannot be hard-deleted" and avoids destructive data loss before Feature 8.

### Pages / Components
- `app/admin/categories/page.tsx` (new): protected Server Component. `await requireAdmin()` first. Reads search params (`q` optional) via Next.js 16 `searchParams` Promise; loads bounded list via `listCategories`; renders list + "New category" link + search form.
- `app/admin/categories/new/page.tsx` (new): protected Server Component. `await requireAdmin()`; loads media list (`listMedia({ take: 100 })`) for image picker; renders empty `CategoryForm`.
- `app/admin/categories/[id]/page.tsx` (new): protected Server Component. `await requireAdmin()`; awaits `params`; loads category by id (`notFound()` if missing) and media list; renders `CategoryForm`.
- `components/admin/category-form.tsx` (new): `"use client"` form using `useActionState(saveCategory, null)`. Fields: name, slug, description, image picker (reuse existing `MediaPicker` pattern), display order, active checkbox. Shows field errors + success. Small client component; page remains server.
- `components/admin/category-list.tsx` or inline table in page (new, small): admin table/list showing name, slug, order, active badge, image indicator, Edit link, Activate/Deactivate button, Move up/down buttons. Uses existing shadcn table/button/alert patterns; plain functional UI, no decorative animation.
- `components/admin/admin-nav-items.ts` (edit): mark `Menu categories` ready with `href: "/admin/categories"`.

### Tests
- `tests/category-validation.test.ts` (new): schema happy path (trim/slug normalization, optional fields), missing/too-long name, invalid slug chars/uppercase normalization expectation, invalid image id, negative order, invalid boolean/order coercion.
- `tests/category-model.test.ts` (new): mocked Prisma model tests for list/create/update/toggle/order query shapes, search filter, and `countMenuItemsForCategory` guard behavior.
- `tests/category-actions.test.ts` (new): mocked requireAdmin/model/media tests. Covers admin-required rejection, invalid input, duplicate slug/name (Prisma P2002 mapped to field error), missing image reference rejection, successful create/update + revalidatePath, toggle active, reorder, and no delete path.
- `tests/admin-categories-page.test.tsx` (new): RTL render test for category list empty state + rows/links/actions; form render test for fields/defaults/validation/success states (client component).
- `tests/admin-authorization.test.ts` (existing, no code change expected): source-scan already requires `requireAdmin()` in every exported async function in `actions/*.ts` and `app/admin/**/page.tsx`; adding new protected action/page files must pass this test.
- `tests/admin-shell.test.tsx` (edit only if needed): update nav expectation if it asserts Menu categories not ready.
- `tests/media-actions.test.ts` (edit): add/adjust case proving media delete is blocked when category references the image (countMediaReferences includes category).

### Database
- `prisma/schema.prisma` (edit): add `MenuCategory` model.
  - Fields: `id Int @id @default(autoincrement())`, `name String`, `slug String @unique`, `description String @default("")`, `imageMediaId Int?`, `imageMedia Media? @relation(...)`, `isActive Boolean @default(true)`, `displayOrder Int @default(0)`, `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`.
  - Index/constraint: unique `slug`; unique `name` (normalized by app; DB enforces exact stored value). Add `@@index([isActive, displayOrder])` for list/order reads.
  - Add opposite relation field on `Media` (e.g. `menuCategoryImages MenuCategory[]`).
- `prisma/migrations/<timestamp>_add_menu_categories/migration.sql` (new, generated only after approval).

## 3. Security and authorization

- **Protected entry points:** every new admin page (`/admin/categories`, `/admin/categories/new`, `/admin/categories/[id]`) calls `await requireAdmin()` itself. Every exported Server Action in `actions/category.ts` calls `await requireAdmin()` first. No public mutation.
- **Role/ownership checks:** admin-only CMS data; no per-user ownership model. Authorization is the existing active-admin DB-backed session check (`getCurrentAdmin`/`requireAdmin`); JWT signature alone is insufficient. No role/permission accepted from form input.
- **Input validation:** all form inputs validated server-side with Zod before model calls. `id` and `displayOrder` coerced/validated as integers; `slug` constrained to safe charset/length and normalized; `description` length-limited; `imageMediaId` must reference an existing Media row when non-null (server-side lookup). Unknown fields are not used.
- **IDOR / direct-request safety:** actions do not trust hidden IDs beyond validating format and then operating on server-verified records; direct action calls without valid admin session are rejected by `requireAdmin()`. Reorder/toggle only affect category IDs that exist.
- **Sensitive data handling:** no passwords/tokens/secrets. No raw DB errors returned to client (duplicate/conflict mapped to safe field message; generic form error otherwise). No `dangerouslySetInnerHTML`.
- **No auth/JWT/Argon2/session changes:** reuses existing `requireAdmin()` and session model unchanged. No new cookie/token behavior.
- **CSRF / origin:** no custom mutating Route Handler added; Server Actions keep Next.js built-in same-origin protections (not weakened).

## 4. Vitest cases

### `tests/category-validation.test.ts` (happy/invalid)
- accepts valid complete payload (trims name/description, lowercases slug, coerces id/order/boolean, empty image -> null).
- accepts minimal valid payload (no description/image).
- rejects empty name / name > 80.
- rejects invalid slug (`Bad Slug`, `--`, empty, > 80, symbols).
- rejects invalid imageMediaId (`-1`, `1.5`, `abc`).
- rejects displayOrder out of range/invalid (`-1`, `10000`, `1.2` where integer required).

### `tests/category-model.test.ts`
- `listCategories` uses bounded `take/skip`, orderBy `displayOrder asc, name asc`, and optional name/slug search where filter.
- `createCategory`/`updateCategory` pass normalized data/select.
- `setCategoryActive` updates only `isActive`.
- `countMenuItemsForCategory` returns 0 (current no-MenuItem schema) so guard is explicit.

### `tests/category-actions.test.ts` (happy/invalid/failure/security)
- rejects when `requireAdmin()` fails (no model write).
- create: invalid payload returns field errors; no DB write.
- create: missing image reference returns `imageMediaId` error.
- create: valid payload creates category, revalidates `/admin/categories`, returns success.
- create/update: Prisma unique conflict (`P2002`) maps to safe "already in use" field error (name/slug), no raw error leak.
- update: unknown/missing category handled safely (not found error).
- toggle active: invalid id rejected; valid toggle updates active state and revalidates.
- reorder: invalid direction/id rejected; valid move updates order and revalidates.
- DB failure returns generic safe error.

### `tests/admin-categories-page.test.tsx` (UI)
- renders empty state when no categories.
- renders rows with name/slug/order/active status and Edit link to `/admin/categories/[id]`.
- form renders required fields and existing values.
- form shows field validation errors and success message.

### Existing/updated tests
- `tests/admin-shell.test.tsx`: update only if nav-ready assertion changes for Menu categories.
- `tests/media-actions.test.ts`: deleting media referenced by a category is blocked (after countMediaReferences update).
- `tests/admin-authorization.test.ts`: passes unchanged (coverage guard includes new action/page files).

## 5. Needs approval

- **New packages:** none.
- **Database/schema/migration changes:** YES (approval required before running). Add `MenuCategory` table and `Media.menuCategoryImages` relation; generate/apply migration `add_menu_categories` on local MySQL. No destructive change to existing tables/data.
- **New folders:** `app/admin/categories/`, `app/admin/categories/new/`, `app/admin/categories/[id]/` (feature-consistent admin route folders). No new top-level architecture folders.
- **External services:** none.
- **Product-rule decisions to confirm (documented defaults):**
  - No hard-delete action; use activate/deactivate only. (Matches "referenced categories cannot be hard-deleted" and is simplest before Feature 8.)
  - `name` and `slug` both unique (stored normalized). Slug is lowercase kebab-case.
  - Public visibility rule for future Feature 15: public menu shows only `isActive === true` categories; menu items in inactive categories are not publicly shown until their category is active again (and item-level visibility still applies in Feature 8/15). This is defined now, implemented in Feature 15.
  - Reorder mechanism: `displayOrder` integer + Move up/down actions in admin list (simple, no drag/drop dependency).

## 6. Out of scope

- Menu item CRUD, item-category reassignment UI, and MenuItem schema (Feature 8).
- Public menu/category browsing UI (Feature 15).
- Category nesting, translations, rich-text description, image upload inside this form (uses existing Media picker/library).
- Bulk delete, drag-and-drop reorder library, pagination beyond bounded list unless needed (bounded take + search first).
- Any auth/session/JWT/Argon2 changes.

## 7. How to verify

Exact commands (after implementation, Vitest one-shot mode):

```bash
pnpm exec prisma generate
pnpm exec prisma migrate dev --name add_menu_categories
pnpm run test
pnpm run lint
pnpm run typecheck
pnpm run build
```

Full gate (preferred): `pnpm run verify` (runs test + lint + typecheck + build).

Manual browser checklist (owner):
- Sign in as admin; confirm Categories nav item appears and opens `/admin/categories`.
- Create a category with valid name/slug/description/image/order/active checked; confirm success and list row.
- Try empty name / invalid slug / duplicate name or slug; confirm field errors, no crash, no raw DB error.
- Edit category, change image/order/active, save; confirm updated values persist.
- Deactivate a category; confirm it shows inactive in admin list. Reactivate it.
- Use Move up/down; confirm order changes in list.
- Confirm selected category image cannot be deleted in Media Library while referenced (shows blocked message).
- Signed-out direct visit to `/admin/categories` and direct action call behavior remain protected (redirect/denied by guard).

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec prisma generate` — pass (exit 0)
- `pnpm exec prisma migrate dev --name add_menu_categories` — pass (exit 0; migration `20261214073314_add_menu_categories` created/applied to local MySQL `coffeeshop`)
- `pnpm run verify` — pass (exit 0)
  - `pnpm run test` (`vitest run`): 21 files passed, 152 tests passed
  - `pnpm run lint` (`eslint`): exit 0 (0 errors, 10 warnings total; 9 pre-existing warnings in existing test files + 1 next/image warning in new test mock)
  - `pnpm run typecheck` (`tsc --noEmit`): pass
  - `pnpm run build` (`next build`): pass; routes include `/admin/categories`, `/admin/categories/new`, `/admin/categories/[id]` (dynamic)

Implementation notes:
- `saveCategory` returns typed `FormState` for the form; `toggleCategoryActive`/`reorderCategory` return `void` for plain server-form action typing (still guarded by `requireAdmin()`, validated, and revalidated).
- No delete action was added; deactivation/archive only (matches roadmap rule and avoids unsafe delete before Feature 8).

Simpler alternative (if wanted): drop Move up/down actions and use only the numeric `displayOrder` field for reorder; this reduces code but is slightly less convenient for admins. The roadmap still requires reorder capability, which the field satisfies.
