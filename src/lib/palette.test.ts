import { describe, expect, it } from "vitest";
import { colorsWithContrast, INK, normalizeHex } from "./color";
import {
  canInsert,
  canRemove,
  insertMidpoint,
  isSamplePalette,
  MAX_BANDS,
  MIN_BANDS,
  paletteAddress,
  paletteFromSearchParams,
  paletteQuery,
  removeAt,
  SAMPLE_PALETTE,
  samePaletteState,
  setAt,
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

describe("setAt", () => {
  it("sets one band and leaves the input alone", () => {
    const input = ["#000000", "#FFFFFF"];
    expect(setAt(input, 1, "#47726A")).toEqual(["#000000", "#47726A"]);
    expect(input).toEqual(["#000000", "#FFFFFF"]);
  });

  it("throws on an index with no band", () => {
    const input = ["#000000", "#FFFFFF"];
    expect(() => setAt(input, -1, "#47726A")).toThrow("No band at index -1");
    expect(() => setAt(input, 2, "#47726A")).toThrow("No band at index 2");
    expect(() => setAt(input, 0.5, "#47726A")).toThrow("No band at index 0.5");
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

describe("paletteFromSearchParams", () => {
  it("gives the sample palette when there is no colors parameter", () => {
    expect(paletteFromSearchParams({})).toBe(SAMPLE_PALETTE);
  });

  it("reads the colors in band order, in upper case", () => {
    expect(paletteFromSearchParams({ colors: "FF0000-00FF00-0000FF" })).toEqual(["#FF0000", "#00FF00", "#0000FF"]);
    expect(paletteFromSearchParams({ colors: "ff0000-00ff00" })).toEqual(["#FF0000", "#00FF00"]);
  });

  it("accepts MAX_BANDS colors", () => {
    const colors = Array(MAX_BANDS).fill("abcdef").join("-");
    expect(paletteFromSearchParams({ colors })).toEqual(Array(MAX_BANDS).fill("#ABCDEF"));
  });

  it.each([
    ["one color", "FF0000"],
    ["eleven colors", Array(MAX_BANDS + 1).fill("FF0000").join("-")],
    ["five digits", "FF000-00FF00"],
    ["a non-hex digit", "GG0000-00FF00"],
    ["a hash", "#FF0000-00FF00"],
    ["a trailing hyphen", "FF0000-00FF00-"],
    ["an empty part", "FF0000--00FF00"],
    ["an empty value", ""],
    ["a leading space", " FF0000-00FF00"],
  ])("gives the sample palette for %s", (_, colors) => {
    expect(paletteFromSearchParams({ colors })).toBe(SAMPLE_PALETTE);
  });

  it("reads only the first colors parameter", () => {
    expect(paletteFromSearchParams({ colors: ["ff0000-00ff00", "zzz"] })).toEqual(["#FF0000", "#00FF00"]);
    expect(paletteFromSearchParams({ colors: ["zzz", "ff0000-00ff00"] })).toBe(SAMPLE_PALETTE);
  });
});

describe("isSamplePalette", () => {
  it("is true for the sample palette in any case", () => {
    expect(isSamplePalette(SAMPLE_PALETTE)).toBe(true);
    expect(isSamplePalette(SAMPLE_PALETTE.map((c) => c.toLowerCase()))).toBe(true);
  });

  it("is false once a band is removed or moved", () => {
    expect(isSamplePalette(SAMPLE_PALETTE.slice(1))).toBe(false);
    expect(isSamplePalette([...SAMPLE_PALETTE].reverse())).toBe(false);
  });
});

describe("paletteQuery", () => {
  it("is empty for the sample palette", () => {
    expect(paletteQuery(SAMPLE_PALETTE)).toBe("");
    expect(paletteQuery(SAMPLE_PALETTE.map((c) => c.toLowerCase()))).toBe("");
  });

  it("spells out any other palette in upper case", () => {
    expect(paletteQuery(["#ff0000", "#00ff00"])).toBe("?colors=FF0000-00FF00");
  });
});

describe("paletteAddress", () => {
  it("is /palette for the sample palette", () => {
    expect(paletteAddress(SAMPLE_PALETTE)).toBe("/palette");
    expect(paletteAddress(SAMPLE_PALETTE.map((c) => c.toLowerCase()))).toBe("/palette");
  });

  it("spells out any other palette in upper case", () => {
    expect(paletteAddress(["#ff0000", "#00ff00"])).toBe("/palette?colors=FF0000-00FF00");
  });
});

describe("samePaletteState", () => {
  const state = { colors: ["#FF0000", "#00FF00"], locked: [false, true] };

  it("is true for the same colors, in any letter case, and the same locks", () => {
    expect(samePaletteState(state, { colors: ["#FF0000", "#00FF00"], locked: [false, true] })).toBe(true);
    expect(samePaletteState(state, { colors: ["#ff0000", "#00ff00"], locked: [false, true] })).toBe(true);
  });

  it.each([
    ["a color", { colors: ["#FF0000", "#0000FF"], locked: [false, true] }],
    ["the order", { colors: ["#00FF00", "#FF0000"], locked: [false, true] }],
    ["a lock", { colors: ["#FF0000", "#00FF00"], locked: [false, false] }],
    ["the length", { colors: ["#FF0000", "#00FF00", "#0000FF"], locked: [false, true, false] }],
  ])("is false when %s differs", (_, other) => {
    expect(samePaletteState(state, other)).toBe(false);
  });
});
