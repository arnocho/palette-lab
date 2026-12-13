# Home page prototype: overprint sheets

A static model of the home page, kept as the reference for the work item that rebuilds `/`.
It is not part of the app: nothing in this folder is built, served or tested.

## What is here

- `index.html`, `styles.css`, `app.js`: the page, with no dependency. It loads the typeface Parkinsans from
  Google Fonts.

To look at it:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs/prototypes/home-overprint-sheets
```

Then open http://127.0.0.1:8765/.

## What it shows

Five flat sheets of color fill the screen and overlap, and each overlap shows the color between the two.
An overlap widens near the pointer. "Next palette" walks through the product's eight showcase palettes.
On a narrow or portrait screen the sheets become rows.

## What it does not do

- The sheets do not drift up and down, and the headline letters do not change color under the pointer.
- The color between two sheets is a plain RGB average, not the product's own function.
- The links to `/palette` and `/about` lead nowhere when the folder is served alone.
