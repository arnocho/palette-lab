import type { CSSProperties } from "react";
import { colorsWithContrast, INK } from "@/lib/color";
import { SHOWCASE_PALETTES } from "@/lib/palette";

// Large text on ink needs 3:1, so dark palette colors never color a letter.
const LETTER_COLORS = colorsWithContrast(SHOWCASE_PALETTES.flat(), INK, 3);

type HomeHeadlineProps = {
  text: string;
};

/** The home headline: each letter carries a palette color that globals.css shows under the pointer. */
export function HomeHeadline({ text }: HomeHeadlineProps) {
  let letter = 0;
  return (
    <h1 aria-label={text} className="home-headline">
      {/* The label names the heading once; the letter spans would read as single letters. */}
      <span aria-hidden="true">
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 ? " " : null}
            <span className="whitespace-nowrap">
              {[...word].map((char, i) => {
                const style: CSSProperties & { "--letter-color"?: string } = {
                  "--letter-color": LETTER_COLORS[letter++ % LETTER_COLORS.length],
                };
                return (
                  <span key={i} className="headline-letter" style={style}>
                    {char}
                  </span>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </h1>
  );
}
