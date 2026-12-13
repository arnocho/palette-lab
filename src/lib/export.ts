import { normalizeHex, rgbChannels } from "@/lib/color";

// A CSS custom property block, one `--<prefix><n>` per color in band order.
function cssBlock(selector: string, prefix: string, colors: readonly string[]): string {
  const lines = colors.map((color, i) => `  --${prefix}${i + 1}: ${normalizeHex(color)};\n`);
  return `${selector} {\n${lines.join("")}}\n`;
}

/** The palette as CSS variables `--palette-1`, `--palette-2`, … in a `:root` block. Throws on an invalid color. */
export function toCssVariables(colors: readonly string[]): string {
  return cssBlock(":root", "palette-", colors);
}

/** The palette as Tailwind v4 theme colors `--color-palette-1`, … in an `@theme` block. Throws on an invalid color. */
export function toTailwindTheme(colors: readonly string[]): string {
  return cssBlock("@theme", "color-palette-", colors);
}

/** The palette as Design Tokens (format 2025.10) color tokens under `palette`, keyed "1", "2", …. Throws on an invalid color. */
export function toJsonTokens(colors: readonly string[]): string {
  const palette: Record<string, unknown> = {};
  colors.forEach((color, i) => {
    const hex = normalizeHex(color);
    const components = rgbChannels(hex).map((c) => Math.round((c / 255) * 10000) / 10000);
    palette[String(i + 1)] = { $type: "color", $value: { colorSpace: "srgb", components, hex } };
  });
  return `${JSON.stringify({ palette }, null, 2)}\n`;
}

/** The export formats, in the order the export view offers them, each with the name a person sees. */
export const EXPORT_FORMATS = [
  { label: "CSS variables", format: toCssVariables },
  { label: "Tailwind theme", format: toTailwindTheme },
  { label: "JSON tokens", format: toJsonTokens },
] as const;
