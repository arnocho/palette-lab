import { type KeyboardEvent, useRef, useState } from "react";
import { normalizeHex, parseHex } from "@/lib/color";
import { canInsert, canRemove, MAX_BANDS } from "@/lib/palette";
import { textOn } from "@/lib/sheets";
import styles from "./palette.module.css";

type PaletteViewProps = {
  colors: readonly string[];
  locked: readonly boolean[];
  onCopy: (hex: string) => void;
  onInsert: (index: number) => void;
  onRemove: (index: number) => void;
  onSet: (index: number, hex: string) => void;
  onInvalidHex: () => void;
  onToggleLock: (index: number) => void;
  /** Opens the band's shades; the button is where focus goes back when they close. */
  onShades: (index: number, opener: HTMLElement) => void;
};

/** A round white control with an ink glyph, 44 px: the band's buttons, and the controls of a view that shows colors. */
export const ACTION_CLASS = `flex size-11 cursor-pointer items-center justify-center rounded-full ${styles.action}`;

// A band's buttons show while the band (not its seam) is hovered or one of them has keyboard focus, and always on
// touch screens. Each button carries it, rather than their row, so a locked band's lock can stay shown.
const REVEAL_CLASS =
  " opacity-0 translate-y-1 transition-[opacity,translate] duration-150 group-[:hover:not(:has([data-seam]:hover))]/band:translate-y-0 group-[:hover:not(:has([data-seam]:hover))]/band:opacity-100 group-has-[:focus-visible]/actions:translate-y-0 group-has-[:focus-visible]/actions:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100";

const GLYPH_PROPS = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinejoin: "round",
  className: "size-5",
} as const;

/** The × of remove, and of a round Close. */
export function CrossGlyph() {
  return (
    <span aria-hidden="true" className="text-2xl leading-none font-medium">
      ×
    </span>
  );
}

