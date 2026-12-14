# CoffeeShop â€” coffee shop website and protected admin CMS

CoffeeShop is a small, content-managed marketing and menu website for one coffee shop, plus a protected admin area for the people who manage that content. The public site is what customers see; the admin app lets authorized staff update the site without editing source code.

The current repository contains the **foundation and security slice**: a working Next.js App Router app, secure administrator login/logout, a revocable database-backed session, and a protected `/admin` dashboard. The CMS content features (menu, gallery, settings, uploads, contact inbox) are planned in `project-overview.md` and are implemented one feature at a time.

- Product source of truth: [`project-overview.md`](project-overview.md)
- Engineering rules: [`AGENTS.md`](AGENTS.md)
- Workflow and commands: [`WORKFLOW.md`](WORKFLOW.md)

## Product summary

The initial product is a **content-managed marketing and menu website**, not an online ordering platform.

### Primary audiences

- **Public visitors / customers:** browse the menu, read about the shop, view photos, and find contact details, location, and opening hours. No account is required.
- **Administrators:** sign in to a protected dashboard and manage the content shown on the public website.

### Product boundary

Out of scope for the initial roadmap: shopping cart, checkout, online payment, delivery, customer accounts, order history, POS integration, inventory/stock management, loyalty points, table reservations, and online ordering. Showing menu availability does not imply stock tracking. Multi-branch management is also out of scope.

## What works today

- **Public site:** `/` renders a static CoffeeShop landing placeholder with shared header/footer.
- **Authentication:** `/login` accepts an email and password. Passwords are verified with Argon2id; login errors are generic and never reveal whether an account exists. There is no public sign-up route.
- **Session security:** a signed `jose` HS256 JWT is stored only in a server-set HttpOnly cookie. The token carries only the user ID (`sub`) and database session ID (`sid`), plus standard issuer/audience/time claims. No role, email, password, or permission data is in the token.
- **Revocation:** logout revokes the matching database session row and clears the cookie. Every protected request rechecks session revocation/expiry and the current `ADMIN` role and active flag from MySQL.
- **Admin shell:** `/admin` calls `requireAdmin()` itself and renders a simple dashboard placeholder. The admin layout only supplies navigation/logout chrome; it is not the security boundary.
- **Security headers:** frame protection, MIME sniffing, referrer policy, and a CSP are set in `next.config.ts`.
- **Automated tests:** Vitest covers Argon2id hashing, valid/tampered/expired/wrong-issuer/wrong-audience/missing-claim JWTs, and login validation failures. Tests run in one-shot mode; browser E2E is deliberately not installed.

## Media storage

- Admins upload images from /admin/media (protected by equireAdmin()).
- Allowed formats: JPEG, PNG, WebP. Max size: 5 MB. Real type is detected from file bytes (magic numbers), not browser MIME/extension.
- Files are stored privately in storage/uploads/media/ (outside public/) with opaque UUID filenames. Metadata is stored in the Media table.
- Images are served by the controlled read route /media/[filename], which only serves files that match a Media DB record.
- Delete is blocked when a media record is still referenced by site content (reference checks are extended by later CMS features).

## Feature roadmap

Implemented one feature at a time, in the order defined in `project-overview.md`:

