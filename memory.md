# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor >=24.7 (argon2); pnpm >=12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`, `lib/site-metadata.ts` (pure metadata composition helper), `lib/contact-rate-limit.ts` (in-memory public-form limiter). No services, repositories, hooks, or barrel files.
- Current slice: public `/`, `/about`, `/menu`, `/gallery`, `/faq`, `/contact` (CMS-driven + public contact form), shared public layout/nav/footer, light/dark theme toggle, `/login`, protected `/admin` shell/dashboard and CMS screens for media, settings, metadata, categories, menu items, homepage, about, gallery, testimonials, announcements, FAQ, contact, messages. Secure login/logout, one-time admin seed. Feature 25 (menu highlights/seasonal specials) is implemented in worktree (uncommitted). No further roadmap features listed in `project-overview.md` beyond Feature 25.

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
- Site settings + page metadata: singleton settings rows / per-page metadata records with safe public selects and server-side media-ref verification. Page metadata keys currently include `home,menu,about,gallery,faq,contact`. `countMediaReferences()` counts default share + page metadata social image refs.
- Contact form/inbox (Feature 20): `ContactMessage` table stores public submissions. Public submit action (`actions/contact-form.ts`) is intentionally unauthenticated but validates with Zod, enforces honeypot + in-memory rate limit, returns safe generic errors, and never logs message bodies. Admin inbox pages/actions (`/admin/messages`, `/admin/messages/[id]`, `actions/contact-message.ts`) call `requireAdmin()` and validate IDs; messages rendered as plain text. No email notification/mail provider.
- Testimonials (Feature 22): admin-curated `Testimonial` rows (name, quote, optional role label, optional media photo, visible, display order). Admin CRUD/reorder/toggle/remove actions require `requireAdmin()` and Zod validation; optional image ref verified against existing Media. Public homepage reads visible-only safe fields; testimonial text rendered as plain React text (no HTML). Media delete blocked by testimonial image refs.
- Announcements (Feature 23): admin-curated `Announcement` rows (title, description, optional event-date display text, optional image, optional CTA label+href pair, visible, display order). Admin CRUD/reorder/toggle/remove actions require `requireAdmin()` and Zod validation; CTA links restricted to safe relative `/...` or `https://` URLs; optional image ref verified against existing Media. Public homepage renders visible-only safe fields as plain text; section hidden when empty. Media delete blocked by announcement image refs. No auth/session/JWT logic changes.
- FAQ (Feature 24): admin-curated `FaqEntry` rows (question, answer, visible, display order). Admin CRUD/reorder/toggle/remove actions require `requireAdmin()` and Zod validation (trimmed, length-bounded plain text). Public `/faq` reads visible-only safe fields in saved order; rendered as plain text (no raw HTML). No media refs/URLs in v1. No auth/session/JWT logic changes.
- Menu highlights (Feature 25): extends existing `MenuItem` with `isSeasonalSpecial` (boolean) + optional `highlightLabel` (plain text, max 40). Existing admin menu-item actions remain `requireAdmin()`-protected and Zod-validated. Public highlights shown only for eligible items (special + visible + not archived + active category) via safe selects; rendered as plain text badges/sections on `/menu` and homepage. No new auth surface, no raw HTML.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 25): **exit 0** — 71 files / 494 tests passed, lint exit 0 (0 errors, 15 warnings, all pre-existing pattern), typecheck clean, production build passed.
- Focused tests run by agent this session (Feature 25): `pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/public-menu-page.test.tsx tests/public-homepage.test.tsx` -> exit 0 (6 files / 58 tests). `pnpm exec prisma generate` -> exit 0.
- Owner-reported checks (not commands I ran): owner reported running `pnpm exec prisma migrate dev` for Feature 25 and receiving `P3006/P3018` (MariaDB syntax error near line 1 of migration SQL) because the generated migration file had a UTF-8 BOM. Agent fixed the BOM in `prisma/migrations/20261215180000_add_menu_item_highlights/migration.sql`; owner has not reported a successful rerun after the fix. No owner-reported manual browser smoke for Features 21-25.
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 25 plan and implementation in this conversation.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-24 are committed (latest confirmed commit: `2b9a799 feat(faq): add admin CMS and public FAQ page`). Feature 25 is currently uncommitted (dirty worktree).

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
- `feature-21-final-accessibility-performance-security-hardening: approved -> verified` (`docs/plans/feature-21-final-accessibility-performance-security-hardening.md`; committed as `25d43d6`).
- `feature-22-testimonials-management-public-display: approved -> verified` (`docs/plans/feature-22-testimonials-management-public-display.md`; committed as `58c3394`; migration SQL exists but local DB apply unconfirmed by owner).
- `feature-23-announcements-events-promotions: approved -> verified` (`docs/plans/feature-23-announcements-events-promotions.md`; committed as `4f27286`; migration SQL exists but local DB apply unconfirmed by owner).
- `feature-24-faq-management-public-faq-page: approved -> verified` (`docs/plans/feature-24-faq-management-public-faq-page.md`; committed as `2b9a799`; migration SQL exists but local DB apply unconfirmed by owner).
- `feature-25-menu-highlights-seasonal-specials: approved -> verified` (`docs/plans/feature-25-menu-highlights-seasonal-specials.md`; implemented/verified by agent checks; migration SQL created; not applied to local DB; uncommitted).

