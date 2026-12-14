---
description: Save or restore a short, verified project handoff in memory.md
agent: build
---

Action and optional detail: $ARGUMENTS

Valid forms: `/remember save` and `/remember restore` (`store` is accepted as `restore`). If the action is missing or unclear, explain the two forms and ask which one to run.

## `/remember save`

1. Read the root `memory.md` first and keep its sections. Create it from the project's current state if it is missing.
2. From this conversation take: what was being built, which plan file was approved, and anything the owner says they checked by hand. Label owner-reported checks clearly as owner-reported; never present them as commands you ran.
3. Inspect `git status --short`, the relevant diff, and the active file in `docs/plans/`. Do not scan the whole repository.
4. Update `memory.md` with short, confirmed facts: stack and architecture choices, important decisions, one line per plan (`<slug>: awaiting approval | approved | implemented | verified`), the active task, changed paths, the exact checks you ran and their results, owner-reported checks, blockers or known issues, and the next concrete step. Replace stale handoff details instead of piling up a transcript.
5. Never store `.env` values, passwords, tokens, keys, personal data, or guesses. Do not change application code just to save memory.
6. Report what you saved and anything you could not verify.

## `/remember restore`

1. Read `memory.md` in full.
2. Verify only what it points to: the active plan file, the changed paths, and `git status --short`. Label anything you cannot confirm as stale or unverified instead of trusting it.
3. Give a short summary: project constraints, the active plan and its status, changed files, check results, blockers, and the next recommended step.
4. STOP and wait for the owner's next instruction. Do not continue implementing and do not start `/architect` on your own.

This restores a saved summary, not a deleted conversation.
