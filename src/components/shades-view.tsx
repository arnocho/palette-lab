"use client";

import { useRef } from "react";
import { SHADE_STEPS, shadeBaseIndex, shadeScale } from "@/lib/shades";
import { textOn } from "@/lib/sheets";
import { ACTION_CLASS, CrossGlyph } from "./palette-view";
import styles from "./palette.module.css";
import { closeViewOf, ViewOverPalette } from "./view-over-palette";

type ShadesViewProps = {
  /** The band's color, as "#RRGGBB". */
  color: string;
  /** The band's position, from 0. */
  index: number;
  /** The strip's status, which the view repeats (see ViewOverPalette). */
  status: string | null;
  onCopy: (hex: string) => void;
  onClose: () => void;
};

/**
 * A band's eleven shades, 50 to 950, as full bands over the palette: stacked on phones, side by side from the md
 * breakpoint, as the palette's bands. Each shade is a button that copies its code. The step that holds the color
 * itself says "base", and the view opens with focus on it.
 */
export function ShadesView({ color, index, status, onCopy, onClose }: ShadesViewProps) {
  const base = shadeBaseIndex(color);
  const baseButton = useRef<HTMLButtonElement>(null);

  return (
    <ViewOverPalette
      label={`Shades of color ${index + 1}, ${color}`}
      status={status}
      onClose={onClose}
      initialFocus={baseButton}
      className={styles.shadesView}
    >
      {/* role="list" keeps the list semantics in Safari, which drops them when list-style is none. */}
      <ol role="list" aria-label="Shades" className="flex min-h-0 flex-1 flex-col md:flex-row">
        {shadeScale(color).map((shade, i) => (
          <li key={SHADE_STEPS[i]} className="relative flex min-h-0 min-w-0 flex-1">
            {/* Close sits over the first shade and comes first, so Tab reaches it before the shades. */}
            {i === 0 ? (
              <button
                type="button"
                aria-label="Close"
                onClick={(event) => closeViewOf(event.currentTarget)}
                className={`${ACTION_CLASS} ${styles.shadesClose}`}
              >
                <CrossGlyph />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={`Copy shade ${SHADE_STEPS[i]}, ${shade}${i === base ? ", base" : ""}`}
              ref={i === base ? baseButton : undefined}
              onClick={() => onCopy(shade)}
              className={styles.shade}
              style={{ backgroundColor: shade, color: textOn(shade) }}
            >
              <span className={styles.shadeText}>
                <span>{SHADE_STEPS[i]}</span>
                <span className={styles.shadeHex}>{shade.slice(1)}</span>
                {i === base ? <span>base</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </ViewOverPalette>
  );
}
