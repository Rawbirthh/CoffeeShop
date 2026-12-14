# Project Development Workflow

This project uses **Feature-Driven Development (FDD)** and **Spec-Driven Development (SDD)** with OpenCode.

The product roadmap in `project-overview.md` is the source of truth for feature scope. Each feature is architected, reviewed, approved, implemented, tested, and saved separately. Do not implement multiple roadmap features in one development cycle.

## 1. First-time project setup

### Before opening OpenCode

1. Create the project folder and extract the starter ZIP into it.
2. Keep the hidden `.opencode/` directory and all its contents.
3. Initialize Git:

   ```bash
   git init
   ```

4. Confirm Node.js 24.7 or newer (argon2 requires ≥ 24.7) and pnpm 12 or newer are installed.
5. Have the selected database ready, or choose the supported lightweight database during setup if that is appropriate for the project.
6. Open the folder in OpenCode.
7. Check that the configuration loads:

   ```bash
   opencode debug config
   ```

8. Review the configuration files, then make an initial commit containing the agent configuration only.

### Run setup once

1. Run:

   ```text
   /setup
   ```

2. Provide the project purpose, database choice, and package manager. Use pnpm unless the repository or an explicit project constraint requires something else.
3. Let `/setup` inspect the existing repository before installing, replacing, or upgrading anything.
4. Review the proposed setup/install plan. Approve it before the agent proceeds. Approve dependency installation steps individually when prompted.
5. Create `.env` yourself from `.env.example` and fill in the required database URL and authentication secrets. Do not paste real secrets into prompts, commit them, or ask the agent to print them.
6. Follow the setup instructions to provision the initial administrator through a protected seed, command, or documented setup process. Never create public administrator registration.
7. Start the application and manually verify the initial authentication and authorization behavior. At minimum:
   - The login page loads.
   - Valid credentials can sign in.
   - Invalid credentials are rejected.
   - A signed-out visitor is redirected away from protected admin pages.
   - A non-admin account cannot access admin-only pages or actions.
   - Logout ends the session.
8. Confirm the authentication baseline uses JWT handled securely in an HttpOnly cookie, Argon2id password hashing, server-side session/revocation checks, and server-side authorization. Do not treat hiding a UI link as authorization.
9. Run the project's required verification command (defined during setup, preferably `pnpm verify`). It must include Vitest tests, linting, TypeScript checking, and a production build where supported.
10. Run `/review` on the initial authentication/security foundation. Fix critical findings and rerun the relevant checks.
11. Commit the working setup baseline, then run:

    ```text
    /remember save
    ```

Do not start Feature 1 until setup is complete and the initial project state is understood.

## 2. Repeatable feature workflow

Repeat this cycle for each feature, starting with Feature 1 and following the dependencies in `project-overview.md`.

### Step 1 — Restore context when starting a fresh session

If this is a new session and a previous session was saved, run:

```text
/remember restore
```

Review the restored summary and confirm the current feature, completed dependencies, pending decisions, and repository state. Do not restore on the very first session when no saved context exists.

### Step 2 — Architect one feature

For example:

```text
/architect Read project-overview.md. Architect Feature 1 only.
Inspect the existing repository and completed dependencies. Create a detailed specification
under docs/specs/. Do not implement code, install dependencies, or start another feature.
Wait for my approval.
```

The Architect must:

- Read `project-overview.md` and use it as the product requirements source.
- Inspect the actual repository and relevant existing code before making technical assumptions.
- Check whether the feature's dependencies are completed.
- Architect **one feature only**.
- Create a standalone specification in `docs/specs/` with a predictable feature number/name.
- Include the objective, dependencies, in-scope work, out-of-scope work, business rules, expected behavior, acceptance criteria, edge cases, and tests.
- Include relevant data-model/API/server-action/UI considerations, validation, authentication, authorization, and security requirements when applicable.
- Define observable acceptance criteria and a test plan that maps to those criteria.
- Identify unresolved decisions or blockers rather than silently inventing product behavior.
- Make no implementation changes. Do not create or modify application code during architecture.

### Step 3 — Review and approve the specification

Read the generated specification in `docs/specs/`.

Check that it:

- Matches the intended feature in `project-overview.md`.
- Respects completed dependencies and existing project conventions.
- Has clear boundaries and does not pull in later features.
- Defines authorization for every protected operation and the expected behavior for unauthorized users.
- Has testable acceptance criteria and a useful Vitest test plan.
- Does not introduce an unapproved library, service, architecture pattern, or scope expansion.

Ask the Architect to revise the specification when needed. Do not run `/develop` until you explicitly approve the specification.

### Step 4 — Use `/design` only when it adds value (optional)

A separate design step is **not required after every `/architect`**.

Use `/design` when the feature has meaningful visual or interaction decisions that should be settled before coding, such as a dashboard layout, navigation system, complex form, data table, Kanban board, or a new overall visual direction.

Example:

```text
/design Create the visual direction and UI specifications for the approved Feature 1 spec.
Do not implement the feature or change its business rules. Identify the layouts, components,
responsive behavior, interaction states, and accessibility considerations. Wait for approval.
```

Review and approve the design. Record the approved design decisions in the feature specification or a linked design note so `/develop` has one clear implementation reference.

