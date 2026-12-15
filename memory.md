# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor >=24.7 (argon2); pnpm >=12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`, `lib/site-metadata.ts` (pure metadata composition helper), `lib/contact-rate-limit.ts` (in-memory public-form limiter). No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/about`, `/menu`, `/gallery`, `/contact` (CMS-driven + public contact form), shared public layout/nav/footer, light/dark theme toggle, `/login`, protected `/admin` shell/dashboard and CMS screens for media, settings, metadata, categories, menu items, homepage, about, gallery, contact, messages. Secure login/logout, one-time admin seed. Remaining roadmap per overview: final hardening was executed (Feature 21 plan) but not committed/smoke-confirmed.

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry, and `iat` (via `maxTokenAge` = 8h). Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be >=32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here. `.env.example` placeholder is deliberately short so the guard fails closed if it is not replaced.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- A new login creates the session first, then revokes that user's other active sessions and deletes globally expired session rows (safe against create/sign failure; stale rows bounded). Trade-off: a second sign-in ends the first.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only. `lib/session.ts` exports `assertSameOrigin(request)` for future mutating Route Handlers (fails closed on missing/malformed/cross-site Origin; host-only comparison like Next.js); no mutating production Route Handler uses it yet.
- Generic login errors. Login throttle is in-memory 5 failures / 15 min **per email** (normalized email key; does not trust spoofable forwarded-IP headers); expired keys pruned. Single-process only. Public contact form uses separate in-memory fixed-window limiter (per-email + global cap) in `lib/contact-rate-limit.ts`; same single-process trade-off.
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale. No permissive `allowedOrigins` / CORS `*`.
- Media uploads: admin-only actions; Zod + 5 MB limit; real type detected by magic bytes (JPEG/PNG/WebP only); opaque UUID filenames; private storage in `storage/uploads/media/` (outside `public/`); metadata in `Media` table. GET `/media/[filename]` is public read-only, serves only validated filename + existing DB record with nosniff/immutable cache (no listing/admin metadata). Delete blocked when `countMediaReferences(id) > 0`.
- Site settings + page metadata: singleton settings rows / per-page metadata records with safe public selects and server-side media-ref verification. `countMediaReferences()` counts default share + page metadata social image refs.
- Contact form/inbox (Feature 20): `ContactMessage` table stores public submissions. Public submit action (`actions/contact-form.ts`) is intentionally unauthenticated but validates with Zod, enforces honeypot + in-memory rate limit, returns safe generic errors, and never logs message bodies. Admin inbox pages/actions (`/admin/messages`, `/admin/messages/[id]`, `actions/contact-message.ts`) call `requireAdmin()` and validate IDs; messages rendered as plain text. No email notification/mail provider.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 21 hardening fixes): **exit 0** — 57 files / 370 tests passed, lint exit 0 (0 errors, 13 warnings, all pre-existing), typecheck clean, production build passed.
- Focused tests run by agent this session (Feature 21): `pnpm exec vitest run tests/theme-toggle.test.tsx tests/login-form.test.tsx tests/site-metadata-helper.test.ts` -> exit 0 (3 files / 9 tests).
- Post-gate note (agent): accidental UTF-8 BOMs introduced by PowerShell file writes on touched text files were removed; full `pnpm run verify` was rerun -> exit 0.
- Owner-reported checks: none this session. No manual browser smoke reported for Feature 21 changes (or prior un-smoked areas).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 21 plan/implementation in this conversation.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-20 are committed (latest confirmed commit: `de31566 feat(contact): add contact form and admin inbox`). Feature 21 is currently uncommitted.

