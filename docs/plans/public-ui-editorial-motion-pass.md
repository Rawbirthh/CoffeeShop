# Public UI editorial + motion pass — approved design application

Status: `verified`

Owner instruction: "Approve design plan with Fraunces for headings, moss accent kept. Apply it now to the public site only. Do not touch the admin UI."

## 1. Goal

- **Visitor (public):** a calm, editorial coffee-shop site with a full-bleed photo hero, three short highlights, a story with three photos, featured drinks, menu categories, a visit block, and the existing footer. Motion is restrained and purposeful: staggered hero entrance with a gentle photo parallax, scroll reveals, hover/focus feedback on cards and buttons, a sliding menu-category indicator, and a smooth gallery lightbox.
- **Admin:** no UI, schema, migration, auth, or action changes. The CMS keeps driving every public string and image.
- **Design decision (already approved):** keep the existing tokens — paper `#FAF8F4`, ink `#1F1B17`, espresso `#5B3A2E`, moss `#6E7A5A`, line `#D9D2C8` — and the existing fonts: Fraunces for headings, Geist Sans for body/UI. No new colors, no gradients, blobs, glassmorphism, shadows, or looping animation.

## 2. CMS mapping (no new fields, no admin changes)

The brief asks for sections the CMS does not have dedicated fields for. Rather than invent hard-coded copy or add admin fields, each section is fed by existing public-safe reads:

| Homepage section | CMS source |
| --- | --- |
| Full-width photo hero + two buttons | `getPublicHomepageContent()`: hero image, headline, subheadline, primary/secondary CTA label + href |
| Three short highlights | `getPublicAnnouncements()`: first three visible announcements (title, description, optional CTA) plus the homepage announcement text |
| Story with three photos | `getPublicHomepageContent()`: intro heading + body; `getPublicGalleryEntries()`: first three visible photos with captions; visible testimonials remain with the story as guest quotes |
| Featured drinks | `getPublicHomepageContent().featuredItems` (already eligibility-filtered) |
| Menu categories | `getPublicMenuCategories()`: active categories with images/descriptions, linked to `/menu#category-<slug>` |
| Visit | `getPublicShopContact()`: address, phone, email, opening hours, map link + safe link to `/contact` |
| Footer | existing `SiteFooter` from settings + contact |

Empty sections are hidden; no fake stats, invented blurbs, eyebrow labels, or all-caps headlines are added. Visibility/eligibility rules already enforced by the models are preserved.

## 3. Files

### Validation / Model / Action / Database
- None. No new input boundary, no Prisma/schema/migration change, no Server Action change.

### Components (new, small `"use client"` wrappers)
- `components/site/motion-provider.tsx` — `MotionConfig reducedMotion="user"` provider.
- `components/site/reveal.tsx` — update: scroll reveal, once, shared easing.
- `components/site/stagger.tsx` — staggered entrance for the hero copy.
- `components/site/hover-lift.tsx` — reusable hover/focus lift wrapper for cards.
- `components/site/hero-media.tsx` — smooth photo reveal + scroll parallax (children are the server-rendered `next/image`).
- `components/site/scroll-header.tsx` — toggles a scrolled class on the public header.
- `components/site/gallery-lightbox.tsx` — accessible dialog with animated open/close.
- `components/site/motion-tokens.ts` — shared duration/easing constants (no `"use client"`).
- `components/site/cta-link.tsx` — reusable server-rendered CTA with arrow-shift feedback.

### Pages / components (modify)
- `app/(site)/layout.tsx` — wrap public chrome in the motion provider; `scroll-smooth` on the public scroll container.
- `app/globals.css` — CSS reduced-motion fallback, focus-visible baseline, nav underline draw, card hover border/arrow, menu-row highlight; keep all existing color tokens untouched.
- `components/site/site-header.tsx`, `components/site/site-footer.tsx` — restyle; sticky solid header with thin border on scroll; nav underline on hover.
- `components/site/menu-category-nav.tsx` — sticky category bar, sliding active indicator, smooth in-page scroll.
- `components/site/announcements-section.tsx`, `components/site/testimonials-section.tsx` — drop eyebrow labels/filler copy; token-based styling.
- `app/(site)/page.tsx` — apply the section order above; full-width hero.
- `app/(site)/menu/page.tsx` — sticky category bar; menu rows with soft hover highlight.
- `app/(site)/gallery/page.tsx` — photo zoom + lightbox.
- `app/(site)/about/page.tsx`, `app/(site)/faq/page.tsx`, `app/(site)/contact/page.tsx` — light consistency pass (typography, hover/focus, no eyebrows); behavior unchanged.

### Tests
- Update: `tests/public-homepage.test.tsx`, `tests/public-menu-page.test.tsx`, `tests/public-gallery-page.test.tsx`, `tests/site-layout.test.tsx`, `tests/public-about-page.test.tsx`.
- Add small tests for the new wrappers (motion reduced-motion fallback, CTA external-link safety, lightbox keyboard/close behavior, header scroll state).

## 4. Motion and accessibility rules

