import { useCallback, useMemo } from "react";

import { useAppearanceLabels } from "../components/appearance-labels";
import { toast } from "../components/toast";
import { isDemoSession } from "../demo/demo-session";
import { useDeviceZoneReport } from "../notifications/device-zone-report";
import {
  useAccountAppearance,
  type AccountAppearance,
  type AccountAppearancePatch,
} from "../settings/use-account-appearance";
import type { ContrastStore, ContrastMode } from "../theme/contrast";
import type { TextSizeStore, TextSize } from "../theme/text-size";
import type { AccountMe } from "./accounts-api";
import { useAccountsClient } from "./accounts-context";
import { useCurrentUser, useUpdateProfile } from "./accounts-hooks";

/**
 * The account wired into the shell (0.68, kit round B; Marcel 2026-12-01, "Ja, ganze Runde
 * B"): what each app wrote between its session and the kit's account-dependent parts —
 * `useDeviceZoneReport`, `useAccountAppearance`, the language bootstrap's pick and follow —
 * each a few lines over its own store and `useUpdateProfile`, the same in all three
 * (Kurvenschmiede's `device-zone-report.tsx`, `use-session-user.ts`,
 * `use-choose-language.ts` and the settings page's `AppearanceCards`; keksdose's
 * `account-language.tsx` and `use-appearance-picks.ts`; kastlan's settings page). Here on the
 * client's session, so an app on `<AccountsProvider>` wires none of it.
 *
 * Nothing here imports i18next: applying a language is `@eifi1/ui-kit/i18next`'s, and these
 * hand it the account's side (`useAccountLocale` to its `useFollowAccount`,
 * `useAccountLanguageSave` to its `usePickLanguage`), so neither entry reaches the other's
 * optional peer.
 */

/** The session's account, as the client keeps it: the last sign-in, renewal or `/auth/me`
 *  answer. `null` signed out. */
function useSessionAccount(): AccountMe | null {
  return useAccountsClient<AccountMe>().useSession((state) => state.user);
}

/**
 * Report this device's time zone to the account when it differs from the one stored (the
 * notifications contract §10.3, automatic only): the kit's `useDeviceZoneReport` on the
 * session's account and `useUpdateProfile`, whose answer the session keeps, so the zone
 * compared next is the one the server holds. Once per start and per account, so the next
 * person signed in on a shared PC is reported too; never for a demo, whose zone the server
 * does not keep; nothing signed out. Mount it once, in the shell.
 *
 * Kurvenschmiede's `DeviceZoneReport` and the half of keksdose's `AccountLanguageProvider`
 * that did this, line for line.
 */
export function useAccountZoneReport(): void {
  const user = useSessionAccount();
  const { mutateAsync } = useUpdateProfile<AccountMe>();
  useDeviceZoneReport({
    stored: user ? (user.device_timezone ?? null) : undefined,
    isDemo: isDemoSession(user),
    account: user?.id,
    report: (zone) => mutateAsync({ device_timezone: zone }),
  });
}

/**
 * The account's language as the server last answered it (`GET /auth/me`, read once per load
 * and after every account change, or a profile save's answer) — `undefined` while signed out
 * and while only the stored copy is known. For the i18n bootstrap's `useFollowAccount`, once,
 * in the shell:
 *
 * ```tsx
 * useFollowAccount(useAccountLocale());
 * ```
 *
 * Not the stored copy: that is what the bootstrap started from (its `account` option reads
 * the session), so the answer is what can be news — a language chosen on another device, an
 * account signed in here — and only where this device has no pick of its own, which outranks
 * it (settings §6.2). Kurvenschmiede's `useSessionUser` held this rule. Not for formatting:
 * the language on screen is the bootstrap's `useLanguage`.
 */
export function useAccountLocale(): string | undefined {
  const me = useCurrentUser<AccountMe>();
  return me.isPlaceholderData ? undefined : me.data?.locale;
}

/** What {@link useAccountLanguageSave} answers: the i18n bootstrap's `usePickLanguage`
 *  options, and the same three of the barrel's `useAccountLanguage`. */
export interface AccountLanguageSave {
  /** The account's language: `undefined` signed out (nothing is saved), `null` for an
   *  account with none yet. */
  account: string | null | undefined;
  /** `PATCH /auth/me {locale}` (`useUpdateProfile`, the answer kept in the session): the
   *  account's mails are written in it. */
  save: (code: string) => Promise<unknown>;
  /** A demo: its pick stays on the device (the landing-demo contract §6.4). */
  isDemo: boolean;
}

