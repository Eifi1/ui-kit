import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * The room the kit's number pad takes, given back the way an OS keyboard gives it
 * (0.66.3, keksdose live #541).
 *
 * The pad is a keyboard the browser does not know about. An OS keyboard shrinks the
 * visual viewport and the browser pans the focused field into what is left; the pad
 * suppresses that keyboard (`inputMode="none"`) and is a `position: fixed` box, so
 * nothing moved. On a phone the dialog that held the field is bottom-anchored, exactly
 * where the pad lands: keksdose's reconcile dialog was covered whole — field, label and
 * actions — and only the pad's own preview line said what was being typed.
 *
 * While a pad is open this does three things:
 *
 * 1. publishes its measured height as `--kit-numpad-inset` on `<html>`, which the kit's
 *    overlays take off their bottom edge (`Modal` and `FullBleedDialog`'s backdrop, the
 *    phone `FloatingPanel` sheet) — so a dialog rises above the pad, `max-h-full` caps
 *    it to what is left, and its body scrolls while its header and actions stay;
 * 2. gives the page room under its last row (the sheet's spacer, placed at the page's
 *    end, `--kit-numpad-page-end`) and excludes the pad from the root's
 *    `scroll-padding-bottom`, so a field in the bottom of a page can scroll above it, as
 *    it can above an OS keyboard;
 * 3. reveals the focused field (the host keeps focus while the pad is open — that is the
 *    pad's contract) with `scrollIntoView({ block: "nearest" })`, which scrolls a dialog's
 *    body first and the page only when the field is still under the pad.
 *
 * Unset while no pad is open, like `--app-float-clearance`: write
 * `var(--kit-numpad-inset, 0px)`. A page with its own inner scroller that ends under the
 * pad pads that scroller by the variable itself.
 *
 * Internal: not exported from the barrel.
 */
export const NUMPAD_INSET = "--kit-numpad-inset";

/**
 * Where the page ends, in document px, for the spacer that extends it (0.66.3). Measured,
 * not "after #root": the kit's tokens.css pins `html, body, #root` to `height: 100%`, so on
 * a phone #root is one screen high and a long page overflows it. A spacer in flow after
 * #root sat one screen down, inside the page, and lengthened nothing — a field at the end
 * of a long page stayed under the pad (2,447 px page: field bottom 724, pad top 448).
 */
export const NUMPAD_PAGE_END = "--kit-numpad-page-end";

/** Marks the spacer, so the page's end is measured without it. */
export const NUMPAD_SPACER = "data-numpad-spacer";

/** Room between the field and the pad's top edge, as an OS keyboard leaves. */
const REVEAL_GAP = "0.75rem";

const claims = new Map<symbol, { height: number; end: number }>();
/** The root's own inline `scroll-padding-bottom`, kept while a pad holds it. */
let savedScrollPadding: string | null = null;

function publish(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const all = [...claims.values()];
  const height = Math.max(0, ...all.map((c) => c.height));
  if (height <= 0) {
    root.style.removeProperty(NUMPAD_INSET);
    root.style.removeProperty(NUMPAD_PAGE_END);
    if (savedScrollPadding !== null) {
      root.style.scrollPaddingBottom = savedScrollPadding;
      savedScrollPadding = null;
    }
    return;
  }
  if (savedScrollPadding === null) savedScrollPadding = root.style.scrollPaddingBottom;
  root.style.setProperty(NUMPAD_INSET, `${height}px`);
  root.style.setProperty(NUMPAD_PAGE_END, `${Math.max(0, ...all.map((c) => c.end))}px`);
  root.style.scrollPaddingBottom = `calc(${height}px + ${REVEAL_GAP})`;
}

/** The document's height without the spacers: one already at the end (a pad still being
 *  released, the field-to-field move below) would otherwise lengthen the page per move. */
function pageEnd(): number {
  const spacers = Array.from(document.querySelectorAll<HTMLElement>(`[${NUMPAD_SPACER}]`));
  for (const s of spacers) s.style.setProperty("display", "none");
  const end = document.documentElement.scrollHeight;
  for (const s of spacers) s.style.removeProperty("display");
  return end;
}

/** The focused element, unless it is nothing, the page or inside the pad itself. */
function focusedField(sheet: HTMLElement): HTMLElement | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body || sheet.contains(active)) return null;
  return active;
}

/**
 * Claims the sheet's height while `active` (see above). The claim outlives the sheet by
 * one task: moving from one numeric field to the next blurs the first (its pad unmounts)
 * and focuses the second (its pad mounts) in the same tap, and releasing at once would
 * drop the dialog and lift it again between the two.
 */
export function useNumpadRoom(active: boolean, sheetRef: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!active || !sheet) return;
    const own = Symbol("numpad-room");
    const measure = () => Math.ceil(sheet.getBoundingClientRect().height);
    const end = pageEnd();
    claims.set(own, { height: measure(), end });
    publish();
    // Read the layout the claim just changed: the dialog has risen, the spacer is in.
    focusedField(sheet)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });

    // Text size and a label line change the pad's height while it is open.
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (!claims.has(own)) return;
            claims.set(own, { height: measure(), end });
            publish();
          });
    observer?.observe(sheet);
    return () => {
      observer?.disconnect();
      setTimeout(() => {
        claims.delete(own);
        publish();
      }, 0);
    };
  }, [active, sheetRef]);
}

/**
 * A keyboard is put away when the app goes to the background (0.66.3, keksdose live
 * #544). Android Chrome hands a field that is still focused when the user comes back to
 * its IME again and shows the full system keyboard, `inputMode="none"` notwithstanding,
 * over the open pad. Calling `onHide` (the pad's Done: the host blurs its field, which
 * commits — as leaving the window already did — and closes the pad) leaves nothing
 * focused to come back to; a tap on the field opens the pad again.
 */
export function usePutAwayOnHide(active: boolean, onHide: () => void): void {
  const latest = useRef(onHide);
  useLayoutEffect(() => {
    latest.current = onHide;
  });
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") latest.current();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active]);
}
