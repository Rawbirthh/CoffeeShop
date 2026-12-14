# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage, minimal functional design), public `/about` (CMS-driven About/story page, minimal functional design), `/login`, protected `/admin` shell/dashboard, protected `/admin/media`, `/admin/settings`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about` (Feature 10 implemented/verified). Secure login/logout, one-time admin seed. CMS content beyond these slices remains roadmap only.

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
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 10 implementation, this session): **exit 0** — 34 files / 233 tests passed, lint exit 0 (0 errors, 11 pre-existing warnings), typecheck clean, production build passed (routes include `/about` and `/admin/about`).
- Targeted Feature 10 tests (agent ran): `pnpm exec vitest run tests/about-validation.test.ts tests/about-model.test.ts tests/about-actions.test.ts tests/admin-about-page.test.tsx tests/public-about-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx` → exit 0 (7 files / 33 tests).
- DB migration: `prisma/migrations/20261214123144_add_about_content/migration.sql` created; `pnpm exec prisma migrate deploy` applied it successfully to local DB (agent ran). `pnpm exec prisma generate` ran earlier (exit 0).
- Owner-reported checks: none this session (manual browser checklist not reported).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 10 plan in chat and asked to implement it.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-9 are committed (latest confirmed commit before this work: `ae3c9c6 feat(homepage): add admin homepage content management`). Feature 10 code is currently uncommitted.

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
- `feature-10-about-story-content-management: approved → verified` (`docs/plans/feature-10-about-story-content-management.md`; code implemented this session; migration applied; full gate green).

## Current task / latest handoff
- Status: Feature 10 (About/story page content management) implemented and verified by agent-run checks; migration applied locally.
- Feature 10 adds: admin `/admin/about` editor for page title/intro/hero image, mission/values blocks, and ordered story sections (add/edit/remove/reorder, max 8, optional images); protected save action with Zod + media existence checks; public CMS-driven `/about` page (minimal functional render, plain text, empty optional blocks hidden); About image reference counting in media delete protection.
- Modified tracked paths (git status): `components/admin/admin-nav-items.ts`, `models/media.ts`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`, `tests/media-model.test.ts`.
- New/untracked paths (git status): `actions/about.ts`, `app/(site)/about/`, `app/admin/about/`, `components/admin/about-form.tsx`, `docs/plans/feature-10-about-story-content-management.md`, `models/about.ts`, `prisma/migrations/20261214123144_add_about_content/`, `tests/about-actions.test.ts`, `tests/about-model.test.ts`, `tests/about-validation.test.ts`, `tests/admin-about-page.test.tsx`, `tests/public-about-page.test.tsx`, `validations/about.ts`.
- Checks I ran this session:
  - `pnpm exec prisma generate` → exit 0.
  - Targeted Vitest (Feature 10 files) → exit 0 (7 files / 33 tests).
  - `pnpm run verify` (full gate) → failed once on typecheck (`models/about.ts` readonly `orderBy` select typing) then fixed and reran.
  - Final `pnpm run verify` → exit 0 (34 files / 233 tests; lint 0 errors/11 warnings; typecheck clean; build passed).
  - `pnpm exec prisma migrate dev --create-only --name add_about_content` → migration SQL created (`20261214123144_add_about_content`).
  - `pnpm exec prisma migrate deploy` → migration applied successfully.
  - `pnpm exec prisma migrate status` confirmed pending before deploy; deploy applied it.
- Owner-reported checks (not commands I ran): none this session. Manual browser checklist for Feature 10 not reported.
- Blockers / known issues:
  - Feature 10 code is uncommitted (dirty worktree). Features 1-9 are committed.
  - Manual browser smoke for Feature 10 not reported by owner. Prior manual smoke for Features 6/7/8 was not explicitly re-reported in this handoff.
  - Public site UI/design/layout/animation is not final (minimal functional styling; Features 13–18/19/21 polish).
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Favicon media reference stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: run `/review` for Feature 10 (schema/content-surface change), then do owner manual browser checklist for `/admin/about` and `/about`; after acceptance commit Feature 10. Next roadmap feature is Feature 11 (gallery management) via `/architect`.