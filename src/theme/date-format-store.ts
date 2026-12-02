import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KitDateFormatter } from "../i18n/kit-labels";
import { registerDeviceSetting } from "../lib/device-settings";
import { dateFormatterFor, isDateFormatPreference, type DateFormatPreference } from "../lib/date-format";
import { logger } from "../lib/logger";

/**
 * Where the date-format preference is KEPT (0.68, lifted from keksdose's
 * `shared/state/date-format-store.ts`, feedback #180). The kit has known the
 * preference's vocabulary since 0.46 — the options, the resolver, the renderer and
 * {@link DateFormatSetting} — but not its value, so each app that offered the choice
 * wrote the same persisted store again; kastlan passes a fixed format today because it
 * had none.
 *
 * Per device, like the theme, text-size and contrast stores beside it, and NOT an account
 * column: it is a pure rendering choice. Nothing server-side formats a date into text for
 * the reader, so a column would buy cross-device sync at the cost of a migration, an API
 * field and a round-trip on every cold start. If a server-rendered date ever appears (a
 * push body, an emailed report), that is the moment the trade-off flips.
 *
 * Shaped like `createThemeStore`: one per app, at module scope, under the app's own key.
 * It joins "Reset this device's settings" as an appearance (back to `"auto"`), so an app
 * drops its own registration of the key.
 */

export interface DateFormatState {
  /** The device's choice; `"auto"` (the default) follows the interface language. */
  preference: DateFormatPreference;
  setPreference: (preference: DateFormatPreference) => void;
}

/**
 * Build the date-format store under `storageKey` (persisted as `{ state: { preference } }`).
 *
 * - `useDateFormat` — the zustand store: `useDateFormat((s) => s.preference)` in a
 *   component, `useDateFormat.getState().preference` in a formatter that runs outside one.
 *   Its setter is what {@link DateFormatSetting}'s `onChange` takes.
 * - `useDateFormatter(language)` — the `<UiKitProvider formatDate>` for the stored
 *   preference ({@link dateFormatterFor}), memoised on the preference and the language and
 *   subscribed to the store, so every kit date on screen follows the setting the moment
 *   it changes.
 *
 * What comes back from storage is a preference only if it is still one of the options: an
 * edited or corrupted entry, or one a build with other options wrote, handed to `Intl` as
 * a locale rendered every date in the BROWSER's shape (08/01/2026 on a US machine,
 * whatever the language), and the settings select had no option matching it. Anything
 * else reads as `"auto"`. keksdose's own store kept the value as `pref`; that name is read
 * too, so no device's dates move when it switches to this one.
 */
export function createDateFormatStore(storageKey: string) {
  const useDateFormat = create<DateFormatState>()(
    logger(
      persist(
        (set) => ({
          preference: "auto" as DateFormatPreference,
          setPreference: (preference) => set({ preference: isDateFormatPreference(preference) ? preference : "auto" }),
        }),
        {
          name: storageKey,
          version: 1,
          partialize: (s) => ({ preference: s.preference }),
          merge: (persisted, current) => {
            const state = persisted as { preference?: unknown; pref?: unknown } | null | undefined;
            const value = state?.preference ?? state?.pref;
            return { ...current, preference: isDateFormatPreference(value) ? value : current.preference };
          },
        },
      ),
      "date-format",
    ),
  );
  // Reset this device's settings (docs/settings-harmonization.md §11.4): back to "auto"
  // through the setter, which persists it; the provider's formatter re-renders the dates.
  registerDeviceSetting({
    key: storageKey,
    kind: "appearance",
    reset: () => useDateFormat.getState().setPreference("auto"),
  });

  function useDateFormatter(language: string | undefined): KitDateFormatter {
    const preference = useDateFormat((s) => s.preference);
    return useMemo(() => dateFormatterFor(preference, language), [preference, language]);
  }

  return { useDateFormat, useDateFormatter };
}

export type DateFormatStore = ReturnType<typeof createDateFormatStore>;
