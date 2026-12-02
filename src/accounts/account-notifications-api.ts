import type {
  DigestCadence,
  NotificationSettingsPatch,
  NotificationTypesValue,
} from "../notifications/notification-types";
import type { AccountsHttp, AccountsRequest } from "./accounts-client";

/**
 * The routes of server-kit 0.34's `notification_settings_router` (0.68, kit round B):
 * `GET` and `PATCH /notifications/settings`, and the two one-click unsubscribes — typed once
 * on the account client's `http`. keksdose (`pushApi.getSettings` / `updateSettings` /
 * `stopEmails` / `stopAllEmails`), Kurvenschmiede (`notificationsApi`) and kastlan
 * (`endpoints.notifications`, `features/settings/hooks/use-notification-settings.ts`) wrote
 * the same four calls; server-kit lifted the routes from the three of them.
 */

/**
 * `GET /notifications/settings` and the `PATCH`'s answer (`NotificationSettingsResponse`): every
 * type the account can receive, each switch as it applies, and the knobs where the app has
 * them (keksdose's quiet hours and digest; server-kit's `QuietHoursFields`, `DigestFields`).
 * An app with knobs of its own (keksdose's low-balance threshold) names its type.
 */
export interface AccountNotificationSettings {
  types: NotificationTypesValue;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
  digest_cadence?: DigestCadence;
}

/** What a valid unsubscribe token did (`Unsubscribed`): that type's mail off, or every
 *  notification mail. The same whatever there was to switch — it says nothing of anybody. */
export interface AccountUnsubscribed {
  stopped: "these" | "all";
}

/** The routes, as {@link accountNotificationsApi} answers them. */
export interface AccountNotificationsApi {
  /** `GET /notifications/settings`. */
  settings<S extends AccountNotificationSettings = AccountNotificationSettings>(): Promise<S>;
  /** `PATCH /notifications/settings`: a type or a switch left out keeps, `null` resets it;
   *  the answer is the whole resource. */
  update<S extends AccountNotificationSettings = AccountNotificationSettings>(
    patch: NotificationSettingsPatch,
  ): Promise<S>;
  /** `POST /notifications/unsubscribe/{token}`: the token's type's mail off. No account
   *  needed — the signed token is the whole request; 400 `unsubscribe_invalid`. */
  unsubscribe(token: string): Promise<AccountUnsubscribed>;
  /** `POST /notifications/unsubscribe/{token}/all`: every notification mail off. */
  unsubscribeAll(token: string): Promise<AccountUnsubscribed>;
}

/** The routes on the account client's instance: `accountNotificationsApi(client.http)`, at
 *  the router's default prefix, `/notifications`. */
export function accountNotificationsApi(http: AccountsHttp): AccountNotificationsApi {
  const call = async <R>(method: AccountsRequest["method"], url: string, data?: unknown): Promise<R> =>
    (await http.request({ method, url, data })).data as R;
  const link = (token: string) => `/notifications/unsubscribe/${encodeURIComponent(token)}`;
  return {
    settings: () => call("get", "/notifications/settings"),
    update: (patch) => call("patch", "/notifications/settings", patch),
    unsubscribe: (token) => call("post", link(token)),
    unsubscribeAll: (token) => call("post", `${link(token)}/all`),
  };
}
