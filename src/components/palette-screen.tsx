"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ExportView } from "@/components/export-view";
import { PaletteView } from "@/components/palette-view";
import { parkinsans } from "@/components/parkinsans";
import { ShadesView } from "@/components/shades-view";
import { normalizeHex } from "@/lib/color";
import { generateNewPalette } from "@/lib/harmony";
import { canRedo, canUndo, commit, redo, startHistory, undo } from "@/lib/history";
import {
  insertMidpoint,
  isSamplePalette,
  type PaletteState,
  paletteAddress,
  paletteQuery,
  removeAt,
  samePaletteState,
  setAt,
} from "@/lib/palette";
import { HOME_INK, HOME_WHITE } from "@/lib/sheets";
import { KEYBOARD_SECTION_ID, SOURCE_URL } from "@/lib/site";
import styles from "./palette.module.css";

const STATUS_MESSAGE_MS = 1500;

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

// Whether a key pressed on this target belongs to a field, which keeps its own undo and its own letters.
function isTextEntry(target: EventTarget | null): boolean {
  // Duck-typed rather than `instanceof Element`, so the screen's tests can run without a DOM.
  const element = target as Element | null;
  return (
    typeof element?.closest === "function" &&
    element.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !== null
  );
}

const COLORS: CSSProperties & Record<`--${string}`, string> = { "--ink": HOME_INK, "--paper": HOME_WHITE };

/** The view over the palette on show, if any. */
type OpenView = { kind: "export" } | { kind: "shades"; index: number };

type PaletteScreenProps = {
  colors: readonly string[];
};

/**
 * The whole screen: the top strip, which links to the source and the about page, reports what just happened and
 * holds the actions, and the palette. The address always holds the palette on screen in its one form, so a bookmark
 * or a reload gives it back. Which bands are locked is kept beside the palette, not in the address. Each change to
 * the palette or its locks is a step that Undo takes back, until a reload.
 */
export function PaletteScreen({ colors }: PaletteScreenProps) {
  // The palette and which bands Generate keeps, by position, as one value, so Undo puts both back together. The locks
  // are not in the address: a reload unlocks them all.
  const [history, setHistory] = useState(startHistory<PaletteState>({ colors, locked: colors.map(() => false) }));
  const { colors: palette, locked } = history.present;
  const [status, setStatus] = useState<string | null>(null);
  const [view, setView] = useState<OpenView | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const exportButton = useRef<HTMLButtonElement>(null);
  // The control that opened the view on show, which takes focus back when it closes.
  const opener = useRef<HTMLElement | null>(null);
  const router = useRouter();
  // The about page with the palette on screen, which About's Open the palette brings back.
  const aboutAddress = `/about${paletteQuery(palette)}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  // Each edit replaces the history entry rather than adding one, so Back leaves the screen. Next keeps its router in
  // step with replaceState.
  useEffect(() => {
    window.history.replaceState(null, "", paletteAddress(palette) + window.location.hash);
  }, [palette]);

  // No dependency list: it subscribes again on each render, so the keys always act on the palette on screen.
  // Cmd+Z or Ctrl+Z undoes and adding Shift redoes, anywhere but in a text field. Both modifiers work everywhere, so
  // no platform is sniffed. Space generates only when the page itself has focus; on a button, a link or a field it
  // keeps its own effect. E opens the export view anywhere but in a text field, and ? the about page's Keyboard
  // section, keeping the palette as the About link does. While a view is open, no palette key acts.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (view) return;
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "z") {
        if (isTextEntry(event.target)) return;
        event.preventDefault();
        if (event.shiftKey) stepForward();
        else stepBack();
        return;
      }
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "e" || event.key === "E") {
        if (!isTextEntry(event.target)) openExport();
        return;
      }
      if (event.key === "?") {
        if (isTextEntry(event.target)) return;
        event.preventDefault();
        router.push(`${aboutAddress}#${KEYBOARD_SECTION_ID}`);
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

  // A step, unless the change leaves the palette and its locks as they were.
  function change(next: (current: PaletteState) => PaletteState) {
    setHistory((h) => commit(h, next(h.present), samePaletteState));
  }

  function generate() {
    // Drawn here, not in the updater: React may call an updater twice, and it must give the same result.
    const next = generateNewPalette(palette, randomSeed, locked);
    if (!next) {
      say("All colors are locked");
      return;
    }
    change((current) => ({ ...current, colors: next }));
    say("New palette");
  }

  function insert(index: number) {
    change((current) => ({
      colors: insertMidpoint(current.colors, index),
      locked: [...current.locked.slice(0, index + 1), false, ...current.locked.slice(index + 1)],
    }));
  }

  function remove(index: number) {
    change((current) => ({
      colors: removeAt(current.colors, index),
      locked: current.locked.filter((_, i) => i !== index),
    }));
  }

  function set(index: number, hex: string) {
    change((current) => ({ ...current, colors: setAt(current.colors, index, hex) }));
  }

  function toggleLock(index: number) {
    change((current) => ({
      ...current,
      locked: current.locked.map((isLocked, i) => (i === index ? !isLocked : isLocked)),
    }));
  }

  function stepBack() {
    if (!canUndo(history)) return;
    setHistory(undo);
    say("Undone");
  }

  function stepForward() {
    if (!canRedo(history)) return;
    setHistory(redo);
    say("Redone");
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

  function openExport() {
    opener.current = exportButton.current;
    setView({ kind: "export" });
  }

  function openShades(index: number, button: HTMLElement) {
    opener.current = button;
    setView({ kind: "shades", index });
  }

  function closeView() {
    setView(null);
    opener.current?.focus();
  }

  return (
    <div className={`flex h-dvh flex-col ${styles.screen} ${parkinsans.className}`} style={COLORS}>
      <header className={styles.strip}>
        <div className={styles.links}>
          <span className={styles.name}>palette-lab</span>
          <a href={SOURCE_URL} className={`${styles.stripLink} ${styles.wide}`}>
            Source code
          </a>
          <Link href={aboutAddress} className={styles.stripLink}>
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
          {/* aria-disabled, not disabled: focus stays on the button after the last step, and Tab still reaches it. */}
          <button type="button" aria-disabled={!canUndo(history)} onClick={stepBack} className={styles.textAction}>
            Undo
          </button>
          <button type="button" aria-disabled={!canRedo(history)} onClick={stepForward} className={styles.textAction}>
            Redo
          </button>
          <button type="button" ref={exportButton} onClick={openExport} className={styles.textAction}>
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
          onShades={openShades}
        />
      </main>
      {view?.kind === "export" && <ExportView colors={palette} status={status} onCopy={copy} onClose={closeView} />}
      {/* The palette is inert while a view is open, so the band stays where it was. */}
      {view?.kind === "shades" && (
        <ShadesView
          color={normalizeHex(palette[view.index] ?? "")}
          index={view.index}
          status={status}
          onCopy={(hex) => copy(hex, hex)}
          onClose={closeView}
        />
      )}
    </div>
  );
}
