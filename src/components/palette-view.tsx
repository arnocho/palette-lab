import { type KeyboardEvent, useRef, useState } from "react";
import { normalizeHex, parseHex } from "@/lib/color";
import { canInsert, canRemove, MAX_BANDS } from "@/lib/palette";
import { textOn } from "@/lib/sheets";
import styles from "./palette.module.css";

type PaletteViewProps = {
  colors: readonly string[];
  onCopy: (hex: string) => void;
  onInsert: (index: number) => void;
  onRemove: (index: number) => void;
  onSet: (index: number, hex: string) => void;
  onInvalidHex: () => void;
};

const ACTION_CLASS = `flex size-11 cursor-pointer items-center justify-center rounded-full ${styles.action}`;

/**
 * Full-bleed palette: one band per color, the hex code set large and printed in ink or white.
 * The hex code is a button: it opens a field in its place, where Enter sets a typed code and Escape keeps the color.
 * Hovering a band (not its seam) or focusing it shows two buttons under the code: copy, and remove (hidden at MIN_BANDS). Between two bands a "+" button inserts their midpoint, up to MAX_BANDS.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({ colors, onCopy, onInsert, onRemove, onSet, onInvalidHex }: PaletteViewProps) {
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
              <div className="flex gap-2 opacity-0 translate-y-1 transition-[opacity,translate] duration-150 group-[:hover:not(:has([data-seam]:hover))]/band:translate-y-0 group-[:hover:not(:has([data-seam]:hover))]/band:opacity-100 has-[:focus-visible]:translate-y-0 has-[:focus-visible]:opacity-100 md:flex-col [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
                {/* The ink is on the glyphs, not the buttons: they keep the band's color so the focus ring reaches 3:1. */}
                <button
                  type="button"
                  aria-label={`Copy color ${index + 1}, ${hex}`}
                  onClick={() => onCopy(hex)}
                  ref={takeFocus(index, "copy")}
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
