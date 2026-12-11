import type { ReactNode } from "react";

import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { cn } from "../lib/cn";
import { DEFAULT_EQUATION_LABELS, type EquationLabels } from "./equation-labels";
import { Tex } from "./tex";

export { DEFAULT_EQUATION_LABELS };
export type { EquationLabels };

/** One symbol of an {@link Equation}'s formula, for its legend. */
export interface EquationSymbol {
  /** The symbol as it appears in the formula, in TeX (`\omega_0`): the same glyph the reader
   *  sees in it. Also the row's key, so each symbol once. */
  tex: string;
  /** What it stands for, in the reader's language. */
  meaning: ReactNode;
  /** Its unit, written out (`m/s`, `V·s/m`); none for a pure number. */
  unit?: string;
}

export interface EquationProps {
  /** The formula, in TeX — a display formula ({@link Tex} `block`). */
  tex: string;
  /** What the formula says, in words: one sentence under it. */
  reads: ReactNode;
  /** Every symbol the formula uses, with its meaning and unit. */
  symbols: readonly EquationSymbol[];
  className?: string;
  labels?: LabelOverride<EquationLabels>;
}

/**
 * A formula a reader who has not met it can follow (0.68): the formula, what it says in words,
 * and every symbol in it with its meaning and its unit. Staunlabor's, where every formula on an
 * exhibit's page is one; Kurvenschmiede's lessons set the sentence and the formula apart by
 * hand.
 *
 * A formula is the shortest statement of a model, and the shortest statement is the hardest to
 * read without its legend. So the legend lists every letter the formula uses, as TeX like the
 * formula (the same glyphs), and the words are the app's catalogue's. It is a description list
 * under one name ("What the symbols mean"), so a screen reader can skip it whole.
 */
export function Equation({ tex, reads, symbols, className, labels: overrides }: EquationProps) {
  const labels = useKitLabels("equation", DEFAULT_EQUATION_LABELS, overrides);
  return (
    <div className={cn("space-y-2 rounded-box bg-surface-2 px-3 py-2", className)}>
      <Tex block tex={tex} />
      <p className="text-sm text-primary">{reads}</p>
      {symbols.length > 0 && (
        <div role="group" aria-label={labels.symbols}>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
            {symbols.map((symbol) => (
              <div key={symbol.tex} className="contents">
                <dt className="text-primary">
                  <Tex tex={symbol.tex} />
                </dt>
                <dd className="text-secondary">
                  {symbol.meaning}
                  {symbol.unit && <span className="text-muted"> ({symbol.unit})</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
