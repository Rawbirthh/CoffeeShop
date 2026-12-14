# Feature 8 — Menu item management, including price and availability

Status: `verified` (owner approved in chat; currency default kept as `USD` constant unless owner requests different before real data)

## 1. Goal

- **Visitor (public):** no new public page in this feature. This feature creates the admin-managed menu item data that Feature 15 will render. Public-read rule for Feature 15 is documented now: a menu item is public only when `isVisible=true`, `isArchived=false`, and its category is active; `isAvailable=false` means the item may still be shown as “Unavailable” (not orderable/stock-tracked).
- **Admin:** can open a protected Menu items workspace, see a bounded list with search + category/visibility/availability filters, create a menu item, edit it, replace its photo, update price/category/description, toggle visibility/availability/featured, reorder, and archive (no hard delete). A simple public-card preview is shown in the form/workspace so the admin can sanity-check presentation.

## 2. Files

### Validation
- `validations/menu-item.ts` — new. Zod schemas: `menuItemSchema` (name, slug normalized lowercase-hyphen, shortDescription, longDescription optional, price as decimal string/number validated to non-negative max 99999999.99 with 2dp, currency fixed to configured shop currency constant, categoryId required positive int, imageMediaId optional nullable positive int, isVisible/isAvailable/isFeatured booleans via checkbox `"on"` transform, displayOrder int 0..9999), `menuItemIdSchema`, `reorderMenuItemSchema`, filter/query helpers as needed. Types via `z.infer`.

### Model
- `models/menu-item.ts` — new. Plain Prisma functions only: `listMenuItems({ query, categoryId, visibility, availability, archived, take, skip })`, `getMenuItemById(id)`, `createMenuItem(data)`, `updateMenuItem(id, data)`, `setMenuItemFlags(id, flags)` (visibility/availability/featured/archive), `updateMenuItemOrder(id, displayOrder)`, `countMenuItemsForCategory(categoryId)` replacement (real count). All selects explicit (no password/session leaks; there are none, but keep explicit DTO shape).
- `models/category.ts` — update `countMenuItemsForCategory()` to query `MenuItem` (or re-export/use real count) so Feature 7’s “no hard delete of referenced category” rule becomes real.
- `models/media.ts` — update `countMediaReferences(id)` to include `prisma.menuItem.count({ where: { imageMediaId: id } })` so used menu-item images cannot be deleted accidentally.

### Action
- `actions/menu-item.ts` — new (`"use server"`). Every action calls `requireAdmin()` first. `saveMenuItem` (create/update): validate with Zod, verify selected category exists (and is eligible for assignment: exists; for new assignment allow active category; editing keeps existing but server still verifies category exists), verify image media exists when provided, map Prisma unique/ FK errors to safe field/form errors, `revalidatePath("/admin/menu-items")`, `revalidatePath("/menu")`, `revalidatePath("/")` (featured/homepage future-safe), then redirect to `/admin/menu-items`. Small actions: `toggleMenuItemVisibility`, `toggleMenuItemAvailability`, `toggleMenuItemFeatured`, `archiveMenuItem`, `reorderMenuItem` (bounded swap like categories). No raw FormData/JSON to Prisma.

### Pages/Components
- `app/admin/menu-items/page.tsx` — new protected Server Component page. `await requireAdmin()`. Reads search params (`q`, `category`, `visibility`, `availability`, `archived`, `edit`) via Promise props (Next 16). Loads bounded items + categories + media + selected item via models. Renders workspace (left form / right list) following the Category workspace pattern for consistency.
- `app/admin/menu-items/new/page.tsx` — new; protected redirect into `/admin/menu-items` workspace (consistency with categories).
- `app/admin/menu-items/[id]/page.tsx` — new; protected redirect into `/admin/menu-items?edit=...`.
- `components/admin/menu-item-form.tsx` — new client form (`useActionState`). Fields: name, slug, category select (active categories; current item’s inactive category kept visible when editing), short/long description, price, currency (read-only configured value), image picker (reuse `MediaPicker`), visibility/availability/featured checkboxes, displayOrder. Shows field errors and form-level error. Includes small preview card (name, image, description, formatted price, availability badge) using same data.
- `components/admin/admin-nav-items.ts` — update Menu items nav item to `href: "/admin/menu-items", ready: true`.

