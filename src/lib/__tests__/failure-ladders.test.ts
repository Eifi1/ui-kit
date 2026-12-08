import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_BILLING_LABELS as BILLING } from "../../billing/billing-labels";
import { describeAccountFailure, useFailureBeside } from "../../accounts/account-failure";
import { DEFAULT_ACCOUNT_FAILURE_LABELS as ACCOUNT } from "../../accounts/account-failure-labels";
import { describeApiFailure, DEFAULT_API_FAILURE_LABELS as API, SERVER_ERROR_DETAIL } from "../api-failure";

/**
 * One set of failed requests through every ladder that words one (refactor audit 2026-12-08,
 * ACC-1): `describeApiFailure`, `describeAccountFailure` and what a kit card asks beside its own
 * words (`useFailureBeside`). Each ladder had its own reading of "no answer", the timeout and
 * the body, and a fix that reached one of them left its twin wrong (ACC-3: a bug's TypeError
 * read "offline" on every account card). Where the readings are the same kind of failure, the
 * ladders say the same sentence.
 *
 * The errors are shaped as axios 1.x rejects: its own `code` (`ERR_BAD_REQUEST` for a 4xx,
 * `ERR_BAD_RESPONSE` for a 5xx) sits on the error beside the answer, and is never a refusal's.
 */

type Bag = Record<string, unknown>;

/** What axios rejects with for an HTTP answer. */
function answered(status: number, data?: unknown, headers: Record<string, string> = {}, url = "/api/things") {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    code: status < 500 ? "ERR_BAD_REQUEST" : "ERR_BAD_RESPONSE",
    config: { url },
    response: { status, data, headers },
  });
}

/** A request the session refresh could not get through, as session-refresh marks it. */
function transient(error: object) {
  (error as Record<symbol, boolean>)[Symbol.for("@eifi1/ui-kit:session-refresh.transient")] = true;
  return error;
}

/** The app's own coded refusal, as an app's catalogue words it. */
const appCode = (code: string, body: Bag) => (code === "team_full" ? `${String(body.team)} is full.` : undefined);

interface Row {
  /** The failure. */
  error: unknown;
  /** What `describeApiFailure` says. */
  api: string;
  /** What `describeAccountFailure` says. */
  account: string;
  /** What `useFailureBeside` says: `undefined` leaves it to the card's own words. */
  beside: string | undefined;
}

const ROWS: Record<string, Row> = {
  "axios with no answer": {
    error: Object.assign(new Error("Network Error"), { isAxiosError: true, code: "ERR_NETWORK" }),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
  },
  "a request cut off by its timeout (ECONNABORTED)": {
    error: Object.assign(new Error("timeout of 30000ms exceeded"), { isAxiosError: true, code: "ECONNABORTED" }),
    api: API.timeout,
    account: ACCOUNT.timeout,
    beside: ACCOUNT.timeout,
  },
  "fetch's own network TypeError": {
    error: new TypeError("Failed to fetch"),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
  },
  "a bug's TypeError": {
    error: new TypeError("Cannot read properties of undefined (reading 'id')"),
    api: API.failed,
    account: ACCOUNT.failed,
    beside: ACCOUNT.failed,
  },
  "a 401 the refresh could not get through": {
    error: transient(answered(401, { code: "not_signed_in" })),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
  },
  "an uncoded 401 on a signed-in request": {
    error: answered(401, { detail: "Not authenticated" }),
    api: API.sessionEnded,
    account: ACCOUNT.codes.session_ended,
    beside: ACCOUNT.codes.session_ended,
  },
  "a 429 with Retry-After": {
    error: answered(429, { detail: "Too many requests" }, { "retry-after": "30" }),
    api: API.rateLimited(30),
    account: ACCOUNT.rateLimited(30),
    beside: ACCOUNT.rateLimited(30),
  },
  "a 5xx with an error_id": {
    error: answered(502, { detail: SERVER_ERROR_DETAIL, error_id: "c0ffee" }),
    api: API.withId(API.server, "c0ffee"),
    account: ACCOUNT.server,
    beside: ACCOUNT.server,
  },
  "a coded billing refusal": {
    error: answered(403, { detail: "Read-only", code: "billing_read_only" }),
    api: BILLING.lockReason,
    account: BILLING.lockReason,
    beside: BILLING.lockReason,
  },
  "a coded app refusal": {
    error: answered(409, { detail: "Team full", code: "team_full", team: "Rig 3" }),
    api: "Rig 3 is full.",
    account: "Rig 3 is full.",
    beside: "Rig 3 is full.",
  },
  // The account routes' codes are the account words'; `describeApiFailure` is for the app's
  // own routes, and reads the server's sentence.
  "a coded account refusal": {
    error: answered(409, { detail: "Email already registered", code: "email_taken" }),
    api: "Email already registered",
    account: ACCOUNT.codes.email_taken,
    beside: ACCOUNT.codes.email_taken,
  },
  "an uncoded 403 with a detail sentence": {
    error: answered(403, { detail: "Only the owner may archive this." }),
    api: "Only the owner may archive this.",
    account: ACCOUNT.failed,
    beside: undefined,
  },
};

/** The kinds every ladder reads alike: one sentence for each, whoever words it. */
const SHARED = [
  "axios with no answer",
  "a request cut off by its timeout (ECONNABORTED)",
  "fetch's own network TypeError",
  "a bug's TypeError",
  "a 401 the refresh could not get through",
  "an uncoded 401 on a signed-in request",
  "a 429 with Retry-After",
  "a coded billing refusal",
  "a coded app refusal",
];

describe("the failure ladders (refactor audit 2026-12-08, ACC-1)", () => {
  it.each(Object.entries(ROWS))("%s", (_, row) => {
    expect(describeApiFailure(row.error, API, { appCode, billing: BILLING })).toBe(row.api);
    expect(describeAccountFailure(row.error, ACCOUNT, { appCode, billing: BILLING })).toBe(row.account);
    const { result } = renderHook(() => useFailureBeside([], appCode));
    expect(result.current(row.error)).toBe(row.beside);
  });

  it.each(SHARED)("%s reads the same sentence in both describers", (name) => {
    const { error } = ROWS[name]!;
    expect(describeApiFailure(error, API, { appCode, billing: BILLING })).toBe(
      describeAccountFailure(error, ACCOUNT, { appCode, billing: BILLING }),
    );
  });

  it("the server's fault is the same sentence, the reference after it where the app's describer gives one", () => {
    const { error } = ROWS["a 5xx with an error_id"]!;
    expect(describeApiFailure(error, API)).toBe(API.withId(describeAccountFailure(error, ACCOUNT), "c0ffee"));
  });
});
