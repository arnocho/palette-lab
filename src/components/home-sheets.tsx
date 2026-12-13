"use client";

import { Parkinsans } from "next/font/google";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useOverlapReach } from "@/components/use-overlap-reach";
import { paletteAddress } from "@/lib/palette";
import { HOME_INK, HOME_PALETTES, HOME_WHITE, homeView, type HomeView } from "@/lib/sheets";
import styles from "./home-sheets.module.css";

// The home page's one typeface, loaded with the page that uses it rather than in the root layout every route shares.
// Next has no metrics for it to shape a fallback, and the build warns unless that step is off.
const parkinsans = Parkinsans({ subsets: ["latin"], adjustFontFallback: false });

const WORDS = ["Fill", "the", "screen", "with", "color"];
const COPIED_MS = 1300;
// The hex codes change sheet by sheet, in step with the colors (see the transitions in home-sheets.module.css).
const sheetTextDelay = (k: number) => k * 70 + 200;
const overlapTextDelay = (k: number) => k * 70 + 340;

type Vars = CSSProperties & Record<`--${string}`, string>;

/** The hex codes in print order: five sheets, then four overlaps. */
function codesOf(view: HomeView): string[] {
  return [...view.sheets.map((sheet) => sheet.hex), ...view.overlaps.map((overlap) => overlap.hex)];
}

function colorsOf(view: HomeView): Vars {
  const vars: Vars = { "--ink": HOME_INK, "--paper": HOME_WHITE };
  view.sheets.forEach((sheet, k) => {
    vars[`--c${k + 1}`] = sheet.hex;
    vars[`--o${k + 1}`] = sheet.text;
  });
  view.overlaps.forEach((overlap, k) => {
    vars[`--mo${k + 1}`] = overlap.text;
  });
  vars["--v5"] = view.sheets[4]?.text === HOME_INK ? HOME_WHITE : HOME_INK;
  return vars;
}

const n = (k: number) => styles[`n${k + 1}`];

/** The home page: five sheets of a showcase palette fill the screen and overprint, each overlap the color between. */
export function HomeSheets() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(() => homeView(0));
  const [shown, setShown] = useState(() => codesOf(view));
  const [copied, setCopied] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [arriving, setArriving] = useState(true);
  const textTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useOverlapReach(stageRef, view.palette, arriving);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let live = true;
    // Under reduced motion there is no arrival and this settles at once. A cancelled animation also ends it.
    const arrival = stage.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
    void Promise.allSettled(arrival.map((a) => a.finished)).then(() => {
      if (live) setArriving(false);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(
    () => () => {
      textTimers.current.forEach(clearTimeout);
      clearTimeout(copyTimer.current);
    },
    [],
  );

  function next() {
    const upcoming = homeView(view.index + 1);
    const codes = codesOf(upcoming);
    setView(upcoming);
    setStatus(`Palette ${upcoming.index + 1} of ${HOME_PALETTES.length}: ${upcoming.palette.join(", ")}`);
    textTimers.current.forEach(clearTimeout);
    textTimers.current = [];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(codes);
      return;
    }
    codes.forEach((hex, slot) => {
      const delay = slot < 5 ? sheetTextDelay(slot) : overlapTextDelay(slot - 5);
      textTimers.current.push(
        setTimeout(() => setShown((current) => current.map((old, i) => (i === slot ? hex : old))), delay),
      );
    });
  }

  async function copy(slot: number) {
    const hex = shown[slot] ?? "";
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Insecure context or permission denied: say nothing rather than claim a copy, as /palette does.
      return;
    }
    clearTimeout(copyTimer.current);
    setCopied(slot);
    setStatus(`Copied ${hex}`);
    copyTimer.current = setTimeout(() => setCopied(null), COPIED_MS);
  }

  return (
    <div
      ref={stageRef}
      className={`${styles.stage} ${parkinsans.className}`}
      style={colorsOf(view)}
      data-arriving={arriving}
    >
      <header className={styles.bar}>
        <span className={styles.name}>palette-lab</span>
        <Link href="/about" className={styles.barLink}>
          About
        </Link>
      </header>

      <main>
        <div aria-hidden="true">
          {WORDS.map((_, k) => (
            <div key={k} className={`${styles.sh} ${styles.sheet} ${n(k)}`} data-sheet={k + 1} />
          ))}
          {/* Veils go last to first, each over its right-hand neighbour. */}
          {WORDS.slice(0, -1).map((_, k) => (
            <div key={k} className={`${styles.sh} ${styles.veil} ${n(3 - k)}`} data-veil={4 - k} />
          ))}
        </div>

        <h1 className="sr-only">Fill the screen with color</h1>

        <div className={`${styles.sh} ${styles.plate} ${n(4)}`} data-sheet-print="5">
          <div className={`${styles.lead} ${styles.level}`}>
            <p className={styles.leadText}>
              Each color takes a whole band of the screen, with its hex code. Copy one, add a color between two, or
              remove one. <span className={styles.free}>Free, no account.</span>
            </p>
            <div className={styles.actions}>
              <Link href={paletteAddress(view.palette)} className={`${styles.btn} ${styles.solid}`}>
                Open the palette
              </Link>
              <button
                type="button"
                className={`${styles.btn} ${styles.line}`}
                aria-label={`Next palette, showing ${view.index + 1} of ${HOME_PALETTES.length}`}
                onClick={next}
              >
                Next palette <span className={styles.count}>{view.count}</span>
              </button>
            </div>
          </div>
        </div>

        <section aria-label="Palette on show">
          {view.sheets.map((sheet, k) => (
            <div key={k} className={`${styles.sh} ${styles.plate} ${n(k)}`} data-plate={k + 1}>
              <button
                type="button"
                className={`${styles.hex} ${styles.level}`}
                aria-label={`Copy ${shown[k]}`}
                onClick={() => copy(k)}
                data-copied={copied === k || undefined}
              >
                <span data-small>{copied === k ? "Copied" : shown[k]}</span>
              </button>
              <span className={styles.word} aria-hidden="true" data-word>
                {[...(WORDS[k] ?? "")].map((char, i) => {
                  const style: Vars = { "--letter-color": sheet.letters[i % sheet.letters.length] ?? sheet.text };
                  return (
                    <span key={i} className={styles.letter} style={style}>
                      {char}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
          {view.overlaps.map((_, k) => (
            <div key={k} className={`${styles.seam} ${styles[`m${k + 1}`]}`} data-seam={k}>
              <button
                type="button"
                className={`${styles.hex} ${styles.mid}`}
                aria-label={`Copy ${shown[k + 5]}, the color between`}
                onClick={() => copy(k + 5)}
                data-copied={copied === k + 5 || undefined}
              >
                <span>{copied === k + 5 ? "Copied" : shown[k + 5]}</span>
              </button>
            </div>
          ))}
        </section>

        <p className="sr-only" role="status">
          {status}
        </p>
      </main>
    </div>
  );
}
