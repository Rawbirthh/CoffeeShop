# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage, minimal functional design), public `/about` (CMS-driven About/story page, minimal functional design), `/login`, protected `/admin` shell/dashboard, protected `/admin/media`, `/admin/settings`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about`, `/admin/gallery`, `/admin/contact` (Features 11-12 implemented/verified). Secure login/logout, one-time admin seed. CMS content beyond these slices remains roadmap only.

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
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 12 implementation, this session): **exit 0** — 42 files / 296 tests passed, lint exit 0 (0 errors, 12 pre-existing warnings), typecheck clean, production build passed (route includes `/admin/contact`).
- Targeted Feature 12 tests (agent ran): `pnpm exec vitest run tests/shop-contact-validation.test.ts tests/shop-contact-actions.test.ts tests/shop-contact-model.test.ts tests/admin-contact-page.test.tsx tests/admin-shell.test.tsx` → exit 0 (5 files / 33 tests). After a small UI-only opening-hours layout tweak (owner requested easier navigation), same targeted set rerun → exit 0; `pnpm run lint` and `pnpm run typecheck` rerun → exit 0/clean.
- DB migrations: Feature 11 `20261214125214_add_gallery_entries` and Feature 12 `20261214131418_add_shop_contact` created (create-only) and applied locally via `pnpm exec prisma migrate deploy` (agent ran). `pnpm exec prisma validate` and `pnpm exec prisma generate` passed.
- Owner-reported checks: none this session (manual browser checklist not reported for Feature 11 or 12).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 12 plan (`docs/plans/feature-12-contact-location-hours.md`) in chat and asked to implement it.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-11 are committed (latest confirmed commit: `8f51d70 feat(gallery): add admin gallery management`). Feature 12 code is currently uncommitted.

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
- `feature-12-contact-location-hours: approved → verified` (`docs/plans/feature-12-contact-location-hours.md`; code implemented; migration applied; full gate green; uncommitted).

## Current task / latest handoff
- Status: Feature 12 (Shop contact, location, and opening-hours management) implemented and verified by agent-run checks; migration applied locally. Feature 11 was already committed (`8f51d70`); Feature 12 is the current uncommitted work.
- Feature 12 adds: protected admin `/admin/contact` for phone/email/address/map URL/social URLs, IANA timezone, 7-day opening hours (explicit closed days, HH:mm, close>open), optional temporary notice; plain-text preview in form; admin-only Zod-validated save action; `ShopContact` + `OpeningHour` schema/migration; public-safe contact reader for future Feature 18; nav item enabled. Small follow-up UI tweak applied at owner request: opening-hours rows made easier to navigate (clearer fieldset/layout) with targeted tests + lint/typecheck rerun.
- Modified tracked paths (current uncommitted worktree): `components/admin/admin-nav-items.ts`, `memory.md`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`.
- New/untracked paths (current uncommitted worktree): `actions/shop-contact.ts`, `app/admin/contact/`, `components/admin/shop-contact-form.tsx`, `docs/plans/feature-12-contact-location-hours.md`, `models/shop-contact.ts`, `prisma/migrations/20261214131418_add_shop_contact/`, `tests/admin-contact-page.test.tsx`, `tests/shop-contact-actions.test.ts`, `tests/shop-contact-model.test.ts`, `tests/shop-contact-validation.test.ts`, `validations/shop-contact.ts`.
- Checks I ran this session (Feature 12):
  - `pnpm exec prisma validate` → exit 0.
  - `pnpm exec prisma generate` → exit 0.
  - `pnpm exec prisma migrate dev --create-only --name add_shop_contact` → migration SQL created (`20261214131418_add_shop_contact`).
  - `pnpm exec prisma migrate deploy` → exit 0 (applied).
  - Targeted Vitest: `pnpm exec vitest run tests/shop-contact-validation.test.ts tests/shop-contact-actions.test.ts tests/shop-contact-model.test.ts tests/admin-contact-page.test.tsx tests/admin-shell.test.tsx` → exit 0 (5 files / 33 tests).
  - Full `pnpm run verify` → exit 0 (42 files / 296 tests; lint 0 errors/12 pre-existing warnings; typecheck clean; build passed).
  - After UI-only opening-hours tweak: same targeted Vitest → exit 0; `pnpm run lint` → exit 0 (same warnings); `pnpm run typecheck` → exit 0.
- Owner-reported checks (not commands I ran): none this session. No manual browser checklist reported for Feature 11 or 12.
- Blockers / known issues:
  - Feature 12 code is uncommitted (dirty worktree). Features 1-11 are committed.
  - Manual browser smoke for Feature 11 and Feature 12 not reported by owner.
  - Public site UI/design/layout/animation is not final (minimal functional styling; Features 13–18/19/21 polish).
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Favicon media reference stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: run `/review` for Feature 12 (schema/content-surface change), then do owner manual browser checklist for `/admin/gallery` and `/admin/contact`; after acceptance commit Feature 12. Next roadmap feature is Feature 13 (public website layout/navigation/footer) via `/architect`.
