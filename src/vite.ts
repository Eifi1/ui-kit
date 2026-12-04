// `@eifi1/ui-kit/vite` — Node helpers for an app's `vite.config.ts` (0.67, kit round A, A20):
// the flag subset the README described and no entry shipped, the vendor chunking all three
// browser apps wrote, and the first-wave check that caught a chart library on every page.
//
// Node only, like `@eifi1/ui-kit/eslint`: it reads the flags from disk, so it imports Node's
// built-ins and nothing else — not `vite`, whose plugin shape is written out below, so the kit
// declares no dependency on the app's bundler. Never imported by a page.
//
// The one shipped module that references Node's types (tsconfig.build.json keeps them out of
// the rest, which is browser code): a vite.config.ts is compiled with @types/node anyway.
/// <reference types="node" />

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";

import { CURRENCY_COUNTRIES } from "./currencies";
import { LANGUAGE_FLAGS } from "./i18n/language-flags";

/** The part of a Vite (Rollup) plugin these helpers use — Vite's `Plugin` takes it as is. */
export interface KitVitePlugin {
  name: string;
  enforce?: "pre" | "post";
  resolveId?: (id: string) => string | null;
  load?: (id: string) => string | null;
  writeBundle?: (this: { error(message: string): never }, options: { dir?: string }) => void;
}

/* ── The flag subset ───────────────────────────────────────────────────────────── */

/** One generated stylesheet of {@link flagSubset}. */
export interface FlagSheet {
  /** The flag-icons country names (`"ch"`, `"eu"`), lower case. */
  countries: readonly string[];
  /**
   * Carry the `.fi` base rules. Give them to the sheet the first paint imports (the language
   * flags of the account menu), so the classes exist before anything uses them; a lazy sheet
   * without them costs no bytes twice.
   */
  base?: boolean;
  /** The fewest countries the sheet may have before the build fails: an empty set would
   *  ship a sheet in which every flag is an empty box. Default 1. */
  atLeast?: number;
}

export interface FlagSubsetOptions {
  /** Virtual module id → its sheet: `import "virtual:flags-languages.css"` in the app. */
  sheets: Readonly<Record<string, FlagSheet>>;
  /** Where flag-icons' 4×3 SVGs are. Default: `flags/4x3` beside the `flag-icons` package
   *  resolved from `root`. */
  flagsDir?: string;
  /** The app's root, where `flag-icons` is resolved from. Default `process.cwd()`. */
  root?: string;
  /**
   * The largest flag, in bytes, written into the sheet as a `data:` URI (0.68, Kurvenschmiede).
   * A larger one is named by its file instead, and Vite takes it from there as from any
   * stylesheet: under `build.assetsInlineLimit` inlined, else emitted as an asset of its own,
   * which the browser fetches only when a flag of that country is drawn. Kurvenschmiede's
   * eight language flags inlined were 112 kB (26.6 kB gzip) of render-blocking CSS —
   * `es.svg` alone 81 kB. Default: every flag inline, as before.
   *
   * `inlineLimit: 0` names every flag by its file, so Vite's `build.assetsInlineLimit`
   * decides alone, as for any `url()` of a stylesheet (Kurvenschmiede's choice: the small
   * flags inline, the large ones files).
   */
  inlineLimit?: number;
}

/** Every flag the kit's currency pickers can draw (`CURRENCY_COUNTRIES`), lower case, once
 *  each — the `countries` of a currency sheet. */
export const CURRENCY_FLAG_COUNTRIES: readonly string[] = Object.freeze(
  [...new Set(Object.values(CURRENCY_COUNTRIES).map((code) => code.toLowerCase()))].sort(),
);

/**
 * The flags an app's languages fly, for its language sheet (0.69, keksdose) — the kit's flag
 * per code, the one its switchers draw (German the Swiss flag, English the UK's), lower case,
 * once each, sorted:
 *
 *     languageFlagCountries(["de-CH", "en", "fr", "it"]) // ["ch", "fr", "gb", "it"]
 *
 * The codes are the app's offered ones; keep them in a module the config can import (the
 * app's `languages.ts` imports the kit's barrel, which Node cannot evaluate here). A code the
 * kit has no catalogue for throws, naming it, so a typo fails the build instead of shipping a
 * sheet without that flag.
 */
export function languageFlagCountries(codes: readonly string[]): string[] {
  const flags: Readonly<Record<string, string>> = LANGUAGE_FLAGS;
  const unknown = codes.filter((code) => !Object.hasOwn(flags, code));
  if (unknown.length > 0) {
    throw new Error(
      `languageFlagCountries: ${unknown.map((code) => JSON.stringify(code)).join(", ")} ` +
        `${unknown.length === 1 ? "is not a kit language" : "are not kit languages"} ` +
        `(${Object.keys(flags).join(", ")})`,
    );
  }
  return [...new Set(codes.map((code) => flags[code]))].sort();
}

