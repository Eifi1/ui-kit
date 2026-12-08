import { createHash } from "node:crypto";
import { DEFAULT_UI_KIT_LABELS, missingKitLabels } from "@eifi1/ui-kit";
import { GROUPS, PAGES, hasOverview } from "../routes";
import { LOCALES, en } from "../i18n";
import { TRANSLATED_FROM } from "../i18n/translated-from";

/**
 * The showcase's seven dictionaries, checked as data. They sat in showcase.test.tsx, a
 * 45 s file whose render harness they never used, so a stale blurb failed only in the test
 * group, minutes into a full check. Here they need `../routes` and `../i18n` alone and run
 * in check:meta with the kit's label rules (scripts/check.mjs I18N_TESTS; refactor audit
 * 2026-12-08, I18N-1).
 */
describe("dictionaries", () => {
  // `kit` is typed as the full `UiKitLabels`, but a few keys in it are OPTIONAL (so a
  // consumer's annotated translation keeps compiling when the kit adds one) — and tsc is
  // silent about an optional key left out. This is the check that is not.
  it.each(LOCALES.map((d) => [d.name, d] as const))("%s supplies every kit label", (_name, dict) => {
    expect(missingKitLabels(dict.kit, DEFAULT_UI_KIT_LABELS)).toEqual([]);
  });

  it("names every page and every group in every language", () => {
    const slugs = Object.keys(en.pages).sort();
    const groups = Object.keys(en.groups).sort();
    const groupShort = Object.keys(en.groupShort).sort();
    for (const dict of LOCALES) {
      expect(Object.keys(dict.pages).sort(), dict.tag).toEqual(slugs);
      expect(Object.keys(dict.groups).sort(), dict.tag).toEqual(groups);
      expect(Object.keys(dict.groupShort).sort(), dict.tag).toEqual(groupShort);
    }
  });

  it("names every page of routes.tsx, and gives each a short title in every language", () => {
    const overviews = new Set(GROUPS.filter(hasOverview).map((g) => g.slug));
    expect(Object.keys(en.pages).sort()).toEqual(PAGES.map((p) => p.slug).sort());
    for (const page of PAGES) {
      if (overviews.has(page.slug)) continue;
      // `short` is optional in the type only because overview pages have none.
      for (const dict of LOCALES) {
        expect(dict.pages[page.slug]?.short, `${dict.tag} ${page.slug}`).toBeTruthy();
      }
    }
  });

  /**
   * Refactor audit 2026-12-08, I18N-5: en.ts was a hand copy of routes.tsx, and a test held
   * the two equal. Its only use was a reminder to retranslate, and where the English alone
   * was fixed, the six translations went stale unflagged: three pages' blurbs, since 0.55
   * and the server-kit 0.14 sync. English is read from routes.tsx now; this ties each
   * page's and group's translations to the English they were written from, as
   * legal-wording.test.ts ties the legal pages to their announced wording.
   */
  it("translates the English it was written from: a changed page or group names the six files", () => {
    const now = {
      pages: Object.fromEntries(
        Object.entries(en.pages).map(([slug, page]) => [slug, fingerprint(page.title, page.short, page.blurb)]),
      ),
      groups: Object.fromEntries(GROUPS.map((group) => [group.label, fingerprint(group.label, group.shortLabel)])),
    };
    const files = LOCALES.filter((dict) => dict !== en)
      .map((dict) => `showcase/src/i18n/${dict.tag.split("-")[0]}.ts`)
      .join(", ");
    const stale = [
      ...staleEntries("page", now.pages, TRANSLATED_FROM.pages),
      ...staleEntries("group", now.groups, TRANSLATED_FROM.groups),
    ];
    expect(
      stale,
      `the English of ${stale.length} page(s) or group(s) changed: update their translations in ${files}, ` +
        "then set showcase/src/i18n/translated-from.ts to:\n" +
        JSON.stringify(now, null, 2),
    ).toEqual([]);
  });
});

/** The first 12 hex digits of a SHA-256 over the English parts. */
function fingerprint(...parts: Array<string | undefined>): string {
  return createHash("sha256")
    .update(parts.map((part) => part ?? "").join("\u0000"))
    .digest("hex")
    .slice(0, 12);
}

/** What differs between the English now and the English the translations were written from. */
function staleEntries(kind: string, now: Record<string, string>, from: Record<string, string>): string[] {
  return [...new Set([...Object.keys(now), ...Object.keys(from)])].sort().flatMap((key) => {
    if (!(key in from)) return [`${kind} "${key}": new — translate it`];
    if (!(key in now)) return [`${kind} "${key}": gone — drop its hash`];
    return now[key] === from[key] ? [] : [`${kind} "${key}": its English changed — retranslate it`];
  });
}
