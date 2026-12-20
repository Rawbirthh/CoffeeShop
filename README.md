# CoffeeShop - coffee shop website and protected admin CMS

CoffeeShop is a small, content-managed marketing and menu website for one coffee shop, plus a protected admin area for the people who manage that content. The public site is what customers see; the admin app lets authorized staff update the site without editing source code.

- Product source of truth: [`project-overview.md`](project-overview.md)
- Engineering rules: [`AGENTS.md`](AGENTS.md)
- Workflow and commands: [`WORKFLOW.md`](WORKFLOW.md)
- Production deployment: [`docs/deployment.md`](docs/deployment.md)

## Product summary

The initial product is a **content-managed marketing and menu website**, not an online ordering platform.

### Primary audiences

- **Public visitors / customers:** browse the menu, read about the shop, view photos, and find contact details, location, and opening hours. No account is required.
- **Administrators:** sign in to a protected dashboard and manage the content shown on the public website.

### Product boundary

Out of scope for the initial roadmap: shopping cart, checkout, online payment, delivery, customer accounts, order history, POS integration, inventory/stock management, loyalty points, table reservations, and online ordering. Showing menu availability does not imply stock tracking. Multi-branch management is also out of scope.

## What works today

- **Live deployment:** the app runs on Vercel Hobby with TiDB Cloud (MySQL-compatible) and a private Vercel Blob store. See [`docs/deployment.md`](docs/deployment.md).
- **Public site:** CMS-driven public pages for `/`, `/menu`, `/about`, `/gallery`, and `/contact` with shared header/footer, light/dark theme toggle, and page metadata/social sharing fallbacks.
- **Public contact form:** `/contact` accepts validated messages (honeypot + in-memory rate limit). Submissions are stored for admin review; no email provider is configured.
- **Authentication:** `/login` accepts an email and password. Passwords are verified with Argon2id; login errors are generic and never reveal whether an account exists. There is no public sign-up route.
- **Session security:** a signed `jose` HS256 JWT is stored only in a server-set HttpOnly cookie. The token carries only the user ID (`sub`) and database session ID (`sid`), plus standard issuer/audience/time claims. No role, email, password, or permission data is in the token.
- **Revocation:** logout revokes the matching database session row and clears the cookie. Every protected request rechecks session revocation/expiry and the current `ADMIN` role and active flag from MySQL.
- **Admin CMS:** protected `/admin` dashboard plus media, settings, metadata, categories, menu items, homepage, about, gallery, contact, and messages inbox/detail screens. Every admin page/action enforces `requireAdmin()` on the server.
- **Security headers:** frame protection, MIME sniffing protection, referrer policy, and a CSP are set in `next.config.ts`.
- **Automated tests:** Vitest covers validation, auth/session behavior, actions/models, and key UI states. Tests run in one-shot mode; browser E2E is deliberately not installed.

## Media storage

- Admins upload images from `/admin/media` (protected by `requireAdmin()`).
- Allowed formats: JPEG, PNG, WebP. App-level max size: 4 MB (Vercel function bodies cap at 4.5 MB). Real type is detected from file bytes (magic numbers), not browser MIME/extension.
- Files are stored in a **private Vercel Blob store** with opaque UUID filenames; metadata is stored in the `Media` table. The store is private, so files are not directly public.
- Images are served by the controlled read route `/media/[filename]`, which streams bytes from Blob and only serves files that match a `Media` DB record.
- Delete is blocked when a media record is still referenced by site content.
- **Known limitation:** Next.js Server Actions default to a 1 MB request body, so new uploads above 1 MB are rejected before the action runs. Existing images are unaffected. See `docs/deployment.md`.

## Architecture

```text
Browser
   |
   |  GET/POST pages + Server Actions (cookie: coffeeshop_session)
   v
Vercel Hobby (Next.js 16 App Router, Server Components by default)
   |
   +--> VIEW      app/(site)/**, app/login/, app/admin/**
   +--> CONTROLLER actions/*.ts (Server Actions)
   +--> VALIDATION validations/*.ts (Zod)
   +--> MODEL     models/*.ts (plain Prisma query functions)
   +--> lib/      prisma.ts, auth.ts, session.ts, media-storage.ts, site-metadata.ts, contact-rate-limit.ts
                    |
                    +--> TiDB Cloud Serverless (production, MySQL-compatible)
                    |      Prisma 7 + @prisma/adapter-mariadb
                    |      TLS CA from TIDB_SSL_CA, 10s connect timeout
                    |
                    +--> MariaDB on XAMPP port 3309 (local development)
                    |
                    +--> Vercel Blob (private media store)
                           @vercel/blob put/get/del
```

