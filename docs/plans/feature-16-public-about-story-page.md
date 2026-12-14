# Feature 16 — Public about/story page

Status: `verified`

## 1. Goal

- Visitor can open `/about` and read the coffee shop story from CMS: page title, introduction, hero image, story sections (heading/body/optional image in saved order), and optional mission/values blocks.
- Visitor sees a polished, responsive, accessible public page consistent with the existing site shell (Feature 13) and public page style (Home/Menu). Empty optional content is hidden without broken layout; images have meaningful alt text.
- Visitor gets a clear next step back to an implemented public page (Menu link/CTA; no broken placeholder links).
- Admin does nothing new in this feature: existing Feature 10 admin editor + `saveAboutContent` already manage content and revalidate `/about`.

## 2. Files

### Validation

- No change. Reuse `validations/about.ts` (`aboutContentSchema`) — already validates admin about input. Public page is read-only.

### Model

- No change. Reuse `models/about.ts`:
  - `getPublicAboutContent()` returns public-safe fields only (title/intro/mission/values/hero image + ordered sections with safe media refs; no timestamps/internal admin-only fields).
  - Section order is already enforced by query (`displayOrder asc, id asc`).
- Reuse `models/site-settings.ts#getPublicSiteSettings()` for site name/tagline fallback and safe branding context.

### Action

- No new Server Actions. No existing action changes.
- Confirmed existing behavior: `actions/about.ts#saveAboutContent` already requires admin, validates, saves, and revalidates `/about` and `/admin/about` (no code change).

### Pages/Components

- `app/(site)/about/page.tsx` — **update** existing minimal public page (created in Feature 10) to be the Feature 16 public deliverable.
  - Keep server-component, read-only data loading with `Promise.all([getPublicAboutContent(), getPublicSiteSettings()])`.
  - Render safe CMS text only (React text nodes / `whitespace-pre-line`; no `dangerouslySetInnerHTML`).
  - Respect saved section order (already provided by model) and hide empty optional blocks/sections/images.
  - Add clear “back to menu” / “View the menu” CTA using `next/link` to `/menu` (implemented route). Optionally include other enabled public links only via existing `getEnabledPublicNavItems()`/known implemented routes; do not add Contact/Gallery until implemented.
  - Keep/adjust polished responsive layout (mobile/tablet/desktop), accessible headings/landmarks, visible focus styles on links, and `next/image` with `alt`, `sizes`, and non-priority below-fold handling as appropriate.
  - Use simple metadata derived from CMS content/site settings for this page (e.g. title = About content title or `About {siteName}`; description from intro fallback) without adding Feature 19 metadata CMS controls.
- `components/site/public-nav.ts` — **no change expected** (About already enabled).
- `components/site/reveal.tsx` — **reuse only** (already reduced-motion aware).

### Tests

- `tests/public-about-page.test.tsx` — **update/extend** (Vitest + React Testing Library, `@vitest-environment jsdom`).
- `tests/site-layout.test.tsx` — **no change expected** (already asserts About link enabled). Update only if render/structure expectations change.
- `tests/about-actions.test.ts` / `tests/about-model.test.ts` — **no change expected** (already cover auth/validation/revalidation/reference behavior). Re-run as regression only if touched by mistake (plan does not touch them).

### Database

- No Prisma schema change.
- No migration.
- No seed change.

## 3. Security and authorization

- **Protected/admin entry points:** none added/changed. Admin About editor remains protected by `requireAdmin()` in `app/admin/about/page.tsx`; `saveAboutContent` remains protected by `requireAdmin()` in `actions/about.ts`.
- **Public page:** read-only Server Component. No Server Action, no form submission, no mutation, no Route Handler.
- **Role/ownership/IDOR:** no user-supplied IDs are accepted or used. Public read uses fixed singleton query (`getPublicAboutContent()` id=1) and public-safe `select`.
- **Input validation / trust boundary:** no new untrusted input. Data rendered was previously validated by `validations/about.ts` on admin save; rendering still treats it as untrusted text (escaped by React).
- **Sensitive data handling:** page exposes only public-safe CMS fields/media refs (`storedFilename`, `altText`) and site name/tagline. No internal timestamps, session/JWT/cookie values, password hashes, admin flags, or secret env values.
- **XSS/content safety:** no `dangerouslySetInnerHTML`; no raw HTML rendering. External-link concern does not apply (no CMS external link field rendered here).
- **JWT/Argon2/session implications:** none. No auth/session/token code touched.

