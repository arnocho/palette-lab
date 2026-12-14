// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { toCssVariables, toHexList, toJsonArray, toJsonTokens, toLess, toScss, toTailwindTheme } from "@/lib/export";
import { MAX_BANDS, SAMPLE_PALETTE } from "@/lib/palette";
import { ExportView } from "./export-view";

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

const TEN = [...SAMPLE_PALETTE, ...SAMPLE_PALETTE];

describe("ExportView", () => {
  let root: Root | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    document.body.replaceChildren();
  });

  function mount() {
    const onCopy = vi.fn();
    const onClose = vi.fn();
    const container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() => root?.render(<ExportView colors={TEN} status={null} onCopy={onCopy} onClose={onClose} />));
    return { onCopy, onClose };
  }

  const dialog = () => document.querySelector("dialog");
  const shown = () => document.querySelector("pre")?.textContent;
  const button = (name: string) =>
    [...document.querySelectorAll("button")].find((b) => b.textContent === name) ?? null;

  it("opens as a modal on CSS variables, the exact export, with focus inside", () => {
    expect(TEN).toHaveLength(MAX_BANDS);
    mount();
    expect(dialog()?.open).toBe(true);
    expect(dialog()?.contains(document.activeElement)).toBe(true);
    expect(shown()).toBe(toCssVariables(TEN));
    expect(button("CSS variables")?.getAttribute("aria-pressed")).toBe("true");
    expect(button("Tailwind theme")?.getAttribute("aria-pressed")).toBe("false");
  });

  it.each([
    ["Tailwind theme", toTailwindTheme],
    ["JSON tokens", toJsonTokens],
    ["SCSS", toScss],
    ["Less", toLess],
    ["Hex list", toHexList],
    ["Array", toJsonArray],
  ])("shows %s exactly as its export function returns it, and Copy hands that text on", (name, format) => {
    const { onCopy } = mount();
    act(() => button(name)?.click());
    expect(shown()).toBe(format(TEN));
    expect(button(name)?.getAttribute("aria-pressed")).toBe("true");
    expect(button("CSS variables")?.getAttribute("aria-pressed")).toBe("false");
    act(() => button("Copy")?.click());
    expect(onCopy).toHaveBeenCalledExactlyOnceWith(format(TEN), name);
  });

  it("offers the formats in order, Array last, then With shades", () => {
    mount();
    const names = [...document.querySelectorAll("button")].map((b) => b.textContent);
    expect(names.slice(names.indexOf("CSS variables"), names.indexOf("With shades") + 1)).toEqual([
      "CSS variables",
      "Tailwind theme",
      "JSON tokens",
      "SCSS",
      "Less",
      "Hex list",
      "Array",
      "With shades",
    ]);
  });

  it("starts without shades, keeps With shades across formats, and Copy hands on the shaded text", () => {
    const { onCopy } = mount();
    expect(button("With shades")?.getAttribute("aria-pressed")).toBe("false");
    expect(shown()).toBe(toCssVariables(TEN));
    act(() => button("With shades")?.click());
    expect(button("With shades")?.getAttribute("aria-pressed")).toBe("true");
    expect(shown()).toBe(toCssVariables(TEN, true));
    act(() => button("JSON tokens")?.click());
    expect(button("With shades")?.getAttribute("aria-pressed")).toBe("true");
    expect(shown()).toBe(toJsonTokens(TEN, true));
    act(() => button("Copy")?.click());
    expect(onCopy).toHaveBeenCalledExactlyOnceWith(toJsonTokens(TEN, true), "JSON tokens");
    act(() => button("With shades")?.click());
    expect(shown()).toBe(toJsonTokens(TEN));
  });

  it("opens without shades again after it was closed with them on", () => {
    mount();
    act(() => button("With shades")?.click());
    act(() => root?.unmount());
    mount();
    expect(button("With shades")?.getAttribute("aria-pressed")).toBe("false");
    expect(shown()).toBe(toCssVariables(TEN));
  });

  it("closes on Close", () => {
    const { onClose } = mount();
    act(() => button("Close")?.click());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes when the browser closes it, as on Escape", () => {
    const { onClose } = mount();
    act(() => dialog()?.dispatchEvent(new Event("close")));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
