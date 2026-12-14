# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed from installed files + Feature 1 audit): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` dashboard, secure login/logout, one-time admin seed. CMS content features remain roadmap only. Feature 2 added the mandatory auth/session tests and small hardening fixes; no new screens.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry, and `iat` (via `maxTokenAge` = 8h). Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be ≥32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here. `.env.example` placeholder is deliberately short so the guard fails closed if it is not replaced.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only.
- Generic login errors. Login throttle is in-memory 5 failures / 15 min **per email**; the key excludes `x-forwarded-for` (spoofable) and expired keys are pruned. Single-process only; a shared-store limiter needs explicit approval. Trade-off: repeated failures can lock one account for the window.
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me: **exit 0** after the review fixes — 5 files / 45 tests passed, lint clean, typecheck clean, production build passed (`/`, `/login`, `/_not-found` static; `/admin` dynamic). An earlier typecheck failed on a read-only `NODE_ENV` assignment in `tests/session.test.ts`; fixed with `vi.stubEnv` and the gate rerun.
- `pnpm exec prisma validate` → exit 0. `prisma migrate status` not run (needs the owner's configured database).
- A feature is not `verified` unless its required automated tests exist and pass. Feature 2's login/logout/session test gap is closed with mocked Prisma; real-DB integration tests and Feature 3's broader guard/CSRF tests remain.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Owner explicitly approved the Feature 1 and Feature 2 plans in chat and asked for implementation; after the review the owner said "fix what need to be fix" and those fixes were applied and gated.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green; completion blocked by missing mandatory auth/session tests (now closed by Feature 2 for its scope)`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; foundation audit only; its changes are committed as `3c14d59`).
- `feature-2-admin-auth-lifecycle: approved → verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; status `verified` plus section 9 verification record; changes uncommitted).

## Current task / latest handoff
- Status: Feature 2 approved, implemented, reviewed, verified. Owner made initial commit `318920d first commit`; Feature 1 changes were committed as `3c14d59`; all Feature 2 changes below are still uncommitted.
- Modified paths (uncommitted): `.env.example`, `actions/auth.ts`, `components/admin/login-form.tsx`, `lib/auth.ts`, `tests/auth.test.ts`, `tests/login-validation.test.ts`.
- New/untracked paths (uncommitted): `docs/plans/feature-2-admin-auth-lifecycle.md`, `tests/auth-actions.test.ts`, `tests/login-form.test.tsx`, `tests/session.test.ts`.
- Checks I ran this session:
  - `pnpm run verify` → exit 0 twice (44/44 tests before the review fixes, then 45/45 after); `pnpm run test` → exit 0 (44/44 on the first pass).
  - `pnpm exec prisma validate` → exit 0.
  - `git status --short` → 6 modified + 4 untracked as listed; `git diff --stat` → 6 tracked files, 89 insertions / 19 deletions; `git log --oneline -4` → `3c14d59`, `318920d`.
  - Read-only `code-reviewer` subagent: no 🔴; 🟡 spoofable `x-forwarded-for` rate key and an over-long `.env.example` placeholder — both fixed; 🔵 login timing side channel (left) and unbounded rate-limit map (fixed, pruning added). Reviewer ran `pnpm run verify` exit 0 and `pnpm exec prisma validate` exit 0, and confirmed via a read-only tsx probe that a 254-char email is accepted and 255 rejected.
  - Final `git diff` reviewed: no secrets/hashes/tokens exposed; `requireAdmin()` still on `/admin`; Prisma access only in `models/` and `lib/session.ts`; no raw HTML or client token storage.
- Owner-reported checks (not commands I ran):
  - This session: owner approved the Feature 2 plan, said "implement it", then "fix what need to be fix". No manual browser checks were reported by the owner.
  - Earlier sessions: owner chose MySQL in XAMPP on port 3309, pnpm, and the name “CoffeeShop — coffee shop site”; reported `.env` exists (filename only confirmed by me, contents never read); reported a migration failure from missing `dotenv/config` (fixed) and a seed hang from mixing `readline` with raw stdin (rewritten; prompt flow verified in isolation), and ran the migration themselves. No successful seed was reported.
- Blockers / known issues:
  - 🟡 Rate limiting is single-process only; a shared-store version needs approval. The email-only key means a few failures can lock one account for 15 minutes (documented trade-off).
  - 🔵 Login timing can reveal whether an email exists (unknown accounts skip Argon2id work); generated button/input are `h-8` (~32px) tap targets; stale session rows are not cleaned; Vite warns `vite-tsconfig-paths` is now native (`vitest.config.mts`, pre-existing).
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and the plans use `docs/plans/`.
  - No browser smoke test by me; layout, contrast, focus visibility and 360px responsiveness are unverified. No real-DB integration tests. jsdom 31 warns it prefers Node ≥24.15 (current Node 24.13; tests pass).
- Next concrete step: owner commits the 10 Feature 2 paths, runs the 7-step manual browser checklist in the plan and reports results; then `/architect` Feature 3 (server-side authorization and session security) with approval before development. A quick `/review` after the post-review fixes is optional. Run `/remember save` again after the manual checks.