// flag-icons' own base rules, verbatim, so the class contract the kit renders (`fi fi-ch`) is
// unchanged. `.fis` (the square variant) is left out: nothing in the kit uses it.
const BASE =
  ".fi{background-size:contain;background-position:50%;background-repeat:no-repeat;" +
  "position:relative;display:inline-block;width:1.333333em;line-height:1em}" +
  '.fi:before{content:" "}';

/** SVG in a quoted attribute or prose, where rewriting `"` to `'` would change it. */
const NESTED_QUOTES = /"[^"']*'[^"]*"|'[^'"]*"[^']*'/;

/**
 * An SVG as a `data:` URI the way Vite writes one when it inlines an SVG asset (its
 * `svgToDataURL`, 8.x): the markup itself, `"` turned to `'` and only `%`, `#`, `<`, `>` and
 * whitespace escaped — not base64, which hides the markup's repetition from gzip and brotli
 * (0.68.1, Kurvenschmiede: base64 cost 0.6–0.8 kB of gzip on its sheet). An SVG with text, a
 * `foreignObject` or nested quotes is base64, as Vite leaves it. The result never holds a `"`,
 * so it sits in `url("…")` as it is.
 */
function svgDataUri(svg: Buffer): string {
  const text = svg.toString();
  if (text.includes("<text") || text.includes("<foreignObject") || NESTED_QUOTES.test(text)) {
    return `data:image/svg+xml;base64,${svg.toString("base64")}`;
  }
  return (
    "data:image/svg+xml," +
    text
      .trim()
      .replaceAll(/>\s+</g, "><")
      .replaceAll('"', "'")
      .replaceAll("%", "%25")
      .replaceAll("#", "%23")
      .replaceAll("<", "%3c")
      .replaceAll(">", "%3e")
      .replaceAll(/\s+/g, "%20")
  );
}

function defaultFlagsDir(root: string): string {
  const require = createRequire(join(resolve(root), "package.json"));
  return join(dirname(require.resolve("flag-icons/package.json")), "flags", "4x3");
}

/**
 * flag-icons stylesheets holding only the flags an app renders (keksdose's
 * `flag-subset-plugin.ts`): its whole sheet inlines every one of 271 flags as a `data:` URI —
 * ~47 kB gzip render-blocking on every visit, `mx.svg` alone 38 kB — where an app draws four
 * language flags at first paint and a currency picker's twenty-six behind a lazy route. Each
 * sheet is a virtual module, so the bytes land in the chunk that imports it:
 *
 *     flagSubset({ sheets: {
 *       "virtual:flags-languages.css": { countries: ["ch", "fr", "gb", "it"], base: true },
 *       "virtual:flags-currencies.css": { countries: CURRENCY_FLAG_COUNTRIES, atLeast: 20 },
 *     } })
 *
 * A country flag-icons has no SVG for fails the build, as does a sheet under `atLeast`. With
 * `inlineLimit`, a flag larger than it is left to Vite as a file of its own.
 */
export function flagSubset(options: FlagSubsetOptions): KitVitePlugin {
  const ids = Object.keys(options.sheets);
  const resolved = (id: string) => `\0${id}`;
  const css = (id: string): string => {
    const sheet = options.sheets[id];
    const countries = [...new Set(sheet.countries.map((code) => code.toLowerCase()))].sort();
    if (countries.length < (sheet.atLeast ?? 1)) {
      throw new Error(
        `flagSubset: ${id} has ${countries.length} countries, fewer than ${sheet.atLeast ?? 1} — ` +
          "shipping it would draw every flag as an empty box.",
      );
    }
    const dir = options.flagsDir ?? defaultFlagsDir(options.root ?? process.cwd());
    const limit = options.inlineLimit ?? Number.POSITIVE_INFINITY;
    const rules = countries.map((code) => {
      const file = join(dir, `${code}.svg`);
      if (!existsSync(file)) throw new Error(`flagSubset: ${id} names "${code}", which flag-icons has no flag for`);
      const bytes = readFileSync(file);
      // The file's absolute path, as Vite's CSS pipeline resolves any url(): in a build an
      // emitted asset (or its own inlining), in dev a /@fs/ URL.
      const url = bytes.length > limit ? JSON.stringify(file.split("\\").join("/")) : `"${svgDataUri(bytes)}"`;
      return `.fi-${code}{background-image:url(${url})}`;
    });
    return `/* generated by @eifi1/ui-kit/vite flagSubset — flag-icons is MIT */\n${sheet.base ? `${BASE}\n` : ""}${rules.join("\n")}\n`;
  };
  return {
    name: "@eifi1/ui-kit:flag-subset",
    resolveId: (id) => (ids.includes(id) ? resolved(id) : null),
    load: (id) => {
      const found = ids.find((candidate) => id === resolved(candidate));
      return found === undefined ? null : css(found);
    },
  };
}

/* ── The vendor chunks ─────────────────────────────────────────────────────────── */

/** The packages {@link kitManualChunks} groups, by chunk. */
export const KIT_VENDOR_CHUNKS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  // `clsx` is named here, not left to whoever imports it first: recharts depends on it, so it
  // was swept into `charts`, and the kit's `cn()` — on every page — then imported one
  // function from there, preloading all of recharts on the landing page and /login
  // (Kurvenschmiede's F77: 433 → 314 kB gzip first wave once moved).
  react: ["react", "react-dom", "scheduler", "react-router", "clsx", "tailwind-merge"],
  charts: ["recharts"],
  katex: ["katex"],
  query: ["@tanstack/*"],
  i18n: ["i18next", "react-i18next", "i18next-browser-languagedetector"],
});

