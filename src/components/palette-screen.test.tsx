import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import { PaletteScreen } from "./palette-screen";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

describe("PaletteScreen bar", () => {
  it("links to the about page after the source code link", () => {
    const html = renderToStaticMarkup(<PaletteScreen colors={SAMPLE_PALETTE} />);
    const strip = html.slice(html.indexOf("<header"));
    const source = strip.indexOf(`href="${SOURCE_URL}"`);
    const about = strip.search(/<a [^>]*href="\/about"[^>]*>(<span[^>]*>)?About</);
    expect(source).toBeGreaterThan(-1);
    expect(about).toBeGreaterThan(source);
  });
});
