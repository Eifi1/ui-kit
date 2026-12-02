# Adopting `@eifi1/ui-kit` 0.68

ui-kit 0.68 is kit round B and the chosen round-C parts of the inventory of 2026-11-30 (Marcel, 2026-12-01:
"Ja, ganze Runde B"; round C: billing layer 2, the i18n bootstrap, encryption at rest, OpenTelemetry metrics,
the help assistant), released together with server-kit 0.34, which holds the backend half. It carries 0.67.1's
fixes as well (`docs/adopt-0.67.md`, "0.67.1"). Rule (Marcel): a part comes into the kit once a second app is
likely to need it.

## Must change (breaking)

Nothing is removed or renamed.

## Behaviour changes (no edit needed)

- **From 0.67.1** (if you skipped it): `describeApiFailure` keeps an app's own 5xx `detail`, lets the call
  site's `fallback` name a refusal without words, counts only `fetch`'s own network TypeError as offline, and
  asks `appCode` before billing's words; `mockApi` stubs `request(config)`.

## New

### Formulas, motion and drawings (Kurvenschmiede, Staunlabor)

- In the barrel: **`useFrameLoop(running, (dt, now) => …)`** (dt in seconds, at most 0.05; the newest callback
  without restarting the loop), **`RunPauseButton`** (`running`, `onRunningChange`, `iconOnly`) and
  **`RestartButton`**, words in the new namespace `playControls`; **`svgPoint(svg, x, y)`** and
  **`holdTouch(handle)`**.
- **`@eifi1/ui-kit/math`**, a standalone entry with KaTeX as an optional peer (`katex >=0.19`): **`Tex`**,
  **`Equation`** (`tex`, `reads`, `symbols`; namespace `equation`) and **`texNumber(value, { digits |
  significant, locale })`**, which writes French and Hungarian thousands separators as `\,` and `~` — both
  apps' copies made KaTeX warn on every render, the French one in a fallback font. A display formula wider than
  its card scrolls in a ScrollArea.
- Staunlabor: `useFrameLoop` leaves `play.ts` (which keeps `useRunning`, `startsRunning`); `RunPauseButton`
  and `RestartButton` come from the kit — `onToggle={() => setRunning(!x)}` becomes
  `onRunningChange={setRunning}` (~44 files), `label=` becomes `labels={{ restart }}` (8); delete
  `shared/ui/svg-point.ts`, `shared/ui/grab.ts`, `shared/ui/tex.tsx`, `features/experiments/equation.tsx`;
  `texNumber(v, d, loc)` becomes `texNumber(v, { digits: d, locale: loc })` (5 files); move
  `import "katex/dist/katex.min.css"` into a module the formula pages load; drop the catalogue keys
  `experiments.play.run/pause/restart` and `experiments.equation.symbols`.
- Kurvenschmiede: delete `shared/ui/tex.tsx` and its test; the new `texNumber` options in
  `features/dynamics/{solutions,overview-page,lesson-first-order,lesson-laplace,lesson-valve}`; the CSS
  import moves out of `tex.tsx`; `dynamics/chain-animation.tsx` takes `useFrameLoop` and
  `<RunPauseButton iconOnly>`, `corner/corner-motion.tsx` `<RunPauseButton iconOnly>`;
  `dynamics/pole-plane.tsx` `svgPoint`, and `ref={holdTouch}` on the pole instead of `touch-none` on the SVG.

### keksdose's general parts

