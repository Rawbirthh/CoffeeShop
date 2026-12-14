---
description: Plan a feature, include security and Vitest cases, and stop for approval
agent: build
---

Feature request: $ARGUMENTS

Load `nextjs-mvc`, plus `admin-cms` for admin or content work and `ui-design` for visual work. Inspect only the relevant files. Do not write or change application code.

Create or update one short plan at `docs/plans/<feature-slug>.md` with:
1. **Goal**: what the visitor sees and what the admin can do.
2. **Files**: grouped as Validation, Model, Action, Pages/Components, Tests, and Database; use real paths.
3. **Security and authorization**: protected entry points, role/ownership checks, input validation, and any sensitive data handling. If auth is touched, include JWT/Argon2/session implications.
4. **Vitest cases**: concrete happy-path, invalid-input, failure, and relevant security/authorization tests. Do not propose a browser E2E framework.
5. **Needs approval**: new packages (with reasons), database/schema/migration changes, new folders, or external services.
6. **Out of scope**: what the plan deliberately does not do.
7. **How to verify**: exact Vitest command plus lint, typecheck, and build; include a short manual browser checklist where needed.
8. **Status**: `awaiting approval`.

Show the plan briefly in chat, mention a simpler alternative if needed, then STOP and wait for explicit approval. Do not implement anything. When approved, update the plan status to `approved`.
