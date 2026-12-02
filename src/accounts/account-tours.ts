import { signOutTourProgress } from "../tour/use-tour-progress";
import type {
  TourProgressAccount,
  TourProgressAdopt,
  TourProgressBody,
  UseTourProgressOptions,
} from "../tour/use-tour-progress";
import type { AccountsHttp } from "./accounts-client";
import { useAccountsClient } from "./accounts-context";
import type { AccountUser } from "./session-store";

/** What {@link accountTourProgress} takes. */
export interface AccountTourProgressOptions {
  /** The device's record, read signed out: Kurvenschmiede's `kurvenschmiede.tours:visitor`,
   *  kastlan's `kastlan.tours.completions`. */
  storageKey: string;
  /** One account's cache on this device — per account, because a computer may be shared.
   *  Default `${storageKey}:${id}` (kastlan's); Kurvenschmiede passes its `tourProgressKey`. */
  accountKey?: (userId: AccountUser["id"]) => string;
  /** An older shape of the device's record (kastlan's id list): `useTourProgress`'s
   *  `migrate`, for `storageKey`. */
  migrate?: UseTourProgressOptions["migrate"];
  /** Taking over the device's record at the first account's first load
   *  (`TourProgressAdopt`): kastlan's `{ storageKey, discard: true }` — an office computer
   *  hands nobody another person's marks. Left out, the device's record stays the device's. */
  adopt?: TourProgressAdopt;
}

/** What {@link accountTourProgress} answers. */
export interface AccountTourProgress {
  /** `GET` and `PATCH /tours/progress` on the account client's instance, with `adopt`: the
   *  `account` an app hands `useTourProgress` itself. */
  account: TourProgressAccount;
  /** Where and how `user`'s completed tours are kept, ONE stable object per key — the kit
   *  remembers a key's `account` from the first object it is handed. Signed out: the
   *  device's record. A demo: a key of its own and no account (`/tours/progress` refuses a
   *  demo). An account: its cache, behind its record on the server. */
  optionsFor(user: AccountUser | null | undefined): UseTourProgressOptions;
  /** The end of `user`'s session (`onSessionEnded`): its cache goes, synchronously and with
   *  no request; what waits to be sent stays under its own key for its next sign-in here. A
   *  demo's whole record goes. */
  forget(user: AccountUser | null | undefined): void;
}

/**
 * Tour progress on the account (0.68, kit round B; docs/tours-harmonization.md §10, server-kit
 * 0.33's `tour_progress_router`, whose store 0.34 lifted): the account record behind
 * `useTourProgress` and `TourProvider`'s `progress`, keyed per account — Kurvenschmiede's
 * `tourProgressOptions` (features/tours/app-tours.ts) and `forgetTheAccount`'s tour line,
 * kastlan's `tourProgressFor` (features/tours/tour-progress.ts), the same twenty lines.
 * Build it once, at module scope, beside the client:
 *
 *     export const tours = accountTourProgress(accounts.http, { storageKey: "app.tours" });
 *     // the provider, the menu, the tours page:
 *     const progress = useAccountTourProgress(tours);
 *     // createAccountsClient({ onSessionEnded: ({ user }) => tours.forget(user), … })
 *
 * Their one difference was the demo. Kurvenschmiede gave it a key of its own, dropped at the
 * demo's end; kastlan put it on the device's record, so the visitor after it inherited its
 * marks, against a key per demo id left behind. Kurvenschmiede's: the accounts client ends
 * every demo it sees — a 401 at the next start if the tab was closed — and `forget` takes
 * the key along.
 */
export function accountTourProgress(http: AccountsHttp, options: AccountTourProgressOptions): AccountTourProgress {
  const { storageKey, migrate, adopt } = options;
  const accountKey = options.accountKey ?? ((id: AccountUser["id"]) => `${storageKey}:${id}`);
  type Wire = { completed: Record<string, string> };
  const account: TourProgressAccount = {
    // Each call reads the session's token as it runs, through the instance: never captured.
    load: async () => (await http.request({ method: "get", url: "/tours/progress" })).data as Wire,
    save: async (body: TourProgressBody) =>
      (await http.request({ method: "patch", url: "/tours/progress", data: body })).data as Wire,
    ...(adopt ? { adopt } : {}),
  };
  const device: UseTourProgressOptions = migrate ? { storageKey, migrate } : { storageKey };
  const byKey = new Map<string, UseTourProgressOptions>();
  return {
    account,
    optionsFor(user) {
      if (!user) return device;
      const key = accountKey(user.id);
      let found = byKey.get(key);
      if (!found) {
        found = user.is_demo === true ? { storageKey: key } : { storageKey: key, account };
        byKey.set(key, found);
      }
      return found;
    },
    forget(user) {
      if (user) signOutTourProgress(accountKey(user.id));
    },
  };
}

/** {@link AccountTourProgress.optionsFor} for the session `<AccountsProvider>` hands down:
 *  `TourProvider`'s `progress` and every `useTourProgress` reader's options. */
export function useAccountTourProgress(tours: AccountTourProgress): UseTourProgressOptions {
  const user = useAccountsClient().useSession((state) => state.user);
  return tours.optionsFor(user);
}
