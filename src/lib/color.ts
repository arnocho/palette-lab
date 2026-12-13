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

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.2 relative luminance, from 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const h = normalizeHex(hex).slice(1);
  const r = channel(parseInt(h.slice(0, 2), 16));
  const g = channel(parseInt(h.slice(2, 4), 16));
  const b = channel(parseInt(h.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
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
  const x = normalizeHex(a).slice(1);
  const y = normalizeHex(b).slice(1);
  const mid = [0, 2, 4].map((i) => {
    const value = Math.round((parseInt(x.slice(i, i + 2), 16) + parseInt(y.slice(i, i + 2), 16)) / 2);
    return value.toString(16).padStart(2, "0");
  });
  return normalizeHex(mid.join(""));
}
