import { useCallback, useEffect, useRef } from "react";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { DEFAULT_LEAVE_GUARD_LABELS } from "./leave-guard-labels";

/**
 * The unsaved-changes guard (0.68, lifted from keksdose's `use-unsaved-guard.ts`,
 * `use-soft-leave-guard.ts`, `use-dirty-report.ts` and `shared-leave-warning.ts`, feedback
 * #48): a person with edits not yet saved is asked before they are thrown away.
 *
 * Two kinds of leaving, and the browser tells a page about them in different ways:
 *
 * - **A hard exit** — a reload, a closed tab or app, a link to another site — fires
 *   `beforeunload`, and only the browser's own "Leave site?" can stop it
 *   ({@link warnBeforeUnload}, {@link useUnsavedGuard}).
 * - **A soft leave** — the app's own Back button, the keyboard's, the phone's back gesture,
 *   a mouse's side buttons — is a same-document history change that fires NO
 *   `beforeunload`. react-router's `useBlocker` would catch it, but only under a data
 *   router; under the component `<BrowserRouter>` every app here uses, nothing does.
 *   {@link useLeaveGuard} folds what catches it into one hook.
 *
 * keksdose's inline editors (a transaction row, a budget category) are where it was
 * written and runtime-tested; the mouse side buttons are browser-, OS- and
 * driver-dependent, and were confirmed on keksdose's devices, not here.
 */

export { DEFAULT_LEAVE_GUARD_LABELS };

/** The words of {@link useLeaveGuard} — the `leaveGuard` namespace. */
export interface LeaveGuardLabels {
  /** The question before a leave throws edits away. An app with a word for WHAT is being
   *  edited passes its own `message` ("…to this transaction?"). */
  confirm: string;
}

/* ── The hard exit ───────────────────────────────────────────────────────── */

/**
 * Ask the browser to confirm a reload, a closed tab or a cross-site link while `when()` is
 * true; answers the uninstall. Not React: for a warning installed once at start-up whose
 * condition lives in a store — keksdose's shared-computer page, which loses its outbox
 * with the page and asks only while something waits to be sent. The browser shows its own
 * words; the page's are never shown, by any browser since 2016.
 */
export function warnBeforeUnload(when: () => boolean): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!when()) return;
    event.preventDefault();
    // Older browsers ask only when this is set; its text is never shown.
    event.returnValue = "";
  };
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}

/**
 * {@link warnBeforeUnload} while `dirty`: the browser's "Leave site?" on a reload, a closed
 * tab or a cross-site link. The hard exit only — the page that hosts the editor catches the
 * soft leave with {@link useLeaveGuard}, which installs this too.
 */
export function useUnsavedGuard(dirty: boolean): void {
  useEffect(() => (dirty ? warnBeforeUnload(() => true) : undefined), [dirty]);
}

/**
 * An inline editor's half of the guard: arms {@link useUnsavedGuard} while `dirty`, and
 * reports the flag to the page that hosts it (`onDirtyChange`), whose
 * {@link useLeaveGuard} asks before a soft leave. On unmount it reports `false`, so a
 * closed editor never leaves the page believing it is still dirty.
 */
export function useDirtyReport(dirty: boolean, onDirtyChange?: (dirty: boolean) => void): void {
  useUnsavedGuard(dirty);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
}

/* ── The soft leave ──────────────────────────────────────────────────────── */

/** Marker on the throwaway history entry, spread over the router's own state (`usr`, `key`,
 *  `idx`) so the router's history stays in sync. Not `__hbUiOverlay…`: the overlay history
 *  claims only its own marker, and this one must not read as an overlay. */
const SENTINEL_KEY = "__hbUiLeaveGuard";

/** How long a handled mouse navigation suppresses what follows it. One side-button press
 *  can arrive as pointerup + mouseup + auxclick and then a popstate; all of them collapse
 *  into one question inside this window. */
const HANDLED_WINDOW_MS = 900;

/** The current entry belongs to an open kit overlay ({@link useOverlayHistory}'s marker). */
function overlayOnTop(): boolean {
  const state = window.history.state as Record<string, unknown> | null;
  return typeof state === "object" && state !== null && Object.keys(state).some((k) => k.startsWith("__hbUiOverlay"));
}

/** The current entry is the guard's sentinel. */
function onSentinelNow(): boolean {
  const state = window.history.state as Record<string, unknown> | null;
  return typeof state === "object" && state !== null && Boolean(state[SENTINEL_KEY]);
}

/** `key`'s value in the address: the query, else the query inside the hash (a HashRouter's
 *  `#/page?row=1`, where `location.search` is empty). */
function addressParam(key: string): string | null {
  const fromSearch = new URLSearchParams(window.location.search).get(key);
  if (fromSearch !== null) return fromSearch;
  const hash = window.location.hash;
  const query = hash.indexOf("?");
  return query === -1 ? null : new URLSearchParams(hash.slice(query + 1)).get(key);
}

