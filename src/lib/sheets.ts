import { contrastRatio, midpointColor, normalizeHex, readableTextColor } from "@/lib/color";
import { SHOWCASE_PALETTES } from "@/lib/palette";

/** The home page prints in one ink or in white, never in the product's ink and paper. */
export const HOME_INK = "#08060C";
export const HOME_WHITE = "#FFFFFF";

type HomeText = typeof HOME_INK | typeof HOME_WHITE;

/** The showcase palettes as the home page walks them: from #FFD23F… on, in the product's own order. */
export const HOME_PALETTES: readonly (readonly string[])[] = [
  ...SHOWCASE_PALETTES.slice(4),
  ...SHOWCASE_PALETTES.slice(0, 4),
];

// Large text, the headline words, needs 3:1 against what is behind it.
const LARGE_TEXT = 3;

/** The home's print color on a background: ink #08060C or white. Used by / and /palette. */
export function textOn(background: string): HomeText {
  return readableTextColor(background, HOME_INK, HOME_WHITE);
}

/**
 * Whether the next sheet may reach over the headline word on sheet `k`: only when the word still reads
 * at 3:1 on the color between the two. The last sheet has no next one.
 */
export function wordMayBeCovered(palette: readonly string[], k: number): boolean {
  const next = palette[k + 1];
  if (next === undefined) return false;
  const mid = midpointColor(palette[k] ?? "", next);
  return contrastRatio(textOn(normalizeHex(palette[k] ?? "")), mid) >= LARGE_TEXT;
}

/**
 * The colors a letter of the word on sheet `k` may take under the pointer: other than its rest color and its sheet,
 * readable at 3:1 on the sheet and, where the next sheet may cover the word, on the color between.
 * The current palette comes first, then the other showcase colors, then the other ink.
 */
export function letterColors(palette: readonly string[], k: number): string[] {
  const sheet = normalizeHex(palette[k] ?? "");
  const rest = textOn(sheet);
  const behind = wordMayBeCovered(palette, k) ? [sheet, midpointColor(sheet, palette[k + 1] ?? "")] : [sheet];
  const pool = [...palette, ...SHOWCASE_PALETTES.flat(), rest === HOME_INK ? HOME_WHITE : HOME_INK].map(normalizeHex);
  return [...new Set(pool)].filter(
    (color) =>
      color !== rest && color !== sheet && behind.every((under) => contrastRatio(color, under) >= LARGE_TEXT),
  );
}

export type HomeView = {
  /** 0 to 7, wrapped. */
  index: number;
  /** "n/8". */
  count: string;
  palette: string[];
  sheets: { hex: string; text: HomeText; letters: string[] }[];
  /** The color between sheet k and sheet k + 1, as /palette inserts it. */
  overlaps: { hex: string; text: HomeText }[];
};

/** Everything the home page prints for palette `index`. */
export function homeView(index: number): HomeView {
  const total = HOME_PALETTES.length;
  const wrapped = ((index % total) + total) % total;
  const palette = (HOME_PALETTES[wrapped] ?? []).map(normalizeHex);
  return {
    index: wrapped,
    count: `${wrapped + 1}/${total}`,
    palette,
    sheets: palette.map((hex, k) => ({ hex, text: textOn(hex), letters: letterColors(palette, k) })),
    overlaps: palette.slice(1).map((next, k) => {
      const hex = midpointColor(palette[k] ?? "", next);
      return { hex, text: textOn(hex) };
    }),
  };
}