/**
 * Full-bleed palette: one band per color, the hex code set large and printed in ink or white.
 * The hex code is a button: it opens a field in its place, where Enter sets a typed code and Escape keeps the color.
 * Hovering a band (not its seam) or focusing it shows four buttons under the code: copy, lock, shades, and remove (hidden at MIN_BANDS). A locked band's lock is always shown. Between two bands a "+" button inserts their midpoint, up to MAX_BANDS.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({
  colors,
  locked,
  onCopy,
  onInsert,
  onRemove,
  onSet,
  onInvalidHex,
  onToggleLock,
  onShades,
}: PaletteViewProps) {
  const growable = canInsert(colors);
  const shrinkable = canRemove(colors);
  // After a change that unmounts the focused control (the last "+", a removed band's buttons, or the hex field),
  // this control at this index takes focus instead.
  const focusAt = useRef<{ index: number; control: "copy" | "edit" } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  // Set once Enter or Escape has closed the field, so the blur of the field going away does nothing more.
  const settled = useRef(false);

  function takeFocus(index: number, control: "copy" | "edit") {
    return (node: HTMLElement | null) => {
      if (node && focusAt.current?.index === index && focusAt.current.control === control) {
        focusAt.current = null;
        node.focus();
      }
    };
  }

  function insert(index: number) {
    if (colors.length === MAX_BANDS - 1) focusAt.current = { index: index + 1, control: "copy" };
    onInsert(index);
  }

  function remove(index: number) {
    // The band that slides into the removed slot, or the previous one when the last band goes.
    focusAt.current = { index: index < colors.length - 1 ? index : index - 1, control: "copy" };
    onRemove(index);
  }

  function apply(index: number, current: string, typed: string) {
    const hex = parseHex(typed);
    if (hex && hex !== current) onSet(index, hex);
    return hex;
  }

  function close(index: number) {
    settled.current = true;
    focusAt.current = { index, control: "edit" };
    setEditing(null);
  }

  function onFieldKey(index: number, current: string, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      close(index);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (apply(index, current, event.currentTarget.value)) {
        close(index);
      } else {
        onInvalidHex();
      }
    }
  }

  // Leaving the field by Tab, a click or a tap applies a valid code and drops anything else. Focus stays where the
  // person went: bands are keyed by position, so a new color repaints the band without remounting its controls.
  function onFieldBlur(index: number, current: string, typed: string) {
    if (settled.current) return;
    apply(index, current, typed);
    setEditing(null);
  }

  return (
    // role="list" keeps the list semantics in Safari, which drops them when list-style is none.
    <ol role="list" aria-label="Palette" className="flex min-h-0 flex-1 flex-col md:flex-row">
      {colors.map((raw, index) => {
        const hex = normalizeHex(raw);
        const isLocked = locked[index] === true;
        return (
          <li
            key={index}
            data-band
            className="group/band @container-[size] relative flex min-h-0 min-w-0 flex-1 items-center justify-center p-[5px]"
            style={{ backgroundColor: hex, color: textOn(hex) }}
          >
            {/* The li's padding leaves room for the focus ring to draw on the band's own color. */}
            <div className="band-body">
              {editing === index ? (
                <input
                  type="text"
                  aria-label={`Color ${index + 1}, hex code`}
                  defaultValue={hex.slice(1)}
                  maxLength={7}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  enterKeyHint="done"
                  ref={(node) => {
                    if (node && document.activeElement !== node) {
                      node.focus();
                      node.select();
                    }
                  }}
                  onKeyDown={(event) => onFieldKey(index, hex, event)}
                  onBlur={(event) => onFieldBlur(index, hex, event.currentTarget.value)}
                  className={`${styles.hex} ${styles.hexField}`}
                />
              ) : (
                <button
                  type="button"
                  aria-label={`Edit color ${index + 1}, ${hex}`}
                  onClick={() => {
                    settled.current = false;
                    setEditing(index);
                  }}
                  ref={takeFocus(index, "edit")}
                  className={`${styles.hex} ${styles.hexEdit}`}
                >
                  {hex.slice(1)}
                </button>
              )}
              <div className={`group/actions relative flex gap-2 md:flex-col ${styles.bandActions}`}>
                {/* The ink is on the glyphs, not the buttons: they keep the band's color so the focus ring reaches 3:1. */}
                <button
                  type="button"
                  aria-label={`Copy color ${index + 1}, ${hex}`}
                  onClick={() => onCopy(hex)}
                  ref={takeFocus(index, "copy")}
                  className={ACTION_CLASS + REVEAL_CLASS}
                >
                  <svg {...GLYPH_PROPS}>
                    <rect x="8" y="8" width="12" height="12" rx="2" />
                    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={`${isLocked ? "Unlock" : "Lock"} color ${index + 1}, ${hex}`}
                  onClick={() => onToggleLock(index)}
                  className={isLocked ? ACTION_CLASS : ACTION_CLASS + REVEAL_CLASS}
                >
                  {/* A closed padlock on a locked band, an open one otherwise. */}
                  <svg {...GLYPH_PROPS}>
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d={isLocked ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.75-1.4"} />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={`Shades of color ${index + 1}, ${hex}`}
                  onClick={(event) => onShades(index, event.currentTarget)}
                  className={ACTION_CLASS + REVEAL_CLASS}
                >
                  {/* A swatch cut into steps. */}
                  <svg {...GLYPH_PROPS}>
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <path d="M4 9.33h16M4 14.67h16" />
                  </svg>
                </button>
                {shrinkable ? (
                  <button
                    type="button"
                    aria-label={`Remove color ${index + 1}, ${hex}`}
                    onClick={() => remove(index)}
                    className={ACTION_CLASS + REVEAL_CLASS}
                  >
                    <CrossGlyph />
                  </button>
                ) : null}
              </div>
            </div>
            {growable && index < colors.length - 1 ? (
              // Straddles the band's trailing edge: the bottom edge on phones, the right edge from md. The + sits at the
              // far end of its seam, 8 px in (the right end on phones, the bottom end from md), clear of the hex code
              // and the buttons centred in the band.
              // The whole 44 px strip catches the pointer and reveals the +; a click off the + does nothing.
              <div
                data-seam
                className="group/seam absolute inset-x-0 bottom-0 z-10 flex h-11 translate-y-1/2 items-center justify-end pe-2 md:items-end md:justify-center md:pe-0 md:pb-2 md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-11 md:translate-x-1/2 md:translate-y-0"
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