## 4. Vitest cases

Add/update concrete cases in `tests/public-about-page.test.tsx`:

1. **Happy path / full content render:** mocked `getPublicAboutContent()` + `getPublicSiteSettings()` returns complete content; page renders title, intro, hero image alt/src path, all story section headings/bodies in order, mission/values blocks, and a menu CTA/link to `/menu`.
2. **Empty optional content hidden:** missing hero image, no sections, empty mission/values, missing optional media render no broken empty blocks/images and no mission/values headings when empty.
3. **Safe plain-text rendering (XSS regression):** content containing `<script>` / HTML-like text renders as visible text; `container.querySelector("script")` is null; no `dangerouslySetInnerHTML` path.
4. **Section order respected:** mocked sections in non-display-order array are rendered in model-provided order (test uses the order returned by model mock; model-order contract remains covered by `about-model` tests).
5. **Image alt fallback / safe media path:** when image alt text is empty, fallback alt is meaningful (section heading/title/site name context); rendered `src` uses `/media/<encoded filename>`.
6. **Unavailable/missing CMS content fallback:** when about content is default/empty and settings provide site name/tagline, page shows safe fallback heading/intro (no crash/blank page).
7. **No admin/private controls leak:** rendered output contains no admin edit links, no save controls, and no sensitive keys/values (e.g. `passwordHash`, `JWT_SECRET`, `session`).

Regression (existing, must remain green): `tests/about-model.test.ts`, `tests/about-actions.test.ts`, `tests/admin-about-page.test.tsx`, `tests/site-layout.test.tsx`.

No browser E2E framework.

## 5. Needs approval

- **New packages:** none.
- **Database/schema/migration changes:** none.
- **New folders:** none.
- **External services:** none.
- **Small scope decision (confirm in approval):** update the existing minimal `app/(site)/about/page.tsx` in place (Feature 10 created it as a minimal public render; Feature 16 is the roadmap’s public-page completion/polish pass). No admin/editor/model/schema changes.

## 6. Out of scope

- Feature 10 admin About editor changes, new CMS fields, section visibility flags, draft/publish workflow, or rich text/HTML support.
- Feature 13 layout/nav/footer redesign (only consume existing shell).
- Feature 19 metadata CMS/social-share admin controls.
- Contact page/links beyond already-implemented routes (Contact route remains disabled until Feature 18).
- Testimonials, staff profiles, careers, map/embed, animations beyond existing `Reveal` pattern, or new UI dependencies.
- DB/schema/migration, new packages, browser E2E.

## 7. How to verify

Exact targeted Vitest command:

```powershell
pnpm exec vitest run tests/public-about-page.test.tsx tests/site-layout.test.tsx tests/about-model.test.ts tests/about-actions.test.ts tests/admin-about-page.test.tsx
```

Full required gate (one-shot):

```powershell
pnpm run verify
```

(`pnpm run verify` = `pnpm run test` [`vitest run`] + `pnpm run lint` + `pnpm run typecheck` + `pnpm run build`)

Manual browser checklist (owner):

- Open `/about` on mobile, tablet, and desktop: hero/title/intro, sections, and mission/values spacing/readability look right; no horizontal overflow.
- Confirm CMS-managed text and images appear; empty optional mission/values/section images/hero are absent without broken gaps.
- Confirm section order matches admin-configured order.
- Confirm image alt text is meaningful (inspect a hero/section image).
- Click the menu CTA/link: it goes to `/menu` (implemented route) and keyboard focus is visible.
- Confirm no admin controls/private data appear on the public page.
- As admin, change About content and save; reload `/about` and confirm updated content appears (revalidation path already in action).

## 8. Status

`awaiting approval`
