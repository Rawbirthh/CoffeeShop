# Project Overview — Coffee Shop Website and Admin CMS

> This document is the product source of truth for the coffee shop website and its admin content-management application. Implement **one feature at a time**. Each feature has its own objective, dependencies, scope, rules, acceptance criteria, and test expectations. General engineering standards and the OpenCode workflow belong in `AGENTS.md` and `.opencode/commands/`.

## How to work with this roadmap in OpenCode

Features use global numbers. Do not implement an entire phase or multiple features in one request.

### Architect one feature without coding

```text
/architect Read project-overview.md. Architect Feature 1 only.
Inspect the existing repository and verify the dependencies for this feature.
Create a detailed specification under docs/specs/.
Do not implement application code, install packages, or start another feature.
Wait for my approval.
```

The Architect specification should contain, at minimum: objective, dependencies, in-scope work, out-of-scope work, business rules, data model changes, server/API actions, UI states, authorization requirements, acceptance criteria, test cases, risks, and implementation notes. It may refine a requirement only when the decision is documented and approved.

### Develop only the approved specification

```text
/develop Implement only the approved specification for Feature 1.
Use project-overview.md as the product requirements source.
Write and run the required Vitest tests, then run the project's verification checks.
Do not start Feature 2 or silently expand the scope.
Report commands run, results, failures, and any remaining manual checks.
```

Replace `1` with the selected feature number. The Developer must locate and follow the approved specification created by the previous Architect command. If the specification is missing or not approved, stop and ask for the missing approval rather than inventing one.

### Feature completion and session handoff

After implementation, automated verification, independent review as appropriate, and manual browser checks:

```text
/remember save
```

Commit the accepted feature. Start a fresh OpenCode session, then run:

```text
/remember restore
```

Review the restored progress and dependencies before architecting the next feature. Use `/design` only when a feature needs a more detailed visual design. `/design` is optional; it must not implement application features or change business rules.

## Product summary

Build a responsive coffee shop website with a protected admin web application (CMS). The public website is what customers see. The admin application lets authorized staff manage the content shown on that public website without editing source code.

The initial product is a **content-managed marketing and menu website**, not an online ordering platform. An administrator should be able to update menu categories, menu item names and descriptions, prices, availability, product photos, homepage sections, the shop story, gallery photos, opening hours, location, and contact/social information. Saved changes should appear on the public website without a developer changing the code.

### Primary audiences

- **Public visitors / customers:** Browse the coffee shop's menu, learn about the shop, view photos, and find contact details, location, and opening hours. No account is required.
- **Administrators:** Sign in to a protected dashboard and manage the website's content and uploaded media.

### Initial release goals

1. Secure administrator authentication and server-enforced authorization.
2. A usable CMS for menu categories, menu items, prices, images, and website pages/settings.
3. A polished, responsive public website that reads its content from the CMS/database.
4. Automated tests and repeatable verification for every feature.

### Product boundary: not an online store

The following are **out of scope** for the initial roadmap: shopping cart, checkout, online payment, delivery, customer accounts, customer order history, POS integration, inventory/stock management, loyalty points, table reservations, and online ordering. Showing menu item availability does not imply inventory tracking. These can be proposed as separate future features if the product scope changes.

## Technical and engineering constraints

- Preserve the existing Next.js starter and repository architecture. Feature 1 must inspect the actual repository before recommending changes. Do not replace the starter, database, ORM, package manager, or major dependencies without approval.
- Use the repository's existing Next.js and TypeScript conventions. Prefer server-side data access for protected/admin operations and public content retrieval where the current architecture supports it.
- The selected database and ORM must be confirmed from the repository or `/setup`; do not assume a database or install a replacement without approval.
- Use Zod for server-side validation at trust boundaries, consistent with the approved agent configuration.
- Authentication must use signed JWTs (for example, `jose`) and password hashing must use **Argon2id** (for example, the `argon2` package). Argon2id is the intended algorithm; it is not Argon4.
- Store the JWT in a secure, HttpOnly cookie, not localStorage or sessionStorage. Use appropriate `Secure`, `SameSite`, path, and expiry settings. Verify signature, expiry, issuer, and audience. Use a revocable server-side session record and check that session and administrator account on protected requests; a valid signature alone is not sufficient authorization.
- Logout must revoke the server-side session and clear the cookie. Protect cookie-authenticated state-changing operations against CSRF using the framework's supported protections and an explicit same-origin strategy.
- Use database-backed administrator status/authorization on the server. Hiding an admin link in the UI is never an authorization boundary.
- Public administrator self-registration is disabled. The initial admin is provisioned through a trusted seed, CLI command, or protected setup procedure. Any later admin provisioning must be explicitly authorized and documented.
- Automated tests use **Vitest** and suitable component-testing tools such as React Testing Library when needed. **Do not install or use Playwright.** Browser verification is a manual developer check in this project workflow.
- Do not claim a feature is complete if required tests or verification commands were skipped, failed, or could not be run. Report blockers honestly.
- Use the existing design system and UI components where available. Do not introduce a new component library without an approved reason.
- Keep secrets in environment variables. `.env.example` contains placeholders only; never commit real credentials, JWT secrets, uploaded private files, or generated secret values.

## Shared product and business rules

### Website content is CMS-managed

- Public-facing text, images, prices, categories, opening hours, location, and contact details must come from persisted site content, not hard-coded JSX/TSX values.
- A content field may have a safe fallback for an empty initial database, but the fallback must not prevent an admin from managing the real value. Document seed/default content.
- When an administrator saves a valid change, the new content becomes the public version according to the approved save behavior. The initial release uses immediate publishing on save; a multi-stage draft/approval workflow and revision history are not required unless separately approved.
- Public pages must handle missing optional content gracefully. Do not expose admin-only fields, internal IDs unnecessarily, authentication data, or private operational data in public responses.
- Cached public pages/data must be revalidated or refreshed after successful admin mutations so visitors do not continue seeing stale prices, images, or content. Define the invalidation method based on the actual Next.js version and caching approach.

### Administrator access

