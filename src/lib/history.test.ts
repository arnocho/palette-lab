import { describe, expect, it } from "vitest";
import { canRedo, canUndo, commit, HISTORY_LIMIT, redo, startHistory, undo } from "./history";

const same = (a: number, b: number) => a === b;

describe("history", () => {
  it("starts with nothing to undo or redo", () => {
    const h = startHistory(1);
    expect(canUndo(h)).toBe(false);
    expect(canRedo(h)).toBe(false);
    expect(undo(h)).toBe(h);
    expect(redo(h)).toBe(h);
  });

  it("undoes a change and redoes it", () => {
    const h = commit(commit(startHistory(1), 2, same), 3, same);
    const back = undo(h);
    expect(back.present).toBe(2);
    expect(canRedo(back)).toBe(true);
    expect(undo(back).present).toBe(1);
    expect(canUndo(undo(back))).toBe(false);
    const again = redo(back);
    expect(again.present).toBe(3);
    expect(canRedo(again)).toBe(false);
    expect(redo(again)).toBe(again);
  });

  it("empties what could be redone on a change after an undo", () => {
    const h = commit(undo(commit(startHistory(1), 2, same)), 3, same);
    expect(h.present).toBe(3);
    expect(canRedo(h)).toBe(false);
    expect(undo(h).present).toBe(1);
  });

  it("adds no step for a value equal to the present, and keeps what could be redone", () => {
    const h = undo(commit(startHistory(1), 2, same));
    expect(commit(h, 1, same)).toBe(h);
    expect(canRedo(commit(h, 1, same))).toBe(true);
  });

  it(`keeps the last ${HISTORY_LIMIT} changes`, () => {
    let h = startHistory(0);
    for (let i = 1; i <= 60; i++) h = commit(h, i, same);
    for (let i = 0; i < HISTORY_LIMIT; i++) h = undo(h);
    expect(h.present).toBe(10);
    expect(canUndo(h)).toBe(false);
  });
});
