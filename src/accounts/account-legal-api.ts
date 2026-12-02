import type { LegalChangeAnnouncement } from "../components/legal-change-notice";
import type { AccountsHttp, AccountsRequest } from "./accounts-client";

/**
 * The routes of server-kit 0.34's `legal.router` (0.68, kit round B): the public
 * `GET /legal/changes` that `LegalChangeNotice` reads, and the admin's
 * `GET /admin/legal-changes` and `POST /admin/legal-changes/send` — typed once on the
 * account client's `http`. keksdose (`legalApi`, `adminApi.legalChanges` /
 * `sendLegalChange`), Kurvenschmiede (`legalApi`) and kastlan (`getLegalChanges`) wrote the
 * public call; only keksdose had the admin's card.
 */

/** Whether a change may be mailed today (server-kit's `SendState`): `not_yet` before its
 *  announcement, `too_late` past its `mail_by` (30 days' notice no longer possible). */
export type AccountLegalChangeSendState = "open" | "not_yet" | "too_late";

/** One change that has not taken effect (`LegalChangeStanding`, keksdose's
 *  `AdminLegalChange`): its days, whether it may be mailed today, and how far its mail has
 *  come. The dates are ISO days (`"2026-12-15"`). */
export interface AccountLegalChangeStanding {
  /** `<page>:<effective>`, the name the send takes. */
  key: string;
  page: LegalChangeAnnouncement["page"];
  announced: string;
  effective: string;
  /** The last day a mail still gives 30 days' notice. */
  mail_by: string;
  href: string | null;
  send: AccountLegalChangeSendState;
  /** The accounts owed the mail today. */
  recipients: number;
  /** How many of them have it. */
  mailed: number;
}

/** Why a batch ended (server-kit's `StopReason`): `done`, every account mailed; `partial`,
 *  the list's end with a failure in it (sending again tries exactly those); `batch`, the
 *  batch was sent — call again; `failures`, failures in a row stopped it. */
export type AccountLegalChangeStop = "done" | "partial" | "batch" | "failures";

/** What one batch did (`LegalChangeSendResult`): counts, never who. */
export interface AccountLegalChangeSendResult {
  key: string;
  sent: number;
  skipped: number;
  failed: number;
  /** `false` while accounts are left: call again. */
  complete: boolean;
  stopped: AccountLegalChangeStop;
  recipients: number;
  mailed: number;
}

/** The routes, as {@link accountLegalApi} answers them. */
export interface AccountLegalApi {
  /** `GET /legal/changes`: the changes announced and not yet in effect, soonest first.
   *  Public: it names pages and dates, nothing of a person. */
  changes(): Promise<LegalChangeAnnouncement[]>;
  admin: {
    /** `GET /admin/legal-changes`: every change not yet in effect. */
    standing(): Promise<AccountLegalChangeStanding[]>;
    /** `POST /admin/legal-changes/send {key}`: ONE batch (the server mails at most 200 per
     *  request). 404 `legal_change_unknown`, 409 `legal_change_sending` or past its notice. */
    send(key: string): Promise<AccountLegalChangeSendResult>;
  };
}

/** The routes on the account client's instance: `accountLegalApi(client.http)`, at the
 *  routers' defaults. */
export function accountLegalApi(http: AccountsHttp): AccountLegalApi {
  const call = async <R>(method: AccountsRequest["method"], url: string, data?: unknown): Promise<R> =>
    (await http.request({ method, url, data })).data as R;
  return {
    changes: () => call("get", "/legal/changes"),
    admin: {
      standing: () => call("get", "/admin/legal-changes"),
      send: (key) => call("post", "/admin/legal-changes/send", { key }),
    },
  };
}
