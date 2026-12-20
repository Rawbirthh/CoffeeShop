# Production Deployment — Vercel + TiDB Cloud + Vercel Blob

Status: **deployed** from `main`; full verification gate passing. Last verified 2026-12-20.

Live URL: `https://coffee-shop-pied-eight.vercel.app`

This document records the production architecture, the migration steps, the code changes required by the hosted environment, and the problems that were diagnosed and solved along the way. It is written so it can also be used as a project write-up on a résumé.

## 1. Architecture

```text
Visitor
   |
   v
Vercel Hobby (Next.js 16 App Router)
   |  Server Components, Server Actions, /media/[filename] route
   |
   +--> TiDB Cloud Serverless (MySQL-compatible, free tier)
   |       Prisma 7 + @prisma/adapter-mariadb
   |       TLS via TIDB_SSL_CA, 10s connect timeout
   |
   +--> Vercel Blob (private store: coffeeshop-media)
           @vercel/blob put/get/del
```

Local development still uses MariaDB/XAMPP on port 3309, but media storage now uses Vercel Blob in every environment.

Why this stack:

- **Vercel Hobby** — free, native Next.js hosting, GitHub-driven deploys, no card required.
- **TiDB Cloud Serverless** — free MySQL-compatible database, so the Prisma provider, adapter, schema, and existing data did not need to be converted to PostgreSQL.
- **Vercel Blob** — free Hobby allowance (1 GB storage, 10k reads, 2k writes per month), no separate payment method. Replaced Cloudflare R2 because R2 required a card on file.
- Private blobs are streamed through the existing `/media/[filename]` route, so public image URLs and the `Media` table's `storedFilename` values stayed unchanged.

## 2. Code changes required by hosting

| File | Change | Reason |
|---|---|---|
| `lib/media-storage.ts` | Replaced `node:fs` with `@vercel/blob` `put`/`get`/`del`; kept the same exported function names | Vercel's filesystem is read-only; admin uploads must go to object storage |
| `validations/media.ts` | `MAX_MEDIA_BYTES` 5 MB -> 4 MB | Vercel function request bodies cap at 4.5 MB |
| `lib/prisma.ts` | Build adapter from URL + `TIDB_SSL_CA` when a CA is present; `connectTimeout: 10000` | No local CA file on Vercel; cross-region connect takes >1s |
| `package.json` | `postinstall: prisma generate`; `build: prisma generate && next build` | Generated client lives in gitignored `/generated` and was missing on Vercel |
| 3 migration SQL files | Removed `DEFAULT ''` from 6 `TEXT` columns | MariaDB allows it; TiDB rejects it (error 1101) |
| `tests/media-storage.test.ts` | Mock `@vercel/blob` instead of `node:fs` | Keep unit coverage of upload/read/delete |
| `tests/prisma-adapter.test.ts` | New test for CA parsing and 10s timeout | Cover the Vercel-specific adapter configuration |

No auth, role, session, admin UI, or schema-model changes were needed.

## 3. Data and media migration

### Database (MariaDB -> TiDB)

1. Created a free TiDB Serverless cluster with a database named `coffeeshop`.
2. Applied the committed migrations with `prisma migrate deploy` against TiDB (after the TEXT-default fix).
3. Exported **data only** from local MariaDB with `mysqldump --no-create-info`.
4. Filtered the dump to keep only complete `INSERT` statements, deliberately excluding:
   - `Session` rows (old sessions are tied to the old JWT secret),
   - `_prisma_migrations` rows (TiDB already had its own 15 migration records).
5. Imported with `prisma db execute --file`.
6. Verified row counts and that the `id = 1` singletons (`SiteSettings`, `HomepageContent`, `AboutContent`, `ShopContact`, `PageMetadata`) were preserved.

Explicit IDs had to be preserved on import: those singleton rows are read by fixed `where: { id: 1 }` queries. The admin user row came along with the data, so the one-time seeder was not needed.

### Images (55 files)

- Uploaded all files from `storage/uploads/media/` into the private Blob store **with the exact same UUID filenames**, because the database stores `storedFilename`. Existing image URLs therefore kept working.
- Admin uploads of new images now write to Blob through the existing Server Actions.

## 4. Environment variables

Set in **Vercel -> Project -> Settings -> Environment Variables** (Production):

