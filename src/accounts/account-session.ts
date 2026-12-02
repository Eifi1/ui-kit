import { landingSessionOf } from "../landing/landing-session";
import type { LandingSession } from "../landing/landing-actions";
import { useAccountsClient } from "./accounts-context";

/**
 * Who is looking at a public page (docs/landing-demo-harmonization.md §3.1): `"none"`,
 * `"demo"` or `"user"`, from the session `<AccountsProvider>` hands down — the `session`
 * that `PublicHeader`, `LandingActions`, `Hero`, `CtaBand`, `RootEntry` and
 * `RedirectIfAuthed` take.
 *
 * 0.68 (kit round B, "the account wired into the shell"): Kurvenschmiede's
 * `features/landing/access.ts`, keksdose's `shared/hooks/use-landing-session.ts` and
 * kastlan's `features/landing/use-landing-session.ts` were the same three lines over each
 * app's own store. The client's store is read synchronously from where the session is kept
 * (the device, the tab, the page), so there is never a `"loading"` to wait for — kastlan's
 * `useRestoredSession`, which revived an in-memory token first, has nothing to do here.
 *
 * The kit's own account hooks gate on it too: the billing, the notification settings and
 * the tours read nothing while it is `"none"`, and nothing a demo is refused while it is
 * `"demo"`.
 */
export function useLandingSession(): LandingSession {
  // A string, not the state: the selector re-renders only when the answer changes.
  return useAccountsClient().useSession((state) => landingSessionOf(state));
}