### Tests
- `tests/menu-item-validation.test.ts` — new.
- `tests/menu-item-model.test.ts` — new (mocked Prisma).
- `tests/menu-item-actions.test.ts` — new (mocked session/models/revalidate/redirect).
- `tests/admin-menu-items-page.test.tsx` — new.
- `tests/admin-shell.test.tsx` — update if nav assertions include Menu items.
- `tests/category-model.test.ts` / `tests/category-actions.test.ts` — update only if needed for real `countMenuItemsForCategory` behavior.
- `tests/media-model.test.ts` — update to assert menu-item image refs are counted.

### Database
- `prisma/schema.prisma` — add `MenuItem` model and relations:
  - `MenuCategory.menuItems MenuItem[]`
  - `Media.menuItemImages MenuItem[] @relation("MenuItemImage")`
  - `MenuItem`: `id`, `name`, `slug @unique`, `shortDescription`, `longDescription String @default("") @db.Text` (or String; confirm DB type), `price Decimal @db.Decimal(10,2)`, `currency String @default("USD") @db.VarChar(3)`, `categoryId Int` (relation `onDelete: Restrict`), `imageMediaId Int?` (`onDelete: SetNull`), `isVisible Boolean @default(true)`, `isAvailable Boolean @default(true)`, `isFeatured Boolean @default(false)`, `isArchived Boolean @default(false)`, `displayOrder Int @default(0)`, timestamps. Indexes for admin/public filters: `@@index([categoryId, isVisible, isArchived, displayOrder])`, `@@index([isFeatured])` as needed.
- `prisma/migrations/<timestamp>_add_menu_items/` — migration created by `prisma migrate dev` (approved before running).

## 3. Security and authorization

- **Protected entry points:** `app/admin/menu-items/page.tsx`, `new/page.tsx`, `[id]/page.tsx` each call `requireAdmin()` directly. Every Server Action in `actions/menu-item.ts` calls `requireAdmin()` itself before reading/mutating data.
- **Role/ownership checks:** admin-only CMS; no end-user ownership. `requireAdmin()` enforces active ADMIN + valid/revocable DB session (existing JWT/Argon2/session system unchanged).
- **Input validation:** all action inputs validated with Zod before model calls. IDs coerced to positive ints. Price parsed/validated as precise decimal input (reject NaN/negative/>max/>2dp). Currency restricted to configured constant (no arbitrary currency). Category/image IDs verified to exist server-side; no hidden-field trust. Search/filter params are parsed/allow-listed (no raw SQL, Prisma only).
- **Sensitive data handling:** no passwords/JWT/session secrets involved. Actions return safe field errors; no raw DB errors/internal stack details to client. Prisma selects exclude nothing sensitive (no user/session fields). No `dangerouslySetInnerHTML`.
- **No auth/session changes:** no JWT claims, cookie settings, Argon2 params, session model, login/logout, or middleware/proxy security boundary changes. Public sign-up remains disabled.
- **IDOR/record integrity:** update/archive/toggle/reorder target IDs validated and existence-checked. Category must exist; image must exist. Category deletion remains blocked by real item-reference count (Restrict FK + model count guard).
- **CSRF/origin:** mutations use Server Actions (Next’s built-in protections retained). No new Route Handlers; `assertSameOrigin` not needed.

## 4. Vitest cases

### `tests/menu-item-validation.test.ts`
- Happy path: valid payload normalizes trim/lowercase slug, decimal price `"12.50"`, booleans, nullable image.
- Happy path: minimal valid payload defaults (empty long description, no image, flags false when unchecked).
- Invalid: missing name/slug/categoryId/price.
- Invalid: bad slug format, too-long fields.
- Invalid: negative price, >max price, >2 decimal places, non-numeric price.
- Invalid: currency not equal to configured shop currency.
- Invalid: bad categoryId/imageMediaId/displayOrder/out-of-range.
- Reorder schema rejects invalid id/direction.

### `tests/menu-item-model.test.ts`
- `listMenuItems` builds where/order/take/skip for search + category + visibility + availability + archived filters.
- `createMenuItem` / `updateMenuItem` pass normalized data and explicit select.
- flag/order helpers call Prisma update with correct where/data.
- `countMenuItemsForCategory` returns Prisma count for categoryId.

