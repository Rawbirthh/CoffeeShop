---
description: Independent read-only review of security, correctness, tests, and simplicity
agent: build
---

Review scope: $ARGUMENTS

Invoke the read-only `code-reviewer` subagent. Give it `git status` and the diff (or named files). If no scope is given, review uncommitted changes. The reviewer must not edit files. Reconcile findings against the actual code.

Check with file and line evidence:
- Authentication: Argon2id password hashing; `jose` JWT signature/issuer/audience/expiry/algorithm validation; minimal claims; server-only strong secret; HttpOnly/Secure/SameSite cookie; no localStorage/sessionStorage; logout and database-session revocation.
- Authorization: every protected admin page, Server Action, and mutating Route Handler independently calls `requireAdmin()`; current active state and role come from the database; ownership checks prevent IDOR; access is denied by default.
- Input/data safety: Zod validation before models; no raw FormData/JSON sent to Prisma; no secrets, hashes, or tokens exposed; no unsafe HTML; public sign-up disabled; safe errors and abuse controls.
- MVC and Next.js correctness: Prisma only in models and explicit auth/session helpers; no unnecessary layers; awaited `params`/`cookies()`/`headers()`; small Client Components; `redirect()` outside try/catch; correct `revalidatePath`.
- Automated tests: relevant Vitest tests exist and cover negative/security cases. Run the full `pnpm verify` (or selected package-manager equivalent) when dependencies are available. Never edit tests or application code.
- Accessibility and responsiveness for changed UI.

Report 🔴 Must fix, 🟡 Should fix, 🔵 Suggestion with file/line. State exactly which automated commands ran and what was not verified. A review is not a substitute for a passing test gate. Finish with `✅ What was done well`, limited to verified strengths.
