// The words of ./equation, in a module with no component code and no KaTeX: the catalogues
// and the main barrel's label tree import them, and `katex` is an optional peer of
// `@eifi1/ui-kit/math` alone (packaging-contract.test.ts). So the interface is declared here,
// not in the component module, as the other `*-labels.ts` modules may.

/** The words of `Equation` — the `equation` namespace. */
export interface EquationLabels {
  /** The name of the symbol legend under the formula, for a screen reader. */
  symbols: string;
}

/** 0.68: `Equation` in English — Staunlabor's reviewed `experiments.equation.symbols`. */
export const DEFAULT_EQUATION_LABELS: EquationLabels = {
  symbols: "What the symbols mean",
};
