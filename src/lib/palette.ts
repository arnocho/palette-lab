import { midpointColor } from "@/lib/color";

/** The palette shown before any generation exists. Five colors, left to right. */
export const SAMPLE_PALETTE = ["#243B4A", "#47726A", "#D9C27E", "#E98A5B", "#B8D4E3"] as const;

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
  if (!Number.isInteger(index) || index < 0 || index > colors.length - 1) {
    throw new Error(`No band at index ${index}`);
  }
  return colors.filter((_, i) => i !== index);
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
