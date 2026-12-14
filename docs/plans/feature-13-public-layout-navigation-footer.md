# Feature 13 — Public website layout, navigation, and footer

Status: `verified`

## 1. Goal

- **Visitor (public):** sees a consistent, responsive public shell on every public page (`/`, `/about`, and future public pages): a header with the CMS-managed site name/logo and navigation to implemented public pages, a mobile-friendly menu, a main content area with accessible landmarks/skip link, and a footer with CMS-managed contact/social/opening-hours snippets.
- **Admin:** no new admin UI. Admins manage the values shown by this shell through existing Features 6 (site identity/settings) and 12 (contact/location/hours).

## 2. Files

### Validation
- None. No new form/input boundary. This feature reads existing validated CMS records only.

### Model
- `models/site-settings.ts` — **reuse only** (no schema/logic change). Use existing `getPublicSiteSettings()` public-safe read.
- `models/shop-contact.ts` — **reuse only** (no schema/logic change). Use existing `getPublicShopContact()` public-safe read.
- `models/media.ts` / `lib/media.ts` — **reuse/check only**; no new media behavior.

### Action
- None. No mutations.

### Pages/Components
- `app/(site)/layout.tsx` — **modify**. Keep `export const dynamic = "force-dynamic"`. Fetch `getPublicSiteSettings()` and `getPublicShopContact()` in parallel. Render skip link, `SiteHeader`, page `<main id="main-content">`, and `SiteFooter`. Remove the current inline header/footer and the header "Admin sign in" control from the public shell (replace with a small discreet footer utility link to `/login` labeled "Admin", so no admin control/data appears in primary nav).
- `components/site/site-header.tsx` — **new** (Server Component). Receives public site settings + nav items. Renders site name/logo (`next/image`, existing `/media/[filename]` route, safe alt fallback), desktop nav links, and the `MobileNav` client island. Uses semantic `<header>`/`<nav>` landmarks and visible focus styles.
- `components/site/mobile-nav.tsx` — **new** (`"use client"`). Small accessible mobile menu toggle (button with `aria-expanded`/`aria-controls`, Escape closes, link click closes). No new package; no shadcn Sheet generation.
- `components/site/site-footer.tsx` — **new** (Server Component). Receives public site settings + public shop contact. Renders site name/tagline, contact snippets (phone/email/address only when present; mailto/tel links), social links (only configured URLs; external links `target="_blank"` + `rel="noreferrer noopener"`), compact opening-hours snippet (day + open/close/Closed, timezone label), optional temporary notice when enabled, copyright line, and discreet "Admin" utility link. No internal IDs/timestamps/secrets.
- `components/site/public-nav.ts` — **new**. Small typed constant for public nav entries (`label`, `href`, `enabled`). **Enabled now (implemented routes only):** Home `/`, About `/about`. **Defined but not enabled until their route features land:** Menu `/menu` (Feature 15), Gallery `/gallery` (Feature 17), Contact `/contact` (Feature 18). This satisfies "do not show broken placeholder routes" while keeping the single extension point required by the spec.
- `app/globals.css` — **modify only if needed**. Keep existing tokens/fonts. Add only minimal shared public-shell utilities if Tailwind classes are insufficient (e.g. skip-link visually-hidden/focus style) ; no redesign, no new color system.
- `app/layout.tsx` — **no functional change expected**. Root layout remains owner of `<html>/<body>` and fonts.

### Tests
- `tests/site-layout.test.tsx` — **new**. Vitest + React Testing Library component/source tests for the public shell.

### Database
- None. No Prisma schema change. No migration.

## 3. Security and authorization

- **No protected entry points added.** This feature adds/changes only public layout/components.
- **No auth/session/JWT/Argon2 changes.** No `requireAdmin()`, no cookie/token/session logic, no login/logout changes.
- **Data exposure:** footer/header use only existing public-safe model reads (`getPublicSiteSettings`, `getPublicShopContact`). Do not pass admin records, timestamps, IDs (except already-public media refs already exposed by existing public settings), secrets, password hashes, JWTs, or session data into client components.
- **Input validation:** no new untrusted input. No form actions, no route handlers, no query-param parsing.
- **External links:** social/map links render only values already server-validated by Feature 12 Zod schema; render with `rel="noreferrer noopener"` and `target="_blank"`. Phone/email use `tel:`/`mailto:` only from stored values.
- **XSS:** render plain text only (React escaping). No `dangerouslySetInnerHTML`. No user-controlled URLs beyond validated http/https/mailto/tel schemes already constrained.
- **Admin boundary:** no admin controls/data in primary public nav. The only admin-related element is a discreet footer text link to `/login` (route navigation only).

