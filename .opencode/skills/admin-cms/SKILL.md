---
name: admin-cms
description: Secure JWT admin login, protected admin pages, editable site content, and public contact form
compatibility: opencode
---

## Authentication baseline (JWT + Argon2id)

Use `jose` to sign and verify JWTs and the `argon2` package with **Argon2id** for password hashing. Do not add an authentication framework unless the owner explicitly changes the stack.

Suggested responsibilities:
- `lib/auth.ts`: hash/verify passwords with Argon2id; sign/verify JWTs with `jose` and a fixed algorithm; validate issuer, audience, expiry, and required claims.
- `lib/session.ts`: create the database session row, set/clear the HttpOnly cookie, verify the cookie, check session revocation/expiry, load the current account, and expose `requireAdmin()`.
- `actions/auth.ts`: validate login input with Zod, rate-limit attempts, find the account, verify the Argon2id hash, create a session, and redirect. Logout revokes the current database session and clears the cookie.
- `prisma/seed.ts`: one-time first-admin creation using a secure interactive password prompt. Public registration stays disabled.

JWT design:
- Use a strong, random, server-only `JWT_SECRET` (at least 32 random bytes for HS256). Never use `NEXT_PUBLIC_`.
- Fix the algorithm in code and pass an explicit allowed-algorithm list to verification. Validate `iss`, `aud`, `exp`, `iat`, and required claims.
- Keep claims minimal: `sub` (user ID), `sid` (database session ID), and standard JWT claims. Do not include email, role, permissions, password data, or secrets.
- Use a bounded lifetime (default maximum 8 hours for this small admin site). Do not add refresh tokens unless separately approved.
- Store the signed JWT only in a server-set cookie with `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`, no `Domain`, and matching expiry. Never store tokens in browser storage or return them in JSON.
- Store a session row in the database keyed by `sid`; do not store the raw JWT. Every protected request verifies the JWT, checks the session is active and unexpired, and checks the latest account `role === "ADMIN"` and `isActive === true` in the database. Logout revokes that row and clears the cookie.
- Argon2id starts from OWASP's recommended minimum of 19 MiB memory, 2 iterations, and parallelism 1; tune after benchmarking the real host.
- Generic login errors, rate limiting, no public sign-up, and no password/token/hash logging.

Example shape (adapt to installed versions and actual schema; do not paste blindly):

```ts
// lib/session.ts - every protected page/action calls this on its own
export async function requireAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token); // jose; fail closed
  if (!payload?.sid || !payload.sub) redirect("/login");

  const session = await prisma.session.findUnique({
    where: { id: payload.sid },
    include: { user: { select: { id: true, role: true, isActive: true } } },
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) redirect("/login");
  if (!session.user.isActive || session.user.role !== "ADMIN") redirect("/login");
  return { id: session.user.id };
}
```

Handle verification exceptions safely and fail closed. Avoid leaking whether an account exists. Do not put `redirect()` inside a `try/catch` that swallows Next.js redirect exceptions.

## Admin authorization

- Every `app/admin/**` page calls `requireAdmin()` directly, even if its parent layout already does.
- Every protected Server Action and mutating Route Handler calls `requireAdmin()` itself. Server Actions are public HTTP entry points; UI hiding is not authorization.
- If a resource is scoped to a user or owner, include the owner/permission condition in the server-side data query or action. Do not trust an ID supplied in a hidden input. Test that another user cannot read/update/delete it (IDOR).
- Admin layout is for the shell only. `proxy.ts` is optional convenience and never the security boundary.
- Keep the current role/active status in the database, not in JWT claims.

## Vitest security tests

For auth features, add tests for correct and wrong passwords, Argon2id hash/verify, invalid/tampered/expired JWTs, wrong issuer/audience, revoked/expired sessions, inactive users, non-admin roles, signed-out requests, logout revocation, and protected actions called directly. Add validation-before-write and IDOR tests where applicable. Mock Prisma for unit tests by default. Use only an explicitly separate test database for integration tests.

## Admin pages

- `/admin` dashboard, then one section per content type: list page, create page, edit page, delete action with confirmation.
- `app/admin/layout.tsx` provides only the shell (sidebar/header); it does not protect data/actions by itself.
- Admin UI is plain and functional: shadcn table, input, textarea, button, alert-dialog, and sonner. No decorative animation in the admin.
- Show success and validation error states accessibly.

## Content patterns (pick the simplest that fits)

- Page text: one `Setting` table with unique `key` and `value`; seed defaults so public pages never render empty.
- Lists: one table each with `order`, `published`, `createdAt`, `updatedAt`; blog-like content adds a unique `slug`.
- Hard delete is fine for a small site; confirm before deleting.
- Images: store an image URL first. Add uploads only when asked; plan the storage approach before installing anything.
- Rich text: use plain text and React rendering. Do not add raw HTML/WYSIWYG unless explicitly requested and safely sanitized.

## Contact form (public)

Use Zod server-side validation, sensible max lengths, honeypot/abuse controls, safe generic errors, and a `Message` model. Contact submission is public, so do not call `requireAdmin()` there. Every admin inbox page and admin inbox mutation must call it. Test valid, invalid, honeypot, and unauthorized access paths.

## After any admin write

Call `revalidatePath` for every public/admin page that displays the changed data. Search the repo when unsure.
