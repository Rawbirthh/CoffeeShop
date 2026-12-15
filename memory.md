# Project Memory

> Maintained by `/remember save` and read by `/remember restore`. Keep it short, factual, and free of secrets. It is a handoff, not a chat transcript.

## Project profile
- Site: **CoffeeShop — coffee shop site** (owner chose this name/subject).
- Product: responsive coffee shop marketing/menu website plus protected admin CMS. Out of scope: cart, checkout, payments, delivery, customer accounts, orders, inventory, reservations. Product truth: `project-overview.md`.
- Stack (confirmed): Next.js 16.5.1 App Router, React 19.3.1, TypeScript 5.9, Tailwind CSS v4, shadcn/ui, `motion`, `lucide-react`, `next-themes` 0.4.6 (dark/light mode), Zod 4, Prisma 7.10.1 with `@prisma/adapter-mariadb`, MySQL/MariaDB on XAMPP port 3309, `jose` 6, `argon2` 0.45, Vitest 5 + React Testing Library, pnpm 12.23.0. Node floor >=24.7 (argon2); pnpm >=12.
- Architecture: simple MVC. View = `app/`; Controller = Server Actions in `actions/`; Validation = `validations/`; Model = plain Prisma functions in `models/`; infrastructure = `lib/prisma.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/media-storage.ts`, `lib/site-metadata.ts` (pure metadata composition helper), `lib/contact-rate-limit.ts` (in-memory public-form limiter). No services, repositories, hooks, or barrel files.
- Current slice: public `/` (CMS-driven homepage), `/about`, `/menu`, `/gallery`, `/contact` (CMS contact/location/hours + public contact form), shared public layout/nav/footer, light/dark theme toggle (warm brown dark mode, default system), `/login`, protected `/admin` shell/dashboard, `/admin/media`, `/admin/settings`, `/admin/metadata`, `/admin/categories`, `/admin/menu-items`, `/admin/homepage`, `/admin/about`, `/admin/gallery`, `/admin/contact`, `/admin/messages` (contact inbox list/detail). Secure login/logout, one-time admin seed. Remaining roadmap: Feature 21 hardening (Feature 20 optional now implemented).

