import { describe, expect, it } from "vitest";
import { canInsert, insertMidpoint, MAX_BANDS, SAMPLE_PALETTE } from "./palette";

describe("insertMidpoint", () => {
  it("puts the midpoint between the two neighbors and leaves the input alone", () => {
    const input = ["#000000", "#FFFFFF", "#FF0000"];
    expect(insertMidpoint(input, 0)).toEqual(["#000000", "#808080", "#FFFFFF", "#FF0000"]);
    expect(insertMidpoint(input, 1)).toEqual(["#000000", "#FFFFFF", "#FF8080", "#FF0000"]);
    expect(input).toEqual(["#000000", "#FFFFFF", "#FF0000"]);
  });

  it("grows the palette by one", () => {
    expect(insertMidpoint(SAMPLE_PALETTE, 2)).toHaveLength(SAMPLE_PALETTE.length + 1);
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
