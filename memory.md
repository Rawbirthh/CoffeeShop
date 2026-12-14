# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed from installed files + Feature 1 audit): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` dashboard, secure login/logout, one-time admin seed. CMS content features remain roadmap only. Feature 3 hardened session rotation/cleanup and added authorization-regression tests; no new screens.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry, and `iat` (via `maxTokenAge` = 8h). Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be ≥32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here. `.env.example` placeholder is deliberately short so the guard fails closed if it is not replaced.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- A new login creates the session first, then revokes that user's other active sessions and deletes globally expired session rows (safe against create/sign failure; stale rows bounded). Trade-off: a second sign-in ends the first.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only. `lib/session.ts` exports `assertSameOrigin(request)` for future mutating Route Handlers (fails closed on missing/malformed/cross-site Origin; host-only comparison like Next.js); no production Route Handler uses it yet.
- Generic login errors. Login throttle is in-memory 5 failures / 15 min **per email**; the key excludes `x-forwarded-for` (spoofable) and expired keys are pruned. Single-process only; a shared-store limiter needs explicit approval. Trade-off: repeated failures can lock one account for the window.
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale. No permissive `allowedOrigins` / CORS `*`.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me (post-review fixes, this session): **exit 0** — 6 files / 68 tests passed, lint clean, typecheck clean, production build passed (`/`, `/login`, `/_not-found` static; `/admin` dynamic).
- `pnpm exec prisma validate` → exit 0 (this session). `prisma migrate status` not run (needs the owner's configured database).
- A feature is not `verified` unless its required automated tests exist and pass. Feature 2/3 auth/session/authorization cases are covered by mocked-Prisma Vitest tests; no real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Owner explicitly approved the Feature 1 and Feature 2 plans in chat and asked for implementation; after the review the owner said "fix what need to be fix" and those fixes were applied and gated.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; committed as `3c14d59`).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed as `8a825ed`).
- `feature-3-admin-authorization-session-security: approved → verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; status `verified` with section 9 verification record; changes currently uncommitted).

## Current task / latest handoff
- Status: Feature 3 approved, implemented, reviewed, and verified. Feature 2 is committed as `8a825ed` (clean at start of this session's code work). Current Feature 3 changes are uncommitted.
- Modified paths (uncommitted): `lib/session.ts`, `tests/auth.test.ts`, `tests/session.test.ts`.
- New/untracked paths (uncommitted): `docs/plans/feature-3-admin-authorization-session-security.md`, `tests/admin-authorization.test.ts`.
- Checks I ran this session:
  - `pnpm verify` → exit 0 (multiple runs: after implementation, before review, after post-review fixes). Final run: 6 files / 68 tests passed, ESLint clean, `tsc --noEmit` clean, `next build` passed (`/`, `/login`, `/_not-found` static; `/admin` dynamic).
  - `pnpm exec prisma validate` → exit 0.
  - `git status --short` / `git diff --stat` / `git log --oneline -3` inspected (5 paths as listed; 3 tracked files changed, 115 insertions / 2 deletions at final diff).
  - Read-only `code-reviewer` subagent (no edits): no 🔴; 🟡 shallow/vacuous guard-coverage test; 🔵 same-origin host-only/unused-in-production note, rotation lockout-on-failure/cleanup-scope note, pattern-test labeling. Subagent ran `pnpm exec vitest run` and `pnpm exec tsc --noEmit` (both exit 0) and read-only inspection. I fixed the 🟡 and implemented the 🔵 items, then reran full `pnpm verify` (exit 0).
- Owner-reported checks (not commands I ran):
  - This session: owner approved Feature 3 plan and asked to implement it; then asked to fix the review's "Should Fix" and implement "Suggestion"s. No manual browser checks were reported.
  - Earlier: Feature 2 owner-reported items remain as previously recorded (no successful seed reported; no manual browser checklist reported).
- Blockers / known issues:
  - `assertSameOrigin()` is exported for future mutating Route Handlers but no production Route Handler uses it yet (none exist). The guard-coverage test now scans admin `route.ts`/actions/pages per exported async function.
  - Login timing side channel for unknown emails remains (low priority). Rate limiting is single-process, per-email (can lock one account for 15 min); spoofable forwarding headers are not trusted.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and the plans use `docs/plans/`.
  - No browser smoke test by me; layout, contrast, focus visibility and 360px responsiveness are unverified. No real-DB integration tests. jsdom 31 warns it prefers Node ≥24.15 (current Node 24.13; tests pass). Vite warns `vite-tsconfig-paths` is now native (pre-existing).
- Next concrete step: owner runs the 7-step manual browser checklist in `docs/plans/feature-3-admin-authorization-session-security.md` section 7 and reports results; commit the 5 Feature 3 paths; then `/architect` Feature 4 (admin application shell and dashboard) with approval before development. Run `/remember save` after the manual checks/commit.
