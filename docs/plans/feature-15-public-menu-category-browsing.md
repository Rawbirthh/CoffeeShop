# Feature 15 — Public menu and category browsing

Status: `verified`

## 1. Goal

- Visitor sees a polished public `/menu` page with active menu categories and the visible menu items in each category, including image (when present), name, description, formatted price, and a clear unavailable label when an item is visible but unavailable.
- Visitor can browse by category using clear category navigation (anchor links) that works on mobile and desktop; a small active-category highlight (sliding indicator) improves orientation without hiding content.
- Admin can continue managing categories/items in existing admin screens; valid saves already revalidate `/menu` and the public page reflects CMS data with no code changes.

## 2. Files

### Validation

- No new validation schema. Public menu is read-only; there is no public mutation/filter form to validate.
- Reuse existing validated/stored data shapes from `validations/category.ts` and `validations/menu-item.ts` only as reference for field meaning (no code change expected).

### Model

- `models/category.ts` — add a public-safe read (e.g. `getPublicMenuCategories()` / `listPublicMenuCategories()`) that returns only active categories (`isActive: true`) ordered by `displayOrder asc, name asc`, with only eligible menu items (`isVisible: true`, `isArchived: false`) ordered by `displayOrder asc, name asc`. Select only public-safe fields: category `id,name,slug,description,imageMedia{storedFilename,altText}` and item `id,name,slug,shortDescription,price,currency,isAvailable,displayOrder,imageMedia{storedFilename,altText}`. No internal timestamps, no admin-only flags, no secrets.
- `models/menu-item.ts` — no new write logic. Optionally add a small public-safe type/helper only if needed by the page; prefer keeping the public menu read in `models/category.ts` to avoid duplicate queries.
- `models/site-settings.ts` — reuse existing `getPublicSiteSettings()` for page framing/metadata context where useful (no change expected).

### Action

- No new Server Actions. Feature 15 is public/read-only.
- Existing actions already revalidate `/menu`: `actions/category.ts` (save/toggle) and `actions/menu-item.ts` (save/toggle/archive/reorder paths) — confirm during implementation; no behavior change expected.

### Pages/Components

- `app/(site)/menu/page.tsx` — new public Server Component page. Loads public menu categories/items (+ site settings if needed) via models. Renders page heading/intro, category jump-nav anchors, category sections, menu item cards, unavailable labels, and a clear empty state when no public menu items/categories are available. Uses `next/image` for media, `next/link` for internal links, safe text rendering only.
- `components/site/public-nav.ts` — enable `Menu` (`/menu`) route.
- `components/site/menu-category-nav.tsx` — small client component (`"use client"`) for category anchor navigation with a sliding active indicator (Motion) and IntersectionObserver/scroll-aware active section; respects reduced motion (no animated slide when reduced motion is preferred). Receives only public-safe category labels/slugs/ids.
- `components/site/reveal.tsx` — reuse existing reveal wrapper for calm entrance (no new pattern).
- `components/site/site-header.tsx` / `components/site/site-footer.tsx` / `components/site/mobile-nav.tsx` — no logic changes expected; they already consume enabled nav items.
- `app/(site)/layout.tsx` — no change expected.

### Tests

- `tests/public-menu-page.test.tsx` — new Vitest + RTL page test for the public menu Server Component.
- `tests/menu-category-model.test.ts` (or extend existing model test file if present) — only if needed for public-read shaping; prefer page/component + existing model coverage unless a pure model rule needs direct protection.
- Existing tests to keep green / adjust only if nav expectations change: `tests/site-layout.test.tsx`, `tests/public-homepage.test.tsx` (only if menu link appears now), `tests/admin-categories.test.tsx` / `tests/admin-menu-items*.test.tsx` as relevant.

### Database

- No Prisma schema change.
- No migration.
- No seed/data-shape change.

## 3. Security and authorization

- Public menu page is read-only and unauthenticated; it must not expose admin controls, mutations, or private records.
- No admin/auth code changes. No JWT/Argon2/session/cookie logic touched.
- Protected admin boundaries remain unchanged: every admin page/action continues to call `requireAdmin()` itself; this feature adds no admin action.
- Data exposure is minimized by explicit Prisma `select` in the public model read. Do not return `createdAt/updatedAt`, internal admin flags beyond what the UI needs (`isAvailable` may be exposed as display state; `isArchived`/`isVisible` filtering is server-side only), passwords, sessions, JWT secrets, or storage-path internals.
- Public visibility rules are enforced server-side in the query:
  - category must be `isActive === true`;
  - item must be `isVisible === true` and `isArchived === false`;
  - items in inactive categories are not shown (query by active categories / category-active condition).
