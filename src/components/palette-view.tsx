import { normalizeHex, readableTextColor } from "@/lib/color";

type PaletteViewProps = {
  colors: readonly string[];
};

/**
 * Full-bleed palette: one band per color, the hex code set large in the display face.
 * Bands stack on narrow screens and sit side by side from the md breakpoint.
 */
export function PaletteView({ colors }: PaletteViewProps) {
  return (
    // role="list" keeps the list semantics in Safari, which drops them when list-style is none.
    <ol role="list" aria-label="Palette" className="flex min-h-0 flex-1 flex-col md:flex-row">
      {colors.map((raw, index) => {
        const hex = normalizeHex(raw);
        return (
          <li
            key={`${index}-${hex}`}
            data-band
            className="relative flex min-h-0 flex-1 items-center justify-center"
            style={{ backgroundColor: hex, color: readableTextColor(hex) }}
          >
            <span className="font-display hex-code">
              <span className="sr-only">Color {index + 1}: #</span>
              {hex.slice(1)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
