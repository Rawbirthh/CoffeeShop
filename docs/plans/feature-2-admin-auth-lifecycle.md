# Feature 2 — Administrator authentication and account lifecycle

Status: `verified`

> Reality note: Feature 1's foundation already contains the working login, logout, seed, JWT/cookie and `requireAdmin()` code. This feature closes the mandatory test gap and makes only the small hardening fixes listed below. No new screens.

## 1. Goal

- **Visitor:** sees a sign-in page at `/login` with labelled email/password fields, validation and generic errors; there is no sign-up route and no admin data in public responses. A guest who opens `/admin` is redirected to `/login`.
- **Admin:** the first administrator is created once by `pnpm run db:seed` (hidden password prompt, never hard-coded); signs in with email + password, reaches the protected `/admin` dashboard, and signs out with the database session revoked and the cookie cleared.

## 2. Files (real paths; review-only unless a change is listed)

- **Validation:** `validations/auth.ts` — review `loginSchema`; no change expected.
- **Model (plus shared server code):** `models/user.ts` — review `findUserByEmail` (explicit select keeps `passwordHash` server-side); no change. `lib/auth.ts` — add `maxTokenAge` to the `jose` verification options so `iat` is actually enforced, and correct the comment that currently overstates `iat` checking; keep Argon2id 19 MiB/2/1 and HS256 fixed allow-list. `lib/session.ts` — review cookie attributes and revocation; no change expected. `lib/prisma.ts` — review only.
- **Action:** `actions/auth.ts` — review `login`/`logout`; change email handling to trim + lowercase before `findUserByEmail` (the seed stores lowercase emails); keep generic errors, keep the documented rate limiter.
- **Pages/Components:** `app/login/page.tsx`, `app/admin/page.tsx`, `app/admin/layout.tsx` — review only. `components/admin/login-form.tsx` — small accessibility fix: add `aria-describedby` linking each input to its field error (and the form error to the inputs), keep `role="alert"`.
- **Database / config:** `prisma/schema.prisma` — review `User`/`Session`; **no schema or migration change**. `prisma/seed.ts` — review one-time, hidden-prompt flow; no change expected. `.env.example` — replace the `JWT_SECRET` placeholder with wording that makes clear it must be replaced with ≥32 random bytes before use (placeholder-only text, no real value).
- **Tests (new):** `tests/auth-actions.test.ts`, `tests/session.test.ts`, `tests/login-form.test.tsx`; **extend:** `tests/auth.test.ts`, `tests/login-validation.test.ts`.

## 3. Security and authorization

- Entry points: only `/login` is public; `/admin` page already calls `requireAdmin()` itself and the layout is shell only. No new protected entry point is added here. Broader guard/CSRF coverage stays Feature 3.
- Login validates with Zod before any database call; every failure (unknown email, wrong password, inactive account, non-admin role) returns the same `Invalid email or password.` message. No role/admin flag is accepted from input.
- Argon2id (`argon2`) stays centralized in `lib/auth.ts`; JWT stays `jose` HS256 with explicit algorithm allow-list, `iss`/`aud`/`exp`/`iat` validation, and minimal claims (`sub`, `sid`). No email, role, hash, token or secret is put in the token or sent to the browser. `JWT_SECRET` stays server-only, ≥32 bytes; missing secret fails closed.
- Cookie (`lib/session.ts`): HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h expiry; assert exact attributes in a test.
- One `Session` row per login keyed by JWT `sid`; logout sets `revokedAt` and deletes the cookie; the raw JWT is never stored.
- Login throttle: in-memory 5 failures / 15 min per email, with its single-process limitation documented in code. The key deliberately excludes `x-forwarded-for` because a client can spoof it; repeated failures can lock one account for the window. A shared-store limiter needs explicit approval.
- Seed remains one-time (refuses when any ADMIN exists), interactive, hidden password, no credentials in `.env` or source. No password, hash, token, session id or secret is logged.

## 4. Vitest cases (concrete; no browser E2E)

