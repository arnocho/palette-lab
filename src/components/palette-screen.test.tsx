import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import { PaletteScreen } from "./palette-screen";

describe("PaletteScreen bar", () => {
  it("links to the about page after the source code link", () => {
    const html = renderToStaticMarkup(<PaletteScreen colors={SAMPLE_PALETTE} />);
    const footer = html.slice(html.indexOf("<footer"));
    const source = footer.indexOf(`href="${SOURCE_URL}"`);
    const about = footer.search(/<a [^>]*href="\/about"[^>]*>(<span[^>]*>)?About</);
    expect(source).toBeGreaterThan(-1);
    expect(about).toBeGreaterThan(source);
  });

  it("says Sample palette only while the palette is the sample", () => {
    const footer = (colors: readonly string[]) => {
      const html = renderToStaticMarkup(<PaletteScreen colors={colors} />);
      return html.slice(html.indexOf("<footer"));
    };
    expect(footer(SAMPLE_PALETTE)).toContain("Sample palette");
    expect(footer(["#FF0000", "#00FF00"])).not.toContain("Sample palette");
  });
});
