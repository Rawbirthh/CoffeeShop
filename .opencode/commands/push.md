Run the full local verification gate, fix failures, then commit and push the current branch to GitHub only when everything passes.

## Rules

- Never push if any required check fails.
- Never bypass checks (`--no-verify`), never force-push, and never push secrets (`.env`, tokens, keys, passwords).
- Do not change unrelated code. Fix only the issues needed to make the failing checks pass.
- Do not commit/push unrelated or secret files. Before staging, confirm `git status --short` contains no `.env`/credential files and no unintended changes.

## Steps

1. Inspect state first (do not guess):
   - `git status --short`
   - `git branch --show-current`
   - `git remote -v`
   - If there is no remote or no branch, stop and report clearly.
   - If the worktree contains secrets or unrelated changes that should not be pushed, stop and report clearly.

2. Run the full one-shot verification gate from the repo root:
   - `pnpm verify`
   - This must cover tests (`vitest run`), lint, typecheck, and production build.

3. If verification fails:
   - Read the failure, identify the root cause, and fix it.
   - Re-run the full `pnpm verify` gate (not just the one failing step).
   - Repeat until `pnpm verify` exits 0.
   - If blocked by missing environment/services that cannot be fixed safely here, stop and report the exact blocker. Do not push.

4. After verification passes, prepare the commit (only when there are changes to commit):
   - Show `git status --short`.
   - If there are no local changes and no commits ahead of upstream, report that there is nothing to push and stop.
   - If there are local changes, stage only intended files (`git add -A` is allowed only after confirming no secrets/unrelated files). Re-check with `git status --short`.
   - Create a commit with a clear, specific message summarizing the actual changes (use the user's message if they provided one; otherwise write a sensible one). Do not amend existing commits unless the user explicitly asked.

5. Push only after verification is green and a commit exists to push:
   - Confirm commits to push: `git log --oneline --decorate -5` and `git rev-list --count @{upstream}..HEAD` (when upstream exists).
   - If upstream is set: `git push`
   - If upstream is not set: `git push -u origin <current-branch>`
   - If push fails (auth, non-fast-forward, etc.), report the exact error; do not force-push.

6. After a successful push, report the exact push result and remind the owner that GitHub Actions CI will run the same verification gate on GitHub.
