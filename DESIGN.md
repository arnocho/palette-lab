# Design contract

Direction: full screen. The palette is the product, so it takes the whole viewport and the chrome stays neutral.

## Tokens (`src/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `ink` | `#14181C` | Dark text on light colors, page background |
| `paper` | `#F4F6F8` | Light text on dark colors, bar text |
| `paper-muted` | `oklch(0.82 0.008 250)` | Secondary bar text |
| `bar` | `oklch(0.2 0.01 250 / 0.92)` | The bottom bar |
| `focus` | `oklch(0.86 0.17 95)` | Focus ring on the bar, 3 px |

No other color in the interface. The palette colors are the only color on screen.

## Type

- Display: Anybody, variable, weight 800, width 60%. Used for hex codes only, except the home headline (below), set large with `clamp()`, shrinking to fit its band but never below 24 px.
- Text: IBM Plex Sans 400, 500 and 600 for everything else. Body text never below 16 px; the bar uses 14 px labels.

## Layout

- Phones: bands stack top to bottom, hex codes horizontal.
- From 768 px: bands sit side by side, hex codes rotated to read bottom to top.
- The bar is 48 px high and sits at the bottom. It holds the name, a link to the source code and an About link on the left and status on the right.

## Behaviour

- Text on a band is `ink` or `paper`, whichever contrasts more (`readableTextColor`). That pair reaches at least
  3:1 on any color, about 4.06:1 in the worst case, so only large text sits on a band (24 px, or 18.66 px bold).
  Smaller text goes on the bar or on a solid `ink` or `paper` chip.
- Focus ring: 3 px, 2 px offset. On a band it takes the band's text color, so it reaches 3:1 there; on the bar it
  uses `focus`. On a seam control, which spans two bands, the ring is `ink` on a 2 px `paper` rim.
- Motion stays under 300 ms and stops under `prefers-reduced-motion`, except on the home page (below).
- Between two bands a round `paper` "+" button inserts their midpoint, up to 10 bands. It shows on hover anywhere along its 44 px
  seam or on focus, and always on touch screens.
- Under a band's hex code (beside it on phone bands under 6.5rem high), round `paper` copy and remove buttons, 44 px, fade in and rise over 150 ms on hover or focus, and are always
  shown on touch screens. Remove is hidden at 2 bands.
- Controls are at least 44 by 44 px.

## Text pages

`/about` set the pattern for a page of text:

- `ink` background, `paper` text, `paper-muted` for secondary lines. Plex Sans: headline 600 at 2.25rem, 3.75rem from
  768 px; body 1.125rem.
- One column, at most 42rem wide, 16 px side margins, 32 px from 768 px. The page scrolls only vertically.
- The palette shows as full-width bands under the same band and hex rules, with no controls: stacked 64 px high on
  phones, side by side at `min(28rem, 60svh)` from 768 px.
- One primary action: a solid `paper` block with `ink` text, 48 px high, square corners. Links in text are `paper` and
  underlined.
- Each text page exports its own title and description.

## Home page

`/` presents palette-lab: a huge headline catches the colors of palettes drifting beside it. Its one action, Open the
palette, leads to the palette screen at `/palette`.

- A top bar, 48 px high, on `ink`: the name on the left, the About link on the right, styled as in the palette bar.
- Headline "Fill the screen with color" in Anybody 800, width 60%, line height 0.88, `paper`:
  `clamp(4rem, 19vw, 9rem)`, `clamp(5rem, 13vw, 12rem)` from 1024 px. Words never break inside.
- Each letter takes a color from `SHOWCASE_PALETTES` (`src/lib/palette.ts`), kept to those reaching 3:1 on `ink`.
  It shows at once under the pointer and fades back over 900 ms. On touch screens the letters always show their colors.
- The picture is the showcase palettes in columns: 3 on phones, 4 from 768 px, bands 80 px high, 112 px from 768 px,
  12 px `ink` gaps between columns and between palettes. Hex codes on the bands at 24 px, Anybody 800, width 60%, in
  `readableTextColor`. The columns drift up and down, each over 64 to 88 s, out of step, and stand still under
  `prefers-reduced-motion`.
- Phones: headline, a line of text, the action, then the columns 60svh high below. From 1024 px: the text left (7fr),
  the columns right (5fr), from under the bar to the bottom of the screen.
- The action is the text pages' primary action. Text is Plex Sans 1.125rem in `paper-muted`.
- The two exceptions above, motion over 300 ms and the display face outside hex codes, hold on `/` only.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
