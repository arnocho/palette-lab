import { useRef } from "react";
import { normalizeHex, readableTextColor } from "@/lib/color";
import { canInsert, MAX_BANDS } from "@/lib/palette";

type PaletteViewProps = {
  colors: readonly string[];
  onCopy: (hex: string) => void;
  onInsert: (index: number) => void;
};

/**
 * Full-bleed palette: one band per color, the hex code set large in the display face,
 * as a button that copies it. Between two bands a "+" button inserts their midpoint, up to MAX_BANDS.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({ colors, onCopy, onInsert }: PaletteViewProps) {
  const growable = canInsert(colors);
  // When an insert fills the palette every "+" unmounts; the band at this index takes focus instead.
  const focusAfterInsert = useRef<number | null>(null);

  function insert(index: number) {
    if (colors.length === MAX_BANDS - 1) focusAfterInsert.current = index + 1;
    onInsert(index);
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
            className="@container-[size] relative flex min-h-0 min-w-0 flex-1 items-center justify-center p-[5px]"
            style={{ backgroundColor: hex, color: readableTextColor(hex) }}
          >
            {/* The li's padding leaves room for the focus ring to draw on the band's own color. */}
            <button
              type="button"
              onClick={() => onCopy(hex)}
              ref={(node) => {
                if (node && focusAfterInsert.current === index) {
                  focusAfterInsert.current = null;
                  node.focus();
                }
              }}
              className="flex h-full min-h-0 w-full cursor-pointer items-center justify-center"
            >
              <span className="font-display hex-code">
                <span className="sr-only">Copy color {index + 1}: #</span>
                {hex.slice(1)}
              </span>
            </button>
            {growable && index < colors.length - 1 ? (
              // Straddles the band's trailing edge: the bottom edge on phones, the right edge from md.
              // The whole 44 px strip catches the pointer and reveals the +; a click off the + does nothing.
              <div
                data-seam
                className="group/seam absolute inset-x-0 bottom-0 z-10 flex h-11 translate-y-1/2 items-center justify-center md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-11 md:translate-x-1/2 md:translate-y-0"
              >
                <button
                  type="button"
                  aria-label={`Add color between colors ${index + 1} and ${index + 2}`}
                  onClick={() => insert(index)}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-paper text-ink opacity-0 transition-opacity duration-150 group-hover/seam:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <span aria-hidden="true" className="font-sans text-2xl leading-none font-medium">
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
