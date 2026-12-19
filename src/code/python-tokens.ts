// A small Python lexer for `CodeBlock`'s colours (0.75): no parser and no dependency (Marcel,
// 2026-12-19: "Eigener kleiner Leser", not Lezer or Shiki). It colours what a reader scans
// for (keywords, strings, comments, numbers, the name a `def` or `class` defines, a
// decorator) and leaves the rest plain. It never changes the text: the tokens of a line,
// joined, are the line, so a wrong guess costs a colour and nothing else.

/** What a run of Python text is, for its colour. */
export type CodeTokenKind =
  "plain" | "keyword" | "builtin" | "constant" | "number" | "string" | "comment" | "decorator" | "definition";

export interface CodeToken {
  kind: CodeTokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif",
  "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda",
  "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
]); // prettier-ignore

/** Keywords only where a statement starts (`match x:`), names everywhere else. */
const SOFT_KEYWORDS = new Set(["match", "case", "type"]);

const CONSTANTS = new Set(["True", "False", "None", "Ellipsis", "NotImplemented", "__debug__"]);

const BUILTINS = new Set([
  "self", "cls", "abs", "all", "any", "bool", "bytes", "callable", "chr", "dict", "dir",
  "divmod", "enumerate", "filter", "float", "format", "frozenset", "getattr", "hasattr",
  "hash", "id", "input", "int", "isinstance", "issubclass", "iter", "len", "list", "map",
  "max", "min", "next", "object", "open", "ord", "pow", "print", "range", "repr",
  "reversed", "round", "set", "setattr", "slice", "sorted", "str", "sum", "super", "tuple",
  "type", "vars", "zip", "Exception", "ValueError", "TypeError", "KeyError", "IndexError",
  "RuntimeError", "ZeroDivisionError", "NotImplementedError", "StopIteration",
]); // prettier-ignore

const IDENTIFIER = /[\p{L}\p{Nl}_][\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\p{Pc}]*/uy;
const NUMBER =
  /(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)[jJlL]?/y;
const STRING_PREFIX = /(?:[rRuUbBfFtT]{1,2})?(?:'''|"""|'|")/y;
const DECORATOR = /@[\p{L}\p{Nl}_][\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\p{Pc}.]*/uy;

function match(re: RegExp, source: string, at: number): string | null {
  re.lastIndex = at;
  const m = re.exec(source);
  return m ? m[0] : null;
}

/** Where the string that opens at `at` with `quote` ends (exclusive): at its closing quote,
 *  at the line's end for an unclosed one-line string, at the source's end for a triple. */
function stringEnd(source: string, from: number, quote: string): number {
  const triple = quote.length === 3;
  let i = from;
  while (i < source.length) {
    const c = source[i];
    if (c === "\\") {
      i += 2;
      continue;
    }
    if (!triple && c === "\n") return i;
    if (source.startsWith(quote, i)) return i + quote.length;
    i += 1;
  }
  return source.length;
}

/**
 * Python source as coloured runs, one array per line. Lines split at `\n` (a `\r\n` is read
 * as one); a string or comment never reaches past its line except a triple-quoted string,
 * which is split at each line break into runs of its own.
 */
export function tokenizePython(source: string): CodeToken[][] {
  const text = source.replace(/\r\n?/g, "\n");
  const flat: CodeToken[] = [];
  const push = (kind: CodeTokenKind, run: string) => {
    const last = flat[flat.length - 1];
    if (last && last.kind === kind) last.text += run;
    else flat.push({ kind, text: run });
  };

  let i = 0;
  // Whether only indentation stands before `i` on its line: a decorator and a soft keyword
  // count only there.
  let lineStart = true;
  // The previous word was `def` or `class`: the next name is what it defines.
  let defines = false;

  while (i < text.length) {
    const c = text[i]!;
    if (c === "\n") {
      push("plain", c);
      i += 1;
      lineStart = true;
      continue;
    }
    if (c === " " || c === "\t") {
      push("plain", c);
      i += 1;
      continue;
    }
    if (c === "#") {
      const end = text.indexOf("\n", i);
      const stop = end === -1 ? text.length : end;
      push("comment", text.slice(i, stop));
      i = stop;
      continue;
    }
    if (c === "@" && lineStart) {
      const run = match(DECORATOR, text, i);
      if (run) {
        push("decorator", run);
        i += run.length;
        lineStart = false;
        continue;
      }
    }
    const opening = match(STRING_PREFIX, text, i);
    if (opening) {
      const quote = opening.replace(/^[^'"]+/, "");
      const end = stringEnd(text, i + opening.length, quote);
      push("string", text.slice(i, end));
      i = end;
      lineStart = false;
      defines = false;
      continue;
    }
    const word = match(IDENTIFIER, text, i);
    if (word) {
      const statementStart = lineStart;
      let kind: CodeTokenKind = "plain";
      if (defines) kind = "definition";
      else if (KEYWORDS.has(word)) kind = "keyword";
      else if (CONSTANTS.has(word)) kind = "constant";
      else if (SOFT_KEYWORDS.has(word) && statementStart && /^[ \t]+[^\s=:.(),[\]]/.test(text.slice(i + word.length)))
        kind = "keyword";
      else if (BUILTINS.has(word)) kind = "builtin";
      defines = word === "def" || word === "class";
      push(kind, word);
      i += word.length;
      lineStart = false;
      continue;
    }
    if (/\d/.test(c) || (c === "." && /\d/.test(text[i + 1] ?? ""))) {
      const run = match(NUMBER, text, i);
      if (run) {
        push("number", run);
        i += run.length;
        lineStart = false;
        continue;
      }
    }
    push("plain", c);
    i += 1;
    lineStart = false;
    defines = false;
  }

  return splitLines(flat);
}

/** The runs cut at each `\n`, the break itself dropped: one array per line, an empty line
 *  an empty array. A text ending in `\n` has no empty last line. */
export function splitLines(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ kind: token.kind, text: part });
    });
  }
  if (lines.length > 1 && lines[lines.length - 1]!.length === 0) lines.pop();
  return lines;
}

/** Text without colours, one plain run a line, cut the same way. */
export function plainLines(source: string): CodeToken[][] {
  return splitLines([{ kind: "plain", text: source.replace(/\r\n?/g, "\n") }]);
}
