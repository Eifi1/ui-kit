import { describe, expect, it } from "vitest";

import { landingSessionOf } from "../landing-session";

/**
 * The three apps' `useLandingSession` rule (0.68, kit round B), over a session store's
 * state: keksdose's and Kurvenschmiede's `{ token, user }`, the accounts client's too.
 */
describe("landingSessionOf", () => {
  it.each([
    ["no state at all", null, "none"],
    ["no token", { token: null, user: { is_demo: false } }, "none"],
    ["an empty token", { token: "", user: { is_demo: false } }, "none"],
    ["a demo's token", { token: "d1", user: { is_demo: true } }, "demo"],
    ["a client's camel-cased demo", { token: "d1", user: { isDemo: true } }, "demo"],
    ["an account's token", { token: "a1", user: { is_demo: false } }, "user"],
    ["a token whose user is not written yet (keksdose's order)", { token: "a1", user: null }, "user"],
  ] as const)("%s", (_case, source, expected) => {
    expect(landingSessionOf(source)).toBe(expected);
  });
});
