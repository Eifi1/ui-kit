import { describe, expect, it } from "vitest";
import { tokenizePython, type CodeToken, type CodeTokenKind } from "../python-tokens";

const kinds = (line: CodeToken[]) => line.filter((t) => t.kind !== "plain").map((t) => [t.kind, t.text]);
const kindOf = (source: string, text: string): CodeTokenKind | undefined =>
  tokenizePython(source)
    .flat()
    .find((t) => t.text === text)?.kind;

const SAMPLE = `"""Kennwerte einer Messdatei."""
from dataclasses import dataclass
import numpy as np


@dataclass(frozen=True)
class Schwingspiel:
    amplitude: float  # in kN
    mittel: float = 0.0


def schaedigung(spiele: list[Schwingspiel], k: float = 5.0) -> float:
    """Miner, elementar:
    D = Σ n / N."""
    if not spiele:
        return 0.0
    summe = sum(s.amplitude ** k for s in spiele)
    print(f"{len(spiele)} Spiele, D = {summe:.3e}")
    match k:
        case 5.0:
            return summe * 1e-12
    return round(summe, 3) if summe is not None else None
`;

describe("tokenizePython", () => {
  it("keeps the text: each line's runs, joined, are the line", () => {
    const lines = tokenizePython(SAMPLE);
    expect(lines.map((line) => line.map((t) => t.text).join(""))).toEqual(SAMPLE.replace(/\n$/, "").split("\n"));
  });

  it("colours keywords, the names def and class define, and a decorator", () => {
    const lines = tokenizePython(SAMPLE);
    expect(kinds(lines[1]!)).toEqual([
      ["keyword", "from"],
      ["keyword", "import"],
    ]);
    expect(kinds(lines[5]!)).toEqual([
      ["decorator", "@dataclass"],
      ["constant", "True"],
    ]);
    expect(kinds(lines[6]!)).toEqual([
      ["keyword", "class"],
      ["definition", "Schwingspiel"],
    ]);
    expect(kinds(lines[11]!).slice(0, 2)).toEqual([
      ["keyword", "def"],
      ["definition", "schaedigung"],
    ]);
  });

  it("colours a comment, a number, a builtin and a constant", () => {
    const lines = tokenizePython(SAMPLE);
    expect(kinds(lines[7]!)).toEqual([
      ["builtin", "float"],
      ["comment", "# in kN"],
    ]);
    expect(kinds(lines[8]!)).toEqual([
      ["builtin", "float"],
      ["number", "0.0"],
    ]);
    expect(kindOf(SAMPLE, "1e-12")).toBe("number");
    expect(kindOf(SAMPLE, "None")).toBe("constant");
    expect(kindOf("x = 0x1F_FF + .5 + 3j", "0x1F_FF")).toBe("number");
    expect(kindOf("x = 0x1F_FF + .5 + 3j", ".5")).toBe("number");
    expect(kindOf("x = 0x1F_FF + .5 + 3j", "3j")).toBe("number");
  });

  it("reads a triple-quoted string across its lines, split at each break", () => {
    const lines = tokenizePython(SAMPLE);
    expect(lines[12]).toEqual([
      { kind: "plain", text: "    " },
      { kind: "string", text: '"""Miner, elementar:' },
    ]);
    expect(lines[13]).toEqual([{ kind: "string", text: '    D = Σ n / N."""' }]);
    // …and what follows the string is Python again.
    expect(kinds(lines[14]!)).toEqual([
      ["keyword", "if"],
      ["keyword", "not"],
    ]);
  });

  it("reads a prefixed string whole, an escaped quote inside it, and ends an unclosed one at the line", () => {
    expect(kindOf(SAMPLE, 'f"{len(spiele)} Spiele, D = {summe:.3e}"')).toBe("string");
    expect(tokenizePython(String.raw`s = rb'a\'b' + "x"`)[0]!.filter((t) => t.kind === "string")).toEqual([
      { kind: "string", text: String.raw`rb'a\'b'` },
      { kind: "string", text: '"x"' },
    ]);
    const unclosed = tokenizePython('s = "open\nx = 1');
    expect(unclosed[0]!.at(-1)).toEqual({ kind: "string", text: '"open' });
    expect(kinds(unclosed[1]!)).toEqual([["number", "1"]]);
  });

  it("takes match and case as keywords only where a statement starts", () => {
    expect(kindOf(SAMPLE, "match")).toBe("keyword");
    expect(kindOf(SAMPLE, "case")).toBe("keyword");
    // A name there: plain runs merge, so nothing but the call's name is coloured.
    expect(kinds(tokenizePython("match = re.match(x)")[0]!)).toEqual([]);
    expect(kindOf("    type(x)", "type")).toBe("builtin");
  });

  it("reads a word that only starts like a prefix as a name", () => {
    expect(kinds(tokenizePython('bar = "x"')[0]!)).toEqual([["string", '"x"']]);
    expect(kinds(tokenizePython("rate = 1")[0]!)).toEqual([["number", "1"]]);
  });

  it("names Unicode identifiers whole", () => {
    expect(kinds(tokenizePython("def größe(maß): pass")[0]!)).toEqual([
      ["keyword", "def"],
      ["definition", "größe"],
      ["keyword", "pass"],
    ]);
  });

  it("reads \\r\\n as one break, has no empty last line, and an empty text is one empty line", () => {
    expect(tokenizePython("a = 1\r\nb = 2\r\n")).toHaveLength(2);
    expect(tokenizePython("")).toEqual([[]]);
    expect(tokenizePython("a\n\nb")[1]).toEqual([]);
  });
});