Design rules:

- Data flows one way: **page/form -> Server Action -> Zod validation -> model -> database**.
- Prisma is called only from `models/` and the explicit auth/session helpers in `lib/`.
- Every admin page and every protected Server Action calls `requireAdmin()` itself. A layout check alone is never authorization.
- Authorization always uses the current database role and active state, never a role claim from the JWT.
- Public pages read CMS content from the database; admin writes call `revalidatePath` for affected pages.
- `redirect()` is never placed inside `try/catch`.
- Client Components are small and limited to state, events, effects, or Motion animation.

## Where the MVC pieces live

| MVC role | Location | Responsibility |
|---|---|---|
| View (public) | `app/(site)/**` | Public CMS-driven pages and shared site layout. |
| View (login) | `app/login/page.tsx`, `components/admin/login-form.tsx` | Sign-in page and client form. |
| View (admin) | `app/admin/**`, `components/admin/**` | Protected admin pages/forms/tables; each page calls `requireAdmin()` directly. |
| Controller | `actions/*.ts` | Server Actions; validate, authorize, call models, revalidate/redirect. |
| Validation | `validations/*.ts` | Zod schemas; single source of truth for form/input rules. |
| Model | `models/*.ts` | Plain functions that query Prisma. No Prisma calls in pages/components. |
| Infrastructure | `lib/prisma.ts` | PrismaClient + MariaDB driver adapter singleton. |
| Auth crypto | `lib/auth.ts` | Argon2id hashing/verification and `jose` JWT signing/verification. |
| Session | `lib/session.ts` | DB session rows, HttpOnly cookie, `requireAdmin()`, same-origin helper. |
| Data definition | `prisma/schema.prisma`, `prisma/migrations/` | Schema and committed migration history. |
| Bootstrap | `prisma/seed.ts`, `prisma.config.ts` | One-time admin seed and Prisma 7 CLI configuration. |
| Tests | `tests/`, `vitest.config.mts` | Unit/component/integration-style tests with mocked boundaries. |
| UI components | `components/ui/` | Generated shadcn/ui primitives; do not hand-edit. |

## Stack

| Layer | Technology |
|---|---|
| Runtime / language | Node.js 24 (argon2 needs >= 24.7), TypeScript strict |
| Framework | Next.js 16.5.1, App Router, React 19, Turbopack |
| Styling | Tailwind CSS v4, shadcn/ui, CSS tokens in `app/globals.css` |
| Motion / icons | `motion` (from `motion/react`), `lucide-react` |
| Hosting | Vercel Hobby (GitHub-driven deploys) |
| Database | TiDB Cloud Serverless (production, MySQL-compatible); MariaDB/XAMPP port 3309 (local) |
| Media storage | Vercel Blob, private store (`@vercel/blob`) |
| ORM | Prisma 7.10.1 (pinned), `@prisma/adapter-mariadb` |
| Validation | Zod 4 |
| Auth | Argon2id via `argon2`, JWT via `jose` 6 (HS256) |
| Tests | Vitest 5, `@vitejs/plugin-react`, jsdom, React Testing Library |
| Package manager | pnpm 12.23.0 (pinned in `package.json`); no mixed package managers |

## Local setup

### Prerequisites

- Node.js >= 24.7 and pnpm >= 12 (`corepack enable` if needed).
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

Media storage uses Vercel Blob in every environment. For local media work, run `pnpm dlx vercel env pull .env.local` after linking the project so `BLOB_READ_WRITE_TOKEN` is available.

### 3. Generate the client and migrate

```powershell
pnpm exec prisma generate
pnpm exec prisma migrate dev
pnpm exec prisma migrate status
```

