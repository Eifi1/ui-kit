import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as barrel from "../../index";
import { DEFAULT_PRESET, type TokenSet } from "../palette-presets";
import { derivePalette, type PaletteAnchors } from "../palette-derive";
import type { ThemeMode } from "../theme-store";

/**
 * docs/corporate-design.md's colour recipe, run (0.73). 0.72 deprecated the deriver with the
 * palette chooser; 0.73 kept it public, because a company's colours reach the kit through
 * it, and removed the chooser's preset list, its lookup and `describe`.
 */

const DOC = readFileSync(join(process.cwd(), "docs/corporate-design.md"), "utf8");
const anchors: PaletteAnchors = { brand: "#0b4f8a" };

/** The doc's `corporateSet`, line for line. */
function corporateSet(mode: ThemeMode): TokenSet {
  const { tokens } = derivePalette({ anchors, mode, surfaceTint: 0 });
  return { ...tokens, chart: DEFAULT_PRESET[mode].chart };
}

describe("a corporate palette, as docs/corporate-design.md builds it", () => {
  it("is the doc's recipe", () => {
    expect(DOC).toContain('const anchors: PaletteAnchors = { brand: "#0b4f8a" };');
    expect(DOC).toContain("const { tokens } = derivePalette({ anchors, mode, surfaceTint: 0 });");
    expect(DOC).toContain("return { ...tokens, chart: DEFAULT_PRESET[mode].chart };");
  });

  it.each<ThemeMode>(["light", "dark"])("passes every contrast pair in %s, at both levels", (mode) => {
    const { audit } = derivePalette({ anchors, mode, surfaceTint: 0 });
    expect(audit.failures.map((c) => c.pair)).toEqual([]);
    expect(audit.checks.some((c) => c.pair.endsWith("(More contrast)"))).toBe(true);
  });

  it.each<ThemeMode>(["light", "dark"])(
    "keeps the kit's chart series in %s, which the deriver leaves empty",
    (mode) => {
      // Why the recipe spreads them in: a set straight from the deriver paints no chart.
      expect(derivePalette({ anchors, mode }).tokens.chart).toEqual([]);
      expect(corporateSet(mode).chart).toEqual(DEFAULT_PRESET[mode].chart);
      expect(corporateSet(mode).chart.length).toBeGreaterThanOrEqual(8);
    },
  );

  it("takes the brand into the brand role", () => {
    expect(corporateSet("light").brand).not.toBe(DEFAULT_PRESET.light.brand);
  });

  it("paints no other anchor: a TokenSet has no status colour, so the guide names none", () => {
    // An `accent` anchor moved only `semantic.accent`, which nothing paints: the guide's
    // first recipe named one, and it changed nothing on screen.
    const withAccent = derivePalette({ anchors: { ...anchors, accent: "#e0701b" }, mode: "light", surfaceTint: 0 });
    expect(withAccent.tokens).toEqual(derivePalette({ anchors, mode: "light", surfaceTint: 0 }).tokens);
    expect(DOC).not.toMatch(/anchors: PaletteAnchors = \{[^}]*(accent|danger|warning|success|info)/);
  });
});

describe("the deriver's surface after 0.73", () => {
  it("exports the deriver and its audits, and not the chooser's leftovers", () => {
    const names = new Set(Object.keys(barrel));
    for (const name of ["derivePalette", "auditPalette", "deriveChartRamp", "auditChartRamp", "createFixedPalette"]) {
      expect(names, name).toContain(name);
    }
    for (const name of ["describe", "DERIVED_PRESETS", "PALETTES", "presetById"]) {
      expect(names, name).not.toContain(name);
    }
  });
});
