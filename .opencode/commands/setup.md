---
description: First-time project setup (scaffold, database, JWT admin login, and Vitest)
agent: build
---

Set up this project from scratch using `AGENTS.md`. Load `nextjs-mvc` and `admin-cms`. Extra instructions: $ARGUMENTS

1. Inspect the current folder (`ls -la`, package.json if present, lockfile, and `git status`). If a Next.js app already exists, do not scaffold again; report what is missing and plan only those changes. Do not inspect any real `.env` file.
2. Ask together for the database (MySQL, PostgreSQL, or SQLite for local learning), package manager (default pnpm), and website name/subject. Wait for the answers.
3. Check current official documentation and installed versions for Next.js, Prisma 7, `jose`, `argon2`, and Vitest. Do not rely on old APIs.
4. Show ONE numbered setup plan with exact package names and commands. Include:
   - Next.js App Router, TypeScript, ESLint, Tailwind, and the selected package manager.
   - shadcn/ui and only the initial required components.
   - `zod`, Prisma 7 plus the selected database adapter, `jose`, and `argon2`.
   - Vitest, `@vitejs/plugin-react`, `jsdom`, `vite-tsconfig-paths`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, and `@testing-library/user-event` for unit/component testing.
   - A `vitest.config.mts`, `tests/setup.ts`, one starter test, `test`, `test:watch`, `typecheck`, and `verify` scripts. The `verify` command must run `vitest run`, lint, `tsc --noEmit`, and `next build` in sequence, adapted to the actual project scripts.
   - Database schema/migration and secure initial admin seed steps. Mark all new packages, files, folders, and schema changes for approval.
5. Wait for the owner's explicit `go`. Run the approved steps one by one; package installs and migrations still require their configured permission approval. If pnpm blocks native build scripts, ask the owner to approve only the required Prisma/argon2 scripts.
6. Create a simple MVC structure, `lib/prisma.ts`, `lib/auth.ts` (Argon2id + JWT with `jose`), `lib/session.ts` (HttpOnly cookie, DB-backed revocable session, `requireAdmin()`), `actions/auth.ts`, `/login`, a protected `/admin` page, disabled public sign-up, `.env.example`, Prisma schema, seed script, Vitest configuration, starter tests, and scripts. Use one-time admin creation with a secure interactive password prompt; never hard-code a password.
7. JWT implementation requirements: fixed allowed algorithm; validate signature, issuer, audience, expiry, and required claims; put only user ID and session ID plus standard claims in the token; set it only in a server-set HttpOnly cookie with Secure in production, SameSite=Lax, Path=/, no Domain; recheck session revocation and current admin role/active state against the database for every protected request. Do not use localStorage/sessionStorage.
8. Create `.env.example` with names and placeholders only, including `DATABASE_URL`, `JWT_SECRET`, `JWT_ISSUER`, and `JWT_AUDIENCE`. Tell the owner to create `.env` themselves and use a random JWT secret of at least 32 bytes. Never read or display `.env`.
9. Run the starter tests, lint, typecheck, and build. If any check fails, fix it and rerun. If blocked by missing owner-provided environment/database configuration, report it precisely and do not claim setup verified.
10. Tell the owner how to run migrations, seed the admin, start the app, and perform the manual `/login`, `/admin` signed-out redirect, successful admin access, and logout/revocation checks. Finish with the files in reading order and exact verification results.
