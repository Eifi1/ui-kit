import { Fragment } from "react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import type { CodeToken, CodeTokenKind } from "./python-tokens";
import { plainLines, tokenizePython } from "./python-tokens";

/** The languages `CodeBlock` and `CodeDiff` colour. Anything else is shown as `text`. */
export type CodeLanguage = "python" | "text";

/**
 * Each kind's colour: the categorical hues and the status text roles, which hold 4.5:1 on
 * the kit's surfaces in light and dark and step up with More contrast (tokens.css). A
 * comment is muted and italic, so it reads as aside without its colour too.
 *
 * Measured in Chromium (0.75) on the block's ground, `surface`, and on the row tints over
 * it (`info-soft` for a highlighted line, `danger-soft` and `success-soft` in a comparison):
 * every kind and the line numbers at 4.5:1 or more, light and dark. On `surface-2` they were
 * not: orange and green fell to 4.2:1 under a highlight, a comment to 4.4:1 in an added
 * line in dark.
 */
const TOKEN_CLASS: Record<CodeTokenKind, string | undefined> = {
  plain: undefined,
  keyword: "text-hue-purple",
  builtin: "text-hue-indigo",
  constant: "text-hue-orange",
  number: "text-hue-orange",
  string: "text-success",
  comment: "text-muted italic",
  decorator: "text-hue-indigo",
  definition: "text-hue-blue",
};

export function tokenLines(code: string, language: CodeLanguage): CodeToken[][] {
  return language === "python" ? tokenizePython(code) : plainLines(code);
}

/**
 * A line's runs, each coloured by its kind; plain runs as bare text. Ended by its `\n`:
 * invisible at the end of a row, it is what keeps an empty line in a selection that is
 * copied (Chromium serialises an empty row as nothing).
 */
export function Tokens({ tokens }: { tokens: readonly CodeToken[] | undefined }): ReactNode {
  return (
    <>
      <Runs tokens={tokens} />
      {"\n"}
    </>
  );
}

function Runs({ tokens }: { tokens: readonly CodeToken[] | undefined }): ReactNode {
  if (!tokens) return null;
  return tokens.map((token, i) => {
    const className = TOKEN_CLASS[token.kind];
    return className ? (
      <span key={i} className={className}>
        {token.text}
      </span>
    ) : (
      <Fragment key={i}>{token.text}</Fragment>
    );
  });
}

/** The monospace face and line box of every code row; the gutter and the code share it, so
 *  a row with no text keeps its height. */
export const CODE_TEXT = "font-mono text-sm leading-5";
export const CODE_ROW = "flex min-h-5";

/**
 * The gutter's look: it stays at the left edge while a long line scrolls sideways
 * (`sticky`), on the block's own ground so the code passes beneath it, and it is neither
 * selected nor copied with the code nor read out (`aria-hidden`).
 */
export const GUTTER = "sticky start-0 z-[1] shrink-0 select-none bg-surface text-end tabular-nums text-muted";

/** A row's tint repeated inside its gutter, whose own ground would otherwise cover it. */
export function GutterTint({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("absolute inset-0", className)} />;
}