- Only an authenticated, active administrator may access admin pages, admin APIs, Server Actions, uploads, or content mutations.
- Authorization must be checked on the server for every protected operation, including direct requests and guessed record IDs.
- The initial product may use one `ADMIN` capability/role. Do not build a generic role/permission editor unless the product later requires multiple staff roles.
- Never accept an admin flag, role, owner ID, or permission from public form input as authority.
- Use rate limiting or an equivalent abuse control for login attempts. Avoid revealing whether a username/email exists in authentication error messages.

### Menu categories and menu items

- Categories are admin-managed data, not hard-coded frontend constants.
- A menu item belongs to one valid category. The server must verify the category exists and is eligible for assignment.
- A menu item should support at least: name, slug or stable identifier, description, price, currency, category, image reference, public visibility/active state, availability state, featured state, and display order. The Architect must inspect the existing schema and avoid duplicating equivalent fields.
- Store prices using a precise decimal/database decimal representation, not binary floating-point arithmetic. Currency is explicit and configured for the shop; do not silently convert or compare currencies.
- Validate that prices are non-negative and within a documented maximum/precision. Display formatting must be consistent across menu cards and any featured sections.
- Separate public visibility from availability. An unavailable item may remain visible with a clear unavailable label if that behavior is approved; it must not be mistaken for stock tracking. Admins can hide an item from the public menu without deleting historical data.
- If a category is already used by menu items, deactivate/archive it rather than deleting it and breaking existing associations. Define how items in inactive categories appear publicly before implementing the relevant feature.
- Never allow a visitor to change menu data. Public routes are read-only.

### Images and media

- Validate uploads server-side using detected file type/MIME and size limits. Do not trust file extensions or client-provided content types alone.
- Restrict uploads to approved image formats. Reject executable, HTML, SVG-with-active-content, and unrelated file types unless a later security review explicitly approves a safe handling strategy.
- Generate opaque storage names; do not use a user-supplied filename as a storage path. Store metadata and a controlled reference in the database.
- Only administrators may upload, replace, or remove media. Public visitors may only retrieve media intentionally attached to published public content.
- Prevent deletion of media that is still referenced by a site setting, menu item, page section, or gallery item, unless the same operation safely updates/removes all references.
- Provide descriptive alternative text for meaningful images. Decorative images may use empty alt text where appropriate.

### Public website and privacy

- Public pages are readable without authentication. Admin pages and mutations are protected.
- The public website exposes only fields required to display approved content.
- Do not expose administrator account details, JWTs, password hashes, internal notes, or database secrets.
- Forms must validate and safely render user input. Do not render arbitrary admin-entered HTML. Use plain text or an explicitly sanitized rich-text format if rich text is later approved.
- The initial website represents one coffee shop/location. Multi-branch management is out of scope unless explicitly added later.

### UI and accessibility

- Public pages and the admin dashboard must be responsive for mobile, tablet, and desktop.
- Forms must have labels, clear validation feedback, loading/submission states, and error states.
- Images need appropriate alternative text; interactive controls must be keyboard accessible and have visible focus states.
- Use consistent spacing, typography, color, and component behavior. Do not add decorative animations that interfere with readability or reduced-motion preferences.

## Feature roadmap

Implement one feature at a time, respecting dependencies.

### Phase 0 — Foundation and security

- **Feature 1 — Existing project foundation audit and verification**
- **Feature 2 — Administrator authentication and account lifecycle**
- **Feature 3 — Server-side administrator authorization and session security**
- **Feature 4 — Admin application shell and dashboard**

### Phase 1 — CMS and content management

- **Feature 5 — Media library and secure image uploads**
- **Feature 6 — Site identity and global website settings**
- **Feature 7 — Menu category management**
- **Feature 8 — Menu item management, including price and availability**
- **Feature 9 — Homepage content management**
- **Feature 10 — About/story page content management**
- **Feature 11 — Gallery management**
- **Feature 12 — Shop contact, location, and opening-hours management**

### Phase 2 — Public website

- **Feature 13 — Public website layout, navigation, and footer**
- **Feature 14 — Public homepage**
- **Feature 15 — Public menu and category browsing**
- **Feature 16 — Public about/story page**
- **Feature 17 — Public photo gallery**
- **Feature 18 — Public contact and location page**

### Phase 3 — Discoverability and optional engagement

- **Feature 19 — Page metadata and social sharing controls**
- **Feature 20 — Customer contact form and admin inbox** (optional; not required for the first public release)
- **Feature 21 — Final accessibility, performance, and security hardening**

### Phase 4 — Content enhancements (optional)

- **Feature 22 — Curated testimonials management and public display**
- **Feature 23 — Announcements, events, and promotions management**
- **Feature 24 — FAQ management and public FAQ page**
- **Feature 25 — Menu highlights and seasonal specials**

If any Phase 4 enhancement is implemented after Feature 21, run an equivalent final hardening/verification pass before release.

## Detailed feature specifications

## Feature 1 — Existing project foundation audit and verification

**Objective:** Audit the existing Next.js starter so all later features use the actual installed stack and conventions rather than assumptions.

**Dependencies:** None.

**In scope:**

- Inspect the repository structure, Next.js version/router, React, TypeScript settings, package manager, installed UI system, CSS approach, database, ORM, environment handling, authentication starter code, lint/type-check/build scripts, and test setup.
- Identify existing CMS, admin, upload, or content functionality that can be reused.
- Verify existing setup and development commands where the environment allows.
- Identify missing or unsafe configuration and propose the smallest required correction.
- Document actual setup, environment, database, migration, test, verification, and development commands in `README.md` when needed.
- Confirm how `pnpm verify` is or should be composed from the repository's real scripts. Do not pretend a script exists if it does not.

**Out of scope:** Implementing the coffee shop CMS, replacing the starter, redesigning the application, implementing authentication, changing database/ORM, or installing major dependencies without approval.

**Acceptance criteria:**

- The actual stack, key versions, router, database/ORM, and existing architecture are documented.
- The existing app starts and renders where the environment permits.
- Existing lint, type-check, test, and build commands are verified or their blockers are recorded.
- `.env.example` contains placeholders only; no secrets are committed.
- Existing functionality and starter conventions are preserved.
- The Developer provides a short foundation audit and a list of approved follow-up actions.

**Tests/checks:** Run existing tests, lint, type-check, and build scripts where available. Verify database connectivity/migration status only when a usable database is configured. No Playwright.

