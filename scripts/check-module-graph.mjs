#!/usr/bin/env node
/**
 * The build is only correct if it preserves the module graph. A bundling build would
 * fuse the modules into one chunk and `sideEffects` could no longer let a consumer
 * drop what it does not use — the regression that dragged all ~433KB of recharts into
 * Keksdose's entry chunk. Assert the graph, not a string.
 *
 * Since 0.34 (MOD-6, refactor audit 2026-10) it also guards what that regression costs,
 * rather than only its shape:
 *   - every source module has its own dist/ module (the floor was "more than 50" against
 *     ~400, so a partial bundling would have passed);
 *   - no runtime import cycle among the dist/ modules (there are none; a cycle is where
 *     load order starts to matter, and where a bundler stops splitting cleanly);
 *   - an import-cost budget: Rollup bundles `{ Button }`, `{ Spinner }`, `{ cn }` and the
 *     shell set from dist/, the way an app's build does, and fails above the ceiling; since
 *     0.63 also the accounts client, from its own entry, and since 0.66 a public site's first
 *     load of it (the client, the gate and the route table);
 *   - since 0.72, which label modules' English the shell set carries (SHELL_LABEL_MODULES):
 *     a shell part that reads a whole namespace for a few keys fails here.
 * Which modules may import recharts at all is packaging-contract.test.ts's rule; since 0.68
 * also that `dist/math/tex.js` keeps its own katex import, as the chart keeps recharts'.
 *
 * Run after `npm run build`. Part of `npm run check`, which CI calls as it is.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
// Both come with tsup (Rollup was its declaration bundler; esbuild its compiler).
import { transform } from "esbuild";
import { rollup } from "rollup";
import { closure } from "./lib/imports.mjs";

const fail = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};

const chart = "dist/components/chart.js";
if (!existsSync(chart)) fail(`${chart} is missing — run \`npm run build\` first`);
if (!readFileSync(chart, "utf8").includes('from "recharts"')) {
  fail(`${chart} no longer imports recharts itself — the build bundled it`);
}
// And the map imports none (0.55): it draws itself (treemap.tsx, "The picture"), and recharts
// reaches it only through the chart shell's ResponsiveContainer. Its own import was
// recharts' `<Treemap>` and the chart store behind it: `{ Treemap }` with recharts bundled
// was 269 kB minified (84 kB gzip) at 0.54, and is 30 kB (13 kB gzip) without it.
const treemap = "dist/components/treemap.js";
if (readFileSync(treemap, "utf8").includes('from "recharts"')) {
  fail(`${treemap} imports recharts again — the map draws itself since 0.55`);
}
// KaTeX the same way (0.68): `@eifi1/ui-kit/math`'s typesetter imports it itself, so an app's
// bundler files it into a chunk of its own (`kitManualChunks`' `katex`) and a page that draws
// no formula never loads it. Which modules may import it is packaging-contract.test.ts's rule.
const tex = "dist/math/tex.js";
if (!existsSync(tex) || !readFileSync(tex, "utf8").includes('from "katex"')) {
  fail(`${tex} no longer imports katex itself — the build bundled it`);
}

// One file per source module, not a bundle: a bundling build collapses these. The floor
// is the source tree itself (tests, the test harness and ambient .d.ts excepted).
const sourceModules = (dir, out = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "__tests__" && path !== join("src", "test")) sourceModules(path, out);
    } else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") && !/\.test\./.test(entry.name)) {
      out.push(
        relative("src", path)
          .replace(/\\/g, "/")
          .replace(/\.tsx?$/, ""),
      );
    }
  }
  return out;
};
const sources = sourceModules("src");
const unbuilt = sources.filter((id) => !existsSync(join("dist", `${id}.js`)));
if (unbuilt.length) {
  fail(
    `${unbuilt.length} of ${sources.length} source modules have no dist/ module of their own: ${unbuilt.slice(0, 5).join(", ")}`,
  );
}
const files = sources.length;

// A catalogue is words. An app fetches the reader's language lazily (`loadUiKitLabels`),
// and whatever a catalogue imports comes along in that wave: the English one imported
// 79 components in 0.33 and arrived as ~40 chunks, 99 kB gzip, where the others are one
// (0.34, KS U8). So no catalogue may reach a module outside dist/i18n/ — en.js reaches
// only kit-labels.js, since scripts/flatten-en.mjs makes it one file.
const LOCALES = "dist/i18n/locales";
const staticImports = (file) =>
  [...readFileSync(file, "utf8").matchAll(/(?:\bfrom\s*|\bimport\s+)"(\.{1,2}\/[^"]+)"/g)].map((m) =>
    join(file, "..", m[1]),
  );
const catalogues = readdirSync(LOCALES).filter((name) => name.endsWith(".js"));
if (catalogues.length < 7) fail(`${LOCALES} has ${catalogues.length} catalogues — expected the seven languages`);
for (const name of catalogues) {
  const seen = new Set();
  const walk = (file, chain) => {
    if (seen.has(file)) return;
    seen.add(file);
    if (!file.startsWith("dist/i18n/")) {
      fail(
        `${LOCALES}/${name} reaches ${file} (${chain.join(" → ")}) — a catalogue imports nothing ` +
          "outside i18n/ (`npm run build` flattens en.js; see scripts/flatten-en.mjs)",
      );
    }
    for (const next of staticImports(file)) walk(next, [...chain, next]);
  };
  walk(join(LOCALES, name), [join(LOCALES, name)]);
}

// A service worker bundles `@eifi1/ui-kit/push-worker` (0.46, notifications §10.6 rule 5): its
// closure imports no package (React, a component's dependency) and no component module —
// only the handler's own module, which is dependency-free.
{
  const PUSH_WORKER = "dist/push-worker.js";
  // The one import scanner verify-package's checks use (scripts/lib/imports.mjs; refactor
  // audit 2026-10-30, DUP-13): every form, either quote, relative imports followed. This
  // walk read double quotes only and repeated the rule with its own regex.
  const { files: reached, packages } = closure(PUSH_WORKER);
  if (packages.size) fail(`${PUSH_WORKER} reaches ${[...packages].join(", ")} — a worker entry imports no package`);
  const allowed = new Set([PUSH_WORKER, join("dist", "notifications", "push-worker.js")]);
  const extra = [...reached].filter((file) => !allowed.has(file));
  if (extra.length)
    fail(`${PUSH_WORKER} reaches ${extra.join(", ")} — only notifications/push-worker.js may come with it`);
}

// The i18n bootstrap's i18next half (0.68) stays behind `@eifi1/ui-kit/i18next`, in what the
// build emits as well as in the sources (packaging-contract.test.ts): the barrel's runtime
// closure reaches neither peer, and the entry keeps react-i18next's import — the one package
// it loads; i18next itself is named for types only, gone from the .js.
{
  const I18NEXT_PEERS = ["i18next", "react-i18next"];
  const { packages: fromBarrel } = closure("dist/index.js");
  const leaked = I18NEXT_PEERS.filter((peer) => fromBarrel.has(peer));
  if (leaked.length) fail(`dist/index.js reaches ${leaked.join(", ")} — only @eifi1/ui-kit/i18next may`);
  if (!closure("dist/i18next.js").packages.has("react-i18next")) {
    fail("dist/i18next.js no longer imports react-i18next itself — the build bundled it");
  }
}

// No runtime import cycle among the modules: static imports only, since a type import is
// gone from the .js and a dynamic `import()` runs after its importer has loaded. The pay
// page and the bin are bundles of their own.
const jsModules = (dir, out = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (path !== join("dist", "pay") && path !== join("dist", "bin")) jsModules(path, out);
    } else if (entry.name.endsWith(".js")) out.push(path);
  }
  return out;
};
const graph = new Map(jsModules("dist").map((file) => [file, staticImports(file)]));
const visiting = new Set();
const done = new Set();
const cycleFrom = (file, chain) => {
  if (visiting.has(file)) return [...chain.slice(chain.indexOf(file)), file];
  if (done.has(file)) return null;
  visiting.add(file);
  for (const next of graph.get(file) ?? []) {
    const cycle = cycleFrom(next, [...chain, file]);
    if (cycle) return cycle;
  }
  visiting.delete(file);
  done.add(file);
  return null;
};
for (const file of graph.keys()) {
  const cycle = cycleFrom(file, []);
  if (cycle) fail(`runtime import cycle: ${cycle.join(" → ")}`);
}

// What an import costs, measured as an app's build sees the package: Rollup over dist/,
// every module free of side effects (package.json `sideEffects`), packages external, so
// the number is the kit's own code, minified. The cost is what an app's first load
// carries: chunks a dynamic `import()` splits off (the feedback dialog, the palette, the
// tour's overlay) load when first used and are not counted.
//
// The ceilings are a RATCHET, not a budget with headroom: each sits just above the last
// measured size, so any growth fails here and is either taken back or meant — and a meant
// one raises the ceiling in the same commit, with a line below saying what grew and why.
//
// The shell set is what the apps mount at once (re-seeded 0.52 from their `src/app/` and
// `main.tsx`; refactor audit 2026-10-30, MOD-4): the names all three import there, plus
// `TourProvider`, which all three mount above their routes from a feature module, and the
// top bar's names only some of them mount (`TopBarActionMenu`, `useFeedbackSubmit`,
// `UiKitProvider`, `CompanySwitcher`, `LanguageMenu`). Until 0.52 it was the top bar's 2026-10 imports: half of
// what the apps load, `RoleSwitcher` (no app imports it) in, the providers and chrome out.
const SHELL_SET = [
  // All three apps.
  "AppShell",
  "TopBar",
  "TopBarBrand",
  "TopBarActions",
  "ThemeToggle",
  "FeedbackMenu",
  "AccountMenuLanguage",
  "AccountRoleChip",
  "UserAvatar",
  "SyncStatusIndicator",
  "LegalLinks",
  "ErrorBoundary",
  "LoadingState",
  "NotFoundPage",
  "Toaster",
  "adminWaitingCount",
  "applyPersistedTheme",
  "formatPersonName",
  "TourProvider",
  // Some of them.
  "TopBarActionMenu",
  "useFeedbackSubmit",
  "UiKitProvider",
  "CompanySwitcher",
  "LanguageMenu",
];
// The label modules whose English the shell set may carry (refactor audit 2026-12-08, I18N-3):
// each part's own namespace, and the few keys of another's it shows, picked into a module of
// their own. Until 0.72 `LegalLinks` read the whole `legal` namespace for its name and five
// links, and `SyncStatusIndicator` all of `billing` for `waitingChanges`: 14.6 kB of the
// set's 21.9 kB of words (legal-labels.js 9,173 B, billing-labels.js 5,392 B rendered at
// 0.71). New legal words raised the ceiling in 0.58, 0.59 and twice in 0.63, while the
// comments below put raises down to registering a namespace in i18n/defaults.ts, which is
// not in the set and costs it nothing.
const SHELL_LABEL_MODULES = [
  "auth/not-found-page-labels.js",
  "billing/billing-waiting-labels.js",
  "components/copy-button-labels.js",
  "components/dialog-frame-labels.js",
  "components/error-boundary-labels.js",
  "components/field-suggestion-labels.js",
  "components/legal-links-labels.js",
  "components/popover-labels.js",
  "components/toast-labels.js",
  "feedback/feedback-labels.js",
  "feedback/feedback-menu-labels.js",
  // The provider: its context and hooks, no `DEFAULT_*` since 0.34 (english-catalogue-graph).
  "i18n/kit-labels.js",
  "i18n/shared-labels.js",
  "shell/app-shell-labels.js",
  "shell/company-switcher-labels.js",
  "shell/top-bar-parts-labels.js",
  "tour/tour-labels.js",
];
// Measured 2026-10-12, minified (gzip), after MOD-4 (round 0.34 Wave 3: the 25 module-scope
// `forwardRef(...)` calls and 23 `X.displayName = …` lines became ref-as-prop function
// components): Button 20,308 (7,364), Spinner 4,363 (1,688), cn 171 (151), the shell set
// 121,184 (40,045). Before it: Button 32,536 (11,340), Spinner 28,387 (10,051) — Spinner
// kept Input, Select, Textarea, IconButton and Tooltip alive through ui.tsx's two side
// effects — and the shell set 125,393 (41,602). A forwardRef or a displayName line at
// module scope brings that back: it is a call Rollup must keep, with all it references.
//
// Re-measured 2026-10-12 after MOD-2 (ui.tsx split into one module per control, ui.tsx a
// re-export shim): Button 18,010 (6,821), Spinner 1,562 (864), cn 171 (151), the shell set
// 121,177 (39,961). Spinner and Button fell because ui.tsx's module-scope `cn(…)` class
// constants (BUTTON_BASE, ICON_BUTTON_BASE, FIELD_TRIGGER, the floating label's, the
// textarea strip's) are calls Rollup keeps whenever their module is in at all; now each
// rides only with its own control. The shell set barely moved: it does use Button,
// IconButton, Input, Select and Textarea (the feedback dialog), and Tabs had already
// stopped riding in with Button at MOD-4.
//
// Re-measured 2026-10-12 after MOD-1 (useFeedbackSubmit's dialog loaded by a literal
// `import()` of feedback/feedback-submit-dialog.js on its first open; the menu's one
// constant from a vocabulary module instead of the inbox; the attachment defaults in
// feedback-record): the shell set 73,888 (26,020) at once, from 121,177 (39,961) — 47 kB
// minified, 14 kB gzip off every app's entry chunk. The dialog's own chunk is ~49 kB
// (16 kB gzip). Anything the top bar imports that USES the dialog, the attachment field
// or the context box statically puts it back over this ceiling.
const BUDGETS = [
  // 19,922 B in 0.66: Button's LockedReason rides Tooltip, which gained `keepFrame` so a lock
  // flip no longer remounts the locked control (INP-4, refactor audit 2026-11-22) — meant growth.
  // 20,965 B later in 0.66: `useLockFocusHandover` (with focusQuietly) hands a focused Button's
  // focus to its new self when its lock flips (0.66 browser probe) — meant growth.
  // 21,260 B (8,000 gzip) in 0.72: the same hand-over serves Checkbox, Switch, ListItem,
  // ToggleGroup, SwatchPicker, DangerConfirm and InlineEditField now (FLD-1, refactor audit
  // 2026-12-08), +60 B — meant growth. 21,564 B (8,135 gzip) in 0.73: `cn` registers the
  // corporate design's roles with tailwind-merge, and a button's classes name them
  // (docs/corporate-design.md), +300 B — meant growth.
  { label: "{ Button }", names: ["Button"], max: 21_800 },
  // 1,721 B in 0.48: the common labels Spinner reads gained showMore / showLess (AlertBanner
  // clampMobile, keksdose dev #611) — meant growth. 1,950 B in 0.73: `cn`, which it imports,
  // registers the corporate design's roles with tailwind-merge (docs/corporate-design.md),
  // +190 B — meant growth.
  { label: "{ Spinner }", names: ["Spinner"], max: 2_000 },
  // 247 B since 0.34 (DOC-7): cn registers `ring-focus` / `outline-focus` as widths with
  // tailwind-merge (the merger itself is a dependency, outside this count). 476 B in 0.73:
  // the corporate design's roles too — corners, shadows, a control's padding, a button's
  // weight, the capitals (docs/corporate-design.md) — meant growth.
  { label: "{ cn }", names: ["cn"], max: 500 },
  // 81,343 B in 0.48: the top-bar menu triggers name themselves in the kit's Tooltip
  // (keksdose dev #610) — meant growth. 84,949 B in 0.49: AppShell's phone tab bar
  // (KIT-6: mobileMaxItems, mobilePriority, the parent sheet), hideWhenOverlay (KIT-11),
  // LanguageMenu's flag+code trigger (KIT-10) and the status tones (KIT-8) — meant growth.
  // 86,317 B in 0.51.4: TopBarActionMenu's `columns` (DevMenu, keksdose dev #640) and
  // LegalLinks' optional Security / Accessibility links — meant growth. 86,942 B in
  // 0.51.7: Modal's `busy` and useOverlayHistory's `held` put-back (refactor audit
  // 2026-10-30, DUP-3) — meant growth.
  //
  // 0.52 re-seeded the set from what the apps mount (MOD-4: 24 names, the providers and
  // TourProvider among them; the old 12 measured about half of a first load), so the figures
  // above are a different measure. 154,030 B (52,928 gzip) at 0.52, with the tour's overlay
  // already split off (MOD-1). From here a ratchet: raised only for meant growth, lowered in
  // the commit that shrinks it.
  // 155,155 B (53,319 gzip) after the 0.52 code review's fixes: lazyWithFallback (the
  // feedback dialog's and the palette's failed chunk no longer takes the shell down), the
  // tour's chunk-failure and Escape-while-loading paths, the hotkey fixes — meant growth.
  // 155,656 B (53,533 gzip) in 0.55, from 155,365 (53,381) at 0.54: Modal's
  // `onDismissRefused` and useOverlayHistory's `onRefused`, which tell the app which
  // dismissal `busy` or `held` refused (0.54 follow-up, keksdose recovery-code-pane) —
  // meant growth.
  // 155,999 B (53,642 gzip) with AppShell's `pageFallback`, the Suspense round the content
  // area (0.55, keksdose 2026-10-27) — meant growth, +58 B. Measured from 155,941 (53,636)
  // at 6421f1d, the feat/0.55.0 tip it was built on, already over the 155,700 above.
  // 157,399 B (54,031 gzip) in 0.55 with Button's and IconButton's `refused` (useRefusal
  // and the refused look; 0.52 code review 2026-10-31, held to 0.55): 167 B over the
  // 157,232 (53,976) the branch measured before it, at b330f09 — meant growth. That
  // figure was over 155,700 already, from the round's commits since the line above, none
  // of which raised the ceiling: 6421f1d (SubscriptionStanding, UsageMeter) took the set
  // from 155,666 (53,540) to 155,941 (53,636), and the commits after it to 157,232.
  // { Button } is 19,454 B with `refused`, from 19,243, under its own.
  // 158,632 B (54,513 gzip) with the one focus-restore rule (lib/focus-left `returnFocus`;
  // 0.52 code review 2026-10-31, held to 0.55): every trap now reads the stops around its
  // opener as it engages and gives a gone opener's focus to them, so tabStopsAround,
  // focusFirst and focusIsLost ride with useFocusTrap, and the shell's overlays read the
  // rule — meant growth, 1,233 B.
  // 158,735 B (55,179 gzip) in 0.55.1: a refused or pending Button / IconButton stops its
  // click from reaching a clickable row, as a natively disabled one never did
  // (Kurvenschmiede's 0.55 adoption) — meant growth, 35 B.
  // 160,053 B (55,542 gzip) in 0.58: Tooltip's `block` and the buttons' `wrapperClassName`
  // (keksdose dev #649, the top bar's buttons stand in a tooltip), the band's IconButton size
  // context in button-look, the reason frames' `data-lock-frame` (FormActions' phone stack)
  // and the legal labels' new words (the terms' commercial `changes`, `acceptWithAge`, the
  // change notice) — meant growth, 1,303 B (363 gzip) over 0.57's 158,750.
  // 160,538 B (55,686 gzip) in 0.59: the leading slot's full-size targets (ListItem's
  // `data-slot` marks and the hit areas, Checkbox's box passing a tap to its input; #497),
  // the dialog footers' FormActions rule (footer-row, #496), BulkActionBar's `clearDisabled`
  // and the privacy policy's new browser-storage words — meant growth, 485 B (144 gzip).
  // 161,134 B (55,910 gzip) in 0.60: the feedback dialog's page reduction (feedback-page.ts,
  // which useFeedbackSubmit in the top bar now imports so the dialog names the page without
  // what the person typed; keksdose legal audit G-10) and AppShell's `mobileSubNavPlacement`
  // (the page row's second place, kastlan #22) — meant growth, 596 B (224 gzip).
  // 161,558 B (56,068 gzip) in 0.61: the page reduction's shared query step (feedback-page.ts,
  // which the top bar's dialog reads) — meant growth, 424 B (158 gzip). This line also named
  // the new `swipeSetting` words, "registered in i18n/defaults.ts beside every namespace", but
  // defaults.ts is not in the set and neither is a swipe-setting module: registering a
  // namespace costs the set 0 B (refactor audit 2026-12-08, I18N-3).
  // 161,677 B (56,117 gzip) in 0.62: AppShell's measured top row (`--app-subnav-h`) — meant
  // growth, 119 B (49 gzip). Not the shared-computer words this line also named: registered in
  // i18n/defaults.ts only, they are not in the set (I18N-3).
  // 162,003 B (56,301 gzip) in 0.63: the external links' `referrer` (TextLink, Button,
  // IconButton, ListItem, AppShell's footer links; 81 B, 58 gzip, at 161,758) and the
  // imprint's `credits` section's English (245 B, 126 gzip) — meant growth.
  // And the privacy page's sign-in line (`standardEntries.session`, auth §12.9) — meant growth,
  // 211 B: 162,214 B (56,362 gzip) with both. Both sets of words came in with `LegalLinks`,
  // which read the whole `legal` namespace until 0.72, not with their registration (I18N-3).
  // 164,759 B (57,277 gzip) in 0.66, +2.4 kB: Tooltip's `keepFrame` (INP-4), the focus-return
  // and submit-chord helpers (INP-1/3, DUP-7). Measured as a whole, not split per item. Not the
  // English of the two new namespaces, `attach` and `topBarNav`, as this line said: the
  // provider imports only their types, and neither is in the set (I18N-3). TopBar itself
  // imports none of TopBarNav.
  // 166,388 B (57,800 gzip) later in 0.66, +1.6 kB: the focus hand-over at a lock flip
  // (LockFrame's first lock, useLockFocusHandover in Button/IconButton/Chip) and HoverMenu's
  // tap guard, both found by the 0.66 browser probe.
  // 169,026 B (58,533 gzip) in 0.70, +2.6 kB: AppShell's sidebar is SideNav now, with the
  // `md`/`lg` class sets, the entries' `count`, and nav-match (a query in `to`, `isActive`,
  // NavTargetLink) under every link of both navs; three English words for the drawer join the
  // `appShell` namespace. NavDrawer itself stays out (measured: not in the shell set).
  // 170,099 B (58,877 gzip) in 0.71, +1.1 kB: the sidebar flyout's keyboard way in
  // (Kurvenschmiede's 0.70 shots: the menu-button keys, focus back to the entry, `aria-expanded`).
  // 158,580 B (54,419 gzip) in 0.72, −11.5 kB (−4.5 kB gzip): LegalLinks and
  // SyncStatusIndicator take only the words they show, where they took every legal page's
  // English and all of billing's (refactor audit 2026-12-08, I18N-3); the label modules the
  // set may carry are SHELL_LABEL_MODULES above. Lowered from 171,000.
  // 159,206 B (54,631 gzip) with the rest of 0.72 merged, +626 B: the focus kept through a lock
  // in the shell's switches and list rows (FLD-1) and the typed comboboxes' one core (CBX-6) —
  // meant growth. Still 10.9 kB under 0.71.
  { label: "the shell set", names: SHELL_SET, max: 160_000, labelModules: SHELL_LABEL_MODULES },
  // 0.63 (auth §12.9): what `@eifi1/ui-kit/accounts`' session costs an app, which creates the
  // client at once beside its axios instance — the kit's code only, zustand outside the count.
  // 12,115 B (4,702 gzip): the client 9.1 kB, the session refresh's flight 6.7 kB, the store
  // 2.7 kB, `dropPushSubscription` 1.5 kB and the storage guard 1.4 kB (Rollup's rendered
  // lengths, before minifying). No component: `isSharedComputer` comes without its checkbox,
  // `NEXT_PARAM` without the routing components.
  // 16,287 B (6,031 gzip) with the round's second part: `client.api`, every route typed (2.7 kB
  // rendered), and the passkey sign-in's ceremony, converting WebAuthn's JSON itself instead of
  // a library (2.6 kB) — meant growth, 4,172 B. The hooks, pages and sections are not in it:
  // an app imports them where it draws them.
  // 17,390 B (6,343 gzip) with 0.64's admin routes on `client.api` (server-kit 0.30–0.31's
  // user_admin_router: the roster and its actions, the log, the counts, the mail; about 0.9 kB)
  // and the sign-out's `notice` — meant growth, 1,103 B. The admin's hooks and sections are not
  // in it either.
  // 17,636 B (6,406 gzip) with the review's three routes (server-kit 0.31's
  // translation_review_router), 246 B; the review page and its hook are not in it.
  // 17,669 B (6,413 gzip) with server-kit 0.32's second factor: `verifyCode`, the sign-in's
  // code step, and `twoFactorSetup` / `enableTwoFactor` / `disableTwoFactor` on `client.api` —
  // meant growth, 279 B. Its section and hook are not in it.
  // 18,430 B (6,700 gzip) with keksdose's KG-9 and KG-10: `onPassword` at the four places a
  // password reaches the server, and `pageMode: "per-page"` — the page's mode read at load, a
  // sign-in handed to a fresh page through the tab, `afterSignIn` — meant growth, 761 B.
  // Both together at the merge: 18.7 kB minified (6.8 kB gzip), ceiling 18,800.
  // 18,919 B (6,834 gzip) with server-kit 0.32's backup codes and the admin's reset on
  // `client.api` (`twoFactorStatus`, `renewBackupCodes`, `resetTwoFactor`) — meant growth.
  // 0.67 (kit round A, A12): 19,656 B (7,119 gzip) with the session renewed ahead — the JWT's
  // `exp` read and the request waiting for the flight, so a burst after a pause is not sent
  // twice (keksdose's production, 11 of 15 requests 401) — meant growth, ~740 B; ceiling 20,000.
  {
    label: "{ createAccountsClient }",
    entry: "dist/accounts.js",
    names: ["createAccountsClient", "accountStorageEntries"],
    max: 20_000,
  },
  // 0.66 (refactor audit 2026-11-22, MOD-1): what a public site with `/accounts` loads at once,
  // Staunlabor's shape — the client, the provider, the session gate and the route table, built
  // at module scope in its entry chunk. The shell set above cannot see it (Staunlabor mounts no
  // AppShell). At 0.65.1 the route table imported every signed-out page, 134,789 B (46,606
  // gzip); with the pages in their own chunk behind `lazyWithFallback` and the shared-computer
  // store apart from its checkbox, 29,035 B (10,733 gzip): the client and its refresh, the
  // builders, LoadingState and the chunk-failure stand-in. Measured with this script's Rollup
  // step over a copy of the 0.65.1 dist/ with the changed modules transpiled by esbuild in
  // place, not over a build; the ceiling is that figure with about 10 % headroom, to be
  // tightened at the first measure of a real build.
  {
    label: "the public-site set",
    entry: "dist/accounts.js",
    names: ["accountRouteElements", "RequireSession", "AccountsProvider", "createAccountsClient"],
    max: 32_000,
  },
];
const ENTRY = "\0import-cost";
async function importCost(names, entry = "dist/index.js") {
  const source = `export { ${names.join(", ")} } from ${JSON.stringify(resolve(entry))};`;
  const bundle = await rollup({
    input: ENTRY,
    plugins: [
      {
        name: "import-cost",
        resolveId: (id) => (id === ENTRY ? id : null),
        load: (id) => (id === ENTRY ? source : null),
      },
    ],
    external: (id) => id !== ENTRY && !id.startsWith(".") && !isAbsolute(id),
    treeshake: { moduleSideEffects: false },
    // The per-module "use client" banners, which Rollup reports as it drops them.
    onwarn: () => {},
  });
  const { output } = await bundle.generate({ format: "es" });
  await bundle.close();
  // What loads at once: the entry chunk and every chunk it imports statically. A literal
  // `import()` (the feedback dialog since MOD-1) is a chunk of its own, loaded on first
  // use, and not counted. Once there is one, Rollup also moves the entry's code into a
  // shared chunk and leaves the entry a facade of re-exports, so the entry alone would
  // measure a few hundred bytes. Each chunk is minified and gzipped on its own, as served.
  const chunks = new Map(output.filter((file) => file.type === "chunk").map((chunk) => [chunk.fileName, chunk]));
  const eager = new Set();
  const load = (name) => {
    if (eager.has(name)) return;
    eager.add(name);
    for (const next of chunks.get(name).imports) if (chunks.has(next)) load(next);
  };
  load(output.find((file) => file.type === "chunk" && file.isEntry).fileName);
  let min = 0;
  let gzip = 0;
  const packages = new Set();
  // The kit's modules that render into what loads at once, relative to dist/ (I18N-3).
  const modules = [];
  for (const name of eager) {
    const chunk = chunks.get(name);
    const code = (await transform(chunk.code, { minify: true, loader: "js" })).code;
    min += Buffer.byteLength(code);
    gzip += gzipSync(code).length;
    for (const id of chunk.imports) if (!chunks.has(id)) packages.add(id);
    for (const [id, { renderedLength }] of Object.entries(chunk.modules)) {
      if (renderedLength > 0 && isAbsolute(id)) modules.push(relative(resolve("dist"), id).replaceAll("\\", "/"));
    }
  }
  return { min, gzip, packages: [...packages], modules };
}
const size = (bytes) => (bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} kB`);
const costs = [];
for (const { label, names, max, entry, labelModules } of BUDGETS) {
  const { min, gzip, packages, modules } = await importCost(names, entry);
  const strayWords = labelModules ? modules.filter((id) => /-labels\.js$/.test(id) && !labelModules.includes(id)) : [];
  if (strayWords.length) {
    fail(
      `${label} carries the English of ${strayWords.join(", ")}: a shell part reads a namespace it does not ` +
        "show — pick the keys it shows into a *-labels.ts of their own (src/i18n/label-pick.ts), or, for a " +
        "part's own namespace, add the module to SHELL_LABEL_MODULES in scripts/check-module-graph.mjs.",
    );
  }
  if (packages.includes("recharts"))
    fail(`${label} reaches recharts — only the chart kit may (packaging-contract.test.ts)`);
  if (packages.includes("katex"))
    fail(`${label} reaches katex — only @eifi1/ui-kit/math may (packaging-contract.test.ts)`);
  if (min > max) {
    fail(
      `${label} costs ${min} B minified (${gzip} B gzip), over its ceiling of ${max} B. Something it ` +
        "imports now drags in more of the kit; if the growth is meant, raise the ceiling in scripts/check-module-graph.mjs.",
    );
  }
  costs.push(`${label} ${size(min)} (gzip ${size(gzip)}; ceiling ${size(max)})`);
}

console.log(
  `✓ module graph preserved: ${files} modules, no import cycle, chart keeps its own recharts import (the map none), math its katex, ` +
    `${catalogues.length} catalogues reach nothing outside i18n/\n  import cost, minified: ${costs.join(" · ")}`,
);
