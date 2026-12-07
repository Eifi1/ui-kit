import { describe, expect, it } from "vitest";

import {
  defineFeatureCatalog,
  featureOn,
  levelReaches,
  resolveFeatureSettings,
  type FeatureCatalog,
  type FeatureEntryOf,
  type FeatureIdOf,
} from "../feature-catalog";

/** keksdose's shape (0.71 round): two levels, three opt-in areas, a new account simple. */
const FEATURES = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping", "assets", "tax"],
  defaultLevel: "simple",
  features: {
    "nav.budget": { level: "simple" },
    "nav.rules": { level: "enhanced" },
    "nav.prices": { level: "simple", area: "shopping" },
    "prices.history": { level: "enhanced", area: "shopping" },
    "reports.tab.investments": { level: "enhanced", area: "assets" },
  },
});

// The id type the app narrows its own hook with.
const typed: FeatureIdOf<typeof FEATURES> = "nav.rules";

// An entry carries the app's own fields, typed on the result (keksdose's `screen`, `labelKey`).
const WITH_FIELDS = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping"],
  defaultLevel: "simple",
  features: {
    "nav.rules": { level: "enhanced", screen: "rules", labelKey: "nav.rules" },
    "nav.prices": { level: "simple", area: "shopping", screen: "prices", labelKey: "nav.prices" },
  },
});
const ownField: string = WITH_FIELDS.features["nav.rules"].screen;
const ownEntry: FeatureEntryOf<typeof WITH_FIELDS> = WITH_FIELDS.features["nav.prices"];

describe("defineFeatureCatalog", () => {
  it("returns the catalogue it was given", () => {
    expect(FEATURES.features[typed]).toEqual({ level: "enhanced" });
  });

  it("keeps an entry's own fields, and still refuses a level it does not have", () => {
    expect(ownField).toBe("rules");
    expect(ownEntry.labelKey).toBe("nav.prices");
    expect(featureOn(WITH_FIELDS, "nav.prices", { level: "simple", areas: ["shopping"] })).toBe(true);
    expect(() =>
      defineFeatureCatalog({
        levels: ["simple"],
        areas: [],
        defaultLevel: "simple",
        // @ts-expect-error -- "expert" is not one of the catalogue's levels.
        features: { "nav.rules": { level: "expert", screen: "rules" } },
      }),
    ).toThrow(/not a level/);
  });

  it("refuses a catalogue that cannot work", () => {
    const base = { levels: ["a", "b"], areas: ["x"], defaultLevel: "a", features: {} } as FeatureCatalog;
    // Built at run time, as a cast catalogue would be: the types no longer guard it.
    const check = (catalog: FeatureCatalog) => defineFeatureCatalog<string, string, string>(catalog);
    expect(() => check({ ...base, levels: [] })).toThrow(/at least one level/);
    expect(() => check({ ...base, levels: ["a", "a"] })).toThrow(/level is listed twice/);
    expect(() => check({ ...base, areas: ["x", "x"] })).toThrow(/area is listed twice/);
    expect(() => check({ ...base, defaultLevel: "c" })).toThrow(/default level "c"/);
    expect(() => check({ ...base, defaultAreas: ["y"] })).toThrow(/default area "y"/);
    expect(() => check({ ...base, features: { f: { level: "c" } } })).toThrow(/"f" needs the level "c"/);
    expect(() => check({ ...base, features: { f: { level: "a", area: "y" } } })).toThrow(/"f" is in the area "y"/);
    expect(check({ ...base, defaultAreas: ["x"], features: { f: { level: "b", area: "x" } } })).toBeTruthy();
  });
});

describe("resolveFeatureSettings", () => {
  it("never chosen is the defaults: a new account's level and areas", () => {
    expect(resolveFeatureSettings(FEATURES, null)).toEqual({ level: "simple", areas: [] });
    expect(resolveFeatureSettings(FEATURES, { level: null, areas: null })).toEqual({ level: "simple", areas: [] });
    const withAreas = defineFeatureCatalog({ ...FEATURES, defaultAreas: ["tax", "shopping"] });
    expect(resolveFeatureSettings(withAreas, {}).areas).toEqual(["shopping", "tax"]);
  });

  it("takes the stored values, skips what the catalogue no longer has, and orders the areas", () => {
    expect(resolveFeatureSettings(FEATURES, { level: "enhanced", areas: ["tax", "gone", "shopping", "tax"] })).toEqual({
      level: "enhanced",
      areas: ["shopping", "tax"],
    });
    expect(resolveFeatureSettings(FEATURES, { level: "expert", areas: [] })).toEqual({ level: "simple", areas: [] });
  });
});

describe("levelReaches", () => {
  it("a level reaches itself and the ones before it; an unknown one reaches nothing", () => {
    expect(levelReaches(FEATURES, "enhanced", "simple")).toBe(true);
    expect(levelReaches(FEATURES, "simple", "simple")).toBe(true);
    expect(levelReaches(FEATURES, "simple", "enhanced")).toBe(false);
    expect(levelReaches(FEATURES, "expert" as "simple", "simple")).toBe(false);
    expect(levelReaches(FEATURES, "enhanced", "expert" as "simple")).toBe(false);
  });
});

describe("featureOn", () => {
  const simple = { level: "simple" as const, areas: [] };
  const enhanced = { level: "enhanced" as const, areas: [] };

  it("a feature without an area follows the level", () => {
    expect(featureOn(FEATURES, "nav.budget", simple)).toBe(true);
    expect(featureOn(FEATURES, "nav.rules", simple)).toBe(false);
    expect(featureOn(FEATURES, "nav.rules", enhanced)).toBe(true);
  });

  it("an area shows at every level once it is on; its features' levels still say how deep", () => {
    expect(featureOn(FEATURES, "nav.prices", enhanced)).toBe(false);
    expect(featureOn(FEATURES, "nav.prices", { level: "simple", areas: ["shopping"] })).toBe(true);
    expect(featureOn(FEATURES, "prices.history", { level: "simple", areas: ["shopping"] })).toBe(false);
    expect(featureOn(FEATURES, "prices.history", { level: "enhanced", areas: ["shopping"] })).toBe(true);
  });

  it("usedWhen: what holds data never disappears", () => {
    expect(featureOn(FEATURES, "reports.tab.investments", simple, true)).toBe(true);
    expect(featureOn(FEATURES, "reports.tab.investments", simple, false)).toBe(false);
  });

  it("an id the catalogue does not list throws in development, so a typo is not hidden", () => {
    expect(() => featureOn(FEATURES, "nav.typo" as "nav.rules", simple)).toThrow(
      /"nav.typo" is not in the feature catalogue/,
    );
    // `toString` is on every object's prototype, not in the catalogue.
    expect(() => featureOn(FEATURES, "toString" as "nav.rules", simple)).toThrow(/not in the feature catalogue/);
  });
});