**Deliverables:** Repository audit, verified setup instructions, test/verification report, and only the minimal approved foundation corrections.

## Feature 2 — Administrator authentication and account lifecycle

**Objective:** Provide secure sign-in and sign-out for administrators before protected CMS functionality is introduced.

**Dependencies:** Feature 1.

**In scope:**

- Administrator login using the account identifier and password fields selected by the approved specification.
- Password verification using Argon2id hashes.
- JWT issuance and verification using a maintained JOSE implementation compatible with the installed runtime.
- Store the JWT in an HttpOnly cookie with appropriate Secure, SameSite, expiry, and path settings.
- Provision the first administrator through a trusted seed, CLI command, or protected setup process.
- Provide logout and a safe unauthenticated state.
- Provide a protected admin entry/login route and safe redirect behavior.
- Add login attempt throttling or another approved rate-limiting control.

**Out of scope:** Public user registration, customer accounts, social login, multi-factor authentication, SSO, and a self-service public admin registration form. Password-reset email is deferred unless mail configuration and recovery rules are explicitly approved.

**Rules:**

- Use Argon2id, not plaintext, reversible encryption, or a fast general-purpose hash.
- Never store JWTs in localStorage/sessionStorage or return secrets to the browser JavaScript environment.
- Validate all login input on the server. Return a generic invalid-credentials response that does not disclose whether an account exists.
- Do not accept role/admin status from login or setup form input.
- Keep JWT signing secrets in environment variables and fail safely when required configuration is missing.

**Acceptance criteria:**

- A provisioned administrator can sign in with valid credentials.
- Invalid credentials are rejected with a safe message.
- Passwords are stored only as Argon2id hashes.
- The JWT cookie has the approved security attributes and expiry.
- Logout clears the cookie and completes the server-side logout procedure defined in Feature 3.
- No public admin registration route exists.
- Login abuse controls are active and do not block normal use unexpectedly.

**Tests:** Valid login; invalid password; unknown account with non-enumerating response; malformed input; Argon2id hash verification; cookie flags; missing JWT secret; login throttling; logout behavior; and no public registration/admin escalation path.

## Feature 3 — Server-side administrator authorization and session security

**Objective:** Enforce administrator-only access consistently across admin pages, route handlers, APIs, Server Actions, and content mutations.

**Dependencies:** Feature 2.

**In scope:**

- Add a reusable server-side authentication/session verification function and an explicit `requireAdmin`-style guard consistent with the Next.js architecture.
- Persist a server-side session record associated with the administrator and token/session identifier so sessions can be revoked.
- On protected requests, verify JWT signature and claims, check the session record, and confirm the administrator account is active.
- Revoke the session on logout and reject expired, revoked, unknown, or otherwise invalid sessions.
- Apply the guard to every protected admin page and server mutation. Middleware may provide early redirects but must not be the only authorization check.
- Protect cookie-authenticated state-changing operations with the approved CSRF/same-origin controls.

**Out of scope:** A generic multi-role and permission-management product, customer authorization, company/branch permissions, and device/session management UI.

**Rules:**

- A valid JWT signature alone does not grant access; the active database-backed session and administrator status must also be checked.
- Never trust client-supplied user IDs, role names, admin booleans, or session identifiers as proof of authorization.
- Deny access by default when verification or session lookup fails.
- Do not leak whether a token failed due to a particular account or secret detail in public responses.
- Rotate or expire sessions according to the approved token/session lifetime policy.

**Acceptance criteria:**

- Guests are redirected from admin pages to login or receive the correct unauthorized response for APIs.
- Authenticated non-admin accounts, if any exist, cannot access admin routes.
- Revoked, expired, malformed, and invalid-signature tokens are rejected.
- Deactivated administrators lose access on the next protected request.
- Direct requests to Server Actions/API endpoints are protected, not only UI navigation.
- Logout revocation makes the previous token unusable for protected operations.

**Tests:** Guest denial; authorized admin access; deactivated account denial; expired token; tampered token; revoked/unknown session; missing session record; direct endpoint access; CSRF/origin validation where applicable; and safe unauthorized response behavior.

## Feature 4 — Admin application shell and dashboard

**Objective:** Provide the protected workspace from which administrators manage the coffee shop website.

**Dependencies:** Feature 3.

**In scope:**

- Responsive admin layout with sidebar/navigation, page title area, admin account menu, logout action, and consistent content container.
- Navigation entries for dashboard, site settings, media, menu categories, menu items, homepage, about page, gallery, and contact details as those features become available.
- Dashboard overview with useful content-management links and basic counts/status indicators when the required data exists.
- Reusable admin form, table/list, confirmation, feedback, loading, empty, and error patterns consistent with the existing UI library.

**Out of scope:** Public website layout, analytics beyond simple operational counts, staff roles, advanced reporting, and content CRUD not yet covered by later features.

**Rules:**

- Every admin route and data request remains protected by Feature 3.
- Hiding navigation links is not authorization.
- Dashboard counts must use bounded queries and must not expose private credentials or secrets.
- Do not create placeholder navigation links that appear functional but have no implemented destination; clearly mark unfinished areas or omit them until their feature exists.

**Acceptance criteria:**

- An authenticated administrator can access the dashboard and navigate to implemented CMS sections.
- Guests cannot view the admin shell.
- The layout works on desktop and mobile.
- Logout is accessible from the admin interface.
- Loading, empty, and error states are usable and accessible.

**Tests:** Admin layout access control; guest redirect; navigation rendering; logout action; responsive/component behavior where testable; and no exposure of protected shell data to guests.

## Feature 5 — Media library and secure image uploads

**Objective:** Give administrators one safe place to upload, view, reuse, replace, and remove images used throughout the public website.

**Dependencies:** Feature 3, Feature 4.

**In scope:**

- Admin media library with paginated or bounded image listing, preview, filename/metadata, upload date, and alt-text field.
- Upload, replace, and remove image operations.
- Support the approved raster formats (recommended initial formats: JPEG, PNG, and WebP) and a documented maximum upload size.
- Store images using the configured local or object storage approach discovered/approved in Feature 1.
- Save media metadata and stable references in the database.
- Provide media selection from later CMS forms rather than asking admins to paste arbitrary file paths.

