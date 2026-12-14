# Website + admin panel (Next.js): agent rules

This is a small content website with an admin area where an admin manages site content. The owner is new to Next.js and reads the code. Prefer simple, readable code over clever abstractions or unnecessary packages.

Style defaults are guidance, not law. The **Hard rules** and **Security rules** are not negotiable.

## Stack

Confirm the site details, database, and package manager with `/setup`. Do not silently change the selected stack.

- Next.js (latest stable, App Router), TypeScript, React, Tailwind CSS v4, shadcn/ui, `motion` (import from `motion/react`), `lucide-react`, `next/font`, and `next/image`.
- Zod for server-side input validation; Prisma 7 for database access.
- **JWT authentication using `jose`** and **Argon2id password hashing using `argon2`**. Do not add an authentication framework; use the specified JWT and password-hashing libraries directly unless the owner explicitly changes this requirement.
- **Vitest is mandatory** for automated unit/component/integration tests. Use React Testing Library for component tests. Do not add a browser E2E framework.
- Use the package manager shown by the lockfile (the owner normally uses pnpm). Never mix package managers. For pnpm, use `pnpm exec` for installed tools and `pnpm dlx` for one-off tools.
- Check current installed Next.js, Zod, Prisma, `jose`, `argon2`, and Vitest versions and their current docs/types before writing version-sensitive code. Do not copy obsolete APIs from memory.
- pnpm 10 may skip dependency build scripts until approved. If it reports ignored scripts for native packages such as `argon2` or Prisma, explain the prompt and ask the owner to approve only the required package scripts. Never bypass this silently.
- Not used unless the owner asks: Redux/Zustand, TanStack Query, axios, react-hook-form, styled-components, tRPC, GraphQL, rich-text editors, service/repository layers, browser E2E tools.

## Architecture: simple MVC

```text
app/                  VIEW: pages (Server Components by default)
  (site)/             public pages + shared navbar/footer layout
  admin/              admin pages; each page calls requireAdmin()
  login/page.tsx
components/
  ui/                 shadcn components (generated; don't hand-edit)
  site/               components used by public pages
  admin/              forms and tables used by the admin
actions/              CONTROLLER: Server Actions; protected actions call requireAdmin()
models/               MODEL: plain functions that call Prisma, one file per table
validations/          Zod schemas, one file per form
lib/                  prisma.ts, auth.ts (Argon2 + JWT), session.ts (cookie + requireAdmin)
prisma/schema.prisma
prisma/seed.ts         one-time admin creation; never hard-code credentials
tests/                Vitest tests for auth, validation, models/actions, and components
vitest.config.mts
```

- Keep the existing repository layout if it already follows a consistent MVC pattern; do not create duplicate `actions/` or `tests/` directories.
- Data flows one way: page or form -> action -> validation -> model -> database.
- Only models call Prisma, except the small, explicit session/authentication queries in `lib/session.ts` when required to verify or revoke a session. Do not scatter Prisma calls through pages or components.
- Validation lives in `validations/`. Types come from `z.infer` and Prisma; do not create a generic types folder.
- Do not create `services/`, `repositories/`, `hooks/`, `store/`, `context/`, `helpers/`, or barrel `index.ts` files unless the owner approves a concrete need.
- Laravel map: model function ~ Eloquent query; Server Action ~ controller method; Zod schema ~ FormRequest; `layout.tsx` ~ Blade layout; Server Component ~ Blade view rendered on the server; `requireAdmin()` ~ authorization middleware/policy check.

## Code style

- Write plain functions with clear names and early returns. Avoid generics, higher-order components, custom hooks, or abstractions unless reused in 3+ places.
- Keep files focused. Put a page's markup in the page. Extract a component when reused or when a file becomes difficult to follow (roughly 150 lines is a prompt to review, not a hard limit).
- Server Components by default. Add `"use client"` only for state, effects, event handlers, or Motion animation; keep the client part small.
- Forms use `<form action={...}>` with `useActionState` where suitable. Show field errors next to the field.
- Styling is Tailwind classes plus shadcn components. Keep design tokens in `app/globals.css`.
- Add short comments on Next.js-specific lines the first time they appear in a file; do not comment obvious code.
- Do not refactor, rename, or reformat unrelated code.

## Security rules (mandatory)

### Authentication and passwords

1. Hash passwords with **Argon2id** through the maintained `argon2` package. Never store, log, email, or return plaintext passwords. Never use MD5, SHA-1, or a fast general-purpose hash for passwords.
2. Start from OWASP's Argon2id minimum of 19 MiB memory, 2 iterations, and parallelism 1; benchmark on the target environment and tune upward when practical. Keep the algorithm and parameters centralized in `lib/auth.ts`.
3. Use `jose` for JWT signing and verification. Fix the allowed algorithm in code (for example HS256); never trust an algorithm selected by an untrusted token header. Validate signature, issuer, audience, expiry, issued-at/clock constraints, and required claims.
4. JWT claims must be minimal: subject/user ID and session ID, plus standard issuer/audience/time claims. Do not put passwords, password hashes, email, permissions, or role claims in the token. Read current role and active status from the database during authorization.
5. Sign JWTs with a strong random server-only secret (at least 32 random bytes for an HMAC key). Use a dedicated environment variable such as `JWT_SECRET`; never prefix secrets with `NEXT_PUBLIC_`, print them, commit them, or read `.env` files.
6. Store the JWT only in a server-set cookie. Require `httpOnly: true`, `secure: true` in production, `sameSite: "lax"` (or stricter when compatible), `path: "/"`, no `Domain`, and an expiry matching the token. Never store tokens in localStorage/sessionStorage, expose them in JSON, put them in URLs, or read them from client JavaScript.
7. Keep JWT lifetime bounded (default maximum 8 hours for this small admin site). Do not add refresh-token complexity unless the owner approves it.
8. Use a database session row identified by the JWT's session ID. The token itself is not stored. On every protected request, verify the JWT, check the session exists and is not revoked/expired, and load the current user to confirm the account is active and still has the ADMIN role. Logout revokes the current session and clears the cookie. This keeps JWT authentication revocable.
9. Keep public sign-up disabled. Create the first admin through a one-time seed/setup flow that prompts securely for credentials; do not hard-code default credentials or store passwords in `.env`.
10. Login responses must not reveal whether an email/account exists. Apply rate limiting to login attempts; do not rely on an in-memory-only limiter in a multi-instance production deployment.