- Animate only `opacity` and `transform`; 0.3–0.6 s; one easing curve (`[0.22, 1, 0.36, 1]`).
- `MotionConfig reducedMotion="user"` plus a `@media (prefers-reduced-motion: reduce)` CSS fallback that disables transitions and transforms.
- Tailwind v4 `hover:` already emits `@media (hover: hover)`; touch devices get `active:` tap feedback only.
- Visible `focus-visible` rings on every link/button; lightbox traps focus, closes on Escape/backdrop, and restores focus.
- Pages stay Server Components; all animation lives in the small wrappers above.
- Responsive from 360 px; images keep `alt`, correct `sizes`, and `priority` only on the hero.

## 5. Needs approval
- **New packages:** none (`motion`, `next/font`, `lucide-react` already installed).
- **Schema/migration:** none.
- **New folders:** none; new files live in existing `components/site/`.
- **Admin UI:** untouched.

## 6. Out of scope
- No admin redesign, no CMS field additions, no auth/session/security changes, no E2E framework.

## 7. How to verify

Focused:

```powershell
pnpm exec vitest run tests/public-homepage.test.tsx tests/public-menu-page.test.tsx tests/public-gallery-page.test.tsx tests/public-about-page.test.tsx tests/site-layout.test.tsx
```

Full gate:

```powershell
pnpm verify
```

Manual browser checklist (owner):
- `/` at 360 px, tablet, desktop: hero readable with two CTAs; sections in brief order; no horizontal overflow; no hard-coded filler text visible.
- Hero entrance stagger + gentle photo parallax; section reveals once; reduced-motion setting removes animation.
- Header: transparent/flat at top, solid background + thin border after scroll; nav underline draws on hover.
- Featured cards: lift, photo zoom, border highlight, arrow slide on hover and keyboard focus.
- `/menu`: sticky category bar with sliding indicator; clicking a category scrolls smoothly; rows highlight softly on hover.
- `/gallery`: hover zoom; lightbox opens/closes smoothly, Escape and backdrop close it, focus returns.
- Buttons: press feedback and arrow shift on hover; visible focus rings everywhere.
- Admin pages unchanged.

## 8. Verification record

- `pnpm exec tsc --noEmit` → exit 0 (clean).
- Focused: `pnpm exec vitest run tests/public-homepage.test.tsx tests/public-menu-page.test.tsx tests/public-gallery-page.test.tsx tests/public-about-page.test.tsx tests/public-faq-page.test.tsx tests/public-contact-page.test.tsx tests/site-layout.test.tsx tests/public-motion.test.tsx` → 8 files / 47 tests passed.
- Full gate: `pnpm verify` → exit 0 (`vitest run`: 71 files / 499 tests; `eslint`: 0 errors, 15 warnings — all pre-existing; `tsc --noEmit`: clean; `next build`: success).
- Manual browser checklist: not run by agent (owner to perform).

## 9. Liveliness follow-up (owner feedback)

Owner reported the hero looked washed out in dark mode and the motion felt too small.

- Fixed the scrim: `--hero-scrim` is now a fixed dark overlay in both `:root` and `.dark` (the previous `bg-foreground/60` flipped to light in dark mode). `app/(site)/page.tsx` uses `bg-[var(--hero-scrim)]`; regression guard added in `tests/public-motion.test.tsx`.
- Stronger choreography: word-by-word hero headline stagger, larger card lifts (8 px), image zoom to 1.08, longer arrow slide, cascading grid reveals, richer lightbox open/close, button light-sweep + scale feedback, springier menu indicator, and one subtle scrolling nudge in the hero.
- Reduced-motion path still renders static content; all animated properties remain opacity/transform within 0.3–0.6 s.
- Re-verified: `pnpm verify` → exit 0 (71 files / 500 tests, 0 lint errors / 15 pre-existing warnings, typecheck clean, production build passed).

## 10. Contrast + secondary-page redesign follow-up (owner feedback)

Owner reported hero text still invisible in dark mode and called `/about`, `/faq`, and `/contact` too plain.

- Root cause: `text-background` flips dark in dark mode, so light text on the dark scrim became dark-on-dark. Added `--on-image` / `--on-image-muted` (light in both themes) plus `--overlay-backdrop` and applied them to the hero, about hero, scroll cue, and lightbox. Regression guards added in `tests/public-motion.test.tsx`.
- `/about`: photo-led hero with word-staggered CMS title, intro, and menu CTA; story sections become alternating staggered editorial rows with image zoom; mission/values become lift cards with arrow feedback.
- `/faq`: sticky intro column with a CMS CTA; accordion items cascade in, lift on hover, and the plus icon rotates on open.
- `/contact`: staggered two-column detail/location cards, hover-lift panels, highlighted hours rows, and a roomier message panel. All existing CMS content, links, and empty states preserved.
- Extracted the shared `hoverCardClass` into `components/site/card-styles.ts` (used in 4+ places).
- Re-verified: `pnpm verify` → exit 0 (71 files / 501 tests, 0 lint errors / 15 pre-existing warnings, typecheck clean, production build passed).
