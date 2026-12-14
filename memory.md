# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed from installed files): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`. No services, repositories, hooks, or barrel files.
- Current slice implemented: public `/`, `/login`, protected `/admin` dashboard, secure login/logout, one-time admin seed. CMS content features are still roadmap only.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry. Claims are minimal: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be ≥32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only.
- Generic login errors; in-memory rate limiting is documented as single-process only. Secure response headers set in `next.config.ts`.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`).
- Latest full gate run by me: **exit 0** — 12/12 tests in 2 files, lint clean, typecheck clean, production build passed (`/` and `/login` static, `/admin` dynamic).
- A feature is not `verified` unless the required automated tests exist and pass. Missing required tests currently block calling the setup complete, despite the green gate.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) → implemented; gate green; completion blocked by missing mandatory auth/session tests`. No other plan files exist; `docs/plans/` is absent.

## Current task / latest handoff
- Status: setup slice implemented and reviewed; README rewritten to document CoffeeShop itself. Review completed with 0 runtime 🔴 defects, but one 🔴 process/completion issue (missing mandatory tests).
- Files changed (all untracked; git has no commits, so `git diff --stat` is empty):
  - App/View: `app/layout.tsx`, `app/(site)/layout.tsx`, `app/(site)/page.tsx`, `app/login/page.tsx`, `app/admin/layout.tsx`, `app/admin/page.tsx`, `app/globals.css`, `app/favicon.ico`.
  - Controller/Model/Validation: `actions/auth.ts`, `models/user.ts`, `validations/auth.ts`.
  - lib: `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/utils.ts`.
  - Components: `components/admin/login-form.tsx`, `components/ui/button.tsx`, `components/ui/input.tsx`, `components/ui/label.tsx`.
  - Prisma: `prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.ts`, `prisma/migrations/20261214040632_init/migration.sql`, `prisma/migrations/migration_lock.toml`.
  - Tests/config: `tests/auth.test.ts`, `tests/login-validation.test.ts`, `tests/setup.ts`, `vitest.config.mts`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `.gitignore`, `.env.example`, `README.md`, `public/*`.
- Checks I ran and results:
  - `pnpm install` → clean after owner-approved build scripts.
  - `pnpm exec prisma generate` → Prisma Client generated to `generated/prisma/` (dummy env in shell only).
  - `pnpm run verify` → exit 0 (12/12 tests, lint, typecheck, build).
  - `pnpm exec prisma migrate dev --name init` → failed `P1001` before owner's XAMPP MySQL was reachable; not rerun by me afterward.
  - `pnpm exec tsx prisma/seed.ts` → reached DB connection and failed on pool/connection before owner fixed env; not rerun by me afterward.
  - Isolated prompt-flow test for seed input (dummy values, no DB): all prompts resolved, hidden password not echoed, child exit 0.
  - Read-only reviewer subagent: ran `pnpm run test` → 12/12 passed; no edits made. Findings reconciled against code.
  - `git status --short`, `git diff --stat` (empty), `docs/plans/` missing.
- Owner-reported checks (not commands I ran):
  - Owner chose MySQL in XAMPP on port 3309, pnpm, and name “CoffeeShop — coffee shop site”.
  - Owner reported `.env` exists in project root; I confirmed only the filename, never read its contents.
  - Owner reported first migration attempt failed with `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL`; cause was missing `import "dotenv/config"` in `prisma.config.ts`, which I fixed. Typecheck rerun passed.
  - Owner reported `pnpm run db:seed` hung at password input; cause was mixing `readline` with raw stdin data listener, which I rewrote. Prompt flow verified in isolation; owner has not yet reported a successful seed.
  - Owner requested the migration command and ran it themselves; migration files are now present in the repo, but I did not verify their application against the live DB.
- Blockers / known issues:
  - 🔴 Missing mandatory Vitest cases: DB session recheck (revoked/expired/inactive/non-admin/user↔session binding), logout revocation + cookie clearing, `requireAdmin()`/admin page denial, login generic errors/rate limiting, cookie flags.
  - 🟡 Rate-limit key trusts `x-forwarded-for` (`actions/auth.ts:53-54`); `.env.example` secret placeholder is long enough to pass the ≥32-byte guard; login form errors lack `aria-describedby`; email lookup is case-sensitive while seed/rate key are lowercased.
  - 🔵 `jose` `iat` is not validated without `maxTokenAge` (comment overstates it); CSP keeps `'unsafe-inline'` with documented rationale; generated button/input are `h-8` (~32px) tap targets; stale rate-limit keys and session rows are not periodically cleaned.
  - No browser smoke test performed: layout, contrast, focus visibility, and 360px responsiveness unverified. No real-DB integration tests. jsdom 31 warns it prefers Node ≥24.15 (current Node 24.13; tests pass).
  - No commit exists yet; everything is untracked.
- Next concrete step: add the missing security tests listed above (mock Prisma + `next/headers`), fix the 🟡 items, rerun `pnpm run verify`, then have the owner do the manual browser smoke checklist and commit. If starting CMS features, use `/architect` first per `AGENTS.md`.
