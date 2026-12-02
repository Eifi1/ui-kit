import katex from "katex";
import { useEffect, useMemo, useRef, type RefObject } from "react";

import { ScrollArea } from "../components/scroll-area";
import { cn } from "../lib/cn";

export interface TexProps {
  /** The formula, in TeX: the app's own source, never what a reader typed (see {@link Tex}). */
  tex: string;
  /** A display formula on a line of its own, centred, scrolling inside itself where it is
   *  wider than the column. Default: inline, in the running text. */
  block?: boolean;
  className?: string;
}

/**
 * A formula, typeset (0.68): KaTeX, as Kurvenschmiede's course and Staunlabor's exhibits render
 * it — the same component in both, down to the code. A damping ratio written `D = d/(2√(c·m))`
 * in running text is readable once and a nuisance by the tenth formula.
 *
 * KaTeX renders both HTML and MathML (`output: "htmlAndMathml"`), so a screen reader reads the
 * formula rather than its glyphs. Its stylesheet is the app's to load, beside the pages that
 * draw formulas — `import "katex/dist/katex.min.css"` — because the kit imports no CSS from
 * JavaScript (package.json `sideEffects`; Node, which an app's tests and scripts load the kit
 * in, cannot import a stylesheet), and so the fonts arrive with those pages only. Without it
 * every formula is drawn twice, unstyled; a development build says so on the console. An
 * app keeps `katex` in a chunk of its own the same way (`kitManualChunks` from
 * `@eifi1/ui-kit/vite`), and this whole entry, `@eifi1/ui-kit/math`, is what reaches it.
 *
 * The TeX is the caller's own — written in its source, with numbers formatted into it by
 * {@link texNumber} — never anything a reader typed; KaTeX's `trust` stays off, so even a
 * hostile string could not produce a link or a style. That is what makes
 * `dangerouslySetInnerHTML` safe here: what is inserted is KaTeX's output for our input. A
 * formula KaTeX cannot parse is drawn as its source in the error colour, not thrown
 * (`throwOnError: false`): a typo in one formula must not take the page down.
 *
 * Rendered once per formula, not per render: a slider moving under a page of formulas
 * re-renders it at the frame rate, and KaTeX's parse is the expensive part.
 */
export function Tex({ tex, block = false, className }: TexProps) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode: block, output: "htmlAndMathml" }),
    [tex, block],
  );
  const formula = useRef<HTMLElement | null>(null);
  const hold = (node: HTMLElement | null) => {
    formula.current = node;
  };
  useKatexSheetCheck(formula);
  if (block) {
    // A display formula wider than a phone scrolls inside itself rather than pushing the page
    // sideways — and, while it does, is a keyboard stop, so it can be scrolled without a
    // pointer (ScrollArea; a plain `overflow-x-auto` box cannot be).
    return (
      <ScrollArea orientation="horizontal" className={cn("py-1", className)}>
        <div ref={hold} dangerouslySetInnerHTML={{ __html: html }} />
      </ScrollArea>
    );
  }
  return <span ref={hold} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * The kit's dev switch, as `lib/logger.ts` reads it: a development build — the consumer's
 * bundler makes `import.meta.env.DEV` false in production, and this is dead code there — and
 * never under vitest, where an app's suite renders formulas without KaTeX's stylesheet (jsdom
 * draws nothing) and would print it in every file. Read per call, so a test can switch it on
 * with `vi.stubEnv`. Optional-chained: `import.meta.env` is a Vite injection, absent in Node.
 */
function devWarnings(): boolean {
  return Boolean(import.meta.env?.DEV) && !import.meta.env?.VITEST;
}

/** How long after a formula is drawn its stylesheet is looked for: a `<link>` or a lazy
 *  page's CSS may still be on its way when the first formula mounts. */
const SHEET_CHECK_MS = 1500;

/** One look per page load: the stylesheet is the document's, not a formula's. */
let sheetChecked = false;

/**
 * In development, says on the console when KaTeX's stylesheet is not on the page (0.68.1,
 * Kurvenschmiede's adoption): without it a formula is drawn twice — its HTML and its MathML,
 * which the sheet hides — in the page's own font, and nothing fails. The kit cannot import the
 * sheet for the app: a CSS import in `dist/math.js` breaks Node — an app's tests, which load the
 * kit as a package, and every script that imports `/math`. So the app imports it, and this is
 * the check that it did: KaTeX's sheet sets `.katex { font: … KaTeX_Main, … }`.
 */
function useKatexSheetCheck(formula: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (sheetChecked || !devWarnings()) return;
    const timer = setTimeout(() => {
      const katexNode = formula.current?.querySelector(".katex");
      if (!katexNode || sheetChecked) return;
      sheetChecked = true;
      if (/katex/i.test(getComputedStyle(katexNode).fontFamily)) return;
      console.warn(
        "[ui-kit] Tex: KaTeX's stylesheet is not on this page, so every formula is drawn twice (its HTML " +
          "and its MathML) in the page's font. Import it beside the pages that draw formulas: " +
          '`import "katex/dist/katex.min.css"`. (Development builds only; once per page load.)',
      );
    }, SHEET_CHECK_MS);
    return () => clearTimeout(timer);
  }, [formula]);
}