**Out of scope:** Video/audio upload, user-generated public uploads, image editing/cropping tools, stock-photo integrations, and a full digital asset management workflow.

**Rules:**

- Enforce upload authorization on the server.
- Validate the actual file type/content and size server-side; do not trust file extension or browser MIME alone.
- Generate safe opaque storage names and prevent path traversal.
- Reject executable, HTML, SVG active content, and non-image uploads.
- Do not delete a media record/file while referenced by public content unless references are safely removed or replaced in the same approved operation.
- Provide accessible alt text for meaningful images. Do not expose private storage paths or credentials.

**Acceptance criteria:**

- An authorized admin can upload an allowed image and see it in the media library.
- Invalid, oversized, or non-image files are rejected safely.
- Uploaded images can be selected by later content editors.
- Used media cannot be accidentally deleted without resolving references.
- Publicly referenced images load without exposing admin-only storage information.
- The media library is usable on mobile and desktop.

**Tests:** Valid upload; invalid MIME/content; extension spoofing; size limit; unauthenticated upload denial; path traversal attempt; replace operation; referenced-media deletion prevention; metadata/alt text validation; and storage failure handling.

## Feature 6 — Site identity and global website settings

**Objective:** Allow administrators to manage the coffee shop's core brand identity and global display settings.

**Dependencies:** Feature 4, Feature 5.

**In scope:**

- Admin form for site/coffee shop name, tagline, logo, favicon where supported, and approved brand display settings.
- Select logo/favicon from the Media Library.
- Configure a small, documented set of brand colors only if the existing theme implementation supports safe controlled values.
- Store global settings in persistent storage and expose only public-safe values to the public website.

**Out of scope:** Arbitrary custom CSS/JavaScript injection, a drag-and-drop theme builder, per-page design-system editing, and multi-brand/multi-location support.

**Rules:**

- Validate text lengths, URLs, color formats, and media references on the server.
- Do not allow administrators to inject scripts, arbitrary CSS, or raw HTML through settings.
- Use sensible defaults when optional settings are empty.
- Updates should revalidate public pages that use the settings.

**Acceptance criteria:**

- Admin can update the site name, tagline, and logo.
- Selected logo references valid media and appears in public-site branding after save.
- Invalid settings are rejected with clear field-level feedback.
- Public responses expose only the intended settings.
- Empty settings use documented defaults without breaking the website.

**Tests:** Authorized update; guest denial; text/URL/color validation; invalid media reference; public-safe settings payload; default behavior; and cache revalidation.

## Feature 7 — Menu category management

**Objective:** Let administrators create and maintain the categories used to organize the coffee shop menu.

**Dependencies:** Feature 3, Feature 4.

**In scope:**

- Paginated or bounded category list.
- Create, view, edit, activate/deactivate, and reorder categories.
- Category fields: name, stable slug/key, optional description, optional image reference, active/public state, and display order.
- Search by category name if useful for the expected data volume.

**Out of scope:** Menu item management, customer-side filtering UI, advanced category nesting, and multi-language category content.

**Rules:**

- Category name and slug/key must be unique under the approved normalization rules.
- Only active categories are offered when creating or reassigning new menu items.
- A category referenced by existing menu items must be deactivated/archived instead of hard-deleted.
- Define the public visibility behavior for items in an inactive category before Feature 15 is implemented.
- All mutations require server-side admin authorization and Zod validation.

**Acceptance criteria:**

- Admin can create, edit, activate/deactivate, and reorder categories.
- Duplicate names/slugs are rejected clearly.
- Referenced categories cannot be hard-deleted in a way that breaks menu items.
- Category list supports useful loading, empty, success, and error states.
- Guests cannot mutate category data.

**Tests:** CRUD; duplicate normalization; invalid fields; active/inactive behavior; referenced category deletion protection; order persistence; guest denial; and admin authorization.

## Feature 8 — Menu item management, including price and availability

**Objective:** Let administrators manage the coffee shop's products/menu entries, including photos, descriptions, prices, categories, and public availability.

**Dependencies:** Feature 5, Feature 7.

**In scope:**

- Admin menu item list with pagination/bounded loading, search, and category/visibility/availability filters.
- Create, view, edit, hide/show, feature/unfeature, reorder, and archive menu items.
- Fields: name, stable slug/key, short description, optional longer description, price, configured currency, category, optional image reference, public visibility, availability, featured flag, and display order.
- Allow administrators to replace an item's photo and update price/category without changing application code.
- Preview the item's public card presentation where practical.

**Out of scope:** Cart, checkout, orders, inventory quantity, ingredient/recipe management, POS sync, discounts/coupons, variants/modifiers, and automatic pricing rules.

**Rules:**

- Price must be stored as a precise decimal value and formatted consistently using the configured currency. Never use floating-point arithmetic as the source of truth for money.
- Validate non-negative price and configured precision/range.
- Validate that the selected category is eligible and the selected image is a valid media record.
- Keep public visibility separate from availability. The specification must define whether unavailable items remain visible with a label; the recommended default is visible with an "Unavailable" indicator when the item itself remains published.
- Hiding/archiving an item must not destroy its historical record or referenced media unexpectedly.
- Public visitors cannot mutate products or submit price/category/availability changes.

**Acceptance criteria:**

- Admin can create and edit menu items.
- Admin can change an item's picture, price, category, description, featured state, and availability.
- Invalid prices, categories, or media references are rejected.
- Public visibility changes are reflected on the public menu after save and cache revalidation.
- Search and filters return the correct admin records.
- Guests cannot create, edit, archive, or reorder menu items.

**Tests:** Create/edit; price boundaries/precision; invalid category; invalid media reference; update image/price/category; availability versus visibility; hide/archive behavior; sorting; filters/search; guest denial; and public payload field safety.

## Feature 9 — Homepage content management

**Objective:** Allow administrators to manage the main content sections displayed on the public homepage.

**Dependencies:** Feature 5, Feature 6, Feature 8.

**In scope:**

- Admin editor for the hero/banner headline, supporting text, hero image, primary call-to-action label/link, and optional secondary call-to-action.
- Manage an optional announcement/promotion banner using approved text and link fields.
- Select featured menu items from existing menu items rather than re-entering product details.
- Manage a short shop introduction/teaser and its image if required by the approved design.
- Control visibility and display order for the supported homepage sections.
- Provide a preview or clear indication of the content that will appear publicly.

