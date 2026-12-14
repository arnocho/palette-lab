<p align="center"><img src="docs/images/banner.png" alt="palette-lab showing five color bands, 243B4A, 47726A, D9C27E, E98A5B and B8D4E3, each labelled with its hex code" width="100%"></p>

# palette-lab

[![CI](https://github.com/arnocho/palette-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/arnocho/palette-lab/actions/workflows/ci.yml) [![Next.js](https://img.shields.io/github/package-json/dependency-version/arnocho/palette-lab/next)](package.json)

A color palette generator where the colors take the whole screen.

This app is the test bench of a local software factory ([arnocho/factory](https://github.com/arnocho/factory)).
A person writes the issues; coding agents build them into pull requests; the person approves each merge.

## Screenshots

<table>
  <tr>
    <td><img src="docs/images/desktop.png" alt="Desktop: five bands side by side, hex codes read bottom to top, white strip along the top"></td>
    <td><img src="docs/images/mobile.png" alt="Phone: the same five bands stacked top to bottom with horizontal hex codes" width="220"></td>
  </tr>
</table>

Hover or focus a band to show four buttons under its hex code (beside it on short phone bands): copy (the strip confirms it), lock, shades and remove (hidden at two bands). Touch screens always show them. Click a band's hex code, or press Enter on it, to type a new one; Escape keeps the old color.

Generate in the strip, or Space, replaces every unlocked color with a new palette of the same size; the address follows.

Undo and Redo in the strip, or Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z, step back and forth through up to 50 changes: generations, edits, added and removed colors, and locks. They last until a reload.

The padlock under a color locks it, so Generate keeps it. Locks last until a reload.

The shades button shows that color's eleven shades, 50 to 950, over the palette; click one to copy its hex code.

Export in the strip, or E, shows the palette as CSS variables, Tailwind theme, JSON tokens, SCSS, Less, a hex list or Array; With shades exports each color as its eleven shades, `palette-1-50` to `palette-1-950`. Copy puts the shown text on the clipboard.

`/palette?colors=FF0000-00FF00-0000FF` opens that palette (2 to 10 colors, six hex digits each); any other value opens the sample palette. The address follows every edit, so a bookmark or a reload gives back the palette on screen.

`/` is the home page: five overlapping sheets of a showcase palette. Click a hex code to copy it, Next palette shows another, and Open the palette opens the palette on show at its address.

The About link in the strip opens `/about`, a page that presents palette-lab, lists what you can do and every key, and links back to the palette, carrying its colors there and back. `?` on the palette, outside a text field, opens it at its Keyboard section, keeping the palette too.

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

- `src/lib/color.ts`: contrast math (WCAG 2.2), the text color picked for each band, and conversion to and from OKLCH.
- `src/lib/harmony.ts`: `generatePalette`, the rule for a new palette from a seed (harmony scheme, even lightness), and `generateNewPalette`, which keeps the locked colors and never gives back the palette on screen.
- `src/lib/export.ts`: the palette as CSS variables, a Tailwind theme, JSON design tokens, SCSS variables, Less variables, a hex list and a JSON array of hex codes.
- `src/components/palette-view.tsx`: the full-screen bands.
- `src/components/export-view.tsx`: the export view, the palette as text with Copy.
- `src/components/shades-view.tsx`: the shades view, a color's eleven shades to copy.
- `src/app/page.tsx`: the home page.
- `src/app/about/page.tsx`: the about page.
- `docs/images/`: the README images.
- `scripts/readme-images.sh`: regenerates them from the running app.
- `DESIGN.md`: the design contract.
- `AGENTS.md`: the rules coding agents follow here.

## Credits

`.claude/skills/frontend-design` is Anthropic's frontend-design skill, Apache License 2.0, copied unmodified.
