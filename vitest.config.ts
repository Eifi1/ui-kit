import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { SHOWCASE_ALIAS } from "./showcase/alias.ts";

/**
 * The first test harness this package has ever had (refactor plan 2026-08-24, U-1).
 *
 * 62 modules and ~12,600 lines, consumed by three applications, were defended by
 * `tsc --noEmit` alone. The consumers' suites do exercise this code, but only
 * through rendered pages: they assert what a screen shows, so they cannot fail for
 * a pure helper returning the wrong string unless some screen happens to render it.
 * U-2 — a money field reading its own output back as arithmetic — is exactly that
 * shape, and a five-line test would have caught it the day it was written.
 *
 * Deliberately a copy of the lead consumer's config rather than a new dialect, so a
 * test can move between the two repositories unchanged.
 */
// The suite's timezone, set on THIS process before any worker starts. Under
// `vmThreads` the workers are threads of this process and share its timezone, and
// `test.env.TZ` (which reached each forked worker before) no longer moves it: CI's UTC
// runner then failed the local-day test that a Berlin laptop passed. See `env` below.
process.env.TZ = "Europe/Berlin";

// The suite's language is the runner's: components without a locale format in Node's
// default one, and the expected figures are English (59 tests failed on a German
// desktop, 2027-01-01). Unlike TZ, Node reads it once at start, so setting it here is
// too late: the npm scripts and scripts/check.mjs start vitest with LC_ALL=C.UTF-8,
// which is what CI's runner has. A bare `npx vitest` only gets this hint.
const language = new Intl.NumberFormat().resolvedOptions().locale;
if (!language.startsWith("en")) {
  console.warn(`vitest: Node's language is ${language}, the suite expects English. Use \`npm test -- <files>\`.`);
}

