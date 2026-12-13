"use client";

import { useEffect, useRef, useState } from "react";
import { EXPORT_FORMATS } from "@/lib/export";
import styles from "./palette.module.css";

type ExportFormat = (typeof EXPORT_FORMATS)[number];

type ExportViewProps = {
  colors: readonly string[];
  /** The strip's status, repeated here: the modal makes the strip inert, and so its live region silent. */
  status: string | null;
  onCopy: (text: string, name: string) => void;
  onClose: () => void;
};

/**
 * The palette as text, in one export format at a time, each color alone or as its eleven shades, with Copy. A modal
 * dialog under the strip: the browser keeps Tab inside it, makes the rest of the page inert and closes it on Escape.
 * It mounts on each open, so each open starts on CSS variables without shades.
 */
export function ExportView({ colors, status, onCopy, onClose }: ExportViewProps) {
  const [shown, setShown] = useState<ExportFormat>(EXPORT_FORMATS[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const [withShades, setWithShades] = useState(false);
  const text = shown.format(colors, withShades);

  useEffect(() => {
    const d = dialog.current;
    // StrictMode runs this twice; a second showModal on an open dialog throws.
    if (d && !d.open) d.showModal();
    copyButton.current?.focus();
  }, []);

  return (
    // Escape and Close both end in the dialog's close event, so onClose has one way in.
    <dialog ref={dialog} aria-label="Export" className={styles.view} onClose={onClose}>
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
          <button type="button" onClick={() => dialog.current?.close()} className={styles.textAction}>
            Close
          </button>
        </div>
      </div>
      <pre className={styles.exportText}>{text}</pre>
      <p role="status" className="sr-only">
        {status ?? ""}
      </p>
    </dialog>
  );
}