export interface LeaveGuardOptions {
  /** An editor is open (keksdose: `expandedId != null`). */
  active: boolean;
  /**
   * Its edits are not saved. Reactive: it decides when the history trap is armed, which
   * needs a render — so it should flip only on the clean↔dirty edge, not per keystroke.
   */
  dirty: boolean;
  /**
   * The dirty flag read at event time, for a page that tracks it in a ref to spare a render
   * per keystroke. Default: `dirty` as last rendered.
   */
  dirtyRef?: { readonly current: boolean };
  /** The question, already in the reader's words. Default: the kit's `leaveGuard.confirm`. */
  message?: string;
  /**
   * The search param that names the open editor (`"row"`), with {@link openKey}: a Back that
   * leaves it on `openKey` closed something else (an `action=` above the row), not the
   * editor, and asks nothing. Without it, every Back off the editor's entry asks.
   */
  param?: string;
  /** The value {@link param} holds while this editor is open. */
  openKey?: string | null;
  /** The leave is confirmed: clear the dirty state, so the leave goes on without asking again. */
  onLeave: () => void;
  /**
   * The person kept editing after a Back the browser had already taken: put the editor back
   * (keksdose re-asserts the open row). The router batches it with its own pop, so the
   * editor never unmounts.
   */
  onStay?: () => void;
  /** The `leaveGuard` namespace, for this instance. */
  labels?: LabelOverride<LeaveGuardLabels>;
}

/**
 * Ask before an open editor with unsaved edits is left by Back — the toolbar's, the
 * keyboard's, the phone's gesture, a mouse's side buttons — or by a reload or a closed
 * tab. For a page that hosts an inline editor under the component `<BrowserRouter>`, where
 * react-router's `useBlocker` is not available. Four parts, each for a way out the others
 * miss:
 *
 * 1. **beforeunload** — the browser's own question on a reload, a closed tab, a cross-site
 *    exit ({@link warnBeforeUnload}).
 * 2. **popstate** — the in-app Back pops the editor's entry (or the sentinel); a dirty
 *    editor asks, and on "keep editing" `onStay` puts it back before it unmounts.
 * 3. **A sentinel entry** — while open AND dirty, one throwaway same-URL entry is pushed.
 *    The first Back then pops a same-document entry and reliably fires `popstate`, even on
 *    a page deep-linked straight onto the editor with nothing in-app below it, where a
 *    Back used to leave the document and fire only `beforeunload`. Armed only while dirty,
 *    so clean navigation never meets it; taken down on save, cancel and unmount. Never
 *    above a kit overlay's entry: an edit made inside an open dialog or sheet waits for the
 *    overlay's Back to pop its own entry, then arms (keksdose dev #604 — the currency list
 *    closed by stepping back over the trap, which read as leaving the row).
 * 4. **The mouse's side buttons** — `pointerup` / `mouseup` / `auxclick` with button 3
 *    (Back) or 4 (Forward). Chromium ignores `preventDefault()` for them, so on "keep" the
 *    navigation is let through (the sentinel keeps it same-document) and the editor is put
 *    back; the trap is re-armed for a second Back. Buttons 0–2 are never touched.
 *
 * **The question is the browser's `window.confirm`**, unlike the kit's {@link useConfirm}:
 * by the time `popstate` fires the Back has happened, and "keep editing" must put the
 * editor back in the same task as the router's own update, or it unmounts and the edits
 * are gone. A promise answers a task too late. The cost is the native dialog's OK and
 * Cancel, in the browser's language.
 */
