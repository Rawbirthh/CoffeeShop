# Feature 3 — Server-side administrator authorization and session security

Status: `verified`

> Reality note: Feature 1/2 already provide `requireAdmin()`, `getCurrentAdmin()`, a revocable `Session` row, Argon2id, and `jose` HS256 with `iss`/`aud`/`exp`/`iat` checks. This feature closes the remaining gaps: session rotation/cleanup, an explicit same-origin helper for custom Route Handlers, guard-coverage regression tests, and API-style denial tests. No new screens and no visible design change.

## 1. Goal

- **Visitor:** no change. Public pages stay readable without an account; a guest who opens `/admin` still goes to `/login`, and a timed-out or signed-out session cannot reach any admin data or mutation.
- **Admin:** no visible change. Signing in again cleanly replaces the old session; signing out makes the old token unusable everywhere. Every admin page, Server Action, and (future) Route Handler proves a valid JWT **plus** a live DB session **plus** a currently active `ADMIN` account on the server — never by trusting a client-supplied id, role, or session id.

## 2. Files

- **Validation:** none new — review `validations/auth.ts` only (no new user input in this feature).
- **Model:** none new — Prisma session queries stay in `lib/session.ts` as the explicit auth/session exception allowed by `AGENTS.md`; review `models/user.ts` (no change).
- **Action / shared server code:**
  - `lib/session.ts` — keep `createSession`, `revokeCurrentSession`, `getCurrentAdmin`, `requireAdmin`; add session rotation + expired-row cleanup inside `createSession`; add a small `assertSameOrigin(request)` helper for custom Route Handler mutations. Keep `redirect()` outside `try/catch`.
  - `lib/auth.ts` — review only; no change (HS256 allow-list, minimal `sub`/`sid` claims, Argon2id 19 MiB/2/1 stay as-is).
  - `actions/auth.ts` — review only; `login`/`logout` stay public, generic errors and throttle stay.
  - `next.config.ts` — review only; do not add `experimental.serverActions.allowedOrigins` or CORS `*`.
- **Pages/Components:** `app/admin/page.tsx`, `app/admin/layout.tsx`, `app/login/page.tsx`, `app/(site)/layout.tsx` — review only. Layout stays a shell; every admin page keeps its own `requireAdmin()`. No Tailwind/shadcn/Motion change.
- **Tests:**
  - `tests/session.test.ts` — extend for rotation, cleanup, and the same-origin helper.
  - `tests/admin-authorization.test.ts` — new: guard coverage over `actions/` and `app/admin/**/page.tsx`, API-style denial, and the no-weakening config assertion.
  - `tests/auth.test.ts` — review only; existing Argon2id/JWT cases already cover tamper, expiry, issuer/audience, future `iat`, wrong algorithm, and missing/short secret.
- **Database:** `prisma/schema.prisma`, `prisma/seed.ts` — review only. No schema, migration, or seed change.

## 3. Security and authorization

- Protected entry points: every `app/admin/**` page calls `requireAdmin()` itself; `app/admin/layout.tsx` is shell only; every protected Server Action and mutating Route Handler calls the guard itself. A future `proxy.ts` would be an optional optimistic redirect only, never the boundary. `login`/`logout` remain intentionally public.
- Role/ownership: role and `isActive` are re-read from MySQL on every request in `getCurrentAdmin`; no role/admin flag, user id, or session id is accepted from a form, URL, or JSON as authority. User↔session id mismatch denies. There are no per-record owner IDs yet, so no IDOR surface in this feature; later CMS features must put ownership/eligibility in the model query.
- Input validation: login already validates with `validations/auth.ts` before any DB call. No new form input here. Any future Route Handler must validate its params/JSON with a Zod schema before calling a model.
- JWT: `jose` HS256 with a fixed allow-list; `iss`, `aud`, `exp`, `iat` (via `maxTokenAge` = 8h) enforced; minimal claims `sub` + `sid` only. `JWT_SECRET` stays server-only and ≥32 bytes; missing/short secret fails closed. No password, hash, email, role, or token goes to the browser or into logs/URLs/client storage.
- Session: one DB row per login keyed by `sid`; logout sets `revokedAt` and clears the HttpOnly/Lax/Path=/ cookie (Secure in production). On a **new** login, revoke this user's still-active rows and delete this user's expired rows before creating the new row — this is session fixation protection plus bounded cleanup, and it means a second sign-in ends the first one (documented trade-off for a one-admin site). Expiry and revocation are checked on every protected request; all denials return the same generic/401 response with no account detail.
- CSRF/same-origin: keep Next.js's built-in Server Action protection (POST only; Origin host compared to Host/`X-Forwarded-Host`). Do not configure permissive `allowedOrigins` or `Access-Control-Allow-Origin: *`. `assertSameOrigin(request)` requires the mutation's `Origin` host to equal the request `Host`; missing/mismatched origin fails closed. `X-Forwarded-For` must never be used as a trust or rate-limit key (spoofable). Where a trusted proxy rewrites Host, document that the proxy must preserve the public Host rather than widening the check.

