# Design contract

One look for the whole product: a white ground, flat overlapping sheets of color, Parkinsans, and text in ink
`#08060C` or white. The colors are the product, so they take the room and the chrome stays out of their way.

`/` and `/about` are in this look. `/palette` is part of it too and is restyled in its own issue; until then it keeps
the rules under "Palette screen (`/palette`), until restyled".

## The look

- Ground: white. Text prints in ink `#08060C` or white, whichever contrasts more (`readableTextColor` with that
  pair). Both, and the colors and text of each sheet, come from `src/lib/sheets.ts` (`HOME_INK`, `HOME_WHITE`,
  `sheetsOf`). No other color in the interface: the palette colors are the only color on screen.
- Type: Parkinsans only, no other face, loaded once in `src/components/parkinsans.ts`. Body text never under 16 px.
- The strip (`src/components/site-strip.tsx`): white, 60 px high, 56 px below 1000 px or in portrait (`--head` in
  `src/app/globals.css`). The name on the left, one link on the right: About on `/`, Home on `/about`.
- Sheets: flat and square-cut, with no shadow, gradient or radius. Each overlap shows the color between the two
  (`midpointColor`, as the "+" on `/palette` adds it): a half-strength copy of a sheet laid over its neighbour.
- Small text may sit on a sheet or an overlap only where `src/lib/sheets.test.ts` measures 4.5:1 or more, as it does
  on all eight showcase palettes. Other text on a sheet is large (24 px, or 18.66 px bold) or goes on an ink or white
  chip.
- One primary action per view: the pill, ink or the sheet's text color, 56 px high (52 px below 1000 px), full
  radius, 700 at 1.0625rem.
- Links are underlined 2 px with a 28% ink line that turns full ink on hover.
- Focus ring: 3 px, 3 px offset, in the text color around it: ink on the strip and on white. On an overlap code,
  which spans two sheets, it is ink on a 2 px white rim.
- Controls are at least 44 by 44 px; overlap codes on rows at least 24 px.
- Motion stops under `prefers-reduced-motion`.

## Home page (`/`)

`/` presents palette-lab: five sheets of a showcase palette fill the screen. Its one action, Open the palette, opens
the palette on show at its address (`paletteAddress`). Built in `src/components/home-sheets.tsx`.

- The sheets walk the eight `SHOWCASE_PALETTES` from `#FFD23F #FF7A1A #E83F6F #7B2CBF #2EC4B6` on. Next palette
  shows the next, and the count reads `n/8`.
- Each sheet carries its hex code (15 px, 14 px on rows) and one word of the headline "Fill the screen with color",
  the largest text: `clamp(2.5rem, …, 6rem)`, never under 24 px. Overlap codes are 12.5 px, 12 px on rows. The
  caption is 16 px.
- Wide and landscape: five leaning columns. Below 1000 px or in portrait: five rows. One screen, no scroll.
- Motion: the sheets slide in and settle in about 1 s, then each drifts up by 6 px or less over 4.8 to 7 s, out of
  step; the drift moves only the colors, never the print. Near the pointer, on a tap or while an overlap code has
  keyboard focus, the overlap widens, short of any small print. A headline letter takes another color that reads
  on its sheet under the pointer and fades back over 900 ms. Under `prefers-reduced-motion` nothing slides, drifts
  or widens, and a palette change is instant.
- Buttons have a plain hover and the ring.

## About page (`/about`)

`/about` presents palette-lab in words and sends the visitor to the palette.

- One left-aligned column on the strip's left edge; text at most 42rem wide, the headline as wide as it needs. The
  headline is set as the home's words: 700, `clamp(2.5rem, 6.5vw, 6rem)`. Body 1.125rem. The page scrolls only
  vertically.
- The sample palette sits full width under the intro as five overlapping sheets that stay still: no arrival, drift
  or reach. Wide and landscape: five leaning columns, `min(28rem, 60svh)` high. Below 1000 px or in portrait: five
  rows 64 px apart that overlap by 16 px. Each sheet prints its hex code, 15 px bold (14 px on rows), in the part no
  neighbour covers.
- The pill, Open the palette, is its one primary action. It opens the palette the address carries, the one the
  visitor came from.
- It exports its own title and description.

## Palette screen (`/palette`), until restyled

### Tokens (`src/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `ink` | `#14181C` | Dark text on light colors, page background |
| `paper` | `#F4F6F8` | Light text on dark colors, bar text |
| `paper-muted` | `oklch(0.82 0.008 250)` | Secondary bar text |
| `bar` | `oklch(0.2 0.01 250 / 0.92)` | The bottom bar |
| `focus` | `oklch(0.86 0.17 95)` | Focus ring on the bar, 3 px |

### Type

- Display: Anybody, variable, weight 800, width 60%. Used for hex codes only, set large with `clamp()`, shrinking to
  fit its band but never below 24 px.
- Text: IBM Plex Sans 400, 500 and 600 for everything else. Body text never below 16 px; the bar uses 14 px labels.

### Layout

- Phones: bands stack top to bottom, hex codes horizontal.
- From 768 px: bands sit side by side, hex codes rotated to read bottom to top.
- The bar is 48 px high and sits at the bottom. It holds the name, a link to the source code and an About link on the
  left and status on the right.

### Behaviour

- Text on a band is `ink` or `paper`, whichever contrasts more (`readableTextColor`). That pair reaches at least
  3:1 on any color, about 4.06:1 in the worst case, so only large text sits on a band (24 px, or 18.66 px bold).
  Smaller text goes on the bar or on a solid `ink` or `paper` chip.
- Focus ring: 3 px, 2 px offset. On a band it takes the band's text color, so it reaches 3:1 there; on the bar it
  uses `focus`. On a seam control, which spans two bands, the ring is `ink` on a 2 px `paper` rim.
- Motion stays under 300 ms.
- Between two bands a round `paper` "+" button inserts their midpoint, up to 10 bands. It shows on hover anywhere along its 44 px
  seam or on focus, and always on touch screens.
- Under a band's hex code (beside it on phone bands under 6.5rem high), round `paper` copy and remove buttons, 44 px, fade in and rise over 150 ms on hover or focus, and are always
  shown on touch screens. Remove is hidden at 2 bands.
- The address always holds the palette on screen, in its one form: `/palette` for the sample, `/palette?colors=...`
  otherwise. An edit replaces the history entry and never adds one. The bar's About link carries the colors, and
  About's Open the palette brings them back.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
