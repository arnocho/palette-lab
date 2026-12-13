import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { PaletteView } from "./palette-view";

function render(colors: string[]) {
  return renderToStaticMarkup(
    <PaletteView
      colors={colors}
      onCopy={() => {}}
      onInsert={() => {}}
      onRemove={() => {}}
      onSet={() => {}}
      onInvalidHex={() => {}}
    />,
  );
}

const count = (html: string, label: string) => html.split(`aria-label="${label}`).length - 1;

describe("PaletteView remove button", () => {
  it("is absent at two bands", () => {
    const html = render(["#000000", "#FFFFFF"]);
    expect(count(html, "Remove color")).toBe(0);
    expect(count(html, "Copy color")).toBe(2);
  });

  it("is on every band above two", () => {
    expect(count(render(["#000000", "#808080", "#FFFFFF"]), "Remove color")).toBe(3);
  });
});

describe("PaletteView band text", () => {
  it("prints in the home's ink or white", () => {
    const html = render(["#FFD23F", "#7B2CBF"]);
    expect(html).toContain("color:#08060C");
    expect(html).toContain("color:#FFFFFF");
  });
});

describe("PaletteView hex code", () => {
  it("is a button named as its neighbours, showing the six digits, reached before copy", () => {
    const html = render([...SAMPLE_PALETTE]);
    expect(html).toMatch(/<button type="button" aria-label="Edit color 2, #47726A"[^>]*>47726A<\/button>/);
    expect(html.indexOf('"Edit color 1, ')).toBeLessThan(html.indexOf('"Copy color 1, '));
    expect(html.indexOf('"Copy color 1, ')).toBeLessThan(html.indexOf('"Edit color 2, '));
  });
});
