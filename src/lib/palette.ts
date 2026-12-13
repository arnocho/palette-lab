import { midpointColor, normalizeHex } from "@/lib/color";

/** The palette shown before any generation exists. Five colors, left to right. */
export const SAMPLE_PALETTE = ["#243B4A", "#47726A", "#D9C27E", "#E98A5B", "#B8D4E3"] as const;

/** Whether the palette is the sample palette, band for band, in any letter case. */
export function isSamplePalette(colors: readonly string[]): boolean {
  return colors.length === SAMPLE_PALETTE.length && colors.every((c, i) => normalizeHex(c) === SAMPLE_PALETTE[i]);
}

const ADDRESS_PARAM = "colors";
const ADDRESS_SEPARATOR = "-";
// Stricter than normalizeHex, which also takes "#" and spaces: an address spells each color one way only.
const ADDRESS_COLOR = /^[0-9a-f]{6}$/i;

/** The palette an address asks for: the first `colors` value, 2 to 10 six-digit hex codes joined by hyphens. Anything else gives the sample palette. */
export function paletteFromSearchParams(params: Record<string, string | string[] | undefined>): readonly string[] {
  const raw = params[ADDRESS_PARAM];
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parts = value?.split(ADDRESS_SEPARATOR) ?? [];
  if (parts.length < MIN_BANDS || parts.length > MAX_BANDS || !parts.every((part) => ADDRESS_COLOR.test(part))) {
    return SAMPLE_PALETTE;
  }
  return parts.map(normalizeHex);
}

/** The query that carries a palette in an address: empty for the sample, `?colors=...` in upper case otherwise. */
export function paletteQuery(colors: readonly string[]): string {
  if (isSamplePalette(colors)) {
    return "";
  }
  const value = colors.map((c) => normalizeHex(c).slice(1)).join(ADDRESS_SEPARATOR);
  return `?${ADDRESS_PARAM}=${value}`;
}

/** The one address of a palette: `/palette` for the sample, `/palette?colors=...` in upper case otherwise. */
export function paletteAddress(colors: readonly string[]): string {
  return `/palette${paletteQuery(colors)}`;
}

/** The product's eight showcase palettes, the sample palette first. Five colors each, from warm to cool, muted to bright. */
export const SHOWCASE_PALETTES: readonly (readonly string[])[] = [
  SAMPLE_PALETTE,
  ["#1F2F6B", "#3E5FD9", "#7FB2F0", "#F2E86D", "#F36B4E"],
  ["#F7C4C0", "#EE6C6C", "#B3264B", "#5B1240", "#FFB347"],
  ["#0F4C45", "#1F9E89", "#8FD9B6", "#F4F0C8", "#E8505B"],
  ["#FFD23F", "#FF7A1A", "#E83F6F", "#7B2CBF", "#2EC4B6"],
  ["#E9DFCB", "#C9B79C", "#8C7B6B", "#4F5D75", "#2D3142"],
  ["#D4F25A", "#6BD49A", "#2E7D7A", "#173F4F", "#F2A2C0"],
  ["#3D1F4A", "#8E3B7A", "#E06C9F", "#F9B4C6", "#FFF1D6"],
];

/** The most bands a palette holds. */
export const MAX_BANDS = 10;

/** Whether the palette has room for one more band. */
export function canInsert(colors: readonly string[]): boolean {
  return colors.length < MAX_BANDS;
}

/** The fewest bands a palette holds. */
export const MIN_BANDS = 2;

/** Whether the palette can lose a band and still hold MIN_BANDS. */
export function canRemove(colors: readonly string[]): boolean {
  return colors.length > MIN_BANDS;
}

/** A new palette without band `index`. */
export function removeAt(colors: readonly string[], index: number): string[] {
  if (!canRemove(colors)) {
    throw new Error(`A palette holds at least ${MIN_BANDS} colors`);
  }
  checkBand(colors, index);
  return colors.filter((_, i) => i !== index);
}

/** A new palette with band `index` set to `hex`, a color as parseHex gives it. */
export function setAt(colors: readonly string[], index: number, hex: string): string[] {
  checkBand(colors, index);
  return colors.map((color, i) => (i === index ? hex : color));
}

function checkBand(colors: readonly string[], index: number) {
  if (!Number.isInteger(index) || index < 0 || index > colors.length - 1) {
    throw new Error(`No band at index ${index}`);
  }
}

/** A new palette with the midpoint of bands `index` and `index + 1` inserted between them. */
export function insertMidpoint(colors: readonly string[], index: number): string[] {
  if (!canInsert(colors)) {
    throw new Error(`A palette holds at most ${MAX_BANDS} colors`);
  }
  if (!Number.isInteger(index) || index < 0 || index > colors.length - 2) {
    throw new Error(`No seam at index ${index}`);
  }
  const [left = "", right = ""] = colors.slice(index, index + 2);
  const next = [...colors];
  next.splice(index + 1, 0, midpointColor(left, right));
  return next;
}

/** A palette on screen with which of its bands are locked, by position. */
export type PaletteState = { colors: readonly string[]; locked: readonly boolean[] };

/** Whether two palette states show the same thing: the same colors in any letter case, in order, with the same locks. */
export function samePaletteState(a: PaletteState, b: PaletteState): boolean {
  return (
    a.colors.length === b.colors.length &&
    a.locked.length === b.locked.length &&
    a.colors.every((c, i) => normalizeHex(c) === normalizeHex(b.colors[i] ?? "")) &&
    a.locked.every((l, i) => l === b.locked[i])
  );
}