### `tests/menu-item-actions.test.ts`
- Rejects when `requireAdmin()` fails (no model call).
- Invalid input returns field errors (no DB write).
- Missing category returns safe category error.
- Missing image returns safe image error.
- Create success verifies refs, calls model, revalidates `/admin/menu-items`, `/menu`, `/` and redirects.
- Update missing item returns safe not-found error.
- Prisma unique slug conflict maps to slug field error; generic DB error returns safe form error (no raw message leak).
- Toggle visibility/availability/featured/archive actions require admin, ignore invalid id, update expected flags, revalidate.
- Reorder swaps adjacent items and no-ops at edges / invalid payload.
- Direct-action protection expectation documented by `requireAdmin()` mock rejection tests.

### `tests/admin-menu-items-page.test.tsx`
- Redirects/denies when unauthenticated (requireAdmin rejection path).
- Renders list rows, filter controls, and form for admin.
- Shows selected item in edit mode (`?edit=`) with prefilled values.
- Renders empty state.

### `tests/media-model.test.ts` (update)
- `countMediaReferences` includes menu item image count in total.

### `tests/admin-shell.test.tsx` (update only if needed)
- Nav shows Menu items as ready link to `/admin/menu-items`.

## 5. Needs approval

- **Database/schema/migration (required):** add `MenuItem` model + relations/indexes and run `prisma migrate dev --name add_menu_items` (creates migration SQL). Also Prisma Client regeneration.
- **Code behavior decision (confirm, no new package):** default/configured shop currency constant `MENU_ITEM_CURRENCY = "USD"` stored/validated for items. Owner should confirm currency code before implementation; changing later is a data migration concern.
- **No new packages.** Uses existing Prisma/Zod/Next/React/shadcn/lucide.
- **No new top-level folders.** Uses existing `app/admin/menu-items`, `actions/`, `models/`, `validations/`, `components/admin/`, `tests/`.
- **Price storage:** `Decimal(10,2)` in MySQL. Accepted range/precision documented in validation (0.00–99,999,999.99, 2dp).

## 6. Out of scope

- No public `/menu` page yet (Feature 15).
- No cart, checkout, ordering, payment, delivery, inventory/stock counts, variants/modifiers, discounts, POS sync.
- No hard delete of menu items (archive/hide only).
- No multi-currency conversion, tax calculation, or price history.
- No image upload flow changes (reuses existing Media Library/picker).
- No category CRUD changes beyond real reference counting.
- No homepage/about/gallery/contact/public layout work.
- No new auth/session/JWT/Argon2 changes.

## 7. How to verify

Exact commands (after implementation):

```bash
pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/media-model.test.ts
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` + `pnpm run lint` + `pnpm run typecheck` + `pnpm run build` per `package.json`.)

Manual browser checklist (owner):
- Sign in as admin, open Menu items; confirm signed-out `/admin/menu-items` redirects to login.
- Create an item with valid name/slug/category/price/image; confirm it appears in list and DB-backed page reload shows it.
- Edit item: change photo, price, category, description; confirm saved values persist.
- Invalid cases: empty name, bad slug, missing category, negative/over-precision price, missing selected image reference — confirm field errors, no bad save.
- Toggle visibility/availability/featured; archive item; confirm list/filter states update.
- Reorder up/down; confirm order persists after refresh.
- Confirm category filter/search/visibility/availability filters narrow results correctly.
- Confirm admin Media Library cannot delete an image used by a menu item.
- Confirm inactive category cannot be selected for a new item (or is clearly not offered); existing item with inactive category remains editable per rule.
- Confirm no public `/menu` behavior changed (Feature 15 not implemented).

## 8. Status

`awaiting approval`

## 9. Verification record

- pnpm exec prisma migrate dev --name add_menu_items ? exit 0 (migration 20261214080306_add_menu_items applied to local MySQL coffeeshop).
- pnpm exec prisma generate ? exit 0.
- Targeted tests: pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/media-model.test.ts tests/category-model.test.ts tests/admin-shell.test.tsx ? exit 0 (7 files / 51 tests passed).
- Full gate: pnpm run verify ? exit 0.
  - pnpm run test (itest run): 25 files / 188 tests passed.
  - pnpm run lint (eslint): exit 0, 0 errors, 11 warnings (pre-existing test warnings + 1 new warning in 	ests/admin-menu-items-page.test.tsx matching existing 
ext/image mock pattern).
  - pnpm run typecheck (	sc --noEmit): exit 0.
  - pnpm run build (
ext build): exit 0; routes include /admin/menu-items, /admin/menu-items/[id], /admin/menu-items/new.
- Manual browser smoke: not run by agent (owner checklist in section 7).
