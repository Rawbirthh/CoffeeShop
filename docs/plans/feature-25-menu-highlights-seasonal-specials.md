# Feature 25 — Menu highlights and seasonal specials

## 1. Goal
- **Visitor sees:** eligible menu items marked by admin as seasonal/special appear as highlighted picks on the public menu (clear "Special"/custom label badge, plus a small "Seasonal specials" section at the top of `/menu` when any exist). Eligible highlighted items also appear in a small auto "Seasonal specials" section on the public homepage. Hidden/unavailable-by-rule items never leak.
- **Admin can do:** mark/unmark an existing menu item as a seasonal/special highlight and set an optional short highlight label (for example "Seasonal" or "Barista pick") from the existing Menu Item create/edit flow, without duplicating menu records.

## 2. Files

### Validation
- `validations/menu-item.ts` — extend `menuItemSchema` with `isSeasonalSpecial` checkbox (`"on"` -> boolean, default false) and `highlightLabel` (trimmed string, max 40 chars, optional/empty allowed). Keep existing price/category/media/visibility/availability/featured rules unchanged. Export updated inferred type.

### Model
- `models/menu-item.ts` — extend `MenuItemRecord`/select/create/update to include `isSeasonalSpecial` and `highlightLabel`; keep existing `setMenuItemFlags` compatible (no new toggle action required). Add `getPublicHighlightedMenuItems()` returning safe public fields only for items where `isSeasonalSpecial=true`, `isVisible=true`, `isArchived=false`, and category is active; ordered by `displayOrder asc, name asc`; include category name/id/slug + image media needed for card rendering.
- `models/category.ts` — extend public menu item select/type (`PublicMenuItem` / `publicMenuCategorySelect`) to include `isSeasonalSpecial` and `highlightLabel` so `/menu` can render badges without extra unsafe queries.

### Action
- `actions/menu-item.ts` — extend `parseMenuItemForm()` to read `isSeasonalSpecial` and `highlightLabel`; pass validated values through existing `saveMenuItem` create/update path. No new public action. Existing `requireAdmin()` gate, Zod validation, Prisma-uniqueness handling, and `revalidatePath("/admin/menu-items")`, `revalidatePath("/menu")`, `revalidatePath("/")` remain.

### Pages / Components
- `components/admin/menu-item-form.tsx` — add "Seasonal / special" checkbox and "Highlight label (optional)" input (placeholder `Seasonal`; helper: shown when marked as special). Keep form server-action driven (`useActionState`), accessible labels/errors, and existing image/price/category behavior.
- `app/admin/menu-items/page.tsx` — show a small "Special" badge / label in the admin list when an item is highlighted (read-only indicator; no new quick-toggle needed).
- `app/(site)/menu/page.tsx` — render highlight badge on eligible cards (label or fallback `Special`); add a compact "Seasonal specials" section above categories when highlighted eligible items exist (derived from already-loaded public category data or a safe public query). Empty state unchanged.
- `app/(site)/page.tsx` — render a small auto "Seasonal specials" homepage section when `getPublicHighlightedMenuItems()` returns items (no homepage CMS schema change). Place after the existing Featured section; reuse the same card visual language and existing unavailable/price formatting rules. Do not alter HomepageFeaturedItem curated-featured behavior.

### Tests
- `tests/menu-item-validation.test.ts` — update/add cases for `isSeasonalSpecial`/`highlightLabel` (checked/unchecked transform, trim, max length, empty allowed).
- `tests/menu-item-model.test.ts` — update select/create/update expectations for new fields; add `getPublicHighlightedMenuItems()` query-shape test (filters: special+visible+not archived+active category; safe select/order).
- `tests/menu-item-actions.test.ts` — update save payload expectations; add invalid highlight-label rejection and admin-gate/validation-before-write coverage for the new fields.
- `tests/admin-menu-items-page.test.tsx` — assert special badge/label indicator renders for highlighted items.
- `tests/public-menu-page.test.tsx` — assert highlighted section/badge renders only for eligible items; hidden/inactive-category/archived/non-special items do not appear as specials.
- `tests/public-homepage.test.tsx` — assert seasonal specials section renders eligible highlighted items and is absent when none.

### Database
- `prisma/schema.prisma` — add to `MenuItem`:
  - `isSeasonalSpecial Boolean @default(false)`
  - `highlightLabel    String  @default("") @db.VarChar(40)`
  - index for public lookup: `@@index([isSeasonalSpecial, isVisible, isArchived, displayOrder])` (or equivalent minimal index; confirm with existing index strategy).
