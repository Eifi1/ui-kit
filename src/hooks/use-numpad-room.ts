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
    // 0.67.1: `pagehide` and `freeze` too, which a backgrounded PWA may get where the
    // visibility change is late or missing.
    const onLeave = () => latest.current();
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("freeze", onLeave);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("freeze", onLeave);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [active]);
}

/* ── No focus handed back on return (0.67.1, keksdose live #544 rework) ──────────── */

/** The mark a pad's host field carries on a touch device (`data-numpad-host`). */
export const NUMPAD_HOST = "data-numpad-host";
/** How long after the app comes back a focus nobody touched counts as handed back. */
const RETURN_WINDOW_MS = 1500;

let installed = false;
let hiddenAt = Number.NEGATIVE_INFINITY;
let returnedAt = Number.NEGATIVE_INFINITY;
let touchedAt = Number.NEGATIVE_INFINITY;
const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

function cameBack(): void {
  returnedAt = now();
  // A field that never lost its focus (the put-away did not hold): let it go now, before
  // Android raises its keyboard over a pad that reopens on it.
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.hasAttribute(NUMPAD_HOST)) active.blur();
}

/** The listeners behind {@link refusesReturnFocus}, installed once, on first use. */
export function watchReturns(): void {
  if (installed || typeof document === "undefined" || typeof window === "undefined") return;
  installed = true;
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") hiddenAt = now();
      else cameBack();
    },
    true,
  );
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) cameBack();
  });
  // The window's focus comes back with the app too, before or after the visibility:
  // counted only when the page was hidden since the last return.
  window.addEventListener("focus", () => {
    if (hiddenAt > returnedAt) cameBack();
  });
  const touched = () => {
    touchedAt = now();
  };
  document.addEventListener("pointerdown", touched, true);
  document.addEventListener("keydown", touched, true);
}

/**
 * Whether a pad's host field should refuse the focus it is getting: the app is in the
 * background, or it came back moments ago and nobody has touched the page since.
 *
 * keksdose live #544 (0.66.3 put the pad away when the app left — Done, which blurs the
 * field): on Marcel's Android phone the pad was open again on return, with Gboard over it.
 * Chrome hands the last focused field its focus back when the app returns; the field
 * opens its pad on focus, and Chrome raises the system keyboard for a focus it restored,
 * `inputMode="none"` notwithstanding. A focus no tap or key asked for, in the moment after
 * the return, is that restoration: the field lets it go, and a tap opens the pad as ever.
 */
export function refusesReturnFocus(): boolean {
  if (typeof document === "undefined") return false;
  if (document.visibilityState === "hidden") return true;
  return now() - returnedAt < RETURN_WINDOW_MS && touchedAt < returnedAt;
}

/** For tests: forget what the listeners saw (they stay installed). */
export function resetReturnWatch(): void {
  hiddenAt = Number.NEGATIVE_INFINITY;
  returnedAt = Number.NEGATIVE_INFINITY;
  touchedAt = Number.NEGATIVE_INFINITY;
}
