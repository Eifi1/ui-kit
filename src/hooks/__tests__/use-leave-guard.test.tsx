import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UiKitProvider } from "../../i18n/kit-labels";
import {
  useDirtyReport,
  useLeaveGuard,
  useUnsavedGuard,
  warnBeforeUnload,
  type LeaveGuardOptions,
} from "../use-leave-guard";

/**
 * The unsaved-changes guard (0.68, keksdose feedback #48 and dev #604): the hard exit, the
 * editor's report, and the soft leave — a Back that asks, a "keep editing" that puts the
 * editor back, and the trap that waits for a kit overlay's own entry.
 */

const SENTINEL = "__hbUiLeaveGuard";
const onSentinel = () => Boolean((window.history.state as Record<string, unknown> | null)?.[SENTINEL]);

/** A `beforeunload` the way a browser sends it; answers whether the page asked to stay. */
function unload(): boolean {
  const event = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

/** The browser popped an entry: the router's (`?row=…`, no marker) or the guard's own. */
function pop(search: string, state: Record<string, unknown> | null = { usr: null }) {
  act(() => {
    window.history.replaceState(state, "", search);
    window.dispatchEvent(new PopStateEvent("popstate", { state }));
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("warnBeforeUnload and useUnsavedGuard — the hard exit", () => {
  it("asks only while the condition holds, and stops on uninstall", () => {
    let waiting = 0;
    const uninstall = warnBeforeUnload(() => waiting > 0);
    expect(unload()).toBe(false);
    waiting = 2;
    expect(unload()).toBe(true);
    uninstall();
    expect(unload()).toBe(false);
  });

  it("asks while dirty, and not once clean or unmounted", () => {
    const view = renderHook(({ dirty }) => useUnsavedGuard(dirty), { initialProps: { dirty: true } });
    expect(unload()).toBe(true);
    view.rerender({ dirty: false });
    expect(unload()).toBe(false);
    view.rerender({ dirty: true });
    view.unmount();
    expect(unload()).toBe(false);
  });
});

describe("useDirtyReport — the editor's half", () => {
  it("reports the flag to the page, and false when the editor closes", () => {
    const report = vi.fn();
    const view = renderHook(({ dirty }) => useDirtyReport(dirty, report), { initialProps: { dirty: false } });
    expect(report).toHaveBeenLastCalledWith(false);
    view.rerender({ dirty: true });
    expect(report).toHaveBeenLastCalledWith(true);
    expect(unload()).toBe(true);
    view.unmount();
    expect(report).toHaveBeenLastCalledWith(false);
    expect(unload()).toBe(false);
  });
});

describe("useLeaveGuard — the soft leave", () => {
  function guard(over: Partial<LeaveGuardOptions> = {}) {
    const options: LeaveGuardOptions = {
      active: true,
      dirty: true,
      param: "row",
      openKey: "tx-1",
      onLeave: vi.fn(),
      onStay: vi.fn(),
      ...over,
    };
    const view = renderHook((props: LeaveGuardOptions) => useLeaveGuard(props), { initialProps: options });
    return { ...view, options };
  }

  beforeEach(() => {
    window.history.replaceState({ usr: null }, "", "/transactions?row=tx-1");
  });

  it("arms a same-URL sentinel while open and dirty, and only then", () => {
    const before = window.history.length;
    const view = guard({ dirty: false });
    expect(onSentinel()).toBe(false);
    view.rerender({ ...view.options, dirty: true });
    expect(onSentinel()).toBe(true);
    expect(window.history.length).toBe(before + 1);
    expect(window.location.search).toBe("?row=tx-1");
    // Off the sentinel before unmounting, so the teardown has no entry to pop.
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("asks on a Back that leaves the editor; keep editing puts it back", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const view = guard({ message: "Discard your changes to this row?" });
    // The router's own pop to the page below the row: the sentinel was not consumed
    // first, so the URL moved.
    act(() => window.history.replaceState({ usr: null }, "")); // off the sentinel
    pop("/transactions");
    expect(confirm).toHaveBeenCalledWith("Discard your changes to this row?");
    expect(view.options.onStay).toHaveBeenCalledTimes(1);
    expect(view.options.onLeave).not.toHaveBeenCalled();
    view.unmount();
  });

  it("asks in the kit's words when the app passes none, and leaves on OK", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const view = guard();
    act(() => window.history.replaceState({ usr: null }, ""));
    pop("/transactions");
    expect(confirm).toHaveBeenCalledWith("Discard your unsaved changes?");
    expect(view.options.onLeave).toHaveBeenCalledTimes(1);
    expect(view.options.onStay).not.toHaveBeenCalled();
    view.unmount();
  });

  it("asks in the provider's words", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const view = renderHook(
      () => useLeaveGuard({ active: true, dirty: true, param: "row", openKey: "tx-1", onLeave: () => {} }),
      {
        wrapper: ({ children }) => (
          <UiKitProvider labels={{ leaveGuard: { confirm: "Änderungen verwerfen?" } }}>{children}</UiKitProvider>
        ),
      },
    );
    act(() => window.history.replaceState({ usr: null }, ""));
    pop("/transactions");
    expect(confirm).toHaveBeenCalledWith("Änderungen verwerfen?");
    view.unmount();
  });

  it("asks nothing when a Back lands on the sentinel: something above it closed", () => {
    const confirm = vi.spyOn(window, "confirm");
    const view = guard();
    expect(onSentinel()).toBe(true);
    // An `action=` entry the page pushed above the sentinel is popped: back on the trap.
    pop("/transactions?row=tx-1", { ...(window.history.state as object) });
    expect(confirm).not.toHaveBeenCalled();
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("asks nothing for a clean editor, and nothing at all once closed", () => {
    const confirm = vi.spyOn(window, "confirm");
    const view = guard({ dirty: false });
    pop("/transactions");
    expect(confirm).not.toHaveBeenCalled();
    view.unmount();
    pop("/");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("reads the event-time flag from dirtyRef, for a page that spares the render", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const dirtyRef = { current: false };
    const view = guard({ dirtyRef });
    act(() => window.history.replaceState({ usr: null }, ""));
    pop("/transactions");
    expect(confirm).not.toHaveBeenCalled();
    dirtyRef.current = true;
    pop("/transactions");
    expect(confirm).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it("asks once for a mouse Back button, whatever events one press sends", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const view = guard();
    act(() => {
      for (const type of ["pointerup", "mouseup", "auxclick"])
        window.dispatchEvent(new MouseEvent(type, { button: 3 }));
    });
    // …and the popstate the navigation then fires is the same press.
    pop("/transactions?row=tx-1");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(view.options.onStay).toHaveBeenCalledTimes(1);
    // A left click is never touched.
    act(() => void window.dispatchEvent(new MouseEvent("mouseup", { button: 0 })));
    expect(confirm).toHaveBeenCalledTimes(1);
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("warns before unload while open and dirty", () => {
    const view = guard();
    expect(unload()).toBe(true);
    view.rerender({ ...view.options, dirty: false });
    expect(unload()).toBe(false);
    view.unmount();
  });
});

describe("useLeaveGuard under a kit overlay (keksdose dev #604)", () => {
  // An edit made inside an open overlay (a currency list) must not arm the trap ABOVE the
  // overlay's own entry: the trap waits, and arms once the overlay's Back has popped that
  // entry, if the editor is still open and dirty.
  beforeEach(() => {
    window.history.replaceState({ usr: null, __hbUiOverlayHistory: "o1" }, "", "/transactions?row=tx-1");
  });

  function guard(dirtyRef: { current: boolean }) {
    return renderHook(() =>
      useLeaveGuard({ active: true, dirty: true, dirtyRef, param: "row", openKey: "tx-1", onLeave: () => {} }),
    );
  }

  it("waits for the overlay, then arms the trap over the entry below it", () => {
    const view = guard({ current: true });
    const before = window.history.length;
    expect(onSentinel()).toBe(false);
    pop("/transactions?row=tx-1");
    expect(onSentinel()).toBe(true);
    expect(window.history.length).toBe(before + 1);
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("asks nothing when the overlay's Back lands on the editor's own entry", () => {
    const confirm = vi.spyOn(window, "confirm");
    const view = guard({ current: true });
    // The router's pop, no sentinel consumed, and the URL still names the open row:
    // the overlay closed, not the editor.
    pop("/transactions?row=tx-1");
    expect(confirm).not.toHaveBeenCalled();
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("reads the editor's param in a HashRouter's address too", () => {
    const confirm = vi.spyOn(window, "confirm");
    window.history.replaceState({ usr: null, __hbUiOverlayHistory: "o1" }, "", "/#/transactions?row=tx-1");
    const view = guard({ current: true });
    pop("/#/transactions?row=tx-1");
    expect(confirm).not.toHaveBeenCalled();
    window.history.replaceState(null, "");
    view.unmount();
  });

  it("arms nothing once the edit is no longer dirty by the time the overlay closes", () => {
    const dirtyRef = { current: true };
    const view = guard(dirtyRef);
    const before = window.history.length;
    dirtyRef.current = false; // the change was reverted inside the overlay
    pop("/transactions?row=tx-1");
    expect(onSentinel()).toBe(false);
    expect(window.history.length).toBe(before);
    view.unmount();
  });
});
