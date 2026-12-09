import { normalizeHex, readableTextColor } from "@/lib/color";

type PaletteViewProps = {
  colors: readonly string[];
  onCopy: (hex: string) => void;
};

/**
 * Full-bleed palette: one band per color, the hex code set large in the display face,
 * as a button that copies it.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({ colors, onCopy }: PaletteViewProps) {
  return (
    // role="list" keeps the list semantics in Safari, which drops them when list-style is none.
    <ol role="list" aria-label="Palette" className="flex min-h-0 flex-1 flex-col md:flex-row">
      {colors.map((raw, index) => {
        const hex = normalizeHex(raw);
        return (
          <li
            key={`${index}-${hex}`}
            data-band
            className="relative flex min-h-0 flex-1 items-center justify-center p-[5px]"
            style={{ backgroundColor: hex, color: readableTextColor(hex) }}
          >
            {/* The li's padding leaves room for the focus ring to draw on the band's own color. */}
            <button
              type="button"
              onClick={() => onCopy(hex)}
              className="flex h-full min-h-0 w-full cursor-pointer items-center justify-center"
            >
              <span className="font-display hex-code">
                <span className="sr-only">Copy color {index + 1}: #</span>
                {hex.slice(1)}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
