# Feature 21 — Final accessibility, performance, and security hardening

Status: `verified`

## 1. Goal
- Visitor (public site): experiences the same CoffeeShop content with better accessibility (keyboard/focus/labels/errors/alt/landmarks/contrast/reduced-motion), more reliable responsive behavior, and no broken/unsafe public rendering.
- Admin: can still sign in and manage all existing CMS content; hardening fixes any release-blocking security/a11y/perf issue without changing CMS business rules.
- Release outcome: the project has an honest, repeatable verification record (Vitest/lint/typecheck/build), accurate deployment/env/docs, and a documented manual browser smoke checklist with any accepted non-blocking limitations.

## 2. Files

### Validation
- No new validation schemas expected.
- Review only (change only if a real gap is found): `validations/*.ts` for trust-boundary completeness/length limits/error safety, especially `validations/auth.ts` and `validations/contact-message.ts`.

### Model
- No new model files or DB model behavior changes expected.
- Review only: `models/*.ts` public-safe selects/payloads (no secrets/internal fields leaked), media reference integrity, and bounded reads used by admin/public lists.

### Action
- No new Server Actions expected.
- Review/fix targets (only if needed):
  - `actions/auth.ts` — confirm generic errors, throttle behavior, no sensitive logging, redirect outside try/catch; keep single-process limitation documented.
  - `actions/contact-form.ts` — confirm honeypot/rate-limit/safe errors/no message-body logging/no admin-only data exposure.
  - `actions/contact-message.ts` and all other `actions/*.ts` — confirm every protected mutation calls `requireAdmin()` first, validates input with Zod, and revalidates affected paths.
  - `app/media/[filename]/route.ts` (Route Handler, read-only) — confirm no auth bypass risk for private data, path/filename validation remains strict, safe headers remain.

### Pages/Components
- Audit/fix targets (targeted, no redesign):
  - `app/layout.tsx`, `app/globals.css` — metadata/root layout sanity, focus-visible/reduced-motion/contrast tokens, font/image loading behavior.
  - `app/(site)/layout.tsx`, `components/site/site-header.tsx`, `components/site/mobile-nav.tsx`, `components/site/site-footer.tsx`, `components/site/theme-toggle.tsx`, `components/site/motion-provider.tsx` — landmarks, skip link, keyboard nav, mobile menu semantics, tap targets, external-link safety, visible focus, reduced motion.
  - `app/(site)/page.tsx`, `app/(site)/menu/page.tsx`, `app/(site)/about/page.tsx`, `app/(site)/gallery/page.tsx`, `app/(site)/contact/page.tsx` — heading/order, alt text, empty states, responsive layout, no stale hard-coded CMS content, safe link/image handling.
  - `app/login/page.tsx`, `components/admin/login-form.tsx` — label/error/focus/autocomplete/accessibility; fix obvious metadata text encoding issue if confirmed.
  - `app/admin/layout.tsx`, `components/admin/admin-nav*.tsx` (actual nav files) — shell landmarks/keyboard/focus; confirm layout is not treated as auth boundary.
  - Admin content pages/components under `app/admin/**` and `components/admin/**` — form labels/errors, loading/empty states, destructive-action confirmation where already present, mobile usability, no secret leakage.
- Config/docs (release accuracy):
  - `next.config.ts` — confirm security headers/CSP trade-off remains documented; tighten only if safe and compatible with current app.
  - `.env.example` — add optional server-only `SITE_URL` placeholder (used by metadata canonical/OG base) with comment; no secrets.
  - `README.md` — correct stale/inaccurate statements (e.g., login rate-limit x-forwarded-for claim vs actual code), reflect implemented CMS/public features, document env/setup/verify/manual smoke/deploy notes/known limitations accurately.
  - `project-overview.md` / `WORKFLOW.md` / `memory.md` — no product-rule changes; only update handoff memory after implementation if `/remember save` is requested.

### Tests
- Update/add Vitest + React Testing Library / unit tests only where hardening changes behavior or closes a gap:
  - `tests/auth.test.ts` / `tests/auth-actions.test.ts` (existing) — regressions for login throttling/generic errors only if touched.
  - `tests/contact-form-action.test.ts` or existing contact action tests (actual file names) — honeypot/rate-limit/safe error regressions if touched.
  - `tests/site-metadata.test.ts` — cover `SITE_URL`/canonical behavior if env-doc/code behavior changes.
  - `tests/public-layout.test.tsx` / `tests/admin-shell.test.tsx` / relevant page tests — a11y/structure regressions (landmarks, links, labels, empty states) for any UI fix.
  - `tests/middleware.test.ts` (only if a real proxy/middleware file exists; currently none) — not expected.
  - New targeted test files only when needed, named by area (e.g. `tests/security-hardening-regressions.test.ts`) to avoid scattering.
- No Playwright / no browser E2E.

### Database
- No schema, migration, or seed changes expected.
- No `prisma migrate` required.

## 3. Security and authorization
- Protected entry points (must remain server-enforced):
  - Every `app/admin/**` page calls `requireAdmin()` itself.
  - Every admin/protected Server Action calls `requireAdmin()` itself (media/settings/menu/homepage/about/gallery/contact/messages/auth logout/session-sensitive actions as applicable).
  - Public actions remain intentionally public only where required: `actions/auth.ts` login (credential flow) and `actions/contact-form.ts` submission; both validate input and apply abuse controls.
- Role/ownership checks:
  - Role/active status comes from DB via `requireAdmin()`/session lookup, never from JWT claims or client input.
  - No IDOR surface beyond admin-managed content IDs; mutating actions must validate IDs and affected records exist before writes.