For an existing local database, apply committed migrations with `pnpm exec prisma migrate deploy`. Prisma 7 reads `DATABASE_URL` from `prisma.config.ts`, which loads `.env` via `dotenv/config`.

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
| Database | `DATABASE_URL` | `mysql://USER:PASSWORD@127.0.0.1:3309/coffeeshop` locally; TiDB URL (no `sslcert`) in production. |
| Database TLS | `TIDB_SSL_CA` | Production only: CA certificate with literal `\n` between lines. |
| Blob storage | `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID` | Vercel adds store/OIDC variables when the Blob store is connected; locally use `vercel env pull`. |
| Auth | `JWT_SECRET` | Server-only random secret, at least 32 bytes. The app throws if it is missing or too short. |
| Token identity | `JWT_ISSUER`, `JWT_AUDIENCE` | Must match between signing and verification. |
| Metadata (optional) | `SITE_URL` | Server-only absolute site URL (`https://...`) used for canonical/OG metadata. Leave unset locally if not needed. |

There are no `NEXT_PUBLIC_` secrets, no refresh tokens, and no browser E2E framework.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Start the development server. |
| `pnpm build` | Production build. |
| `pnpm start` | Run the production build. |
| `pnpm lint` | Run ESLint. |
| `pnpm test` | Run Vitest once (`vitest run`). |
| `pnpm test:watch` | Run Vitest in watch mode during development. |
| `pnpm typecheck` | Run `tsc --noEmit`. |
| `pnpm run db:seed` | One-time interactive admin creation. |
| `pnpm run verify` | Run tests -> lint -> typecheck -> build in sequence. |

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

Vitest does not execute async Server Components as full browser flows. Tests therefore target server-side helpers, validation, actions/models, and client component states. Browser verification is a manual checklist, not a Playwright suite.

### Manual browser smoke checklist

1. Public pages: load `/`, `/menu`, `/about`, `/gallery`, and `/contact` on mobile and desktop widths; check header/mobile nav, skip link, focus visibility, images/alt text, and no layout overflow.
2. Contact form: submit invalid data (field errors shown), submit valid data (success message shown), and confirm no sensitive data is exposed.
3. Admin auth: while signed out, `/admin` redirects to `/login`. Wrong credentials show only a generic error. Correct seeded admin credentials reach `/admin`.
4. Admin logout: log out returns to `/login`; revisiting `/admin` redirects again.
5. Cookie check (DevTools -> Application -> Cookies): `coffeeshop_session` is HttpOnly, `SameSite=Lax`, path `/`, and Secure in production.
6. Admin CMS smoke: open media/settings/metadata/categories/menu items/homepage/about/gallery/contact/messages; make one safe edit and confirm the public page updates after refresh/revalidation.
7. Accessibility spot checks: keyboard-only navigation, visible focus, form labels/errors, and reduced-motion behavior.

## Limitations

- Login rate limiting is in-memory and single-process only. The key is normalized by email (it does not trust spoofable forwarded-IP headers). A multi-instance production deployment needs a shared store.
- Public contact-form rate limiting is also in-memory and single-process only (per-email + global cap).
- The CSP keeps `'unsafe-inline'` for Next.js inline bootstraps. This trade-off is documented in `next.config.ts`; nonce-based CSP is future hardening.
- No browser E2E framework, Redis, workers, or email delivery is included by design.
- The admin inbox stores contact messages in the database; there is no email notification workflow.
- Local verification may show engine/toolchain warnings depending on installed Node/pnpm versions; record actual command results when reporting.

## Docs

- `docs/deployment.md` - production architecture, migration steps, verification, and resolved deployment issues.
- `project-overview.md` - product scope, business rules, and feature roadmap.
- `AGENTS.md` - engineering rules, security requirements, and test gate.
- `WORKFLOW.md` - first-time and feature-by-feature OpenCode workflow.
- `.opencode/commands/` - `/setup`, `/architect`, `/develop`, `/review`, `/remember`, `/explain`, `/design`.
- `.opencode/skills/` - `nextjs-mvc`, `admin-cms`, and `ui-design` implementation guidance.
- `memory.md` - session handoff read with `/remember restore` and written with `/remember save`.
