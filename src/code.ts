// `@eifi1/ui-kit/code` — source code to read (0.75, asked for by an app that shows the Python
// behind its figures): `CodeBlock`, with line numbers, Python's colours, a copy button and
// highlighted lines, and `CodeDiff`, two versions in one column. Its own entry, not re-exported
// from the main barrel, so a page that shows no code loads none of it; it needs no package
// the barrel does not. The lexer and the line comparison are the kit's own (Marcel,
// 2026-12-19: no Lezer, no Shiki), and exported for an app that wants them on their own.
export { CodeBlock } from "./code/code-block";
export type { CodeBlockProps } from "./code/code-block";
export { CodeDiff } from "./code/code-diff";
export type { CodeDiffProps } from "./code/code-diff";
export type { CodeLanguage } from "./code/code-lines";
export { DEFAULT_CODE_LABELS } from "./code/code-labels";
export type { CodeLabels } from "./code/code-labels";
export { tokenizePython } from "./code/python-tokens";
export type { CodeToken, CodeTokenKind } from "./code/python-tokens";
export { diffLines, foldUnchanged } from "./code/line-diff";
export type { DiffLine, DiffStretch } from "./code/line-diff";
