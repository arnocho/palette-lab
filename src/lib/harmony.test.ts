import { describe, expect, it, vi } from "vitest";
import { hexToOklch } from "./color";
import { generateNewPalette, generatePalette } from "./harmony";
import { MAX_BANDS, MIN_BANDS, SAMPLE_PALETTE } from "./palette";

const COUNTS = Array.from({ length: MAX_BANDS - MIN_BANDS + 1 }, (_, i) => MIN_BANDS + i);
const SEEDS = Array.from({ length: 200 }, (_, i) => i);

// The issue's limits, written out here so the test checks the rule and not the code against itself.
const SCHEMES = [
  { centers: [0], spread: 40 },
  { centers: [0, 180], spread: 15 },
  { centers: [0, 120, 240], spread: 15 },
];
const TOLERANCE = 5;

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

function followsAScheme(hues: number[]): boolean {
  return SCHEMES.some(({ centers, spread }) =>
    Array.from({ length: 720 }, (_, i) => i / 2).some((base) =>
      hues.every((h) => Math.min(...centers.map((center) => hueDistance(h, base + center))) <= spread + TOLERANCE),
    ),
  );
}

describe("generatePalette", () => {
  it("returns that many different #RRGGBB codes for every count from 2 to 10", () => {
    for (const count of COUNTS) {
      for (const seed of [0, 1, 7, 12345]) {
        const palette = generatePalette(count, seed);
        expect(palette).toHaveLength(count);
        for (const color of palette) {
          expect(color).toMatch(/^#[0-9A-F]{6}$/);
        }
        expect(new Set(palette).size).toBe(count);
      }
    }
  });

  it("throws on a count outside 2 to 10", () => {
    for (const count of [-1, 0, 1, 11, 2.5, NaN]) {
      expect(() => generatePalette(count, 1)).toThrow("2 to 10");
    }
  });

  it("gives the same palette for the same seed and varies across seeds", () => {
    expect(generatePalette(5, 42)).toEqual(generatePalette(5, 42));
    const palettes = new Set(Array.from({ length: 20 }, (_, i) => generatePalette(5, i + 1).join()));
    expect(palettes.size).toBeGreaterThanOrEqual(15);
  });

  it("spaces lightness evenly from 0.30 to 0.90 and keeps chroma at 0.16 or under", () => {
    for (const count of COUNTS) {
      for (const seed of SEEDS) {
        const colors = generatePalette(count, seed).map(hexToOklch);
        const lightnesses = colors.map(({ l }) => l).sort((a, b) => a - b);
        lightnesses.forEach((l, i) => {
          expect(Math.abs(l - (0.3 + (0.6 * i) / (count - 1)))).toBeLessThanOrEqual(0.01);
        });
        for (const { c } of colors) {
          expect(c).toBeLessThanOrEqual(0.16);
        }
      }
    }
  });

  it("puts every colored hue within one scheme over two hundred seeds", () => {
    for (const count of COUNTS) {
      for (const seed of SEEDS) {
        const hues = generatePalette(count, seed)
          .map(hexToOklch)
          .filter(({ c }) => c >= 0.04)
          .map(({ h }) => h);
        expect(followsAScheme(hues), `count ${count}, seed ${seed}`).toBe(true);
      }
    }
  });
});

/** A seed source that hands out the given seeds in order. */
function seeds(...values: number[]): () => number {
  let i = 0;
  return () => values[i++] ?? i;
}

describe("generateNewPalette", () => {
  it("draws again when the next seed gives the palette on screen", () => {
    expect(generateNewPalette(generatePalette(5, 7), seeds(7, 8))).toEqual(generatePalette(5, 8));
  });

  it("ignores letter case when it compares with the palette on screen", () => {
    const current = generatePalette(5, 7).map((color) => color.toLowerCase());
    expect(generateNewPalette(current, seeds(7, 8))).toEqual(generatePalette(5, 8));
  });

  it("keeps the number of colors for every count from 2 to 10", () => {
    for (const count of COUNTS) {
      expect(generateNewPalette(generatePalette(count, 1), seeds(2, 3))).toHaveLength(count);
    }
  });

  it("keeps each locked color in its place and gives each unlocked band the new palette's color", () => {
    const expected = generatePalette(5, 9);
    expected[0] = SAMPLE_PALETTE[0];
    expected[2] = SAMPLE_PALETTE[2];
    expect(generateNewPalette(SAMPLE_PALETTE, seeds(9), [true, false, true, false, false])).toEqual(expected);
  });

  it("returns null when every color is locked, drawing no seed", () => {
    const nextSeed = vi.fn(() => 1);
    expect(generateNewPalette(SAMPLE_PALETTE, nextSeed, [true, true, true, true, true])).toBeNull();
    expect(nextSeed).not.toHaveBeenCalled();
  });

  it("draws again when the kept and new colors give the palette on screen", () => {
    const current = generatePalette(5, 7);
    const expected = generatePalette(5, 8);
    expected[0] = current[0] ?? "";
    expected[1] = current[1] ?? "";
    expect(generateNewPalette(current, seeds(7, 8), [true, true, false, false, false])).toEqual(expected);
  });
});