/**
 * The account's side of a language pick, for every switcher: `usePickLanguage(
 * useAccountLanguageSave())` with the i18n bootstrap, or spread into the barrel's
 * `useAccountLanguage`. A pick then becomes this device's and — signed in, not a demo — the
 * account's, which its mails are written in. Kurvenschmiede's `use-choose-language.ts` and
 * keksdose's `useLanguagePick` each spelt these three from their own session. Stable while
 * the session is, so a switcher's callback is too.
 */
export function useAccountLanguageSave(): AccountLanguageSave {
  const client = useAccountsClient<AccountMe>();
  const signedIn = client.useSession((state) => state.token !== null);
  const locale = client.useSession((state) => state.user?.locale ?? null);
  const isDemo = client.useSession((state) => isDemoSession(state.user));
  const { mutateAsync } = useUpdateProfile<AccountMe>();
  const save = useCallback((code: string) => mutateAsync({ locale: code }), [mutateAsync]);
  return useMemo(() => ({ account: signedIn ? locale : undefined, save, isDemo }), [signedIn, locale, save, isDemo]);
}

/** The two device stores {@link useAccountAppearancePicks} writes a pick to: the hooks
 *  `createTextSizeStore` and `createContrastStore` answer. */
export interface AccountAppearanceStores {
  textSize: TextSizeStore["useTextSizeStore"];
  contrast: ContrastStore["useContrastStore"];
}

/** What {@link useAccountAppearancePicks} takes besides the stores. */
export interface AccountAppearancePicksOptions {
  /** A pick the account did not take (offline, refused): the device keeps it. Default: the
   *  kit's toast, `appearance.saveFailed` ("It still applies on this device"). */
  onSaveFailed?: (error: unknown) => void;
}

/**
 * The text size and contrast as this device shows them, and the picks (the text-size
 * contract §6): the barrel's `useAccountAppearance` on the session's account, the app's two
 * device stores and `useUpdateProfile`. A pick becomes this device's choice and — signed in,
 * not a demo — the account's, so the next device adopts it; nothing writes either side on
 * its own.
 *
 * The picks never reject: a failed save is said the way all three apps said it, the kit's
 * `appearance.saveFailed` as a toast, at every place a pick is made — Settings ▸ Appearance
 * and the account menu's `AccountMenuTextSize` alike (keksdose's `useAppearancePicks` had
 * those two callers). Kurvenschmiede's `AppearanceCards`, kastlan's `AppearanceGroup` and
 * keksdose's `use-appearance-picks.ts` were each this wiring, with their own cards around it;
 * the cards stay the app's, since no two lay them out alike:
 *
 * ```tsx
 * const appearance = useAccountAppearancePicks({ textSize: useTextSizeStore, contrast: useContrastStore });
 * <TextSizeSetting value={appearance.textSize} onChange={appearance.pickTextSize} />
 * ```
 */
export function useAccountAppearancePicks(
  stores: AccountAppearanceStores,
  { onSaveFailed }: AccountAppearancePicksOptions = {},
): AccountAppearance {
  const user = useSessionAccount();
  const { mutateAsync } = useUpdateProfile<AccountMe>();
  const { saveFailed } = useAppearanceLabels();
  const deviceTextSize = stores.textSize((state) => state.size);
  const setTextSize = stores.textSize((state) => state.setSize);
  const deviceContrast = stores.contrast((state) => state.contrast);
  const setContrast = stores.contrast((state) => state.setContrast);
  const setDevice = useCallback(
    (patch: { textSize?: TextSize; contrast?: ContrastMode }) => {
      if (patch.textSize) setTextSize(patch.textSize);
      if (patch.contrast) setContrast(patch.contrast);
    },
    [setTextSize, setContrast],
  );
  const save = useCallback((patch: AccountAppearancePatch) => mutateAsync(patch), [mutateAsync]);
  const { textSize, contrast, sources, pickTextSize, pickContrast } = useAccountAppearance({
    account: user,
    device: { textSize: deviceTextSize, contrast: deviceContrast },
    setDevice,
    save,
    isDemo: isDemoSession(user),
  });
  const failed = useCallback(
    (error: unknown) => (onSaveFailed ? onSaveFailed(error) : void toast.error(saveFailed)),
    [onSaveFailed, saveFailed],
  );
  return useMemo(
    () => ({
      textSize,
      contrast,
      sources,
      pickTextSize: (size: TextSize) => pickTextSize(size).catch(failed),
      pickContrast: (mode: ContrastMode) => pickContrast(mode).catch(failed),
    }),
    [textSize, contrast, sources, pickTextSize, pickContrast, failed],
  );
}
