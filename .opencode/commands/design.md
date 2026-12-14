---
description: Design or polish a page with a modern look and tasteful animation
agent: build
---

Design: $ARGUMENTS

Load `ui-design`. Inspect the page and `app/globals.css` first.

1. Show the short design plan (palette, type, layout wireframe, memorable element) and say what changed after checking generic defaults. Wait for approval if the page is new; continue if the owner already approved a direction.
2. Implement with Tailwind, shadcn components, and `motion` in small client leaf components. Respect reduced motion and accessibility.
3. Add or update Vitest component tests for important rendering, validation feedback, and user interactions. Do not add a browser E2E framework.
4. Run the relevant tests, lint, and typecheck. Run the full `verify` gate if shared behavior, routing, data, auth, or configuration changed. Fix failures and rerun; never claim unrun checks passed.
5. If you cannot view the page in a browser, say so and list what the owner should check (mobile width, keyboard focus, reduced motion, and real layout behavior).
6. Finish with files in reading order and exact verification results.