| Key | Purpose |
|---|---|
| `DATABASE_URL` | TiDB MySQL URL, password URL-encoded via `encodeURIComponent`, **no `sslcert` parameter** |
| `TIDB_SSL_CA` | CA certificate contents with literal `\n` between lines; the adapter converts them to real newlines |
| `JWT_SECRET` | Fresh random secret (>=32 bytes), generated with `crypto.randomBytes(32)` |
| `JWT_ISSUER`, `JWT_AUDIENCE` | Optional; defaults are `coffeeshop` / `coffeeshop-admin` |
| `SITE_URL` | Optional; canonical/OG metadata base URL |
| `BLOB_STORE_ID`, `BLOB_WEBHOOK_PUBLIC_KEY`, `VERCEL_OIDC_TOKEN` | Added automatically by connecting the Blob store; the SDK authenticates via OIDC |

Secrets are never committed, printed, or pasted into source files. `.env.example` contains placeholder names only.

## 5. Verification

Exact command and result of the final gate:

```powershell
pnpm verify
```

- Vitest: **73 test files, 517 tests passed**
- ESLint: **0 errors**, 15 pre-existing warnings
- TypeScript: clean (`tsc --noEmit`)
- Next.js production build: passed

The same gate runs again on GitHub Actions for every push to `main`.

## 6. Problems diagnosed and solved

| Symptom | Root cause | Fix |
|---|---|---|
| Migration failed: `BLOB/TEXT column 'longDescription' can't have a default` | MariaDB allows `DEFAULT ''` on TEXT; TiDB forbids it | Removed the database-level defaults (Prisma still supplies `""` from the schema) |
| `INSERT ... VALUES` SQL syntax error on import | The dump formats inserts across multiple lines; the first filter dropped the value rows | State-machine filter that keeps lines until the statement's `;` |
| Build failed: `Can't resolve '@/generated/prisma/client'` | Generated client is gitignored and absent on Vercel | `prisma generate` in `postinstall` and `build` |
| `P2039 / 45028` pool failure — first round | `DATABASE_URL` still contained the placeholder password; TiDB returned "Access denied" but Prisma hid it in `cause: [Object]` | Regenerated the URL with the real URL-encoded password and set it via CLI |
| Same pool failure — second round | MariaDB driver's **1-second** default connect timeout was too short from Vercel (US) to TiDB (Singapore); hidden cause: `failed to create socket after 1000ms` | `connectTimeout: 10000` on the Vercel adapter path |
| Cloudflare R2 activation required a card | Free tier still requires a payment method on file | Switched to Vercel Blob (no card, included in Hobby) |
| `Body exceeded 1 MB limit` on new image upload | Next.js Server Actions have a separate **1 MB** body default, stricter than the app's 4 MB and Vercel's 4.5 MB | **Known limitation** — see below |

Diagnostic technique worth noting: TiDB/Prisma surfaced connection failures only as a generic "pool failed" message. The real cause was found by reproducing the query locally with the exact deployed values and serializing `error.meta.driverAdapterError.cause`. A temporary log was added, read from Vercel Runtime Logs, then removed.

## 7. Known limitations

- **New image uploads larger than 1 MB are rejected** by Next.js's default Server Action body limit before the action runs. Remaining options: raise `serverActions.bodySizeLimit` to ~4 MB (under Vercel's 4.5 MB cap), or upload directly from the browser to Blob. Existing images are unaffected because they were uploaded directly to the store.
- Vercel Hobby has hard usage caps (no buying extra usage): Blob 10k reads / 2k writes per month. The `/media/[filename]` route sends a one-year immutable cache header, so normal traffic is mostly served from Vercel's CDN.
- Login and contact-form rate limiting are in-memory and single-process; a multi-instance deployment would need a shared store.
- The CSP intentionally keeps `'unsafe-inline'` for Next.js inline bootstraps.

## 8. Manual browser smoke checklist

1. `/`, `/menu`, `/about`, `/gallery`, `/contact` — images load, no broken image icons.
2. `/login` with the imported admin account, then `/admin/media` — all images are listed.
3. Upload a **small** (<1 MB) new image from admin and confirm it appears on a public page.
4. Log out; revisiting `/admin` redirects to `/login`.
5. Check mobile width, dark/light theme, and reduced-motion behavior.

## 9. Résumé-ready summary

- Deployed a Next.js 16 CMS to Vercel with a free MySQL-compatible TiDB Cloud database and private Vercel Blob object storage — zero ongoing hosting cost.
- Migrated an existing MariaDB database and 55 uploaded images to the hosted stack without changing the public URLs, Prisma schema, or admin workflow; skipped reseeding by preserving user and singleton rows with explicit IDs.
- Diagnosed and fixed several environment-specific failures: TiDB's TEXT-default incompatibility, a gitignored generated Prisma client, a hidden wrong-credential error, and a 1-second cross-region connect timeout.
- Kept the required quality gate green throughout: Vitest, ESLint, TypeScript, and production build (`pnpm verify`: 73 files / 517 tests).