- **`downloadCsv(filename, rows, locale?)`**, **`toCsv`**, **`csvDialect`** — a CSV Excel opens as a table
  (byte-order mark, the reader's separator and decimal mark, formulas neutralised). keksdose: delete
  `download-csv.ts`.
- **`createDateFormatStore(key)`** → `useDateFormat` (`preference`, `setPreference`) and
  `useDateFormatter(language)`; joins the device reset as an appearance setting and reads the old field `pref`.
  keksdose: `createDateFormatStore("keksdose-date-format")`, `s.pref` → `s.preference`, `setPref` →
  `setPreference` at its ten readers; its own `device-settings.ts` entry goes.
- **`createPresentationModeStore(key, { initial })`** → `usePresentationMode` (`on`, `setOn`, `toggle`) and
  `applyPersistedPresentationMode()`; the `.demo-mode [data-private]` blur ships in `tokens.css`. Not part of
  the device reset. keksdose: `main.tsx` calls `applyPersistedPresentationMode()`, five readers move from
  `privacyMode` to `on`, the `privacyMode` fields leave ui-prefs and the blur rule leaves `app.css`.
- **`useRememberedSearchParams(storageKey, { exclude, storage })`** and **`forgetRememberedSearchParams`** — a
  page looks the way it was left. keksdose: same keys, so nothing a device remembered moves.
- **`useLeaveGuard({ active, dirty, … })`**, **`useUnsavedGuard`**, **`useDirtyReport`**,
  **`warnBeforeUnload`** (namespace `leaveGuard`) — Back, a mouse's side button, a reload or a closed tab asks
  before unsaved edits go; under a non-data router too. It asks with the browser's `confirm`, because by the
  time `popstate` fires the Back has happened and "keep editing" needs its answer in the same task. keksdose:
  delete the three hook files; both pages call `useLeaveGuard({ …, param, openKey: expandedId, onLeave,
  onStay })`.
- **`createUndoJournal({ maxDepth, maxAgeMs, epoch, currentScope, toastId })`** and **`useUndoRedo`**
  (namespace `undoJournal`). keksdose: `shared/undo` shrinks to one `createUndoJournal({ epoch: sessionEpoch,
  currentScope: getActiveBudgetId })`. The kit's German "Redo" is "Wiederholen"; keksdose keeps
  "Wiederherstellen" through the provider's `toast.redo`.
- **`WhatsNewDialog`** (controlled, no storage; namespace `whatsNew`), **`whatsNewNeedsReleases`**,
  **`compareVersions`**, **`releasesSince`**. One change from keksdose: ticking "don't show again" leaves the
  open dialog open until it is dismissed.

### The i18n bootstrap (all four apps)

- In the barrel: **`createAppLanguages({ offered, storageKey, fallback?, legacyKeys? })`** — `resolve`,
  `tagOf`, the menu's `options`, this device's pick (`stored`, `remember`, `forget`; safe when localStorage
  throws), `start({ account, browser })` (device → account → browser → fallback) and `syncHtmlLang`; and
  **`primeUiKitLabels(code, labels)`**.
- **`@eifi1/ui-kit/i18next`**, a standalone entry with i18next (>=25) and react-i18next (>=15) as optional
  peers: **`createI18nextBootstrap({ i18n, languages, bundled?, load?, parts?, namespace?, kitLabels?,
  account?, init? })`** → `init`, `changeLanguage(code, { remember?, i18n? })`, `followAccount`,
  `resetDevice`, `loadWords`, `withWords`, `loadBundle`, and the hooks `useLanguage`, `useLocale`,
  `useKitLabels`, `usePickLanguage({ account, save, isDemo })`. A switch loads the app's catalogue, the page
  parts asked for and the kit's catalogue together; `<html lang>` follows i18next's `languageChanged`; every
  catalogue gets the plural fill; the language joins the device reset.
- Staunlabor: `kit-labels.ts` and `use-locale.ts` go; `languages.ts` is one `createAppLanguages` call;
  `index.ts` the bootstrap (`bundled: deCH`, `load` over its glob, `kitLabels: uiKitLabelsDeCh()`);
  `changeLanguage(code, { remember })` keeps its signature. Its catalogues gain the plural fill they lacked.
- Kurvenschmiede: `kit-labels.ts`, `use-locale.ts` and most of `index.ts` go (the loader maps and the parts
  plugin stay, its page parts go in through `parts`); `changeLanguage(code, { remember, i18n })`,
  `followAccount(locale, { i18n })`, `withWords` keeps its name, `use-choose-language.ts` becomes
  `usePickLanguage`. If the translation review's namespace order matters, keep its 12-line loader.
- keksdose: the LanguageDetector and `i18next-browser-languagedetector` go, as do `kitLabelsFor` and its
  static de-CH/fr/it kit imports (~25 kB each in the entry chunk), the device-language store and pick context,
  `languageCodeFor` and the language's device-setting registration; English gets the kit's English catalogue
  ("12,345", was "12345"). Its flag script reads `country` from `languages.ts` by regex: keep that list, or
  move to `flagSubset`.
- kastlan (after the pause): `switch-language.ts`, most of `language-storage.ts` and `config.ts`; the
  bootstrap on its HTTP backend (no `load`), `legacyKeys: ["i18nextLng"]`.

### `flagSubset({ inlineLimit })` (Kurvenschmiede)

A flag larger than `inlineLimit` bytes is named by its file and Vite emits it as an asset of its own, fetched
only when it is drawn; the rest stay inline. Kurvenschmiede's eight language flags were 112 kB (26.6 kB gzip)
of render-blocking CSS inlined (`es.svg` 81 kB); on a Vite 8 build the sheet with `inlineLimit: 4096` is
1.8 kB. Default unchanged.