Skip `/design` when the approved specification already describes the UI sufficiently, when the feature is backend-only, or when the change is small and follows existing components/design conventions.

### Step 5 — Develop only the approved specification

After approving the spec (and any optional design), run:

```text
/develop Implement only the approved specification for Feature 1.
Use project-overview.md as the product requirements source and follow the approved spec
in docs/specs/. Add or update Vitest tests. Do not implement another feature or expand scope.
Run the required verification commands, fix failures, and report the actual results.
```

The Developer must:

- Locate and follow the exact approved feature specification.
- Implement only the approved feature and approved design decisions.
- Follow the repository's existing conventions and the rules in `AGENTS.md`.
- Avoid unrelated refactoring and unapproved dependency changes.
- Validate all untrusted input server-side using the project's approved Zod patterns.
- Enforce authentication and authorization on the server for protected pages, route handlers, Server Actions, and data access. UI visibility is not a security boundary.
- Use the approved JWT and Argon2id authentication design; never expose JWTs, password hashes, or secrets to client code or logs.
- Add or update Vitest tests for acceptance criteria, validation, permission boundaries, failure cases, and regressions.
- Avoid Playwright. Browser-level manual checks are performed by the developer unless the project owner later approves a different testing tool.
- Update relevant documentation when behavior or setup instructions change.
- Stop and report a blocker if the approved specification is incomplete or conflicts with the repository. Do not silently make a major product or architecture decision.

## 3. Mandatory automated verification gate

The AI must not declare a feature complete merely because the code was written.

Before reporting completion, it must run the repository's verification command, preferably:

```bash
pnpm verify
```

The `verify` script should run the project's supported checks, including:

```bash
vitest run
eslint .
tsc --noEmit
next build
```

The exact scripts may be adapted to the repository's actual framework and package scripts. Do not claim a check passed unless it was actually run and its exit status was successful.

Rules:

- No skipped, disabled, or weakened tests just to obtain a green result.
- Fix test failures and rerun the relevant tests and full verification gate.
- If a check cannot run because of a missing database, environment variable, external service, or other blocker, report it clearly as **blocked/not run**, not passed.
- Report the commands executed, pass/fail status, and any remaining limitation.
- Vitest is the automated test framework. Do not add Playwright.
- Automated tests do not replace the owner's manual browser review of the actual UI.

## 4. Independent review and manual acceptance

After implementation and automated verification:

1. Run `/review` for an independent review of the changed feature. Prioritize security, authorization, data integrity, regressions, and whether the implementation matches the approved spec.
2. Fix critical findings and rerun the relevant tests and `pnpm verify`.
3. Manually inspect the feature in the browser. Check the expected happy path, validation/error states, responsive behavior for UI changes, and access denial for protected functionality.
4. Compare the result against the approved acceptance criteria. Do not mark unverified acceptance criteria as complete.

For small low-risk changes, the owner may choose to combine the review with their own inspection, but the automated verification gate remains mandatory.

## 5. Save progress and move to the next feature

When the feature is accepted:

1. Review the final changes and make a Git commit for that completed feature.
2. Run:

   ```text
   /remember save
   ```

3. Confirm the saved project memory records:
   - Completed feature number and specification path.
   - Important files and implementation decisions.
   - Database/schema changes and migrations, if any.
   - Tests and verification commands/results.
   - Manual checks completed and any known limitations.
   - Updated project conventions or decisions that later features must follow.
   - The next feature and any unmet dependencies.
4. Clear or start a fresh OpenCode session when needed.
5. In the fresh session, run:

   ```text
   /remember restore
   ```

6. Confirm the restored context, then architect the next eligible feature:

   ```text
   /architect Read project-overview.md. Architect Feature 2 only.
   Check dependencies and completed work. Create the specification only; do not implement.
   Wait for my approval.
   ```

Repeat the cycle. Use `/remember save` before ending the old session and `/remember restore` in the new session. Do not substitute `/remember store` unless that exact command is actually defined in this project's OpenCode configuration.

## 6. Final project completion and deployment readiness

After all active features are implemented:

1. Run `/review` against the whole project, not just the most recent feature.
2. Run the full `pnpm verify` gate.
3. Manually check the critical end-to-end user journeys in the browser, including authentication, role/permission restrictions, public pages, admin workflows, and error states relevant to the product.
4. Review environment-variable handling, production secrets, cookie settings, database migrations, error handling, logging, and deployment documentation.
5. Use `/design` for an optional final visual polish pass if the UI needs consistency, responsive, accessibility, or interaction improvements. Any changes must still be tested and reviewed.
6. Fix outstanding critical issues, rerun verification, and document remaining non-critical limitations before deployment.

## Non-negotiable workflow rules

- One feature at a time.
- `/architect` creates specifications; it does not implement code.
- Human approval is required before `/develop` starts.
- `/develop` implements only the approved specification.
- `/design` is optional and focused on visual/interaction decisions; it is not a required step for every feature.
- Vitest is required; Playwright is not part of this testing setup.
- Automated verification must be run before the AI declares completion.
- Server-side authentication and authorization are mandatory for protected operations.
- Do not bypass dependencies, acceptance criteria, tests, or approval gates.
- Commit each accepted feature and save project memory before moving on.
- Never claim tests, reviews, manual checks, or builds passed unless they were actually performed.