## 4. Vitest cases (concrete; no browser E2E)

- `tests/session.test.ts` (extend, mocked Prisma):
  - `createSession` revokes this user's active rows (`updateMany` with `userId`, `revokedAt: null`) and deletes this user's expired rows (`deleteMany` with `expiresAt < now`) before inserting the new row and setting the cookie; old `sid` is then rejected by `getCurrentAdmin`.
  - `assertSameOrigin`: same Origin/Host passes; different host, missing Origin, malformed Origin, and `x-forwarded-for` spoofing fail closed.
  - Re-confirm existing denials still pass: revoked, expired, inactive, non-admin, user↔session mismatch, missing row, invalid token, and `requireAdmin()` redirect to `/login`.
- `tests/admin-authorization.test.ts` (new, Node environment with mocked `next/headers` + Prisma):
  - API-style pattern using `getCurrentAdmin()` returns 401 and no body/data for: no cookie, tampered/expired token, revoked/unknown session, inactive admin, non-admin, user↔session mismatch; returns the admin id (success) only for an active `ADMIN` with a live session. All denials are indistinguishable (no account enumeration).
  - Guard coverage: every `actions/**/*.ts` file except `actions/auth.ts`, and every `app/admin/**/page.tsx`, contains `requireAdmin()` — so a future unprotected action/page fails the test.
  - `next.config.ts` contains no `allowedOrigins` entry and no permissive CORS `*`; security headers remain present.
  - Logout revocation: after `revokeCurrentSession()`, a replayed token is rejected by `getCurrentAdmin()` and the cookie delete is called.
- `tests/auth.test.ts` — no new cases required; keep the existing positive and negative cases green as a regression guard.

## 5. Needs approval

- **New packages:** none — `jose`, `argon2`, Zod, Vitest and RTL are already installed. Do not add `server-only`, Redis, or an auth framework.
- **Database/schema/migration:** none — existing `User`/`Session` tables are sufficient. The rotation/cleanup uses `updateMany`/`deleteMany` on `Session` only; no column change and no migration run.
- **New folders:** none — use existing `lib/`, `tests/`, `actions/`, `app/admin/`.
- **External services:** none — no mail, provider, or shared session store.
- All code changes above (rotation/cleanup, `assertSameOrigin`, and the new tests) need explicit approval before `/develop` may touch them. Accepting the "second sign-in ends the first" trade-off is part of that approval.

## 6. Out of scope

- Generic multi-role/permission editor, customer accounts, branch/company permissions, device/session management UI.
- Public sign-up, refresh tokens, MFA/SSO, password-reset email, shared-store rate limiting.
- Any CMS content CRUD, media upload, public-site/menu changes, or the admin shell redesign (Features 4+).
- Adding `proxy.ts`, CSP tightening, a browser E2E framework (Playwright), or a real-database integration test.

## 7. How to verify

- `pnpm run test` (Vitest one-shot) — all existing and new tests pass.
- `pnpm run lint` — clean.
- `pnpm run typecheck` — clean.
- `pnpm run build` — production build passes.
- Single combined command: `pnpm run verify`. Also `pnpm exec prisma validate` (schema unchanged; no migration).
- Manual browser checklist (owner, no E2E tool): (1) signed out, open `/admin` → redirected to `/login`; (2) sign in → `/admin` loads; (3) sign in again in a second tab → the first tab's next admin action is denied; (4) sign out → `/admin` redirects again; (5) cookie in devtools is HttpOnly, SameSite=Lax, no Domain (Secure only under HTTPS/production); (6) a cross-origin POST to an admin mutation is rejected; (7) wrong password and unknown email show the identical generic message.

## 8. Status

`verified`

## 9. Verification record

- `pnpm verify` (`pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`) → exit 0; 6 files / 66 tests passed, ESLint clean, `tsc --noEmit` clean, production build passed (`/`, `/login`, `/_not-found` static; `/admin` dynamic).
- `pnpm exec prisma validate` → exit 0; schema unchanged, no migration run.
- `git status --short` / `git diff` reviewed: only `lib/session.ts`, `tests/session.test.ts`, `tests/auth.test.ts` modified, plus the new plan and `tests/admin-authorization.test.ts`. No secrets, hashes, tokens, or `.env` values in the diff; `requireAdmin()` still on `/admin`; no unsafe Prisma input or permissive CORS/origin config.
- During implementation the existing "rejects a tampered token" test proved flaky: changing the trailing base64url characters can leave the decoded signature unchanged. It now flips the first signature character (deterministic) and passed in the final gate; no assertion was weakened.
- Not executed by me: the 7-step manual browser checklist in section 7 (owner), and any real-database login/seed run. jsdom 31's Node ≥24.15 preference and Vite's `vite-tsconfig-paths` deprecation warning remain pre-existing, non-blocking notices.
