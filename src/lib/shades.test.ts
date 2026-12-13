import { describe, expect, it } from "vitest";
import { hexToOklch } from "./color";
import { SHADE_STEPS, shadeBaseIndex, shadeScale } from "./shades";

// The issue's table, kept here so the test does not read the targets from the code it checks.
const TARGETS = [0.97, 0.93, 0.87, 0.79, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22];

const OWN_STEP: [string, number][] = [
  ["#E98A5B", 400],
  ["#47726A", 600],
  ["#D9C27E", 300],
  ["#B8D4E3", 200],
  ["#FF0000", 500],
  ["#FFFFFF", 50],
  ["#000000", 950],
];

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

describe("SHADE_STEPS", () => {
  it("names the eleven steps, 50 to 950", () => {
    expect(SHADE_STEPS).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
  });
});

describe("shadeBaseIndex", () => {
  it.each(OWN_STEP)("puts %s at %i, where shadeScale keeps it", (hex, step) => {
    const i = shadeBaseIndex(hex);
    expect(SHADE_STEPS[i]).toBe(step);
    expect(shadeScale(hex)[i]).toBe(hex);
  });

  it("throws on a code that is not six hex digits", () => {
    expect(() => shadeBaseIndex("#FFF")).toThrow();
  });
});

describe("shadeScale", () => {
  it("returns eleven #RRGGBB codes", () => {
    for (const [hex] of OWN_STEP) {
      const scale = shadeScale(hex);
      expect(scale).toHaveLength(11);
      scale.forEach((code) => expect(code).toMatch(/^#[0-9A-F]{6}$/));
    }
  });

  it.each(OWN_STEP)("keeps %s unchanged at %i", (hex, step) => {
    expect(shadeScale(hex)[SHADE_STEPS.indexOf(step as (typeof SHADE_STEPS)[number])]).toBe(hex);
  });

  it("normalizes the color it keeps", () => {
    expect(shadeScale("#e98a5b")[4]).toBe("#E98A5B");
  });

  it("puts every other step within 0.01 of its target lightness", () => {
    for (const [hex] of OWN_STEP) {
      shadeScale(hex).forEach((code, i) => {
        if (code === hex) return;
        expect(Math.abs(hexToOklch(code).l - (TARGETS[i] ?? NaN))).toBeLessThanOrEqual(0.01);
      });
    }
  });

  it("goes strictly darker from 50 to 950", () => {
    for (const [hex] of OWN_STEP) {
      const lightness = shadeScale(hex).map((code) => hexToOklch(code).l);
      lightness.slice(1).forEach((l, i) => expect(l).toBeLessThan(lightness[i] ?? NaN));
    }
  });

  it("keeps the color's hue, within 5 degrees, on every step with chroma of 0.04 or more", () => {
    for (const [hex] of OWN_STEP) {
      const { h } = hexToOklch(hex);
      for (const code of shadeScale(hex)) {
        const shade = hexToOklch(code);
        if (shade.c >= 0.04) expect(hueDistance(shade.h, h)).toBeLessThanOrEqual(5);
      }
    }
  });

  it("gives eleven grays for a gray", () => {
    for (const code of shadeScale("#808080")) {
      expect(code.slice(1, 3)).toBe(code.slice(3, 5));
      expect(code.slice(3, 5)).toBe(code.slice(5, 7));
    }
  });

  it("throws on a code that is not six hex digits", () => {
    for (const bad of ["#FFF", "#12345G", "", "#1234567"]) {
      expect(() => shadeScale(bad)).toThrow();
    }
  });
});
