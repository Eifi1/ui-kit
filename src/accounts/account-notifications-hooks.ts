import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import type { NotificationSettingsPatch } from "../notifications/notification-types";
import { accountNotificationsApi } from "./account-notifications-api";
import type { AccountNotificationSettings, AccountNotificationsApi } from "./account-notifications-api";
import { useLandingSession } from "./account-session";
import { accountQueryKeys, useAccountsClient } from "./accounts-context";

/**
 * The notification settings' TanStack Query hooks (0.68, kit round B), on server-kit 0.34's
 * `notification_settings_router`, under the three apps' own key (`["notifications",
 * "settings"]`). keksdose's `useNotificationSettings` (notification-settings-cards.tsx),
 * Kurvenschmiede's `NotificationsCard` and kastlan's `use-notification-settings.ts` did the
 * same: one query, one mutation whose answer — the whole resource — goes into the cache, so
 * the types card, the quiet hours and keksdose's check-up read one state.
 *
 * Their one difference was the demo: Kurvenschmiede's server refuses a demo the `GET`,
 * kastlan asked only for staff that were no demo, keksdose's settings page drew no card for
 * one. The kit asks for no demo at all (it is mailed nothing), and takes `enabled` for an
 * app's own rule (kastlan's staff).
 */

/** The routes on the provider's client, one per client. */
function useNotificationsApi(): AccountNotificationsApi {
  const client = useAccountsClient();
  return useMemo(() => accountNotificationsApi(client.http), [client]);
}

/** `GET /notifications/settings`: every type the account can receive, each switch as it
 *  applies, and the knobs — `NotificationTypesSetting`'s `value` is `data.types`. */
export function useNotificationSettings<S extends AccountNotificationSettings = AccountNotificationSettings>(
  options: { enabled?: boolean } = {},
) {
  const api = useNotificationsApi();
  const account = useLandingSession() === "user";
  return useQuery<S>({
    queryKey: accountQueryKeys.notificationSettings,
    queryFn: () => api.settings<S>(),
    enabled: account && options.enabled !== false,
  });
}

/** `PATCH /notifications/settings`: one switch per call from the types card, or a knob. The
 *  answer replaces the cached resource; a refusal leaves it, and the card puts its switch
 *  back. `NotificationTypesSetting`'s `onChange` is `(patch) => update.mutateAsync(patch)`. */
export function useUpdateNotificationSettings<
  S extends AccountNotificationSettings = AccountNotificationSettings,
  P extends NotificationSettingsPatch = NotificationSettingsPatch,
>() {
  const api = useNotificationsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: P) => api.update<S>(patch),
    onSuccess: (settings) => queryClient.setQueryData<S>(accountQueryKeys.notificationSettings, settings),
  });
}

/**
 * `UnsubscribePanel`'s two doors, `onStop` and `onStopAll`, on the account client's
 * instance: `<UnsubscribePanel token={token} {...useUnsubscribe()} … />`. Signed in or out —
 * the signed token is the whole request — and a refusal is the panel's to read
 * (`unsubscribe_invalid`). The three apps' unsubscribe pages each passed their own two calls.
 */
export function useUnsubscribe(): {
  onStop: (token: string) => Promise<unknown>;
  onStopAll: (token: string) => Promise<unknown>;
} {
  const api = useNotificationsApi();
  return useMemo(() => ({ onStop: api.unsubscribe, onStopAll: api.unsubscribeAll }), [api]);
}