## Confirmed security decisions
- Argon2id (`argon2`) with OWASP minimum 19 MiB / 2 iterations / parallelism 1, centralized in `lib/auth.ts`.
- JWT uses `jose` HS256 with fixed algorithm allow-list; validates signature, issuer, audience, expiry, and `iat` (via `maxTokenAge` = 8h). Minimal claims: `sub` (user id) + `sid` (DB session id) + standard claims. No role/email/password in token.
- `JWT_SECRET` must be >=32 random bytes, server-only, never `NEXT_PUBLIC_`. Secret values never read, printed, or stored here. `.env.example` placeholder is deliberately short so the guard fails closed if it is not replaced.
- JWT stored only in a server-set cookie: HttpOnly, SameSite=Lax, Path=/, no Domain, Secure in production, 8h max. No localStorage/sessionStorage.
- DB `Session` row identified by `sid`; logout revokes it and clears the cookie. Every protected request rechecks revocation, expiry, and current `ADMIN` role + `isActive` from MySQL.
- A new login creates the session first, then revokes that user's other active sessions and deletes globally expired session rows (safe against create/sign failure; stale rows bounded). Trade-off: a second sign-in ends the first.
- Public sign-up disabled. First admin via one-time interactive hidden-password seed (`pnpm run db:seed`). No credentials hard-coded.
- Every admin page and protected Server Action calls `requireAdmin()` itself; layouts are shell only. `lib/session.ts` exports `assertSameOrigin(request)` for future mutating Route Handlers (fails closed on missing/malformed/cross-site Origin; host-only comparison like Next.js); no mutating production Route Handler uses it yet.
- Generic login errors. Login throttle is in-memory 5 failures / 15 min **per email**; key excludes `x-forwarded-for` (spoofable), expired keys pruned. Single-process only. Public contact form uses separate in-memory fixed-window limiter (per-email + global cap) in `lib/contact-rate-limit.ts`; same single-process trade-off.
- Secure response headers set in `next.config.ts`; CSP keeps `'unsafe-inline'` with a documented rationale. No permissive `allowedOrigins` / CORS `*`.
- Media uploads (Feature 5): admin-only actions; Zod + 5 MB limit; real type detected by magic bytes (JPEG/PNG/WebP only), not browser MIME/extension; opaque UUID filenames; path-traversal guard; private storage in `storage/uploads/media/` (outside `public/`); metadata in `Media` table. GET `/media/[filename]` is public read-only, serves only validated filename + existing DB record with nosniff/immutable cache (no listing/admin metadata). Delete blocked when `countMediaReferences(id) > 0`.
- Site settings (Feature 6): singleton `SiteSettings` row (id=1) stores site name/tagline/optional logo+favicon media FKs (`onDelete: SetNull`) and optional strict-hex brand colors. Admin-only save action validates with Zod and confirms media IDs exist. Public-safe reader exposes only name/tagline/colors + safe logo/favicon filename/alt refs; no internal timestamps/secrets.
- Menu categories (Feature 7): `MenuCategory` stores admin-managed name, unique slug, optional description, optional image media ref (`SetNull`), `isActive`, `displayOrder`. Admin-only actions validate with Zod; no hard delete (activate/deactivate only). `countMenuItemsForCategory()` counts `MenuItem` rows.
- Menu items (Feature 8): `MenuItem` stores name, unique slug, short/long description, `price Decimal(10,2)`, configured `currency` constant (`USD` default; confirm before real data), required `categoryId` (`Restrict`), optional image media ref (`SetNull`), `isVisible`, `isAvailable`, `isFeatured`, `isArchived`, `displayOrder`. Admin-only actions; archive/unarchive (no hard delete).
- Homepage content (Feature 9): singleton `HomepageContent` (id=1) + ordered `HomepageFeaturedItem` join rows (max 12, deduped). Admin-only save validates with Zod, allows only relative `/...` or `https://` links, verifies media/eligible featured items server-side. Public read re-filters featured items to eligible records only.
- About content (Feature 10): singleton `AboutContent` (id=1) + ordered `AboutSection` rows (max 8). Admin-only save validates/verifies media and replaces sections atomically in transaction. Public renders plain text only.
- Gallery management (Feature 11): `GalleryEntry` stores required image ref (`onDelete: Restrict`), required alt text, optional caption, `isVisible`, `displayOrder`. Remove deletes gallery row only (never Media). `countMediaReferences()` includes gallery refs.
- Contact/location/hours (Feature 12): singleton `ShopContact` (id=1) + 7 `OpeningHour` rows (unique per `shopContactId,dayOfWeek`, cascade). Admin-only `saveShopContact` validates with Zod (formats/lengths, https social URLs, http/https map URL, supported IANA timezone incl. `UTC`, explicit closed-day rule, `HH:mm`, `close > open`, no overnight). Public-safe reader hides internal timestamps and disabled/empty notice.
- Public layout/nav/footer (Feature 13): `app/(site)/layout.tsx` server shell (`force-dynamic`) reads public settings/contact in parallel; renders skip link, `SiteHeader`, `main#main-content`, `SiteFooter`. Public nav config-driven (`components/site/public-nav.ts`), enabled routes Home/About/Menu/Gallery/Contact.
- Public pages (Features 14-18): CMS-driven homepage/menu/about/gallery/contact are read-only server pages using public-safe model selects; no cart/order controls, no third-party map embed/API, no "open now" calculation.
- Page metadata/social sharing (Feature 19): `SiteSettings` stores default metadata + default share image ref (`SetNull`). `PageMetadata` stores per-page overrides by fixed `pageKey` (`home|menu|about|gallery|contact`) with title/description/social image (`SetNull`). Admin-only `savePageMetadataAction` validates with Zod and verifies media refs exist. Public pages/root layout use `generateMetadata()` via `lib/site-metadata.ts` with fallback precedence; OG/Twitter metadata included; canonical/metadataBase set only when server `SITE_URL` is a valid http/https URL. `countMediaReferences()` counts default share + page metadata social image refs.
- Contact form/inbox (Feature 20): `ContactMessage` table stores public submissions (name/email/subject/message, read/archived flags). Public submit action (`actions/contact-form.ts`) is intentionally unauthenticated but validates with Zod, enforces honeypot + in-memory rate limit, returns safe generic errors, and never logs message bodies. Admin inbox pages/actions (`/admin/messages`, `/admin/messages/[id]`, `actions/contact-message.ts`) call `requireAdmin()` and validate IDs; messages rendered as plain text (no raw HTML). No email notification/mail provider.
- No browser E2E framework; manual browser smoke checks are the owner's responsibility.

