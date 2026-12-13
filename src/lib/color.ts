/** Text colors used on top of any palette color. */
export const INK = "#14181C";
export const PAPER = "#F4F6F8";

const HEX = /^#?([0-9a-f]{6})$/i;

/** Returns the color as "#RRGGBB" in upper case, or throws on anything else. */
export function normalizeHex(input: string): string {
  const digits = HEX.exec(input.trim())?.[1];
  if (!digits) {
    throw new Error(`Not a 6-digit hex color: "${input}"`);
  }
  return `#${digits.toUpperCase()}`;
}

/** The 8-bit sRGB channels of a color: red, green, blue. Throws as normalizeHex does. */
export function rgbChannels(hex: string): [number, number, number] {
  const h = normalizeHex(hex);
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.2 relative luminance, from 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = rgbChannels(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.2 contrast ratio between two colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** The text color, INK or PAPER unless another dark and light pair is given, that reads best on the background. */
export function readableTextColor(background: string): typeof INK | typeof PAPER;
export function readableTextColor<T extends string>(background: string, dark: T, light: T): T;
export function readableTextColor(background: string, dark: string = INK, light: string = PAPER): string {
  return contrastRatio(background, dark) >= contrastRatio(background, light) ? dark : light;
}

/** The colors, normalized and in order, that reach `minRatio` against the background. */
export function colorsWithContrast(colors: readonly string[], background: string, minRatio: number): string[] {
  return colors.map(normalizeHex).filter((color) => contrastRatio(color, background) >= minRatio);
}

/** The color halfway between two others, averaging each 8-bit sRGB channel (halves round up). */
export function midpointColor(a: string, b: string): string {
  const [r1, g1, b1] = rgbChannels(a);
  const [r2, g2, b2] = rgbChannels(b);
  const mid = [r1 + r2, g1 + g2, b1 + b2].map((sum) => Math.round(sum / 2).toString(16).padStart(2, "0"));
  return normalizeHex(mid.join(""));
}
