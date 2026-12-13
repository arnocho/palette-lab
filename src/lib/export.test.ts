import { describe, expect, it } from "vitest";
import { EXPORT_FORMATS, toCssVariables, toJsonTokens, toTailwindTheme } from "./export";
import { MAX_BANDS, SAMPLE_PALETTE } from "./palette";

const EXAMPLE = ["#243B4A", "#47726A"];

const EXAMPLE_CSS = `:root {
  --palette-1: #243B4A;
  --palette-2: #47726A;
}
`;

const EXAMPLE_TAILWIND = `@theme {
  --color-palette-1: #243B4A;
  --color-palette-2: #47726A;
}
`;

const EXAMPLE_JSON = `{
  "palette": {
    "1": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [
          0.1412,
          0.2314,
          0.2902
        ],
        "hex": "#243B4A"
      }
    },
    "2": {
      "$type": "color",
      "$value": {
        "colorSpace": "srgb",
        "components": [
          0.2784,
          0.4471,
          0.4157
        ],
        "hex": "#47726A"
      }
    }
  }
}
`;

const FORMATS = [toCssVariables, toTailwindTheme, toJsonTokens];

function components(colors: readonly string[], key: string): number[] {
  return JSON.parse(toJsonTokens(colors)).palette[key].$value.components;
}

describe("export formats", () => {
  it("return the exact texts for the example palette, ending in one newline", () => {
    expect(toCssVariables(EXAMPLE)).toBe(EXAMPLE_CSS);
    expect(toTailwindTheme(EXAMPLE)).toBe(EXAMPLE_TAILWIND);
    expect(toJsonTokens(EXAMPLE)).toBe(EXAMPLE_JSON);
  });

  it("write a color in lower case or without its # as #RRGGBB in upper case", () => {
    const loose = ["243b4a", "#47726a"];
    expect(toCssVariables(loose)).toBe(EXAMPLE_CSS);
    expect(toTailwindTheme(loose)).toBe(EXAMPLE_TAILWIND);
    expect(toJsonTokens(loose)).toBe(EXAMPLE_JSON);
  });

  it("name the sample palette's tokens 1 to 5 in band order", () => {
    const css = SAMPLE_PALETTE.map((hex, i) => `  --palette-${i + 1}: ${hex};\n`).join("");
    const tailwind = SAMPLE_PALETTE.map((hex, i) => `  --color-palette-${i + 1}: ${hex};\n`).join("");
    expect(toCssVariables(SAMPLE_PALETTE)).toBe(`:root {\n${css}}\n`);
    expect(toTailwindTheme(SAMPLE_PALETTE)).toBe(`@theme {\n${tailwind}}\n`);

    const tokens = JSON.parse(toJsonTokens(SAMPLE_PALETTE)).palette;
    expect(Object.keys(tokens)).toEqual(["1", "2", "3", "4", "5"]);
    expect(Object.values(tokens).map((t) => (t as { $value: { hex: string } }).$value.hex)).toEqual([...SAMPLE_PALETTE]);
  });

  it("handle ten colors, the most a palette holds", () => {
    const ten = [...SAMPLE_PALETTE, ...SAMPLE_PALETTE];
    expect(ten).toHaveLength(MAX_BANDS);
    expect(toCssVariables(ten)).toContain("  --palette-10: #B8D4E3;\n}\n");
    expect(toTailwindTheme(ten)).toContain("  --color-palette-10: #B8D4E3;\n}\n");
    expect(Object.keys(JSON.parse(toJsonTokens(ten)).palette)).toHaveLength(10);
    expect(JSON.parse(toJsonTokens(ten)).palette["10"].$value.hex).toBe("#B8D4E3");
  });

  it("throw on a color that is not a six-digit hex code", () => {
    for (const bad of ["#fff", "#12345G", "#243B4A00", ""]) {
      for (const format of FORMATS) {
        expect(() => format(["#243B4A", bad])).toThrow();
      }
    }
  });
});

describe("toJsonTokens components", () => {
  it("are each 8-bit channel over 255, rounded to four decimals", () => {
    expect(components(SAMPLE_PALETTE, "3")).toEqual([0.851, 0.7608, 0.4941]);
    expect(components(["#000000", "#FFFFFF"], "1")).toEqual([0, 0, 0]);
    expect(components(["#000000", "#FFFFFF"], "2")).toEqual([1, 1, 1]);
    expect(components(["#808080", "#000000"], "1")).toEqual([0.502, 0.502, 0.502]);
  });
});

describe("EXPORT_FORMATS", () => {
  it("offers CSS variables, Tailwind theme and JSON tokens, in that order, each with its function", () => {
    expect(EXPORT_FORMATS.map(({ label, format }) => [label, format])).toEqual([
      ["CSS variables", toCssVariables],
      ["Tailwind theme", toTailwindTheme],
      ["JSON tokens", toJsonTokens],
    ]);
  });
});
