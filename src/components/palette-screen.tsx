"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ExportView } from "@/components/export-view";
import { PaletteView } from "@/components/palette-view";
import { parkinsans } from "@/components/parkinsans";
import { generateNewPalette } from "@/lib/harmony";
import { insertMidpoint, isSamplePalette, paletteAddress, paletteQuery, removeAt, setAt } from "@/lib/palette";
import { HOME_INK, HOME_WHITE } from "@/lib/sheets";
import { SOURCE_URL } from "@/lib/site";
import styles from "./palette.module.css";

const STATUS_MESSAGE_MS = 1500;

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const COLORS: CSSProperties & Record<`--${string}`, string> = { "--ink": HOME_INK, "--paper": HOME_WHITE };

// Duck-typed on the event target, so a key typed into a field or an editable element stays its own.
function isTextField(target: EventTarget | null): boolean {
  const node = target as Partial<HTMLElement> | null;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(node?.tagName ?? "") || node?.isContentEditable === true;
}

type PaletteScreenProps = {
  colors: readonly string[];
};

/**
 * The whole screen: the top strip, which links to the source and the about page, reports what just happened and
 * holds the actions, and the palette. The address always holds the palette on screen in its one form, so a bookmark
 * or a reload gives it back. Which bands are locked is kept beside the palette, not in the address.
 */
export function PaletteScreen({ colors }: PaletteScreenProps) {
  const [palette, setPalette] = useState<readonly string[]>(colors);
  const [status, setStatus] = useState<string | null>(null);
  // Which bands Generate keeps, by position as the palette is. Not in the address: a reload unlocks them all.
  const [locked, setLocked] = useState<readonly boolean[]>(colors.map(() => false));
  const [exporting, setExporting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const exportButton = useRef<HTMLButtonElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Each edit replaces the history entry rather than adding one, so Back leaves the screen. Next keeps its router in
  // step with replaceState.
  useEffect(() => {
    window.history.replaceState(null, "", paletteAddress(palette) + window.location.hash);
  }, [palette]);

  // No dependency list: it subscribes again on each render, so Space always generates from the palette on screen.
  // Space acts only when the page itself has focus; on a button, a link or a field it keeps its own effect. E opens
  // the export view anywhere but in a text field. While a view is open, no palette key acts.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (exporting || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "e" || event.key === "E") {
        if (!isTextField(event.target)) setExporting(true);
        return;
      }
      if (event.key !== " ") return;
      if (event.target !== document.body && event.target !== document.documentElement) return;
      event.preventDefault(); // the browser would scroll the page
      generate();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function generate() {
    const next = generateNewPalette(palette, randomSeed, locked);
    if (!next) {
      say("All colors are locked");
      return;
    }
    setPalette(next);
    say("New palette");
  }

  function insert(index: number) {
    setPalette((current) => insertMidpoint(current, index));
    setLocked((current) => [...current.slice(0, index + 1), false, ...current.slice(index + 1)]);
  }

  function remove(index: number) {
    setPalette((current) => removeAt(current, index));
    setLocked((current) => current.filter((_, i) => i !== index));
  }

  function set(index: number, hex: string) {
    setPalette((current) => setAt(current, index, hex));
  }

  function toggleLock(index: number) {
    setLocked((current) => current.map((isLocked, i) => (i === index ? !isLocked : isLocked)));
  }

  // One message at a time: a new one replaces the last and gets the whole time on screen.
  function say(message: string) {
    clearTimeout(timer.current);
    setStatus(message);
    timer.current = setTimeout(() => setStatus(null), STATUS_MESSAGE_MS);
  }

  /** Puts the text on the clipboard and says "Copied <name>". */
  async function copy(text: string, name: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Insecure context or permission denied: say nothing rather than claim a copy.
      return;
    }
    say(`Copied ${name}`);
  }

  function closeExport() {
    setExporting(false);
    exportButton.current?.focus();
  }

  return (
    <div className={`flex h-dvh flex-col ${styles.screen} ${parkinsans.className}`} style={COLORS}>
      <header className={styles.strip}>
        <div className={styles.links}>
          <span className={styles.name}>palette-lab</span>
          <a href={SOURCE_URL} className={`${styles.stripLink} ${styles.wide}`}>
            Source code
          </a>
          <Link href={`/about${paletteQuery(palette)}`} className={styles.stripLink}>
            About
          </Link>
        </div>
        <span className={styles.status}>
          {/* Mounted from the first render so screen readers announce the change. */}
          <span role="status">{status ?? ""}</span>
          {status || !isSamplePalette(palette) ? null : "Sample palette"}
        </span>
        <div className={styles.actions}>
          <button type="button" onClick={generate} className={styles.primary}>
            Generate
          </button>
          <button type="button" ref={exportButton} onClick={() => setExporting(true)} className={styles.stripAction}>
            Export
          </button>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">palette-lab</h1>
        <PaletteView
          colors={palette}
          locked={locked}
          onCopy={(hex) => copy(hex, hex)}
          onInsert={insert}
          onRemove={remove}
          onSet={set}
          onInvalidHex={() => say("Not a hex code")}
          onToggleLock={toggleLock}
        />
      </main>
      {exporting && <ExportView colors={palette} status={status} onCopy={copy} onClose={closeExport} />}
    </div>
  );
}
