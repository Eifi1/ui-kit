/**
 * Which labels print a count, read off the catalogues themselves: shared by `locales.test.ts`
 * (a count one catalogue formats is printed raw by none) and `locale-en.test.tsx` (English
 * formats exactly those). The second held a hand list of 100 keys that restated the first,
 * and the two pulled against each other: 0.71 fixed English's `n()` for one and failed the
 * other a run later, 0194dc7b (refactor audit 2026-12-08, I18N-4).
 */

/** Every function label, called once per parameter with 12345 there and 2 elsewhere:
 *  "path#parameter" → what it prints. A label that throws on a number (one that works on
 *  text) is left out. */
export function countProbes(tree: unknown, path = "", out = new Map<string, string>()): Map<string, string> {
  if (typeof tree === "function") {
    const fn = tree as (...a: unknown[]) => unknown;
    const arity = Math.max(1, fn.length);
    for (let at = 0; at < arity; at++) {
      try {
        const text = fn(...Array.from({ length: arity }, (_, i) => (i === at ? 12345 : 2)));
        if (typeof text === "string") out.set(`${path}#${at}`, text);
      } catch {
        // A text parameter: there is no number to format.
      }
    }
  } else if (tree && typeof tree === "object") {
    for (const [k, v] of Object.entries(tree)) countProbes(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}

/** "12,345", "12’345", "12 345", "12.345": the digits split by one separator. */
export const FORMATTED_COUNT = /12[^\d]345/;

/** The labels (dot paths) that format a count in at least one of `catalogues`. */
export function labelsFormattingACount(catalogues: readonly unknown[]): string[] {
  const keys = new Set<string>();
  for (const labels of catalogues) {
    for (const [key, text] of countProbes(labels)) if (FORMATTED_COUNT.test(text)) keys.add(key.split("#")[0]);
  }
  return [...keys].sort();
}
