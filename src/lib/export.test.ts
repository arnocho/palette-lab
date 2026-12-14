import { describe, expect, it } from "vitest";
import { EXPORT_FORMATS, toCssVariables, toHexList, toJsonArray, toJsonTokens, toLess, toScss, toTailwindTheme } from "./export";
import { MAX_BANDS, SAMPLE_PALETTE } from "./palette";
import { SHADE_STEPS, shadeScale } from "./shades";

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

const EXAMPLE_SCSS = "$palette-1: #243B4A;\n$palette-2: #47726A;\n";

const EXAMPLE_LESS = "@palette-1: #243B4A;\n@palette-2: #47726A;\n";

const EXAMPLE_HEX = "#243B4A\n#47726A\n";

const EXAMPLE_ARRAY = `[
  "#243B4A",
  "#47726A"
]
`;

const FORMATS = [toCssVariables, toTailwindTheme, toJsonTokens, toScss, toLess, toHexList, toJsonArray];

function components(colors: readonly string[], key: string): number[] {
  return JSON.parse(toJsonTokens(colors)).palette[key].$value.components;
}

describe("export formats", () => {
  it("return the exact texts for the example palette, ending in one newline", () => {
    expect(toCssVariables(EXAMPLE)).toBe(EXAMPLE_CSS);
    expect(toTailwindTheme(EXAMPLE)).toBe(EXAMPLE_TAILWIND);
    expect(toJsonTokens(EXAMPLE)).toBe(EXAMPLE_JSON);
    expect(toScss(EXAMPLE)).toBe(EXAMPLE_SCSS);
    expect(toLess(EXAMPLE)).toBe(EXAMPLE_LESS);
    expect(toHexList(EXAMPLE)).toBe(EXAMPLE_HEX);
    expect(toJsonArray(EXAMPLE)).toBe(EXAMPLE_ARRAY);
  });

  it("write a color in lower case or without its # as #RRGGBB in upper case", () => {
    const loose = ["243b4a", "#47726a"];
    expect(toCssVariables(loose)).toBe(EXAMPLE_CSS);
    expect(toTailwindTheme(loose)).toBe(EXAMPLE_TAILWIND);
    expect(toJsonTokens(loose)).toBe(EXAMPLE_JSON);
    expect(toScss(loose)).toBe(EXAMPLE_SCSS);
    expect(toLess(loose)).toBe(EXAMPLE_LESS);
    expect(toHexList(loose)).toBe(EXAMPLE_HEX);
    expect(toJsonArray(loose)).toBe(EXAMPLE_ARRAY);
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
    expect(toScss(ten)).toBe(ten.map((hex, i) => `$palette-${i + 1}: ${hex};\n`).join(""));
    expect(toLess(ten)).toBe(ten.map((hex, i) => `@palette-${i + 1}: ${hex};\n`).join(""));
    expect(toHexList(ten)).toBe(ten.map((hex) => `${hex}\n`).join(""));
    expect(JSON.parse(toJsonArray(ten))).toEqual(ten);
  });

  it("throw on a color that is not a six-digit hex code", () => {
    for (const bad of ["#fff", "#12345G", "#243B4A00", ""]) {
      for (const format of FORMATS) {
        expect(() => format(["#243B4A", bad])).toThrow();
      }
    }
  });
});

