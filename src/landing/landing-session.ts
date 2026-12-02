import { isDemoSession } from "../demo/demo-session";
import type { DemoSessionUser } from "../demo/demo-session";
import type { LandingSession } from "./landing-actions";

/** What {@link landingSessionOf} reads: a session store's state — the accounts client's
 *  `AccountSession` (`{ token, user }`), or an app's own store with the same two fields. */
export interface LandingSessionSource {
  /** The access token this tab sends; `null` (or empty) while nobody is signed in. */
  token: string | null | undefined;
  user?: DemoSessionUser | null;
}

/**
 * Who is looking at a public page, in the kit's terms (docs/landing-demo-harmonization.md
 * §3.1, §4.1): `"none"` without a token, `"demo"` for a demo's (`isDemoSession`), `"user"`
 * for any other — the `session` that `PublicHeader`, `LandingActions`, `Hero`, `CtaBand`
 * and the routing parts take.
 *
 * 0.68 (kit round B): keksdose, Kurvenschmiede and kastlan each wrote this as their own
 * `useLandingSession`, three lines over their own auth store, the same rule in all three.
 * An app on `@eifi1/ui-kit/accounts` takes that entry's `useLandingSession()`; an app on its
 * own store selects with this — `useAuth((s) => landingSessionOf(s))` — and returns a
 * string, so the selector never re-renders for a new object.
 *
 * A token with no user yet (a store that writes the token first) is an account, not a
 * demo: keksdose's rule, which decides by the token and asks the user only about the demo.
 * A demo is not "signed in" on a public page — it is still offered access, which is what
 * the demo is for (§5.6).
 */
export function landingSessionOf(source: LandingSessionSource | null | undefined): LandingSession {
  if (!source?.token) return "none";
  return isDemoSession(source.user) ? "demo" : "user";
}
