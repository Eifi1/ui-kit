import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { AmountInput } from "../amount-input";
import { BottomSheet } from "../bottom-sheet";
import { DialogFrame } from "../dialog-frame";
import { FullBleedDialog } from "../full-bleed-dialog";
import { NumberInput } from "../number-input";
import { NumberPadSheet } from "../numpad-sheet";
import { resetReturnWatch } from "../../hooks/use-numpad-room";
import { stubPhone } from "../../test/viewport";

/**
 * The number pad is a keyboard, so it does what a keyboard does (0.66.3).
 *
 * keksdose live #541 (Android Chrome, 406×816): the reconcile dialog — a DialogFrame,
 * bottom-anchored on the phone — held an AmountInput; focusing it opened the pad, which
 * covered the whole dialog: the field, its label, the actions. An OS keyboard shrinks the
 * visual viewport and the browser pans the field into what is left; the pad is a fixed
 * box the browser knows nothing about, so nothing moved. Now the pad publishes its height
 * (`--kit-numpad-inset`), the overlays stand on it, the page gets room under its last row,
 * and the focused field is scrolled into what is left.
 *
 * keksdose live #544: with the pad open, leaving Chrome and coming back showed the full
 * system keyboard over the pad, `inputMode="none"` notwithstanding. Now the pad is put
 * away when the page is hidden — the field blurs (and commits, as leaving the window
 * already made it do) — so nothing focused is left to hand an IME to.
 *
 * jsdom has no layout: the pad's height is stubbed, and what the overlays do with the
 * variable is pinned as the class that reads it. The real lift is in a browser
 * (scratchpad probe, 0.66.3).
 */
const noop = () => {};
const PAD_HEIGHT = 384;

function rect(height: number): DOMRect {
  return { x: 0, y: 0, top: 0, left: 0, right: 406, bottom: height, width: 406, height, toJSON: () => ({}) };
}

const root = () => document.documentElement.style;
/** The deferred release (one task, see useNumpadRoom). */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

let visibility: DocumentVisibilityState = "visible";
function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return rect(this.hasAttribute("data-tour-obstruction") ? PAD_HEIGHT : 0);
  });
  // jsdom implements neither.
  HTMLElement.prototype.scrollIntoView = vi.fn();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  // The return watch is module-wide: no test inherits another's comings and goings.
  resetReturnWatch();
});

afterEach(async () => {
  cleanup();
  await settle();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root().scrollPaddingBottom = "";
  // @ts-expect-error jsdom has none; the test put it there.
  delete HTMLElement.prototype.scrollIntoView;
});

