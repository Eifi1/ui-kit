import { UnfoldVertical } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { ScrollArea } from "../components/scroll-area";
import { DEFAULT_CODE_LABELS, type CodeLabels } from "./code-labels";
import { CODE_ROW, CODE_TEXT, GUTTER, GutterTint, Tokens, tokenLines, type CodeLanguage } from "./code-lines";
import { diffLines, foldUnchanged, type DiffLine } from "./line-diff";

export interface CodeDiffProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  /** The older version. */
  before: string;
  /** The newer version. */
  after: string;
  /** As `CodeBlock`'s: `python` colours, `text` (default) does not. */
  language?: CodeLanguage;
  /** Over the comparison, beside its count: what is compared ("kennwerte.py, 1.0.0 → 1.1.0"). */
  title?: ReactNode;
  /** Unchanged lines kept beside each change; a longer unchanged run is folded behind a
   *  button. Default 3. */
  context?: number;
  /** A CSS length: the comparison scrolls within it instead of growing the page. */
  maxHeight?: string;
  /** The comparison's name for a screen reader. Default: `title` when it is a string, else
   *  `code.region`. */
  "aria-label"?: string;
  labels?: LabelOverride<CodeLabels>;
  ref?: Ref<HTMLDivElement>;
}

const TINT = { removed: "bg-danger-soft", added: "bg-success-soft" } as const;
const MARK = { removed: "−", added: "+", same: "" } as const;

/**
 * Two versions of one file in one column (0.75; Marcel, 2026-12-19: "Eine Spalte"), as a
 * `git diff` reads: each removed line marked − and tinted, the added lines that replace it
 * after it marked +, each with its number in the old and the new version. Unchanged runs
 * beyond `context` lines of a change are folded behind a button that says how many lines it
 * holds; two equal versions say so over the folded file.
 *
 * The marks are text, so a change is found without its colour, and a screen reader hears
 * "removed" or "added" before the line. From `@eifi1/ui-kit/code`.
 */
export function CodeDiff({
  before,
  after,
  language = "text",
  title,
  context = 3,
  maxHeight,
  "aria-label": ariaLabel,
  className,
  labels: overrides,
  ref,
  ...rest
}: CodeDiffProps) {
  const labels = useKitLabels("code", DEFAULT_CODE_LABELS, overrides);
  const lines = useMemo(() => diffLines(before, after), [before, after]);
  const stretches = useMemo(() => foldUnchanged(lines, context), [lines, context]);
  const oldTokens = useMemo(() => tokenLines(before, language), [before, language]);
  const newTokens = useMemo(() => tokenLines(after, language), [after, language]);

  // The folds opened, for these stretches only: new versions fold again.
  const [opened, setOpened] = useState<{ of: unknown; open: ReadonlySet<number>; focus: number | null }>({
    of: stretches,
    open: new Set(),
    focus: null,
  });
  const open = opened.of === stretches ? opened.open : new Set<number>();
  const focusFold = opened.of === stretches ? opened.focus : null;
  const revealed = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (focusFold != null) revealed.current?.focus();
  }, [focusFold]);

  const removed = lines.filter((line) => line.kind === "removed").length;
  const added = lines.filter((line) => line.kind === "added").length;
  const same = removed === 0 && added === 0;

  let lastOld = 0;
  let lastNew = 0;
  for (const line of lines) {
    lastOld = Math.max(lastOld, line.oldLine ?? 0);
    lastNew = Math.max(lastNew, line.newLine ?? 0);
  }
  const digits = String(Math.max(lastOld, lastNew, 1)).length;
  const numberWidth = `calc(${digits}ch + 0.75rem)`;
  const name = ariaLabel ?? (typeof title === "string" ? title : labels.region);

  const row = (line: DiffLine, key: string, focusTarget: boolean): ReactNode => {
    const change = line.kind === "same" ? null : line.kind;
    const tokens = line.kind === "removed" ? oldTokens[(line.oldLine ?? 1) - 1] : newTokens[(line.newLine ?? 1) - 1];
    return (
      <span
        key={key}
        ref={focusTarget ? revealed : undefined}
        tabIndex={focusTarget ? -1 : undefined}
        data-change={change ?? undefined}
        className={cn(CODE_ROW, "focus:outline-none", change && TINT[change])}
      >
        <span aria-hidden="true" className={cn(GUTTER, "flex pe-1")}>
          {change && <GutterTint className={TINT[change]} />}
          <span className="relative ps-2" style={{ width: numberWidth }}>
            {line.oldLine ?? ""}
          </span>
          <span className="relative ps-2" style={{ width: numberWidth }}>
            {line.newLine ?? ""}
          </span>
          <span className={cn("relative w-6 text-center font-semibold", change ? "text-primary" : undefined)}>
            {MARK[line.kind]}
          </span>
        </span>
        <span className="whitespace-pre pe-4">
          {change && <span className="sr-only select-none">{`${labels[change]}: `}</span>}
          <Tokens tokens={tokens} />
        </span>
      </span>
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-slot="code-diff"
      data-language={language}
      data-same={same || undefined}
      className={cn("min-w-0 overflow-hidden rounded-surface border border-subtle bg-surface", className)}
    >
      <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-subtle px-3 py-2">
        {title != null && (
          <div className="min-w-0 grow basis-48 text-sm font-medium break-words text-secondary">{title}</div>
        )}
        <p className="text-sm text-secondary">{same ? labels.noChanges : labels.summary(removed, added)}</p>
      </div>
      <ScrollArea
        orientation={maxHeight ? "both" : "horizontal"}
        label={name}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <pre className={cn(CODE_TEXT, "w-max min-w-full py-2 text-primary")}>
          <code className="block">
            {stretches.map((stretch, s) => {
              if (stretch.kind === "shown" || open.has(s)) {
                return stretch.lines.map((line, i) => row(line, `${s}:${i}`, focusFold === s && i === 0));
              }
              return (
                <span key={`${s}:fold`} className={cn(CODE_ROW, "border-y border-subtle bg-surface-2")}>
                  <button
                    type="button"
                    onClick={() => setOpened({ of: stretches, open: new Set(open).add(s), focus: s })}
                    className={cn(
                      "sticky start-0 inline-flex items-center gap-2 py-1 ps-3 pe-4 font-sans text-sm text-secondary",
                      "hover:text-primary focus-visible:outline-focus focus-visible:-outline-offset-2 focus-visible:outline-focus-ink",
                    )}
                  >
                    <UnfoldVertical className="size-4 shrink-0" aria-hidden="true" />
                    {labels.showUnchanged(stretch.lines.length)}
                  </button>
                </span>
              );
            })}
          </code>
        </pre>
      </ScrollArea>
    </div>
  );
}
