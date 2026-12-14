import { prerender } from "react-dom/static";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { normalizeHex } from "@/lib/color";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { HOME_WHITE, sheetsOf } from "@/lib/sheets";
import { KEYBOARD_SECTION_ID, SOURCE_URL } from "@/lib/site";
import AboutPage, { metadata, viewport } from "./page";

// next/font only runs inside the Next compiler.
vi.mock("next/font/google", () => ({
  Parkinsans: () => ({ className: "font-parkinsans", style: { fontFamily: "Parkinsans" } }),
}));

async function renderPage(searchParams: Record<string, string>): Promise<string> {
  const { prelude } = await prerender(
    <AboutPage params={Promise.resolve({})} searchParams={Promise.resolve(searchParams)} />,
  );
  return new Response(prelude).text();
}

const SAMPLE_HEXES = SAMPLE_PALETTE.map((raw) => `>${normalizeHex(raw)}<`);

function text(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Each match's captured color, in capitals as normalizeHex gives them. */
function colorsOf(html: string, pattern: RegExp): string[] {
  return [...html.matchAll(pattern)].map((m) => (m[1] ?? "").toUpperCase());
}

describe("About page", () => {
  let html = "";
  beforeAll(async () => {
    html = await renderPage({});
  });
  const { sheets } = sheetsOf(SAMPLE_PALETTE);

  /** Where each marker first appears, failing the test when one is missing. */
  function positions(markers: (string | RegExp)[]) {
    return markers.map((marker) => {
      const at = typeof marker === "string" ? html.indexOf(marker) : html.search(marker);
      expect(at, String(marker)).toBeGreaterThan(-1);
      return at;
    });
  }

  it("shows the headline, the sample bands, the actions, the keys, Open the palette and the source, in order", () => {
    const at = positions([
      "<h1",
      'aria-label="Sample palette"',
      ...SAMPLE_HEXES,
      "Generate a new palette",
      "Lock a color",
      "Edit a color",
      "Add a color",
      "Remove a color",
      "Copy a hex code",
      "See the eleven shades of a color",
      "Export the palette",
      "Undo and redo",
      `id="${KEYBOARD_SECTION_ID}"`,
      ">Space<",
      ">E<",
      ">Cmd or Ctrl+Z<",
      ">Shift+Cmd or Ctrl+Z<",
      ">Escape<",
      ">Tab and Shift+Tab<",
      ">Enter<",
      ">?<",
      /<a [^>]*href="\/palette"[^>]*>Open the palette</,
      `href="${SOURCE_URL}"`,
    ]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("has the home page's strip, with the name on the left and Home on the right, above the content", () => {
    const at = positions(["<header", "palette-lab<", /<a [^>]*href="\/"[^>]*>Home</, "<main"]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("is set in Parkinsans, light as the home page, with none of /palette's type or tokens", () => {
    expect(html).toMatch(/^<div[^>]*class="[^"]*font-parkinsans/);
    expect(viewport.themeColor).toBe(HOME_WHITE);
    expect(html).not.toMatch(/font-display|hex-code|text-paper|bg-paper|text-ink/);
  });

  it("lays the sample palette as five sheets, each overlap a half-strength copy of the sheet before it", () => {
    const palette = SAMPLE_PALETTE.map(normalizeHex);
    expect(colorsOf(html, /data-sheet="\d"[^>]*style="background-color:(#[0-9A-Fa-f]{6})/g)).toEqual(palette);
    // Veils go last to first, as on the home page: veil k carries sheet k's color.
    expect(colorsOf(html, /data-veil="\d"[^>]*style="background-color:(#[0-9A-Fa-f]{6})/g)).toEqual(
      palette.slice(0, 4).reverse(),
    );
    expect([...html.matchAll(/data-veil="(\d)"/g)].map((m) => m[1])).toEqual(["4", "3", "2", "1"]);
  });

  it("prints each hex code in the ink or white its sheet takes on the home page", () => {
    const list = html.slice(html.indexOf('aria-label="Sample palette"'), html.indexOf("</ol>"));
    expect(colorsOf(list, /<li[^>]*style="color:(#[0-9A-Fa-f]{6})"/g)).toEqual(sheets.map((sheet) => sheet.text));
    expect([...list.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => text(m[1] ?? ""))).toEqual(
      sheets.map((sheet) => sheet.hex),
    );
  });

  it("keeps its copy", () => {
    expect(text(html)).toBe(
      [
        "palette-lab",
        "Home",
        "Color palettes that fill the screen",
        "palette-lab shows a palette as bands of color, each with its hex code, and lets you change it in place.",
        ...sheets.map((sheet) => sheet.hex),
        "What you can do",
        "Generate a new palette with Generate.",
        "Lock a color with its padlock, so Generate keeps it.",
        "Edit a color: click its hex code and type a new one.",
        "Add a color between two bands with the + button where they meet.",
        "Remove a color with its × button.",
        "Copy a hex code with its copy button.",
        "See the eleven shades of a color with its shades button, and copy any of them.",
        "Export the palette as CSS variables, a Tailwind theme, JSON tokens, SCSS, Less, a hex list or an array of hex codes.",
        "Undo and redo up to 50 changes with Undo and Redo.",
        "Keyboard",
        "Space Generates a palette, when no control has focus.",
        "E Opens the export view.",
        "Cmd or Ctrl+Z Undoes the last change.",
        "Shift+Cmd or Ctrl+Z Redoes a change you undid.",
        "Escape Closes a view, or leaves a hex field without changing the color.",
        "Tab and Shift+Tab Move between controls.",
        "Enter Activates the control in focus, or applies a typed hex code.",
        "? Opens this page.",
        "Open the palette",
        "palette-lab is the test bench of a software factory. Source code",
      ].join(" "),
    );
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
    expect(page).not.toContain(">#FF0000<");
    const open = page.match(/<a [^>]*href="([^"]*)"[^>]*>Open the palette</g) ?? [];
    expect(open).toEqual([expect.stringContaining(`href="${address}"`)]);
  });

  it("has its own title and description", () => {
    expect(metadata.title).toBe("About palette-lab");
    for (const action of [/generate/i, /lock/i, /edit/i, /export/i]) {
      expect(metadata.description).toMatch(action);
    }
  });
});
