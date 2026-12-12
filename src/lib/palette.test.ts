import { describe, expect, it } from "vitest";
import { colorsWithContrast, INK, normalizeHex } from "./color";
import {
  canInsert,
  canRemove,
  insertMidpoint,
  MAX_BANDS,
  MIN_BANDS,
  removeAt,
  SAMPLE_PALETTE,
  SHOWCASE_PALETTES,
} from "./palette";

describe("insertMidpoint", () => {
  it("puts the midpoint between the two neighbors and leaves the input alone", () => {
    const input = ["#000000", "#FFFFFF", "#FF0000"];
    expect(insertMidpoint(input, 0)).toEqual(["#000000", "#808080", "#FFFFFF", "#FF0000"]);
    expect(insertMidpoint(input, 1)).toEqual(["#000000", "#FFFFFF", "#FF8080", "#FF0000"]);
    expect(input).toEqual(["#000000", "#FFFFFF", "#FF0000"]);
  });

  it("throws at the cap", () => {
    const full = Array.from({ length: MAX_BANDS }, () => "#000000");
    expect(() => insertMidpoint(full, 0)).toThrow();
  });

  it("throws on a seam that does not exist", () => {
    expect(() => insertMidpoint(SAMPLE_PALETTE, -1)).toThrow();
    expect(() => insertMidpoint(SAMPLE_PALETTE, SAMPLE_PALETTE.length - 1)).toThrow();
    expect(() => insertMidpoint(SAMPLE_PALETTE, 0.5)).toThrow();
  });
});

describe("canInsert", () => {
  it("is true below the cap and false at it", () => {
    expect(canInsert(new Array(MAX_BANDS - 1).fill("#000000"))).toBe(true);
    expect(canInsert(new Array(MAX_BANDS).fill("#000000"))).toBe(false);
  });
});

describe("removeAt", () => {
  it("removes the first, middle and last band and leaves the input alone", () => {
    const input = ["#000000", "#808080", "#FFFFFF", "#FF0000"];
    expect(removeAt(input, 0)).toEqual(["#808080", "#FFFFFF", "#FF0000"]);
    expect(removeAt(input, 1)).toEqual(["#000000", "#FFFFFF", "#FF0000"]);
    expect(removeAt(input, 3)).toEqual(["#000000", "#808080", "#FFFFFF"]);
    expect(input).toEqual(["#000000", "#808080", "#FFFFFF", "#FF0000"]);
  });

  it("throws at the minimum", () => {
    expect(() => removeAt(["#000000", "#FFFFFF"], 0)).toThrow(`at least ${MIN_BANDS}`);
  });

  it("throws on an index with no band", () => {
    const input = ["#000000", "#808080", "#FFFFFF"];
    expect(() => removeAt(input, -1)).toThrow("No band at index -1");
    expect(() => removeAt(input, 3)).toThrow("No band at index 3");
    expect(() => removeAt(input, 0.5)).toThrow("No band at index 0.5");
  });
});

describe("canRemove", () => {
  it("is false at MIN_BANDS and true above it", () => {
    expect(canRemove(Array(MIN_BANDS).fill("#000000"))).toBe(false);
    expect(canRemove(Array(MIN_BANDS + 1).fill("#000000"))).toBe(true);
  });
});

describe("SHOWCASE_PALETTES", () => {
  it("holds eight palettes of five valid colors, the sample palette first", () => {
    expect(SHOWCASE_PALETTES).toHaveLength(8);
    expect(SHOWCASE_PALETTES[0]).toBe(SAMPLE_PALETTE);
    for (const palette of SHOWCASE_PALETTES) {
      expect(palette).toHaveLength(5);
      for (const color of palette) {
        expect(() => normalizeHex(color)).not.toThrow();
      }
    }
  });

  it("gives the home headline at least eight colors that reach 3:1 on ink", () => {
    expect(colorsWithContrast(SHOWCASE_PALETTES.flat(), INK, 3).length).toBeGreaterThanOrEqual(8);
  });
});