## 4. Vitest cases

Concrete cases in `tests/site-layout.test.tsx`:

1. **Happy path (header):** renders site name and Home/About nav links from public settings/nav config; logo image renders when `logoMedia` exists (uses `/media/...` path and alt fallback).
2. **Happy path (footer contact/social/hours):** renders phone/email/address, configured social links, opening-hours rows (including a `Closed` day), timezone label, and temporary notice when enabled/present.
3. **Empty/missing optional content:** when phone/email/address/socials/notice are empty and logo missing, layout renders without crashing; no empty social links; no notice block; site-name fallback still renders.
4. **No broken placeholder routes:** rendered nav contains only implemented routes (`/`, `/about`) and does **not** render Menu/Gallery/Contact links until enabled.
5. **No admin-data leakage / no admin controls in primary nav:** rendered public shell does not contain admin-only labels/data (`passwordHash`, `JWT_SECRET`, `sessionId`, `Dashboard`, `Sign out` form action in header nav); primary nav has no `/admin` link. (Footer may contain a single discreet `/login` utility link only.)
6. **Mobile nav accessibility:** toggle button has accessible name and `aria-expanded`/`aria-controls`; clicking opens/closes nav; Escape closes (keyboard behavior).
7. **Safe external link attributes:** external social/map links include `rel="noreferrer noopener"`; internal links are normal Next/anchor links.
8. **Layout source/structure guard:** `app/(site)/layout.tsx` keeps `force-dynamic`, contains skip-link target (`main-content`/skip link), and renders header/footer components (source assertion).

Mock `@/models/site-settings` and `@/models/shop-contact` for component/page rendering tests; do not hit a real DB.

## 5. Needs approval

- **New packages:** none. (`motion`/`lucide-react` already installed; no shadcn Sheet generation.)
- **Database/schema/migration changes:** none.
- **New folders/files:** `components/site/` (new folder for public-site components; consistent with existing `components/admin/` and `components/ui/`), `components/site/public-nav.ts`, `components/site/site-header.tsx`, `components/site/mobile-nav.tsx`, `components/site/site-footer.tsx`, `tests/site-layout.test.tsx`, `docs/plans/feature-13-public-layout-navigation-footer.md`.
- **External services:** none.
- **Intentional spec reconciliation (needs confirmation):** Feature 13 text lists Home/Menu/About/Gallery/Contact nav links, but rule also requires no broken placeholder routes. Plan renders only implemented routes now (Home/About) and keeps Menu/Gallery/Contact as disabled-in-config entries until Features 15/17/18 add real routes. Please confirm this interpretation.

## 6. Out of scope

- No new public pages/content sections (`/menu`, `/gallery`, `/contact`, homepage/about redesign beyond inheriting the shell) — Features 14-18.
- No admin navigation/layout changes.
- No cart/ordering/customer accounts/search.
- No metadata/social-sharing changes (Feature 19).
- No CMS schema/content model changes.
- No map embed/third-party map API.
- No "open now" calculation.
- No animation framework additions beyond existing dependencies; no decorative animation required for this shell (can be added later under ui-design pass).
- No brand redesign/token overhaul beyond minimal skip-link/layout utility if required.

## 7. How to verify

Exact command (one-shot, no watch):

```powershell
pnpm run verify
```

(`pnpm run verify` runs `pnpm run test` = `vitest run`, then `pnpm run lint`, then `pnpm run typecheck`, then `pnpm run build`.)

Focused test run during development:

```powershell
pnpm exec vitest run tests/site-layout.test.tsx
```

Manual browser checklist (owner):
- Open `/` and `/about` on mobile (360px), tablet, and desktop widths: header/footer present, no horizontal overflow.
- Confirm logo/site name comes from Site Settings; change settings and refresh to confirm update.
- Confirm footer shows saved contact/social/opening-hours/temporary notice; empty optional fields are hidden cleanly.
- Keyboard: use Skip link to jump to main content; tab through header/footer links with visible focus; open/close mobile menu by button and Escape.
- Confirm nav only shows implemented pages (Home/About) and no broken Menu/Gallery/Contact links.
- Confirm no admin dashboard data/controls appear in public header/footer (only a discreet Admin login link is acceptable if approved).
- Confirm `/admin`, `/login`, and public pages still behave as before.

## 8. Status

`awaiting approval`
