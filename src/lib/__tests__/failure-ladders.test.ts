import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_BILLING_LABELS as BILLING } from "../../billing/billing-labels";
import { describeAccountFailure, useFailureBeside, useKitPartFailure } from "../../accounts/account-failure";
import { DEFAULT_ACCOUNT_FAILURE_LABELS as ACCOUNT } from "../../accounts/account-failure-labels";
import { describeApiFailure, DEFAULT_API_FAILURE_LABELS as API, SERVER_ERROR_DETAIL } from "../api-failure";

/**
 * One set of failed requests through every ladder that words one (refactor audit 2026-12-08,
 * ACC-1): `describeApiFailure`, `describeAccountFailure`, what a kit card asks beside its own
 * words (`useFailureBeside`), and the kit parts' own ladder (`useKitPartFailure`: the teams, the
 * roster, the invitations, the feedback pages). Each ladder had its own reading of "no answer", the timeout and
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
  /** What a kit part says (`useKitPartFailure`), with no fallback of its own. */
  part: string;
}

const ROWS: Record<string, Row> = {
  "axios with no answer": {
    error: Object.assign(new Error("Network Error"), { isAxiosError: true, code: "ERR_NETWORK" }),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
    part: ACCOUNT.offline,
  },
  "a request cut off by its timeout (ECONNABORTED)": {
    error: Object.assign(new Error("timeout of 30000ms exceeded"), { isAxiosError: true, code: "ECONNABORTED" }),
    api: API.timeout,
    account: ACCOUNT.timeout,
    beside: ACCOUNT.timeout,
    part: ACCOUNT.timeout,
  },
  "fetch's own network TypeError": {
    error: new TypeError("Failed to fetch"),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
    part: ACCOUNT.offline,
  },
  "a bug's TypeError": {
    error: new TypeError("Cannot read properties of undefined (reading 'id')"),
    api: API.failed,
    account: ACCOUNT.failed,
    beside: ACCOUNT.failed,
    part: ACCOUNT.failed,
  },
  "a 401 the refresh could not get through": {
    error: transient(answered(401, { code: "not_signed_in" })),
    api: API.offline,
    account: ACCOUNT.offline,
    beside: ACCOUNT.offline,
    part: ACCOUNT.offline,
  },
  "an uncoded 401 on a signed-in request": {
    error: answered(401, { detail: "Not authenticated" }),
    api: API.sessionEnded,
    account: ACCOUNT.codes.session_ended,
    beside: ACCOUNT.codes.session_ended,
    part: ACCOUNT.codes.session_ended,
  },
  "a 429 with Retry-After": {
    error: answered(429, { detail: "Too many requests" }, { "retry-after": "30" }),
    api: API.rateLimited(30),
    account: ACCOUNT.rateLimited(30),
    beside: ACCOUNT.rateLimited(30),
    part: ACCOUNT.rateLimited(30),
  },
  "a 5xx with an error_id": {
    error: answered(502, { detail: SERVER_ERROR_DETAIL, error_id: "c0ffee" }),
    api: API.withId(API.server, "c0ffee"),
    account: ACCOUNT.server,
    beside: ACCOUNT.server,
    part: ACCOUNT.server,
  },
  "a coded billing refusal": {
    error: answered(403, { detail: "Read-only", code: "billing_read_only" }),
    api: BILLING.lockReason,
    account: BILLING.lockReason,
    beside: BILLING.lockReason,
    part: BILLING.lockReason,
  },
  "a coded app refusal": {
    error: answered(409, { detail: "Team full", code: "team_full", team: "Rig 3" }),
    api: "Rig 3 is full.",
    account: "Rig 3 is full.",
    beside: "Rig 3 is full.",
    part: "Rig 3 is full.",
  },
  // The account routes' codes are the account words'; `describeApiFailure` is for the app's
  // own routes, and reads the server's sentence.
  "a coded account refusal": {
    error: answered(409, { detail: "Email already registered", code: "email_taken" }),
    api: "Email already registered",
    account: ACCOUNT.codes.email_taken,
    beside: ACCOUNT.codes.email_taken,
    part: ACCOUNT.codes.email_taken,
  },
  "an uncoded 403 with a detail sentence": {
    error: answered(403, { detail: "Only the owner may archive this." }),
    api: "Only the owner may archive this.",
    account: ACCOUNT.failed,
    beside: undefined,
    part: "Only the owner may archive this.",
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
    const { result } = renderHook(() => [useFailureBeside([], appCode), useKitPartFailure({ appCode })] as const);
    expect(result.current[0](row.error)).toBe(row.beside);
    expect(result.current[1](row.error)).toBe(row.part);
  });

  it.each(SHARED)("%s reads the same sentence in both describers and on the kit parts", (name) => {
    const { error } = ROWS[name]!;
    const said = describeApiFailure(error, API, { appCode, billing: BILLING });
    expect(describeAccountFailure(error, ACCOUNT, { appCode, billing: BILLING })).toBe(said);
    const { result } = renderHook(() => useKitPartFailure({ appCode }));
    expect(result.current(error)).toBe(said);
  });

  it("an uncoded 4xx's own sentence reads the same on the kit parts as in describeApiFailure (one rule)", () => {
    const { error, api } = ROWS["an uncoded 403 with a detail sentence"]!;
    const { result } = renderHook(() => useKitPartFailure());
    expect(result.current(error)).toBe(api);
    // A coded refusal's detail is never read, and axios's own code is no refusal's.
    expect(result.current(answered(409, { detail: "(the server's English)", code: "other_thing" }))).toBe(
      ACCOUNT.failed,
    );
  });

  it("a kit part's fallback names what failed where nothing else does, and its own codes come first", () => {
    const { result } = renderHook(() =>
      useKitPartFailure({
        fallback: "Could not save the team.",
        partCodes: (code, body) => (code === "team_changed" ? `${String(body.name)} changed meanwhile.` : undefined),
      }),
    );
    const describe = result.current;
    expect(describe(ROWS["a bug's TypeError"]!.error)).toBe("Could not save the team.");
    expect(describe(answered(404, { detail: "" }))).toBe("Could not save the team.");
    expect(describe(answered(422, { detail: [{ loc: ["body", "name"], msg: "too long" }] }))).toBe(
      "Could not save the team.",
    );
    expect(describe(answered(409, { code: "team_changed", name: "Rig crew" }))).toBe("Rig crew changed meanwhile.");
    // A call's own codes and sentence win over the hook's.
    expect(describe(answered(409, { code: "team_changed", name: "Rig crew" }), { partCodes: () => "Mine." })).toBe(
      "Mine.",
    );
    expect(describe(ROWS["a bug's TypeError"]!.error, { fallback: "Could not rename it." })).toBe(
      "Could not rename it.",
    );
  });

  it("asks the app's describeError first, and as text takes only a string from it", () => {
    const { result } = renderHook(() =>
      useKitPartFailure({ describeError: (error) => (error ? "The app's words." : undefined) }),
    );
    expect(result.current(ROWS["a 5xx with an error_id"]!.error)).toBe("The app's words.");
    const markup = renderHook(() => useKitPartFailure({ describeError: () => ({ type: "em" }) as never }));
    expect(markup.result.current.text(ROWS["a 5xx with an error_id"]!.error)).toBe(ACCOUNT.server);
  });

  it("the server's fault is the same sentence, the reference after it where the app's describer gives one", () => {
    const { error } = ROWS["a 5xx with an error_id"]!;
    expect(describeApiFailure(error, API)).toBe(API.withId(describeAccountFailure(error, ACCOUNT), "c0ffee"));
  });
});
