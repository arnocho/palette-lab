import { type RefObject, useEffect, useRef } from "react";
import { wordMayBeCovered } from "@/lib/sheets";

// Near an overlap, the upper sheet reaches further over the one before it and the color between them grows.
// The print never moves, and the reach stops short of any small print, so nothing readable or clickable is
// covered. Ported from docs/prototypes/home-overprint-sheets/app.js; the numbers are the model's.

const EASE_MS = 120;
const TOUCH_HOLD_MS = 900;

/** The leading edge of a sheet (left edge in columns, top edge in rows) as a function of the other axis. */
type Edge = (along: number) => number;

type Seam = {
  /** The print of the sheet the next one reaches over. */
  below: HTMLElement;
  /** The print of the next sheet, whose box is the next sheet's box at rest. */
  next: HTMLElement;
  /** The next sheet's colour layer, which takes `--g`. */
  over: HTMLElement;
  edge: Edge;
  at: number;
  lean: number;
  limit: number;
  open: number;
  want: number;
};

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function lean(el: Element): number {
  return parseFloat(getComputedStyle(el).rotate) || 0;
}

/**
 * Widens an overlap near the pointer, for a moment after a tap, and fully while its code has keyboard focus.
 * Sets `--g` on sheets 2 to 5. Off while the sheets arrive and under reduced motion.
 */