- No IDOR surface (no user-supplied record mutation). Category anchor/filter input is not trusted for data access beyond matching a known public slug/string for UI selection; page renders only records returned by the public-safe query.
- No raw HTML rendering (`dangerouslySetInnerHTML` not used). All CMS text rendered as plain React text.
- Images use existing safe `/media/[filename]` route with known stored filenames from DB; alt text falls back safely.
- No new upload/path/file handling.

## 4. Vitest cases

### Happy path

- Public menu renders active categories in display order with visible, non-archived items in display order.
- Item card shows image (or safe fallback), name, description, formatted price (`USD` + 2 decimals), and category section context.
- Unavailable but visible item renders an `Unavailable` label.
- Category navigation renders anchors/links for visible categories and targets matching sections.
- Empty state renders when there are no public menu categories/items.

### Invalid input / bad data handling

- Category slug/anchor value with unexpected characters does not break rendering; unknown selected anchor/hash has no effect (UI falls back to normal rendering).
- Missing optional image/description fields render gracefully (no broken image/layout when image absent).
- Price formatting handles Prisma Decimal-like/string/number input safely (consistent with existing formatter behavior).

### Failure / edge cases

- Model returns empty arrays/null-safe values without throwing page render.
- Category with no eligible visible items is not rendered as a broken empty public section (or renders a clear empty-state rule as specified by implementation; test locks chosen behavior).
- Items in inactive categories are excluded even if item flags are visible/non-archived (covered by model query test or page test with mocked model returning only eligible data and asserting query-shaped expectations where practical).
- Archived/hidden items are excluded.

### Security / authorization

- Rendered HTML contains no admin controls/links/data, no password/session/JWT fields, no `dangerouslySetInnerHTML`.
- No cart/checkout/order/buy controls or ordering mutation endpoints are present.
- Menu nav link points to implemented `/menu` route after enablement; no broken placeholder links for Menu.
- (No auth actions added.) Existing auth/admin tests remain unchanged and green.

## 5. Needs approval

- New packages: **none**.
- Database/schema/migration changes: **none**.
- New folders: `app/(site)/menu/` route folder (Next.js App Router route; normal app folder, no new top-level architecture folder). No other new top-level folders.
- External services: **none**.
- UI note for approval: small Motion-based sliding active-category indicator in the menu category nav (client component). It will respect `prefers-reduced-motion` and fall back to a static active style. This is the deferred menu-category highlight mentioned in memory.

## 6. Out of scope

- Cart, checkout, online payment, ordering, delivery, customer accounts, inventory/stock counts, POS, discounts, modifiers/variants.
- Admin CRUD changes for categories/items (Features 7/8 already complete).
- DB schema/migration changes.
- Public search/filter form beyond simple category anchor navigation (no query-mutation UI, no advanced filters).
- Item detail pages, reviews, ratings, favorites.
- Public gallery/contact pages (Features 17/18) and metadata hardening (Feature 19).
- Browser E2E framework.

## 7. How to verify

Exact command (one-shot, no watch):

```powershell
pnpm exec vitest run tests/public-menu-page.test.tsx tests/site-layout.test.tsx tests/public-homepage.test.tsx
```

Full gate before declaring done:

```powershell
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` = `vitest run`, then `pnpm run lint`, `pnpm run typecheck`, then `pnpm run build`.)

Manual browser checklist (owner):

- Open `/menu` on desktop and mobile widths: heading, category nav, item cards, images, prices, and spacing look correct.
- Click category nav links: page jumps to the right section; active indicator moves (or stays static with reduced motion enabled).
- Confirm only active categories and visible/non-archived items appear; unavailable visible items show `Unavailable` label.
- Confirm no cart/checkout/order controls appear.
- Confirm hidden/archived items and items in inactive categories do not appear (compare with admin data).
- Confirm header/footer show `Menu` and it routes to `/menu` (no placeholder/broken link).
- Check keyboard focus on category links/cards and reduced-motion behavior.
- Spot-check `/`, `/about`, and admin menu/category pages still behave normally after nav/revalidation.

## 8. Status

`awaiting approval`
