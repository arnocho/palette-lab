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
- Under "What you can do" it lists each action, one sentence each, then a Keyboard section (`#keyboard`,
  `KEYBOARD_SECTION_ID` in `src/lib/site.ts`): each key in 700 beside what it does, in two columns from 640 px and
  stacked under, with no keycap box.
- The pill, Open the palette, is its one primary action. It opens the palette the address carries, the one the
  visitor came from.
- It exports its own title and description.

## Palette screen (`/palette`)

`/palette`, where a person works on a palette. Built in `src/components/palette-screen.tsx` and `palette-view.tsx`,
styled in `palette.module.css`.

- The strip on top holds the name (Parkinsans 700, 19 px), the links (Source code, About), the status and the
  actions. Its focus ring is 3 px ink with a 2 px offset.
  - One row, from 1000 px wide in landscape: 60 px high, or 56 px on a phone held sideways (under 500 px high).
    The name and the links on the left, the status at the right of the free space, then the actions at the right end.
  - Two rows of 48 px everywhere else: the name and the links on the left of the top row and the status on its
    right; the actions, right-aligned, on the row next to the palette.
  - Under 640 px wide or 500 px high, the name and Source code are left out: About has both. Under 640 px the labels
    and the actions are 14 px.
  - Actions are words: Generate, Undo, Redo, then Export. Generate is the one primary action: the pill in ink with
    white text, 44 px high to fit the strip, 700 at 1rem. The actions that follow it are plain text buttons, 600,
    44 px high, 8 px apart. Each layout keeps room for these and a third link, and for the longest status, "Copied
    Tailwind theme".
  - An action's ring runs onto the palette, so it is ink on a 2 px white rim, as on a seam.
  - The status: "Sample palette", or for 1.5 s "Copied #XXXXXX", "Copied CSS variables", "Copied Tailwind theme",
    "Copied JSON tokens", "Copied SCSS", "Copied Less", "Copied Hex list", "Copied Array", "Not a hex code", "New
    palette", "All colors are locked", "Undone" or "Redone". A later message replaces an earlier one.
- Generate, or Space while nothing else has focus, gives every unlocked band the color at its place in a new palette
  of the same size, never the one on screen. A locked band keeps its color. With every band locked nothing changes
  and the status says "All colors are locked". On a button, a link or a field, Space keeps its own effect.
- Undo and Redo follow Generate as text buttons. They step back and forth through the last 50 changes to the palette
  and its locks: a generation, an edit, an added or removed band, a lock or an unlock. A change that leaves the
  palette as it was is no step, and a new change empties Redo. With nothing to step a button shows at 40% ink, does
  nothing and is announced as unavailable. Cmd+Z or Ctrl+Z undoes and Shift with either redoes, except in a text
  field, which keeps its own undo. Nothing is kept after a reload.
- Export, or E anywhere but in a text field, opens the export view (see Views over the palette): the palette as CSS
  variables, the Tailwind theme, JSON tokens, SCSS, Less, a hex list or an array of hex codes, one at a time, from
  `EXPORT_FORMATS` in `src/lib/export.ts`. It opens on CSS variables. With shades, a choice after the formats, holds
  while the format changes and is off on each open; it exports each color as its eleven shades, `palette-1-50` to
  `palette-1-950`, then `palette-2-50` and so on. Copy puts the text shown on the clipboard; a refused clipboard says
  nothing.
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
  hover anywhere along its 44 px seam or on focus, and always on touch screens. It sits at the far end of its seam,
  8 px in: the right end on stacked bands, the bottom end side by side. Short phone bands, with the buttons beside the
  hex code, keep 52 px clear at their right end for it.
- Under a band's hex code (beside it on phone bands under 6.5rem high), round white copy, lock, shades and remove
  buttons with ink glyphs, 44 px, 8 px apart (4 px on those short phone bands, and 4 px from the code, so nine bands
  fit at 360 px), fade in and rise over 150 ms on hover or focus, and are always shown on touch screens. Remove is
  hidden at 2 bands.
- Lock, right after copy, is "Lock color N, #XXXXXX" with an open padlock, or "Unlock color N, #XXXXXX" with a
  closed one. A locked band shows its lock at rest, without hover or focus; the band itself is unchanged, with no
  tint, border or label. Locks are kept by position, not in the address, so a reload unlocks every band. A band
  added by a "+" is unlocked.
- Shades, right before remove, is "Shades of color N, #XXXXXX" with a swatch cut into steps. It opens the band's
  shades view (see Views over the palette).
- No motion beyond the 150 ms reveals, the strip links' 160 ms underline and Generate's 160 ms hover. New colors
  show at once.
- The address always holds the palette on screen, in its one form: `/palette` for the sample, `/palette?colors=...`
  otherwise. An edit replaces the history entry and never adds one. The strip's About link carries the colors, and
  About's Open the palette brings them back. `?`, anywhere but in a text field, opens `/about#keyboard` with the
  colors, as the About link does.

## Views over the palette

A view shows something about the palette on `/palette` in place of the bands. The export view, in
`src/components/export-view.tsx`, is the first, and the shades view the second. What they share is in
`src/components/view-over-palette.tsx`; views that follow behave the same.

- It is a modal dialog (`showModal`) that covers the palette from the strip's lower edge (`--strip-height` in
  `palette.module.css`) to the bottom of the screen, on white, in Parkinsans, with no shadow, radius or motion.
- The strip stays in sight and its status keeps reporting, but its links and actions cannot be used. No palette key
  acts: not Space, E, ?, or Cmd+Z and Ctrl+Z.
- Opening moves focus into the view, onto its one primary action (in the shades view, the base shade). Tab stays
  inside the view.
- A view of text keeps its controls in a bar at its top: the choices on the left, then the primary action and Close
  on the right; under 640 px those two keep the top row and the choices wrap below. Controls keep the strip's
  measures: 44 px, the pill for the one primary action, plain text buttons for the rest, a 3 px ink ring. A choice on
  show is underlined and 700, so it reads by shape and weight.
- Escape and Close both close it, and focus returns to the control that opened it.
- A view of text sets it on the white ground, never on a palette color, at 1rem with its line breaks and indentation
  kept. Long text scrolls inside the view, both ways; the page never scrolls sideways.
- A view of colors has no bar: its colors take the whole view, as the bands take the screen, and its Close is a round
  band button.

### Shades view

A band's eleven shades (`shadeScale` in `src/lib/shades.ts`), in `src/components/shades-view.tsx`, labelled "Shades
of color N, #XXXXXX".

- Eleven full bands, 50 to 950, fill the view with no scroll: stacked below 768 px (about 49 px high at 360 by 640),
  side by side from 768 px, as the palette's bands.
- Each prints its step and its six digits, and the step that holds the color itself (`shadeBaseIndex`) adds "base".
  All of it is large text, 24 px 700 in `textOn`; from 1000 px in landscape the code is 36 px. It reads left to
  right when stacked and bottom to top side by side, centred, with 57 px kept clear at the right end (stacked) or the
  top (side by side) for Close.
- Each shade is one button, "Copy shade 600, #47726A, base". A click, a tap, Enter or Space copies its code, and the
  strip says "Copied #XXXXXX"; a refused clipboard says nothing. No hover tint. Its ring is 3 px in its print color,
  6 px inside its edge.
- Close, round, white and 44 px with an ink ×, sits over the first shade 8 px in: at its right end when stacked, at
  its top side by side. Tab reaches it first. Its ring is ink on a 2 px white rim and may run onto the strip.

## Avoid

Cards, drop shadows, gradients, all-caps labels, emoji, icons that carry meaning without text, and any accent
color in the chrome.
