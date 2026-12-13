# Design contract

Direction: full screen. The palette is the product, so it takes the whole viewport and the chrome stays neutral.

## Tokens (`src/app/globals.css`)

These, the type and the focus colors below hold on `/about`. `/` and `/palette` print in the home's ink and white
instead (see Home page and Palette screen).

| Token | Value | Use |
|---|---|---|
| `ink` | `#14181C` | Dark text on light colors, page background |
| `paper` | `#F4F6F8` | Light text on dark colors |
| `paper-muted` | `oklch(0.82 0.008 250)` | Secondary text |
| `focus` | `oklch(0.86 0.17 95)` | Focus ring off the bands, 3 px |

No other color in the interface. The palette colors are the only color on screen.

## Type

- Display: Anybody, variable, weight 800, width 60%. Used for hex codes only, set large with `clamp()`, shrinking to fit its band but never below 24 px. `/` and `/palette` use Parkinsans instead (below).
- Text: IBM Plex Sans 400, 500 and 600 for everything else. Body text never below 16 px.

## Layout

- Phones: bands stack top to bottom, hex codes horizontal.
- From 768 px: bands sit side by side, hex codes rotated to read bottom to top.
- The strip on `/palette` is described under Palette screen.

## Behaviour

- Text on a band is the dark or the light of a pair, whichever contrasts more (`readableTextColor`). With `ink` and
  `paper` it reaches at least 3:1 on any color, about 4.06:1 in the worst case; with the home's ink and white, about
  4.49:1. Either way only large text sits on a band (24 px, or 18.66 px bold). Smaller text goes on the strip or on a
  solid chip.
- Focus ring: 3 px, 2 px offset. On a band it takes the band's text color, so it reaches 3:1 there; off the bands
  on `/about` it uses `focus`. On a seam control, which spans two bands, the ring is ink on a 2 px white rim.
- Motion stays under 300 ms and stops under `prefers-reduced-motion`, except on the home page (below).
- Between two bands a round white "+" button inserts their midpoint, up to 10 bands. It shows on hover anywhere along its 44 px
  seam or on focus, and always on touch screens.
- Under a band's hex code (beside it on phone bands under 6.5rem high), round white copy and remove buttons, 44 px, fade in and rise over 150 ms on hover or focus, and are always
  shown on touch screens. Remove is hidden at 2 bands.
- Controls are at least 44 by 44 px.
- The address always holds the palette on screen, in its one form: `/palette` for the sample, `/palette?colors=...`
  otherwise. An edit replaces the history entry and never adds one. The strip's About link carries the colors, and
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
  (`readableTextColor` with that pair). The product's `ink` and `paper` tokens are not used here.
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
- These lift the product-wide color, type, chrome and motion lines above on `/` only. The light ground, the face,
  the ink and the strip also hold on `/palette` (below).

## Palette screen

`/palette`, where a person works on a palette, takes the home page's look. Built in `src/components/palette-screen.tsx`
and `palette-view.tsx`, styled in `palette.module.css`; the face is loaded once for both pages in `parkinsans.ts`.

- A white ground and a white strip on top. It holds the name (Parkinsans 700, 19 px), the links (Source code,
  About), the status and the actions. Links are 16 px, 600, ink with a light underline that darkens on hover.
  - One row, from 1000 px wide in landscape: 60 px high, or 56 px on a phone held sideways (under 500 px high).
    The name and the links on the left, the status at the right of the free space, then the actions at the right end.
  - Two rows of 48 px everywhere else: the name and the links on the left of the top row and the status on its
    right; the actions, right-aligned, on the row next to the palette.
  - Under 640 px wide or 500 px high, the name and Source code are left out: About has both. Under 640 px the labels
    and the actions are 14 px.
  - Actions are words. Generate is the one primary action: an ink pill with white text, 700, 44 px high. The actions
    that follow it are plain text buttons, 600, 44 px high, 8 px apart. Each layout keeps room for three more
    actions and a third link, and for the longest status, "Copied Tailwind theme".
  - The status: "Sample palette", or for 1.5 s "Copied #XXXXXX" or "New palette". A later message replaces an
    earlier one.
- Generate, or Space while nothing else has focus, replaces every color with a new palette of the same size, never
  the one on screen. On a button, a link or a field, Space keeps its own effect.
- Parkinsans only. Band text prints in ink `#08060C` or white (`textOn` in `src/lib/sheets.ts`). Hex codes are 700,
  set as large as their band allows and never under 24 px, under the band rules above.
- Copy, remove and "+" are round white buttons with ink glyphs. On stacked bands the "+" sits at the right end of
  its seam, 8 px in; short phone bands, with the buttons beside the hex code, keep 52 px clear at their right end
  for it.
- Focus ring on the strip: 3 px ink, 2 px offset. An action's ring runs onto the palette, so it is ink on a 2 px white
  rim, as on a seam. On a band and on a seam, as above.
- No motion beyond the 150 ms reveals, the strip links' 160 ms underline and Generate's 160 ms hover. New colors
  show at once.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