/** The package a module id is in, or `undefined` for the app's own code. */
function packageOf(id: string): string | undefined {
  const at = id.lastIndexOf("node_modules/");
  if (at < 0) return undefined;
  const path = id.slice(at + "node_modules/".length);
  return path.startsWith("@") ? path.split("/").slice(0, 2).join("/") : path.split("/")[0];
}

/**
 * `build.rollupOptions.output.manualChunks` for the kit's apps (Kurvenschmiede's, keksdose's
 * and Staunlabor's, the same groups): React and what every page calls in one chunk, recharts
 * and KaTeX in chunks only the pages that draw with them fetch, TanStack Query and i18next in
 * their own. `extra` adds groups or moves a package (`{ maps: ["maplibre-gl"] }`); a package
 * named nowhere is left to Rollup. A name ending in `/*` is a scope.
 *
 * A group names few packages on purpose: what a named package depends on goes with it.
 * Name a dependency the shell shares with a lazy group into `react` — and keep the group out
 * of the first wave with {@link firstWaveGuard}.
 */
export function kitManualChunks(
  extra: Readonly<Record<string, readonly string[]>> = {},
): (id: string) => string | undefined {
  const groups = { ...KIT_VENDOR_CHUNKS, ...extra };
  const owner = new Map<string, string>();
  const scopes: Array<[string, string]> = [];
  for (const [chunk, packages] of Object.entries(groups)) {
    for (const name of packages) {
      if (name.endsWith("/*")) scopes.push([name.slice(0, -1), chunk]);
      else owner.set(name, chunk);
    }
  }
  return (id) => {
    const pkg = packageOf(id);
    if (pkg === undefined) return undefined;
    return owner.get(pkg) ?? scopes.find(([prefix]) => pkg.startsWith(prefix))?.[1];
  };
}

/* ── The first wave ────────────────────────────────────────────────────────────── */

/** The chunk name of a built file: `assets/charts-Bx3k9aQ1.js` → `charts`. */
function chunkName(url: string): string {
  return basename(url).replace(/-[A-Za-z0-9_-]{8}\.js$/, "");
}

/**
 * The scripts a built `index.html` makes every page fetch first — the entry and its
 * `modulepreload`s — that are chunks only some pages need (`lazyOnly`, by chunk name). `[]`
 * when there are none. Throws when the HTML holds no entry or no preload: a check that finds
 * nothing to check would pass for the wrong reason.
 */
export function firstWaveProblems(html: string, lazyOnly: readonly string[]): string[] {
  const entry = [...html.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+\.js)"/g)].map((m) => m[1]);
  const preloaded = [...html.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*\bhref="([^"]+\.js)"/g)].map((m) => m[1]);
  if (entry.length === 0 || preloaded.length === 0) {
    throw new Error(
      "firstWaveProblems: no entry script or no modulepreload in index.html — has Vite's output changed?",
    );
  }
  return [...entry, ...preloaded].filter((url) => lazyOnly.includes(chunkName(url)));
}

/**
 * Fails the build when every page's first wave loads a chunk only lazy pages need
 * (Kurvenschmiede's `check-first-wave.cjs`, as a plugin). A regression of WHERE bytes are,
 * not how many: the build total does not move, no warning is printed, every test passes —
 * and recharts was evaluated on /login. Default `lazyOnly`: `["charts", "katex"]`, the lazy
 * groups of {@link kitManualChunks}. No sizes, on purpose: a budget fails on every bump.
 */
export function firstWaveGuard(options: { lazyOnly?: readonly string[]; html?: string } = {}): KitVitePlugin {
  const lazyOnly = options.lazyOnly ?? ["charts", "katex"];
  return {
    name: "@eifi1/ui-kit:first-wave",
    enforce: "post",
    writeBundle(output) {
      const file = join(output.dir ?? "dist", options.html ?? "index.html");
      if (!existsSync(file)) return;
      const offending = firstWaveProblems(readFileSync(file, "utf8"), lazyOnly);
      if (offending.length > 0) {
        this.error(
          `every page's first wave loads a chunk only lazy pages need: ${offending.join(", ")}. ` +
            "Something the entry imports lives in it — a dependency the shell shares with that group; " +
            "name it into `react` (kitManualChunks' extra).",
        );
      }
    },
  };
}
