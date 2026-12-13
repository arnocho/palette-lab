import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import { PaletteScreen } from "./palette-screen";

// Server rendering runs no effects. Running each at once lets these tests see what the screen does on mount.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (effect: () => unknown) => {
    effect();
  },
}));

// A history of one entry, the address as opened: pushState adds an entry, replaceState overwrites the current one.
function openAt(address: string, hash = "") {
  const entries = [address];
  vi.stubGlobal("window", {
    location: { hash },
    history: {
      pushState: (_: unknown, __: string, url: string) => entries.push(url),
      replaceState: (_: unknown, __: string, url: string) => {
        entries[entries.length - 1] = url;
      },
    },
  });
  return entries;
}

// Every render of the screen runs its mount effect, which writes to the history.
beforeEach(() => {
  openAt("/palette");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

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

describe("PaletteScreen address", () => {
  it.each([
    [{ colors: "ff0000-00ff00", x: "1" }, "/palette?colors=FF0000-00FF00"],
    [{ colors: "zzz" }, "/palette"],
    [{ colors: "243b4a-47726a-d9c27e-e98a5b-b8d4e3" }, "/palette"],
  ])("rewrites the address opened with %o to %s without a new history entry", (params, address) => {
    const entries = openAt("/palette?opened");
    renderToStaticMarkup(<PaletteScreen colors={paletteFromSearchParams(params)} />);
    expect(entries).toEqual([address]);
  });

  it("keeps the hash", () => {
    const entries = openAt("/palette?opened", "#top");
    renderToStaticMarkup(<PaletteScreen colors={["#FF0000", "#00FF00"]} />);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00#top"]);
  });
});