## Testing gate
- `pnpm run verify` = `pnpm run test` (`vitest run`) -> `pnpm run lint` (`eslint`) -> `pnpm run typecheck` (`tsc --noEmit`) -> `pnpm run build` (`next build`).
- Latest full gate run by agent (this session, after Feature 20): **exit 0** — 57 files / 370 tests passed, lint exit 0 (0 errors, 13 warnings, all pre-existing), typecheck clean, production build passed (`/admin/messages` and `/admin/messages/[id]` present).
- Focused tests run by agent this session (Feature 20): `pnpm exec vitest run tests/contact-message-validation.test.ts tests/contact-message-model.test.ts tests/contact-message-actions.test.ts tests/admin-messages-page.test.tsx tests/public-contact-page.test.tsx tests/admin-shell.test.tsx tests/admin-authorization.test.ts` -> exit 0 (7 files / 47 tests).
- DB commands run by agent this session (approved schema change): `pnpm exec prisma generate` -> exit 0; `pnpm exec prisma migrate deploy` -> exit 0 (applied `20261215130000_feature_20_contact_messages` to local MySQL `coffeeshop` at 127.0.0.1:3309).
- Owner-reported checks: none this session. No manual browser smoke reported for Feature 20 contact form/admin inbox (or prior un-smoked areas).
- No real-DB integration tests.

## Confirmed workflow
- `/architect` writes `docs/plans/<slug>.md` and waits for approval; `/develop` implements only an approved plan. Anything touching >~3 files or the DB should be architected first.
- `/remember save` writes this file; `/remember restore` verifies only what it points to and then stops.
- Owner prefers explicit `go` before installs/migrations; installs and migrations still use their own permission prompts. Owner explicitly approved Feature 20 plan/implementation in this conversation.
- Build-script approvals in `pnpm-workspace.yaml` are limited to `argon2`, `@prisma/engines`, `prisma`, `esbuild` (owner-approved).
- Features 1-19 are committed (latest confirmed commit: `a17ce85 feat(metadata): add page metadata and social sharing controls`). Feature 20 is currently uncommitted.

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
- `feature-9-homepage-content-management: approved -> verified` (`docs/plans/feature-9-homepage-content-management.md`; committed as `ae3c9c6`).
- `feature-10-about-story-content-management: approved -> verified` (`docs/plans/feature-10-about-story-content-management.md`; committed as `3e3a776`).
- `feature-11-gallery-management: approved -> verified` (`docs/plans/feature-11-gallery-management.md`; committed as `8f51d70`).
- `feature-12-contact-location-hours: approved -> verified` (`docs/plans/feature-12-contact-location-hours.md`; committed as `54423ab`).
- `feature-13-public-layout-navigation-footer: approved -> verified` (`docs/plans/feature-13-public-layout-navigation-footer.md`; committed as `81ec957`).
- `feature-14-public-homepage: approved -> verified` (`docs/plans/feature-14-public-homepage.md`; committed in `530d7da`).
- `public-ui-visual-pass: approved -> verified` (`docs/plans/public-ui-visual-pass.md`; committed in `530d7da`).
- `feature-15-public-menu-category-browsing: approved -> verified` (`docs/plans/feature-15-public-menu-category-browsing.md`; committed as `ee2945c`).
- `feature-16-public-about-story-page: approved -> verified` (`docs/plans/feature-16-public-about-story-page.md`; committed as `3f93ad7`).
- `feature-17-public-photo-gallery: approved -> verified` (`docs/plans/feature-17-public-photo-gallery.md`; committed as `ce4364a`).
- `feature-18-public-contact-location-page: approved -> verified` (`docs/plans/feature-18-public-contact-location-page.md`; committed as `98ca996`).
- `feature-19-page-metadata-social-sharing: approved -> verified` (`docs/plans/feature-19-page-metadata-social-sharing.md`; committed as `a17ce85`).
- `feature-20-customer-contact-form-admin-inbox: approved -> verified` (`docs/plans/feature-20-customer-contact-form-admin-inbox.md`; implemented/verified; uncommitted).