1. **Phase 0 â€” Foundation and security:** project foundation, administrator authentication, authorization/session security, admin shell (this repository's current slice).
2. **Phase 1 â€” CMS:** media library, site identity/settings, menu categories, menu items with prices/availability, homepage content, about/story, gallery, contact/location/hours.
3. **Phase 2 â€” Public website:** layout/navigation/footer, homepage, menu, about, gallery, contact page.
4. **Phase 3 â€” Polish:** metadata/social sharing, optional customer contact form + admin inbox, final accessibility/performance/security hardening.

## Architecture

```text
Browser
   |
   |  GET/POST pages + Server Actions (cookie: coffeeshop_session)
   v
Next.js 16 App Router (Server Components by default)
   |
   +--> VIEW      app/(site)/**, app/login/, app/admin/**
   +--> CONTROLLER actions/auth.ts (Server Actions)
   +--> VALIDATION validations/auth.ts (Zod)
   +--> MODEL     models/user.ts (plain Prisma query functions)
   +--> lib/      prisma.ts, auth.ts, session.ts
                    |
                    v
              MySQL on XAMPP port 3309 (coffeeshop)
              via Prisma 7 + @prisma/adapter-mariadb
```

Design rules:

- Data flows one way: **page/form â†’ Server Action â†’ Zod validation â†’ model â†’ database**.
- Prisma is called only from `models/` and the explicit auth/session helpers in `lib/`.
- Every admin page and every protected Server Action calls `requireAdmin()` itself. A layout check alone is never authorization.
- Authorization always uses the current database role and active state, never a role claim from the JWT.
- Public pages stay static where possible; admin writes will call `revalidatePath` for every page they change (there are no content writes yet).
- `redirect()` is never placed inside `try/catch`.
- Client Components are small and limited to state, events, effects, or Motion animation.

## Where the MVC pieces live

| MVC role | Location | Responsibility |
|---|---|---|
| View (public) | `app/(site)/layout.tsx`, `app/(site)/page.tsx` | Shared public chrome and static home page. |
| View (login) | `app/login/page.tsx`, `components/admin/login-form.tsx` | Sign-in page; the form is the only Client Component so far. |
| View (admin) | `app/admin/layout.tsx`, `app/admin/page.tsx` | Admin shell and protected dashboard; the page calls `requireAdmin()` directly. |
| Controller | `actions/auth.ts` | `login` and `logout` Server Actions; validate, rate-limit, authenticate, create/revoke session, redirect. |
| Validation | `validations/auth.ts` | Zod schemas; the single source of truth for form rules. |
| Model | `models/user.ts` | Plain functions that query Prisma. No Prisma calls in pages or components. |
| Infrastructure | `lib/prisma.ts` | PrismaClient + MariaDB driver adapter singleton. |
| Auth crypto | `lib/auth.ts` | Argon2id hashing/verification and `jose` JWT signing/verification. |
| Session | `lib/session.ts` | DB session rows, HttpOnly cookie, `requireAdmin()`. |
| Data definition | `prisma/schema.prisma`, `prisma/migrations/` | `User`, `Session`, and the `Role` enum; committed migration history. |
| Bootstrap | `prisma/seed.ts`, `prisma.config.ts` | One-time admin seed and Prisma 7 CLI configuration. |
| Tests | `tests/`, `vitest.config.mts` | Unit/component tests with mocked environment values. |
| UI components | `components/ui/` | Generated shadcn/ui primitives; do not hand-edit. |

Laravel comparison: a model function is roughly an Eloquent query, a Server Action is roughly a controller method, a Zod schema is roughly a FormRequest, `layout.tsx` is roughly a Blade layout, a Server Component is a Blade view rendered on the server, and `requireAdmin()` is an authorization middleware/policy check that must be invoked at each data boundary.

## Stack

| Layer | Technology |
|---|---|
| Runtime / language | Node.js 24 (argon2 needs â‰¥ 24.7), TypeScript strict |
| Framework | Next.js 16.5.1, App Router, React 19, Turbopack |
| Styling | Tailwind CSS v4, shadcn/ui, CSS tokens in `app/globals.css` |
| Motion / icons | `motion` (from `motion/react`), `lucide-react` |
| Database | MySQL/MariaDB on XAMPP port 3309 |
| ORM | Prisma 7.10.1 (pinned), `@prisma/adapter-mariadb` |
| Validation | Zod 4 |
| Auth | Argon2id via `argon2`, JWT via `jose` 6 (HS256) |
| Tests | Vitest 5, `@vitejs/plugin-react`, jsdom, React Testing Library |
| Package manager | pnpm 12.23.0 (pinned in `package.json`); no mixed package managers |

## Local setup

### Prerequisites

- Node.js â‰¥ 24.7 and pnpm â‰¥ 12 (`corepack enable` if needed).
- XAMPP with MySQL/MariaDB started on **port 3309**.
- A MySQL database named `coffeeshop` (create it in phpMyAdmin before migrating).

### 1. Install

```powershell
cd C:\Users\Asus\Desktop\CoffeeShop
pnpm install
```

If pnpm reports ignored native build scripts, approve **only** the ones this project needs (`argon2`, `@prisma/engines`, `prisma`, `esbuild`). They are already listed in `pnpm-workspace.yaml`.

### 2. Configure the environment

```powershell
Copy-Item .env.example .env
notepad .env
```

Fill in your own MySQL credentials and generate a strong signing secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env` and never paste its values into chat or source files. `.env.example` contains placeholders only.

### 3. Generate the client and migrate

```powershell
pnpm exec prisma generate
pnpm exec prisma migrate dev --name init
pnpm exec prisma migrate status
```

The committed initial migration is `prisma/migrations/20261214040632_init/migration.sql`. Prisma 7 reads `DATABASE_URL` from `prisma.config.ts`, which loads `.env` via `dotenv/config`.

### 4. Create the first administrator

```powershell
pnpm run db:seed
```

The seed prompts privately for display name, email, password, and confirmation. It refuses to run a second time while an ADMIN account exists, requires a password of at least 10 characters, and never hard-codes credentials.

### 5. Run the app

```powershell
pnpm dev
```

Open <http://localhost:3000>. Sign in at `/login` with the seeded admin account.

## Environment variables

Source of truth: `.env.example` (names and placeholders only).

| Area | Key variables | Notes |
|---|---|---|
| Database | `DATABASE_URL` | `mysql://USER:PASSWORD@127.0.0.1:3309/coffeeshop` for local XAMPP. |
| Auth | `JWT_SECRET` | Server-only random secret, at least 32 bytes. The app throws if it is missing or too short. |
| Token identity | `JWT_ISSUER`, `JWT_AUDIENCE` | Must match between signing and verification. |

There are no `NEXT_PUBLIC_` secrets, no refresh tokens, no Redis, and no separate test database in this slice.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Start the development server on port 3000. |
| `pnpm build` | Production build. |
| `pnpm start` | Run the production build. |
| `pnpm lint` | Run ESLint. |
| `pnpm test` | Run Vitest once (`vitest run`). |
| `pnpm test:watch` | Run Vitest in watch mode during development. |
| `pnpm typecheck` | Run `tsc --noEmit`. |
| `pnpm run db:seed` | One-time interactive admin creation. |
| `pnpm run verify` | Run tests â†’ lint â†’ typecheck â†’ build in sequence. |

### Prisma workflow

```powershell
pnpm exec prisma validate
pnpm exec prisma generate
pnpm exec prisma migrate dev --name <change_name>
pnpm exec prisma migrate status
pnpm exec prisma migrate deploy
pnpm exec prisma db seed
```

Rules: never edit an applied migration, never use `db push` for production, and review data-destructive changes before applying them.

## Tests / quality checks

```powershell
pnpm run verify
```

`verify` is the required gate: Vitest in one-shot mode, ESLint, TypeScript, then a production build. A feature is not called complete when any of those steps fails or is skipped.

Vitest does not execute async Server Components as full browser flows. Tests therefore target server-side helpers, validation, and client form states. Browser verification is a manual checklist, not a Playwright suite.

### Manual browser smoke checklist

1. `/` loads the CoffeeShop public page without authentication.
2. `/admin` while signed out redirects to `/login`.
3. Wrong email/password shows only `Invalid email or password.` (no account-existence hint).
4. Correct seeded admin credentials reach `/admin`.
5. Log out returns to `/login`; revisiting `/admin` redirects again.
6. DevTools â†’ Application â†’ Cookies: `coffeeshop_session` is HttpOnly, `SameSite=Lax`, path `/`, and Secure in production.
7. Check `/login` at mobile width and with keyboard-only focus.

## Limitations

- This is the foundation/auth slice. CMS content tables, uploads, gallery, menu management, and the customer contact form are **not implemented yet**; see `project-overview.md`.
- Login rate limiting is in-memory and single-process only. A multi-instance deployment needs a shared store; the rate key currently trusts `x-forwarded-for` and should be tied to a trusted proxy source.
- The CSP keeps `'unsafe-inline'` for Next.js inline bootstraps. This trade-off is documented in `next.config.ts`; nonce-based CSP is future hardening.
- No browser E2E framework, Redis, workers, or email delivery is included by design.
- `jsdom 31` prefers Node â‰¥ 24.15 while the documented floor here is 24.7; the current test suite passes on Node 24.13. Updating Node later removes the warning.
- The public home page is an intentional static placeholder until the content features are built.

## Docs

- `project-overview.md` â€” product scope, business rules, and feature roadmap.
- `AGENTS.md` â€” engineering rules, security requirements, and test gate.
- `WORKFLOW.md` â€” first-time and feature-by-feature OpenCode workflow.
- `.opencode/commands/` â€” `/setup`, `/architect`, `/develop`, `/review`, `/remember`, `/explain`, `/design`.
- `.opencode/skills/` â€” `nextjs-mvc`, `admin-cms`, and `ui-design` implementation guidance.
- `memory.md` â€” session handoff read with `/remember restore` and written with `/remember save`.

