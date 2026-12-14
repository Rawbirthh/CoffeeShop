# Feature 4 — Admin application shell and dashboard

Status: `approved`

## 1. Goal

- **Visitor (public):** no visible change. Public pages (`/`, `/login`) keep their current behavior.
- **Admin:** after signing in, the admin sees a protected workspace shell with a clear sidebar/navigation, page title area, account area, and logout action. The dashboard (`/admin`) gives a calm overview: a welcome heading, short guidance, and a small set of safe status/quick-link cards (public site, dashboard, and "content sections coming soon" indicators) so the admin knows where content management will appear. No fake CRUD screens.
- **Design direction (admin, functional/clean):** reuse existing shadcn/tokens in `app/globals.css` (neutral slate/stone tokens already present). Typography stays Geist sans (already loaded) with a stronger page-title scale (`text-2xl`/`text-3xl`, tight tracking). Layout concept: left sidebar (desktop) + top bar with mobile menu trigger (small screens) + content area with max width.

```text
Desktop
+------------------------------------------------------+
| [CoffeeShop Admin]                Admin  [Log out]   | top bar
+------------+-----------------------------------------+
| Dashboard  |  Dashboard                              |
| — Content  |  "Manage your coffee shop website..."   |
|  (soon)    |  [Public site] [Account] [CMS status]   |
|            |  [Coming next: menu, pages, gallery...] |
+------------+-----------------------------------------+

Mobile: top bar + "Menu" button reveals nav; content stacks.
```

Memorable element: a small "workspace status" card row that makes the empty CMS feel intentional (clear "coming in next features" labels) rather than broken. No decorative animation in admin (per `admin-cms`).

## 2. Files

### Validation
- None. No new form/input payloads. Logout already uses the existing protected Server Action.

### Model
- None new. No Prisma schema change. Dashboard reads no sensitive DB records in v1 (see Security). If a later approved revision adds counts, they must go through `models/` with bounded `count()` queries.

### Action / shared server code
- `actions/auth.ts` — **no change** (logout remains the only action; already protects itself by revoking session/cookie).
- `lib/session.ts` — **no change** (`requireAdmin()` remains the guard).

### Pages / Components
- `app/admin/layout.tsx` — update shell: responsive sidebar + top bar + main content container; renders nav items and account/logout area. **Shell only; no auth/role logic.**
- `app/admin/page.tsx` — update dashboard page; keep `await requireAdmin()` as first line; render dashboard overview cards/links.
- `components/admin/admin-nav.tsx` — **new** small client component only if needed for mobile nav open/close state (uses existing `Button`; accessible `aria-expanded`/`aria-controls`, keyboard/Escape close). If mobile nav can be done with a simple details/disclosure pattern, prefer no client component.
- `components/admin/admin-nav-items.tsx` (or inline constant in layout) — **new** tiny shared nav definition used by sidebar/mobile nav. Items: `Dashboard` (`/admin`, implemented). Future sections listed as disabled/non-link labels with "Soon" badge/text: Site settings, Media, Menu categories, Menu items, Homepage, About page, Gallery, Contact details. No links to unimplemented routes.
- `components/ui/card.tsx` — **add via existing shadcn CLI** only if approved (generated UI file) for consistent dashboard cards; alternatively use a plain bordered `<section>` with Tailwind tokens (simpler, no generated file).
- `app/globals.css` — only if a tiny admin-shell token/helper is needed (expected: none).

### Tests
- `tests/admin-shell.test.tsx` — **new** RTL/component tests for the admin nav/dashboard UI pieces that are pure components (nav renders Dashboard link, marks current area, shows coming-soon items as non-links, logout button/form present, mobile toggle exposes nav). Uses `@vitest-environment jsdom`.
- `tests/admin-authorization.test.ts` — **update only if needed**; existing guard-coverage test already requires `requireAdmin()` in every exported async function in `app/admin/**/page.tsx` and will cover the updated dashboard page automatically.
- `tests/session.test.ts` / `tests/auth.test.ts` — no change.

### Database
- None. No `prisma/schema.prisma` change. No migration. No seed change.

## 3. Security and authorization

- **Protected entry points:** `app/admin/page.tsx` keeps `await requireAdmin()` as the first server-side call. `app/admin/layout.tsx` remains a visual shell only and must not be treated as protection. Logout remains `actions/auth.ts#logout()` which already revokes the DB session and clears the cookie; it is intentionally public-callable but only revokes the caller's current session.
- **Role/ownership checks:** no new data mutations or resource IDs. Dashboard shows only static/safe information (labels, links to already-public `/` and protected `/admin`). It must not display JWT/session IDs, password hashes, secrets, user emails, or internal DB IDs.
- **Input validation:** none (no new forms). Any future admin form introduced by later features must use Zod + Server Action + `requireAdmin()`.
- **JWT/Argon2/session implications:** no auth changes. No token claims change, no cookie change, no Argon2 parameter change, no session-table change. Existing JWT verification + DB session + active ADMIN checks in `lib/session.ts` remain the authority.
- **CSRF / origin:** no new mutating Route Handlers. Logout keeps Next.js Server Action same-origin protection; no `allowedOrigins`/CORS weakening.
- **IDOR:** not applicable (no record-specific reads/writes). Future dashboard counts must not accept client-supplied filters/ids.

