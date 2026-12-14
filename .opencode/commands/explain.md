---
description: Explain code or a Next.js concept to a beginner, using this project's files
agent: build
---

Explain: $ARGUMENTS

Read-only. Do not edit files. Use the real files in this repo as the examples, not generic snippets. Keep it short and concrete:
1. One-sentence summary of what the code does.
2. Walk through it in the order it runs (for a form: page, form, action, validation, model, database, revalidate), quoting only the few lines that matter.
3. Compare each new idea to its Laravel equivalent (see the map in `AGENTS.md`).
4. Point out one thing that commonly confuses beginners here (for example Server vs Client Components, or why `requireAdmin()` is in every action).

If no argument is given, explain the files changed in the latest uncommitted diff.
