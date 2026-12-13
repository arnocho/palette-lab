import { describe, expect, it } from "vitest";
import { contrastRatio, midpointColor, normalizeHex, readableTextColor } from "./color";
import { insertMidpoint, SAMPLE_PALETTE, SHOWCASE_PALETTES } from "./palette";
import { HOME_INK, HOME_PALETTES, HOME_WHITE, homeView, letterColors, textOn, wordMayBeCovered } from "./sheets";

const EVERY = HOME_PALETTES.map((_, i) => homeView(i));

describe("HOME_PALETTES", () => {
  it("starts at #FFD23F and walks the eight showcase palettes in the product's order", () => {
    expect(HOME_PALETTES[0]).toEqual(["#FFD23F", "#FF7A1A", "#E83F6F", "#7B2CBF", "#2EC4B6"]);
    expect(HOME_PALETTES).toHaveLength(8);
    HOME_PALETTES.forEach((palette, i) => expect(palette).toBe(SHOWCASE_PALETTES[(i + 4) % 8]));
  });

  it("includes the sample palette /about shows, so the measurements below cover it", () => {
    expect(HOME_PALETTES).toContain(SAMPLE_PALETTE);
  });
});

describe("homeView", () => {
  it("prints each sheet's color in ink or white, whichever reads better", () => {
    EVERY.forEach((view, i) => {
      const colors = (HOME_PALETTES[i] ?? []).map(normalizeHex);
      expect(view.sheets.map((sheet) => sheet.hex)).toEqual(colors);
      for (const sheet of view.sheets) {
        expect(sheet.text).toBe(readableTextColor(sheet.hex, HOME_INK, HOME_WHITE));
      }
    });
  });

  it("shows on each overlap the color /palette would add between the two sheets", () => {
    for (const view of EVERY) {
      expect(view.overlaps).toHaveLength(4);
      view.overlaps.forEach((overlap, k) => {
        expect(overlap.hex).toBe(insertMidpoint(view.palette, k)[k + 1]);
        expect(overlap.text).toBe(readableTextColor(overlap.hex, HOME_INK, HOME_WHITE));
      });
    }
  });

  it("counts n/8 and wraps after the last palette", () => {
    expect(EVERY.map((view) => view.count)).toEqual(["1/8", "2/8", "3/8", "4/8", "5/8", "6/8", "7/8", "8/8"]);
    expect(homeView(8)).toEqual(homeView(0));
  });

  it("lets small text sit on every sheet and overlap: 4.5:1 or more on all eight palettes", () => {
    for (const view of EVERY) {
      for (const slot of [...view.sheets, ...view.overlaps]) {
        expect(contrastRatio(slot.text, slot.hex)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("headline letters", () => {
  it("each have another color that reads at 3:1 wherever the word can be", () => {
    for (const view of EVERY) {
      view.sheets.forEach((sheet, k) => {
        expect(contrastRatio(sheet.text, sheet.hex)).toBeGreaterThanOrEqual(3);
        expect(sheet.letters).toEqual(letterColors(view.palette, k));
        expect(sheet.letters.length).toBeGreaterThan(0);
        const covered = wordMayBeCovered(view.palette, k);
        for (const color of sheet.letters) {
          expect(color).not.toBe(sheet.text);
          expect(contrastRatio(color, sheet.hex)).toBeGreaterThanOrEqual(3);
          if (covered) {
            expect(contrastRatio(color, view.overlaps[k]?.hex ?? "")).toBeGreaterThanOrEqual(3);
          }
        }
      });
    }
  });
});

describe("wordMayBeCovered", () => {
  it("is true exactly when the word still reads at 3:1 on the color between, and never on the last sheet", () => {
    const both = new Set<boolean>();
    for (const view of EVERY) {
      expect(wordMayBeCovered(view.palette, 4)).toBe(false);
      for (let k = 0; k < 4; k++) {
        const between = midpointColor(view.palette[k] ?? "", view.palette[k + 1] ?? "");
        const reads = contrastRatio(view.sheets[k]?.text ?? "", between) >= 3;
        expect(wordMayBeCovered(view.palette, k)).toBe(reads);
        both.add(reads);
      }
    }
    // Both cases occur in the eight palettes, so the rule is exercised either way.
    expect(both.size).toBe(2);
  });
});

describe("textOn", () => {
  it("reaches 3:1, the large-text floor, on any color", () => {
    const steps = Array.from({ length: 16 }, (_, i) => (i * 17).toString(16).padStart(2, "0"));
    let worst = Infinity;
    for (const r of steps) {
      for (const g of steps) {
        for (const b of steps) {
          const color = `#${r}${g}${b}`;
          worst = Math.min(worst, contrastRatio(color, textOn(color)));
        }
      }
    }
    expect(worst).toBeGreaterThanOrEqual(3);
    // Documented in DESIGN.md: the worst case is about 4.49:1.
    expect(worst).toBeGreaterThan(4.4);
  });
});
