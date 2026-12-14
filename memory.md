# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed from installed files + Feature 1 audit): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor ≥24.7 (argon2); pnpm ≥12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`. No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/login`, protected `/admin` dashboard, secure login/logout, one-time admin seed. CMS content features are still roadmap only. Feature 1 audited this slice and found no code defect requiring a change.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`. Unchanged by Feature 1.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry. Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be ≥32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only.
- Generic login errors; in-memory rate limiting is documented as single-process only. Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me: **exit 0**, run twice this session (before and after the one-line `WORKFLOW.md` fix) — 12/12 tests in 2 files, lint clean, typecheck clean, production build passed (`/`, `/login`, `/_not-found` static; `/admin` dynamic).
- `pnpm exec prisma validate` → exit 0. `prisma migrate status` not run (needs the owner's configured database).
- A feature is not `verified` unless its required automated tests exist and pass. Missing mandatory auth/session tests still block calling the overall setup "complete", but Feature 1's own scope is verified.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Owner explicitly approved `docs/plans/feature-1-foundation-audit.md` in chat and asked for implementation.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green; completion blocked by missing mandatory auth/session tests`.
- `feature-1-foundation-audit: approved → verified` (`docs/plans/feature-1-foundation-audit.md`; foundation audit only, no application code changed).

## Current task / latest handoff
- Status: Feature 1 (foundation audit and verification) approved, implemented, verified. The owner made initial commit `318920d first commit` containing the foundation slice; Feature 1's own changes are not committed yet.
- Files changed by Feature 1 (uncommitted): `docs/plans/feature-1-foundation-audit.md` (new; status `verified` plus section 9 verification record) and `WORKFLOW.md` (one-line prerequisite fix: Node ≥24.7, pnpm ≥12, matching `README.md`/argon2).
- Checks I ran this session:
  - `pnpm run verify` → exit 0 twice (12/12 tests, lint, typecheck, build).
  - `pnpm exec prisma validate` → exit 0.
  - `git status --short` → `M WORKFLOW.md`, `?? docs/`; `git diff --stat` → 1 file, 1 insertion / 1 deletion.
  - Targeted grep for secrets/hashes/tokens in source → only two benign test fixtures (`password: "a-password"` in `tests/login-validation.test.ts`). `.env` never read.
  - Earlier sessions: `pnpm install` clean; `prisma generate` ok; `prisma migrate dev` and a raw seed run failed on DB/env before the owner fixed setup and were not rerun by me; seed prompt flow verified in isolation; reviewer subagent ran 12/12 tests.
- Owner-reported checks (not commands I ran):
  - Owner chose MySQL in XAMPP on port 3309, pnpm, and the name “CoffeeShop — coffee shop site”; reported `.env` exists (filename only confirmed by me, contents never read).
  - Owner reported a first migration failure from missing `dotenv/config` in `prisma.config.ts` (fixed) and a seed hang from mixing `readline` with raw stdin (rewritten; prompt flow verified in isolation). Owner ran the migration themselves; no successful seed reported yet.
  - Owner approved the Feature 1 plan and said "implement it". No manual browser checks were reported by the owner this session.
- Blockers / known issues:
  - 🔴 Missing mandatory Vitest cases: DB session recheck (revoked/expired/inactive/non-admin/user↔session binding), logout revocation + cookie clearing, `requireAdmin()`/admin page denial, login generic errors/rate limiting, cookie flags. Proposed for Features 2–3; not implemented in Feature 1.
  - 🟡 Rate-limit key trusts `x-forwarded-for` (`actions/auth.ts:53-54`); `.env.example` secret placeholder is long enough to pass the ≥32-byte guard; login form errors lack `aria-describedby`; email lookup is case-sensitive while seed/rate key are lowercased.
  - 🔵 `jose` `iat` is not validated without `maxTokenAge` (comment overstates it); generated button/input are `h-8` (~32px) tap targets; stale rate-limit keys and session rows are not periodically cleaned.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and the actual plans use `docs/plans/`.
  - I performed no browser smoke test; layout, contrast, focus visibility, and 360px responsiveness are unverified. No real-DB integration tests. jsdom 31 warns it prefers Node ≥24.15 (current Node 24.13; tests pass).
- Next concrete step: owner commits the two Feature 1 changes and runs the 7-step manual browser checklist in the plan, then `/architect` Feature 2 with approval before development. The missing security tests belong to Features 2–3.
