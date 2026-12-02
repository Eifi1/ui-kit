import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { accountLegalApi } from "./account-legal-api";
import type { AccountLegalApi, AccountLegalChangeSendResult, AccountLegalChangeStanding } from "./account-legal-api";
import { useLandingSession } from "./account-session";
import { accountQueryKeys, useAccountsClient } from "./accounts-context";

/**
 * The legal changes' TanStack Query hooks (0.68, kit round B) on server-kit 0.34's
 * `legal.router`: the notice's list for every app, and keksdose's admin card's send.
 */

/** The routes on the provider's client, one per client. */
function useLegalApi(): AccountLegalApi {
  const client = useAccountsClient();
  return useMemo(() => accountLegalApi(client.http), [client]);
}

/**
 * `GET /legal/changes`, for `LegalChangeNotice`'s `announcements`: an empty list while
 * nothing is announced, and the notice then draws nothing — as it does for a failed
 * request, which is no notice rather than an error.
 *
 * Read once an hour at most: a change is announced at a release, not by the minute
 * (Kurvenschmiede and kastlan; keksdose read it at every mount). Public, so it asks without
 * a session too; the notice belongs to the signed-in frame, so mount it there, or pass
 * `enabled` (Kurvenschmiede asked only with a session). keksdose's key, `["legal",
 * "changes"]`; the provider keeps it across accounts, since it is the same for all.
 */
export function useLegalChanges(options: { enabled?: boolean } = {}) {
  const api = useLegalApi();
  return useQuery({
    queryKey: accountQueryKeys.legalChanges,
    queryFn: () => api.changes(),
    enabled: options.enabled !== false,
    staleTime: 60 * 60_000,
  });
}

/** `GET /admin/legal-changes`: each change not yet in effect, its days, whether it may be
 *  mailed today and how far its mail has come — keksdose's `LegalChangesPanel`. */
export function useAdminLegalChanges(options: { enabled?: boolean } = {}) {
  const api = useLegalApi();
  const account = useLandingSession() === "user";
  return useQuery({
    queryKey: accountQueryKeys.adminLegalChanges,
    queryFn: () => api.admin.standing(),
    enabled: account && options.enabled !== false,
  });
}

/**
 * Send one change's mail: `mutate(key)` posts batch after batch until the server stops for
 * another reason than the batch's end, each batch's counts written into
 * {@link useAdminLegalChanges}' row as it lands — keksdose's loop, so the card's progress
 * moves with a long send. Resolves the last batch: `stopped` `done`, or `failures` /
 * `partial` for the card to say why it ended short (sending again is safe: a batch never
 * mails anyone twice). Done or refused, the list is read again.
 */
export function useLegalChangeSend() {
  const api = useLegalApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key: string): Promise<AccountLegalChangeSendResult> => {
      for (;;) {
        const batch = await api.admin.send(key);
        queryClient.setQueryData<AccountLegalChangeStanding[]>(accountQueryKeys.adminLegalChanges, (rows) =>
          rows?.map((row) =>
            row.key === batch.key ? { ...row, recipients: batch.recipients, mailed: batch.mailed } : row,
          ),
        );
        if (batch.stopped !== "batch") return batch;
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: accountQueryKeys.adminLegalChanges }),
  });
}
