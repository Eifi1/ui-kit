import { useEffect, useState } from "react";

import { CompleteNameDialog, type CompleteNameLabels } from "../auth/complete-name-dialog";
import { isDemoSession } from "../demo/demo-session";
import type { LabelOverride } from "../i18n/kit-labels";
import { readSessionStored, writeSessionStored } from "../lib/safe-storage";
import { jwtClaims } from "../lib/session-refresh";
import { useFailureBeside } from "./account-failure";
import type { AccountMe } from "./accounts-api";
import { useAccountsClient } from "./accounts-context";
import { useCurrentUser, useUpdateProfile } from "./accounts-hooks";

/**
 * "Later" on the name question, and the sign-in it was said in: the account, and server-kit's
 * `sid` claim — the server session a sign-in starts and a renewal (a refresh, a password
 * change's fresh pair) keeps. `null` where the token carries none.
 */
interface Later {
  account: number | string;
  session: string | null;
}

function readLater(key: string): Later | null {
  const raw = readSessionStored(key);
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { account, session } = value as Record<string, unknown>;
    if (typeof account !== "number" && typeof account !== "string") return null;
    return { account, session: typeof session === "string" ? session : null };
  } catch {
    // Not JSON: another record under the same name (Kurvenschmiede's zustand one), or a torn
    // write. Read as none, so the question is asked once more.
    return null;
  }
}

/** The server session a token belongs to (server-kit's `sid`, since 0.31), `null` for a token
 *  that names none. */
function sessionOf(token: string): string | null {
  const sid = jwtClaims(token)?.sid;
  return typeof sid === "string" ? sid : null;
}

/** What {@link AccountCompleteNamePrompt} takes. */
export interface AccountCompleteNamePromptProps {
  /**
   * The tab's `sessionStorage` key "Later" is kept under — the app's, as `useBillingCheckoutReturn`'s
   * is, so its list of keys has it; on the privacy page it is the sign-in's line
   * (`accountStorageEntries`' `session`). In the tab and not on the device: a reload does not
   * ask again, and nothing of it outlives the tab.
   */
  storageKey: string;
  /** The dialog's words over the provider's `completeName`. */
  labels?: LabelOverride<CompleteNameLabels>;
}

/**
 * "Complete your name" in the shell (docs/auth-harmonization.md §3.3; 0.68, kit round B, the
 * account wired into the shell): the kit's `CompleteNameDialog`, asked of the signed-in
 * account while `/auth/me` answers `name_incomplete` — never of a demo, whose save the server
 * refuses. Mount it once, in the layout of the signed-in pages, outside any write lock of the
 * app's (the name is the account's own, and the dialog's Save locks only for a lock that is
 * not billing's).
 *
 * Kurvenschmiede's `complete-name-gate.tsx` with `name-deferred.ts` and keksdose's
 * `complete-name-prompt.tsx` with its auth store's `nameDeferred`, made one:
 *  - **"Later" holds until the next sign-in**, and blocks nothing: an incomplete name is no
 *    reason to keep anybody from their work. A renewal is no sign-in (Kurvenschmiede's F106),
 *    nor a reload. Both apps forgot "Later" in their own session-end hook; this keys it by the
 *    token's `sid` instead, which a sign-in replaces and a renewal keeps, so no app wires a
 *    session end for it — and another account signed in here is asked, whatever the last one
 *    said. A token with no `sid` (not server-kit's) is told apart by the account alone, and
 *    "Later" is forgotten when this sees the tab signed out.
 *  - **It reads `/auth/me`** (`useCurrentUser`), the stored account first: a session kept
 *    from before the flag existed (keksdose's) is asked once the server has answered.
 *  - **Saving** is `useUpdateProfile`, whose answer replaces the session's account, whose
 *    `name_incomplete` is then false — the dialog goes because the question does. A failed
 *    save stays open with the names, worded as the account cards word it (`useFailureBeside`:
 *    offline, the server's fault, a coded refusal; the dialog's own sentence for the rest).
 */
export function AccountCompleteNamePrompt({ storageKey, labels }: AccountCompleteNamePromptProps) {
  const client = useAccountsClient<AccountMe>();
  const token = client.useSession((state) => state.token);
  const me = useCurrentUser<AccountMe>().data;
  const save = useUpdateProfile<AccountMe>();
  const describe = useFailureBeside([]);
  const [later, setLater] = useState<Later | null>(() => readLater(storageKey));
  const [error, setError] = useState<string>();

  // Signed out: the next sign-in asks again — for a token that names no session, the only
  // way to tell a sign-in from a renewal. The state during render, as CompleteNameDialog
  // resets its draft, so no frame after a sign-in reads the last one's "Later"; the tab's
  // copy in an effect.
  if (token === null && later !== null) setLater(null);
  useEffect(() => {
    if (token === null) writeSessionStored(storageKey, null);
  }, [token, storageKey]);

  if (token === null || !me || isDemoSession(me) || me.name_incomplete !== true) return null;
  const session = sessionOf(token);
  if (later !== null && String(later.account) === String(me.id) && later.session === session) return null;

  return (
    <CompleteNameDialog
      // Another account signed in over this one starts from its own names.
      key={me.id}
      firstName={me.first_name}
      lastName={me.last_name}
      lastNameRequired={client.lastNameRequired}
      labels={labels}
      error={error}
      onSave={async ({ firstName, lastName }) => {
        setError(undefined);
        try {
          await save.mutateAsync({ first_name: firstName, last_name: lastName });
        } catch (failure) {
          setError(describe(failure));
          throw failure;
        }
      }}
      onClose={(saved) => {
        if (saved) return;
        const said: Later = { account: me.id, session };
        writeSessionStored(storageKey, JSON.stringify(said));
        setLater(said);
      }}
    />
  );
}
