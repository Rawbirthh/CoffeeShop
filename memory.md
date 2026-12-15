# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor >=24.7 (argon2); pnpm >=12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`, `lib/site-metadata.ts` (pure metadata composition helper), `lib/contact-rate-limit.ts` (in-memory public-form limiter). No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/about`, `/menu`, `/gallery`, `/contact` (CMS-driven + public contact form), shared public layout/nav/footer, light/dark theme toggle, `/login`, protected `/admin` shell/dashboard and CMS screens for media, settings, metadata, categories, menu items, homepage, about, gallery, testimonials, contact, messages. Secure login/logout, one-time admin seed. Remaining roadmap per overview: Features 23-25 optional/not implemented.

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
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale. Dev-only CSP relaxations added (Feature 22 follow-up): `'unsafe-eval'` and `ws:`/`wss:` connect-src only when `NODE_ENV !== "production"` for Next/React dev tooling; production CSP unchanged (no `unsafe-eval`). No permissive `allowedOrigins` / CORS `*`.
- Media uploads: admin-only actions; Zod + 5 MB limit; real type detected by magic bytes (JPEG/PNG/WebP only); opaque UUID filenames; private storage in `storage/uploads/media/` (outside `public/`); metadata in `Media` table. GET `/media/[filename]` is public read-only, serves only validated filename + existing DB record with nosniff/immutable cache (no listing/admin metadata). Delete blocked when `countMediaReferences(id) > 0`.
- Site settings + page metadata: singleton settings rows / per-page metadata records with safe public selects and server-side media-ref verification. `countMediaReferences()` counts default share + page metadata social image refs.
- Contact form/inbox (Feature 20): `ContactMessage` table stores public submissions. Public submit action (`actions/contact-form.ts`) is intentionally unauthenticated but validates with Zod, enforces honeypot + in-memory rate limit, returns safe generic errors, and never logs message bodies. Admin inbox pages/actions (`/admin/messages`, `/admin/messages/[id]`, `actions/contact-message.ts`) call `requireAdmin()` and validate IDs; messages rendered as plain text. No email notification/mail provider.
- Testimonials (Feature 22): admin-curated `Testimonial` rows (name, quote, optional role label, optional media photo, visible, display order). Admin CRUD/reorder/toggle/remove actions require `requireAdmin()` and Zod validation; optional image ref verified against existing Media. Public homepage reads visible-only safe fields; testimonial text rendered as plain React text (no HTML). Media delete blocked by testimonial image refs.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 22 + CSP dev fix): **exit 0** — 61 files / 410 tests passed, lint exit 0 (0 errors, 14 warnings, all pre-existing), typecheck clean, production build passed.
- Focused tests run by agent this session (Feature 22): `pnpm exec vitest run tests/testimonial-validation.test.ts tests/testimonial-model.test.ts tests/testimonial-actions.test.ts tests/admin-testimonials-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts` -> exit 0 (6 files / 48 tests). Post-CSP-fix checks: `pnpm run lint` exit 0 (same warnings) and `pnpm run typecheck` exit 0.
- Owner-reported checks (not commands I ran): owner reported browser runtime errors on homepage after Feature 22 before migration applied — Prisma error `The table \`testimonial\` does not exist in the current database` (blocking, caused by unapplied migration) and dev console warnings about CSP `unsafe-eval` / next-themes script tag. No manual browser smoke reported as passing.
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 21 and Feature 22 plans/implementation in conversation.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-20 are committed (latest confirmed commit: `de31566 feat(contact): add contact form and admin inbox`). Features 21 and 22 are currently uncommitted (dirty worktree).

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
- `feature-22-testimonials-management-public-display: approved -> verified` (`docs/plans/feature-22-testimonials-management-public-display.md`; implemented/verified by agent checks; migration file created but not applied to DB in this session; uncommitted).

