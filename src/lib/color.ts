/** Text colors used on top of any palette color. */
export const INK = "#14181C";
export const PAPER = "#F4F6F8";

const HEX = /^#?([0-9a-f]{6})$/i;

/** The color as "#RRGGBB" in upper case, from six hex digits with or without "#" and spaces around; null for anything else. */
export function parseHex(input: string): string | null {
  const digits = HEX.exec(input.trim())?.[1];
  return digits ? `#${digits.toUpperCase()}` : null;
}

/** Returns the color as parseHex reads it, or throws on anything else. */
export function normalizeHex(input: string): string {
  const hex = parseHex(input);
  if (!hex) {
    throw new Error(`Not a 6-digit hex color: "${input}"`);
  }
  return hex;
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

/** A color in OKLCH: lightness from 0 to 1, chroma from 0, hue in degrees from 0 to 360. */
export type Oklch = { l: number; c: number; h: number };

function encode(linear: number): number {
  return linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
}

function wrapHue(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

// Coefficients from Björn Ottosson, https://bottosson.github.io/posts/oklab/
function linearToOklab(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear(lightness: number, a: number, b: number): [number, number, number] {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** The color in OKLCH. A chroma under 0.0001 is a gray, returned as chroma 0 and hue 0. */
export function hexToOklch(hex: string): Oklch {
  const h = normalizeHex(hex).slice(1);
  const [l, a, b] = linearToOklab(
    channel(parseInt(h.slice(0, 2), 16)),
    channel(parseInt(h.slice(2, 4), 16)),
    channel(parseInt(h.slice(4, 6), 16)),
  );
  const c = Math.hypot(a, b);
  if (c < 0.0001) {
    return { l, c: 0, h: 0 };
  }
  return { l, c, h: wrapHue((Math.atan2(b, a) * 180) / Math.PI) };
}

/** The color as "#RRGGBB". A color outside sRGB keeps its lightness and hue and loses chroma until it fits. */
export function oklchToHex({ l, c, h }: Oklch): string {
  const lightness = Math.min(Math.max(l, 0), 1);
  const angle = (wrapHue(h) * Math.PI) / 180;
  const rgbAt = (chroma: number) => oklabToLinear(lightness, chroma * Math.cos(angle), chroma * Math.sin(angle));
  const fits = (rgb: number[]) => rgb.every((value) => value >= 0 && value <= 1);
  let chroma = Math.max(c, 0);
  if (!fits(rgbAt(chroma))) {
    let lo = 0;
    let hi = chroma;
    while (hi - lo > 1e-6) {
      const mid = (lo + hi) / 2;
      if (fits(rgbAt(mid))) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    chroma = lo;
  }
  const digits = rgbAt(chroma).map((linear) => {
    const value = Math.round(encode(Math.min(Math.max(linear, 0), 1)) * 255);
    return value.toString(16).padStart(2, "0");
  });
  return normalizeHex(digits.join(""));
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
