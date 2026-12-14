# Feature 1 — Existing project foundation audit and verification

Status: `verified`

## 1. Goal

No new screens and no new CMS data. The visitor keeps seeing the static CoffeeShop landing page at `/`; the admin keeps signing in at `/login` and reaching the protected `/admin` dashboard. Feature 1 verifies those flows against the *real installed stack*, records the actual setup/migration/test/verification commands, and makes only the smallest approved documentation or configuration corrections so every later feature builds on facts instead of assumptions.

## 2. Files (real paths; review-only unless a correction is explicitly approved)

- **Validation:** `validations/auth.ts` — review `loginSchema`; no change.
- **Model:** `models/user.ts`, `lib/prisma.ts` — review Prisma access and the MariaDB adapter singleton; no change.
- **Action:** `actions/auth.ts` — review `login`/`logout`, rate limiting, generic errors, and `revalidatePath`/redirect usage; no change unless approved.
- **Pages/Components:** `app/layout.tsx`, `app/(site)/layout.tsx`, `app/(site)/page.tsx`, `app/login/page.tsx`, `app/admin/layout.tsx`, `app/admin/page.tsx`, `components/admin/login-form.tsx`, `components/ui/button.tsx`, `components/ui/input.tsx`, `components/ui/label.tsx`, `app/globals.css` — review only. Docs to correct if inaccurate: `README.md`, `WORKFLOW.md`, `.env.example`.
- **Tests:** `tests/auth.test.ts`, `tests/login-validation.test.ts`, `tests/setup.ts`, `vitest.config.mts` — review and run; add tests only for an approved correction.
- **Database:** `prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.ts`, `prisma/migrations/20261214040632_init/migration.sql`, `prisma/migrations/migration_lock.toml`, `generated/prisma/` (generated output) — review only. Apply the existing migration only against a database the owner has configured.
- **Config/stack (read-only):** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `components.json`, `AGENTS.md`, `project-overview.md`, `memory.md`.

## 3. Security and authorization

Feature 1 adds or changes no auth code; it verifies the existing baseline: Argon2id (`lib/auth.ts`, OWASP minimum 19 MiB / 2 iterations / parallelism 1), `jose` HS256 with a fixed algorithm allow-list and iss/aud/exp checks with minimal `sub` + `sid` claims, a server-set HttpOnly cookie (`SameSite=Lax`, `path=/`, no Domain, `Secure` in production, 8h max), a DB `Session` row revocable by `sid`, `requireAdmin()` called by `app/admin/page.tsx` and protected actions, generic login errors, rate limiting, and response headers in `next.config.ts`. Guests must be denied; never trust client-supplied role, admin flag, user id, or session id. Do not read, print, or copy `.env` values; `.env.example` must remain placeholders only. Any actual auth/session code correction is out of scope here and requires separate approval.

## 4. Vitest cases

Feature 1 runs the existing suite and reports results; it does not introduce new test files unless an approved correction needs one. Concrete cases that must pass:

- **Happy path:** `hashPassword` yields a `$argon2id$` hash and the correct password verifies; `signSessionToken`/`verifySessionToken` round-trip `{ userId, sessionId }`; `loginSchema` accepts a valid email and password.
- **Invalid input:** `loginSchema` rejects a malformed email, an empty password, and missing fields — before any database access.
- **Failure:** `verifyPassword` returns false for a wrong password and a malformed stored hash; `verifySessionToken` returns null for missing input, a tampered token, an expired token, the wrong issuer, the wrong audience, missing `sid`/`sub`, and a garbage string.
- **Security/authorization:** tampered/expired/wrong-issuer/wrong-audience tokens are rejected; confirm `actions/auth.ts` and `app/admin/page.tsx` invoke `requireAdmin()` themselves; confirm cookie flags in `lib/session.ts`.
- **Known gap to propose, not implement here:** DB-session recheck (revoked/expired/inactive/non-admin/user↔session binding), logout revocation, `requireAdmin()` denial, generic-error/rate-limit, and cookie-flag tests belong to Features 2–3 and need approval.

## 5. Needs approval

- **New packages:** none.
- **Database/schema/migration changes:** none; do not edit `prisma/schema.prisma` or create a migration. Applying the existing committed migration requires the owner's configured XAMPP database and an explicit go.
- **New folders:** `docs/plans/` only, as this plan's home. No new application folders.
- **External services:** none. A DB connectivity check is optional and only if the owner's MySQL is running.

## 6. Out of scope

No CMS content features, no CRUD, no redesign, no auth rewrite, no package installs, no schema/ORM/DB changes, no Playwright or browser E2E framework, no secrets committed, and no admin creation (the seed already exists). No feature beyond Feature 1 is started.

## 7. How to verify

From `package.json`, run the full gate:

```powershell
pnpm run verify
```

which is `pnpm run test` (`vitest run`) → `pnpm run lint` (`eslint`) → `pnpm run typecheck` (`tsc --noEmit`) → `pnpm run build` (`next build`). Individual commands may be reported separately. Optional, only when configured: `pnpm exec prisma validate`, `pnpm exec prisma generate`, `pnpm exec prisma migrate status`.

Manual browser checklist:

1. `/` loads the CoffeeShop public page without authentication.
2. `/admin` while signed out redirects to `/login`.
3. Wrong email/password shows only `Invalid email or password.` (no account-existence hint).
4. Correct seeded admin credentials reach `/admin`.
5. Log out returns to `/login`; revisiting `/admin` redirects again.
6. DevTools → Application → Cookies: `coffeeshop_session` is HttpOnly, `SameSite=Lax`, path `/`, and Secure in production.
7. Check `/login` at mobile width and with keyboard-only focus.

If the database or seed is not configured, record the exact blocker instead of claiming the check passed.

## 8. Status

`verified`

## 9. Verification record (Feature 1, run by the agent)

- `pnpm run verify` → exit 0 (run twice: before and after the one-line doc correction). Composition: `pnpm run test` (`vitest run`, 2 files / 12 tests passed) → `pnpm run lint` (`eslint`, clean) → `pnpm run typecheck` (`tsc --noEmit`, clean) → `pnpm run build` (`next build`, success; `/`, `/login`, `/_not-found` static, `/admin` dynamic).
- `pnpm exec prisma validate` → exit 0 (`The schema at prisma\schema.prisma is valid`).
- `git status --short` → only `?? docs/` after the owner's commit `318920d first commit`; `git diff --stat` empty. No application code was changed by this feature; no secret, hash, or token was added.
- Audit result: README, `.env.example`, stack/config files, `validations/auth.ts`, `models/user.ts`, `actions/auth.ts`, `lib/*`, app pages/components, tests, Prisma schema/config/seed/migration all match the code. Argon2id, fixed-algorithm jose JWT with minimal `sub`/`sid` claims, HttpOnly/Secure-in-production cookie, DB session revocation, `requireAdmin()` in `app/admin/page.tsx`, generic login errors, rate limiting, Zod validation, and response headers are all present. `.env.example` holds placeholders only.
- Approved correction applied: `WORKFLOW.md` setup step 4 now requires Node.js ≥24.7 / pnpm ≥12, matching `README.md` and argon2's requirement (it previously said Node.js 22+).
- Known documentation inconsistency, not changed (owner decision): `WORKFLOW.md` and `project-overview.md` still reference `docs/specs/`, while `AGENTS.md` and this feature use `docs/plans/`.
- Not run: `prisma migrate status` (needs the owner's configured XAMPP database); no migration was applied and no seed was run.
- Manual browser checklist remains the owner's responsibility; Vitest does not execute full page flows.