- `tests/auth.test.ts` (extend existing Argon2id/JWT cases): future `iat` token rejected via `maxTokenAge`; token signed with a different algorithm rejected; missing/short `JWT_SECRET` causes sign/verify to fail (env restored after each test).
- `tests/login-validation.test.ts` (extend): valid input; invalid email; empty password; missing fields; overlong email/password (254/128 limits).
- `tests/auth-actions.test.ts` (new; mock `models/user`, `lib/session`, `next/headers`): valid credentials → `createSession` called + redirect `/admin`; wrong password, unknown email, inactive user, and non-admin user each → identical generic error and no session; malformed input → field errors and no DB lookup; sixth rapid failure → throttled message and no hash verification; success clears the throttle; mixed-case/padded email matches the seeded lowercase record; `logout()` → `revokeCurrentSession()` called + redirect `/login`; no registration export exists.
- `tests/session.test.ts` (new; mock cookies + Prisma): `createSession` persists a row and sets the cookie with the exact flags; `revokeCurrentSession` marks the matching unrevokeed row revoked and deletes the cookie, and safely no-ops with no token; `getCurrentAdmin` returns the id for an active ADMIN with a live session and returns null for revoked, expired, inactive, non-admin, and user↔session-mismatch cases; `requireAdmin` redirects to `/login` when null. (Deep session-security coverage belongs to Feature 3; here it backs the login/logout path.)
- `tests/login-form.test.tsx` (new; React Testing Library): renders labelled inputs; shows field errors and the generic alert; submit button shows pending text and is disabled while pending.

## 5. Needs approval

- **New packages:** none — `jose`, `argon2`, `zod`, Vitest and React Testing Library are already installed.
- **Database/schema/migration:** none — existing `User` and `Session` tables are sufficient.
- **New folders:** none — use existing `tests/`, `lib/`, `actions/`, `components/admin/`.
- **External services:** none — no mail/provider, no Redis. Shared-store rate limiting would be a separate approved change.
- The small code/documentation changes in section 2 need explicit approval before `/develop` may touch them.

## 6. Out of scope

- Public sign-up, customer accounts, social login, MFA, SSO, password-reset email, admin self-registration.
- Feature 3's full session/authorization sweep (guards on every future admin page/action, CSRF/origin validation, device/session UI) and Feature 4's admin shell redesign.
- Any CMS content, media upload, public-site or menu changes; multi-instance throttling; an admin role editor or account-enable/disable UI.

## 7. How to verify

- `pnpm run test` (Vitest one-shot mode) — all tests pass, including the new auth/session/form cases.
- `pnpm run lint` — clean.
- `pnpm run typecheck` — clean.
- `pnpm run build` — production build passes.
- Equivalent single command for all four: `pnpm run verify`. Also `pnpm exec prisma validate` (no schema change expected).
- Manual browser checklist (owner): (1) open `/login`, check labels, focus and no sign-up link; (2) sign in with the seeded admin → lands on `/admin`; (3) visit `/admin` while signed out → redirected to `/login`; (4) wrong password and unknown email show the same generic message; (5) sign out → `/login`, then `/admin` redirects again; (6) inspect the cookie in devtools (HttpOnly, SameSite=Lax, no Domain; Secure only under HTTPS/production); (7) six rapid bad logins → throttled message; normal login still works after the window.

## 8. Status

`verified`

## 9. Verification record

- `pnpm run test` (`vitest run`) → exit 0; 5 files, 45 tests passed (was 2 files / 12 tests before this feature).
- `pnpm run lint` (`eslint`) → exit 0, clean.
- `pnpm run typecheck` (`tsc --noEmit`) → exit 0, clean (first run failed on a read-only `NODE_ENV` assignment in `tests/session.test.ts`, fixed with `vi.stubEnv`, then rerun).
- `pnpm run build` (`next build`) → exit 0; `/`, `/login`, `/_not-found` static; `/admin` dynamic.
- Combined gate `pnpm run verify` (test → lint → typecheck → build) → exit 0 after the fix.
- `pnpm exec prisma validate` → exit 0; schema unchanged, no migration run.
- `git diff` reviewed: only the files listed in section 2 changed; no real secrets, hashes, tokens or `.env` values added; `requireAdmin()` still on `/admin`; Prisma access still only in `models/` and `lib/session.ts`; no raw HTML rendering or client token storage.
- Review follow-up (all gates rerun green): rate-limit key no longer uses spoofable `x-forwarded-for` (`actions/auth.ts`, regression test in `tests/auth-actions.test.ts`); expired keys are pruned; `.env.example` placeholder is deliberately short so the ≥32-byte guard fails closed.
- Deliberately left as-is: login timing side channel for unknown emails (low priority, needs a dummy hash + tests); Vite's `vite-tsconfig-paths` deprecation warning (pre-existing config, not part of this feature). The approved single-process limiter limitation remains documented.
- Not executed by me: manual browser checklist (owner), real-database login/seed run (no DB session used here). jsdom 31 still warns it prefers Node ≥24.15.
