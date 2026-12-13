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
// and useRef object by call order until the next test, lets these tests edit the palette and render the screen again.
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
  useRef: <T,>(initial: T) => {
    const i = state.next++;
    if (!(i in state.values)) state.values[i] = { current: initial };
    return state.values[i] as { current: T };
  },
}));

// The band controls are PaletteView's; these tests only need the edits it hands to the screen.
type Edits = {
  onCopy: (hex: string) => Promise<void>;
  onInsert: (index: number) => void;
  onRemove: (index: number) => void;
  onSet: (index: number, hex: string) => void;
  onInvalidHex: () => void;
};
const view = vi.hoisted(
  (): Edits => ({
    onCopy: async () => {},
    onInsert: () => {},
    onRemove: () => {},
    onSet: () => {},
    onInvalidHex: () => {},
  }),
);
vi.mock("@/components/palette-view", () => ({
  PaletteView: (props: Edits) => {
    Object.assign(view, props);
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
  vi.useRealTimers();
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

  it("follows a band set to a typed color", () => {
    const entries = openAt("/palette");
    renderFooter(SAMPLE_PALETTE);
    view.onSet(1, "#FF0000");
    const footer = renderFooter(SAMPLE_PALETTE);
    expect(entries).toEqual(["/palette?colors=243B4A-FF0000-D9C27E-E98A5B-B8D4E3"]);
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

describe("PaletteScreen status", () => {
  it("says Not a hex code for 1.5 seconds", () => {
    vi.useFakeTimers();
    renderFooter(SAMPLE_PALETTE);
    view.onInvalidHex();
    const footer = renderFooter(SAMPLE_PALETTE);
    expect(footer).toContain("Not a hex code");
    expect(footer).not.toContain("Sample palette");
    vi.advanceTimersByTime(1499);
    expect(renderFooter(SAMPLE_PALETTE)).toContain("Not a hex code");
    vi.advanceTimersByTime(1);
    const after = renderFooter(SAMPLE_PALETTE);
    expect(after).not.toContain("Not a hex code");
    expect(after).toContain("Sample palette");
  });

  it("replaces a copy confirmation, which then no longer clears it early", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.resolve() } });
    renderFooter(SAMPLE_PALETTE);
    await view.onCopy("#47726A");
    expect(renderFooter(SAMPLE_PALETTE)).toContain("Copied #47726A");
    vi.advanceTimersByTime(1000);
    view.onInvalidHex();
    const footer = renderFooter(SAMPLE_PALETTE);
    expect(footer).toContain("Not a hex code");
    expect(footer).not.toContain("Copied");
    vi.advanceTimersByTime(1000);
    expect(renderFooter(SAMPLE_PALETTE)).toContain("Not a hex code");
    vi.advanceTimersByTime(500);
    expect(renderFooter(SAMPLE_PALETTE)).not.toContain("Not a hex code");
  });
});
