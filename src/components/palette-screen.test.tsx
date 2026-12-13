import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { KEYBOARD_SECTION_ID, SOURCE_URL } from "@/lib/site";
import { PaletteScreen } from "./palette-screen";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

// The App Router's router only exists inside Next: these tests need where the screen sends the person.
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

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
  locked: readonly boolean[];
  onToggleLock: (index: number) => void;
  onShades: (index: number, opener: HTMLElement) => void;
};
const view = vi.hoisted(
  (): Edits => ({
    locked: [],
    onToggleLock: () => {},
    onShades: () => {},
    onCopy: async () => {},
    onInsert: () => {},
    onRemove: () => {},
    onSet: () => {},
    onInvalidHex: () => {},
  }),
);
// The export view is a dialog only a browser runs (see export-view.test.tsx); these tests need whether it is mounted
// and what the screen hands it.
type ExportProps = { colors: readonly string[]; onCopy: (text: string, name: string) => Promise<void>; onClose: () => void };
const exportView = vi.hoisted(() => ({ props: null as ExportProps | null }));
vi.mock("@/components/export-view", () => ({
  ExportView: (props: ExportProps) => {
    exportView.props = props;
    return null;
  },
}));

// The shades view is a dialog too (see shades-view.test.tsx): these tests need what the screen hands it.
type ShadesProps = {
  color: string;
  index: number;
  onCopy: (hex: string) => Promise<void>;
  onClose: () => void;
};
const shadesView = vi.hoisted(() => ({ props: null as ShadesProps | null }));
vi.mock("@/components/shades-view", () => ({
  ShadesView: (props: ShadesProps) => {
    shadesView.props = props;
    return null;
  },
}));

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

// The page, as the target of a key pressed while nothing else has focus.
const page = vi.hoisted(() => ({ body: { tag: "body" }, documentElement: { tag: "html" } }));

// The screen's keydown listener, from the last render: each render subscribes again.
let onKeyDown: (event: KeyboardEvent) => void = () => {};

