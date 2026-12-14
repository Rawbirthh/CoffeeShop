# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` shell/dashboard, protected `/admin/media` library, protected `/admin/settings` site identity settings, protected `/admin/categories` menu-category workspace, protected `/admin/menu-items` menu-item workspace, secure login/logout, one-time admin seed. CMS content features beyond Media/Settings/Categories/Menu Items remain roadmap only.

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
- Site settings (Feature 6): singleton `SiteSettings` row (id=1) stores site name/tagline/optional logo+favicon media FKs (`onDelete: SetNull`) and optional strict-hex brand colors. Admin-only save action validates with Zod and confirms media IDs exist. Public-safe reader exposes only name/tagline/colors + safe logo/favicon filename/alt refs; no internal timestamps/secrets. Public `(site)` layout/home use settings with safe defaults. `countMediaReferences()` counts logo/favicon + category image + menu item image refs.
- Menu categories (Feature 7): `MenuCategory` stores admin-managed name, unique slug, optional description, optional image media ref (`onDelete: SetNull`), `isActive`, `displayOrder`. Admin-only actions validate with Zod, confirm image exists, map unique conflicts to safe field errors, and revalidate `/admin/categories` (+ `/menu` future-safe on save/toggle). No hard-delete action; activate/deactivate only. `countMediaReferences()` counts category image refs; `countMenuItemsForCategory()` is real (counts `MenuItem` rows) so referenced-category deletion rule is backed by data.
- Menu items (Feature 8): `MenuItem` stores name, unique slug, short/long description, `price Decimal(10,2)`, configured `currency` constant (`USD` default; confirm before real data), required `categoryId` (`Restrict`), optional image media ref (`SetNull`), `isVisible`, `isAvailable`, `isFeatured`, `isArchived`, `displayOrder`. Admin-only actions validate with Zod, verify category/image existence server-side, reject inactive category for new assignment, map unique/DB errors safely, revalidate `/admin/menu-items`, `/menu`, `/`. Archive sets `isArchived=true,isVisible=false`; unarchive restores active-but-hidden (`isArchived=false,isVisible=false`) so admin must explicitly Show. No hard delete. No auth/session/JWT/Argon2 changes.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 8 implementation, this session): **exit 0** — 25 files / 188 tests passed, lint exit 0 (0 errors, 11 warnings reported; pre-existing test warnings + 1 warning in new `tests/admin-menu-items-page.test.tsx` matching existing next/image mock pattern), typecheck clean, production build passed (routes include `/admin/menu-items`, `/admin/menu-items/[id]`, `/admin/menu-items/new` plus existing routes).
- `pnpm exec prisma migrate dev --name add_menu_items` exit 0 (migration `20261214080306_add_menu_items` applied to local MySQL `coffeeshop`) and `pnpm exec prisma generate` exit 0 this session.
- Post-Feature-8 follow-up (unarchive action/button): targeted checks only — `pnpm exec vitest run tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx` exit 0 (2 files / 20 tests); `pnpm run typecheck` exit 0; `pnpm run lint` exit 0 (same warnings). Full `pnpm run verify` was **not** rerun after this small follow-up.
- A feature is not `verified` unless its required automated tests exist and pass. Auth/session/authorization cases are covered by mocked-Prisma Vitest tests; no real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner approved the Feature 8 plan in chat and asked to implement it.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-7 are committed (git log confirms: `3c14d59`, `8a825ed`, `4cc892e`, `ec14d93`, `304c3d1`, `5454304` chore/CI, `43aae05` Feature 6, `7a6c33d` Feature 7). Not re-verified this session.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; committed as `3c14d59`).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed as `8a825ed`).
- `feature-3-admin-authorization-session-security: approved → verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; committed as `4cc892e`).
- `feature-4-admin-shell-dashboard: approved → verified` (`docs/plans/feature-4-admin-shell-dashboard.md`; committed as `ec14d93`). Plan file header still says `approved` but contains section 9 verification record — status inconsistency not reconciled.
- `feature-5-media-library: approved → verified` (`docs/plans/feature-5-media-library.md`; committed as `304c3d1`).
- `feature-6-site-identity-global-settings: approved → verified` (`docs/plans/feature-6-site-identity-global-settings.md`; committed as `43aae05`).
- `feature-7-menu-category-management: approved → verified` (`docs/plans/feature-7-menu-category-management.md`; committed as `7a6c33d`).
- `feature-8-menu-item-management: approved → verified` (`docs/plans/feature-8-menu-item-management.md`; implemented this session, not committed).

## Current task / latest handoff
- Status: Feature 8 approved, implemented, and verified. Adds admin menu-item management (name/normalized unique slug, short/long description, precise decimal price + configured `USD` currency constant, category ref, optional Media image, visibility/availability/featured/archived flags, display order), protected menu-items workspace with filters/search/reorder/toggles/archive/unarchive, Prisma `MenuItem` + migration, real category reference counting, and media-reference counting for menu-item images. No auth/session/JWT/Argon2 changes.
- Owner-requested follow-up applied after Feature 8 verification: added **Unarchive** action/button for archived menu items; unarchive restores item as active-but-hidden (`isVisible=false`) for review before showing publicly. Targeted tests/typecheck/lint passed; full verify not rerun after this small follow-up.
- Modified tracked paths (git status): `components/admin/admin-nav-items.ts`, `models/category.ts`, `models/media.ts`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`, `tests/category-model.test.ts`, `tests/media-model.test.ts`.
- New/untracked paths (git status): `actions/menu-item.ts`, `app/admin/menu-items/`, `components/admin/menu-item-form.tsx`, `docs/plans/feature-8-menu-item-management.md`, `models/menu-item.ts`, `prisma/migrations/20261214080306_add_menu_items/`, `tests/admin-menu-items-page.test.tsx`, `tests/menu-item-actions.test.ts`, `tests/menu-item-model.test.ts`, `tests/menu-item-validation.test.ts`, `validations/menu-item.ts`.
- Checks I ran this session:
  - `pnpm exec prisma migrate dev --name add_menu_items` → exit 0 (migration applied).
  - `pnpm exec prisma generate` → exit 0.
  - Targeted: `pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/media-model.test.ts tests/category-model.test.ts tests/admin-shell.test.tsx` → exit 0 (7 files / 51 tests).
  - `pnpm run verify` → exit 0 (test + lint + typecheck + build all passed). Tests: 25 files / 188 tests. Lint: 0 errors, 11 warnings. Build routes include `/admin/menu-items`, `/admin/menu-items/[id]`, `/admin/menu-items/new`.
  - Follow-up (unarchive): `pnpm exec vitest run tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx` → exit 0 (2 files / 20 tests); `pnpm run typecheck` → exit 0; `pnpm run lint` → exit 0 (same warnings).
  - `git status --short`, `git diff --stat --name-only`, `git log --oneline -5` inspected.
- Owner-reported checks (not commands I ran): none. No manual browser checklist reported for Feature 8 (or prior Features 6/7 manual checklists in this conversation).
- Blockers / known issues:
  - Manual browser smoke still unverified for Feature 8 (see `docs/plans/feature-8-menu-item-management.md` §7), including create/edit/invalid-price-category-image/deactivate-category-assignment rule/archive+unarchive/reorder/filters/media-reference-block/signed-out protection.
  - Features 6/7 manual smoke still unverified (owner previously requested Feature 7 UI follow-ups; browser confirmation not reported).
  - Full `pnpm run verify` was not rerun after the small post-verification unarchive follow-up (targeted tests/typecheck/lint passed).
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`) per plan assumption; owner should confirm before real data.
  - Feature 4 plan file header still says `approved` while memory/verification record indicate verified — reconcile when convenient.
  - `assertSameOrigin()` is exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is an intentional public read-only GET route.
  - Favicon media reference is stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: owner runs manual browser checklist in `docs/plans/feature-8-menu-item-management.md` §7; optionally rerun `pnpm run verify` and/or `/review` (schema changed); then commit Feature 8. After approval, next roadmap step is `/architect` Feature 9 (homepage content management).
