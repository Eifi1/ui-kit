import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";

import type { AccountMe } from "./accounts-api";
import type { AccountTokens } from "./accounts-client";
import { useAccountsClient } from "./accounts-context";
import type { AccountUser } from "./session-store";

/** What {@link useDemoStart} takes. */
export interface DemoStartOptions {
  /** The visitor's language, so the demo opens in it (`i18n.resolvedLanguage`); left out,
   *  the server's default. A demo's later pick stays on its device. */
  locale?: string;
  /** Where the demo opens, with `replace`: keksdose's `/budget`, Kurvenschmiede's and
   *  kastlan's `/dashboard`. */
  home: string;
}

/**
 * `DemoStart`'s `start` and `onStarted` on server-kit 0.34's `demo_session_router` (0.68,
 * kit round B): `<DemoStart {...useDemoStart({ locale, home: "/dashboard" })} access={…} />`.
 *
 * - `start`: `POST /auth/demo-session {locale}` on the account client's instance — anonymous
 *   on purpose; the answer is a session with no refresh token (a throwaway account gets no
 *   second credential) and `expires_at`, the demo's end. `DemoStart` calls it once per mount
 *   and reads a refusal's code (`demo_rate_limited`, `demo_capacity`, `demo_disabled`,
 *   `demo_not_ready`).
 * - `onStarted`: the session is the client's like any other (`storeSession`: a new account
 *   over whatever this tab held, its refresh token included — one left behind would be
 *   tried on the demo's first 401), then the home page, replacing `/demo`.
 *
 * keksdose's `DemoStartPage`, Kurvenschmiede's `DemoPage` and kastlan's `DemoStartPage`
 * passed these two by hand, each over its own `authApi`; Kurvenschmiede's already went
 * through `storeSession`. Needs a router above it.
 */
export function useDemoStart<U extends AccountUser = AccountMe>({ locale, home }: DemoStartOptions) {
  const client = useAccountsClient<U>();
  const navigate = useNavigate();
  const start = useCallback(
    async (): Promise<AccountTokens<U>> =>
      (await client.http.request({ method: "post", url: "/auth/demo-session", data: locale ? { locale } : {} }))
        .data as AccountTokens<U>,
    [client, locale],
  );
  const onStarted = useCallback(
    (answer: AccountTokens<U>) => {
      client.storeSession(answer);
      void navigate(home, { replace: true });
    },
    [client, navigate, home],
  );
  return useMemo(() => ({ start, onStarted }), [start, onStarted]);
}