export default defineConfig({
  plugins: [react()],
  // Vitest does NOT read showcase/vite.config.ts, so the alias has to be repeated
  // here from the one shared definition. Without it the showcase render test would
  // resolve `@eifi1/ui-kit` to the published package in node_modules — i.e. test a
  // different build of the kit than the page it is testing.
  resolve: { alias: SHOWCASE_ALIAS },
  test: {
    // 20s, not vitest's 5s. `npm run check` is a BLOCKING pre-push gate and runs the
    // suite with coverage instrumentation, every file in parallel: there the keyboard
    // walks (data-table sorting, measured-grid, mini-calendar) took just over 5s on a
    // developer machine and failed a push that was fine. A real hang still fails.
    testTimeout: 20_000,
    globals: true,
    environment: "jsdom",
    // Pin the suite's timezone, for the same reason Keksdose does: since dev#471
    // `lib/dates.ts` answers with the LOCAL calendar day, and a test that pins that
    // is only meaningful somewhere that is not UTC — on a UTC runner the old (broken)
    // UTC implementation and the current one agree, so the regression test would pass
    // against the bug.
    env: { TZ: "Europe/Berlin" },
    clearMocks: true,
    // A stray `it.only` fails here too, not only in CI. vitest's default is `!isCI`: the
    // one runner setting where CI blocked and `npm run check` passed, skipping the rest
    // of the file in silence (refactor audit 2026-10-30, TST-6).
    allowOnly: false,
    // Each test file runs in its own VM context inside a reused worker thread
    // (`vmThreads`), not in a fresh worker with a fresh jsdom. Measured 2026-09-27 on
    // the whole suite: 181s with the default pool, 69s with this one — two fifths of
    // the old time was creating environments. Each file still gets its own context, so
    // the suite's global stubs (matchMedia, ResizeObserver, <html dir>, localStorage)
    // still cannot leak between files; turning isolation off instead (55s) did leak
    // them, and 1–21 tests failed depending on the order.
    //
    // Its one caveat that bit here: jsdom's `window.location` cannot be redefined in a
    // VM context, so a test stubs `documentNavigation` (lib/document-navigation.ts)
    // instead of `location`. The other known caveat, a worker's memory growing, DID
    // show up once the suite grew: see `vmMemoryLimit`.
    pool: "vmThreads",
    // A worker is recycled once it grows past 600 MB. It was a fifth of the machine's
    // memory (0.2): with one worker per core that let 8 workers grow to 3 GB EACH, and
    // on a 15 GB machine the coverage run of the pre-push check was killed by the
    // system twice on 2026-10-05 (0.28.1). Measured that day, coverage on, 377 files:
    //   default workers, 1 GB   174 s  8.5 GB peak
    //   6 workers,       1 GB   170 s  7.5 GB
    //   4 workers,     1.5 GB   203 s  7.1 GB
    //   6 workers,     600 MB   169 s  4.7 GB
    //   default workers, 600 MB 160 s  5.1 GB   ← this
    // Recycling more often costs no time here: a fresh worker is cheaper than one that
    // carries a grown heap. (The check took 221 s before, when it survived.)
    vmMemoryLimit: "600MB",
    // Vitest's per-file isolation hints ("jsdom was created N times …") no longer
    // apply; kept off so a standing hint does not come back. The import and transform
    // diagnostics stay on, so a NEW slow spot still shows.
    experimental: { diagnostics: { environment: false, isolate: false } },
    // Vitest stubs every stylesheet with an EMPTY STRING by default, and it does so
    // by file extension — `tokens.css?raw` is stubbed too, so a test that reads the
    // token sheet as text gets "" and happily reports no drift. Narrowed to the one
    // file rather than `css: true`: the showcase's stylesheet pulls in Tailwind, and
    // processing it in every test run would cost seconds per file to produce CSS no
    // assertion reads. See theme/__tests__/tokens-css-mirror.test.ts.
    css: { include: [/tokens\.css/] },
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}", "showcase/src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", "dist"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      // What a coverage number here is FOR: this package is consumed as source by
      // three applications, so an untested module is not "untested code" — it is a
      // module three products depend on that nothing in this repository renders.
      // Only the shipped modules count. Tests measuring themselves is circular, the
      // showcase is a demo harness rather than product code, and `src/test` is the
      // harness itself.
      //
      // The pay page ships too (`dist/pay/`, the `eifi1-pay-page` bin; all three apps
      // deploy it), so `pay.ts` and `cli.ts` count (refactor audit 2026-10-30, TST-4).
      // Its two entries do not: each is one call that runs on import, so no test can
      // load it; tsconfig.json type-checks them and check:package runs the bin.
      include: ["src/**/*.{ts,tsx}", "pay-page/**/*.ts", "npm-audit/**/*.ts", "tooling/**/*.ts"],
      exclude: ["src/test/**", "**/__tests__/**", "showcase/**", "pay-page/main.ts", "pay-page/bin.ts"],
      /**
       * A RATCHET, not a target. Measured on 0.33.1's whole-suite run (its
       * coverage/lcov.info and HTML summary, 320 files): lines 96.65%, statements
       * 94.84%, functions 95.71%, branches 91.48%. Each floor is that figure less 1pp,
       * rounded down, which is enough room for an ordinary refactor and not enough to
       * lose a suite.
       *
       * Deliberately not a round number: a threshold the suite fails on the day it
       * lands is deleted the week after, and the number is then worse than none — it
       * taught everyone that this check is noise. Raise these when the real figure
       * rises, in the same commit that earns it, exactly like
       * `scripts/check-token-discipline.mjs`'s BUDGET.
       *
       * They sat at 76/73/67/66 from 0.5.0 (2026-09-22) to 0.34, ~20pp under the real
       * figures, so the suite could lose a fifth of its coverage and stay green
       * (refactor audit 2026-10, TST-4). Raised in 0.34 with the tests for the
       * modules the old remainder listed first: theme-store and the DataTable filter
       * popover (TST-12).
       *
       * Raised in 0.52 (refactor audit 2026-10-30, TST-5: the floors had not moved since
       * 0.34, so 2–2.7pp of slack let ~550 lines lose their tests unnoticed). Measured on
       * 0.52's whole-suite run (coverage/lcov-report, 717 files): lines 97.88%, statements
       * 96.04%, functions 97.15%, branches 92.29%; the same rule, less 1pp rounded down.
       */
      thresholds: { lines: 96, statements: 95, functions: 96, branches: 91 },
    },
  },
});
