"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { PaletteView } from "@/components/palette-view";
import { parkinsans } from "@/components/parkinsans";
import { insertMidpoint, removeAt } from "@/lib/palette";
import { HOME_INK, HOME_WHITE } from "@/lib/sheets";
import { SOURCE_URL } from "@/lib/site";
import styles from "./palette.module.css";

const COPIED_MESSAGE_MS = 1500;

const COLORS: CSSProperties & Record<`--${string}`, string> = { "--ink": HOME_INK, "--paper": HOME_WHITE };

type PaletteScreenProps = {
  colors: readonly string[];
};

/** The whole screen: the top strip, which links to the source and the about page and reports what was copied, and the palette. */
export function PaletteScreen({ colors }: PaletteScreenProps) {
  const [palette, setPalette] = useState<readonly string[]>(colors);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function insert(index: number) {
    setPalette((current) => insertMidpoint(current, index));
  }

  function remove(index: number) {
    setPalette((current) => removeAt(current, index));
  }

  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Insecure context or permission denied: say nothing rather than claim a copy.
      return;
    }
    clearTimeout(timer.current);
    setCopied(hex);
    timer.current = setTimeout(() => setCopied(null), COPIED_MESSAGE_MS);
  }

  return (
    <div className={`flex h-dvh flex-col ${styles.screen} ${parkinsans.className}`} style={COLORS}>
      <header className={styles.strip}>
        <div className={styles.links}>
          <span className={styles.name}>palette-lab</span>
          <a href={SOURCE_URL} className={styles.stripLink}>
            Source code
          </a>
          <Link href="/about" className={styles.stripLink}>
            About
          </Link>
        </div>
        <span className={styles.status}>
          {/* Mounted from the first render so screen readers announce the change. */}
          <span role="status">{copied ? `Copied ${copied}` : ""}</span>
          {copied ? null : "Sample palette"}
        </span>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">palette-lab</h1>
        <PaletteView colors={palette} onCopy={copy} onInsert={insert} onRemove={remove} />
      </main>
    </div>
  );
}
