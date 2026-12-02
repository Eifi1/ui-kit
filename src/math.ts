// `@eifi1/ui-kit/math` — formulas, typeset with KaTeX (0.68, kit round B): `Tex`, `Equation`
// and `texNumber`, Kurvenschmiede's course and Staunlabor's exhibits, which carried the same
// `tex.tsx` down to the code.
//
// The only entry point that requires `katex`, and an optional peer for that reason: an app
// with no formulas installs nothing for it, as `/rhf` holds react-hook-form. NOT re-exported
// from the main barrel, which would make the peer everyone's; the packaging contract test
// holds that line. Standalone, so it shares no name with the barrel. `texNumber` needs no
// KaTeX, but it writes for `Tex` and is found beside it.
//
// The app loads KaTeX's stylesheet itself, beside the pages that draw formulas: `import
// "katex/dist/katex.min.css"` (see `Tex`).
export { Tex } from "./math/tex";
export type { TexProps } from "./math/tex";
export { texNumber } from "./math/tex-number";
export type { TexNumberOptions } from "./math/tex-number";
export { Equation, DEFAULT_EQUATION_LABELS } from "./math/equation";
export type { EquationProps, EquationSymbol, EquationLabels } from "./math/equation";