export function useOverlapReach(
  stageRef: RefObject<HTMLElement | null>,
  palette: readonly string[],
  arriving: boolean,
) {
  const paletteRef = useRef(palette);
  const refit = useRef(() => {});

  useEffect(() => {
    paletteRef.current = palette;
    refit.current();
  }, [palette]);

  useEffect(() => {
    const host = stageRef.current;
    if (!host || arriving) return;
    const stage: HTMLElement = host;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sheets = [...stage.querySelectorAll<HTMLElement>("[data-sheet]")];
    const plates = [...stage.querySelectorAll<HTMLElement>("[data-plate]")];
    const seams: Seam[] = plates.slice(0, -1).flatMap((below, k) => {
      const next = plates[k + 1];
      const over = sheets[k + 1];
      return next && over ? [{ below, next, over, edge: () => 0, at: 0, lean: 0, limit: 0, open: 0, want: 0 }] : [];
    });

    let rows = false;
    let drift = 0;
    let W = 0;
    let H = 0;
    let pointer: { x: number; y: number; release: boolean } | null = null;
    let holdUntil = 0;
    let focusSeam = -1;
    let raf = 0;
    let last = 0;

    function edgeOf(plate: HTMLElement): Edge {
      const [ox = 0, oy = 0] = getComputedStyle(plate).transformOrigin.split(" ").map(parseFloat);
      const r = (lean(plate) * Math.PI) / 180;
      const px = plate.offsetLeft + ox;
      const py = plate.offsetTop + oy;
      const sin = Math.sin(r);
      const cos = Math.cos(r);
      return rows
        ? (x) => py + ((x - px - oy * sin) / cos) * sin - oy * cos
        : (y) => px - ox * cos - ((y - py + ox * sin) / cos) * sin;
    }

    function measure() {
      rows = getComputedStyle(stage).getPropertyValue("--rows").trim() === "1";
      drift = parseFloat(getComputedStyle(seams[0]?.over ?? stage).getPropertyValue("--drift")) || 0;
      W = stage.clientWidth;
      H = stage.clientHeight;
      for (const seam of seams) {
        const { below: a, next: b } = seam;
        seam.edge = edgeOf(b);
        seam.at = rows
          ? (a.offsetTop + a.offsetHeight + b.offsetTop) / 2
          : (a.offsetLeft + a.offsetWidth + b.offsetLeft) / 2;
        seam.lean = (lean(a) + lean(b)) / 2;
      }
    }

    const reach = () => (rows ? H * 0.085 : W * 0.115);
    const travel = () => (rows ? Math.min(H * 0.032, 28) : Math.min(W * 0.03, 46));

    // Room between print on a sheet and the edge that comes over it. In rows the next sheet can also rise
    // by the drift, so that much is kept free as well.
    function room(el: Element, edge: Edge, box: DOMRect): number {
      const r = el.getBoundingClientRect();
      return rows
        ? Math.min(edge(r.left - box.left), edge(r.right - box.left)) - (r.bottom - box.top) - drift
        : Math.min(edge(r.top - box.top), edge(r.bottom - box.top)) - (r.right - box.left);
    }

    // Small print is never covered. A headline word may be, as long as it still reads on the color between.
    function fit() {
      const box = stage.getBoundingClientRect();
      seams.forEach((seam, k) => {
        let cap = travel();
        for (const el of seam.below.querySelectorAll("[data-small]")) {
          cap = Math.min(cap, room(el, seam.edge, box) - 6);
        }
        const word = seam.below.querySelector("[data-word]");
        if (word && !wordMayBeCovered(paletteRef.current, k)) cap = Math.min(cap, room(word, seam.edge, box) - 4);
        seam.limit = Math.max(0, cap);
      });
    }

    function place() {
      for (const seam of seams) {
        const g = seam.limit * seam.open;
        seam.over.style.setProperty("--g", g < 0.05 ? "0px" : `${g.toFixed(2)}px`);
      }
    }

    function aim() {
      seams.forEach((seam, k) => {
        let v = 0;
        if (pointer) {
          const tan = Math.tan((seam.lean * Math.PI) / 180);
          const d = rows
            ? Math.abs(pointer.y - (seam.at + (pointer.x - W / 2) * tan))
            : Math.abs(pointer.x - (seam.at - (pointer.y - H / 2) * tan));
          v = smooth(1 - d / reach());
        }
        seam.want = focusSeam === k ? 1 : v;
      });
    }

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(64, now - (last || now));
      last = now;
      if (pointer?.release && now > holdUntil) pointer = null;
      aim();
      let busy = Boolean(pointer?.release);
      const ease = 1 - Math.exp(-dt / EASE_MS);
      for (const seam of seams) {
        seam.open += (seam.want - seam.open) * ease;
        if (Math.abs(seam.want - seam.open) < 0.002) seam.open = seam.want;
        else busy = true;
      }
      place();
      if (busy) run();
      else last = 0;
    }

    function run() {
      if (raf || reduce.matches) return;
      // Starting from rest: measure afresh, so a resize or a late font needs no listener of its own.
      if (!last) {
        measure();
        fit();
      }
      raf = requestAnimationFrame(frame);
    }

    function onPoint(e: PointerEvent) {
      const box = stage.getBoundingClientRect();
      const release = e.pointerType !== "mouse";
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top, release };
      if (release) holdUntil = performance.now() + TOUCH_HOLD_MS;
      run();
    }

    function onLeave(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      pointer = null;
      run();
    }

    function seamOf(target: EventTarget | null): number {
      const seam = target instanceof Element ? target.closest("[data-seam]") : null;
      return seam ? Number(seam.getAttribute("data-seam")) : -1;
    }

    function onFocus(e: FocusEvent) {
      const k = seamOf(e.target);
      if (k < 0 || !(e.target instanceof Element && e.target.matches(":focus-visible"))) return;
      focusSeam = k;
      run();
    }

    function onBlur(e: FocusEvent) {
      if (seamOf(e.target) !== focusSeam) return;
      focusSeam = -1;
      run();
    }

    refit.current = () => {
      if (!last && seams.every((seam) => seam.open === 0)) return;
      fit();
      place();
    };
    stage.addEventListener("pointermove", onPoint, { passive: true });
    stage.addEventListener("pointerdown", onPoint, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("focusin", onFocus);
    stage.addEventListener("focusout", onBlur);
    return () => {
      refit.current = () => {};
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", onPoint);
      stage.removeEventListener("pointerdown", onPoint);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("focusin", onFocus);
      stage.removeEventListener("focusout", onBlur);
      for (const seam of seams) seam.open = 0;
      place();
    };
  }, [stageRef, arriving]);
}
