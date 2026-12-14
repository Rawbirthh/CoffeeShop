# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage, styled public UI), public `/about` (CMS-driven About/story page, styled public UI), shared public layout/nav/footer (Feature 13: CMS-driven header/footer, skip link, mobile nav; only Home/About links enabled; Menu/Gallery/Contact nav entries deferred until Features 15/17/18), light/dark theme toggle on public header (warm brown dark mode, default system), `/login`, protected `/admin` shell/dashboard, protected `/admin/media`, `/admin/settings`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about`, `/admin/gallery`, `/admin/contact`. Secure login/logout, one-time admin seed. CMS content beyond these slices remains roadmap only.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry, and `iat` (via `maxTokenAge` = 8h). Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be ≥32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here. `.env.example` placeholder is deliberately short so the guard fails closed if it is not replaced.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- A new login creates the session first, then revokes that user's other active sessions and deletes globally expired session rows (safe against create/sign failure; stale rows bounded). Trade-off: a second sign-in ends the first.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only. `lib/session.ts` exports `assertSameOrigin(request)` for future mutating Route Handlers (fails closed on missing/malformed/cross-site Origin; host-only comparison like Next.js); no mutating production Route Handler uses it yet.
- Generic login errors. Login throttle is in-memory 5 failures / 15 min **per email**; the key excludes `x-forwarded-for` (spoofable) and expired keys are pruned. Single-process only; a shared-store limiter needs explicit approval. Trade-off: repeated failures can lock one account for the window.
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale. No permissive `allowedOrigins` / CORS `*`.
- Media uploads (Feature 5): admin-only actions; Zod + 5 MB limit; real type detected by magic bytes (JPEG/PNG/WebP only), not browser MIME/extension; opaque UUID filenames; path-traversal guard; private storage in `storage/uploads/media/` (outside `public/`); metadata in `Media` table. GET `/media/[filename]` is public read-only, serves only validated filename + existing DB record with nosniff/immutable cache (no listing/admin metadata). Delete blocked when `countMediaReferences(id) > 0`.
- Site settings (Feature 6): singleton `SiteSettings` row (id=1) stores site name/tagline/optional logo+favicon media FKs (`onDelete: SetNull`) and optional strict-hex brand colors. Admin-only save action validates with Zod and confirms media IDs exist. Public-safe reader exposes only name/tagline/colors + safe logo/favicon filename/alt refs; no internal timestamps/secrets. Public `(site)` layout/home use settings with safe defaults.
- Menu categories (Feature 7): `MenuCategory` stores admin-managed name, unique slug, optional description, optional image media ref (`onDelete: SetNull`), `isActive`, `displayOrder`. Admin-only actions validate with Zod, confirm image exists, map unique conflicts to safe field errors, and revalidate `/admin/categories` (+ `/menu` future-safe on save/toggle). No hard-delete action; activate/deactivate only. `countMenuItemsForCategory()` is real (counts `MenuItem` rows).
- Menu items (Feature 8): `MenuItem` stores name, unique slug, short/long description, `price Decimal(10,2)`, configured `currency` constant (`USD` default; confirm before real data), required `categoryId` (`Restrict`), optional image media ref (`SetNull`), `isVisible`, `isAvailable`, `isFeatured`, `isArchived`, `displayOrder`. Admin-only actions validate with Zod, verify category/image existence server-side, reject inactive category for new assignment, map unique/DB errors safely, revalidate `/admin/menu-items`, `/menu`, `/`. Archive sets `isArchived=true,isVisible=false`; unarchive restores active-but-hidden (`isArchived=false,isVisible=false`). No hard delete. No auth/session/JWT/Argon2 changes.
- Homepage content (Feature 9): singleton `HomepageContent` (id=1) + ordered `HomepageFeaturedItem` join rows (max 12, deduped). Admin-only save validates with Zod, allows only relative `/...` or `https://` links, verifies hero/intro media IDs exist, verifies featured items are eligible server-side (`isVisible`, not archived, category active). Public homepage read re-filters featured items to eligible records only; unavailable visible items may show "Unavailable" label. Revalidates `/` and `/admin/homepage`. `countMediaReferences()` counts homepage hero/intro image refs.
- About content (Feature 10): singleton `AboutContent` (id=1) + ordered `AboutSection` rows (max 8). Admin-only save validates with Zod, verifies hero/section media IDs exist, replaces sections atomically in a transaction (add/edit/remove/reorder). Public `/about` read returns safe fields/media refs only and renders plain text (no `dangerouslySetInnerHTML`); empty optional blocks hidden. Revalidates `/about` and `/admin/about`. `countMediaReferences()` counts About hero + section image refs.
- Gallery management (Feature 11): `GalleryEntry` stores required image ref (`onDelete: Restrict`), required alt text, optional caption, `isVisible`, `displayOrder`. Admin-only actions (`saveGalleryEntry`, `toggleGalleryEntryVisible`, `reorderGalleryEntry`, `removeGalleryEntry`) validate with Zod and verify media exists on save. Removing a gallery entry deletes only the gallery row (never deletes Media row/file). `countMediaReferences()` now includes gallery refs (defense-in-depth with DB Restrict). No public `/gallery` page yet (Feature 17).
- Contact/location/hours (Feature 12): singleton `ShopContact` (id=1) + 7 `OpeningHour` rows (unique per `shopContactId,dayOfWeek`, cascade). Admin-only `saveShopContact` validates with Zod (phone/email/URL formats+lengths, `https` social URLs, http/https map URL, supported IANA timezone with explicit `UTC` allowance because Node `supportedValuesOf` may omit `UTC`, explicit closed-day rule, `HH:mm` times, `close > open`, no overnight hours). Public-safe reader returns contact/hours/notice only (no internal timestamps); disabled/empty notice hidden. Revalidates `/admin/contact` and `/contact` (future-safe). No public `/contact` page yet (Feature 18). No auth/session/JWT/Argon2 changes.
- Public layout/nav/footer (Feature 13): `app/(site)/layout.tsx` is a server shell (`force-dynamic`) that reads `getPublicSiteSettings()` + `getPublicShopContact()` in parallel and renders skip link, `SiteHeader`, `main#main-content`, `SiteFooter`. Public nav is config-driven (`components/site/public-nav.ts`); only implemented routes enabled now (Home `/`, About `/about`); Menu/Gallery/Contact remain disabled until Features 15/17/18 to avoid broken links. Footer shows public-safe contact/social/hours/notice only; external social links use `rel="noreferrer noopener"`; discreet `/login` utility link only (no admin controls/data in primary nav). No auth/session/JWT/Argon2/DB changes.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 14 + public UI visual pass + dark mode + hover tweak): **exit 0** — 45 files / 312 tests passed, lint exit 0 (0 errors, 13 warnings, all pre-existing), typecheck clean, production build passed.
- Focused tests run by agent this session: `pnpm exec vitest run tests/public-homepage.test.tsx tests/site-layout.test.tsx` → exit 0 (2 files / 15 tests). `pnpm exec vitest run tests/public-homepage.test.tsx tests/public-about-page.test.tsx tests/site-layout.test.tsx` → exit 0 (3 files / 17 tests). `pnpm exec vitest run tests/theme-toggle.test.tsx tests/site-layout.test.tsx` → exit 0 (2 files / 9 tests).
- Previous recorded gates: Feature 13 full gate exit 0 (43 files / 304 tests); Feature 12 full gate exit 0 (42 files / 296 tests).
- Owner-reported checks: none this session. No manual browser checklist reported for Features 11, 12, 13, 14, visual pass, or dark mode.
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 12, Feature 13, and Feature 14 plans in chat. Owner explicitly approved the public UI visual pass plan and dark-mode work (including `next-themes` install) in chat.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-13 are committed (latest confirmed commit: `81ec957 feat(site): add public layout navigation and footer`). Feature 14, public UI visual pass, and dark-mode changes are currently uncommitted.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; committed).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed).
- `feature-3-admin-authorization-session-security: approved → verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; committed).
- `feature-4-admin-shell-dashboard: approved → verified` (`docs/plans/feature-4-admin-shell-dashboard.md`; committed). Plan file header still says `approved` but contains section 9 verification record — status inconsistency not reconciled.
- `feature-5-media-library: approved → verified` (`docs/plans/feature-5-media-library.md`; committed).
- `feature-6-site-identity-global-settings: approved → verified` (`docs/plans/feature-6-site-identity-global-settings.md`; committed).
- `feature-7-menu-category-management: approved → verified` (`docs/plans/feature-7-menu-category-management.md`; committed).
- `feature-8-menu-item-management: approved → verified` (`docs/plans/feature-8-menu-item-management.md`; committed).
- `feature-9-homepage-content-management: approved → verified` (`docs/plans/feature-9-homepage-content-management.md`; committed as `ae3c9c6`).
- `feature-10-about-story-content-management: approved → verified` (`docs/plans/feature-10-about-story-content-management.md`; committed as `3e3a776`).
- `feature-11-gallery-management: approved → verified` (`docs/plans/feature-11-gallery-management.md`; committed as `8f51d70`).
- `feature-12-contact-location-hours: approved → verified` (`docs/plans/feature-12-contact-location-hours.md`; committed as `54423ab`).
- `feature-13-public-layout-navigation-footer: approved → verified` (`docs/plans/feature-13-public-layout-navigation-footer.md`; committed as `81ec957`).
- `feature-14-public-homepage: approved → verified` (`docs/plans/feature-14-public-homepage.md`; implemented/verified; uncommitted).
- `public-ui-visual-pass: approved → verified` (`docs/plans/public-ui-visual-pass.md`; owner-approved design/implementation in chat; uncommitted).

## Current task / latest handoff
- Status: Feature 14 + public UI visual pass + dark mode are implemented and verified by agent-run checks; **not committed**. Features 1-13 are committed.
- Feature 14: polished CMS-driven public homepage (`app/(site)/page.tsx`) with safe CTA/link handling, section order/visibility, featured-item eligibility via existing public-safe read, no broken placeholder routes, and new `tests/public-homepage.test.tsx`.
- Public UI visual pass (owner-approved design): applied CoffeeShop token palette in `app/globals.css` (`paper #FAF8F4`, `ink #1F1B17`, `espresso #5B3A2E`, `moss #6E7A5A`, `line #D9D2C8`), Fraunces headings + Geist Sans body in `app/layout.tsx`, calm styled public shell/header/footer/mobile nav, homepage/about visual refresh, `components/site/reveal.tsx` (Motion reveal; reduced-motion-safe), gentle hover movement/zoom on cards/buttons. Sliding menu-category highlight deferred to Feature 15.
- Dark mode (owner-approved, `next-themes` installed): warm brown dark tokens in `app/globals.css` (not pure black), `components/site/theme-provider.tsx` (`class`, default `system`), root layout wrapped with provider + `suppressHydrationWarning`, public header `components/site/theme-toggle.tsx` toggle, `tests/theme-toggle.test.tsx`. Admin not redesigned but inherits theme tokens.
- Modified tracked paths (current uncommitted worktree): `app/(site)/about/page.tsx`, `app/(site)/page.tsx`, `app/globals.css`, `app/layout.tsx`, `components/site/mobile-nav.tsx`, `components/site/site-footer.tsx`, `components/site/site-header.tsx`, `package.json`, `pnpm-lock.yaml`, `tests/public-about-page.test.tsx`, `tests/setup.ts`.
- New/untracked paths (current uncommitted worktree): `components/site/reveal.tsx`, `components/site/theme-provider.tsx`, `components/site/theme-toggle.tsx`, `docs/plans/feature-14-public-homepage.md`, `docs/plans/public-ui-visual-pass.md`, `tests/public-homepage.test.tsx`, `tests/theme-toggle.test.tsx`.
- Checks I ran this session (latest): focused public tests exit 0 (3 files / 17 tests for homepage/about/layout) and theme-toggle smoke exit 0 (2 files / 9 tests including layout). Full `pnpm run verify` → exit 0 (45 files / 312 tests; lint 0 errors/13 warnings; typecheck clean; build passed).
- Owner-reported checks (not commands I ran): none this session. No manual browser smoke reported for Features 11–14, visual pass, or dark mode.
- Blockers / known issues:
  - Feature 14 + visual pass + dark mode changes are uncommitted (dirty worktree).
  - Manual browser smoke not reported (especially `/`, `/about`, mobile nav/skip link/footer, theme toggle persistence/system mode, reduced-motion behavior, and prior `/admin/gallery` + `/admin/contact`).
  - Public menu/gallery/contact pages still missing (Features 15/17/18); nav links remain disabled by design.
  - Sliding menu-category highlight is deferred to Feature 15.
  - `components/site/homepage-hero.tsx` not created (hero reveal handled directly in `app/(site)/page.tsx` via `Reveal`).
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Favicon media reference stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: owner manual browser smoke for `/`, `/about` (desktop/mobile), theme toggle/light/dark/system behavior, hover/motion/reduced-motion, and prior `/admin/gallery` + `/admin/contact`. After acceptance, commit the current uncommitted work. Then plan/implement next roadmap feature via `/architect` (Feature 15 depends on 7/8/13 and should include menu-category sliding highlight). Run `/review` before/with commits as desired.
