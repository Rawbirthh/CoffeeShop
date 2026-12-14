# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` shell/dashboard, protected `/admin/media` library, secure login/logout, one-time admin seed. CMS content features beyond Media remain roadmap only.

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
- Media uploads (Feature 5): admin-only actions; Zod + 5 MB limit; real type detected by magic bytes (JPEG/PNG/WebP only), not browser MIME/extension; opaque UUID filenames; path-traversal guard; private storage in `storage/uploads/media/` (outside `public/`); metadata in `Media` table. GET `/media/[filename]` is public read-only, serves only validated filename + existing DB record with nosniff/immutable cache (no listing/admin metadata). Delete blocked when `countMediaReferences(id) > 0` (future-feature hook).
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (Feature 5 implementation, this session): **exit 0** — 12 files / 105 tests passed, lint clean, typecheck clean, production build passed (`/`, `/_not-found`, `/login` static; `/admin`, `/admin/media`, `/media/[filename]` dynamic).
- `pnpm exec prisma generate` pass and `pnpm exec prisma migrate dev --name add_media` pass this session (migration `20261214055452_add_media` created/applied to local MySQL `coffeeshop`).
- A feature is not `verified` unless its required automated tests exist and pass. Auth/session/authorization cases are covered by mocked-Prisma Vitest tests; no real-DB integration tests. Feature 4 has RTL/jsdom UI tests for nav/dashboard. Feature 5 has mocked action/storage/route/validation tests plus RTL media-library render test.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner approved the Feature 5 plan in chat (including migration) and asked to implement; owner requested private storage (Laravel-like) before approval.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Feature 3 was committed as `4cc892e` (memory-reported; not re-verified this session).

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; committed as `3c14d59`, memory-reported).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed as `8a825ed`, memory-reported).
- `feature-3-admin-authorization-session-security: approved → verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; committed as `4cc892e`, memory-reported).
- `feature-4-admin-shell-dashboard: approved → verified` (`docs/plans/feature-4-admin-shell-dashboard.md`; plan file header still says `approved` but contains section 9 verification record — status inconsistency noted earlier; not re-edited this session). Code changes from Feature 4/5 are currently uncommitted.
- `feature-5-media-library: approved → verified` (`docs/plans/feature-5-media-library.md`; section 9 verification record added).

## Current task / latest handoff
- Status: Feature 5 approved, implemented, and verified. Feature 5 adds private media storage + DB metadata + admin media library. No auth/session/JWT/Argon2 changes; schema/migration changed (Media table).
- Modified tracked paths (git status): `.gitignore`, `README.md`, `components/admin/admin-dashboard.tsx`, `components/admin/admin-nav-items.ts`, `prisma/schema.prisma`, `tests/admin-shell.test.tsx`.
- New/untracked paths (git status): `actions/media.ts`, `app/admin/media/`, `app/media/`, `components/admin/media-library.tsx`, `components/admin/media-picker.tsx`, `components/admin/media-upload-form.tsx`, `docs/plans/feature-5-media-library.md`, `lib/media-storage.ts`, `models/media.ts`, `prisma/migrations/20261214055452_add_media/`, `storage/` (gitignored contents; `.gitkeep` tracked), `tests/admin-media-page.test.tsx`, `tests/media-actions.test.ts`, `tests/media-route.test.ts`, `tests/media-storage.test.ts`, `tests/media-validation.test.ts`, `validations/media.ts`, plus previously untracked Feature 4 plan `docs/plans/feature-4-admin-shell-dashboard.md`.
- Checks I ran this session:
  - `pnpm exec prisma generate` → exit 0.
  - `pnpm exec prisma migrate dev --name add_media` → exit 0 (migration `20261214055452_add_media` created/applied).
  - `pnpm run test` → exit 0 (12 files / 105 tests passed).
  - `pnpm run verify` → exit 0 (test + lint + typecheck + build all passed). Build routes: `/`, `/_not-found`, `/login` static; `/admin`, `/admin/media`, `/media/[filename]` dynamic.
  - `git status --short` / `git diff --stat` inspected.
- Owner-reported checks (not commands I ran): none. No manual browser checklist reported for Features 3, 4, or 5.
- Blockers / known issues:
  - Manual browser smoke still unverified (Feature 3/4/5 checklists pending owner), including real upload/replace/delete flow and confirming files land in `storage/uploads/media/` not `public/`.
  - Feature 4 plan file header still says `approved` while memory/verification record indicate verified — reconcile when convenient.
  - `assertSameOrigin()` is exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is an intentional public read-only GET route.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email (can lock one account for 15 min); spoofable forwarding headers are not trusted.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests. jsdom/Vite warnings noted previously (non-blocking).
- Next concrete step: owner runs manual browser checklist in `docs/plans/feature-5-media-library.md` section 7 (and pending Feature 3/4 checklists if desired); then commit Feature 4/5 changes after review. Next roadmap step is `/architect` Feature 6 (site identity and global website settings) after approval. Run `/remember save` after manual checks/commit.