## Current task / latest handoff
- Status: Feature 20 (customer contact form and admin inbox, optional) is implemented and verified by agent-run checks; **not committed**. Local migration `20261215130000_feature_20_contact_messages` was applied during this session. Feature 19 is committed (`a17ce85`).
- Feature 20: added `ContactMessage` Prisma model/migration; public contact form on `/contact` (Zod validation, honeypot, in-memory per-email+global rate limit, safe errors, no message-body logging) via `actions/contact-form.ts` + `components/site/contact-form.tsx`; protected admin inbox `/admin/messages` list + `/admin/messages/[id]` detail with read/unread/archive actions in `actions/contact-message.ts` (`requireAdmin()` on every action/page). Admin nav includes Messages. No email provider/notifications.
- Modified tracked paths (current uncommitted worktree): `app/(site)/contact/page.tsx`, `components/admin/admin-nav-items.ts`, `prisma/schema.prisma`, `tests/admin-authorization.test.ts`, `tests/admin-shell.test.tsx`, `tests/public-contact-page.test.tsx`.
- New/untracked paths (current uncommitted worktree): `actions/contact-form.ts`, `actions/contact-message.ts`, `app/admin/messages/`, `components/site/contact-form.tsx`, `docs/plans/feature-20-customer-contact-form-admin-inbox.md`, `lib/contact-rate-limit.ts`, `models/contact-message.ts`, `prisma/migrations/20261215130000_feature_20_contact_messages/`, `tests/admin-messages-page.test.tsx`, `tests/contact-message-actions.test.ts`, `tests/contact-message-model.test.ts`, `tests/contact-message-validation.test.ts`, `validations/contact-message.ts`.
- Checks I ran this session (latest): `pnpm exec prisma generate` -> exit 0. `pnpm exec prisma migrate deploy` -> exit 0 (applied Feature 20 migration). `pnpm exec vitest run tests/contact-message-validation.test.ts tests/contact-message-model.test.ts tests/contact-message-actions.test.ts tests/admin-messages-page.test.tsx tests/public-contact-page.test.tsx tests/admin-shell.test.tsx tests/admin-authorization.test.ts` -> exit 0 (7 files / 47 tests). Full `pnpm run verify` -> exit 0 (57 files / 370 tests; lint 0 errors/13 warnings pre-existing; typecheck clean; build passed).
- Owner-reported checks (not commands I ran): none this session. No manual browser smoke reported for Feature 20 contact form/admin inbox (or prior un-smoked areas).
- Blockers / known issues:
  - Feature 20 changes are uncommitted (dirty worktree) and local DB has Feature 20 migration applied.
  - Manual browser smoke not reported for Feature 20 public form submission, admin inbox/detail read/archive flow, and signed-out `/admin/messages` redirect (and earlier un-smoked areas remain unconfirmed).
  - `tests/admin-authorization.test.ts` allowlist was narrowly updated to include `actions/contact-form.ts` as an intentional public action exception (like `auth.ts`); admin message mutations remain protected.
  - Optional server-only `SITE_URL` env placeholder not added to `.env.example`; canonical/metadataBase omitted unless configured.
  - Currency is hardcoded to `USD` constant (`validations/menu-item.ts`); confirm before real data.
  - Feature 4 plan file header still says `approved` while memory indicates verified — reconcile when convenient.
  - `assertSameOrigin()` exported for future mutating Route Handlers but no mutating production Route Handler uses it yet. `/media/[filename]` is intentional public read-only GET.
  - Login timing side channel for unknown emails remains (low priority). Login/contact rate limiting is single-process in-memory.
  - Documentation inconsistency not changed: `WORKFLOW.md` and `project-overview.md` reference `docs/specs/`, while `AGENTS.md` and plans use `docs/plans/`.
  - No real-DB integration tests.
- Next concrete step: owner manual browser smoke for Feature 20 (`/contact` form submit/validation, `/admin/messages` list/detail/read/archive, signed-out redirect) and any still-unchecked prior areas. After acceptance, run `/review` (schema + new public/admin actions) then commit Feature 20. Then plan/implement Feature 21 (final hardening) via `/architect`.
