import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import PalettePage from "./page";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

// The App Router's router only exists inside Next; the screen reads it only when ? is pressed.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

async function renderPage(searchParams: Record<string, string>): Promise<string> {
  const { prelude } = await prerender(
    <PalettePage params={Promise.resolve({})} searchParams={Promise.resolve(searchParams)} />,
  );
  return new Response(prelude).text();
}

const SAMPLE_HEXES = SAMPLE_PALETTE.map((raw) => `>${normalizeHex(raw).slice(1)}<`);

describe("Palette page", () => {
  it("shows the palette screen with the sample palette and its bar", async () => {
    const html = await renderPage({});
    expect(html).toContain('aria-label="Palette"');
    for (const hex of SAMPLE_HEXES) {
      expect(html).toContain(hex);
    }
    expect(html).toMatch(/<header[\s\S]*href="\/about"/);
  });

  it("shows the colors the address carries, in band order", async () => {
    const html = await renderPage({ colors: "FF0000-00FF00-0000FF" });
    const red = html.indexOf(">FF0000<");
    const green = html.indexOf(">00FF00<");
    const blue = html.indexOf(">0000FF<");
    expect(red).toBeGreaterThan(-1);
    expect(green).toBeGreaterThan(red);
    expect(blue).toBeGreaterThan(green);
    for (const hex of SAMPLE_HEXES) {
      expect(html).not.toContain(hex);
    }
  });

  it("accepts lower case in the address", async () => {
    const html = await renderPage({ colors: "ff0000-00ff00" });
    expect(html).toContain(">FF0000<");
    expect(html).toContain(">00FF00<");
  });

  it("shows the sample palette for an invalid address", async () => {
    const html = await renderPage({ colors: "zzz" });
    for (const hex of SAMPLE_HEXES) {
      expect(html).toContain(hex);
    }
  });
});
