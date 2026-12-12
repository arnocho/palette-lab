import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import PalettePage from "./page";

describe("Palette page", () => {
  it("shows the palette screen with the sample palette and its bar", () => {
    const html = renderToStaticMarkup(<PalettePage />);
    expect(html).toContain('aria-label="Palette"');
    for (const raw of SAMPLE_PALETTE) {
      expect(html).toContain(`>${normalizeHex(raw).slice(1)}<`);
    }
    expect(html).toMatch(/<footer[\s\S]*href="\/about"/);
  });
});
