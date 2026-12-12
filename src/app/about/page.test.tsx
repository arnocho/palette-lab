import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import AboutPage, { metadata } from "./page";

describe("About page", () => {
  const html = renderToStaticMarkup(<AboutPage />);

  /** Where each marker first appears, failing the test when one is missing. */
  function positions(markers: (string | RegExp)[]) {
    return markers.map((marker) => {
      const at = typeof marker === "string" ? html.indexOf(marker) : html.search(marker);
      expect(at, String(marker)).toBeGreaterThan(-1);
      return at;
    });
  }

  it("shows the headline, the sample bands, the three actions, Open the palette and the source, in order", () => {
    const at = positions([
      "<h1",
      'aria-label="Sample palette"',
      ...SAMPLE_PALETTE.map((raw) => `>${normalizeHex(raw).slice(1)}<`),
      "Copy a hex code",
      "Add a color between two bands",
      "Remove a band",
      /<a [^>]*href="\/palette"[^>]*>Open the palette</,
      `href="${SOURCE_URL}"`,
    ]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("has its own title and description", () => {
    expect(metadata.title).toBe("About palette-lab");
    expect(metadata.description).toMatch(/\S/);
  });
});
