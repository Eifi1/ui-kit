import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "../../components/toast";
import { createUndoJournal, useUndoRedo, type UndoJournal } from "../use-undo-journal";

/**
 * The undo/redo journal (0.68, keksdose's shared/undo, feedback #184): one entry per
 * action, the redo branch a new action drops, the scope and the session an entry belongs
 * to, one step at a time, the toast that offers the opposite step, and the shortcut that
 * leaves a text field's own undo alone.
 */

interface Rename {
  kind: "rename";
  ids: string[];
  from: string;
  to: string;
}

/** A feature's state and its handler: the names of a few rows. */
function setup(options: Parameters<typeof createUndoJournal>[0] = {}) {
  const names = new Map([
    ["a", "old"],
    ["b", "old"],
  ]);
  const settle = vi.fn();
  const journal = createUndoJournal<{ who: string }>(options);
  journal.register<Rename>("rename", {
    async undo(command) {
      for (const id of command.ids) names.set(id, command.from);
      return `${command.ids.length} renamed back`;
    },
    async redo(command) {
      for (const id of command.ids) names.set(id, command.to);
      return `${command.ids.length} renamed again`;
    },
    settle,
  });
  const rename = (to: string, scope: string | null = "s1") => {
    const from = names.get("a")!;
    for (const id of names.keys()) names.set(id, to);
    journal.record<Rename>({ kind: "rename", ids: [...names.keys()], from, to }, scope);
  };
  return { journal, names, rename, settle };
}

const CTX = { who: "test" };

