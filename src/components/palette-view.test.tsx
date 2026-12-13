// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { removeAt, SAMPLE_PALETTE, setAt } from "@/lib/palette";
import { PaletteView } from "./palette-view";

function render(colors: string[], locked: boolean[] = colors.map(() => false)) {
  return renderToStaticMarkup(
    <PaletteView
      colors={colors}
      locked={locked}
      onCopy={() => {}}
      onInsert={() => {}}
      onRemove={() => {}}
      onSet={() => {}}
      onInvalidHex={() => {}}
      onToggleLock={() => {}}
      onShades={() => {}}
    />,
  );
}

const count = (html: string, label: string) => html.split(`aria-label="${label}`).length - 1;

describe("PaletteView remove button", () => {
  it("is absent at two bands", () => {
    const html = render(["#000000", "#FFFFFF"]);
    expect(count(html, "Remove color")).toBe(0);
    expect(count(html, "Copy color")).toBe(2);
    expect(count(html, "Lock color")).toBe(2);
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

describe("PaletteView lock button", () => {
  it("names the lock by what it does, right after copy and before remove", () => {
    const html = render([...SAMPLE_PALETTE], [false, true, false, false, false]);
    expect(count(html, "Lock color 1, #243B4A")).toBe(1);
    expect(count(html, "Unlock color 2, #47726A")).toBe(1);
    expect(html.indexOf('"Copy color 2, ')).toBeLessThan(html.indexOf('"Unlock color 2, '));
    expect(html.indexOf('"Unlock color 2, ')).toBeLessThan(html.indexOf('"Remove color 2, '));
    expect(html.indexOf('"Remove color 2, ')).toBeLessThan(html.indexOf('"Edit color 3, '));
  });
});

describe("PaletteView shades button", () => {
  it("is on every band, named by its color, after lock and before remove", () => {
    const html = render([...SAMPLE_PALETTE]);
    expect(count(html, "Shades of color")).toBe(5);
    expect(html.indexOf('"Lock color 2, ')).toBeLessThan(html.indexOf('"Shades of color 2, #47726A"'));
    expect(html.indexOf('"Shades of color 2, #47726A"')).toBeLessThan(html.indexOf('"Remove color 2, '));
  });

  it("stays at two bands, where remove goes", () => {
    expect(count(render(["#000000", "#FFFFFF"]), "Shades of color")).toBe(2);
  });
});

// React only flushes updates inside act() when it is told it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("PaletteView hex field", () => {
  let root: Root | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    document.body.replaceChildren();
  });

  // Keeps the palette in state, as the screen does, so a set color or a removed band renders again.
  function mount(colors: readonly string[]) {
    const onSet = vi.fn();
    const onCopy = vi.fn();
    const onInvalidHex = vi.fn();
    const onToggleLock = vi.fn();
    const onShades = vi.fn();
    function Harness() {
      const [palette, setPalette] = useState(colors);
      const [locked, setLocked] = useState(colors.map(() => false));
      return (
        <PaletteView
          colors={palette}
          locked={locked}
          onCopy={onCopy}
          onInsert={() => {}}
          onRemove={(index) => setPalette((current) => removeAt(current, index))}
          onSet={(index, hex) => {
            onSet(index, hex);
            setPalette((current) => setAt(current, index, hex));
          }}
          onInvalidHex={onInvalidHex}
          onToggleLock={(index) => {
            onToggleLock(index);
            setLocked((current) => current.map((l, i) => (i === index ? !l : l)));
          }}
          onShades={onShades}
        />
      );
    }
    const container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => root?.render(<Harness />));
    return { onSet, onCopy, onInvalidHex, onToggleLock, onShades };
  }

  const control = (label: string) => document.querySelector<HTMLElement>(`[aria-label^="${label}"]`);
  const field = () => document.querySelector("input");

  function open(band: number) {
    act(() => control(`Edit color ${band},`)?.click());
    const input = field();
    if (!input) throw new Error("The field did not open");
    return input;
  }

  function press(input: HTMLInputElement, key: string, value?: string) {
    if (value !== undefined) input.value = value;
    act(() => input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
  }

  it("opens on a click with the six digits selected, taking up to seven characters", () => {
    mount(SAMPLE_PALETTE);
    const input = open(2);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("47726A");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 6]);
    expect(input.maxLength).toBe(7);
  });

  it("sets the band on Enter and gives focus back to its hex code", () => {
    const { onSet } = mount(SAMPLE_PALETTE);
    press(open(1), "Enter", "#47726a");
    expect(onSet).toHaveBeenCalledExactlyOnceWith(0, "#47726A");
    expect(field()).toBeNull();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Edit color 1, #47726A");
  });

  it("keeps the color on Escape, through the blur that follows, with focus on the hex code", () => {
    const { onSet } = mount(SAMPLE_PALETTE);
    press(open(3), "Escape", "FF0000");
    expect(field()).toBeNull();
    expect(onSet).not.toHaveBeenCalled();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Edit color 3, #D9C27E");
  });

  it("keeps the field open on an invalid Enter and reports it", () => {
    const { onSet, onInvalidHex } = mount(SAMPLE_PALETTE);
    const input = open(2);
    press(input, "Enter", "zz");
    expect(onInvalidHex).toHaveBeenCalledOnce();
    expect(onSet).not.toHaveBeenCalled();
    expect(field()).toBe(input);
  });

  it("applies a valid code on leaving, and focus stays on the control the person went to", () => {
    const { onSet, onCopy } = mount(SAMPLE_PALETTE);
    const input = open(4);
    input.value = "#47726a";
    const copy = control("Copy color 4,");
    act(() => copy?.focus());
    expect(onSet).toHaveBeenCalledExactlyOnceWith(3, "#47726A");
    expect(field()).toBeNull();
    expect(document.activeElement).toBe(copy);
    expect(copy?.getAttribute("aria-label")).toBe("Copy color 4, #47726A");
    act(() => copy?.click());
    expect(onCopy).toHaveBeenCalledWith("#47726A");
  });

  it("drops an invalid code on leaving", () => {
    const { onSet } = mount(SAMPLE_PALETTE);
    const input = open(4);
    input.value = "zz";
    act(() => control("Copy color 4,")?.focus());
    expect(onSet).not.toHaveBeenCalled();
    expect(field()).toBeNull();
    expect(control("Edit color 4,")?.textContent).toBe("E98A5B");
  });

  it("gives focus to the copy button of the band that takes a removed band's place", () => {
    mount(SAMPLE_PALETTE);
    act(() => control("Remove color 2,")?.click());
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Copy color 2, #D9C27E");
  });

  it("toggles a band's lock, and the button keeps focus under its new name", () => {
    const { onToggleLock } = mount(SAMPLE_PALETTE);
    const lock = control("Lock color 2,");
    act(() => lock?.focus());
    act(() => lock?.click());
    expect(onToggleLock).toHaveBeenCalledExactlyOnceWith(1);
    expect(document.activeElement).toBe(lock);
    expect(lock?.getAttribute("aria-label")).toBe("Unlock color 2, #47726A");
  });

  it("hands the shades button's band and the button itself to onShades", () => {
    const { onShades } = mount(SAMPLE_PALETTE);
    const shades = control("Shades of color 2, #47726A");
    act(() => shades?.click());
    expect(onShades).toHaveBeenCalledExactlyOnceWith(1, shades);
  });
});