- Input validation:
  - All action inputs validated with Zod before model calls; no raw FormData/JSON passed to Prisma.
  - Media route keeps strict filename validation and DB-backed file lookup.
  - Contact form keeps honeypot + server validation + rate limit + safe generic failures.
- Sensitive data handling:
  - No passwords, hashes, JWTs, session IDs, secrets, or internal admin fields in public payloads/logs/UI.
  - Contact message bodies are not logged.
  - `.env`/secrets never read/printed; `.env.example` placeholders only.
  - JWT/Argon2id/session behavior unchanged unless a concrete defect is found; any auth change would require explicit tests for signature/expiry/issuer/audience/revocation/role-active checks.

## 4. Vitest cases

### Happy path
- Existing happy paths remain green across the full suite.
- Public pages render CMS-managed content with valid metadata/fallbacks (site metadata tests).
- Login form renders accessible labeled fields and submits valid credentials path (existing tests).
- Contact form valid submission returns success state and persists through model/action boundary (existing tests).

### Invalid input
- Login invalid email/password payloads return field errors / generic invalid-credentials as currently specified.
- Contact form invalid/empty/malformed fields return field errors; honeypot submission returns safe success without DB write.
- Any touched admin action rejects invalid IDs/payloads before write.

### Failure / edge cases
- Auth action handles missing/invalid credentials, inactive/non-admin users, and rate-limit window safely (generic/no enumeration).
- Contact form rate-limit and DB failure return safe generic error (no internal details).
- Metadata/image fallback behaves when optional SITE_URL/default/page metadata/media refs are absent.
- Public pages show safe empty states when optional CMS content is missing.

### Security / authorization
- `requireAdmin()` denies signed-out/invalid session users for protected admin pages/actions.
- Revoked/expired/invalid JWT/session and inactive/non-admin DB states are rejected (existing auth/session tests remain).
- Direct protected Server Action calls remain unauthorized without admin session (existing action tests).
- Public contact submission action is allowed but still validated/rate-limited; admin inbox/message actions remain protected.
- No sensitive fields (passwordHash/token/secret/session internals) exposed by public model selects/components.
- Regression test for any doc/code mismatch fixed (e.g. rate-limit behavior) where testable.

## 5. Needs approval
- New packages: **none expected**. (If a fix truly requires one, stop and ask first with reason.)
- Database/schema/migration changes: **none expected**.
- New folders: **none expected**. (May add one targeted test file under existing `tests/` only.)
- External services: **none**. No mail provider, no map API, no analytics, no Playwright.
- Doc/config change needing confirmation during implementation: add `SITE_URL` placeholder/comment to `.env.example` (no value, no secret) because metadata already supports it.

## 6. Out of scope
- No new product features (no cart/checkout/orders/accounts/reservations/POS/inventory).
- No redesign/rebrand/page-builder work; only targeted a11y/perf/security fixes.
- No Playwright/E2E framework.
- No new dependencies, DB migrations, or auth architecture rewrite.
- No multi-instance rate-limit backend (Redis/DB) unless separately approved; document limitation.
- No nonce-based CSP rollout if it requires framework/refactor trade-offs beyond this pass; keep documented.
- No Feature 20 behavior expansion (email notifications, attachments, CRM, etc.).

## 7. How to verify
- Focused tests first (run only suites related to touched files), examples:
  - `pnpm exec vitest run tests/auth.test.ts tests/auth-actions.test.ts`
  - `pnpm exec vitest run tests/site-metadata.test.ts tests/public-layout.test.tsx tests/admin-shell.test.tsx`
  - `pnpm exec vitest run tests/contact-form-action.test.ts tests/admin-messages-page.test.tsx` (if contact/admin hardening touched)
- Full required gate (one-shot): `pnpm run verify`
  - runs `pnpm run test` (`vitest run`) + `pnpm run lint` (`eslint`) + `pnpm run typecheck` (`tsc --noEmit`) + `pnpm run build` (`next build`)
- Manual browser smoke checklist (owner):
  - Public: load `/`, `/menu`, `/about`, `/gallery`, `/contact` on mobile/desktop widths; check header/nav/mobile menu keyboard flow, skip link, focus visibility, images/alt, no layout break/overflow.
  - Public contact: submit invalid form (field errors), valid form (success), confirm no sensitive data exposed.
  - Admin auth: signed-out `/admin` redirects to `/login`; bad login shows generic error; good login reaches dashboard; logout blocks `/admin` again.
  - Admin CMS: quick edit/save smoke for settings/menu/homepage/about/gallery/contact/messages; confirm saved public page updates after refresh/revalidation.
  - A11y spot checks: keyboard-only navigation, visible focus, form labels/errors announced, reduced-motion preference behavior.

## 8. Status
- `awaiting approval`

## Simpler alternative (if preferred)
- Docs-only hardening pass: fix README/.env.example inconsistencies and produce a verification report, but make no code/test changes. This is lower risk but would not fix any real accessibility/security/performance defects discovered during the audit.

## Verification record
- pnpm exec vitest run tests/theme-toggle.test.tsx tests/login-form.test.tsx tests/site-metadata-helper.test.ts -> exit 0 (3 files / 9 tests passed).
- pnpm run verify (full gate: pnpm run test + pnpm run lint + pnpm run typecheck + pnpm run build) -> exit 0.
  - Vitest: 57 files / 370 tests passed.
  - ESLint: 0 errors, 13 warnings (all pre-existing).
  - TypeScript: clean (	sc --noEmit).
  - Next.js production build: passed (static/dynamic routes generated).
- DB/migrations: none required (no schema change).
- Manual browser smoke: not run by agent (owner checklist remains required).
