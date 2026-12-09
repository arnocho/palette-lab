# palette-lab

A color palette generator. The colors fill the screen and the interface stays out of their way.

## Before opening a pull request

These four commands must pass: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Rules

- Read `DESIGN.md` and `.claude/skills/frontend-design/SKILL.md` before any change to the interface.
- Color math lives in `src/lib` as pure functions, each with Vitest tests.
- Text drawn on a palette color uses `readableTextColor`. It reaches 3:1 on any color (the worst case is about
  4.06:1), which WCAG accepts only for large text. So only large text sits on a band: at least 24 px, or 18.66 px
  in bold. Smaller text goes on the bar or on a solid `ink` or `paper` chip.
- Every action works from the keyboard and shows a visible focus ring, as `DESIGN.md` describes.
- Add a runtime dependency only when the pull request says why.
- One issue, one pull request. Write `Closes #N` only when every acceptance item is met.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
