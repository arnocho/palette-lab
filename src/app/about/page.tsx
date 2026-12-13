import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { Vars } from "@/components/home-sheets";
import { parkinsans } from "@/components/parkinsans";
import { SiteStrip } from "@/components/site-strip";
import { paletteAddress, paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { HOME_INK, HOME_WHITE, sheetsOf } from "@/lib/sheets";
import { SOURCE_URL } from "@/lib/site";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About palette-lab",
  description:
    "What palette-lab is and how to use it: copy a hex code, add a color between two bands, remove a band.",
};

// Light, as the home page: the white strip runs into the browser's own bar.
export const viewport: Viewport = {
  themeColor: HOME_WHITE,
};

const COLORS: Vars = { "--ink": HOME_INK, "--paper": HOME_WHITE };
const { sheets } = sheetsOf(SAMPLE_PALETTE);
const n = (k: number) => styles[`n${k + 1}`];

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
            <li>Copy a hex code with the copy button under it.</li>
            <li>Add a color between two bands with the + button where they meet.</li>
            <li>Remove a band with the × button under its hex code.</li>
          </ul>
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
