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

- Display: Anybody, variable, weight 800, width 60%. Used for hex codes only, set large with `clamp()`, shrinking to fit its band but never below 24 px. The home page uses Parkinsans instead (below).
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
- The address always holds the palette on screen, in its one form: `/palette` for the sample, `/palette?colors=...`
  otherwise. An edit replaces the history entry and never adds one. The bar's About link carries the colors, and
  About's Open the palette brings them back.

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

`/` presents palette-lab: five flat sheets of a showcase palette fill the screen and overlap, and each overlap shows
the color between the two (`midpointColor`, as the "+" on `/palette` adds it). Its one action, Open the palette,
opens the palette on show at its address (`paletteAddress`). Built in `src/components/home-sheets.tsx`; its color
rules are in `src/lib/sheets.ts`.

- Light: a white ground and a white 60 px strip (56 px on rows) with the name on the left and About on the right.
  Parkinsans only, no other face. Text prints in ink `#08060C` or white, whichever contrasts more
  (`readableTextColor` with that pair). The product's `ink`, `paper` and bar tokens are not used here.
- The sheets walk the eight `SHOWCASE_PALETTES` from `#FFD23F #FF7A1A #E83F6F #7B2CBF #2EC4B6` on. Next palette
  shows the next, and the count reads `n/8`.
- Small text may sit on a sheet or an overlap: on all eight palettes it reaches 4.5:1 or more, measured in
  `src/lib/sheets.test.ts`. Text that would not goes on an ink or white chip.
- Each sheet carries its hex code (15 px, 14 px on rows) and one word of the headline "Fill the screen with color",
  the largest text: `clamp(2.5rem, …, 6rem)`, never under 24 px. Overlap codes are 12.5 px, 12 px on rows. The
  caption is 16 px. Square-cut sheets: no shadow, gradient or radius.
- Wide and landscape: five leaning columns. Below 1000 px or in portrait: five rows. One screen, no scroll.
- Motion: the sheets slide in and settle in about 1 s, then each drifts up by 6 px or less over 4.8 to 7 s, out of
  step; the drift moves only the colors, never the print. Near the pointer, on a tap or while an overlap code has
  keyboard focus, the overlap widens, short of any small print. A headline letter takes another color that reads
  on its sheet under the pointer and fades back over 900 ms. Under `prefers-reduced-motion` nothing slides, drifts
  or widens, and a palette change is instant.
- The pill, Open the palette, is the one primary action. Buttons and the strip have a plain hover and the 3 px ring;
  on an overlap code the ring is ink on a 2 px white rim.
- These lift the product-wide color, type, chrome and motion lines above on `/` only.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
