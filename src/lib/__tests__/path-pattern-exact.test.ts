import { describe, expect, it } from "vitest";

import { exactPath, matchesPathPattern } from "../path-pattern";

describe("exactPath (0.67, A18)", () => {
  it("names one page and none beneath it — where a string names the subtree", () => {
    const steering = exactPath("/steering");
    expect(matchesPathPattern("/steering", steering)).toBe(true);
    expect(matchesPathPattern("/steering/", steering)).toBe(true);
    expect(matchesPathPattern("/STEERING", steering)).toBe(true);
    expect(matchesPathPattern("/steering/curves", steering)).toBe(false);
    expect(matchesPathPattern("/steeringwheel", steering)).toBe(false);
    expect(matchesPathPattern("/steering/curves", "/steering")).toBe(true);
  });

  it("takes a trailing slash and the root, and escapes what a RegExp would read", () => {
    expect(matchesPathPattern("/a", exactPath("/a/"))).toBe(true);
    expect(matchesPathPattern("/", exactPath("/"))).toBe(true);
    expect(matchesPathPattern("/x", exactPath("/"))).toBe(false);
    expect(matchesPathPattern("/a.b", exactPath("/a.b"))).toBe(true);
    expect(matchesPathPattern("/aXb", exactPath("/a.b"))).toBe(false);
    expect(matchesPathPattern("/c++", exactPath("/c++"))).toBe(true);
  });
});
