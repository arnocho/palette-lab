import { prerender } from "react-dom/static";
import { beforeAll, describe, expect, it } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import AboutPage, { metadata } from "./page";

async function renderPage(searchParams: Record<string, string>): Promise<string> {
  const { prelude } = await prerender(
    <AboutPage params={Promise.resolve({})} searchParams={Promise.resolve(searchParams)} />,
  );
  return new Response(prelude).text();
}

const SAMPLE_HEXES = SAMPLE_PALETTE.map((raw) => `>${normalizeHex(raw).slice(1)}<`);

describe("About page", () => {
  let html = "";
  beforeAll(async () => {
    html = await renderPage({});
  });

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
      ...SAMPLE_HEXES,
      "Copy a hex code",
      "Add a color between two bands",
      "Remove a band",
      /<a [^>]*href="\/palette"[^>]*>Open the palette</,
      `href="${SOURCE_URL}"`,
    ]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it.each([
    [{ colors: "ff0000-00ff00" }, "/palette?colors=FF0000-00FF00"],
    [{ colors: "zzz" }, "/palette"],
    [{}, "/palette"],
  ])("with %o, keeps the sample picture and opens %s", async (params, address) => {
    const page = await renderPage(params);
    for (const hex of SAMPLE_HEXES) {
      expect(page).toContain(hex);
    }
    expect(page).not.toContain(">FF0000<");
    const open = page.match(/<a [^>]*href="([^"]*)"[^>]*>Open the palette</g) ?? [];
    expect(open).toEqual([expect.stringContaining(`href="${address}"`)]);
  });

  it("has its own title and description", () => {
    expect(metadata.title).toBe("About palette-lab");
    expect(metadata.description).toMatch(/\S/);
  });
});