describe("export formats with shades", () => {
  // Each color's eleven [name, hex] pairs, 50 to 950, built from the shade scale rather than from export.ts.
  const shaded = EXAMPLE.flatMap((color, i) =>
    shadeScale(color).map((hex, s) => [`${i + 1}-${SHADE_STEPS[s]}`, hex] as const),
  );

  it("leave the texts as they are when off", () => {
    expect(toCssVariables(EXAMPLE, false)).toBe(EXAMPLE_CSS);
    expect(toTailwindTheme(EXAMPLE, false)).toBe(EXAMPLE_TAILWIND);
    expect(toJsonTokens(EXAMPLE, false)).toBe(EXAMPLE_JSON);
    expect(toScss(EXAMPLE, false)).toBe(EXAMPLE_SCSS);
    expect(toLess(EXAMPLE, false)).toBe(EXAMPLE_LESS);
    expect(toHexList(EXAMPLE, false)).toBe(EXAMPLE_HEX);
    expect(toJsonArray(EXAMPLE, false)).toBe(EXAMPLE_ARRAY);
  });

  it("give two colors 22 CSS variables, palette-1-50 to palette-2-950, with the shade scale's values", () => {
    expect(shaded).toHaveLength(22);
    const lines = shaded.map(([name, hex]) => `  --palette-${name}: ${hex};\n`).join("");
    expect(toCssVariables(EXAMPLE, true)).toBe(`:root {\n${lines}}\n`);
  });

  it("give two colors 22 Tailwind theme colors, color-palette-1-50 to color-palette-2-950", () => {
    const lines = shaded.map(([name, hex]) => `  --color-palette-${name}: ${hex};\n`).join("");
    expect(toTailwindTheme(EXAMPLE, true)).toBe(`@theme {\n${lines}}\n`);
  });

  it("give two colors 22 SCSS variables, palette-1-50 to palette-2-950, each the CSS variable's shade", () => {
    const lines = shaded.map(([name, hex]) => `$palette-${name}: ${hex};\n`).join("");
    expect(toScss(EXAMPLE, true)).toBe(lines);
    const css = toCssVariables(EXAMPLE, true).match(/ {2}--palette-.*\n/g)?.join("");
    expect(toScss(EXAMPLE, true)).toBe(css?.replaceAll("  --", "$"));
  });

  it("give two colors 22 Less variables, palette-1-50 to palette-2-950, each the CSS variable's shade", () => {
    const lines = shaded.map(([name, hex]) => `@palette-${name}: ${hex};\n`).join("");
    expect(toLess(EXAMPLE, true)).toBe(lines);
    const css = toCssVariables(EXAMPLE, true).match(/ {2}--palette-.*\n/g)?.join("");
    expect(toLess(EXAMPLE, true)).toBe(css?.replaceAll("  --", "@"));
  });

  it("give two colors 22 hex lines, 50 to 950 of the first then the second, each the CSS variable's shade", () => {
    const lines = shaded.map(([, hex]) => `${hex}\n`).join("");
    expect(toHexList(EXAMPLE, true)).toBe(lines);
    expect(toHexList(EXAMPLE, true).split("\n").filter(Boolean)).toHaveLength(22);
    const css = toCssVariables(EXAMPLE, true).match(/ {2}--palette-.*\n/g)?.join("");
    expect(toHexList(EXAMPLE, true)).toBe(css?.replaceAll(/ {2}--palette-\d+-\d+: (#[0-9A-F]{6});/g, "$1"));
  });

  it("give two colors one flat JSON array of 22 codes, 1-50 to 2-950, each the CSS variable's shade", () => {
    const text = toJsonArray(EXAMPLE, true);
    expect(text).toBe(`[\n${shaded.map(([, hex]) => `  "${hex}"`).join(",\n")}\n]\n`);
    const css = [...toCssVariables(EXAMPLE, true).matchAll(/--palette-.*: (#[0-9A-F]{6});/g)].map((m) => m[1]);
    expect(css).toHaveLength(22);
    expect(JSON.parse(text)).toEqual(css);
  });

  it("give two colors 22 JSON tokens, \"1\" and \"2\" each holding \"50\" to \"950\" as single-color tokens", () => {
    const palette = JSON.parse(toJsonTokens(EXAMPLE, true)).palette;
    expect(Object.keys(palette)).toEqual(["1", "2"]);
    EXAMPLE.forEach((color, i) => {
      const group = palette[String(i + 1)];
      expect(Object.keys(group)).toEqual(SHADE_STEPS.map(String));
      shadeScale(color).forEach((hex, s) => {
        expect(group[String(SHADE_STEPS[s])]).toEqual(JSON.parse(toJsonTokens([hex])).palette["1"]);
      });
    });
  });

  it("keep the color itself as one of its eleven shades, with no un-suffixed token", () => {
    const css = toCssVariables(EXAMPLE, true);
    expect(css).not.toMatch(/--palette-\d+:/);
    for (const color of EXAMPLE) expect(css).toContain(`: ${color};`);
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
  it("offers CSS variables, Tailwind theme, JSON tokens, SCSS, Less, Hex list and Array, in that order, each with its function", () => {
    expect(EXPORT_FORMATS.map(({ label, format }) => [label, format])).toEqual([
      ["CSS variables", toCssVariables],
      ["Tailwind theme", toTailwindTheme],
      ["JSON tokens", toJsonTokens],
      ["SCSS", toScss],
      ["Less", toLess],
      ["Hex list", toHexList],
      ["Array", toJsonArray],
    ]);
  });
});
