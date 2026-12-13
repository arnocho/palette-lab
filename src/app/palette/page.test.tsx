import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import PalettePage from "./page";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

describe("Palette page", () => {
  it("shows the palette screen with the sample palette and its bar", () => {
    const html = renderToStaticMarkup(<PalettePage />);
    expect(html).toContain('aria-label="Palette"');
    for (const raw of SAMPLE_PALETTE) {
      expect(html).toContain(`>${normalizeHex(raw).slice(1)}<`);
    }
    expect(html).toMatch(/<header[\s\S]*href="\/about"/);
  });
});
