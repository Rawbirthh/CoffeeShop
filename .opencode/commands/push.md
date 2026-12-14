Run the full local verification gate, then push the current branch only when everything passes.

## Rules

- Never push if any required check fails.
- Never bypass checks (`--no-verify`), never force-push, and never push secrets (`.env`, tokens, keys, passwords).
- Do not change unrelated code. Fix only the issues needed to make the failing checks pass.

## Steps

1. Inspect state first (do not guess):
   - `git status --short`
   - `git branch --show-current`
   - `git remote -v`
   - If there is no remote, no branch, or the worktree contains secrets/unrelated changes that should not be pushed, stop and report clearly.

2. Run the full one-shot verification gate from the repo root:
   - `pnpm verify`
   - This must cover tests (`vitest run`), lint, typecheck, and production build.

3. If verification fails:
   - Read the failure, identify the root cause, and fix it.
   - Re-run the full `pnpm verify` gate (not just the one failing step) until it exits 0.
   - If blocked by missing environment/services that cannot be fixed safely here, stop and report the exact blocker. Do not push.

4. Before pushing, confirm the final state:
   - `git status --short`
   - Show the commit(s) that will be pushed (`git log --oneline --decorate -5` as needed).
   - Do not create a commit unless the user asked for one; only push what is already committed.

5. Push only after verification is green:
   - If upstream is set: `git push`
   - If upstream is not set: `git push -u origin <current-branch>`
   - Report the exact push result.

6. After a successful push, remind the owner that GitHub Actions CI will run the same verification gate on GitHub.