describe("the pad takes its room (live #541)", () => {
  it("publishes its height on <html> while it is open, and gives it back once closed", async () => {
    const { unmount } = render(<NumberPadSheet value="12" onChange={noop} onDone={noop} />);
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe(`${PAD_HEIGHT}px`);
    // The root's scroll padding leaves the pad out of what "in view" means.
    expect(root().scrollPaddingBottom).toBe(`calc(${PAD_HEIGHT}px + 0.75rem)`);
    unmount();
    await settle();
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe("");
    expect(root().scrollPaddingBottom).toBe("");
  });

  it("puts back an app's own scroll padding, not an empty one", async () => {
    root().scrollPaddingBottom = "4rem";
    const { unmount } = render(<NumberPadSheet value="12" onChange={noop} onDone={noop} />);
    expect(root().scrollPaddingBottom).toBe(`calc(${PAD_HEIGHT}px + 0.75rem)`);
    unmount();
    await settle();
    expect(root().scrollPaddingBottom).toBe("4rem");
  });

  it("gives the page room under its last row, as tall as the pad", () => {
    render(<NumberPadSheet value="12" onChange={noop} onDone={noop} />);
    const spacer = document.querySelector<HTMLElement>("[data-numpad-spacer]")!;
    expect(spacer.parentElement).toBe(document.body);
    expect(spacer).toHaveAttribute("aria-hidden", "true");
    expect(spacer.style.height).toBe("var(--kit-numpad-inset, 0px)");
    // Not a layer: the tour's band and layer order do not see it.
    expect(spacer).not.toHaveAttribute("data-tour-obstruction");
    expect(spacer).not.toHaveAttribute("data-kit-layer");
  });

  it("puts that room at the page's END, not after a screen-high #root", async () => {
    // The kit's #root is one screen high and a long page overflows it: in flow after #root,
    // the room sat inside the page and lengthened nothing (a field at the end of a 2,447 px
    // page stayed under the pad, Chromium 406×816). It goes where the document ends —
    // measured WITHOUT a spacer already there, or each field-to-field move would add one.
    let spacersShown = 0;
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockImplementation(() => {
      spacersShown = Array.from(document.querySelectorAll<HTMLElement>("[data-numpad-spacer]")).filter(
        (s) => s.style.display !== "none",
      ).length;
      return 2447 + spacersShown * PAD_HEIGHT;
    });
    function Swap() {
      const [which, setWhich] = useState("a");
      return (
        <>
          <button type="button" onClick={() => setWhich("b")}>
            next
          </button>
          <NumberPadSheet key={which} value="1" onChange={noop} onDone={noop} />
        </>
      );
    }
    render(<Swap />);
    const spacer = () => document.querySelector<HTMLElement>("[data-numpad-spacer]")!;
    expect(spacer().className).toContain("absolute");
    expect(spacer().style.top).toBe("var(--kit-numpad-page-end, 0px)");
    expect(root().getPropertyValue("--kit-numpad-page-end")).toBe("2447px");
    act(() => screen.getByText("next").click());
    await settle();
    expect(root().getPropertyValue("--kit-numpad-page-end")).toBe("2447px");
    expect(spacer().style.display).toBe("");
  });

  it("scrolls the focused field into what is left, after the room is taken", () => {
    const seen: string[] = [];
    vi.mocked(HTMLElement.prototype.scrollIntoView).mockImplementation(function (this: HTMLElement) {
      seen.push(`${this.id} ${root().getPropertyValue("--kit-numpad-inset")}`);
    });
    render(<input id="amount" aria-label="Amount" />);
    act(() => screen.getByLabelText("Amount").focus());
    render(<NumberPadSheet value="12" onChange={noop} onDone={noop} />);
    expect(seen).toEqual([`amount ${PAD_HEIGHT}px`]);
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
  });

  it("scrolls nothing when nothing outside it has the focus", () => {
    render(<NumberPadSheet value="12" onChange={noop} onDone={noop} />);
    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it("keeps the room across a move from one numeric field to the next", async () => {
    // The first pad unmounts and the second mounts in the same tap; the dialog must not
    // drop and rise again between the two.
    function Swap() {
      const [which, setWhich] = useState<"a" | "b" | null>("a");
      return (
        <>
          <button type="button" onClick={() => setWhich("b")}>
            next
          </button>
          <button type="button" onClick={() => setWhich(null)}>
            done
          </button>
          {which && <NumberPadSheet key={which} value="1" onChange={noop} onDone={noop} />}
        </>
      );
    }
    render(<Swap />);
    act(() => screen.getByText("next").click());
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe(`${PAD_HEIGHT}px`);
    await settle();
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe(`${PAD_HEIGHT}px`);
    act(() => screen.getByText("done").click());
    await settle();
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe("");
  });

  it("is the keyboard kind's alone: a modal sheet takes no room", () => {
    render(
      <BottomSheet onClose={noop} title="Attach" closeLabel="Close">
        <p>tiles</p>
      </BottomSheet>,
    );
    expect(root().getPropertyValue("--kit-numpad-inset")).toBe("");
    expect(document.querySelector("[data-numpad-spacer]")).toBeNull();
  });

  it("stands Modal's backdrop on the pad, so a bottom-anchored dialog rises above it", () => {
    render(
      <DialogFrame open onClose={noop} title="Reconcile">
        <p>body</p>
      </DialogFrame>,
    );
    const backdrop = document.querySelector<HTMLElement>('[data-kit-layer="backdrop"]')!;
    expect(backdrop.className).toContain("bottom-[var(--kit-numpad-inset,0px)]");
    expect(backdrop.className).toContain("top-0");
    expect(backdrop.className).not.toMatch(/(^|\s)inset-0(\s|$)/);
  });

  it("ends FullBleedDialog's backdrop on the pad too", () => {
    render(
      <FullBleedDialog open onClose={noop} title="Transaction" closeLabel="Close">
        <p>body</p>
      </FullBleedDialog>,
    );
    const backdrop = document.querySelector<HTMLElement>('[data-kit-layer="backdrop"]')!;
    expect(backdrop.className).toContain("bottom-[var(--kit-numpad-inset,0px)]");
    expect(backdrop.className).not.toMatch(/(^|\s)inset-0(\s|$)/);
  });
});

describe("the pad is put away when the app goes to the background (live #544)", () => {
  beforeEach(() => {
    stubPhone({ coarse: true, reducedMotion: true });
  });

  function Amount({ onCommit }: { onCommit: (value: string) => void }) {
    const [value, setValue] = useState("");
    return <AmountInput aria-label="Amount" value={value} onChange={setValue} onCommit={onCommit} />;
  }

  it("blurs the field, which commits and closes the pad, so nothing is focused on return", () => {
    const onCommit = vi.fn();
    render(<Amount onCommit={onCommit} />);
    const field = screen.getByLabelText("Amount");
    act(() => field.focus());
    act(() => screen.getByRole("button", { name: "4" }).click());
    act(() => screen.getByRole("button", { name: "2" }).click());
    expect(screen.getByRole("group")).toBeInTheDocument();

    setVisibility("hidden");
    expect(document.activeElement).not.toBe(field);
    expect(screen.queryByRole("group")).toBeNull();
    expect(onCommit).toHaveBeenLastCalledWith("42");

    // Coming back: still closed, still nothing focused for the system to restore.
    setVisibility("visible");
    expect(screen.queryByRole("group")).toBeNull();
    expect(document.activeElement).not.toBe(field);
  });

  it("does the same from NumberInput, the pad's other host", () => {
    render(<NumberInput aria-label="Target" value="12" onChange={noop} />);
    const field = screen.getByLabelText("Target");
    act(() => field.focus());
    expect(screen.getByRole("group")).toBeInTheDocument();
    setVisibility("hidden");
    expect(document.activeElement).not.toBe(field);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("leaves an open pad alone while the page stays visible", () => {
    const onDone = vi.fn();
    render(<NumberPadSheet value="12" onChange={noop} onDone={onDone} />);
    setVisibility("visible");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("does not close a MODAL sheet: its user may be off taking the photo it asked for", () => {
    const onClose = vi.fn();
    render(
      <BottomSheet onClose={onClose} title="Attach" closeLabel="Close">
        <p>tiles</p>
      </BottomSheet>,
    );
    setVisibility("hidden");
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("no pad and no system keyboard on the focus Android hands back (live #544, 0.67.1)", () => {
  // Marcel, keksdose 0.4.81 on Android Chrome: after 0.66.3's put-away the pad was open
  // again on return, Gboard over it. Chrome gives the last focused field its focus back
  // when the app returns, the field opens its pad on focus, and Chrome raises its own
  // keyboard for a focus it restored. jsdom has no app switch: the focus is handed back
  // by hand, with no tap before it.
  beforeEach(() => {
    stubPhone({ coarse: true, reducedMotion: true });
    resetReturnWatch();
  });

  function Amount() {
    const [value, setValue] = useState("");
    return <AmountInput aria-label="Amount" value={value} onChange={setValue} />;
  }

  it("refuses a focus handed back moments after the return: the field lets it go, no pad opens", () => {
    render(<Amount />);
    const field = screen.getByLabelText("Amount");
    act(() => field.focus());
    expect(screen.getByRole("group")).toBeInTheDocument();
    setVisibility("hidden");
    setVisibility("visible");
    act(() => field.focus());
    expect(document.activeElement).not.toBe(field);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("a tap after the return opens the pad as ever", () => {
    render(<NumberInput aria-label="Target" value="12" onChange={noop} />);
    const field = screen.getByLabelText("Target");
    setVisibility("hidden");
    setVisibility("visible");
    fireEvent.pointerDown(field);
    act(() => field.focus());
    expect(document.activeElement).toBe(field);
    expect(screen.getByRole("group")).toBeInTheDocument();
  });

  it("lets go of a field that kept its focus through the trip, before the pad reopens on it", () => {
    render(<Amount />);
    const field = screen.getByLabelText("Amount");
    fireEvent.pointerDown(field);
    act(() => field.focus());
    expect(screen.getByRole("group")).toBeInTheDocument();
    // The put-away did not hold (the case on Marcel's phone): the field still has the
    // focus when the page says it is visible again.
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(document.activeElement).not.toBe(field);
    expect(screen.queryByRole("group")).toBeNull();

    // The window's focus coming back after a hidden spell counts as the return too, where
    // the visibility change comes late: here the page is visible again before it says so.
    setVisibility("hidden");
    visibility = "visible";
    fireEvent.pointerDown(field);
    act(() => field.focus());
    expect(document.activeElement).toBe(field);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(document.activeElement).not.toBe(field);
  });

  it("refuses a focus while the app is in the background", () => {
    render(<Amount />);
    const field = screen.getByLabelText("Amount");
    setVisibility("hidden");
    act(() => field.focus());
    expect(document.activeElement).not.toBe(field);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("puts the pad away on pagehide and freeze too", () => {
    for (const leave of [
      () => window.dispatchEvent(new Event("pagehide")),
      () => document.dispatchEvent(new Event("freeze")),
    ]) {
      render(<Amount />);
      const field = screen.getByLabelText("Amount");
      fireEvent.pointerDown(field);
      act(() => field.focus());
      expect(screen.getByRole("group")).toBeInTheDocument();
      act(leave);
      expect(document.activeElement).not.toBe(field);
      expect(screen.queryByRole("group")).toBeNull();
      cleanup();
    }
  });

  it("marks the field as a pad's host on a touch device only", () => {
    render(<Amount />);
    expect(screen.getByLabelText("Amount")).toHaveAttribute("data-numpad-host");
  });
});
