import { useEffect, useMemo, useRef } from "react";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { CopyButton } from "../components/copy-button";
import { ScrollArea } from "../components/scroll-area";
import { DEFAULT_CODE_LABELS, type CodeLabels } from "./code-labels";
import { CODE_ROW, CODE_TEXT, GUTTER, GutterTint, Tokens, tokenLines, type CodeLanguage } from "./code-lines";

export interface CodeBlockProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  /** The source, shown as it is: never wrapped, never trimmed. */
  code: string;
  /** `python` colours keywords, strings, comments, numbers, decorators and the names a `def`
   *  or `class` defines; `text` (default) is one colour. */
  language?: CodeLanguage;
  /** Over the code, beside the copy button: the file's name ("kennwerte.py"). */
  title?: ReactNode;
  /** The line numbers down the left edge, which stay while a long line scrolls sideways.
   *  Default `true`. */
  lineNumbers?: boolean;
  /** The first line's number, for an excerpt. Default 1. */
  startLine?: number;
  /**
   * Lines to set apart, by their numbers: one, or a range `[from, to]` (a function the page
   * links to). Tinted (`info-soft`, a fixed tone a corporate palette does not move), with a
   * bar in the brand colour at the left edge, so they are found without their colour, and
   * named for a screen reader before the code ("Lines 41 to 67 highlighted").
   */
  highlight?: number | readonly [from: number, to: number];
  /** Scroll the first highlighted line into view when the block opens and whenever
   *  `highlight` changes. Default `true`. */
  scrollToHighlight?: boolean;
  /** The copy button over the code, which copies `code` whole. Default `true`. */
  copy?: boolean;
  /** A CSS length: the code scrolls within it instead of growing the page. Default none. */
  maxHeight?: string;
  /** The code's name for a screen reader. Default: `title` when it is a string, else
   *  `code.region` ("Code"). */
  "aria-label"?: string;
  labels?: LabelOverride<CodeLabels>;
  ref?: Ref<HTMLDivElement>;
}

function range(highlight: CodeBlockProps["highlight"]): readonly [number, number] | null {
  if (highlight == null) return null;
  if (typeof highlight === "number") return [highlight, highlight];
  const [a, b] = highlight;
  return a <= b ? [a, b] : [b, a];
}

/**
 * Source code to read, not to edit (0.75, asked for by an app that shows the Python behind
 * its figures): line numbers that stay while a long line scrolls sideways, colours for
 * Python, a copy button, and lines to set apart — a function a link leads to, scrolled into
 * view. The code stays text: select it, copy it, and the line numbers stay behind.
 *
 * From `@eifi1/ui-kit/code`, so a page that shows no code loads none of it.
 */
export function CodeBlock({
  code,
  language = "text",
  title,
  lineNumbers = true,
  startLine = 1,
  highlight,
  scrollToHighlight = true,
  copy = true,
  maxHeight,
  "aria-label": ariaLabel,
  className,
  labels: overrides,
  ref,
  ...rest
}: CodeBlockProps) {
  const labels = useKitLabels("code", DEFAULT_CODE_LABELS, overrides);
  const lines = useMemo(() => tokenLines(code, language), [code, language]);
  const lit = range(highlight);
  const from = lit?.[0];
  const to = lit?.[1];
  const firstLit = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!scrollToHighlight || from == null) return;
    firstLit.current?.scrollIntoView?.({ block: "start", inline: "nearest" });
  }, [scrollToHighlight, from, to, code]);

  const lastNumber = startLine + Math.max(lines.length, 1) - 1;
  const digits = String(lastNumber).length;
  const name = ariaLabel ?? (typeof title === "string" ? title : labels.region);
  const header = title != null || copy;

  return (
    <div
      {...rest}
      ref={ref}
      data-slot="code-block"
      data-language={language}
      className={cn("min-w-0 overflow-hidden rounded-surface border border-subtle bg-surface", className)}
    >
      {header && (
        <div className="flex min-h-10 items-center gap-2 border-b border-subtle py-1 ps-3 pe-1.5">
          <div className="min-w-0 flex-1 text-sm font-medium break-words text-secondary">{title}</div>
          {copy && <CopyButton text={code} variant="label" size="sm" buttonVariant="ghost" />}
        </div>
      )}
      <ScrollArea
        orientation={maxHeight ? "both" : "horizontal"}
        label={name}
        style={maxHeight ? { maxHeight } : undefined}
      >
        {lit && <p className="sr-only">{labels.highlighted(lit[0], lit[1])}</p>}
        <pre className={cn(CODE_TEXT, "w-max min-w-full py-2 text-primary")}>
          <code className="block">
            {(lines.length ? lines : [[]]).map((tokens, i) => {
              const number = startLine + i;
              const on = lit != null && number >= lit[0] && number <= lit[1];
              return (
                <span
                  key={i}
                  ref={number === from ? firstLit : undefined}
                  data-line={number}
                  data-highlighted={on || undefined}
                  className={cn(CODE_ROW, "scroll-mt-16", on && "bg-info-soft")}
                >
                  {lineNumbers ? (
                    <span
                      aria-hidden="true"
                      className={cn(GUTTER, "border-s-4 ps-2 pe-3", on ? "border-brand" : "border-transparent")}
                      style={{ width: `calc(${digits}ch + 1.25rem + 4px)` }}
                    >
                      {on && <GutterTint className="bg-info-soft" />}
                      <span className="relative">{number}</span>
                    </span>
                  ) : (
                    <span aria-hidden="true" className={cn("w-1 shrink-0 select-none", on ? "bg-brand" : undefined)} />
                  )}
                  <span className="whitespace-pre ps-3 pe-4">
                    <Tokens tokens={tokens} />
                  </span>
                </span>
              );
            })}
          </code>
        </pre>
      </ScrollArea>
    </div>
  );
}
