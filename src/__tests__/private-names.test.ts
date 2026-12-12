// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BASELINE, NAME_HASHES, countTree, findPrivateNames } from "../../scripts/private-names.mjs";

/**
 * Private apps stay unnamed (CONTRIBUTING → Documentation; Marcel, 2026-12-12). This
 * repository and its npm package are public; App A, App B and App C are not. The docs, the
 * README, the changelog and the showcase name none of them; the code's comments still do in
 * places, and lose those mentions as changes touch them: a file may hold at most its
 * baseline's count, and the baseline follows every drop (`npm run private-names:baseline`).
 */

const baseline = JSON.parse(readFileSync(BASELINE, "utf8")) as Record<string, number>;
const tree = countTree();

/**
 * Where none is left, and none may come back: what a reader of the repository or the
 * showcase reads. The two files server-kit's export writes follow its docstrings, and lose
 * their mentions with a server-kit release that drops them.
 */
const CLEAN = /^(docs\/|showcase\/|[^/]+\.md$)/;
const FROM_SERVER_KIT = new Set(["showcase/src/server-kit/api.json", "showcase/src/search/server-kit.generated.ts"]);

describe("no private app by name", () => {
  it("adds none to a file: each holds at most its baseline's count", () => {
    const grown = Object.entries(tree)
      .filter(([path, n]) => n > (baseline[path] ?? 0))
      .map(([path, n]) => `${path}: ${n} (baseline ${baseline[path] ?? 0})`);
    expect(grown, "call the app App A, App B or App C, and point into none of its files").toEqual([]);
  });

  it("keeps the baseline at the tree's count, so a drop cannot come back", () => {
    const stale = Object.entries(baseline)
      .filter(([path, n]) => (tree[path] ?? 0) < n)
      .map(([path, n]) => `${path}: baseline ${n}, now ${tree[path] ?? 0}`);
    expect(stale, "run npm run private-names:baseline").toEqual([]);
  });

  it("holds none in the docs, the README, the changelog or the showcase", () => {
    const left = Object.keys(tree).filter((path) => CLEAN.test(path) && !FROM_SERVER_KIT.has(path));
    expect(left).toEqual([]);
  });
});

describe("the word splitting", () => {
  // Made-up names: the real ones are only hashes, here as in the script.
  const sha = (word: string) => createHash("sha256").update(word).digest("hex");
  const hashes = new Set([sha("zebrafish"), sha("blue-whale")]);
  const count = (text: string) => findPrivateNames(text, hashes).length;

  it("finds a name in any case, with a possessive, in a path or an identifier", () => {
    expect(count("the zebrafish app")).toBe(1);
    expect(count("Zebrafish's page, ZEBRAFISH_TOKEN, frontend/zebrafish/x.ts")).toBe(3);
  });

  it("finds a two-word name joined by - or _, and not as two loose words", () => {
    expect(count("blue-whale and blue_whale")).toBe(2);
    expect(count("a blue whale")).toBe(0);
  });

  it("leaves a word that only contains a name alone", () => {
    expect(count("zebrafishes, minizebrafish")).toBe(0);
  });

  it("gives each mention its line", () => {
    expect(findPrivateNames("one\ntwo zebrafish\nthree", hashes)).toEqual([{ line: 2 }]);
  });

  it("holds one hash per private app and former name", () => {
    expect(NAME_HASHES.size).toBe(7);
  });
});
