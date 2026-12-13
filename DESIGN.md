# Design contract

One look for the whole product: a white ground, flat overlapping sheets of color, Parkinsans, and text in ink
`#08060C` or white. The colors are the product, so they take the room and the chrome stays out of their way.

`/`, `/about` and `/palette` are all in this look. The old product tokens in `src/app/globals.css` (`ink` `#14181C`,
`paper`, `paper-muted`, `focus`) and the Anybody and IBM Plex Sans faces of the root layout are not part of it: no
page draws its text or controls in them.

## The look

- Ground: white. Text prints in ink `#08060C` or white, whichever contrasts more (`readableTextColor` with that
  pair). Both, and the colors and text of each sheet, come from `src/lib/sheets.ts` (`HOME_INK`, `HOME_WHITE`,
  `sheetsOf`). No other color in the interface: the palette colors are the only color on screen.
- Type: Parkinsans only, no other face, loaded once in `src/components/parkinsans.ts`. Body text never under 16 px.
- The strip: white, 60 px high, 56 px below 1000 px or in portrait. On `/` and `/about` it is
  `src/components/site-strip.tsx` (height `--head` in `src/app/globals.css`): the name on the left, one link on the
  right, About on `/` and Home on `/about`. `/palette` has its own, under Palette screen.
- Sheets: flat and square-cut, with no shadow, gradient or radius. Each overlap shows the color between the two
  (`midpointColor`, as the "+" on `/palette` adds it): a half-strength copy of a sheet laid over its neighbour.
- Small text may sit on a sheet or an overlap only where `src/lib/sheets.test.ts` measures 4.5:1 or more, as it does
  on all eight showcase palettes. Other text on a sheet is large (24 px, or 18.66 px bold) or goes on an ink or white
  chip.
- One primary action per view: the pill, ink or the sheet's text color, 56 px high (52 px below 1000 px), full
  radius, 700 at 1.0625rem.
- Links are underlined 2 px with a 28% ink line that turns full ink on hover.
- Focus ring: 3 px, in the text color around it: ink on the strip and on white. Its offset is 3 px on `/` and
  `/about`, 2 px on `/palette`. On a control that spans two colors, an overlap code or a seam, it is ink on a 2 px
  white rim.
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

## Palette screen (`/palette`)

`/palette`, where a person works on a palette. Built in `src/components/palette-screen.tsx` and `palette-view.tsx`,
styled in `palette.module.css`.

- The strip on top: on the left the name (Parkinsans 700, 19 px), Source code and About; on the right the status:
  "Sample palette", or "Copied #XXXXXX" or "Not a hex code" for 1.5 s, the newer replacing the older. Below 640 px
  the name is 16 px and the labels 14 px. Below 460 px the status takes a second line under the links; the strip
  then grows to fit. Its focus ring is 3 px ink with a 2 px offset.
- Phones: bands stack top to bottom, hex codes horizontal. From 768 px: bands sit side by side, hex codes rotated to
  read bottom to top.
- Band text prints in ink or white (`textOn` in `src/lib/sheets.ts`), at least about 4.49:1 on any color, but only
  large text sits on a band (24 px, or 18.66 px bold). Hex codes are 700, set as large as their band allows and never
  under 24 px. Smaller text goes on the strip or on a solid chip.
- A band's hex code is a button, "Edit color N, #XXXXXX", that answers on at least 44 by 44 px. It opens a field in
  the code's place, face, size and orientation, with no background or border, holding the six digits selected.
  Enter sets a valid code and Escape keeps the color; both give focus back to the code.
- On a band the focus ring takes the band's text color, 3 px with a 2 px offset; on a seam control, which spans two
  bands, it is ink on a 2 px white rim.
- Between two bands a round white "+" button with an ink glyph inserts their midpoint, up to 10 bands. It shows on
  hover anywhere along its 44 px seam or on focus, and always on touch screens.
- Under a band's hex code (beside it on phone bands under 6.5rem high), round white copy and remove buttons with ink
  glyphs, 44 px, fade in and rise over 150 ms on hover or focus, and are always shown on touch screens. Remove is
  hidden at 2 bands.
- No motion beyond the 150 ms reveals and the strip links' 160 ms underline.
- The address always holds the palette on screen, in its one form: `/palette` for the sample, `/palette?colors=...`
  otherwise. An edit replaces the history entry and never adds one. The strip's About link carries the colors, and
  About's Open the palette brings them back.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
