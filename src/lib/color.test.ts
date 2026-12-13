import { describe, expect, it } from "vitest";
import {
  colorsWithContrast,
  contrastRatio,
  INK,
  midpointColor,
  normalizeHex,
  PAPER,
  readableTextColor,
  relativeLuminance,
  rgbChannels,
} from "./color";

describe("normalizeHex", () => {
  it("adds the hash and upper-cases", () => {
    expect(normalizeHex("243b4a")).toBe("#243B4A");
    expect(normalizeHex(" #b8d4e3 ")).toBe("#B8D4E3");
  });

  it("rejects anything that is not six hex digits", () => {
    expect(() => normalizeHex("#fff")).toThrow();
    expect(() => normalizeHex("#12345G")).toThrow();
    expect(() => normalizeHex("")).toThrow();
  });
});

describe("rgbChannels", () => {
  it("returns red, green and blue from 0 to 255", () => {
    expect(rgbChannels("#243b4a")).toEqual([36, 59, 74]);
    expect(rgbChannels("FF0080")).toEqual([255, 0, 128]);
  });

  it("rejects an invalid color", () => {
    expect(() => rgbChannels("abc")).toThrow();
  });
});

describe("relativeLuminance", () => {
  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBe(1);
  });
});

describe("contrastRatio", () => {
  it("is 21 between black and white, in either order", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#FFFFFF", "#000000")).toBe(21);
  });

  it("is 1 for the same color", () => {
    expect(contrastRatio("#47726A", "#47726A")).toBe(1);
  });

  it("matches published reference values", () => {
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#595959", "#FFFFFF")).toBeCloseTo(7.0, 1);
  });
});

describe("readableTextColor", () => {
  it("picks light text on dark colors and dark text on light colors", () => {
    expect(readableTextColor("#243B4A")).toBe(PAPER);
    expect(readableTextColor("#D9C27E")).toBe(INK);
  });

  it("reaches 4.5:1 on every color of the sample palette", () => {
    for (const color of ["#243B4A", "#47726A", "#D9C27E", "#E98A5B", "#B8D4E3"]) {
      expect(contrastRatio(color, readableTextColor(color))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("reaches 3:1, the large-text floor, on any color", () => {
    const steps = Array.from({ length: 16 }, (_, i) => (i * 17).toString(16).padStart(2, "0"));
    let worst = Infinity;
    for (const r of steps) {
      for (const g of steps) {
        for (const b of steps) {
          const color = `#${r}${g}${b}`;
          worst = Math.min(worst, contrastRatio(color, readableTextColor(color)));
        }
      }
    }
    expect(worst).toBeGreaterThanOrEqual(3);
    // Documented in DESIGN.md: the worst case is about 4.06:1.
    expect(worst).toBeGreaterThan(4);
  });

  it("returns one of the two text colors", () => {
    expect([INK, PAPER]).toContain(readableTextColor("#808080"));
  });

  it("picks the better of a given pair", () => {
    expect(readableTextColor("#7B2CBF", "#08060C", "#FFFFFF")).toBe("#FFFFFF");
    expect(readableTextColor("#FFD23F", "#08060C", "#FFFFFF")).toBe("#08060C");
  });
});

describe("midpointColor", () => {
  it("averages each channel", () => {
    expect(midpointColor("#000000", "#FFFFFF")).toBe("#808080");
    expect(midpointColor("#243B4A", "#47726A")).toBe("#36575A");
  });

  it("returns the color itself for two equal colors", () => {
    expect(midpointColor("#D9C27E", "#d9c27e")).toBe("#D9C27E");
  });

  it("does not depend on order and accepts input without a hash", () => {
    expect(midpointColor("243b4a", "#47726A")).toBe(midpointColor("#47726A", "243b4a"));
  });

  it("rejects an invalid color", () => {
    expect(() => midpointColor("#fff", "#000000")).toThrow();
  });
});

describe("colorsWithContrast", () => {
  it("keeps, in order and normalized, only the colors that reach the ratio on the background", () => {
    expect(colorsWithContrast(["#243B4A", "d9c27e", "#1E2A33", "#B8D4E3"], INK, 3)).toEqual([
      "#D9C27E",
      "#B8D4E3",
    ]);
  });

  it("returns nothing for nothing", () => {
    expect(colorsWithContrast([], INK, 3)).toEqual([]);
  });

  it("rejects an invalid color", () => {
    expect(() => colorsWithContrast(["#fff"], INK, 3)).toThrow();
  });
});
