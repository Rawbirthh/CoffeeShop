# Feature 14 — Public homepage

Status: `verified`

## 1. Goal

- **Visitor (public):** lands on `/` and sees a polished, responsive homepage built from CMS-managed homepage content (hero headline/supporting text/image, primary/secondary CTAs, optional announcement, featured menu items, intro/teaser). Missing optional sections are hidden without broken layout. Featured items show only eligible public items and clearly mark unavailable items; no ordering/cart action is shown.
- **Admin:** no new admin UI. Homepage content continues to be managed in Feature 9 (`/admin/homepage`); saved changes appear on `/` after existing revalidation.

## 2. Files

### Validation
- None. No new input/form boundary. Feature 14 renders existing validated CMS records only.

### Model
- `models/homepage.ts` — **reuse only** (no schema/logic change). Use existing `getPublicHomepageContent()` public-safe read (already filters featured items to visible, not archived, active-category records).
- `models/site-settings.ts` — **reuse only**. Use existing `getPublicSiteSettings()` public-safe read.
- `lib/media.ts` / `app/media/[filename]/route.ts` — **reuse only**. No storage/route behavior change.

### Action
- None. No mutations.

### Pages/Components
- `app/(site)/page.tsx` — **modify**. Refine the existing CMS-driven homepage into a polished public-homepage composition while keeping server-side data loading (`getPublicHomepageContent()` + `getPublicSiteSettings()` in parallel). Keep section-order/visibility behavior. Improve responsive layout, spacing, typography, image presentation, CTA hierarchy, featured-card presentation, and clear navigation affordances. Use only CMS content / safe defaults for text. Do not hard-code editable marketing copy as the source of truth.
- `components/site/public-nav.ts` — **reuse/check only**. No route enablement change in this feature (Menu/Gallery/Contact remain disabled until Features 15/17/18 provide real routes). Homepage may read enabled nav items only for safe in-page "Explore" links if needed.
- `components/site/homepage-sections.tsx` (optional small server component) or keep sections in `app/(site)/page.tsx` — **only if it keeps the page readable** (page is ~245 lines today). Prefer one focused extraction only when needed; no new abstraction layer.
- `app/globals.css` — **modify only if needed** for a small shared homepage/public visual utility that cannot be expressed clearly with existing tokens/utilities. No redesign/token overhaul.
- `app/layout.tsx`, `app/(site)/layout.tsx` — **no functional change expected**.

### Tests
- `tests/public-homepage.test.tsx` — **new**. Vitest + React Testing Library render tests for the public homepage Server Component.

### Database
- None. No Prisma schema change. No migration.

## 3. Security and authorization

- **Protected entry points:** none added/changed. This feature is public read-only rendering.
- **No auth/session changes:** no `requireAdmin()`, no JWT/cookie/session/Argon2/login/logout code, no admin mutations.
- **Data exposure:** page uses only existing public-safe reads (`getPublicSiteSettings`, `getPublicHomepageContent`). No admin records, IDs beyond already-public media refs, timestamps, secrets, password hashes, JWTs, or session data are rendered or passed to client components.
- **Input validation:** no new untrusted input. No form actions, route handlers, or query param parsing. CTA/announcement links are already server-validated by Feature 9; rendering must keep safe link handling (`https://` external links use `target="_blank"` + `rel="noreferrer noopener"`; internal links use Next `<Link>`).
- **XSS:** render plain text only (React escaping). No `dangerouslySetInnerHTML`. No raw HTML from CMS.
- **Content eligibility:** featured menu items are trusted only through `getPublicHomepageContent()` which already filters to visible, not archived, active-category items. The page must not fetch bypassing that filter.
- **Media:** images use existing `/media/[filename]` route and stored filenames/alt text from public-safe records; meaningful images keep alt text fallbacks.

## 4. Vitest cases

Concrete cases in `tests/public-homepage.test.tsx`:

