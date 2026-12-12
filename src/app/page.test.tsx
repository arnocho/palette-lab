import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { colorsWithContrast, INK, normalizeHex } from "@/lib/color";
import { SHOWCASE_PALETTES } from "@/lib/palette";
import Home from "./page";

describe("Home page", () => {
  const html = renderToStaticMarkup(<Home />);

  it("shows the bar with About, the headline and Open the palette, in order", () => {
    const at = [
      html.indexOf("<header"),
      html.indexOf("palette-lab"),
      html.search(/<a [^>]*href="\/about"[^>]*>(<span[^>]*>)?About</),
      html.indexOf('<h1 aria-label="Fill the screen with color"'),
      html.search(/<a [^>]*href="\/palette"[^>]*>Open the palette</),
    ];
    for (const position of at) {
      expect(position).toBeGreaterThan(-1);
    }
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("gives every headline letter a palette color that reaches 3:1 on ink", () => {
    const allowed = colorsWithContrast(SHOWCASE_PALETTES.flat(), INK, 3);
    const h1 = html.slice(html.indexOf("<h1"), html.indexOf("</h1>"));
    const letters = [...h1.matchAll(/--letter-color:(#[0-9A-F]{6})[^>]*>([^<])</g)];
    expect(letters.map((m) => m[2]).join("")).toBe("Fillthescreenwithcolor");
    for (const [, color] of letters) {
      expect(allowed).toContain(color);
    }
  });

  it("draws every showcase color in drifting columns that stand still under reduced motion", () => {
    const visual = html.slice(html.indexOf('<div aria-hidden="true"'));
    for (const color of SHOWCASE_PALETTES.flat()) {
      expect(visual).toContain(`background-color:${normalizeHex(color)}`);
    }
    const columns = visual.match(/class="[^"]*animate-drift[^"]*"/g) ?? [];
    expect(columns.length).toBeGreaterThan(0);
    for (const column of columns) {
      expect(column).toContain("motion-reduce:animate-none");
    }
  });

  it("uses no picture or illustration", () => {
    expect(html).not.toMatch(/<img|<svg/);
  });
});
