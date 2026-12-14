# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage, styled public UI), public `/about` (CMS-driven About/story page, Feature 16 polish/CTA/metadata), public `/menu` (CMS-driven menu/category browsing, Feature 15), shared public layout/nav/footer (Feature 13; Home/About/Menu enabled; Gallery/Contact nav entries deferred until Features 17/18), light/dark theme toggle on public header (warm brown dark mode, default system), `/login`, protected `/admin` shell/dashboard, protected `/admin/media`, `/admin/settings`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about`, `/admin/gallery`, `/admin/contact`. Secure login/logout, one-time admin seed. CMS content beyond these slices remains roadmap only.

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
- Public layout/nav/footer (Feature 13): `app/(site)/layout.tsx` is a server shell (`force-dynamic`) that reads `getPublicSiteSettings()` + `getPublicShopContact()` in parallel and renders skip link, `SiteHeader`, `main#main-content`, `SiteFooter`. Public nav is config-driven (`components/site/public-nav.ts`); enabled routes now Home `/`, About `/about`, Menu `/menu` (Feature 15); Gallery/Contact remain disabled until Features 17/18. Footer shows public-safe contact/social/hours/notice only; external social links use `rel="noreferrer noopener"`; discreet `/login` utility link only. No auth/session/JWT/Argon2/DB changes.
- Public menu (Feature 15): `models/category.ts#getPublicMenuCategories()` returns active categories only with visible/non-archived menu items only (server-side query filters + explicit public `select`; no timestamps/admin-only flags/secrets). `app/(site)/menu/page.tsx` is read-only server page with anchor category nav (`components/site/menu-category-nav.tsx`, client, IntersectionObserver + Motion `layoutId` sliding indicator, reduced-motion fallback). Active categories with no eligible items are hidden from public sections; unavailable visible items show "Unavailable" label; no cart/order controls.
- Public about (Feature 16): `app/(site)/about/page.tsx` is a read-only server page using `getPublicAboutContent()` + `getPublicSiteSettings()`; renders CMS title/intro/hero/ordered sections/mission-values with safe plain text (no `dangerouslySetInnerHTML`), meaningful image alt fallbacks, and a clear "View the menu" CTA to `/menu`. `generateMetadata()` derives title/description from CMS/settings (no Feature 19 admin metadata controls). No auth/model/action/schema changes.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 16): **exit 0** — 46 files / 321 tests passed, lint exit 0 (0 errors, 13 warnings, all pre-existing), typecheck clean, production build passed.
- Focused tests run by agent this session: `pnpm exec vitest run tests/public-about-page.test.tsx tests/site-layout.test.tsx tests/about-model.test.ts tests/about-actions.test.ts tests/admin-about-page.test.tsx` → exit 0 (5 files / 27 tests).
- Owner-reported checks: none this session. No manual browser checklist reported for Feature 16 (or prior un-smoked areas).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 12, 13, 14, public UI visual pass, dark mode, 15, and 16 plans in chat.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-15 + public UI visual pass + dark mode are committed (latest confirmed commit: `ee2945c feat(menu): add public menu and category browsing`). Feature 16 is currently uncommitted.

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
- `feature-14-public-homepage: approved → verified` (`docs/plans/feature-14-public-homepage.md`; committed in `530d7da`).
- `public-ui-visual-pass: approved → verified` (`docs/plans/public-ui-visual-pass.md`; committed in `530d7da`).
- `feature-15-public-menu-category-browsing: approved → verified` (`docs/plans/feature-15-public-menu-category-browsing.md`; committed as `ee2945c`).
- `feature-16-public-about-story-page: approved → verified` (`docs/plans/feature-16-public-about-story-page.md`; implemented/verified; uncommitted).

## Current task / latest handoff
- Status: Feature 16 (public about/story page) is implemented and verified by agent-run checks; **not committed**. Feature 15 is committed (`ee2945c`).
- Feature 16: updated `app/(site)/about/page.tsx` (read-only public CMS page) to add a clear "View the menu" CTA to `/menu` and simple CMS/settings-derived `generateMetadata()` (title/description fallback, no Feature 19 admin metadata controls). Kept safe plain-text rendering, ordered sections, empty-block hiding, and meaningful image alt fallbacks. Extended `tests/public-about-page.test.tsx` for CTA, XSS/plain-text safety, empty fallback, section order/alt-src behavior, and no admin/private-data leakage.
- Modified tracked paths (current uncommitted worktree): `app/(site)/about/page.tsx`, `tests/public-about-page.test.tsx`.
- New/untracked paths (current uncommitted worktree): `docs/plans/feature-16-public-about-story-page.md`.
- Checks I ran this session (latest): `pnpm exec vitest run tests/public-about-page.test.tsx tests/site-layout.test.tsx tests/about-model.test.ts tests/about-actions.test.ts tests/admin-about-page.test.tsx` → exit 0 (5 files / 27 tests). Full `pnpm run verify` → exit 0 (46 files / 321 tests; lint 0 errors/13 warnings; typecheck clean; build passed).
- Owner-reported checks (not commands I ran): none this session. No manual browser smoke reported for Feature 16 `/about` (or prior un-smoked areas).
- Blockers / known issues:
  - Feature 16 changes are uncommitted (dirty worktree).
  - Manual browser smoke not reported for `/about` (CTA to `/menu`, responsive layout, CMS content/order, empty-block hiding, image alt/loading, keyboard focus) and prior un-smoked areas (`/menu`, `/`, theme toggle, admin gallery/contact).
  - Public gallery/contact pages still missing (Features 17/18); nav links remain disabled by design.
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Favicon media reference stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: owner manual browser smoke for `/about` (CTA, content/order, empty states, responsive/keyboard). After acceptance, commit Feature 16. Then plan/implement next roadmap feature via `/architect` (Feature 17 depends on 11/13; Feature 18 on 12/13). Run `/review` before/with commits as desired.