// A history of one entry, the address as opened: pushState adds an entry, replaceState overwrites the current one.
function openAt(address: string, hash = "") {
  const entries = [address];
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", {
    addEventListener: (type: string, listener: (event: KeyboardEvent) => void) => {
      if (type === "keydown") onKeyDown = listener;
    },
    removeEventListener: () => {},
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
  exportView.props = null;
  shadesView.props = null;
  router.push.mockReset();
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

/** Presses a key on the given target and says whether the screen kept the browser's own effect from running. */
function press(target: unknown, init: Partial<KeyboardEvent> = {}): boolean {
  let prevented = false;
  onKeyDown({
    key: " ",
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    target,
    preventDefault: () => {
      prevented = true;
    },
    ...init,
  } as KeyboardEvent);
  return prevented;
}

type ButtonProps = { children?: ReactNode; onClick?: () => void; "aria-disabled"?: boolean; ref?: { current: unknown } };

/** The strip's button with this label, from a render of the screen's own element tree with the mocked hooks above. */
function actionButton(colors: readonly string[], label: string): ButtonProps {
  state.next = 0;
  const find = (node: ReactNode): ButtonProps | undefined => {
    if (Array.isArray(node)) return node.map(find).find(Boolean);
    if (!isValidElement(node)) return undefined;
    const props = (node as ReactElement<ButtonProps>).props;
    return node.type === "button" && props.children === label ? props : find(props.children);
  };
  const button = find(PaletteScreen({ colors }));
  if (!button) throw new Error(`No ${label} button`);
  return button;
}

/** The screen's Generate button. */
function generateButton(colors: readonly string[]): ButtonProps {
  return actionButton(colors, "Generate");
}

function colorsIn(address: string | undefined): string[] {
  return new URLSearchParams(address?.split("?")[1]).get("colors")?.split("-") ?? [];
}

describe("PaletteScreen ?", () => {
  const opened = ["#FF0000", "#00FF00", "#0000FF"];

  it("opens the Keyboard section of the about page", () => {
    renderFooter(SAMPLE_PALETTE);
    expect(press(page.body, { key: "?", shiftKey: true })).toBe(true);
    expect(router.push).toHaveBeenCalledExactlyOnceWith(`/about#${KEYBOARD_SECTION_ID}`);
  });

  it("carries the palette on screen, as the About link does", () => {
    renderFooter(opened);
    view.onSet(0, "#123456");
    renderFooter(opened);
    press({ tag: "button", closest: () => null }, { key: "?", shiftKey: true });
    expect(router.push).toHaveBeenCalledExactlyOnceWith(`/about?colors=123456-00FF00-0000FF#${KEYBOARD_SECTION_ID}`);
  });

  it.each([
    ["a text field", { tag: "input", closest: () => ({ tag: "input" }) }, {}],
    ["a held key", page.body, { repeat: true }],
    ["Ctrl", page.body, { ctrlKey: true }],
    ["Cmd", page.body, { metaKey: true }],
    ["Alt", page.body, { altKey: true }],
  ])("leaves ? alone on %s", (_, target, init) => {
    renderFooter(opened);
    expect(press(target, { key: "?", shiftKey: true, ...init })).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does nothing while a view is open", () => {
    renderFooter(opened);
    press(page.body, { key: "e" });
    renderFooter(opened);
    expect(press(page.body, { key: "?", shiftKey: true })).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("PaletteScreen Generate", () => {
  const opened = ["#FF0000", "#00FF00", "#0000FF"];

  it("shows Generate as a button after the status", () => {
    const strip = renderFooter(opened);
    const generate = strip.search(/<button type="button"[^>]*>Generate<\/button>/);
    expect(generate).toBeGreaterThan(strip.indexOf('role="status"'));
  });

  it("replaces every color on a click on Generate, keeps the count and says New palette", () => {
    const entries = openAt("/palette?opened");
    actionButton(opened, "Generate").onClick?.();
    const strip = renderFooter(opened);
    const colors = colorsIn(entries[0]);
    expect(colors).toHaveLength(opened.length);
    expect(colors).not.toEqual(["FF0000", "00FF00", "0000FF"]);
    expect(strip).toContain("New palette");
  });

  it.each([
    ["the body", page.body],
    ["the page", page.documentElement],
  ])("replaces every color on Space when %s has focus, keeps the count and says New palette", (_, target) => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    expect(press(target)).toBe(true);
    const strip = renderFooter(opened);
    const colors = colorsIn(entries[0]);
    expect(entries).toHaveLength(1);
    expect(colors).toHaveLength(opened.length);
    expect(colors).not.toEqual(["FF0000", "00FF00", "0000FF"]);
    expect(strip).toContain(`href="/about?colors=${colors.join("-")}"`);
    expect(strip).toContain("New palette");
  });

  it.each([
    ["a button", { tag: "button" }, {}],
    ["a link", { tag: "a" }, {}],
    ["a text field", { tag: "input" }, {}],
    ["a held key", page.body, { repeat: true }],
    ["Ctrl", page.body, { ctrlKey: true }],
    ["Meta", page.body, { metaKey: true }],
    ["Alt", page.body, { altKey: true }],
    ["another key", page.body, { key: "Enter" }],
  ])("leaves Space alone on %s", (_, target, init) => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    expect(press(target, init)).toBe(false);
    expect(renderFooter(opened)).not.toContain("New palette");
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
  });

  it("says New palette for 1.5 seconds", () => {
    vi.useFakeTimers();
    renderFooter(opened);
    press(page.body);
    expect(renderFooter(opened)).toContain("New palette");
    vi.advanceTimersByTime(1499);
    expect(renderFooter(opened)).toContain("New palette");
    vi.advanceTimersByTime(1);
    expect(renderFooter(opened)).not.toContain("New palette");
  });

  it("replaces a copy confirmation with New palette for a full 1.5 seconds", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => {} } });
    renderFooter(opened);
    await view.onCopy("#FF0000");
    expect(renderFooter(opened)).toContain("Copied #FF0000");
    vi.advanceTimersByTime(1000);
    press(page.body);
    const strip = renderFooter(opened);
    expect(strip).toContain("New palette");
    expect(strip).not.toContain("Copied");
    vi.advanceTimersByTime(1000);
    expect(renderFooter(opened)).toContain("New palette");
    vi.advanceTimersByTime(500);
    expect(renderFooter(opened)).not.toContain("New palette");
  });
});