**Out of scope:** A fully general page builder, arbitrary HTML/CSS/JS, unrestricted block nesting, campaign scheduling, and multi-language content.

**Rules:**

- All links and media references must be validated.
- Featured menu items must reference existing eligible menu items; the homepage must not expose hidden or ineligible products.
- Use structured fields and safe text rendering; do not render raw admin-entered markup.
- On save, revalidate the public homepage.

**Acceptance criteria:**

- Admin can update hero text, image, CTA, announcement, introduction, and featured item selection.
- Changes appear on the public homepage after save.
- Missing optional sections are hidden gracefully.
- Invalid links/media/product references are rejected.
- Guests cannot modify homepage content.

**Tests:** Admin update; guest denial; text and URL validation; media reference; featured product eligibility; section visibility/order; empty-state behavior; and cache revalidation.

## Feature 10 — About/story page content management

**Objective:** Allow administrators to manage the coffee shop's story and brand information shown on the About page.

**Dependencies:** Feature 5, Feature 6.

**In scope:**

- Edit page title, introduction, story/body sections, optional mission/values statements, and associated images.
- Add, edit, remove, and reorder a small set of structured content sections if needed by the approved page design.
- Preview the content before or after saving.

**Out of scope:** General-purpose visual page builder, arbitrary scripts/HTML, staff directory, careers page, and multilingual page translations.

**Rules:**

- Use structured text fields or a specifically approved sanitized rich-text format.
- Validate length limits and all media references.
- Public page must not display empty sections or broken images.
- Updates must revalidate the public About page.

**Acceptance criteria:**

- Admin can update the shop story and associated photos.
- Sections can be reordered if section ordering is part of the approved design.
- Saved content appears on the public About page.
- Unsafe markup and invalid media references are rejected.
- Guests cannot edit About content.

**Tests:** CRUD/update; section order; length validation; unsafe markup handling; media reference validation; public content response; guest denial; and cache revalidation.

## Feature 11 — Gallery management

**Objective:** Allow administrators to manage the photo gallery displayed on the public website.

**Dependencies:** Feature 5, Feature 4.

**In scope:**

- Admin gallery list with image preview, title/caption, alt text, visibility, and display order.
- Add gallery entries by selecting an image from the Media Library.
- Edit caption/alt text, reorder, hide/show, and remove gallery entries.
- Support a reasonable number of images with pagination or controlled loading if needed.

**Out of scope:** Video gallery, customer photo submissions, social media import, image editing, and public comments/likes.

**Rules:**

- Gallery entries must reference valid media.
- Meaningful images need descriptive alt text; captions are optional.
- Removing a gallery entry must not delete media still used elsewhere.
- Only visible entries appear publicly.

**Acceptance criteria:**

- Admin can add, edit, reorder, hide, and remove gallery entries.
- Public gallery shows only visible entries in the chosen order.
- Invalid/missing images are handled gracefully.
- Guests cannot change gallery records.

**Tests:** Add/edit/remove; media reference integrity; visibility filtering; ordering; alt-text validation; guest denial; and safe public payload.

## Feature 12 — Shop contact, location, and opening-hours management

**Objective:** Let administrators maintain accurate shop contact and visit information without code changes.

**Dependencies:** Feature 4, Feature 6.

**In scope:**

- Edit public phone number, email address, physical address, map/directions URL, and approved social profile URLs.
- Manage regular opening hours by day, including closed days and optional opening/closing time.
- Support a temporary notice such as holiday hours or a short closure notice if included in the approved UI.
- Validate and preview the data before saving.

**Out of scope:** Multiple branches, table reservations, live business-status integration, delivery zones, geocoding services, and automated holiday calendars.

**Rules:**

- Validate phone/email/URL formats on the server while allowing legitimate local phone formats.
- Store times in a consistent documented format and display them in the shop's configured timezone. Do not infer a timezone from the visitor's browser.
- Represent closed days explicitly; do not use ambiguous blank values to mean both closed and unknown.
- Expose only the public contact information intended for visitors.

**Acceptance criteria:**

- Admin can update phone, email, address, map link, social links, and opening hours.
- Invalid contact fields and time ranges are rejected.
- Closed days and optional temporary notices render correctly.
- Public pages show the latest saved information.
- Guests cannot edit shop details.

**Tests:** Valid/invalid phone/email/URL; opening/closing validation; closed-day behavior; timezone display; temporary notice; guest denial; and cache revalidation.

## Feature 13 — Public website layout, navigation, and footer

**Objective:** Build the shared responsive layout used by all public pages.

**Dependencies:** Feature 6, Feature 12.

**In scope:**

- Public header/navigation with site name/logo and links to Home, Menu, About, Gallery, and Contact pages.
- Shared footer with appropriate contact/social/opening-hours snippets sourced from CMS settings.
- Responsive mobile navigation and consistent page container, typography, spacing, buttons, and links.
- Basic accessible landmarks, keyboard navigation, visible focus, and skip-link behavior where appropriate.

**Out of scope:** Admin navigation, customer accounts, ordering/cart navigation, and page-specific content sections covered by later features.

**Rules:**

- Public layout must use CMS-managed site identity and global settings.
- Do not expose admin-only controls or data in the public shell.
- Navigation links must lead to implemented public routes; do not show broken placeholder routes.
- Preserve the chosen brand design system and respect reduced-motion preferences.

**Acceptance criteria:**

- All public pages share consistent navigation and footer.
- Layout works on mobile, tablet, and desktop.
- Logo/site identity and footer details are sourced from CMS settings.
- Navigation and interactive elements are keyboard accessible.
- Public pages remain accessible without signing in.

**Tests:** Component rendering; public-safe data mapping; navigation destinations; responsive/component states where testable; keyboard/accessibility checks at component level; and no admin data leakage.

## Feature 14 — Public homepage

**Objective:** Display a polished homepage using the content managed in Feature 9.

**Dependencies:** Feature 9, Feature 13.

**In scope:**

- Render hero headline, supporting text, hero image, CTA links, optional announcement, shop introduction, and featured menu items.
- Provide clear navigation to the full menu, About, Gallery, and Contact pages.
- Handle missing optional content gracefully.
- Optimize images using the capabilities of the installed Next.js version and configured media storage.