beforeEach(() => {
  vi.spyOn(toast, "redo").mockReturnValue("t");
  vi.spyOn(toast, "undo").mockReturnValue("t");
  vi.spyOn(toast, "error").mockReturnValue("t");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("createUndoJournal", () => {
  it("takes one action back as one step, and replays it", async () => {
    const { journal, names, rename, settle } = setup();
    rename("new");
    expect(await journal.undo(CTX)).toBe(true);
    expect([...names.values()]).toEqual(["old", "old"]);
    expect(toast.redo).toHaveBeenCalledWith("2 renamed back", expect.objectContaining({ id: "undo-journal" }));
    expect(settle).toHaveBeenCalledWith(CTX);
    expect(await journal.redo(CTX)).toBe(true);
    expect([...names.values()]).toEqual(["new", "new"]);
    expect(toast.undo).toHaveBeenCalledWith("2 renamed again", expect.objectContaining({ id: "undo-journal" }));
  });

  it("offers the opposite step on the toast", async () => {
    const { journal, names, rename } = setup();
    rename("new");
    await journal.undo(CTX);
    const { onRedo } = vi.mocked(toast.redo).mock.calls[0][1];
    onRedo();
    await waitFor(() => expect(names.get("a")).toBe("new"));
  });

  it("walks back in order and redoes the oldest undone step first", async () => {
    const { journal, names, rename } = setup();
    rename("one");
    rename("two");
    await journal.undo(CTX);
    await journal.undo(CTX);
    expect(names.get("a")).toBe("old");
    await journal.redo(CTX);
    expect(names.get("a")).toBe("one");
  });

  it("drops the redo branch when a new action is recorded", async () => {
    const { journal, rename } = setup();
    rename("one");
    await journal.undo(CTX);
    expect(journal.canRedo()).toBe(true);
    rename("other");
    expect(journal.canRedo()).toBe(false);
    expect(journal.entries()).toHaveLength(1);
  });

  it("starts a new stack in another scope, and refuses a step outside the current one", async () => {
    let current = "s1";
    const { journal, rename } = setup({ currentScope: async () => current });
    rename("one", "s1");
    rename("two", "s2");
    expect(journal.entries()).toHaveLength(1);
    current = "s1";
    expect(await journal.undo(CTX)).toBe(false);
    current = "s2";
    expect(await journal.undo(CTX)).toBe(true);
  });

  it("forgets what another session recorded, and what is older than a day", () => {
    let session = 1;
    vi.useFakeTimers();
    const { journal, rename } = setup({ epoch: () => session });
    rename("one");
    session = 2;
    expect(journal.canUndo()).toBe(false);
    rename("two");
    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + 1);
    expect(journal.canUndo()).toBe(false);
  });

  it("keeps twenty steps", () => {
    const { journal, rename } = setup();
    for (let i = 0; i < 25; i++) rename(`n${i}`);
    expect(journal.entries()).toHaveLength(20);
  });

  it("takes one step for two calls in the same tick", async () => {
    const { journal, rename } = setup({ currentScope: () => Promise.resolve("s1") });
    rename("one");
    rename("two");
    const [first, second] = await Promise.all([journal.undo(CTX), journal.undo(CTX)]);
    expect([first, second]).toEqual([true, false]);
    expect(journal.peekUndo()).toBeDefined();
  });

  it("leaves a failed step done, says so, and still settles", async () => {
    const journal = createUndoJournal<void>();
    const settle = vi.fn();
    journal.register("boom", {
      undo: () => Promise.reject(new Error("offline")),
      redo: () => Promise.resolve(""),
      settle,
    });
    journal.record({ kind: "boom" });
    expect(await journal.undo(undefined, { undoFailed: "Nope." })).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("Nope.", expect.anything());
    expect(journal.canUndo()).toBe(true);
    expect(settle).toHaveBeenCalled();
  });

  it("does nothing for an empty stack", async () => {
    const { journal } = setup();
    expect(await journal.undo(CTX)).toBe(false);
    expect(await journal.redo(CTX)).toBe(false);
  });
});

describe("useUndoRedo — the shortcut", () => {
  function Harness({ journal }: { journal: UndoJournal<{ who: string }> }) {
    useUndoRedo(journal, CTX);
    return (
      <>
        <input aria-label="memo" />
        <input type="checkbox" aria-label="pick" />
      </>
    );
  }

  it("undoes on Ctrl+Z and redoes on Ctrl+Shift+Z and Ctrl+Y", async () => {
    const { journal, names, rename } = setup();
    rename("new");
    render(<Harness journal={journal} />);
    expect(fireEvent.keyDown(document, { key: "z", ctrlKey: true })).toBe(false);
    await waitFor(() => expect(names.get("a")).toBe("old"));
    fireEvent.keyDown(document, { key: "z", ctrlKey: true, shiftKey: true });
    await waitFor(() => expect(names.get("a")).toBe("new"));
    fireEvent.keyDown(document, { key: "z", ctrlKey: true });
    await waitFor(() => expect(names.get("a")).toBe("old"));
    fireEvent.keyDown(document, { key: "y", ctrlKey: true });
    await waitFor(() => expect(names.get("a")).toBe("new"));
  });

  it("leaves Ctrl+Z to a text field, and not to a checkbox", async () => {
    const { journal, names, rename } = setup();
    rename("new");
    render(<Harness journal={journal} />);
    fireEvent.keyDown(screen.getByLabelText("memo"), { key: "z", ctrlKey: true });
    await Promise.resolve();
    expect(names.get("a")).toBe("new");
    fireEvent.keyDown(screen.getByLabelText("pick"), { key: "z", ctrlKey: true });
    await waitFor(() => expect(names.get("a")).toBe("old"));
  });

  it("does not swallow the keystroke when there is nothing to undo", () => {
    const { journal } = setup();
    render(<Harness journal={journal} />);
    expect(fireEvent.keyDown(document, { key: "z", ctrlKey: true })).toBe(true);
  });

  it("stops listening once unmounted", async () => {
    const { journal, names, rename } = setup();
    rename("new");
    render(<Harness journal={journal} />).unmount();
    fireEvent.keyDown(document, { key: "z", ctrlKey: true });
    await Promise.resolve();
    expect(names.get("a")).toBe("new");
  });
});