## Current task / latest handoff
- Status: Feature 22 (curated testimonials admin CMS + public homepage section) is implemented and verified by agent-run checks; **not committed**. Feature 21 remains uncommitted too. DB schema changed for Feature 22 (`Testimonial` model + migration SQL) but migration was not applied to the local DB in this session.
- Feature 21 (still uncommitted): README/.env.example guidance + login metadata/title + theme-toggle lucide icons (see Feature 21 plan).
- Feature 22: added `Testimonial` Prisma model/relation, migration `prisma/migrations/20261215140000_add_testimonials/migration.sql`, validation/model/action/admin page+form, public `TestimonialsSection` on homepage, admin nav item, media reference counting update, and Vitest coverage. No JWT/session/Argon2id/auth logic changes.
- Follow-up fix (this session, small): `next.config.ts` CSP now allows `'unsafe-eval'` and `ws:`/`wss:` connect-src only in development (`NODE_ENV !== "production"`) to avoid dev-tooling CSP errors; production CSP unchanged.
- Modified tracked paths (current uncommitted worktree): `app/(site)/page.tsx`, `components/admin/admin-nav-items.ts`, `models/media.ts`, `next.config.ts`, `prisma/schema.prisma`, `tests/media-model.test.ts`, `tests/public-homepage.test.tsx`, plus Feature 21 tracked files from prior handoff (`.env.example`, `README.md`, `app/login/page.tsx`, `components/site/theme-toggle.tsx`) and unrelated pre-existing modified `project-overview.md`.
- New/untracked paths (current uncommitted worktree): `actions/testimonial.ts`, `app/admin/testimonials/`, `components/admin/testimonial-form.tsx`, `components/site/testimonials-section.tsx`, `docs/plans/feature-22-testimonials-management-public-display.md`, `models/testimonial.ts`, `prisma/migrations/20261215140000_add_testimonials/`, `tests/admin-testimonials-page.test.tsx`, `tests/testimonial-actions.test.ts`, `tests/testimonial-model.test.ts`, `tests/testimonial-validation.test.ts`, `validations/testimonial.ts`, plus `docs/plans/feature-21-final-accessibility-performance-security-hardening.md` from prior handoff.
- Checks I ran this session (latest): `pnpm exec prisma generate` -> exit 0. `pnpm exec vitest run tests/testimonial-validation.test.ts tests/testimonial-model.test.ts tests/testimonial-actions.test.ts tests/admin-testimonials-page.test.tsx tests/public-homepage.test.tsx tests/media-model.test.ts` -> exit 0 (6 files / 48 tests). Full `pnpm run verify` -> exit 0 (61 files / 410 tests; lint 0 errors/14 warnings pre-existing; typecheck clean; build passed). Post-CSP-fix: `pnpm run lint` exit 0, `pnpm run typecheck` exit 0.
- Owner-reported checks (not commands I ran): browser showed runtime Prisma error on homepage (`testimonial` table missing) because migration not applied; also reported CSP `unsafe-eval` / next-themes script-tag dev console warnings. No manual browser smoke reported as passing for Feature 21 or 22.
- Blockers / known issues:
  - Feature 21 and Feature 22 changes are uncommitted (dirty worktree includes unrelated pre-existing `project-overview.md` modification).
  - **Feature 22 migration not applied to local DB.** Run `pnpm exec prisma migrate deploy` (or project-approved dev migration flow) with local DB running, then restart dev server before using `/admin/testimonials` or homepage testimonials.
  - Manual browser smoke not reported for Feature 22 (admin testimonials CRUD/reorder/visibility/remove, media-ref delete block, homepage public section, responsive/focus) or prior un-smoked Feature 21 areas.
  - `prisma migrate dev --name add_testimonials --create-only` was started but did not complete cleanly in-session; manual migration SQL was created and an accidental duplicate migration folder was removed.
  - Login/contact rate limiting remains single-process in-memory (documented). CSP keeps `'unsafe-inline'` (documented trade-off). next-themes may emit a dev script-tag warning (not a crash).
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Login timing side channel for unknown emails remains (low priority). No real-DB integration tests.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
- Next concrete step: apply Feature 22 migration locally (`pnpm exec prisma migrate deploy`), restart dev, then run manual browser smoke for Feature 22 admin/public flows and prior un-smoked Feature 21 areas. After smoke passes, run `/review` if desired, commit Features 21/22 as appropriate (confirm `project-overview.md` scope), and run `/remember save`. If more product work is needed, start a new `/architect` plan (Feature 23 next per roadmap).