**Out of scope:** Online ordering, customer personalization, dynamic advertising, and real-time promotions.

**Rules:**

- Render persisted CMS content; do not duplicate editable content as hard-coded page text.
- Only eligible/visible menu items may be featured.
- Validate external links and use safe link behavior.
- Do not expose unpublished CMS records.

**Acceptance criteria:**

- Homepage displays the saved CMS content correctly.
- Admin content updates appear after the approved cache refresh/revalidation behavior.
- Featured menu cards link to the menu or relevant section.
- Empty optional sections do not leave broken layouts.
- Page is responsive and has meaningful image alternatives.

**Tests:** Homepage data mapping; featured item filtering; missing content behavior; visibility rules; CTA link behavior; and metadata/content safety.

## Feature 15 — Public menu and category browsing

**Objective:** Let visitors browse current coffee shop menu items grouped or filtered by admin-managed categories.

**Dependencies:** Feature 7, Feature 8, Feature 13.

**In scope:**

- Public menu page showing active/public categories and their eligible menu items.
- Display item image, name, description, formatted price, and availability label according to the approved content rules.
- Category navigation/filtering or anchor links suitable for the menu size.
- A clear empty state when there are no public menu items.
- Mobile-friendly menu cards and category navigation.

**Out of scope:** Cart, ordering, payment, stock counts, delivery, item customization, and customer reviews.

**Rules:**

- Only public/active categories and visible menu items are shown.
- Do not expose internal admin fields, storage paths, or private records.
- Price display uses the configured currency and consistent decimal formatting.
- Unavailable items follow the approved visibility/label rule; they are not presented as orderable inventory.
- Public filters are read-only and cannot mutate database records.

**Acceptance criteria:**

- Visitors can browse the menu without authentication.
- Items appear under the correct category and in the saved order.
- Updated item names, photos, prices, descriptions, and categories appear publicly after save/revalidation.
- Hidden items and inactive categories follow the documented visibility rules.
- Unavailable status is clear where the item remains visible.
- Menu layout works on mobile and desktop.

**Tests:** Category/item visibility; sorting; price formatting; unavailable behavior; hidden item exclusion; empty state; public data exposure; and read-only behavior.

## Feature 16 — Public about/story page

**Objective:** Present the coffee shop story and brand information managed by Feature 10.

**Dependencies:** Feature 10, Feature 13.

**In scope:**

- Render About page title, introduction, story sections, optional mission/values, and associated images.
- Respect content section order and visibility.
- Provide a link back to the menu or contact page where appropriate.

**Out of scope:** Staff profiles, job applications, customer testimonials/reviews, and general page-builder functionality.

**Rules:**

- Render safe structured content only.
- Do not expose hidden/unpublished sections.
- Missing optional content must not break page layout.

**Acceptance criteria:**

- Public About page displays CMS-managed text and photos.
- Admin updates appear after save/revalidation.
- Images have appropriate alt text.
- Page is responsive and accessible.

**Tests:** Content mapping; hidden/empty section handling; safe text rendering; image alternatives; and public data exposure.

## Feature 17 — Public photo gallery

**Objective:** Display the approved gallery images managed in Feature 11.

**Dependencies:** Feature 11, Feature 13.

**In scope:**

- Responsive grid/list of visible gallery entries.
- Display caption when available and meaningful alt text for each image.
- Optional accessible image enlargement/lightbox only if included in the approved design.
- Graceful empty state when no images are published.

**Out of scope:** User submissions, comments, ratings, social imports, and video playback.

**Rules:**

- Only visible gallery entries are displayed.
- Use safe image URLs generated by the configured media system.
- Any lightbox must support keyboard operation and closing, and must not be required to access the image/caption.

**Acceptance criteria:**

- Public gallery displays admin-selected images in their saved order.
- Hidden entries do not appear.
- Captions and alt text are handled correctly.
- Gallery is responsive and does not cause avoidable layout shifts.

**Tests:** Visibility filtering; ordering; empty state; caption/alt handling; safe media references; and component interaction tests if a lightbox exists.

## Feature 18 — Public contact and location page

**Objective:** Help visitors contact the coffee shop and find its location and opening hours.

**Dependencies:** Feature 12, Feature 13.

**In scope:**

- Render public phone, email, address, directions/map link, approved social links, and opening hours.
- Display closed days and temporary notices clearly.
- Use appropriate click-to-call and mail links where supported.
- Provide a map/directions link without requiring a third-party map API unless separately approved.

**Out of scope:** Reservation booking, delivery requests, geocoding, live traffic, and third-party map API integration.

**Rules:**

- Display only the public contact values configured by the admin.
- Use safe external link handling.
- Opening hours use the configured shop timezone and explicit closed-day values.
- Do not claim the shop is currently open unless a reliable, tested open-now calculation and timezone policy are included in the approved specification.

**Acceptance criteria:**

- Visitors can see contact information, location, hours, and social links.
- Clicking phone/email/directions links uses the correct destination.
- Updated values appear after CMS save/revalidation.
- Missing optional fields are hidden gracefully.
- Page is responsive and accessible.

**Tests:** Contact/link formatting; opening-hours display; closed-day and temporary-notice behavior; timezone handling; missing values; and safe URL behavior.

## Feature 19 — Page metadata and social sharing controls

**Objective:** Let administrators configure search and social-sharing metadata for the public website and its key pages.

**Dependencies:** Feature 6, Feature 9, Feature 10, Feature 12, Feature 13.

**In scope:**

- Configure a default site title, description, and share image.
- Configure page-specific title, description, and social image for Home, Menu, About, Gallery, and Contact where appropriate.
- Render metadata using the installed Next.js metadata APIs.
- Provide sensible fallbacks from site identity/page headings when optional metadata is blank.

**Out of scope:** Paid SEO tools, keyword ranking guarantees, analytics/ad pixels, sitemap submissions, and third-party SEO subscriptions.

**Rules:**

- Validate metadata length and image references.
- Never inject raw metadata scripts from admin text.
- Do not publish private content in descriptions or social images.
- Use canonical URLs only when the production base URL is configured and verified.

**Acceptance criteria:**

