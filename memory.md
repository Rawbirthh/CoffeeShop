# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` shell/dashboard, protected `/admin/media` library, protected `/admin/settings` site identity settings, secure login/logout, one-time admin seed. CMS content features beyond Media/Settings remain roadmap only.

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
- Site settings (Feature 6): singleton `SiteSettings` row (id=1) stores site name/tagline/optional logo+favicon media FKs (`onDelete: SetNull`) and optional strict-hex brand colors. Admin-only save action validates with Zod and confirms media IDs exist. Public-safe reader exposes only name/tagline/colors + safe logo/favicon filename/alt refs; no internal timestamps/secrets. Public `(site)` layout/home use settings with safe defaults. `countMediaReferences()` now counts logo/favicon settings refs.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 6 implementation, this session): **exit 0** — 16 files / 120 tests passed, lint exit 0 (0 errors, 9 warnings reported), typecheck clean, production build passed (`/`, `/_not-found`, `/login` static; `/admin`, `/admin/media`, `/admin/settings`, `/media/[filename]` dynamic).
- `pnpm exec prisma generate` pass and `pnpm exec prisma migrate dev --name add_site_settings` pass this session (migration `20261214063327_add_site_settings` created/applied to local MySQL `coffeeshop`).
- A feature is not `verified` unless its required automated tests exist and pass. Auth/session/authorization cases are covered by mocked-Prisma Vitest tests; no real-DB integration tests. Feature 4 has RTL/jsdom UI tests for nav/dashboard. Feature 5 has mocked action/storage/route/validation tests plus RTL media-library render test. Feature 6 has validation/action/model tests (mocked Prisma) + RTL settings-form render test.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner approved the Feature 6 plan in chat and asked to implement it.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-5 are committed (git log confirms: `3c14d59`, `8a825ed`, `4cc892e`, `ec14d93`, `304c3d1`; also `5454304` chore/CI commit present). Not re-verified this session.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; committed as `3c14d59`, memory-reported).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed as `8a825ed`, memory-reported).
- `feature-3-admin-authorization-session-security: approved → verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; committed as `4cc892e`, memory-reported).
- `feature-4-admin-shell-dashboard: approved → verified` (`docs/plans/feature-4-admin-shell-dashboard.md`; committed as `ec14d93`, memory-reported). Plan file header still says `approved` but contains section 9 verification record — status inconsistency not reconciled.
- `feature-5-media-library: approved → verified` (`docs/plans/feature-5-media-library.md`; committed as `304c3d1`, memory-reported).
- `feature-6-site-identity-global-settings: approved → verified` (`docs/plans/feature-6-site-identity-global-settings.md`; implemented this session, not committed).

## Current task / latest handoff
- Status: Feature 6 approved, implemented, and verified. Adds singleton site identity/global branding settings (name/tagline/logo/favicon refs/strict hex colors), protected admin settings page, public-safe settings reader, and minimal public branding in `(site)` layout/home. No auth/session/JWT/Argon2 changes; schema/migration changed (SiteSettings table).
- Modified tracked paths (git status): `app/(site)/layout.tsx`, `app/(site)/page.tsx`, `components/admin/admin-nav-items.ts`, `models/media.ts`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`.
- New/untracked paths (git status): `actions/site-settings.ts`, `app/admin/settings/`, `components/admin/site-settings-form.tsx`, `docs/plans/feature-6-site-identity-global-settings.md`, `models/site-settings.ts`, `prisma/migrations/20261214063327_add_site_settings/`, `tests/admin-settings-page.test.tsx`, `tests/site-settings-actions.test.ts`, `tests/site-settings-model.test.ts`, `tests/site-settings-validation.test.ts`, `validations/site-settings.ts`.
- Checks I ran this session:
  - `pnpm exec prisma generate` → exit 0.
  - `pnpm exec prisma migrate dev --name add_site_settings` → exit 0 (migration `20261214063327_add_site_settings` created/applied).
  - `pnpm run verify` → exit 0 (test + lint + typecheck + build all passed). Tests: 16 files / 120 tests passed. Lint: 0 errors, 9 warnings reported. Build routes: `/`, `/_not-found`, `/login` static; `/admin`, `/admin/media`, `/admin/settings`, `/media/[filename]` dynamic.
  - `git status --short` / `git diff --stat` / `git log --oneline -5` inspected.
- Owner-reported checks (not commands I ran): none. No manual browser checklist reported for Feature 6 (and prior Features 3/4/5 manual checklists not reported in this conversation).
- Blockers / known issues:
  - Manual browser smoke still unverified for Feature 6 (see plan section 7 checklist), including logo appearing on public branding and media-delete-block when used as logo/favicon.
  - Feature 4 plan file header still says `approved` while memory/verification record indicate verified — reconcile when convenient.
  - `assertSameOrigin()` is exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is an intentional public read-only GET route.
  - Favicon media reference is stored/validated/exposed but full favicon/metadata wiring remains Feature 19.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email (can lock one account for 15 min); spoofable forwarding headers are not trusted.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests. jsdom/Vite warnings noted previously (non-blocking).
- Next concrete step: owner runs manual browser checklist in `docs/plans/feature-6-site-identity-global-settings.md` section 7; run `/review` (schema changed) if desired; then commit Feature 6 after review. Next roadmap step is `/architect` Feature 7 (menu category management) after approval.
