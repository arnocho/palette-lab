import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { APPLE_ICON_SIZE, bandsPng, bandsSvg } from "@/lib/icon";
import { SAMPLE_PALETTE } from "@/lib/palette";

describe("bandsSvg", () => {
  it("draws one rect per color, in order, without text or rounding", () => {
    const svg = bandsSvg(["#aabbcc", "#112233"]);
    expect(svg.match(/<rect /g)).toHaveLength(2);
    expect(svg.indexOf("#AABBCC")).toBeLessThan(svg.indexOf("#112233"));
    expect(svg).not.toMatch(/<text|rx=/);
  });
});

describe("bandsPng", () => {
  const png = bandsPng(SAMPLE_PALETTE, APPLE_ICON_SIZE);

  it("is 180x180", () => {
    expect(png.readUInt32BE(16)).toBe(180);
    expect(png.readUInt32BE(20)).toBe(180);
  });

  it("shows each palette color at the center of its band", () => {
    const idatStart = png.indexOf("IDAT") + 4;
    const idatLen = png.readUInt32BE(idatStart - 8);
    const raw = inflateSync(png.subarray(idatStart, idatStart + idatLen));
    const stride = 1 + APPLE_ICON_SIZE * 3;
    const band = APPLE_ICON_SIZE / SAMPLE_PALETTE.length;
    SAMPLE_PALETTE.forEach((color, i) => {
      const x = Math.floor(i * band + band / 2);
      const at = 90 * stride + 1 + x * 3;
      const hex = `#${raw.subarray(at, at + 3).toString("hex").toUpperCase()}`;
      expect(hex).toBe(color);
    });
  });

  it("rejects bad input", () => {
    expect(() => bandsPng(SAMPLE_PALETTE, 0)).toThrow();
    expect(() => bandsPng(SAMPLE_PALETTE, 1.5)).toThrow();
    expect(() => bandsPng([], 10)).toThrow();
  });
});

describe("committed icons", () => {
  const svgUrl = new URL("../app/icon.svg", import.meta.url);
  const pngUrl = new URL("../app/apple-icon.png", import.meta.url);
  const svg = bandsSvg(SAMPLE_PALETTE);
  const png = bandsPng(SAMPLE_PALETTE, APPLE_ICON_SIZE);
  const hint = "run UPDATE_ICONS=1 npm test to regenerate";

  it("match SAMPLE_PALETTE", () => {
    if (process.env.UPDATE_ICONS === "1") {
      writeFileSync(svgUrl, svg);
      writeFileSync(pngUrl, png);
    }
    expect(readFileSync(svgUrl, "utf8"), hint).toBe(svg);
    expect(readFileSync(pngUrl).equals(png), hint).toBe(true);
  });
});
