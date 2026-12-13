"use client";

import { useRef, useState } from "react";
import { EXPORT_FORMATS } from "@/lib/export";
import styles from "./palette.module.css";
import { closeViewOf, ViewOverPalette } from "./view-over-palette";

type ExportFormat = (typeof EXPORT_FORMATS)[number];

type ExportViewProps = {
  colors: readonly string[];
  /** The strip's status, which the view repeats (see ViewOverPalette). */
  status: string | null;
  onCopy: (text: string, name: string) => void;
  onClose: () => void;
};

/**
 * The palette as text, in one export format at a time, each color alone or as its eleven shades, with Copy: a view
 * over the palette. It mounts on each open, so each open starts on CSS variables without shades.
 */
export function ExportView({ colors, status, onCopy, onClose }: ExportViewProps) {
  const [shown, setShown] = useState<ExportFormat>(EXPORT_FORMATS[0]);
  const copyButton = useRef<HTMLButtonElement>(null);
  const [withShades, setWithShades] = useState(false);
  const text = shown.format(colors, withShades);

  return (
    <ViewOverPalette label="Export" status={status} onClose={onClose} initialFocus={copyButton}>
      <div className={styles.viewBar}>
        <div className={styles.formats}>
          {EXPORT_FORMATS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={f === shown}
              onClick={() => setShown(f)}
              className={`${styles.textAction} ${styles.format}`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={withShades}
            onClick={() => setWithShades(!withShades)}
            className={`${styles.textAction} ${styles.format} ${styles.shadesToggle}`}
          >
            With shades
          </button>
        </div>
        <div className={styles.viewActions}>
          <button type="button" ref={copyButton} onClick={() => onCopy(text, shown.label)} className={styles.primary}>
            Copy
          </button>
          <button type="button" onClick={(event) => closeViewOf(event.currentTarget)} className={styles.textAction}>
            Close
          </button>
        </div>
      </div>
      <pre className={styles.exportText}>{text}</pre>
    </ViewOverPalette>
  );
}
