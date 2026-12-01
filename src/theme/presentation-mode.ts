import { create } from "zustand";
import { persist } from "zustand/middleware";
import { logger } from "../lib/logger";

/**
 * Presentation mode (0.68, lifted from keksdose's `ui-prefs-store.ts` and `app.css`,
 * feedback #286): sharing the app on a screen or a projector without showing the real
 * figures. Every value tagged `data-private` blurs while the `demo-mode` class is on
 * `<html>`; the rule is in `tokens.css` since 0.68, beside the tokens, so an app ships
 * the switch and nothing else. Before, the kit tagged its figures (`sensitive`, `redact`)
 * and documented the class, and each app had to write the rule and the store itself.
 *
 * Pure CSS on purpose (keksdose #336): the formatters keep returning the real number and
 * the class blurs it, so flipping the switch re-renders nothing and refetches nothing —
 * the dots-instead-of-digits version it replaced invalidated every query on a style change.
 *
 * Per device and persisted, so a reload during a shared screen stays masked; applied
 * before the first paint ({@link createPresentationModeStore}'s
 * `applyPersistedPresentationMode`), so a reload never flashes the figures either.
 *
 * Deliberately NOT one of the device settings a reset clears (docs/settings-harmonization.md
 * §11.6 decision 6): it is a mask, not a look, and a reset that unblurs figures during a
 * shared screen is what #286 prevents. It has its own switch.
 */

/** The class on `<html>` that `tokens.css` blurs `[data-private]` under. */
const PRESENTATION_CLASS = "demo-mode";

/** Put the class on `<html>`, or take it off. Nothing else changes: see the module note. */
function applyPresentationMode(on: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle(PRESENTATION_CLASS, on);
}

export interface PresentationModeState {
  /** Figures tagged `data-private` are blurred. */
  on: boolean;
  setOn: (on: boolean) => void;
  toggle: () => void;
}

export interface PresentationModeOptions {
  /**
   * The value for a device with nothing stored under the key yet. For an app moving its
   * switch from a store of its own: read the old value here, so no device that was
   * presenting comes back unmasked (keksdose's `privacyMode` in `keksdose-ui-prefs`). A
   * read that throws counts as off.
   */
  initial?: () => boolean | null | undefined;
}

/**
 * Build the presentation-mode store under `storageKey` (persisted as `{ state: { on } }`).
 * One per app, at module scope.
 *
 * - `usePresentationMode` — the zustand store: `usePresentationMode((s) => s.on)` for the
 *   switch's state and for a screen that hides more than a blur can (a nav entry, a search
 *   result), `setOn` / `toggle` for the switch. Every change puts the class on `<html>`.
 * - `applyPersistedPresentationMode()` — call it once in the entry point, before
 *   `createRoot`, beside `applyPersistedTheme`: the stored value is on `<html>` before the
 *   first paint. The store reads localStorage synchronously when it is created, so this is
 *   the persisted value. Returns it.
 */
export function createPresentationModeStore(storageKey: string, options: PresentationModeOptions = {}) {
  let initial = false;
  try {
    initial = options.initial?.() === true;
  } catch {
    initial = false;
  }
  const usePresentationMode = create<PresentationModeState>()(
    logger(
      persist(
        (set, get) => ({
          on: initial,
          setOn: (on) => set({ on: on === true }),
          toggle: () => set({ on: !get().on }),
        }),
        {
          name: storageKey,
          version: 1,
          partialize: (s) => ({ on: s.on }),
          merge: (persisted, current) => {
            const value = (persisted as { on?: unknown } | null | undefined)?.on;
            return { ...current, on: typeof value === "boolean" ? value : current.on };
          },
        },
      ),
      "presentation-mode",
    ),
  );
  // Every change, whoever made it (the setter, `setState`, a rehydrate), reaches <html>.
  usePresentationMode.subscribe((state, previous) => {
    if (state.on !== previous.on) applyPresentationMode(state.on);
  });

  function applyPersistedPresentationMode(): boolean {
    const on = usePresentationMode.getState().on;
    applyPresentationMode(on);
    return on;
  }

  return { usePresentationMode, applyPersistedPresentationMode };
}

export type PresentationModeStore = ReturnType<typeof createPresentationModeStore>;