## 4. Vitest cases

Concrete cases (Vitest + RTL, no browser E2E):

1. **Dashboard/nav render (happy path):** rendering the admin nav component shows "Dashboard" as a link to `/admin` and shows the admin workspace label.
2. **Coming-soon items are not fake links:** future section labels (Site settings, Media, Menu categories, Menu items, Homepage, About page, Gallery, Contact details) are visible but are not rendered as navigable links to unimplemented routes; each is marked "Soon"/disabled.
3. **Logout control present:** admin shell renders a logout form/button (`Log out`) that posts to the logout action (form action present).
4. **Mobile nav toggle accessibility (happy path):** toggle button has accessible name, `aria-expanded` reflects state, clicking/keyboard activation reveals nav links/items, Escape/second activation closes (only if client toggle component is used).
5. **Invalid/edge state:** when current path is `/admin`, Dashboard nav item has active styling/`aria-current="page"`; non-current items do not.
6. **Security/authorization regression:** existing `tests/admin-authorization.test.ts` continues to pass and still detects missing `requireAdmin()` in admin pages/actions/route handlers. Existing `tests/session.test.ts` continues to prove signed-out/invalid/revoked sessions are denied.
7. **No sensitive data leak (render):** dashboard component output does not contain `passwordHash`, `JWT_SECRET`, `sid`, or session token-like values (static assertion on rendered text for known forbidden strings).

Notes: async Server Components (`app/admin/page.tsx`, layout) are not browser-rendered by Vitest; their `requireAdmin()` guard is covered by the existing source-pattern authorization test and by session/auth unit tests. Manual browser smoke covers real navigation.

## 5. Needs approval

- **New packages:** none.
- **Generated UI file:** optionally `components/ui/card.tsx` via shadcn CLI (already-installed `shadcn` dependency; generated source file only). Alternative: plain Tailwind markup with no generated file. *Recommend the plain Tailwind alternative for this small dashboard.*
- **New folders/files:** `components/admin/admin-nav.tsx` (only if mobile toggle needs client state) and `tests/admin-shell.test.tsx`. No new top-level folders.
- **Database/schema/migration:** none.
- **External services:** none.
- **Design/content decision:** coming-soon sections are shown as disabled labels (not links). This matches the roadmap's "do not create placeholder navigation links..." rule.

## 6. Out of scope

- Any CMS CRUD (settings, media, categories, menu items, pages, gallery, contact) — Features 5-12.
- Public website layout/homepage/menu/about/gallery/contact changes — Features 13-18.
- New auth/session/JWT/Argon2 behavior, roles/permissions, user management.
- Dashboard analytics, charts, sales, orders, inventory, or DB-backed counts requiring new models.
- Real-time updates, notifications, search, command palette.
- New packages, schema/migration, browser E2E framework.

## 7. How to verify

Exact commands (one-shot, from repo root):

```powershell
pnpm run test
pnpm run lint
pnpm run typecheck
pnpm run build
```

Single gate: `pnpm run verify`.

Manual browser checklist (owner):
1. Signed out, open `/admin` -> redirected to `/login`.
2. Sign in -> lands on `/admin`; dashboard shows heading, safe overview cards, and no broken/empty screen.
3. Desktop: sidebar/nav shows Dashboard and coming-soon labels; coming-soon items are not clickable links to missing pages.
4. Mobile (~360px): open menu/toggle, navigate to Dashboard, close menu; no horizontal overflow.
5. Click `Log out` -> redirected to `/login`; browser back / direct `/admin` visit is denied.
6. Keyboard: Tab reaches nav links, toggle, and logout; focus visible; Escape closes mobile nav (if toggle used).
7. Confirm no session/token/secret/internal ID is shown in the admin UI.

## 8. Status

`verified`

## 9. Verification record

- `pnpm verify` (`pnpm run test` → `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`) → exit 0.
- Tests: 7 files passed, 76 tests passed (`vitest run`).
- Lint: `eslint` clean.
- Typecheck: `tsc --noEmit` clean.
- Build: `next build` passed; routes `/`, `/_not-found`, `/login` static; `/admin` dynamic (ƒ).
- Implementation note: dashboard content was extracted into `components/admin/admin-dashboard.tsx` (plain server-safe component) so the protected page stays thin and the UI is testable with RTL.
- No schema/migration changes. No new packages. No secrets/tokens added. `app/admin/page.tsx` keeps `await requireAdmin()` as the first line; `app/admin/layout.tsx` remains a shell only.
