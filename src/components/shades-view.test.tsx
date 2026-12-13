// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SHADE_STEPS, shadeScale } from "@/lib/shades";
import { ShadesView } from "./shades-view";

// React only flushes updates inside act() when it is told it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has the dialog element but none of its behaviour: these do what the browser does to `open`, and close fires
// the close event, as it does after Escape.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

describe("ShadesView", () => {
  let root: Root | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    document.body.replaceChildren();
  });

  function mount(color = "#47726A") {
    const onCopy = vi.fn();
    const onClose = vi.fn();
    const container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => root?.render(<ShadesView color={color} index={1} status={null} onCopy={onCopy} onClose={onClose} />));
    return { onCopy, onClose };
  }

  const dialog = () => document.querySelector("dialog");
  const shades = () => [...document.querySelectorAll<HTMLButtonElement>('button[aria-label^="Copy shade"]')];
  const close = () => document.querySelector<HTMLButtonElement>('button[aria-label="Close"]');

  it("opens as a modal named for the band, with focus on the shade that holds the color", () => {
    mount();
    expect(dialog()?.open).toBe(true);
    expect(dialog()?.getAttribute("aria-label")).toBe("Shades of color 2, #47726A");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Copy shade 600, #47726A, base");
  });

  it("shows the eleven shades of the scale, 50 to 950, each with its step and its code", () => {
    mount();
    const scale = shadeScale("#47726A");
    expect(shades()).toHaveLength(11);
    shades().forEach((button, i) => {
      const base = SHADE_STEPS[i] === 600 ? ", base" : "";
      expect(button.getAttribute("aria-label")).toBe(`Copy shade ${SHADE_STEPS[i]}, ${scale[i]}${base}`);
      expect(button.textContent).toBe(`${SHADE_STEPS[i]}${scale[i]?.slice(1)}${base ? "base" : ""}`);
    });
  });

  it.each([
    ["#FFFFFF", 50],
    ["#000000", 950],
  ])("marks only the step that holds %s with base", (color, step) => {
    mount(color);
    const marked = shades().filter((b) => b.textContent?.endsWith("base"));
    expect(marked.map((b) => b.getAttribute("aria-label"))).toEqual([`Copy shade ${step}, ${color}, base`]);
  });

  it("prints each shade in ink or white, whichever reads on it", () => {
    mount();
    // 50 of #47726A is #D8FFF7, light; 950 is #00201C, dark.
    expect(shades()[0]?.style.color).toBe("rgb(8, 6, 12)");
    expect(shades()[10]?.style.color).toBe("rgb(255, 255, 255)");
  });

  it("hands a clicked shade's code to onCopy", () => {
    const { onCopy } = mount();
    act(() => shades()[0]?.click());
    expect(onCopy).toHaveBeenCalledExactlyOnceWith(shadeScale("#47726A")[0]);
  });

  it("puts Close first, so Tab reaches it before the shades", () => {
    mount();
    const buttons = [...document.querySelectorAll("button")];
    expect(buttons[0]).toBe(close());
  });

  it("closes on Close", () => {
    const { onClose } = mount();
    act(() => close()?.click());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes when the browser closes it, as on Escape", () => {
    const { onClose } = mount();
    act(() => dialog()?.dispatchEvent(new Event("close")));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
