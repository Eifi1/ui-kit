/**
 * Checks on an app's own i18next catalogues (kit round A, A16) — kastlan's
 * `locale-parity`, `locale-placeholders` and `locale-register` tests and the key checks in
 * Kurvenschmiede's, Staunlabor's and keksdose's `catalogue.test.ts`, as pure functions over
 * the parsed JSON. The app reads its files (`node:fs`, `import.meta.glob`) and asserts on
 * what these return, so the rules are one, and the runner and the file layout stay the app's.
 *
 * ```ts
 * const { missing, orphans } = catalogueKeyGaps(en, de);
 * expect(missing).toEqual(KNOWN_MISSING.de); expect(orphans).toEqual([]);
 * expect(cataloguePlaceholderMismatches(en, de)).toEqual([]);
 * expect(informalAddress(de, "de-CH")).toEqual([]);
 * ```
 */

import { placeholderTokens } from "../lib/translation-review";

/** A parsed i18next catalogue: nested objects of strings. */
export type Catalogue = Record<string, unknown>;

const isBranch = (value: unknown): value is Catalogue =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** `[key, text]` for every string, nested keys joined with `.`. */
export function catalogueTextEntries(catalogue: Catalogue, prefix = ""): Array<[string, string]> {
  return Object.entries(catalogue).flatMap(([key, value]): Array<[string, string]> => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isBranch(value)) return catalogueTextEntries(value, path);
    return typeof value === "string" ? [[path, value]] : [];
  });
}

/** Every key, nested keys joined with `.`. */
function catalogueKeys(catalogue: Catalogue, prefix = ""): string[] {
  return Object.entries(catalogue).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return isBranch(value) ? catalogueKeys(value, path) : [path];
  });
}

/** i18next's plural suffixes: a language has the forms its plural rules name. */
const PLURAL = /_(zero|one|two|few|many|other)$/;
const withoutPlural = (key: string) => key.replace(PLURAL, "");

/**
 * The keys a translation lacks (`missing`: i18next falls back to the reference there) and the
 * ones it has that the reference does not (`orphans`: dead, or a key renamed on one side).
 * Plural forms are compared by their base key — Hungarian's `_one`/`_other` and Chinese's
 * `_other` alone both cover English's `_one`/`_other`. Sorted.
 */
export function catalogueKeyGaps(
  reference: Catalogue,
  translated: Catalogue,
): { missing: string[]; orphans: string[] } {
  const ours = new Set(catalogueKeys(reference).map(withoutPlural));
  const theirs = new Set(catalogueKeys(translated).map(withoutPlural));
  return {
    missing: [...ours].filter((key) => !theirs.has(key)).sort(),
    orphans: [...theirs].filter((key) => !ours.has(key)).sort(),
  };
}

/**
 * Every key that carries the key separator in its own name (`"columns.units"` beside a
 * nested `columns`). It resolves today only because i18next falls back to a combined-key
 * lookup, and the two spellings flatten alike, so nothing else sees it (kastlan's rule: a key
 * path is spelled by nesting).
 */
export function dottedCatalogueKeys(catalogue: Catalogue, prefix = ""): string[] {
  return Object.entries(catalogue).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    const nested = isBranch(value) ? dottedCatalogueKeys(value, path) : [];
    return key.includes(".") ? [path, ...nested] : nested;
  });
}

/**
 * The strings whose placeholders differ from the reference's — `{{x}}`, `<1>`, `$t(…)`,
 * `{x}`, read by the kit's `placeholderTokens`, the rule the translation review page flags
 * rows by. A dropped `{{name}}` prints nothing where the name should be; a lost `<1>` loses
 * its link. A singular (`_one`) may leave out `{{count}}` ("Ein Eintrag" says the one), and a
 * plural form the reference lacks (`_few`) is held to its `_other`. Keys missing on either
 * side are {@link catalogueKeyGaps}' business.
 */
export function cataloguePlaceholderMismatches(
  reference: Catalogue,
  translated: Catalogue,
): Array<{ key: string; text: string; reference: string }> {
  const ours = new Map(catalogueTextEntries(reference));
  const tokens = (key: string, text: string) => {
    const found = placeholderTokens(text);
    return key.endsWith("_one") ? found.filter((token) => token !== "{{count}}") : found;
  };
  return catalogueTextEntries(translated).flatMap(([key, text]) => {
    const base = ours.get(key) ?? (PLURAL.test(key) ? ours.get(`${withoutPlural(key)}_other`) : undefined);
    if (base === undefined) return [];
    return tokens(key, text).join(" ") === tokens(key, base).join(" ") ? [] : [{ key, text, reference: base }];
  });
}

/**
 * The informal forms of address by language — the apps and the kit address the reader
 * formally (German "Sie", Italian "Lei"; decided for all the apps). French and English need
 * none: "vous" and "you". Unicode-aware word edges, not `\b`, which takes an accented letter
 * for a non-letter ("êtes" would match "tes").
 */
export const INFORMAL_ADDRESS: Readonly<Record<string, RegExp>> = Object.freeze({
  de: /(?<!\p{L})(du|dein|deine|deinen|deinem|deiner|deines|dich|dir)(?!\p{L})/iu,
  it: /(?<!\p{L})(tu|tuo|tua|tuoi|tue|ti|puoi|vuoi|devi|hai)(?!\p{L})/iu,
});

/**
 * `[key, text]` of every string that addresses the reader informally, for a language with a
 * rule in {@link INFORMAL_ADDRESS} (`"de-CH"` reads as `"de"`); `[]` for any other.
 */
export function informalAddress(catalogue: Catalogue, language: string): Array<[string, string]> {
  const pattern = INFORMAL_ADDRESS[language] ?? INFORMAL_ADDRESS[language.split("-")[0].toLowerCase()];
  if (!pattern) return [];
  return catalogueTextEntries(catalogue).filter(([, text]) => pattern.test(text));
}
