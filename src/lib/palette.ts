import { midpointColor } from "@/lib/color";

/** The palette shown before any generation exists. Five colors, left to right. */
export const SAMPLE_PALETTE = ["#243B4A", "#47726A", "#D9C27E", "#E98A5B", "#B8D4E3"] as const;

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