describe("PaletteScreen locks", () => {
  const opened = ["#FF0000", "#00FF00", "#0000FF"];

  it("keeps a locked band's color on Generate and changes the others", () => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    view.onToggleLock(1);
    actionButton(opened, "Generate").onClick?.();
    const strip = renderFooter(opened);
    const colors = colorsIn(entries[0]);
    expect(colors).toHaveLength(3);
    expect(colors[1]).toBe("00FF00");
    expect(colors).not.toEqual(["FF0000", "00FF00", "0000FF"]);
    expect(strip).toContain("New palette");
  });

  it("changes nothing with every band locked and says All colors are locked", () => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    for (const index of [0, 1, 2]) view.onToggleLock(index);
    actionButton(opened, "Generate").onClick?.();
    let strip = renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
    expect(strip).toContain("All colors are locked");
    expect(strip).not.toContain("New palette");
    expect(press(page.body)).toBe(true);
    strip = renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
    expect(strip).toContain("All colors are locked");
  });

  it("follows its band through add, remove and edit, and a new band is unlocked", () => {
    const [F, T] = [false, true];
    renderFooter(SAMPLE_PALETTE);
    view.onToggleLock(1);
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, T, F, F, F]);
    view.onInsert(0);
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, F, T, F, F, F]);
    view.onInsert(2);
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, F, T, F, F, F, F]);
    view.onRemove(0);
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, T, F, F, F, F]);
    view.onSet(1, "#123456");
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, T, F, F, F, F]);
    view.onToggleLock(1);
    renderFooter(SAMPLE_PALETTE);
    expect(view.locked).toEqual([F, F, F, F, F, F]);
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

describe("PaletteScreen Export", () => {
  const opened = ["#FF0000", "#00FF00", "#0000FF"];

  /** Renders the screen and says whether the export view is mounted in it. */
  function isOpen(): boolean {
    exportView.props = null;
    renderFooter(opened);
    return exportView.props !== null;
  }

  it("shows Export as a button after Generate", () => {
    const strip = renderFooter(opened);
    const generate = strip.search(/<button type="button"[^>]*>Generate<\/button>/);
    expect(strip.search(/<button type="button"[^>]*>Export<\/button>/)).toBeGreaterThan(generate);
  });

  it("opens the view on a click on Export, on the palette on screen", () => {
    expect(isOpen()).toBe(false);
    actionButton(opened, "Export").onClick?.();
    expect(isOpen()).toBe(true);
    expect(exportView.props?.colors).toEqual(opened);
  });

  it.each([
    ["e on the page", "e", page.body],
    ["E on a button", "E", { tag: "button", closest: () => null }],
  ])("opens the view on %s", (_, key, target) => {
    renderFooter(opened);
    expect(press(target, { key })).toBe(false);
    expect(isOpen()).toBe(true);
  });

  it.each([
    ["a text field", { tag: "input", closest: () => ({ tag: "input" }) }, {}],
    ["a held key", page.body, { repeat: true }],
    ["Ctrl", page.body, { ctrlKey: true }],
  ])("leaves E alone on %s", (_, target, init) => {
    renderFooter(opened);
    press(target, { key: "e", ...init });
    expect(isOpen()).toBe(false);
  });

  it("lets no palette key act while the view is open", () => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    view.onSet(0, "#123456");
    press(page.body, { key: "e" });
    expect(isOpen()).toBe(true);
    expect(press(page.body)).toBe(false);
    expect(press(page.body, { key: "z", metaKey: true })).toBe(false);
    expect(renderFooter(opened)).not.toContain("New palette");
    expect(entries).toEqual(["/palette?colors=123456-00FF00-0000FF"]);
  });

  it("closes the view on its onClose, and E opens it again", () => {
    renderFooter(opened);
    press(page.body, { key: "e" });
    expect(isOpen()).toBe(true);
    exportView.props?.onClose();
    expect(isOpen()).toBe(false);
    press(page.body, { key: "e" });
    expect(isOpen()).toBe(true);
  });

  it("gives focus back to Export when the view closes", () => {
    const focus = vi.fn();
    const button = actionButton(opened, "Export");
    // Server rendering attaches no refs: the ref the screen keeps for Export gets a stand-in button.
    if (button.ref) button.ref.current = { focus };
    button.onClick?.();
    expect(isOpen()).toBe(true);
    expect(focus).not.toHaveBeenCalled();
    exportView.props?.onClose();
    expect(focus).toHaveBeenCalledOnce();
    expect(isOpen()).toBe(false);
  });

  it("copies the text it is handed and names the format for 1.5 seconds", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    renderFooter(opened);
    press(page.body, { key: "e" });
    expect(isOpen()).toBe(true);
    await exportView.props?.onCopy("@theme {}\n", "Tailwind theme");
    expect(writeText).toHaveBeenCalledExactlyOnceWith("@theme {}\n");
    expect(renderFooter(opened)).toContain("Copied Tailwind theme");
    vi.advanceTimersByTime(1499);
    expect(renderFooter(opened)).toContain("Copied Tailwind theme");
    vi.advanceTimersByTime(1);
    expect(renderFooter(opened)).not.toContain("Copied");
  });

  it("says nothing when the browser refuses the clipboard", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    renderFooter(opened);
    press(page.body, { key: "e" });
    expect(isOpen()).toBe(true);
    await exportView.props?.onCopy(":root {}\n", "CSS variables");
    expect(renderFooter(opened)).not.toContain("Copied");
  });
});