### Authorization and request safety

11. Every protected admin page calls `requireAdmin()` itself. Every protected Server Action and mutating Route Handler calls it itself. A layout or `proxy.ts` check is only a navigation convenience and never replaces the check at the data/action boundary.
12. Deny by default. Check authorization on the server, not by hiding buttons. For records owned by a user or related to a specific entity, enforce ownership/permission in the action/model query to prevent IDOR; never trust IDs from hidden form fields.
13. Validate every form, query, route parameter, and external payload with its Zod schema before it reaches a model. Never pass raw `FormData` or untrusted JSON directly to Prisma.
14. For cookie-authenticated state changes, retain Next.js Server Action origin protections. For custom Route Handlers, validate `Origin`/CSRF protections for mutations. Do not disable same-origin protections or add permissive `Access-Control-Allow-Origin: *` as a workaround.
15. Never send password hashes, JWTs, session IDs, secrets, or internal fields to the browser. Use explicit Prisma `select` objects or safe response DTOs.
16. Do not use `dangerouslySetInnerHTML` with admin- or visitor-written content. React escapes text by default; keep it that way.
17. Public forms validate on the server, include a honeypot where appropriate, rate-limit abuse, and never show raw database errors.
18. Add secure response headers (at minimum frame protection, MIME sniffing protection, referrer policy, and a sensible CSP appropriate to the app). Do not weaken CSP/security headers to make a third-party script work without explaining the trade-off and asking the owner.
19. Keep secrets in `.env` only. Maintain `.env.example` with placeholder names and descriptions only. Never open, print, search, or inspect `.env`, `.env.local`, or other real secret files. The owner creates and fills them.

## Automated testing and completion gate

- **Vitest is required before the project is considered set up.** Configure Vitest and add a starter test in the initial `/setup` work.
- Add or update tests for every meaningful behavior change. For security-sensitive work, include positive and negative tests, not just the happy path.
- Test authentication: correct password succeeds; wrong password fails; Argon2id hashes are used; JWT signature/expiry/issuer/audience failures are rejected; revoked/expired sessions are rejected; inactive/non-admin accounts are denied; logout revokes and clears the session.
- Test authorization: signed-out requests are denied/redirected; every admin Server Action protects itself; non-admin users are denied; ownership checks block IDOR; invalid input is rejected before database writes; public sign-up remains disabled.
- Test form validation, model/action behavior, and relevant UI interactions. Use mocked Prisma by default for unit tests. Any real-database integration test must use a separate explicitly configured test database, never the owner's normal or production database.
- Use Vitest one-shot mode in verification (`vitest run`), not watch mode. Add `test` and `test:watch` scripts and a `verify` script that runs tests, lint, typecheck, and production build in sequence (using the actual project's script names).
- **Do not declare work done or mark a plan `verified` unless the required automated test suite, lint, typecheck, and required build all pass.** If a check cannot run, report the exact blocker and mark verification `blocked`; never say it passed, skip it silently, or weaken/delete a test to hide a failure.
- Re-run the full verification gate after fixing a failure. Report exact commands and results.
- Vitest does not currently execute async Server Components as browser flows. Test their underlying data/auth helpers and Server Actions where practical, then provide a manual browser smoke checklist to the owner. Do not add a browser E2E framework.

## Working style

- Ask before: installing/removing packages, changing `prisma/schema.prisma` or running migrations, deleting files, or changing git history. The OpenCode permission rules also prompt for these.
- For anything touching more than about 3 files or the database, run `/architect` first. It writes a plan in `docs/plans/` and waits for explicit approval. `/develop` implements only an approved plan.
- `/architect` plans must include concrete Vitest cases and the full verification command.
- `memory.md` is a handoff written by `/remember save` and read only by `/remember restore`. Treat it as unverified until checked against the repo.
- Build features in this order: validation -> model -> action -> page/component -> tests (tests may be written first when following TDD).
- `redirect()` throws on purpose; never put it inside `try/catch`.
- Public pages stay static when possible. Admin writes call `revalidatePath` for every page they change. Do not add caching features unless asked.
- When done, end with: what changed in plain words, files in reading order with one line each, exact verification results, any browser checks the owner should perform, and any new Next.js idea with its Laravel comparison.
- If a request is unclear, make the simplest safe choice and state it. Ask at most one question when required.

## Commands and skills

Commands: `/setup`, `/architect`, `/develop`, `/review`, `/remember save|restore`, `/explain`, `/design`. Load `nextjs-mvc` for app/actions/models/validations work, `admin-cms` for login/admin/content/contact work, and `ui-design` for visual work.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
