---
name: ui-design
description: Modern, clean website design with Tailwind v4, shadcn/ui, and restrained Motion animation
compatibility: opencode
---

Goal: a website that looks designed for its subject, not templated. Modern, clean, and animated, but still simple enough for a beginner to read.

## Process

1. **Subject first.** State the site's subject, audience, and primary job (for example "specialty coffee roaster: get visitors to the menu and contact page"). Use real, specific copy from that world; no lorem ipsum in finished work.
2. **Write a short design plan before coding** and show it: 4-6 named colors (hex or oklch), one or two typefaces and their roles, a layout concept with a rough ASCII wireframe, and the single memorable element of the page.
3. **Review the plan against the defaults.** If any part reads like what you'd produce for any similar site, change it and say what you changed. Common tells to avoid unless the brief asks for them: warm cream background with a serif and terracotta accent; near-black with one acid-green accent; identical rounded cards with the same soft shadow and gradient washes; an ALL-CAPS eyebrow label above every heading; one word of a headline in a different color; a number or arrow on everything.
4. Put the tokens in `app/globals.css` (shadcn's CSS variables plus Tailwind v4 `@theme`) so every component uses the same palette, radius, and fonts. Do not hard-code colors in components.
5. Build, then critique once: remove one decoration that does not earn its place.

## Look and feel

- Generous whitespace, one clear type scale (fluid sizes with `clamp()` for headings), body line length under about 75 characters, a consistent spacing scale, a max content width, and one or two border radii used consistently.
- Fonts through `next/font` (one family or two clearly different ones). Real photography or illustration through `next/image` with `alt`, correct `sizes`, and `priority` only on the hero image.
- Subtle borders and layered backgrounds over heavy shadows. Use shadcn components as the base and restyle them with the tokens.
- Dark mode only when asked (it adds files).

## Animation with `motion`

- Install `motion` and import from `motion/react`. Animation code lives in small client components (`"use client"`), so pages stay Server Components.
- Keep one `components/site/reveal.tsx` wrapper and one `components/site/motion-provider.tsx` that sets `reducedMotion="user"`; reuse them.

```tsx
"use client";
import { motion } from "motion/react";

export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
```

- **One orchestrated moment:** a staggered hero entrance on page load. Then a signature scroll or hover interaction on one section. Not the same fade-up on every section.
- Micro-interactions that answer the visitor's action: button press and hover, link underline, menu and dialog open/close, image hover zoom on linked cards.
- Animate `opacity` and `transform` only. Durations 0.3-0.7 s, one easing curve across the site. Never hide essential text behind an animation that can fail.
- Respect `prefers-reduced-motion`. Limit infinite or looping animation to one subtle element at most.
- Ready-made animated components (Magic UI, React Bits, Aceternity, 21st.dev, Kokonut UI) can be added through the shadcn CLI, but only after `/architect` approval and at most 1-3 of them, because each adds code the owner has to read. Prefer building the effect with `motion` directly.

## Component testing

When adding or changing interactive UI, add/update Vitest + React Testing Library tests for important states and interactions (loading, validation, errors, success, and keyboard/accessibility behavior where relevant). Do not add a browser E2E framework. Run relevant tests, lint, and typecheck; run the full `verify` gate when shared behavior, routing, auth, or configuration changes. Never claim checks passed unless they ran.

## Quality floor

Responsive from 360 px up, visible keyboard focus, semantic headings and landmarks, color contrast that passes, tap targets of at least 44 px, descriptive `alt` text, page `metadata` (title, description, Open Graph image), and no layout shift from images or fonts.

## Copy

Plain, specific, active voice, sentence case. Buttons say what happens ("View the menu", "Send message"). Errors say what went wrong and how to fix it. Empty states invite an action.

If you cannot view the result in a browser, say so and ask the owner to look at the page and report what they see; never claim a design "looks right" without seeing it.
