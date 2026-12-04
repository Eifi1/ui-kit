// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { KIT_LANGUAGES } from "../i18n/languages";
import {
  CURRENCY_FLAG_COUNTRIES,
  firstWaveGuard,
  firstWaveProblems,
  flagSubset,
  kitManualChunks,
  languageFlagCountries,
} from "../vite";

/** `@eifi1/ui-kit/vite` (0.67, kit round A, A20). */

describe("flagSubset", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });
  const plugin = flagSubset({
    root: process.cwd(),
    sheets: {
      "virtual:flags-languages.css": { countries: ["ch", "FR", "gb", "ch"], base: true },
      "virtual:flags-currencies.css": { countries: CURRENCY_FLAG_COUNTRIES, atLeast: 20 },
      "virtual:flags-none.css": { countries: [] },
      "virtual:flags-bad.css": { countries: ["zz"] },
    },
  });
  const load = (id: string) => plugin.load!(plugin.resolveId!(id)!);

  it("resolves its own virtual ids only", () => {
    expect(plugin.resolveId!("virtual:flags-languages.css")).toBe("\0virtual:flags-languages.css");
    expect(plugin.resolveId!("./app.css")).toBeNull();
    expect(plugin.load!("virtual:flags-languages.css")).toBeNull();
  });

  it("writes one data-URI rule per country, once each, the base rules where asked", () => {
    const css = load("virtual:flags-languages.css")!;
    expect(css.match(/\.fi-[a-z]{2}\{/g)).toEqual([".fi-ch{", ".fi-fr{", ".fi-gb{"]);
    expect(css).toContain(".fi{background-size:contain");
    expect(css).toContain('.fi-ch{background-image:url("data:image/svg+xml,%3csvg%20');
    expect(load("virtual:flags-currencies.css")!).not.toContain(".fi{");
  });

  it("writes a flag as Vite writes an inlined SVG: the markup, minimally escaped (0.68.1)", () => {
    const css = load("virtual:flags-languages.css")!;
    // Not base64, which hides the markup's repetition from gzip (Kurvenschmiede measured its
    // sheet 0.6–0.8 kB of gzip larger).
    expect(css).not.toContain(";base64,");
    const uri = /\.fi-ch\{background-image:url\("([^"]*)"\)\}/.exec(css)![1];
    expect(uri).not.toMatch(/[\s<>#]/);
    // Decoded, it is the file — whitespace between tags dropped, `"` written as `'`.
    const file = readFileSync(join(process.cwd(), "node_modules/flag-icons/flags/4x3/ch.svg"), "utf8");
    const decoded = decodeURIComponent(uri.slice("data:image/svg+xml,".length));
    expect(decoded).toBe(file.trim().replaceAll(/>\s+</g, "><").replaceAll('"', "'").replaceAll(/\s+/g, " "));
  });

  it("leaves an SVG with text in it as base64, as Vite does", () => {
    dir = mkdtempSync(join(tmpdir(), "flags-"));
    writeFileSync(join(dir, "xx.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><text>"it\'s"</text></svg>');
    const text = flagSubset({ flagsDir: dir, sheets: { "virtual:t.css": { countries: ["xx"] } } });
    expect(text.load!(text.resolveId!("virtual:t.css")!)).toContain('url("data:image/svg+xml;base64,');
  });

  it("the currency sheet holds every flag the kit's pickers draw", () => {
    const css = load("virtual:flags-currencies.css")!;
    expect(CURRENCY_FLAG_COUNTRIES).toContain("ch");
    expect(CURRENCY_FLAG_COUNTRIES).toContain("eu");
    for (const code of CURRENCY_FLAG_COUNTRIES) expect(css).toContain(`.fi-${code}{`);
  });

  it("with inlineLimit names a larger flag by its file, for Vite to emit (0.68, Kurvenschmiede)", () => {
    const split = flagSubset({
      root: process.cwd(),
      inlineLimit: 4096,
      sheets: { "virtual:flags-split.css": { countries: ["ch", "es"] } },
    });
    const css = split.load!(split.resolveId!("virtual:flags-split.css")!)!;
    // ch.svg is a few hundred bytes, es.svg 81 kB: one inline, one a path ending in the file.
    expect(css).toMatch(/\.fi-ch\{background-image:url\("data:image\/svg\+xml,%3csvg/);
    expect(css).toMatch(/\.fi-es\{background-image:url\("\/[^"]*\/flags\/4x3\/es\.svg"\)\}/);
    // A real `vite build` of such a sheet emits es.svg as dist/assets/es-<hash>.svg and keeps
    // the small flags inline: checked by hand on Vite 8.3.6 when this option landed.
  });

  it("with inlineLimit: 0 names every flag by its file, leaving it to Vite's assetsInlineLimit", () => {
    const files = flagSubset({
      root: process.cwd(),
      inlineLimit: 0,
      sheets: { "virtual:f.css": { countries: ["ch"] } },
    });
    expect(files.load!(files.resolveId!("virtual:f.css")!)).toMatch(
      /\.fi-ch\{background-image:url\("\/[^"]*\/ch\.svg"\)\}/,
    );
  });

  it("fails the build on an empty sheet or a country flag-icons has no flag for", () => {
    expect(() => load("virtual:flags-none.css")).toThrow(/empty box/);
    expect(() => load("virtual:flags-bad.css")).toThrow(/"zz"/);
  });
});

describe("kitManualChunks", () => {
  const chunk = kitManualChunks({ maps: ["maplibre-gl"], charts: ["recharts", "d3-scale"] });
  const at = (pkg: string) => `/app/node_modules/${pkg}/dist/index.js`;

  it("groups React with what every page calls — clsx included — and the lazy libraries apart", () => {
    expect(chunk(at("react-dom"))).toBe("react");
    expect(chunk(at("clsx"))).toBe("react");
    expect(chunk(at("recharts"))).toBe("charts");
    expect(chunk(at("d3-scale"))).toBe("charts");
    expect(chunk(at("katex"))).toBe("katex");
    expect(chunk(at("@tanstack/react-query"))).toBe("query");
    expect(chunk(at("maplibre-gl"))).toBe("maps");
    expect(chunk(at("lodash"))).toBeUndefined();
    expect(chunk("/app/src/main.tsx")).toBeUndefined();
  });
});

describe("the first wave", () => {
  const html = (preloads: string[]) =>
    `<script type="module" crossorigin src="/assets/index-AbCdEf12.js"></script>` +
    preloads.map((p) => `<link rel="modulepreload" crossorigin href="/assets/${p}.js">`).join("");

  it("names the lazy-only chunks the entry preloads", () => {
    expect(firstWaveProblems(html(["react-AbCdEf12", "query-AbCdEf12"]), ["charts", "katex"])).toEqual([]);
    expect(firstWaveProblems(html(["react-AbCdEf12", "charts-Zz9_-Yy8"]), ["charts"])).toEqual([
      "/assets/charts-Zz9_-Yy8.js",
    ]);
  });

  it("refuses to pass on HTML that holds nothing to check", () => {
    expect(() => firstWaveProblems("<html></html>", ["charts"])).toThrow(/has Vite's output changed/);
  });

  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  it("firstWaveGuard fails the build through the plugin context", () => {
    dir = mkdtempSync(join(tmpdir(), "first-wave-"));
    writeFileSync(join(dir, "index.html"), html(["react-AbCdEf12", "katex-AbCdEf12"]));
    const guard = firstWaveGuard();
    const context = {
      error(message: string): never {
        throw new Error(message);
      },
    };
    expect(() => guard.writeBundle!.call(context, { dir })).toThrow(/katex-AbCdEf12/);
    writeFileSync(join(dir, "index.html"), html(["react-AbCdEf12"]));
    expect(() => guard.writeBundle!.call(context, { dir })).not.toThrow();
    expect(readFileSync(join(dir, "index.html"), "utf8")).toContain("react-");
  });
});

describe("languageFlagCountries (0.69, keksdose)", () => {
  it("names each offered language's flag, the switchers' own, once each and sorted", () => {
    expect(languageFlagCountries(["de-CH", "en", "fr", "it"])).toEqual(["ch", "fr", "gb", "it"]);
    expect(languageFlagCountries(["en", "en"])).toEqual(["gb"]);
    expect(languageFlagCountries([])).toEqual([]);
  });

  it("is the flag every kit language flies in KIT_LANGUAGES", () => {
    for (const language of KIT_LANGUAGES) expect(languageFlagCountries([language.code])).toEqual([language.flag]);
    expect(languageFlagCountries(KIT_LANGUAGES.map((l) => l.code))).toHaveLength(KIT_LANGUAGES.length);
  });

  it("throws on a code the kit has no catalogue for, naming it", () => {
    expect(() => languageFlagCountries(["de-CH", "de", "pt"])).toThrow(/"de", "pt" are not kit languages/);
    expect(() => languageFlagCountries(["toString"])).toThrow(/"toString" is not a kit language/);
  });
});