- Admin can update default and supported page-specific metadata.
- Public pages render the correct title, description, and social image.
- Missing page metadata falls back predictably.
- Invalid values are rejected or safely normalized.

**Tests:** Metadata mapping; fallback behavior; page-specific precedence; validation; image reference; and absence of private data.

## Feature 20 — Customer contact form and admin inbox (optional)

**Status:** Optional enhancement. It is not required to launch the core content-managed website if the public Contact page already provides phone, email, and location information.

**Objective:** Allow visitors to send a message through the website and let administrators review submissions in a protected inbox.

**Dependencies:** Feature 3, Feature 4, Feature 18.

**In scope:**

- Public contact form with name, email, subject/reason if approved, and message.
- Server-side Zod validation and abuse controls such as rate limiting and a honeypot or equivalent.
- Persist submissions in the database.
- Admin inbox with paginated list, detail view, read/unread state, and archive status.
- Optional email notification only if a mail provider is configured and approved; database persistence must remain the source of truth.

**Out of scope:** Customer accounts, live chat, automated marketing, mailing lists, attachments, and a full CRM.

**Rules:**

- Public submission endpoints must be rate-limited and protected against spam/abuse.
- Safely render submitted text; never execute HTML or scripts.
- Only administrators may read or change inbox records.
- Do not expose submissions through public APIs or logs.
- Do not promise email delivery unless the mail provider is configured and a successful delivery result is observable.

**Acceptance criteria:**

- Visitors can submit valid messages without an account.
- Invalid or abusive submissions are rejected safely.
- Valid submissions persist and appear in the admin inbox.
- Guests cannot read or modify inbox records.
- Admin can view, mark read/unread, and archive messages.
- Optional email notifications do not replace persisted inbox records.

**Tests:** Valid submission; validation; rate limiting/anti-spam; stored content escaping; duplicate behavior where relevant; admin inbox authorization; guessed-ID denial; read/archive state; and mail failure handling if email is enabled.

## Feature 21 — Final accessibility, performance, and security hardening

**Objective:** Perform a final cross-feature quality pass so the coffee shop website and CMS are ready for portfolio demonstration and deployment.

**Dependencies:** All accepted core features intended for the release. Feature 20 is required only if the optional contact form/inbox was approved. If any Feature 22+ enhancement is accepted for the release, run this hardening pass again after that feature.

**In scope:**

- Review public and admin flows at mobile, tablet, and desktop widths.
- Review keyboard navigation, focus states, labels, form errors, image alt text, contrast, and reduced-motion behavior.
- Review image sizing/loading, avoidable layout shifts, server-side data loading, caching/revalidation, and unnecessary client-side JavaScript.
- Review authentication/session handling, authorization coverage, upload validation, input validation, secrets, error handling, and public data exposure.
- Run the complete Vitest suite and all configured lint, type-check, and build checks.
- Fix release-blocking issues and document any accepted non-blocking limitations.

**Out of scope:** Adding new product features, redesigning the entire site without approval, introducing Playwright, adding analytics/ads, or implementing online ordering/payment functionality.

**Rules:**

- Do not mark the release ready if a required automated check fails or was not run. Explain environmental blockers precisely.
- Do not add Playwright. Manual browser checks are performed by the developer/user.
- Do not weaken authentication, authorization, validation, or test requirements to make a build pass.
- Keep fixes focused and get approval before expanding product scope.

**Acceptance criteria:**

- The full Vitest suite passes.
- Lint, TypeScript checks, and production build pass using the actual project scripts.
- Public and admin pages work at agreed viewport sizes.
- No known critical/high-severity authentication, authorization, upload, or data-exposure issue remains unresolved.
- Core CMS edits (menu price/category/photo and page content) are reflected on the public site.
- Deployment/environment instructions are accurate and secrets are not committed.
- Remaining limitations and manual verification results are documented.

**Tests/checks:** Full `pnpm verify` or the verified equivalent; targeted regression tests; manual browser walkthrough of admin login/logout, forbidden guest access, category and menu item CRUD, price/photo/category updates, homepage/about/gallery/contact edits, and public rendering. No Playwright.

**Deliverables:** Final verification report, resolved release-blocking issues, deployment notes, and documented remaining limitations.

## Feature 22 — Curated testimonials management and public display

**Objective:** Let administrators manage customer testimonials as curated marketing content and display approved testimonials on the public website.

**Dependencies:** Feature 3, Feature 4, Feature 5, Feature 13. Feature 14 is required when testimonials are shown on the homepage.

**In scope:**

- Admin testimonials list with bounded loading, preview, visibility state, and display order.
- Create, edit, hide/show, reorder, and remove testimonial entries.
- Fields: customer display name or initials, short quote/testimonial text, optional role/context label (for example "Regular customer"), optional photo/avatar media reference, optional rating display value only if explicitly approved by the specification, visibility state, and display order.
- Public testimonials section on the homepage and/or a dedicated public testimonials section/page as approved by the specification.
- Graceful empty state when no testimonials are published.

**Out of scope:** Public testimonial submission, customer accounts, public comments/replies, review moderation queues for outside users, importing reviews from third-party platforms, verified-purchase badges, and automated sentiment analysis.

**Rules:**

- Testimonials are admin-curated content only. Do not add public submission, likes, replies, or customer-authenticated review flows.
- Validate text lengths and any media reference on the server. Render testimonial text as plain text; do not render arbitrary admin-entered HTML.
- Only visible testimonials appear publicly. Hidden testimonials remain editable in admin until removed.
- If a photo/avatar is used, it must reference valid Media Library media and have appropriate alt text or be treated as decorative only when the name/text already conveys the meaning.
- Do not expose internal admin IDs, audit fields, or unpublished records in public responses.
- Revalidate affected public pages after successful mutations.

**Acceptance criteria:**

- An authorized admin can create, edit, reorder, hide/show, and remove testimonials.
- Invalid or unsafe input is rejected with clear field-level feedback.
- Public pages show only visible testimonials in the saved order.
- Empty testimonial state does not break the public layout.
- Guests cannot create, edit, or view unpublished testimonial admin data.

**Tests:** Admin CRUD; guest denial; validation (required name/quote, max lengths); media reference validation; visibility filtering; ordering; public-safe payload; safe plain-text rendering; and cache revalidation.

