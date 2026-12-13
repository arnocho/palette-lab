"use client";

import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import styles from "./palette.module.css";

type ViewOverPaletteProps = {
  /** The dialog's accessible name. */
  label: string;
  /** The strip's status, repeated here: the modal makes the strip inert, and so its live region silent. */
  status: string | null;
  onClose: () => void;
  /** The control that takes focus when the view opens. */
  initialFocus: RefObject<HTMLElement | null>;
  className?: string;
  children: ReactNode;
};

/** Closes the view a control sits in, as Escape does: through the dialog's close event, so onClose has one way in. */
export function closeViewOf(control: Element) {
  control.closest("dialog")?.close();
}

/**
 * What every view over the palette shares: a modal dialog under the strip. The browser keeps Tab inside it, makes the
 * rest of the page inert and closes it on Escape. A view mounts on each open, so each open starts afresh.
 */
export function ViewOverPalette({ label, status, onClose, initialFocus, className, children }: ViewOverPaletteProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    // StrictMode runs this twice; a second showModal on an open dialog throws.
    if (d && !d.open) d.showModal();
    initialFocus.current?.focus();
  }, [initialFocus]);

  return (
    // Escape and Close both end in the dialog's close event, so onClose has one way in.
    <dialog
      ref={dialog}
      aria-label={label}
      className={className ? `${styles.view} ${className}` : styles.view}
      onClose={onClose}
    >
      {children}
      <p role="status" className="sr-only">
        {status ?? ""}
      </p>
    </dialog>
  );
}
