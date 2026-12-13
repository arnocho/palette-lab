import { useRef } from "react";
import { normalizeHex } from "@/lib/color";
import { canInsert, canRemove, MAX_BANDS } from "@/lib/palette";
import { textOn } from "@/lib/sheets";
import styles from "./palette.module.css";

type PaletteViewProps = {
  colors: readonly string[];
  onCopy: (hex: string) => void;
  onInsert: (index: number) => void;
  onRemove: (index: number) => void;
};

const ACTION_CLASS = `flex size-11 cursor-pointer items-center justify-center rounded-full ${styles.action}`;

/**
 * Full-bleed palette: one band per color, the hex code set large and printed in ink or white.
 * Hovering a band (not its seam) or focusing it shows two buttons under the code: copy, and remove (hidden at MIN_BANDS). Between two bands a "+" button inserts their midpoint, up to MAX_BANDS.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({ colors, onCopy, onInsert, onRemove }: PaletteViewProps) {
  const growable = canInsert(colors);
  const shrinkable = canRemove(colors);
  // After a change that unmounts the focused control (the last "+", or a removed band's buttons),
  // the copy button at this index takes focus instead.
  const focusCopyAt = useRef<number | null>(null);

  function insert(index: number) {
    if (colors.length === MAX_BANDS - 1) focusCopyAt.current = index + 1;
    onInsert(index);
  }

  function remove(index: number) {
    // The band that slides into the removed slot, or the previous one when the last band goes.
    focusCopyAt.current = index < colors.length - 1 ? index : index - 1;
    onRemove(index);
  }

  return (
    // role="list" keeps the list semantics in Safari, which drops them when list-style is none.
    <ol role="list" aria-label="Palette" className="flex min-h-0 flex-1 flex-col md:flex-row">
      {colors.map((raw, index) => {
        const hex = normalizeHex(raw);
        return (
          <li
            key={`${index}-${hex}`}
            data-band
            className="group/band @container-[size] relative flex min-h-0 min-w-0 flex-1 items-center justify-center p-[5px]"
            style={{ backgroundColor: hex, color: textOn(hex) }}
          >
            {/* The li's padding leaves room for the focus ring to draw on the band's own color. */}
            <div className="band-body">
              <span className={styles.hex}>{hex.slice(1)}</span>
              <div className="flex gap-2 opacity-0 translate-y-1 transition-[opacity,translate] duration-150 group-[:hover:not(:has([data-seam]:hover))]/band:translate-y-0 group-[:hover:not(:has([data-seam]:hover))]/band:opacity-100 has-[:focus-visible]:translate-y-0 has-[:focus-visible]:opacity-100 md:flex-col [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
                {/* The ink is on the glyphs, not the buttons: they keep the band's color so the focus ring reaches 3:1. */}
                <button
                  type="button"
                  aria-label={`Copy color ${index + 1}, ${hex}`}
                  onClick={() => onCopy(hex)}
                  ref={(node) => {
                    if (node && focusCopyAt.current === index) {
                      focusCopyAt.current = null;
                      node.focus();
                    }
                  }}
                  className={ACTION_CLASS}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    className="size-5"
                  >
                    <rect x="8" y="8" width="12" height="12" rx="2" />
                    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                  </svg>
                </button>
                {shrinkable ? (
                  <button
                    type="button"
                    aria-label={`Remove color ${index + 1}, ${hex}`}
                    onClick={() => remove(index)}
                    className={ACTION_CLASS}
                  >
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none font-medium"
                    >
                      ×
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
            {growable && index < colors.length - 1 ? (
              // Straddles the band's trailing edge: the bottom edge on phones, the right edge from md. On phones the +
              // sits at the right end of its seam, clear of the hex code and the buttons centred in the band.
              // The whole 44 px strip catches the pointer and reveals the +; a click off the + does nothing.
              <div
                data-seam
                className="group/seam absolute inset-x-0 bottom-0 z-10 flex h-11 translate-y-1/2 items-center justify-end pe-2 md:justify-center md:pe-0 md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-11 md:translate-x-1/2 md:translate-y-0"
              >
                <button
                  type="button"
                  aria-label={`Add color between colors ${index + 1} and ${index + 2}`}
                  onClick={() => insert(index)}
                  className={`${ACTION_CLASS} opacity-0 transition-opacity duration-150 group-hover/seam:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100`}
                >
                  <span aria-hidden="true" className="text-2xl leading-none font-medium">
                    +
                  </span>
                </button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
