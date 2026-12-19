// The words of `CodeBlock` and `CodeDiff`, in a module with no component code: the
// catalogues and the main barrel's label tree import them, and the components live behind
// `@eifi1/ui-kit/code` alone (packaging-contract.test.ts). So the interface is declared
// here, as ../math/equation-labels does.

/** The words of `CodeBlock` and `CodeDiff` — the `code` namespace. */
export interface CodeLabels {
  /** The scrolling code's name for a screen reader when the app gives none. */
  region: string;
  /** Read before the code when lines are highlighted ("Lines 41 to 67 highlighted"). */
  highlighted: (from: number, to: number) => string;
  /** Read before a removed line in a comparison. */
  removed: string;
  /** Read before an added line in a comparison. */
  added: string;
  /** A comparison's count, over it ("2 lines removed, 3 added"). */
  summary: (removed: number, added: number) => string;
  /** Over a comparison of two equal versions. */
  noChanges: string;
  /** The button that opens a fold of unchanged lines ("Show 24 unchanged lines"). */
  showUnchanged: (count: number) => string;
}

/** 0.75: `CodeBlock` and `CodeDiff` in English. */
export const DEFAULT_CODE_LABELS: CodeLabels = {
  region: "Code",
  highlighted: (from, to) => (from === to ? `Line ${from} highlighted` : `Lines ${from} to ${to} highlighted`),
  removed: "removed",
  added: "added",
  summary: (removed, added) => `${removed} ${removed === 1 ? "line" : "lines"} removed, ${added} added`,
  noChanges: "No changes: both versions are the same.",
  showUnchanged: (count) => `Show ${count} unchanged ${count === 1 ? "line" : "lines"}`,
};
