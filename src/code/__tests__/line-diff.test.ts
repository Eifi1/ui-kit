import { describe, expect, it } from "vitest";
import { diffLines, foldUnchanged, textLines, type DiffLine } from "../line-diff";

const show = (lines: DiffLine[]) =>
  lines.map(
    (l) =>
      `${l.kind === "same" ? " " : l.kind === "removed" ? "-" : "+"}${l.oldLine ?? "."}/${l.newLine ?? "."} ${l.text}`,
  );

describe("diffLines", () => {
  it("finds nothing between equal texts, numbering both sides", () => {
    expect(show(diffLines("a\nb\n", "a\nb\n"))).toEqual([" 1/1 a", " 2/2 b"]);
  });

  it("finds an added, a removed and a changed line, the old line before its replacement", () => {
    expect(show(diffLines("a\nb\nc\nd", "a\nc\nX\nd\ne"))).toEqual([
      " 1/1 a",
      "-2/. b",
      " 3/2 c",
      "+./3 X",
      " 4/4 d",
      "+./5 e",
    ]);
    expect(show(diffLines("a\nold 1\nold 2\nz", "a\nnew 1\nnew 2\nnew 3\nz"))).toEqual([
      " 1/1 a",
      "-2/. old 1",
      "-3/. old 2",
      "+./2 new 1",
      "+./3 new 2",
      "+./4 new 3",
      " 4/5 z",
    ]);
  });

  it("compares with an empty side", () => {
    expect(show(diffLines("", "a\nb"))).toEqual(["+./1 a", "+./2 b"]);
    expect(show(diffLines("a", ""))).toEqual(["-1/. a"]);
    expect(diffLines("", "")).toEqual([]);
  });

  it("is a shortest edit: every line of both texts once, the fewest removed plus added", () => {
    const a = "1\n2\n3\n4\n5\n6\n7\n8\n9\n10";
    const b = "1\n3\n4\nx\n5\n6\n8\n9\ny\n10";
    const lines = diffLines(a, b);
    expect(lines.filter((l) => l.kind !== "added").map((l) => l.text)).toEqual(textLines(a));
    expect(lines.filter((l) => l.kind !== "removed").map((l) => l.text)).toEqual(textLines(b));
    expect(lines.filter((l) => l.kind !== "same")).toHaveLength(4); // −2, +x, −7, +y
  });

  it("reads \\r\\n as \\n, so a file saved on Windows compares equal", () => {
    expect(diffLines("a\r\nb\r\n", "a\nb").every((l) => l.kind === "same")).toBe(true);
  });
});

describe("foldUnchanged", () => {
  const file = (n: number) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join("\n");

  it("keeps `context` lines beside a change and folds the rest", () => {
    const before = file(20);
    const after = before.replace("line 10", "line ten");
    const stretches = foldUnchanged(diffLines(before, after), 3);
    expect(stretches.map((s) => [s.kind, s.lines.length])).toEqual([
      ["folded", 6],
      ["shown", 8], // 7, 8, 9, −10, +10, 11, 12, 13
      ["folded", 7],
    ]);
  });

  it("shows a fold of one line instead of a button for it", () => {
    const before = file(8);
    const after = before.replace("line 5", "line five");
    expect(foldUnchanged(diffLines(before, after), 3).map((s) => s.kind)).toEqual(["shown"]);
  });

  it("folds two equal versions whole", () => {
    expect(foldUnchanged(diffLines(file(30), file(30))).map((s) => [s.kind, s.lines.length])).toEqual([["folded", 30]]);
  });
});
