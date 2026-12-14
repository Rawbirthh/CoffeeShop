# Public UI visual pass — approved design application

Status: `verified`

## 1. Goal

- **Visitor (public):** sees the existing public site (shared shell, `/`, `/about`) styled with the approved CoffeeShop visual system: warm paper/ink palette with moss accent, Fraunces headings + Geist Sans UI/body, calm editorial layout, and subtle motion (hero entrance, gentle image/card hover, clear tap feedback) that respects `prefers-reduced-motion`.
- **Admin:** no admin UI/behavior changes. Existing CMS-managed content continues to drive the same public pages.

## 2. Files

### Validation
- None. No new input/form boundary.

### Model
- None. No schema/model/query changes. Existing public-safe reads remain unchanged.

### Action
- None. No mutations.

### Pages/Components
- `app/layout.tsx` — **modify**. Add Fraunces via `next/font/google` (heading variable) alongside existing Geist Sans/Mono; keep body defaults calm and readable.
- `app/globals.css` — **modify**. Replace default neutral tokens with approved CoffeeShop tokens (`paper #FAF8F4`, `ink #1F1B17`, `espresso #5B3A2E`, `moss #6E7A5A`, `line #D9D2C8`) mapped into existing shadcn/Tailwind CSS variables; keep token-based styling (no hard-coded component colors). Add minimal base rules/utilities needed for focus-visible/tap feedback consistency.
- `components/site/site-header.tsx` — **modify**. Apply clean modern header styling (sentence case, no all-caps), strong brand/name treatment, clear nav/focus states, mobile-friendly spacing; keep enabled-route-only nav behavior.
- `components/site/mobile-nav.tsx` — **modify**. Keep accessible toggle behavior (`aria-expanded`/`aria-controls`, Escape closes, link closes); refine visual treatment and tap targets.
- `components/site/site-footer.tsx` — **modify**. Apply calm editorial footer styling with clear contact/visit blocks and discreet admin link; keep public-safe content only.
- `app/(site)/layout.tsx` — **modify only if needed** for shell spacing/background wrapper; keep `force-dynamic`, skip link, and header/main/footer structure.
- `app/(site)/page.tsx` — **modify**. Apply approved homepage visual treatment: no eyebrow label, no all-caps headline, Fraunces hero/section headings, Geist Sans body/UI, clear primary/secondary CTAs ("View menu" / "Visit us" easy to reach on mobile), smooth hero entrance, gentle drink-card photo zoom, clear tap feedback. No broken placeholder routes.
- `app/(site)/about/page.tsx` — **modify**. Apply same visual system (typography, spacing, colors, image treatment, calm motion where used) for consistency.
- `components/site/reveal.tsx` — **new** (small client component, `"use client"`). Reusable Motion reveal wrapper for gentle hero/section entrance using opacity+transform only.
- `components/site/homepage-hero.tsx` (or small equivalent) — **new only if needed** to keep hero entrance animation isolated as a client component while keeping page data fetching server-side. Prefer smallest extraction.
- `components/site/menu-category-highlight.tsx` — **not implemented now** (no menu page yet). The sliding category highlight pattern will be implemented when Feature 15 lands, using the same tokens/motion rules.

### Tests
- `tests/site-layout.test.tsx` — **update** as needed for structure/class-agnostic assertions (keep behavior/security checks: skip link, enabled routes only, no admin leakage, mobile nav accessibility).
- `tests/public-homepage.test.tsx` — **update** as needed for renamed/removed copy structure (no eyebrow/all-caps assumptions), CTA presence, safe links, no admin leakage, no broken placeholder routes.
- `tests/public-about-page.test.tsx` — **update** as needed for visual-structure-safe assertions only.
- `tests/motion-reveal.test.tsx` (or include in homepage/layout tests) — **new small test** only if a reveal component exposes testable reduced-motion/render behavior; otherwise cover via rendered page behavior.

### Database
- None. No Prisma schema change. No migration.

## 3. Security and authorization

- **Protected entry points:** none added/changed. Visual pass only on public pages/components.
- **No auth/session changes:** no `requireAdmin()`, no JWT/cookie/session/Argon2/login/logout code, no admin mutations.
- **Data exposure:** keep existing public-safe reads only (`getPublicSiteSettings`, `getPublicHomepageContent`, `getPublicAboutContent`, `getPublicShopContact`). No secrets/admin data rendered.
- **Input/links:** no new untrusted input. Existing safe link handling remains (`https://` external links get `target="_blank" rel="noreferrer noopener"`; internal links use Next `<Link>`).
- **XSS:** plain text rendering only; no `dangerouslySetInnerHTML`.
- **Routes:** no broken placeholder routes; Menu/Gallery/Contact remain disabled until Features 15/17/18.

## 4. Vitest cases

- Homepage renders CMS content with updated visual structure (hero heading, primary/secondary CTAs, featured items, intro) and no eyebrow/all-caps dependency.
- Mobile-friendly CTA labels/actions remain present (`View menu` / `Visit us` or CMS-configured equivalents as approved during implementation) and do not link to broken placeholder routes.
- External links keep safe rel/target; internal links remain internal.
- No admin/private data leakage in public shell/homepage/about.
- Site layout keeps skip link/main landmark, enabled nav routes only, and mobile nav accessibility behavior.
- About page still renders CMS content safely with empty optional blocks hidden.
- Motion/reveal components render without crashing when reduced motion is preferred (mock `motion/react` as needed).

## 5. Needs approval

- **New packages:** none expected. Use existing `next/font/google` and installed `motion`.
- **Database/schema/migration changes:** none.
- **New folders/files:** small new component(s) under existing `components/site/` for motion/reveal extraction if needed.
- **External services:** none.
- **Design decisions (already approved by owner):** palette tokens as listed, Fraunces headings + Geist Sans body/UI, clean/modern/calm, no eyebrow/all-caps, smooth hero entrance, gentle drink-card photo zoom, sliding category highlight for future menu page, clear tap feedback, reduced-motion respected, mobile wireframes with View menu/Visit us easy to reach.

## 6. Out of scope

- No Feature 15/17/18 page implementation (menu/gallery/contact) in this pass; only styling foundations and existing public pages.
- No admin UI redesign.
- No CMS/schema/content model changes.
- No auth/session/security logic changes.
- No new dependencies.

## 7. How to verify

Focused:

```powershell
pnpm exec vitest run tests/site-layout.test.tsx tests/public-homepage.test.tsx tests/public-about-page.test.tsx
```

Full gate:

```powershell
pnpm run verify
```

Manual browser checklist:
- `/` mobile (360px), tablet, desktop: hero readable, View menu/Visit us easy to reach, no horizontal overflow.
- Hero entrance is smooth; drink-card images zoom gently on hover/focus; tap/focus states visible.
- Enable reduced-motion OS setting: animations are reduced/disabled.
- `/about` matches same visual system.
- Header/footer/nav remain functional; no broken placeholder routes; skip link works.
- Admin pages unaffected.

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec vitest run tests/public-homepage.test.tsx tests/public-about-page.test.tsx tests/site-layout.test.tsx` → exit 0 (3 files, 17 tests passed).
- `pnpm run verify` → exit 0 (`vitest run`: 44 files / 311 tests passed; `eslint`: 0 errors, 13 warnings, all pre-existing; `tsc --noEmit`: clean; `next build`: success).
- Manual browser smoke checklist: not run by agent (owner to perform).