## Plans
- `setup: approved (in-chat numbered plan after owner said "go"; no docs/plans file) -> implemented; gate green`.
- `feature-1-foundation-audit: approved -> verified` (`docs/plans/feature-1-foundation-audit.md`; committed).
- `feature-2-admin-auth-lifecycle: approved -> verified` (`docs/plans/feature-2-admin-auth-lifecycle.md`; committed).
- `feature-3-admin-authorization-session-security: approved -> verified` (`docs/plans/feature-3-admin-authorization-session-security.md`; committed).
- `feature-4-admin-shell-dashboard: approved -> verified` (`docs/plans/feature-4-admin-shell-dashboard.md`; committed). Plan file header still says `approved` but contains section 9 verification record — status inconsistency not reconciled.
- `feature-5-media-library: approved -> verified` (`docs/plans/feature-5-media-library.md`; committed).
- `feature-6-site-identity-global-settings: approved -> verified` (`docs/plans/feature-6-site-identity-global-settings.md`; committed).
- `feature-7-menu-category-management: approved -> verified` (`docs/plans/feature-7-menu-category-management.md`; committed).
- `feature-8-menu-item-management: approved -> verified` (`docs/plans/feature-8-menu-item-management.md`; committed).
- `feature-9-homepage-content-management: approved -> verified` (`docs/plans/feature-9-homepage-content-management.md`; committed).
- `feature-10-about-story-content-management: approved -> verified` (`docs/plans/feature-10-about-story-content-management.md`; committed).
- `feature-11-gallery-management: approved -> verified` (`docs/plans/feature-11-gallery-management.md`; committed).
- `feature-12-contact-location-hours: approved -> verified` (`docs/plans/feature-12-contact-location-hours.md`; committed).
- `feature-13-public-layout-navigation-footer: approved -> verified` (`docs/plans/feature-13-public-layout-navigation-footer.md`; committed).
- `feature-14-public-homepage: approved -> verified` (`docs/plans/feature-14-public-homepage.md`; committed).
- `public-ui-visual-pass: approved -> verified` (`docs/plans/public-ui-visual-pass.md`; committed).
- `feature-15-public-menu-category-browsing: approved -> verified` (`docs/plans/feature-15-public-menu-category-browsing.md`; committed).
- `feature-16-public-about-story-page: approved -> verified` (`docs/plans/feature-16-public-about-story-page.md`; committed).
- `feature-17-public-photo-gallery: approved -> verified` (`docs/plans/feature-17-public-photo-gallery.md`; committed).
- `feature-18-public-contact-location-page: approved -> verified` (`docs/plans/feature-18-public-contact-location-page.md`; committed).
- `feature-19-page-metadata-social-sharing: approved -> verified` (`docs/plans/feature-19-page-metadata-social-sharing.md`; committed).
- `feature-20-customer-contact-form-admin-inbox: approved -> verified` (`docs/plans/feature-20-customer-contact-form-admin-inbox.md`; committed as `de31566`).
- `feature-21-final-accessibility-performance-security-hardening: approved -> verified` (`docs/plans/feature-21-final-accessibility-performance-security-hardening.md`; implemented/verified; uncommitted).

## Current task / latest handoff
- Status: Feature 21 (final accessibility/performance/security hardening pass) is implemented and verified by agent-run checks; **not committed**. No DB/schema changes.
- Feature 21: fixed stale README/env guidance (login rate-limit description now matches code: per-email in-memory key, not spoofable forwarded-IP header; docs reflect implemented CMS/public scope) and added optional server-only `SITE_URL` placeholder to `.env.example`. Fixed small UI quality issues: login metadata title encoding/text and theme-toggle mangled glyphs replaced with lucide Sun/Moon icons (accessible labels preserved). No JWT/session/Argon2id/auth logic/schema changes.
- Modified tracked paths (current uncommitted worktree): `.env.example`, `README.md`, `app/login/page.tsx`, `components/site/theme-toggle.tsx`.
- New/untracked paths (current uncommitted worktree): `docs/plans/feature-21-final-accessibility-performance-security-hardening.md`.
- Checks I ran this session (latest): `pnpm exec vitest run tests/theme-toggle.test.tsx tests/login-form.test.tsx tests/site-metadata-helper.test.ts` -> exit 0 (3 files / 9 tests). Full `pnpm run verify` -> exit 0 (57 files / 370 tests; lint 0 errors/13 warnings pre-existing; typecheck clean; build passed). Removed accidental UTF-8 BOMs from touched text files, reran `pnpm run verify` -> exit 0.
- Owner-reported checks (not commands I ran): none this session. No manual browser smoke reported for Feature 21 changes (or prior un-smoked areas).
- Blockers / known issues:
  - Feature 21 changes are uncommitted (dirty worktree).
  - Manual browser smoke not reported for Feature 21 (theme toggle icon/render in browser, login page title, public/admin nav/focus flows) and earlier un-smoked areas remain unconfirmed.
  - Login/contact rate limiting remains single-process in-memory (documented). CSP keeps `'unsafe-inline'` (documented trade-off).
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Login timing side channel for unknown emails remains (low priority). No real-DB integration tests.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
- Next concrete step: owner manual browser smoke for Feature 21 touched UI/docs assumptions (theme toggle, login title) plus any still-unchecked prior areas. Then run `/review` as a final hardening review if desired, commit Feature 21, and run `/remember save` after manual checks. If more work is needed, start a new `/architect` plan (no remaining roadmap feature after 21 except optional follow-ups).