describe("PaletteScreen shades", () => {
  /** Renders the screen and gives what it hands the shades view, or null when the view is closed. */
  function shown(): ShadesProps | null {
    shadesView.props = null;
    renderFooter(SAMPLE_PALETTE);
    return shadesView.props;
  }

  /** Opens the shades of the second band, from a stand-in for its button. */
  function openSecond(focus = () => {}) {
    renderFooter(SAMPLE_PALETTE);
    view.onShades(1, { focus } as unknown as HTMLElement);
    renderFooter(SAMPLE_PALETTE);
  }

  it("opens on the band's color and position", () => {
    expect(shown()).toBeNull();
    openSecond();
    expect(shown()).toMatchObject({ color: "#47726A", index: 1 });
  });

  it("lets no palette key act while the view is open", () => {
    const entries = openAt("/palette");
    openSecond();
    expect(press(page.body)).toBe(false);
    expect(press(page.body, { key: "z", metaKey: true })).toBe(false);
    press(page.body, { key: "e" });
    expect(renderFooter(SAMPLE_PALETTE)).not.toContain("New palette");
    expect(exportView.props).toBeNull();
    expect(entries).toEqual(["/palette"]);
  });

  it("closes on its onClose and gives focus back to the band's shades button", () => {
    const focus = vi.fn();
    openSecond(focus);
    shown()?.onClose();
    expect(focus).toHaveBeenCalledOnce();
    expect(shown()).toBeNull();
  });

  it("copies a shade and says Copied with its code for 1.5 seconds", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    openSecond();
    await shown()?.onCopy("#1B3530");
    expect(writeText).toHaveBeenCalledExactlyOnceWith("#1B3530");
    expect(renderFooter(SAMPLE_PALETTE)).toContain("Copied #1B3530");
    vi.advanceTimersByTime(1500);
    expect(renderFooter(SAMPLE_PALETTE)).not.toContain("Copied");
  });

  it("says nothing when the browser refuses the clipboard", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    openSecond();
    await shown()?.onCopy("#1B3530");
    expect(renderFooter(SAMPLE_PALETTE)).not.toContain("Copied");
  });
});

