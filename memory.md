# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage, minimal functional design), public `/about` (CMS-driven About/story page, minimal functional design), `/login`, protected `/admin` shell/dashboard, protected `/admin/media`, `/admin/settings`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about`, `/admin/gallery` (Feature 11 implemented/verified). Secure login/logout, one-time admin seed. CMS content beyond these slices remains roadmap only.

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
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 11 implementation, this session): **exit 0** — 38 files / 272 tests passed, lint exit 0 (0 errors, 12 warnings: 11 pre-existing + 1 same-pattern `@next/next/no-img-element` warning from new `tests/admin-gallery-page.test.tsx` mock), typecheck clean, production build passed (route includes `/admin/gallery`).
- Targeted Feature 11 tests (agent ran): `pnpm exec vitest run tests/gallery-validation.test.ts tests/gallery-model.test.ts tests/gallery-actions.test.ts tests/admin-gallery-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx` → exit 0 (6 files / 49 tests).
- DB migration: `prisma/migrations/20261214125214_add_gallery_entries/migration.sql` created (create-only) and applied via `pnpm exec prisma migrate deploy` to local DB (agent ran). `pnpm exec prisma validate` and `pnpm exec prisma generate` passed.
- Owner-reported checks: none this session (manual browser checklist not reported).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 11 plan (`docs/plans/feature-11-gallery-management.md`) in chat and asked to implement it.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-10 are committed (latest confirmed commit: `3e3a776 feat(about): add about page content management`). Feature 11 code is currently uncommitted.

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
- `feature-11-gallery-management: approved → verified` (`docs/plans/feature-11-gallery-management.md`; code implemented this session; migration applied; full gate green).

## Current task / latest handoff
- Status: Feature 11 (Gallery management) implemented and verified by agent-run checks; migration applied locally.
- Feature 11 adds: protected admin `/admin/gallery` for add/edit/remove gallery entries (image from Media Library, required alt text, optional caption, visibility, display order) with hide/show and reorder; admin-only Server Actions with Zod + media existence checks; `GalleryEntry` schema/migration; media reference counting includes gallery refs; nav item enabled.
- Modified tracked paths (git status): `components/admin/admin-nav-items.ts`, `models/media.ts`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`, `tests/media-model.test.ts`.
- New/untracked paths (git status): `actions/gallery.ts`, `app/admin/gallery/`, `components/admin/gallery-form.tsx`, `docs/plans/feature-11-gallery-management.md`, `models/gallery.ts`, `prisma/migrations/20261214125214_add_gallery_entries/`, `tests/admin-gallery-page.test.tsx`, `tests/gallery-actions.test.ts`, `tests/gallery-model.test.ts`, `tests/gallery-validation.test.ts`, `validations/gallery.ts`.
- Checks I ran this session:
  - `pnpm exec prisma validate` → exit 0.
  - `pnpm exec prisma generate` → exit 0.
  - `pnpm exec prisma migrate dev --create-only --name add_gallery_entries` → migration SQL created (`20261214125214_add_gallery_entries`).
  - `pnpm exec prisma migrate deploy` → migration applied successfully.
  - Targeted Vitest: `pnpm exec vitest run tests/gallery-validation.test.ts tests/gallery-model.test.ts tests/gallery-actions.test.ts tests/admin-gallery-page.test.tsx tests/media-model.test.ts tests/admin-shell.test.tsx` → exit 0 (6 files / 49 tests).
  - Full `pnpm run verify` → exit 0 (38 files / 272 tests; lint 0 errors/12 warnings; typecheck clean; build passed).
- Owner-reported checks (not commands I ran): none this session. Manual browser checklist for Feature 11 not reported.
- Blockers / known issues:
  - Feature 11 code is uncommitted (dirty worktree). Features 1-10 are committed.
  - Manual browser smoke for Feature 11 not reported by owner. Prior manual smoke for earlier features not explicitly re-reported in this handoff.
  - Public site UI/design/layout/animation is not final (minimal functional styling; Features 13–18/19/21 polish).
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Favicon media reference stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: run `/review` for Feature 11 (schema/content-surface change), then do owner manual browser checklist for `/admin/gallery` and media reference blocking; after acceptance commit Feature 11. Next roadmap feature is Feature 12 (shop contact/location/opening-hours management) via `/architect`.
