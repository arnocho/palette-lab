import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";
import { PaletteScreen } from "./palette-screen";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

// Server rendering runs no effects and keeps no state. Running each effect at once, and keeping each useState value
// by call order until the next test, lets these tests edit the palette and render the screen again.
const state = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (effect: () => unknown) => {
    effect();
  },
  useState: <T,>(initial: T) => {
    const i = state.next++;
    if (!(i in state.values)) state.values[i] = initial;
    const set = (value: T | ((current: T) => T)) => {
      state.values[i] = value instanceof Function ? value(state.values[i] as T) : value;
    };
    return [state.values[i] as T, set];
  },
}));

// The band controls are PaletteView's; these tests only need the edits it hands to the screen.
type Edits = { onInsert: (index: number) => void; onRemove: (index: number) => void };
const view = vi.hoisted((): Edits => ({ onInsert: () => {}, onRemove: () => {} }));
vi.mock("@/components/palette-view", () => ({
  PaletteView: (props: Edits) => {
    view.onInsert = props.onInsert;
    view.onRemove = props.onRemove;
    return null;
  },
}));

/** The screen's bar, rendered from the state the earlier renders of this test left. */
function renderFooter(colors: readonly string[]): string {
  state.next = 0;
  const html = renderToStaticMarkup(<PaletteScreen colors={colors} />);
  return html.slice(html.indexOf("<header"));
}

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
  state.values = [];
  openAt("/palette");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PaletteScreen bar", () => {
  it("links to the about page after the source code link", () => {
    const html = renderToStaticMarkup(<PaletteScreen colors={SAMPLE_PALETTE} />);
    const strip = html.slice(html.indexOf("<header"));
    const source = strip.indexOf(`href="${SOURCE_URL}"`);
    const about = strip.search(/<a [^>]*href="\/about"[^>]*>(<span[^>]*>)?About</);
    expect(source).toBeGreaterThan(-1);
    expect(about).toBeGreaterThan(source);
  });

  it("says Sample palette only while the palette is the sample", () => {
    expect(renderFooter(SAMPLE_PALETTE)).toContain("Sample palette");
    state.values = [];
    expect(renderFooter(["#FF0000", "#00FF00"])).not.toContain("Sample palette");
  });

  it("carries a palette that is not the sample to the about page", () => {
    expect(renderFooter(["#FF0000", "#00FF00"])).toContain('href="/about?colors=FF0000-00FF00"');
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

  it("follows each edit without a new history entry, and the bar follows it", () => {
    const entries = openAt("/palette?opened");
    renderFooter(["#FF0000", "#00FF00"]);
    view.onInsert(0);
    const footer = renderFooter(["#FF0000", "#00FF00"]);
    expect(entries).toEqual(["/palette?colors=FF0000-808000-00FF00"]);
    expect(footer).toContain('href="/about?colors=FF0000-808000-00FF00"');
    expect(footer).not.toContain("Sample palette");
  });

  it("goes back to /palette and Sample palette when edits return to the sample", () => {
    const entries = openAt("/palette?opened");
    renderFooter(SAMPLE_PALETTE);
    view.onInsert(0);
    expect(renderFooter(SAMPLE_PALETTE)).not.toContain("Sample palette");
    view.onRemove(1);
    const footer = renderFooter(SAMPLE_PALETTE);
    expect(entries).toEqual(["/palette"]);
    expect(footer).toContain('href="/about"');
    expect(footer).toContain("Sample palette");
  });
});
