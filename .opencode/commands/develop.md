---
description: Implement an approved plan and pass the automated verification gate
agent: build
---

Implement: $ARGUMENTS

1. Find the approved plan: the named file, otherwise the newest plan, otherwise the plan approved in this conversation. If none is approved, stop and ask the owner to run `/architect` first.
2. Follow `AGENTS.md`; load `nextjs-mvc` and `admin-cms`/`ui-design` when relevant. Work in small steps: validation -> model -> action -> page/component. Add or update Vitest tests for each meaningful behavior. For a bug, add a regression test where practical. Do not refactor unrelated code.
3. Security checklist for relevant work: protected admin pages and every protected Server Action call `requireAdmin()` themselves; JWT verification uses fixed algorithm, signature, issuer, audience, expiry, and required claims; session revocation and current role/active state are checked in the database; passwords use Argon2id; cookies are HttpOnly and Secure in production; input is Zod-validated; no secret/hash/token is returned to the browser; no public registration; no IDOR.
4. Ask before installing packages, changing Prisma schema, or running migrations unless explicitly listed in the approved plan. Commands still require permission when configured.
5. Run the full one-shot verification gate using the selected package manager (for pnpm: `pnpm verify`). It must run Vitest (`vitest run`), lint, `tsc --noEmit`, and production build. If no `verify` script exists, run each equivalent command in sequence and recommend adding the script through the approved scope.
6. If any check fails, diagnose and fix the implementation, then rerun the complete gate. Never skip tests, weaken assertions, delete relevant tests, or claim success without execution. If blocked by missing environment/database services, record the exact blocker and set status `blocked`; do not read `.env`.
7. Inspect the final `git diff` for unrelated changes, secrets, exposed hashes/tokens, missing `requireAdmin()`, unsafe database input, and authorization gaps.
8. Update the plan status to `verified` only when every required check passes. Otherwise use `implemented` or `blocked` and record exact commands/results.
9. Finish with what changed, files in reading order, exact test/lint/typecheck/build results, and a short manual browser checklist. If login/JWT/session/authorization/schema changed, recommend `/review`. Remind the owner to commit and run `/remember save` after manual checks.
