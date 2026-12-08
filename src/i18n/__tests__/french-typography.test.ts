import { describe, expect, it } from "vitest";
import { uiKitLabelsFr } from "../locales/fr";
import { fr as showcaseFr } from "../../../showcase/src/i18n/fr";

/**
 * French sets a space before ":", ";", "?" and "!", and inside « », and it must be a
 * no-break one (U+00A0, or the narrow U+202F): a plain space lets the line break there, and
 * the mark then opens the next line alone. 130 French strings had it and 10 had a plain
 * space (refactor audit 2026-11-22, DOC-5), so every string and every label's text is swept,
 * not a list.
 *
 * The sweep was "a plain space before : or ;" over the kit's catalogue alone. It missed
 * three privacy-page lines with « C’est un ordinateur partagé » and the showcase's own
 * French, 20 strings (refactor audit 2026-12-08, I18N-6), so it covers « », ? and ! now,
 * and the showcase's dictionary beside the kit (its `kit` is the catalogue swept here).
 */
const fr = uiKitLabelsFr();

/** A plain space before a high mark or a closing guillemet, or after an opening one. */
const PLAIN_SPACE = / [:;?!»]|« /;

/** A label's texts: the string, or what the function prints for a few stand-in values. */
function texts(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (typeof node !== "function") return [];
  const out: string[] = [];
  for (const value of ["x", 1, 5]) {
    try {
      const text = (node as (...args: unknown[]) => unknown)(...Array.from({ length: node.length }, () => value));
      if (typeof text === "string") out.push(text);
    } catch {
      // Wants another shape of argument.
    }
  }
  return out;
}

function plainSpaces(tree: unknown): string[] {
  const found: string[] = [];
  const walk = (node: unknown, path: string) => {
    if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) walk(value, path ? `${path}.${key}` : key);
      return;
    }
    const bad = texts(node).find((text) => PLAIN_SPACE.test(text));
    if (bad !== undefined) found.push(`${path}: ${bad}`);
  };
  walk(tree, "");
  return found;
}

describe("French puts a no-break space before : ; ? ! and inside « »", () => {
  it("in every string and every label's text of the kit's catalogue", () => {
    expect(plainSpaces(fr)).toEqual([]);
  });

  it("in every string of the showcase's French", () => {
    const { kit: _kit, ...own } = showcaseFr;
    expect(plainSpaces(own)).toEqual([]);
  });

  it("catches each mark it is about", () => {
    for (const text of ["a :", "a ;", "a ?", "a !", "« a", "a »"]) expect(plainSpaces({ text }), text).toHaveLength(1);
    for (const text of ["a\u00a0:", "a\u202f;", "a\u202f?", "a\u202f!", "«\u202fa\u202f»", "https://a", "a: b"])
      expect(plainSpaces({ text }), text).toEqual([]);
  });
});