## Current task / latest handoff
- Status: Feature 25 (menu highlights/seasonal specials) is implemented and verified by agent-run checks; **not committed**. DB schema changed for Feature 25 (`MenuItem.isSeasonalSpecial` + `MenuItem.highlightLabel` + index) and migration SQL created.
- Feature 25 details: updated menu-item validation/model/action/admin form/admin list to support seasonal/special flag + optional highlight label; public `/menu` shows badge + “Seasonal specials” section for eligible items; public homepage shows auto “Seasonal specials” section via safe public query. No JWT/session/Argon2id/auth logic changes.
- Modified tracked paths (current uncommitted worktree): `actions/menu-item.ts`, `app/(site)/menu/page.tsx`, `app/(site)/page.tsx`, `app/admin/menu-items/page.tsx`, `components/admin/menu-item-form.tsx`, `models/category.ts`, `models/menu-item.ts`, `prisma/schema.prisma`, `tests/admin-menu-items-page.test.tsx`, `tests/menu-item-actions.test.ts`, `tests/menu-item-model.test.ts`, `tests/menu-item-validation.test.ts`, `tests/public-homepage.test.tsx`, `tests/public-menu-page.test.tsx`, `validations/menu-item.ts`.
- New/untracked paths (current uncommitted worktree): `docs/plans/feature-25-menu-highlights-seasonal-specials.md`, `prisma/migrations/20261215180000_add_menu_item_highlights/`.
- Checks I ran this session (latest): `pnpm exec prisma generate` -> exit 0. `pnpm exec vitest run tests/menu-item-validation.test.ts tests/menu-item-model.test.ts tests/menu-item-actions.test.ts tests/admin-menu-items-page.test.tsx tests/public-menu-page.test.tsx tests/public-homepage.test.tsx` -> exit 0 (6 files / 58 tests). Full `pnpm run verify` -> exit 0 (71 files / 494 tests; lint 0 errors/15 warnings pre-existing pattern; typecheck clean; build passed).
- Owner-reported checks (not commands I ran): owner reported `pnpm exec prisma migrate dev` failed for Feature 25 with `P3006/P3018` (MariaDB syntax error at line 1) caused by UTF-8 BOM in `prisma/migrations/20261215180000_add_menu_item_highlights/migration.sql`. Agent removed the BOM from that file; owner has not reported a successful rerun. Owner also reported not seeing highlight label on public website; agent explained checkbox `Seasonal / special highlight` must be enabled, migration must be applied, and item must be publicly eligible (visible, not archived, active category).
- Blockers / known issues:
  - Feature 25 changes are uncommitted (cleanly scoped; no unrelated dirty files in git status).
  - **Feature 25 migration not applied to local DB (owner rerun unconfirmed after BOM fix).** Run `pnpm exec prisma migrate dev` with local DB running, then restart dev server before testing highlights.
  - **Feature 22/23/24 migration local-apply status still unconfirmed by owner** (migration files exist/committed where applicable).
  - Manual browser smoke not reported for Feature 25 (admin highlight toggle/label save, public `/menu` badge+section, public `/` seasonal specials section, hidden/archived/inactive-category exclusion) and prior un-smoked Feature 21-24 areas.
  - Login/contact rate limiting remains single-process in-memory (documented). CSP keeps `'unsafe-inline'` (documented trade-off). next-themes may emit a dev script-tag warning (not a crash).
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Login timing side channel for unknown emails remains (low priority). No real-DB integration tests.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
- Next concrete step: rerun `pnpm exec prisma migrate dev` for Feature 25 (BOM fixed) and confirm Feature 22-24 migrations are applied locally; restart dev server; run manual browser smoke for Feature 25 and any un-smoked Feature 21-24 areas. After smoke passes, run `/review` if desired (schema changed), commit Feature 25 (and any other intended uncommitted work), then `/remember save`. If more product work is needed, start a new `/architect` plan (roadmap features are exhausted; confirm scope with owner).
