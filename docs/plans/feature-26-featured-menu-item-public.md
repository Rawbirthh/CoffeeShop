# Feature 26 — make the Menu Item "Featured" flag visible publicly

Status: `verified`

## 1. Goal

The admin **Featured** checkbox on a menu item currently writes `MenuItem.isFeatured` but no public page reads it. After this change, checking **Featured** on an eligible menu item makes it appear in the public homepage's **Featured drinks** section.

## 2. Behavior decision

Keep both existing admin controls working rather than removing either:

- The homepage **Featured items** selection (Admin → Homepage) continues to control that section, in its saved order.
- The per-item **Featured** checkbox adds any eligible item that is not already selected.
- Items are **deduplicated by id**; curated entries keep priority and order, then checkbox-flagged items follow in menu display order.
- Both sources still require the same eligibility: `isVisible = true`, `isArchived = false`, active category. The section still obeys `featuredVisible`.

This is the smallest change that fixes the misleading checkbox without touching admin UI, schema, or existing owner workflow.

## 3. Files

### Validation / Action / Database
- None. No new input boundary, no Server Action change, no Prisma schema change, no migration.

### Model
- `models/menu-item.ts` — **add** `getPublicFeaturedMenuItems()`: a public-safe read returning eligible items with `isFeatured = true`, using the same safe field shape as the homepage featured select (id, name, slug, shortDescription, price, currency, isAvailable, category name/slug, image media).
- `models/homepage.ts` — **modify** `getPublicHomepageContent()`: merge the curated `featuredItems` with `getPublicFeaturedMenuItems()`, dedupe by id, and preserve curated order first. Return type `PublicHomepageContent` stays the same.

### Page
- `app/(site)/page.tsx` — **no change expected**; it already renders `content.featuredItems`.

### Tests
- `tests/menu-item-model.test.ts` — **add**: public featured query returns only flagged, visible, non-archived items in active categories with safe fields and correct order.
- `tests/homepage-model.test.ts` — **add**: merged public content dedupes an item present in both sources, keeps curated order first, appends flag-only items, and keeps eligibility filtering.
- `tests/public-homepage.test.tsx` — **add**: a flag-only featured item renders in the Featured drinks section with name, price, and safe image alt; negative case when no featured items exist.

## 4. Security and authorization

- No auth/session/JWT/Argon2 changes; no new admin surface.
- Public-safe selects only: no passwords, hashes, tokens, timestamps, or admin-only flags sent to the browser.
- Plain text rendering only; no `dangerouslySetInnerHTML`.
- Existing eligibility rules stay in the model query, not in the page.

## 5. Needs approval

- **New packages:** none.
- **Schema/migration:** none.
- **New folders:** none.
- **Admin UI:** none.

## 6. Out of scope

- Removing the Homepage featured-items picker or the per-item checkbox.
- Changing `/menu`, seasonal specials, or any other public section.
- Browser E2E tests.

## 7. How to verify

Focused:

```powershell
pnpm exec vitest run tests/menu-item-model.test.ts tests/homepage-model.test.ts tests/public-homepage.test.tsx
```

Full gate:

```powershell
pnpm verify
```

Manual browser checklist:
- Admin → Menu Items: check **Featured** on an eligible item; `Featured` badge appears in the admin list.
- Public `/`: that item appears in **Featured drinks** without being selected in Admin → Homepage.
- An item selected in both places appears only once.
- Ineligible items (hidden, archived, inactive category) do not appear.
- Unchecking **Featured** removes it (unless still curated on the Homepage screen).

## 8. Verification record

- Focused: `pnpm exec vitest run tests/menu-item-model.test.ts tests/homepage-model.test.ts tests/public-homepage.test.tsx` → exit 0 (3 files / 28 tests).
- Full gate: `pnpm verify` → exit 0 (71 files / 505 tests, 0 lint errors / 15 pre-existing warnings, typecheck clean, production build passed).
- Manual browser checklist: not run by agent (owner to perform).
