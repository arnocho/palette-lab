import { normalizeHex, readableTextColor } from "@/lib/color";
import { SHOWCASE_PALETTES } from "@/lib/palette";

// Four columns, each with its own pace and phase so no two ever move in step.
const COLUMNS = [
  { duration: "64s", delay: "0s", direction: "alternate" },
  { duration: "80s", delay: "-22s", direction: "alternate-reverse" },
  { duration: "72s", delay: "-40s", direction: "alternate" },
  { duration: "88s", delay: "-14s", direction: "alternate-reverse" },
] as const;

// The drift moves a column up by one copy of its palettes, so three copies keep it full at both ends.
const COPIES = 3;

/** The home page's picture: the showcase palettes in columns drifting slowly up and down. */
export function PaletteColumns() {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid grid-cols-3 gap-3 overflow-hidden md:grid-cols-4">
      {COLUMNS.map((column, c) => {
        const palettes = SHOWCASE_PALETTES.filter((_, p) => p % COLUMNS.length === c);
        return (
          <div
            key={c}
            className={`animate-drift flex flex-col motion-reduce:animate-none ${c === 3 ? "hidden md:flex" : ""}`}
            style={{
              animationDuration: column.duration,
              animationDelay: column.delay,
              animationDirection: column.direction,
            }}
          >
            {Array.from({ length: COPIES }, (_, copy) =>
              palettes.map((palette, p) => (
                <div key={`${copy}-${p}`} className="flex flex-col pb-3">
                  {palette.map((raw) => {
                    const hex = normalizeHex(raw);
                    return (
                      <div
                        key={hex}
                        className="flex h-20 items-center justify-center font-display text-2xl font-extrabold md:h-28"
                        style={{ backgroundColor: hex, color: readableTextColor(hex), fontStretch: "60%" }}
                      >
                        {hex.slice(1)}
                      </div>
                    );
                  })}
                </div>
              )),
            )}
          </div>
        );
      })}
    </div>
  );
}