- `prisma/migrations/<timestamp>_add_menu_item_highlights/migration.sql` — add columns + index. Backfill/default is safe (`false`, empty string).

## 3. Security and authorization
- **Protected entry points:** existing `actions/menu-item.ts` mutations (`saveMenuItem`, toggles, archive/unarchive, reorder) remain admin-only and already call `requireAdmin()` first. No new Server Action or Route Handler is added; if one is added during implementation it must call `requireAdmin()` itself.
- **Auth/session/JWT/Argon2 impact:** none. No changes to `lib/auth.ts`, `lib/session.ts`, login/logout, JWT claims, cookies, sessions, or password hashing.
- **Input validation:** all new fields validated server-side in `validations/menu-item.ts` before model writes (`highlightLabel` trimmed, bounded length; boolean from checkbox). Existing category/media existence checks and active-category assignment rule remain enforced in action.
- **Data exposure:** public queries return only safe fields needed for rendering (no admin timestamps/flags beyond what is already public, no secrets). Highlight data is public marketing content only.
- **No IDOR/new trust boundary:** no user-owned resource; IDs remain validated with existing zod id schemas. No raw HTML rendering; label/text rendered as plain React text.
- **Cache/revalidation:** existing menu-item save/toggle/reorder paths already revalidate `/menu` and `/`; keep this so highlight changes publish consistently.

## 4. Vitest cases
- **Happy path:** valid menu item save with `isSeasonalSpecial=true` and label `"Seasonal"` persists/returns fields; empty label accepted; public menu/homepage render highlighted eligible item + badge/section.
- **Invalid input:** `highlightLabel` over 40 chars rejected; non-boolean/invalid form values handled by schema; invalid menu item id rejected by existing id schema paths.
- **Failure/edge:** Prisma unique error path still returns safe field error; missing category/media still rejected; save/update does not write when validation fails.
- **Security/authorization:** unauthenticated/unauthorized admin action calls rejected (`requireAdmin()` denial) for save/toggle/reorder paths; public queries exclude hidden, archived, inactive-category, and non-special items from highlight sections.
- **Regression:** existing menu item fields (price/currency/category/image/visibility/availability/featured/archive) continue to behave unchanged.

## 5. Needs approval
- **Database/schema/migration change (required):** add `isSeasonalSpecial` + `highlightLabel` to `MenuItem` and create/apply migration. No new table.
- **New packages:** none.
- **New folders:** none.
- **External services:** none.
- **Product decision to confirm:** label is optional plain text shown only when an item is marked special (fallback badge text `Special` when label is blank). Homepage gets a small auto seasonal-specials section (no new homepage CMS settings) in addition to menu-page highlight section.

## 6. Out of scope
- No inventory/stock counts, limited-quantity sales, cart/checkout/payment/ordering.
- No scheduled automatic price changes, coupon/discount engine, or date-based auto-expiry.
- No duplicate menu-item records for promotions.
- No new homepage CMS admin fields/settings for this section.
- No changes to existing curated HomepageFeaturedItem system or `isFeatured` semantics.
- No customer-facing review/submission flow.

## 7. How to verify
- Focused tests first:
  - `pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/public-menu-page.test.tsx tests/public-homepage.test.tsx`
- Full gate before declaring done: `pnpm run verify` (runs `pnpm run test` -> `pnpm run lint` -> `pnpm run typecheck` -> `pnpm run build`).
- Manual browser checklist (owner):
  1. Apply migration locally and restart dev server.
  2. Admin -> Menu Items: edit an item, mark Seasonal/Special, set label `Seasonal`, save; confirm badge shows in admin list.
  3. Public `/menu`: highlighted item shows badge and appears in "Seasonal specials" section; non-special items unchanged.
  4. Public `/`: seasonal specials section appears only when eligible highlighted items exist.
  5. Hide/archive the item or make category inactive; confirm it disappears from public highlight surfaces but remains manageable in admin.
  6. Sign out / non-admin direct action attempt is denied (covered by automated tests; optional spot check).

## 8. Status
- `verified`

## 9. Verification record
- `pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/public-menu-page.test.tsx tests/public-homepage.test.tsx` -> exit 0 (6 files, 58 tests passed)
- `pnpm exec prisma generate` -> exit 0
- `pnpm run verify` -> exit 0 (Vitest 71 files / 494 tests passed; lint 0 errors / 15 pre-existing warnings; `tsc --noEmit` clean; `next build` passed)
- Migration SQL created at `prisma/migrations/20261215180000_add_menu_item_highlights/migration.sql`; **not applied to local DB in this session** (DB apply requires owner/local DB running). Browser smoke not run by agent.
