/** How many changes can be taken back. The oldest is dropped past this. */
export const HISTORY_LIMIT = 50;

/** A value with the values it held before, newest last, and the ones an undo took back, next first. */
export type History<T> = { past: readonly T[]; present: T; future: readonly T[] };

/** A history with nothing to undo or redo. */
export function startHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

/** `next` as the present, and nothing left to redo. When `same` finds it equal to the present, `h` itself: no step. */
export function commit<T>(h: History<T>, next: T, same: (a: T, b: T) => boolean): History<T> {
  if (same(h.present, next)) return h;
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}

/** Whether there is a change to take back. */
export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0;
}

/** Whether there is an undone change to apply again. */
export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0;
}

/** The present before the last change, or `h` itself with nothing to undo. */
export function undo<T>(h: History<T>): History<T> {
  const previous = h.past.at(-1);
  if (previous === undefined) return h;
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] };
}

/** The present the last undo took back, or `h` itself with nothing to redo. */
export function redo<T>(h: History<T>): History<T> {
  const [next, ...rest] = h.future;
  if (next === undefined) return h;
  return { past: [...h.past, h.present], present: next, future: rest };
}
