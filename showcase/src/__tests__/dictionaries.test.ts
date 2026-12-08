import { DEFAULT_UI_KIT_LABELS, missingKitLabels } from "@eifi1/ui-kit";
import { GROUPS, PAGES, hasOverview } from "../routes";
import { LOCALES, en } from "../i18n";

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

  it("matches routes.tsx: every page in English, and a short title for every page", () => {
    // en.ts is a transcription of routes.tsx (see its header), so the two cannot differ.
    const overviews = new Set(GROUPS.filter(hasOverview).map((g) => g.slug));
    expect(Object.keys(en.pages).sort()).toEqual(PAGES.map((p) => p.slug).sort());
    for (const page of PAGES) {
      if (overviews.has(page.slug)) continue;
      expect(en.pages[page.slug], page.slug).toEqual({
        title: page.title,
        short: page.short,
        blurb: page.blurb,
      });
      // `short` is optional in the type only because overview pages have none.
      for (const dict of LOCALES) {
        expect(dict.pages[page.slug]?.short, `${dict.tag} ${page.slug}`).toBeTruthy();
      }
    }
    for (const group of GROUPS) {
      expect(en.groups[group.label], group.label).toBe(group.label);
      if (group.shortLabel) expect(en.groupShort[group.label], group.label).toBe(group.shortLabel);
    }
  });
});