1. **Happy path (CMS content renders):** mocked settings/homepage content render hero headline/subheadline, primary + secondary CTAs, announcement text/link, intro heading/body, and featured item cards (name, description, formatted price, category).
2. **Section visibility/order:** hidden sections do not render; visible sections render in configured display order.
3. **Featured item eligibility/presentation:** only items returned by public homepage read are rendered; unavailable visible item shows an "Unavailable" label; no order/cart/checkout controls are present.
4. **Safe link handling:** internal CTA uses internal link (`/about`/`/menu` path style) without external-target attrs; external `https://` CTA/announcement link renders with `target="_blank"` and `rel="noreferrer noopener"`; no `javascript:` URL is rendered (input would be blocked upstream; test covers safe rendering of allowed values).
5. **Missing optional content / empty states:** missing hero image, missing intro image, empty announcement, no featured items, and all sections hidden produce graceful fallback layout (no crash, no broken empty blocks/images).
6. **No admin/private data leakage:** rendered output does not contain admin-only/private strings (`passwordHash`, `JWT_SECRET`, `sessionId`, `/admin/`, `Dashboard`).
7. **Image/accessibility basics:** hero image renders with alt text when present; hero image uses priority/loading-appropriate prop path through Next image mock; page exposes a main heading (`h1`) and section headings.

Mock `@/models/homepage` and `@/models/site-settings` (and `next/image`/`next/link` as needed) following `tests/public-about-page.test.tsx` style. No real DB.

## 5. Needs approval

- **New packages:** none.
- **Database/schema/migration changes:** none.
- **New folders:** none required. Possible one new component file under existing `components/site/` only if extraction is needed for readability.
- **External services:** none.
- **Spec reconciliation (confirm before implementation):**
  1. **Navigation to Menu/Gallery/Contact:** Feature 14 says "Provide clear navigation to the full menu, About, Gallery, and Contact pages", but Feature 13/AGENTS rule forbids broken placeholder routes and `/menu`, `/gallery`, `/contact` do not exist until Features 15/17/18. Recommended safe choice: keep shared nav config unchanged; add only safe in-page navigation using already-enabled routes/CTAs (and any CMS-configured CTAs) so no broken route is introduced. Menu/Gallery/Contact nav links become visible when their route features land.
  2. **Featured cards link to menu:** acceptance says "Featured menu cards link to the menu or relevant section", but `/menu` does not exist yet. Recommended safe choice: keep featured cards non-linking in Feature 14 (or link only when menu route is enabled) and make the section CTA configurable via existing homepage CTA/content; add actual menu links in Feature 15. Please confirm preferred behavior.
  3. **Image optimization:** code currently uses `next/image` with `unoptimized` because media is served by a custom same-origin `/media/[filename]` route. Recommended safe choice: keep `next/image` + correct `sizes`/`alt`/priority-on-hero and retain `unoptimized` unless a small verified config change can remove it safely without breaking media rendering. No CDN/image loader package.

## 6. Out of scope

- No new admin/CMS fields, no homepage schema changes, no new content model.
- No `/menu`, `/gallery`, `/contact` route implementation (Features 15/17/18).
- No cart/checkout/order/payment/stock/customer account flows.
- No customer personalization, dynamic advertising, real-time promotions, or "open now" logic.
- No metadata/OG work beyond existing page metadata (Feature 19).
- No map embed or third-party API.
- No new dependencies, no browser E2E framework.

## 7. How to verify

Exact command (focused):

```powershell
pnpm exec vitest run tests/public-homepage.test.tsx tests/site-layout.test.tsx
```

Full gate (required before claiming done):

```powershell
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` = `vitest run`, then `pnpm run lint`, then `pnpm run typecheck`, then `pnpm run build`.)

Manual browser checklist (owner):

- Open `/` signed out on mobile (360px), tablet, and desktop: hero, announcement, featured items, and intro render cleanly with no horizontal overflow.
- Confirm content matches `/admin/homepage` values (headline, subheadline, CTAs, announcement, featured selection/order, intro, visibility/order).
- Confirm hidden sections disappear and empty optional fields do not leave broken gaps/images.
- Confirm featured unavailable item shows "Unavailable" label and there is no order/cart action.
- Click primary/secondary/announcement links: internal links navigate in-site; external `https://` links open safely.
- Confirm featured/menu navigation does not lead to a broken placeholder route (only implemented routes linked).
- Keyboard check: skip link works, hero CTA buttons/links have visible focus, tab order is sensible.
- Confirm admin pages (`/admin/homepage`) still save and `/` updates after save/revalidation.

## 8. Status

`verified`

## 9. Verification record

- `pnpm exec vitest run tests/public-homepage.test.tsx tests/site-layout.test.tsx` → exit 0 (2 files, 15 tests passed).
- `pnpm run verify` → exit 0 (`vitest run`: 44 files / 311 tests passed; `eslint`: 0 errors, 13 warnings, all pre-existing; `tsc --noEmit`: clean; `next build`: success).
- Manual browser smoke checklist: not run by agent (owner to perform).
