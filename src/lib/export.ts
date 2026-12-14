import { normalizeHex, rgbChannels } from "@/lib/color";
import { SHADE_STEPS, shadeScale } from "@/lib/shades";

type Token = { path: string[]; hex: string };

// Every token's name, as path segments, with its "#RRGGBB", in band order: ["1"], ["2"], … for single colors, or
// ["1", "50"] … ["1", "950"], ["2", "50"], … with shades. The one place the formats take their names from.
function paletteTokens(colors: readonly string[], shades: boolean): Token[] {
  return colors.flatMap((color, i) => {
    const n = String(i + 1);
    if (!shades) return [{ path: [n], hex: normalizeHex(color) }];
    return shadeScale(color).map((hex, s) => ({ path: [n, String(SHADE_STEPS[s])], hex }));
  });
}

// A CSS custom property block, one `--<prefix><path joined by ->` per token.
function cssBlock(selector: string, prefix: string, tokens: readonly Token[]): string {
  const lines = tokens.map(({ path, hex }) => `  --${prefix}${path.join("-")}: ${hex};\n`);
  return `${selector} {\n${lines.join("")}}\n`;
}

/**
 * The palette as CSS variables `--palette-1`, `--palette-2`, … in a `:root` block, or with shades
 * `--palette-1-50` to `--palette-1-950`, …. Throws on an invalid color.
 */
export function toCssVariables(colors: readonly string[], shades = false): string {
  return cssBlock(":root", "palette-", paletteTokens(colors, shades));
}

/**
 * The palette as Tailwind v4 theme colors `--color-palette-1`, … in an `@theme` block, or with shades
 * `--color-palette-1-50`, …. Throws on an invalid color.
 */
export function toTailwindTheme(colors: readonly string[], shades = false): string {
  return cssBlock("@theme", "color-palette-", paletteTokens(colors, shades));
}

/**
 * The palette as Design Tokens (format 2025.10) color tokens under `palette`, keyed "1", "2", …, or with shades a
 * group per color keyed "50" to "950". Throws on an invalid color.
 */
export function toJsonTokens(colors: readonly string[], shades = false): string {
  const palette: Record<string, unknown> = {};
  for (const { path, hex } of paletteTokens(colors, shades)) {
    const components = rgbChannels(hex).map((c) => Math.round((c / 255) * 10000) / 10000);
    const token = { $type: "color", $value: { colorSpace: "srgb", components, hex } };
    // Integer-like keys keep numeric order in a JS object, so "10" follows "9" and "950" follows "900". Every group
    // on the way is one this loop made, so it is a plain record.
    let group = palette;
    path.forEach((key, depth) => {
      if (depth === path.length - 1) group[key] = token;
      else group = (group[key] ??= {}) as Record<string, unknown>;
    });
  }
  return `${JSON.stringify({ palette }, null, 2)}\n`;
}

/**
 * The palette as Sass variables `$palette-1`, `$palette-2`, …, one per line, or with shades `$palette-1-50` to
 * `$palette-1-950`, …. Throws on an invalid color.
 */
export function toScss(colors: readonly string[], shades = false): string {
  return paletteTokens(colors, shades)
    .map(({ path, hex }) => `$palette-${path.join("-")}: ${hex};\n`)
    .join("");
}

/**
 * The palette as Less variables `@palette-1`, `@palette-2`, …, one per line, or with shades `@palette-1-50` to
 * `@palette-1-950`, …. Throws on an invalid color.
 */
export function toLess(colors: readonly string[], shades = false): string {
  return paletteTokens(colors, shades)
    .map(({ path, hex }) => `@palette-${path.join("-")}: ${hex};\n`)
    .join("");
}

/**
 * The palette as its hex codes `#RRGGBB`, one per line, or with shades each color's eleven, 50 to 950. Throws on an
 * invalid color.
 */
export function toHexList(colors: readonly string[], shades = false): string {
  return paletteTokens(colors, shades)
    .map(({ hex }) => `${hex}\n`)
    .join("");
}

/**
 * The palette as a JSON array of its "#RRGGBB" codes in band order, or with shades each color's eleven, 50 to 950,
 * in one flat array. Throws on an invalid color.
 */
export function toJsonArray(colors: readonly string[], shades = false): string {
  return `${JSON.stringify(paletteTokens(colors, shades).map(({ hex }) => hex), null, 2)}\n`;
}

/** The export formats, in the order the export view offers them, each with the name a person sees. */
export const EXPORT_FORMATS = [
  { label: "CSS variables", format: toCssVariables },
  { label: "Tailwind theme", format: toTailwindTheme },
  { label: "JSON tokens", format: toJsonTokens },
  { label: "SCSS", format: toScss },
  { label: "Less", format: toLess },
  { label: "Hex list", format: toHexList },
  { label: "Array", format: toJsonArray },
] as const;
