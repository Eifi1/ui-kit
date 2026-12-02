import katex from "katex";
import { useMemo } from "react";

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
 * JavaScript (package.json `sideEffects`), and so the fonts arrive with those pages only. An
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
  if (block) {
    // A display formula wider than a phone scrolls inside itself rather than pushing the page
    // sideways — and, while it does, is a keyboard stop, so it can be scrolled without a
    // pointer (ScrollArea; a plain `overflow-x-auto` box cannot be).
    return (
      <ScrollArea orientation="horizontal" className={cn("py-1", className)}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </ScrollArea>
    );
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