export function useLeaveGuard({
  active,
  dirty,
  dirtyRef: dirtyRefProp,
  message,
  param,
  openKey = null,
  onLeave,
  onStay,
  labels: labelsProp,
}: LeaveGuardOptions): void {
  const labels = useKitLabels("leaveGuard", DEFAULT_LEAVE_GUARD_LABELS, labelsProp);
  // Latest-value refs, so the listeners (installed once) read fresh props without
  // re-subscribing per render. Mirrored in an effect, never during render; the listeners
  // fire on events, which come after effects have run.
  const activeRef = useRef(active);
  const ownDirtyRef = useRef(dirty);
  const dirtyRefRef = useRef(dirtyRefProp);
  const messageRef = useRef(message ?? labels.confirm);
  const paramRef = useRef(param);
  const openKeyRef = useRef(openKey);
  const onLeaveRef = useRef(onLeave);
  const onStayRef = useRef(onStay);
  useEffect(() => {
    activeRef.current = active;
    ownDirtyRef.current = dirty;
    dirtyRefRef.current = dirtyRefProp;
    messageRef.current = message ?? labels.confirm;
    paramRef.current = param;
    openKeyRef.current = openKey;
    onLeaveRef.current = onLeave;
    onStayRef.current = onStay;
  });

  // Whether the sentinel is believed to be the top entry.
  const sentinelOnStack = useRef(false);
  // When the last mouse navigation was handled — dedupes its sibling events and its popstate.
  const handledAt = useRef(0);
  // Set before the guard pops its own sentinel, so that pop's popstate is bookkeeping.
  const suppressPop = useRef(false);
  // The trap was due while a kit overlay owned the top entry; armed once that overlay's
  // Back has popped it (dev #604).
  const armPending = useRef(false);

  const pushSentinel = useCallback(() => {
    if (sentinelOnStack.current || onSentinelNow()) {
      sentinelOnStack.current = true;
      return;
    }
    if (overlayOnTop()) {
      armPending.current = true;
      return;
    }
    const prev: unknown = window.history.state;
    // The router's state kept, the marker added; the same URL, so the address bar does not
    // change and the router treats popping it as a re-render.
    window.history.pushState({ ...(prev && typeof prev === "object" ? prev : {}), [SENTINEL_KEY]: true }, "");
    sentinelOnStack.current = true;
  }, []);

  // Armed while open AND dirty; dropped on save, cancel, discard and unmount.
  useEffect(() => {
    if (!active || !dirty) return;
    pushSentinel();
    return () => {
      armPending.current = false;
      sentinelOnStack.current = false;
      // Still on the sentinel (the editor closed by some other way than Back, or the
      // page's own replace): pop it, so history stays clean. That pop's popstate is ours.
      if (onSentinelNow()) {
        suppressPop.current = true;
        window.history.back();
      }
    };
  }, [active, dirty, pushSentinel]);

  // popstate, the mouse buttons and beforeunload — installed once.
  useEffect(() => {
    const isDirty = () =>
      activeRef.current && (dirtyRefRef.current ? dirtyRefRef.current.current : ownDirtyRef.current);

    // true: the person discarded (dirty cleared); false: kept editing (editor put back).
    const askNow = () => {
      if (window.confirm(messageRef.current)) {
        onLeaveRef.current();
        return true;
      }
      onStayRef.current?.();
      return false;
    };

    const handlePop = () => {
      const landedOnSentinel = onSentinelNow();
      if (suppressPop.current) {
        suppressPop.current = false;
        sentinelOnStack.current = landedOnSentinel;
        return;
      }
      // The mouse intercept already asked for this navigation.
      if (Date.now() - handledAt.current < HANDLED_WINDOW_MS) {
        sentinelOnStack.current = landedOnSentinel;
        return;
      }
      if (!isDirty()) {
        sentinelOnStack.current = landedOnSentinel;
        return;
      }
      // Popped DOWN onto the sentinel (a param above it closed, a Forward undone): the
      // editor is unchanged, so this is not a leave.
      if (landedOnSentinel) {
        sentinelOnStack.current = true;
        return;
      }
      const consumed = sentinelOnStack.current;
      sentinelOnStack.current = false;
      if (!consumed && paramRef.current !== undefined) {
        // No sentinel popped: the router's own pop. If the URL still names the open editor,
        // something else closed — not a leave.
        const next = addressParam(paramRef.current) || null;
        if (next === openKeyRef.current) return;
      }
      if (askNow()) {
        // Discarded. If only the sentinel went (the URL still on the editor), honour the
        // Back by going back once more.
        if (consumed) window.history.back();
      } else if (consumed) {
        pushSentinel(); // kept editing: re-arm the trap
      }
    };

    const onPop = () => {
      handlePop();
      // An overlay that closed has popped its entry: arm the trap it held back.
      if (armPending.current && !overlayOnTop()) {
        armPending.current = false;
        if (isDirty()) pushSentinel();
      }
    };

    const onMouseNav = (event: MouseEvent) => {
      // 3 = Back, 4 = Forward. 0/1/2 are left alone, so drags and clicks are untouched.
      if (event.button !== 3 && event.button !== 4) return;
      if (!isDirty()) return;
      // pointerup, mouseup and auxclick of one press: one question.
      if (Date.now() - handledAt.current < HANDLED_WINDOW_MS) return;
      const discarded = askNow();
      handledAt.current = Date.now();
      if (!discarded) {
        // Kept editing: the native Back pops the sentinel same-document and `onStay` has put
        // the editor back. Re-arm once that settles, so a second Back is caught too — on a
        // deep-linked editor there is nothing in-app below.
        window.setTimeout(() => {
          if (!isDirty()) return;
          sentinelOnStack.current = onSentinelNow();
          pushSentinel();
        }, 0);
      }
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("pointerup", onMouseNav as EventListener);
    window.addEventListener("mouseup", onMouseNav);
    window.addEventListener("auxclick", onMouseNav);
    const unwarn = warnBeforeUnload(isDirty);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pointerup", onMouseNav as EventListener);
      window.removeEventListener("mouseup", onMouseNav);
      window.removeEventListener("auxclick", onMouseNav);
      unwarn();
    };
  }, [pushSentinel]);
}