## Feature 23 — Announcements, events, and promotions management

**Objective:** Let administrators publish time-relevant coffee shop announcements, events, and promotions without code changes.

**Dependencies:** Feature 3, Feature 4, Feature 5, Feature 13. Feature 9/Feature 14 are required when announcements are surfaced on the homepage.

**In scope:**

- Admin list for announcements/events/promotions with bounded loading, status/visibility, and display order.
- Create, edit, hide/show, reorder, and remove entries.
- Fields: title, short description/body text, optional image reference, optional CTA label/link, optional event date/time display text or structured date fields only if the approved specification defines timezone/format rules, visibility state, and display order.
- Public display as a homepage section/banner and/or a dedicated public announcements/events page as approved by the specification.
- Manual publish/hide control for all entries.

**Out of scope:** Online ordering promotions, coupon codes, checkout discounts, payment integration, customer-targeted campaigns, automated email/SMS marketing, external calendar sync, and complex campaign scheduling workflows.

**Rules:**

- Use structured fields and safe plain-text rendering; do not render raw admin-entered HTML or scripts.
- Validate text lengths, URLs, media references, and any date/time fields on the server.
- Public visitors must only see visible/published entries. Do not expose hidden drafts or internal admin metadata.
- Date-based automatic expiry is not required for the initial version; manual publish/hide is the default unless the approved specification adds explicit, tested date rules.
- Revalidate affected public pages after successful mutations.

**Acceptance criteria:**

- An authorized admin can create, edit, reorder, hide/show, and remove announcements/events/promotions.
- Invalid links, media references, or field values are rejected clearly.
- Public pages show only visible entries in the approved order.
- Homepage/banner and dedicated page placement (if implemented) stay consistent and responsive.
- Guests cannot mutate announcement data.

**Tests:** Admin CRUD; guest denial; validation; URL/media reference checks; visibility filtering; ordering; safe rendering; public payload safety; and cache revalidation.

## Feature 24 — FAQ management and public FAQ page

**Objective:** Let administrators manage frequently asked questions and publish a clear public FAQ page.

**Dependencies:** Feature 3, Feature 4, Feature 13.

**In scope:**

- Admin FAQ list with bounded loading, visibility state, and display order.
- Create, edit, hide/show, reorder, and remove FAQ entries.
- Fields: question, answer, optional category/section label only if approved by the specification, visibility state, and display order.
- Public `/faq` page showing visible FAQ entries in saved order.
- Update public navigation/footer links to include FAQ only when the FAQ route is implemented.

**Out of scope:** Customer-submitted questions, live chat, AI-generated answers, searchable knowledge base with analytics, ticketing workflows, and multilingual FAQ content.

**Rules:**

- Render questions and answers as safe plain text (or an explicitly approved sanitized format). Do not render arbitrary HTML.
- Validate required fields and max lengths on the server.
- Only visible FAQ entries appear publicly.
- Keep answers factual and CMS-managed; do not hard-code business-policy answers in JSX/TSX.
- Revalidate the public FAQ page and any public navigation data source after successful mutations.

**Acceptance criteria:**

- An authorized admin can create, edit, reorder, hide/show, and remove FAQ entries.
- The public FAQ page displays only visible questions/answers in the saved order.
- Public navigation includes FAQ only when the route is implemented and working.
- Empty FAQ state is clear and accessible.
- Guests cannot mutate FAQ content.

**Tests:** Admin CRUD; guest denial; validation; visibility filtering; ordering; safe text rendering; public page rendering; navigation/link presence when implemented; and cache revalidation.

## Feature 25 — Menu highlights and seasonal specials

**Objective:** Let administrators highlight seasonal or special menu items on the public website without creating a separate ordering or inventory system.

**Dependencies:** Feature 5, Feature 7, Feature 8, Feature 13. Feature 14 and/or Feature 15 are required for public placement.

**In scope:**

- Admin controls for marking existing menu items as seasonal/special/highlighted using structured CMS fields approved by the specification.
- Optional short highlight label/note field (for example "Seasonal" or "Barista pick") if approved by the specification.
- Public display of highlighted items in a homepage section and/or a dedicated menu section/filter on the public menu page.
- Reuse existing menu item records, images, prices, availability, and visibility rules.

**Out of scope:** Inventory/stock counts, limited-quantity sales, online ordering, scheduled automatic price changes, coupon/discount engines, and duplicate menu-item records created only for promotions.

**Rules:**

- Do not duplicate menu item data; highlights must reference existing eligible menu items.
- A highlighted item must still satisfy normal public visibility/category/availability rules. Hidden or ineligible items must not appear publicly.
- Keep availability separate from highlight/special status. "Seasonal" or "Special" does not imply stock tracking.
- Validate any new label/note fields and media/category/menu-item references on the server.
- Revalidate affected public pages after successful mutations.

**Acceptance criteria:**

- An authorized admin can mark/unmark eligible menu items as highlighted/seasonal and update the approved label/note fields.
- Public homepage/menu displays only eligible highlighted items.
- Hidden, unavailable-by-rule, or inactive-category items do not leak into public highlight sections.
- Existing menu management remains the source of truth for name, price, photo, category, and availability.
- Guests cannot mutate highlight settings.

**Tests:** Admin update/authorization; eligibility filtering; visibility/category/availability enforcement; label/note validation; public homepage/menu rendering; no duplicate-record requirement; and cache revalidation.

## Later capabilities and product boundaries

- The initial product is a content-managed marketing/menu website. Do not add cart, checkout, online payment, delivery, customer accounts, POS, inventory, or online ordering unless the roadmap is explicitly revised.
- The initial product represents one coffee shop location. Multi-branch management and branch-specific menus/hours require a separate approved feature.
- Do not add public admin registration. Admin provisioning remains trusted and controlled.
- Do not build a general-purpose page builder or allow admins to inject arbitrary HTML, CSS, or JavaScript. Use explicit, structured content fields.
- Do not add public customer review/comment submissions. Testimonials, if implemented, are admin-curated CMS content only.
- Do not introduce AI content generation or external AI providers as part of this roadmap.
- Prefer a working, secure, testable vertical slice per feature over implementing the entire roadmap in one prompt.
