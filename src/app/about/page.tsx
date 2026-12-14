import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import type { Vars } from "@/components/home-sheets";
import { parkinsans } from "@/components/parkinsans";
import { SiteStrip } from "@/components/site-strip";
import { paletteAddress, paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { HOME_INK, HOME_WHITE, sheetsOf } from "@/lib/sheets";
import { KEYBOARD_SECTION_ID, SOURCE_URL } from "@/lib/site";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About palette-lab",
  description:
    "Generate a color palette, lock the colors you keep, edit any color and export it as CSS, a Tailwind theme, JSON, SCSS, Less, a hex list or an array. Every key palette-lab answers to.",
};

// Light, as the home page: the white strip runs into the browser's own bar.
export const viewport: Viewport = {
  themeColor: HOME_WHITE,
};

const COLORS: Vars = { "--ink": HOME_INK, "--paper": HOME_WHITE };
const { sheets } = sheetsOf(SAMPLE_PALETTE);
const n = (k: number) => styles[`n${k + 1}`];

// What each key does on /palette, as palette-screen.tsx, palette-view.tsx and the views over the palette answer it.
const KEYS: readonly [key: string, does: string][] = [
  ["Space", "Generates a palette, when no control has focus."],
  ["E", "Opens the export view."],
  ["Cmd or Ctrl+Z", "Undoes the last change."],
  ["Shift+Cmd or Ctrl+Z", "Redoes a change you undid."],
  ["Escape", "Closes a view, or leaves a hex field without changing the color."],
  ["Tab and Shift+Tab", "Move between controls."],
  ["Enter", "Activates the control in focus, or applies a typed hex code."],
  ["?", "Opens this page."],
];

/**
 * A page that presents palette-lab in the home page's look, with the sample palette as overlapping sheets, and sends
 * the visitor to the palette the address carries: the one they came from.
 */
export default function AboutPage({ searchParams }: PageProps<"/about">) {
  return (
    <div className={`${styles.page} ${parkinsans.className}`} style={COLORS}>
      <SiteStrip link={{ href: "/", label: "Home" }} />
      <main>
        <section className={styles.intro}>
          <h1 className={styles.headline}>Color palettes that fill the screen</h1>
          <p className={styles.lead}>
            palette-lab shows a palette as bands of color, each with its hex code, and lets you change it in place.
          </p>
        </section>
        <div className={styles.sheets}>
          <div aria-hidden="true">
            {sheets.map((sheet, k) => (
              <div
                key={k}
                className={`${styles.box} ${n(k)}`}
                data-sheet={k + 1}
                style={{ backgroundColor: sheet.hex }}
              />
            ))}
            {/* Veils go last to first, each a half-strength copy of its sheet over the next: the color between. */}
            {sheets.slice(0, -1).map((_, k) => {
              const j = sheets.length - 2 - k;
              return (
                <div
                  key={j}
                  className={`${styles.box} ${styles.veil} ${n(j)}`}
                  data-veil={j + 1}
                  style={{ backgroundColor: sheets[j]?.hex }}
                />
              );
            })}
          </div>
          {/* role="list" keeps the list semantics in Safari, which drops them when list-style is none. */}
          <ol role="list" aria-label="Sample palette" className={styles.print}>
            {sheets.map((sheet, k) => (
              <li key={k} className={n(k)} style={{ color: sheet.text }}>
                <span>{sheet.hex}</span>
              </li>
            ))}
          </ol>
        </div>
        <section className={styles.more}>
          <h2 className={styles.subhead}>What you can do</h2>
          <ul className={styles.list}>
            <li>Generate a new palette with Generate.</li>
            <li>Lock a color with its padlock, so Generate keeps it.</li>
            <li>Edit a color: click its hex code and type a new one.</li>
            <li>Add a color between two bands with the + button where they meet.</li>
            <li>Remove a color with its × button.</li>
            <li>Copy a hex code with its copy button.</li>
            <li>See the eleven shades of a color with its shades button, and copy any of them.</li>
            <li>Export the palette as CSS variables, a Tailwind theme, JSON tokens, SCSS, Less, a hex list or an array of hex codes.</li>
            <li>Undo and redo up to 50 changes with Undo and Redo.</li>
          </ul>
          <h2 id={KEYBOARD_SECTION_ID} className={`${styles.subhead} ${styles.keysHead}`}>
            Keyboard
          </h2>
          <dl className={styles.keys}>
            {KEYS.map(([key, does]) => (
              <Fragment key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{does}</dd>
              </Fragment>
            ))}
          </dl>
          {/* With Cache Components, searchParams may only be awaited under Suspense. The fallback is the same block,
              so nothing moves when the address arrives. */}
          <Suspense fallback={<OpenPalette href="/palette" />}>
            <AddressedOpenPalette searchParams={searchParams} />
          </Suspense>
          <p className={styles.foot}>
            palette-lab is the test bench of a software factory.{" "}
            <a href={SOURCE_URL} className={styles.textLink}>
              Source code
            </a>
          </p>
        </section>
      </main>
    </div>
  );
}

async function AddressedOpenPalette({ searchParams }: Pick<PageProps<"/about">, "searchParams">) {
  return <OpenPalette href={paletteAddress(paletteFromSearchParams(await searchParams))} />;
}

function OpenPalette({ href }: { href: string }) {
  return (
    <Link href={href} className={styles.pill}>
      Open the palette
    </Link>
  );
}
