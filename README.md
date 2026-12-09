# palette-lab

A color palette generator where the colors take the whole screen.

This app is the test bench of a local software factory ([arnocho/factory](https://github.com/arnocho/factory)).
A person writes the issues; coding agents build them into pull requests; the person approves each merge.

## Run it

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same four on every pull request.

## Where things are

- `src/lib/color.ts`: contrast math (WCAG 2.2) and the text color picked for each band.
- `src/components/palette-view.tsx`: the full-screen bands.
- `DESIGN.md`: the design contract.
- `AGENTS.md`: the rules coding agents follow here.

## Credits

`.claude/skills/frontend-design` is Anthropic's frontend-design skill, Apache License 2.0, copied unmodified.