describe("PaletteScreen undo and redo", () => {
  const opened = ["#FF0000", "#00FF00", "#0000FF"];

  /** What Undo must give back: the address, which holds the colors in order, and the locks. */
  function shown(entries: string[]) {
    renderFooter(opened);
    return { address: entries[0], locked: view.locked };
  }
  const undoButton = () => actionButton(opened, "Undo");
  const redoButton = () => actionButton(opened, "Redo");

  it.each([
    ["a generation", () => generateButton(opened).onClick?.()],
    ["an edited color", () => view.onSet(0, "#123456")],
    ["an added band", () => view.onInsert(0)],
    ["a removed band", () => view.onRemove(1)],
    ["a lock", () => view.onToggleLock(0)],
    ["an unlock", () => view.onToggleLock(1)],
  ])("puts the palette back after %s, and Redo applies it again", (_, change) => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    view.onToggleLock(1);
    const before = shown(entries);
    change();
    const after = shown(entries);
    expect(after).not.toEqual(before);
    undoButton().onClick?.();
    expect(shown(entries)).toEqual(before);
    redoButton().onClick?.();
    expect(shown(entries)).toEqual(after);
    expect(entries).toHaveLength(1);
  });

  it("empties what could be redone on a new change after an undo", () => {
    renderFooter(opened);
    view.onSet(0, "#123456");
    undoButton().onClick?.();
    expect(redoButton()["aria-disabled"]).toBe(false);
    renderFooter(opened);
    view.onSet(1, "#654321");
    expect(redoButton()["aria-disabled"]).toBe(true);
  });

  it.each([
    ["the color already there", "#FF0000"],
    ["the same color in another case", "#ff0000"],
  ])("adds no step for %s", (_, hex) => {
    renderFooter(opened);
    view.onSet(0, hex);
    expect(undoButton()["aria-disabled"]).toBe(true);
  });

  it("adds no step for Generate with every band locked", () => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    for (const index of [0, 1, 2]) view.onToggleLock(index);
    generateButton(opened).onClick?.();
    // Three undos take back the three locks; a step for the Generate would leave a fourth.
    for (let i = 0; i < 3; i++) undoButton().onClick?.();
    renderFooter(opened);
    expect(view.locked).toEqual([false, false, false]);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
    expect(undoButton()["aria-disabled"]).toBe(true);
  });

  it("takes back at least fifty changes", () => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    for (let i = 1; i <= 55; i++) {
      view.onSet(0, `#0000${i.toString(16).padStart(2, "0").toUpperCase()}`);
      renderFooter(opened);
    }
    for (let i = 0; i < 50; i++) undoButton().onClick?.();
    renderFooter(opened);
    expect(colorsIn(entries[0])[0]).toBe("000005");
    expect(undoButton()["aria-disabled"]).toBe(true);
  });

  it("shows Undo and Redo after Generate, unavailable and inert with nothing to step", () => {
    const entries = openAt("/palette?opened");
    const strip = renderFooter(opened);
    const generate = strip.indexOf(">Generate</button>");
    const undo = strip.search(/<button type="button" aria-disabled="true"[^>]*>Undo<\/button>/);
    const redo = strip.search(/<button type="button" aria-disabled="true"[^>]*>Redo<\/button>/);
    expect(undo).toBeGreaterThan(generate);
    expect(redo).toBeGreaterThan(undo);
    undoButton().onClick?.();
    redoButton().onClick?.();
    const after = renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
    expect(after).not.toContain("Undone");
    expect(after).not.toContain("Redone");
  });

  it.each([
    ["Cmd", { metaKey: true }],
    ["Ctrl", { ctrlKey: true }],
  ])("undoes on %s+Z and redoes on Shift+%s+Z", (_, modifier) => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    view.onSet(0, "#123456");
    renderFooter(opened);
    expect(press(page.body, { key: "z", ...modifier })).toBe(true);
    renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=FF0000-00FF00-0000FF"]);
    expect(press({ tag: "button", closest: () => null }, { key: "Z", shiftKey: true, ...modifier })).toBe(true);
    renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=123456-00FF00-0000FF"]);
  });

  it.each([
    ["in a text field", { tag: "input", closest: () => ({ tag: "input" }) }, { metaKey: true }],
    ["with Alt", page.body, { ctrlKey: true, altKey: true }],
    ["without Cmd or Ctrl", page.body, {}],
  ])("leaves Z alone %s", (_, target, init) => {
    const entries = openAt("/palette?opened");
    renderFooter(opened);
    view.onSet(0, "#123456");
    renderFooter(opened);
    expect(press(target, { key: "z", ...init })).toBe(false);
    renderFooter(opened);
    expect(entries).toEqual(["/palette?colors=123456-00FF00-0000FF"]);
  });

  it.each([
    ["Undone", () => undoButton().onClick?.()],
    ["Redone", () => redoButton().onClick?.()],
  ])("says %s for 1.5 seconds", (message, step) => {
    vi.useFakeTimers();
    renderFooter(opened);
    view.onSet(0, "#123456");
    if (message === "Redone") undoButton().onClick?.();
    vi.advanceTimersByTime(1500);
    step();
    expect(renderFooter(opened)).toContain(message);
    vi.advanceTimersByTime(1499);
    expect(renderFooter(opened)).toContain(message);
    vi.advanceTimersByTime(1);
    expect(renderFooter(opened)).not.toContain(message);
  });
});
