import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import {
  describeApiFailure,
  DEFAULT_API_FAILURE_LABELS as L,
  SERVER_ERROR_DETAIL,
  useDescribeApiFailure,
} from "../api-failure";
import { DEFAULT_BILLING_LABELS } from "../../billing/billing-labels";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/** What axios rejects with for an HTTP answer. */
function answer(status: number, data?: unknown, url = "/api/things", headers: Record<string, string> = {}) {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    config: { url },
    response: { status, data, headers },
  });
}

const describeIt = (error: unknown, options = {}) => describeApiFailure(error, L, options);

describe("describeApiFailure (0.67, A14)", () => {
  it("no answer: offline, or a timeout told apart by axios's code; a fetch TypeError is offline", () => {
    expect(describeIt(Object.assign(new Error("Network Error"), { isAxiosError: true, code: "ERR_NETWORK" }))).toBe(
      L.offline,
    );
    expect(describeIt(Object.assign(new Error("timeout"), { isAxiosError: true, code: "ECONNABORTED" }))).toBe(
      L.timeout,
    );
    expect(describeIt(new TypeError("Failed to fetch"))).toBe(L.offline);
    for (const engine of ["NetworkError when attempting to fetch resource.", "Load failed", "fetch failed"]) {
      expect(describeIt(new TypeError(engine))).toBe(L.offline);
    }
  });

  it("any other TypeError is a bug in the page, not a lost connection (0.67.1)", () => {
    const bug = new TypeError("Cannot read properties of undefined (reading 'id')");
    expect(describeIt(bug)).toBe(L.failed);
    expect(describeIt(bug, { fallback: "Could not save the rule." })).toBe("Could not save the rule.");
  });

  it("a request the refresh could not get through is offline, never the session's end", () => {
    const error = answer(401);
    (error as unknown as Record<symbol, boolean>)[Symbol.for("@eifi1/ui-kit:session-refresh.transient")] = true;
    expect(describeIt(error)).toBe(L.offline);
  });

  it("anything that is no HTTP failure is the caller's fallback, never a developer's message", () => {
    expect(describeIt(new Error("locked"))).toBe(L.failed);
    expect(describeIt(new Error("locked"), { fallback: "Could not save the budget." })).toBe(
      "Could not save the budget.",
    );
    expect(describeIt("oops")).toBe(L.failed);
    expect(describeIt(null)).toBe(L.failed);
  });

  it("a signed-in request's 401 is the session's end; a signed-out step's is the server's words", () => {
    expect(describeIt(answer(401, { detail: "Invalid token" }))).toBe(L.sessionEnded);
    expect(describeIt(answer(401, { detail: "Wrong password" }, "/api/auth/login"))).toBe("Wrong password");
    expect(describeIt(answer(401, { detail: "Nope" }, "/x"), { isSignedOutStep: () => true })).toBe("Nope");
  });

  it("a 429 waits as Retry-After asks", () => {
    expect(describeIt(answer(429, undefined, "/x", { "retry-after": "30" }))).toBe(L.rateLimited(30));
    expect(describeIt(answer(429))).toBe(L.rateLimited(undefined));
  });

  it("a crash is the server's fault, with the error_id that ties it to the log", () => {
    expect(describeIt(answer(500, "Internal Server Error"))).toBe(L.server);
    expect(describeIt(answer(502))).toBe(L.server);
    expect(describeIt(answer(500, { detail: SERVER_ERROR_DETAIL, error_id: "e-7f3a" }))).toBe(
      "Something went wrong on the server. Please try again later. (reference e-7f3a)",
    );
    // expose_error_detail puts the exception after it: still a crash, not the app's words.
    expect(describeIt(answer(500, { detail: `${SERVER_ERROR_DETAIL} KeyError: 'x'`, error_id: "e1" }))).toBe(
      "Something went wrong on the server. Please try again later. (reference e1)",
    );
  });

  it("a 5xx with the app's own detail keeps its words (0.67.1, keksdose's bank and upload guard)", () => {
    expect(describeIt(answer(502, { detail: "The bank did not answer in time." }))).toBe(
      "The bank did not answer in time.",
    );
    expect(describeIt(answer(503, { detail: "Uploads are paused for maintenance.", error_id: "u2" }))).toBe(
      "Uploads are paused for maintenance. (reference u2)",
    );
    expect(describeIt(answer(503, { detail: "  " }))).toBe(L.server);
  });

  it("a 422 lists the first three field errors, path first, and how many more", () => {
    const loc = (field: string) => ({ loc: ["body", "profiles", 0, field], msg: `${field} is wrong` });
    expect(describeIt(answer(422, { detail: [loc("jerk")] }))).toBe("profiles → 0 → jerk: jerk is wrong");
    expect(describeIt(answer(422, { detail: [loc("a"), loc("b"), loc("c"), loc("d"), loc("e")] }))).toBe(
      "profiles → 0 → a: a is wrong; profiles → 0 → b: b is wrong; profiles → 0 → c: c is wrong — and 2 more problems",
    );
    expect(describeIt(answer(422, { detail: [loc("a"), loc("b"), loc("c"), loc("d")] }))).toMatch(
      /and 1 more problem$/,
    );
    expect(describeIt(answer(422, { detail: [{ msg: "no path" }, "plain"] }))).toBe("no path; plain");
    // A list with nothing readable falls to the status.
    expect(describeIt(answer(422, { detail: [{}] }))).toBe(L.rejected(422));
  });

  it("a detail sentence is the server's own words, with an error_id when it has one", () => {
    expect(describeIt(answer(400, { detail: "The curve is already moving too fast to stop here." }))).toBe(
      "The curve is already moving too fast to stop here.",
    );
    expect(describeIt(answer(400, { detail: "Bad", error_id: "x1" }))).toBe("Bad (reference x1)");
  });

  it("without words, by status: 403, 404, 409, 413, else rejected with the status", () => {
    expect(describeIt(answer(403))).toBe(L.forbidden);
    expect(describeIt(answer(404, { detail: "  " }))).toBe(L.notFound);
    expect(describeIt(answer(409))).toBe(L.conflict);
    expect(describeIt(answer(413))).toBe(L.tooLarge);
    expect(describeIt(answer(418))).toBe("The server rejected that (418).");
  });

  it("without words, a call site's fallback names what failed (0.67.1) — but a 413 says what to do", () => {
    const fallback = "Could not save the rule.";
    for (const status of [403, 404, 409, 418]) expect(describeIt(answer(status), { fallback })).toBe(fallback);
    expect(describeIt(answer(401, undefined, "/x"), { fallback, isSignedOutStep: () => true })).toBe(fallback);
    expect(describeIt(answer(413), { fallback })).toBe(L.tooLarge);
    // Words of the server's own, a signed-in 401, no answer and a crash keep theirs.
    expect(describeIt(answer(409, { detail: "Already archived." }), { fallback })).toBe("Already archived.");
    expect(describeIt(answer(401, undefined, "/x"), { fallback, isSignedOutStep: () => false })).toBe(L.sessionEnded);
    expect(describeIt(answer(500), { fallback })).toBe(L.server);
    expect(describeIt(new TypeError("Failed to fetch"), { fallback })).toBe(L.offline);
  });

  it("a coded refusal: the app's words, then billing's, before the status or the detail", () => {
    const appCode = (code: string, body: Record<string, unknown>) =>
      code === "share_invite_self" ? `You can't invite ${String(body.email)}.` : undefined;
    expect(describeIt(answer(409, { detail: "English", code: "share_invite_self", email: "a@b.c" }), { appCode })).toBe(
      "You can't invite a@b.c.",
    );
    // A code the app has no words for goes on to the detail.
    expect(describeIt(answer(409, { detail: "English", code: "other_code" }), { appCode })).toBe("English");
    // Billing's codes, worded by the kit when the billing labels are given.
    expect(
      describeIt(answer(402, { detail: "x", code: "billing_plan_unchanged" }), {
        billing: DEFAULT_BILLING_LABELS,
        appCode,
      }),
    ).toBe(DEFAULT_BILLING_LABELS.planUnchanged);
    // The app first (0.67.1): it may keep its own sentence for one billing code.
    const readOnly = (code: string) => (code === "billing_read_only" ? "Guests can only look." : undefined);
    const billing = { billing: DEFAULT_BILLING_LABELS, appCode: readOnly };
    expect(describeIt(answer(402, { detail: "x", code: "billing_read_only" }), billing)).toBe("Guests can only look.");
    expect(describeIt(answer(402, { detail: "x", code: "billing_plan_unchanged" }), billing)).toBe(
      DEFAULT_BILLING_LABELS.planUnchanged,
    );
    // FastAPI's nested `detail: {code}` too.
    expect(describeIt(answer(409, { detail: { code: "share_invite_self", email: "d@e.f" } }), { appCode })).toBe(
      "You can't invite d@e.f.",
    );
    // axios's own codes never count as a refusal.
    expect(describeIt(answer(400, { detail: "Bad", code: "ERR_BAD_REQUEST" }), { appCode: () => "no" })).toBe("Bad");
  });

  it("reads ofetch's and a generated client's shapes too", () => {
    expect(describeIt({ status: 400, data: { detail: "From ofetch" } })).toBe("From ofetch");
    expect(describeIt({ status: 400, body: { detail: "From ApiError" } })).toBe("From ApiError");
  });
});

describe("useDescribeApiFailure", () => {
  it("takes the provider's words, billing's too, and a call site's fallback", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>{children}</UiKitProvider>
    );
    const { result } = renderHook(() => useDescribeApiFailure(), { wrapper });
    expect(result.current(answer(413))).toBe("Diese Datei ist zu gross.");
    expect(result.current(answer(422, { detail: Array.from({ length: 4 }, () => ({ msg: "m" })) }))).toBe(
      "m; m; m — und 1 weiteres Problem",
    );
    expect(result.current(answer(402, { code: "billing_plan_unchanged" }))).toBe(
      UI_KIT_LABELS_DE_CH.billing.planUnchanged,
    );
    expect(result.current(new Error("bug"), "Nicht gespeichert.")).toBe("Nicht gespeichert.");
  });
});
