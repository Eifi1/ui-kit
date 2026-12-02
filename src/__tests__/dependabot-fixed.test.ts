// @vitest-environment node
import { describe, expect, it } from "vitest";

import { fixedHere, inVulnerableRange, lockVersions } from "../../scripts/lib/dependabot-fixed.mjs";

/**
 * The kit's pre-push dependency check passes an alert this branch's lock already fixes
 * (0.68.1): Dependabot alert 6 (minimatch, GHSA-c859-jr93-m5j4) refused the very push that
 * lifted every copy past it. server-kit 0.33.1's rule: only the copies inside the alert's
 * vulnerable range count.
 */

const lock = (...copies: Array<[path: string, version: string]>) =>
  JSON.stringify({ packages: { "": {}, ...Object.fromEntries(copies.map(([path, version]) => [path, { version }])) } });

const alert = (range: string | undefined, patched: string | null = "11.0.8", ecosystem = "npm") => ({
  dependency: { package: { ecosystem, name: "minimatch" } },
  security_vulnerability: {
    vulnerable_version_range: range,
    first_patched_version: patched ? { identifier: patched } : null,
  },
});

describe("fixedHere", () => {
  it("counts only the copies inside the vulnerable range — the case that refused 0.68.1's push", () => {
    const fixed = lock(
      ["node_modules/minimatch", "3.1.5"],
      ["node_modules/eslint/node_modules/minimatch", "11.0.10"],
      ["node_modules/@eslint/config-array/node_modules/minimatch", "11.0.10"],
    );
    expect(fixedHere(alert(">= 7.4.0, <= 11.0.7"), fixed)).toBe(true);
    const open = lock(["node_modules/minimatch", "3.1.5"], ["node_modules/eslint/node_modules/minimatch", "10.2.6"]);
    expect(fixedHere(alert(">= 7.4.0, <= 11.0.7"), open)).toBe(false);
  });

  it("a package gone from the lock is fixed; an unreadable lock or another ecosystem never is", () => {
    expect(fixedHere(alert(">= 7.4.0, <= 11.0.7"), lock(["node_modules/other", "1.0.0"]))).toBe(true);
    expect(fixedHere(alert(">= 7.4.0, <= 11.0.7"), "{oops")).toBe(false);
    expect(fixedHere(alert(">= 7.4.0, <= 11.0.7"), null)).toBe(false);
    expect(fixedHere(alert(">= 1.0", "2.0", "pip"), lock(["node_modules/minimatch", "3.0.0"]))).toBe(false);
    expect(fixedHere({}, lock())).toBe(false);
  });

  it("a range it cannot read falls back to the first patched version; neither is never fixed", () => {
    const copies = lock(["node_modules/minimatch", "11.0.10"], ["node_modules/a/node_modules/minimatch", "3.1.5"]);
    expect(fixedHere(alert("~11.0.0"), copies)).toBe(false); // 3.1.5 is below 11.0.8
    expect(fixedHere(alert("~11.0.0"), lock(["node_modules/minimatch", "11.0.10"]))).toBe(true);
    expect(fixedHere(alert("~11.0.0", null), copies)).toBe(false);
    expect(fixedHere(alert(undefined), lock(["node_modules/minimatch", "11.0.9"]))).toBe(true);
  });
});

describe("the comparators", () => {
  it.each([
    ["11.0.7", ">= 7.4.0, <= 11.0.7", true],
    ["11.0.8", ">= 7.4.0, <= 11.0.7", false],
    ["3.1.5", ">= 7.4.0, <= 11.0.7", false],
    ["4.17.20", "< 4.17.21", true],
    ["2.0", "= 2.0.0", true],
    ["3.0.1", "> 3.0.0", true],
    ["1.2.3", "^1.0.0", null],
  ] as const)("%s in %s is %s", (version, range, inside) => {
    expect(inVulnerableRange(version, range)).toBe(inside);
  });

  it("reads every copy from the lock, nested ones included", () => {
    expect(lockVersions(lock(["node_modules/x", "1.0.0"], ["node_modules/y/node_modules/x", "2.0.0"]), "x")).toEqual([
      "1.0.0",
      "2.0.0",
    ]);
  });
});
