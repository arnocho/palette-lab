import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HOME_PALETTES, homeView } from "@/lib/sheets";
import Home from "./page";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

// The page opens on homeView(0) and a click needs a DOM, so a test moves the palette on show by shifting the
// index homeView receives: shift k renders the page as it stands after k presses of Next palette.
const shift = vi.hoisted(() => ({ value: 0 }));
vi.mock("@/lib/sheets", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/sheets")>();
  return { ...actual, homeView: (index: number) => actual.homeView(index + shift.value) };
});

const FIRST = ["#FFD23F", "#FF7A1A", "#E83F6F", "#7B2CBF", "#2EC4B6"];
const CAPTION =
  "Each color takes a whole band of the screen, with its hex code. Copy one, add a color between two, or remove one. Free, no account.";

function text(html: string): string {
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

describe("Home page", () => {
  const html = renderToStaticMarkup(<Home />);

  it("has a strip with the name on the left and About on the right, above the sheets", () => {
    const at = [
      html.indexOf("<header"),
      html.indexOf("palette-lab<"),
      html.search(/<a [^>]*href="\/about"[^>]*>About</),
      html.indexOf("<main"),
    ];
    for (const position of at) {
      expect(position).toBeGreaterThan(-1);
    }
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("names the headline once", () => {
    expect(html.match(/<h1[^>]*>([^<]*)<\/h1>/g)).toEqual([expect.stringContaining(">Fill the screen with color<")]);
  });

  it("lays five sheets in the first palette, each with its hex code and one headline word", () => {
    const sheets = [...html.matchAll(/data-sheet="\d"/g)];
    expect(sheets).toHaveLength(5);
    expect([...html.matchAll(/--c(\d):(#[0-9A-F]{6})/g)].map((m) => m[2])).toEqual(FIRST);
    const words = [...html.matchAll(/<span[^>]*aria-hidden="true"[^>]*data-word="true"[^>]*>(.*?)<\/span><\/div>/g)];
    expect(words.map((m) => text(m[1] ?? ""))).toEqual(["Fill", "the", "screen", "with", "color"]);
    for (const hex of FIRST) {
      expect(html).toMatch(new RegExp(`<button[^>]*aria-label="Copy ${hex}"[^>]*>.*?${hex}<`));
    }
  });

  it("shows on each overlap the color between, as /palette adds it", () => {
    const overlaps = homeView(0).overlaps.map((overlap) => overlap.hex);
    expect(overlaps).toHaveLength(4);
    for (const hex of overlaps) {
      expect(html).toMatch(new RegExp(`<button[^>]*aria-label="Copy ${hex}, the color between"[^>]*>.*?${hex}<`));
    }
  });

  it("puts the caption, Open the palette and Next palette on the last sheet", () => {
    const start = html.indexOf('data-sheet-print="5"');
    const print = html.slice(start, html.indexOf("<section", start));
    expect(text(print)).toContain(CAPTION);
    expect(print).toMatch(/<a [^>]*href="\/palette\?colors=FFD23F-FF7A1A-E83F6F-7B2CBF-2EC4B6"[^>]*>Open the palette<\/a>/);
    expect(print).toMatch(/<button[^>]*aria-label="Next palette, showing 1 of 8"[^>]*>Next palette .*?1\/8/);
    expect(html.match(/href="\/palette[?"]/g)).toHaveLength(1);
  });

  it("sets the page in Parkinsans and starts with the arrival", () => {
    expect(html).toMatch(/<div[^>]*class="[^"]*font-parkinsans[^"]*"[^>]*data-arriving="true"/);
  });

  it("uses no picture", () => {
    expect(html).not.toMatch(/<img|<svg/);
  });
});

describe("Open the palette follows the palette on show", () => {
  afterEach(() => {
    shift.value = 0;
  });

  function openHref(): string | undefined {
    return renderToStaticMarkup(<Home />).match(/<a [^>]*href="([^"]*)"[^>]*>Open the palette<\/a>/)?.[1];
  }

  it.each(HOME_PALETTES.map((palette, k) => [k + 1, k, palette] as const))(
    "opens palette %i of 8 at its address",
    (_, k, palette) => {
      shift.value = k;
      const colors = palette.map((hex) => hex.slice(1).toUpperCase()).join("-");
      expect(openHref()).toBe(k === 4 ? "/palette" : `/palette?colors=${colors}`);
    },
  );

  it("opens the sample palette, on show after four presses, at /palette", () => {
    shift.value = 4;
    expect(openHref()).toBe("/palette");
  });
});
