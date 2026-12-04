# Adopting `@eifi1/ui-kit` 0.67

ui-kit 0.67 is kit round A of the inventory of 2026-11-30 (`vorschlag.md`, Marcel: "Gehe alle an"): the
parts that two or more apps had built for themselves move into the kit, together with server-kit 0.33's
backend half. Rule (Marcel): a part comes into the kit once a second app is likely to need it.

## Must change (breaking)

The 0.66 deprecations are removed (`docs/adopt-0.66.md`, "Deprecated"). Searched in keksdose,
Kurvenschmiede, Staunlabor and kastlan on 2026-12-01: none reads one (keksdose names
`releaseThisDevicePush` in a comment only; kastlan's `useAdminActions` is its own hook). The search saw the
pushed branches only: Kurvenschmiede's unpushed `refactor/kit-reuse` reads `focusIsLost` in
`features/setpoint/segment-list.tsx`, and its adoption replaced it with three lines beside the windowed list's
focus follow (`document.activeElement` is the body or gone). Search your unpushed branches too.

- **`ConsentAgainNotice`** is gone, with `DEFAULT_CONSENT_AGAIN_LABELS`, `ConsentAgainNoticeProps`,
  `ConsentAgainCardProps`, `ConsentAgainBannerProps`, `ConsentAgainLabels` and `UiKitLabels`' `consentAgain`
  namespace: no app asks a consent again (keksdose's price pool since 2026-11-08). An app's own labels that
  still carry a `consentAgain` key: drop it (it no longer type-checks).
- `SortStrip`'s `onPick` → `onChange`, which is now required.
- `useAdminActions` (`/accounts`) → `useAdminActionLog`.
- `releaseThisDevicePush` → `dropPushSubscription`, the same call that never rejects.
- Off the surface: `FEEDBACK_SWIPE_ACTIONS` and `TRANSLATION_REVIEW_SWIPE_ACTIONS` (the swipe settings are
  `createSwipeSettingsStore` with `FEEDBACK_SWIPE_SURFACE` / `TRANSLATION_REVIEW_SWIPE_SURFACE`), and
  `isQuietFocus`, `focusIsLost`, `focusFirst`, `returnFocus`, `FocusReturn` (a row leaving a list:
  `useRowLeaves`).

## Behaviour changes (no edit needed)

- **The attachment field's picker is the sheet** (planned in 0.66): `FeedbackAttachmentField`,
  `FeedbackDialog`, the kit's feedback submit and pages, `FeedbackNoteEditor` and the reply composer show one
  **Add attachment** trigger — a sheet of tiles on a phone (Camera · Photos · Files · Screenshot), a menu on a
  desktop — where the add and capture buttons stood. `picker="buttons"` keeps the two (on the note editor's
  and the composer's `attachment` config too). An app test that clicked **Capture screenshot** opens **Add
  attachment** and picks **Screenshot** now. keksdose's support chat (`features/support/support-attachments.tsx`,
  `refs` mode, no `picker`) turns into the sheet with it: its test, or `picker="buttons"` to keep the quiet
  ghost button beside Send.
  A test that uploaded through the first `input[type=file]` in the field now reaches **Photos**
  (`accept="image/*"`), the sheet's first input (Kurvenschmiede's adoption): pick the input by its name or
  accept, or use `picker="buttons"` in that test.

- **The session is renewed ahead** (A12). `createSessionRefresh` — and so `@eifi1/ui-kit/accounts`' client —
  renews an access token that runs out within a minute BEFORE the request goes out, and the rest of a burst
  waits for that one renewal. keksdose's production showed the cost of renewing only on a 401 (2026-11-30):
  after a pause, the page's whole burst went out with the expired token, 11 of 15 requests answered 401 and
  went again, and a cold server instance took the burst twice. The expiry is the JWT's `exp`, which every
  app's access token carries; `expiresAt` reads another token, `renewAheadMs` sets the margin (`0` turns it
  off). Once per token: a renewal ahead that comes to nothing (offline, a 5xx) leaves the requests to the 401
  path, as before, and a token the server has just issued that already looks due (the device's clock runs
  ahead, a shared device's session is ending) turns it off for the tab. An app test that sends an expired
  JWT and expects the 401, the refresh and the replay now sees the refresh first and no 401; pass
  `renewAheadMs: 0` there, or assert the new order.

## New

- **`routerLink`** (A13) — react-router's `<Link>` as the kit's link, the line all four apps wrote
  themselves: `<UiKitProvider linkComponent={routerLink}>`. Replace your own (`app/router-link.tsx` in
  Kurvenschmiede and Staunlabor, `RouterLink` in keksdose's `shared/i18n/kit-labels.tsx` and kastlan's
  `app/providers.tsx`) with the import, and hand it to your test harness's provider too. Not the provider's
  default: outside a Router, or under a `vi.mock("react-router")` without `Link`, a router link throws.
- **`describeApiFailure(error, labels, options)` and `useDescribeApiFailure()`** (A14) — a failed request to
  the app's own API as one sentence in the reader's language, Kurvenschmiede's `apiErrorMessage` for every
  app (keksdose's `extractApiErrorMessage`, kastlan's `serverDetail`, Staunlabor's `apiErrorMessage`). No
  answer → offline or a timeout; a request the refresh could not get through → offline; a signed-in 401 → the
  session has ended; 429 with the wait; a 5xx → the server's fault with its `error_id` ("(reference e-7f3a)",
  server-kit 0.33's handlers send it); a 422 → its first three field errors, path first, and how many more; a
  `detail` sentence → the server's own words; else by status (403, 404, 409, 413, `rejected`). Coded
  refusals first: billing's ten codes (the hook passes the provider's `billing` words), then your `appCode(code,
  body)`. An error that is no HTTP failure at all is the call site's `fallback`, never its `message` (keksdose's
  rule: "locked" is nothing a reader can act on). Words: the new namespace `apiFailure`, in all seven
  catalogues; offline, timeout, the server's fault, the throttle and the session's end read as `accountFailure`
  says them. The account routes' refusals stay `describeAccountFailure`'s: chain it in `appCode` where one
  call covers both.
  - Kurvenschmiede: `shared/api/client.ts` `apiErrorMessage(error, fallback)` becomes
    `describeApiFailure(error, kitLabels(i18n.language).apiFailure, { billing, appCode, fallback })`, with
    `refusalMessage` as `appCode`; its `error.status.*`, `error.with_id` and `error.and_more` keys can go. One
    difference: a 5xx now says the kit's "Something went wrong on the server…" with the reference, where it
    showed the server's `detail`.
  - keksdose: `extractApiErrorMessage` keeps its `REFUSAL_KEYS` as `appCode`; the rest is the kit's.
  - Staunlabor, kastlan: replace `apiErrorMessage` / `serverDetail` at the toasts.
- **ESLint rule `@eifi1/ui-kit/text-size`, in `configs.recommended`** (A15) — the two text-size rules every
  app copied into `eslint.config.js` in 0.32 (`ARBITRARY_PX_MEDIA`, `PX_FONT_SIZE` and their four
  `no-restricted-syntax` selectors, md5-identical in all four), as one kit rule. Every app is at zero, so the
  bump fails nothing: delete the two constants, their messages and the four selectors (keep the rest of
  your `no-restricted-syntax`). One difference: `recommended` skips tests, as it does for `role-utilities`.
- **Test helpers** (A16), the parts every app's `src/test/` wrote for itself:
  - `@eifi1/ui-kit/testing/react`: **`settled()`** — wait until the page has stopped changing (Kurvenschmiede's
    and Staunlabor's `test/settle.ts`). One difference: each turn waits in its own `act()`. Under one `act()`
    around the loop React drew nothing while it watched, so a chain (an answer that starts the next request)
    landed one step and the rest went on outside `act()`. Expect a few tests to see more of the page settled.
  - `@eifi1/ui-kit/testing`: **`watchActWarnings()`** — React's act() warning fails the test, naming the
    component (`const act = watchActWarnings(); afterEach(() => act.assertNone())`, after the teardown that
    settles); **`stubJsdomGaps()`** — `scrollIntoView`, a quiet `getContext` → `null`, `createObjectURL` as a
    counter, a passive `ResizeObserver` where there is none; **`mockApi(api, routes, { spyOn: vi.spyOn })`**
    and **`MockResponse`** — the route table with the segment-boundary prefix match, an Error to reject, and
    now a function of the request; it also records `calls`.
  - Catalogue checks, pure functions over the parsed JSON (kastlan's parity, placeholder and register tests):
    **`catalogueKeyGaps(reference, translated)`** (`missing`, `orphans`, plural forms by their base),
    **`dottedCatalogueKeys`**, **`cataloguePlaceholderMismatches`** (a `_one` may drop `{{count}}`),
    **`informalAddress(catalogue, "de-CH")`** (du/dein…, tu/puoi…; `INFORMAL_ADDRESS`), and
    **`catalogueTextEntries`**.
  - Not lifted: a `renderWithProviders`. `/testing/react` may reach Testing Library only (the packaging
    contract), and each app stacks its own i18n, query defaults and providers; pass `linkComponent={routerLink}`
    in yours.
  - Kurvenschmiede, Staunlabor: `test/settle.ts` and `test/api-mock.ts` go; `setup.ts` keeps its teardown order,
    `configure({ asyncUtilTimeout })` and the text-size reset, and calls the kit for the rest. keksdose: its own
    stubs in `test/setup.ts`. kastlan (after the pause): its `locale-*.test.ts` call the catalogue checks.
- **`QueryState`, `CardPending`, `UnreadyCard`, `isQueryUnready`** (A17) — a read with nothing to draw:
  offline when paused (no button: it loads by itself), failed with a Try again that refetches, else the
  spinner (a skeleton in a card) — never the empty state, which told a reader whose server was down that their
  rules did not exist. keksdose's `shared/components/query-state.tsx` and `card-pending.tsx` (their
  `offlineKey`/`failedKey` become `offline`/`failed` nodes), kastlan's `useQueryGate`; the kit's feedback page
  now draws `UnreadyCard` too. Words: the new namespace `queryState`, the error boundary's and the feedback
  page's sentences in all seven catalogues.
- **Missing options** (A18), each replacing an app's wrapper:
  - **`StatTile labelCase="as-written"`** — the label, the value's period and the figures' labels as given,
    not in spaced capitals, which turned ω into Ω. Kurvenschmiede and Staunlabor: drop the `normal-case` span
    around the explainer labels (`shared/ui/widget.tsx`).
  - **`exactPath("/steering")`** (`/shell`) — one page and none beneath it, as a `PathPattern`: a string names
    its subtree, so `"/steering"` made `/steering/curves` public too. For `publicPaths`, `privatePaths`,
    `useLastVisitedPage`'s `exclude` and the feedback guard alike. Kurvenschmiede: its exact `PUBLIC_PATHS`
    become `exactPath(…)` entries the day it moves to `createAccountsClient`.
  - **DataTable `activeRowId`** — the open row, its detail beside or under the table: drawn in the well with
    a 1 px line on hover (the selected-row recipe `rowClassName` documents) and marked `aria-current="true"`,
    on the desktop row and the phone card. Kurvenschmiede's `SELECTED_ROW` (four gear tables) and keksdose's
    price book (`bg-brand-soft`) become `activeRowId={selectedId}`; a screen reader now hears which row is open.
  - **NumberField / IntegerField: `onCommit` typed by `nullable`** — without `nullable` the field never commits
    `null`, so `onCommit={(next: number) => …}` fits; Kurvenschmiede's and Staunlabor's `if (next !== null)`
    guards can go. Type-only, inferred from the `nullable` prop; the bare `NumberFieldProps` keeps the wider
    `number | null`. Their other ask, a sentence as the field's "?", is the fields' `help="…"` since 0.36 (the
    "?" on the label line, "About “<label>”"); `hint: <FieldHint label={…} />` becomes `help={…}`.
  - **`formatNumber(v, { significant: 4 })`**, **`formatPowerOfTen(v)`** ("3.2·10⁻⁹", a plain power "10⁻⁴")
    and **`superscriptNumber(-17)`** ("⁻¹⁷") — a computed figure as a reader writes it, with the kit's minus
    and the reader's separators. Staunlabor's `shared/lib/format.ts` (`formatSig`, `formatPowerOfTen`,
    `superscript`, `powerOfTen`) and Kurvenschmiede's `formatSig` (`features/dynamics/exercise.tsx`) go.
  - **SeriesChart `grid="strong"`**, and **logarithmic axes** in `/chart`: `log10Value`, `decadeTicks`,
    `formatDecade`, `logAxis({ id, title, locale })`, `logX({ title, locale })` — Kurvenschmiede's
    `log-axis.ts` and Staunlabor's copy. The rows carry `log₁₀` (a gap at or below zero), as both apps' charts
    already do: a `scale: "log"` that transformed the drawing alone would leave the tooltip, the read-out and
    the keyboard stops saying "−6" where the line stands at 10⁻⁶, so the chart keeps reading the plotted
    number and `valueFormat` writes it back (`10 ** v`). Staunlabor's `shared/charts/series-chart.tsx` wrapper
    becomes `grid="strong" empty={null}` (`empty={null}` already shows nothing on an empty chart).
- **`SliderField`** and **`useSettledQuery`** (A19) — the explainer pair Staunlabor copied from Kurvenschmiede.
  `SliderField` is the `Slider` with a typed `NumberField` beside it: the number is the truth (a value typed
  outside the track is kept, the thumb pins at the end), it commits on blur or Enter, and a screen reader
  hears the value with its `unit` in the provider's locale; `label`, `unit`, `digits`, `scale`, `zeroStop`,
  `hint`/`help` as the Slider takes them. `useSettledQuery({ body, queryKey, ask, settleMs })` in
  `@eifi1/ui-kit/offline` (the entry that holds TanStack Query) asks once the inputs held still and keeps the
  last answer on screen while the next loads; `null` asks nothing. Kurvenschmiede: `shared/ui/slider-field.tsx`
  and the three inline debounced queries; Staunlabor: `shared/ui/slider-field.tsx`, `shared/api/settled-query.ts`
  (its server's `settle_s` becomes `settleMs: settleS * 1000`).
- **`@eifi1/ui-kit/vite`** (A20), Node helpers for `vite.config.ts` — the flag subset the README described
  and no entry shipped, and the chunking all three browser apps wrote:
  - **`flagSubset({ sheets })`** — keksdose's `scripts/flag-subset-plugin.ts`: one virtual stylesheet per set,
    `CURRENCY_FLAG_COUNTRIES` for the pickers; an empty sheet or an unknown country fails the build.
    Kurvenschmiede and Staunlabor hand-write flag CSS in `app.css`; kastlan imports the whole sheet.
  - **`kitManualChunks(extra)`** (`KIT_VENDOR_CHUNKS`) — react (+ `clsx`, the F77 trap), charts, katex,
    query, i18n; and **`firstWaveGuard({ lazyOnly })`** / **`firstWaveProblems(html, lazyOnly)`** —
    Kurvenschmiede's `check-first-wave.cjs` as a plugin that fails the build. keksdose's and Staunlabor's
    `manualChunks` become `kitManualChunks(…)`.
- **`useReorder({ …, drag: true })` and `DropLine`** (Marcel, 2026-12-01: the small version) — a row can also be
  dragged with a mouse and dropped above or below another, beside Move up / Move down and Alt+arrows, never
  instead: a touch browser fires no drag events, and a keyboard or a screen reader has nothing to drag. On a
  `ListItem`, `{...row.props}` is all: its target picks the row up and takes the drop, the half under the
  pointer says above or below, one line shows where it would land (none for a drop that changes nothing), and
  the dragged row fades. A drop is `move(from, to)`, announced and followed as an arrow's move is; under a lock
  that refuses `commit` no row can be picked up. A row of your own takes `row.drag`'s `handleProps` (a grip),
  `zoneProps` (its box, `relative`) and `<DropLine at={row.drag.dropLine} />`. ListItem gains `dropLine` and
  `dragging` for it.
  - Kurvenschmiede: `useDragReorder` and `DropLine` in `features/setpoint/common.tsx` go. The segment list
    passes `drag: true` and spreads `row.props`; the `...drag.handleProps(index)` in its `targetProps` goes, and
    the `zoneProps` on its windowed row. The ramp list spreads `row.drag.zoneProps` on the row, `handleProps` on
    the grip, and draws the kit's `DropLine`.
    Two differences: the line is drawn once, on the row the dragged one lands above (or the last row's bottom
    edge), where it was drawn on both rows beside the gap; and a dragover from outside the list (a file,
    another list's row) is no longer taken as a drop.
  - keksdose: the shopping list can pass `drag: true` and gets drag on a desktop for free.
- **Repo tooling as bins** (Marcel, 2026-12-01: "Ja zu Hilfsskripten"; README → Repo tooling) — the Node
  scripts every app kept in `scripts/`, one copy each, drifted. Husky puts `node_modules/.bin` on the hooks'
  `PATH`, and npm on its scripts', so each is named bare. server-kit 0.33 takes the Python half
  (`check-dependencies.py`, `setup-postgres.sh`); its CHANGELOG says how.
  - `eifi1-version-sync` replaces `check-version-sync.cjs`: it reads `.versionrc`'s `bumpFiles` instead of a
    second list, so nothing names the app. `eifi1-commit-range` replaces `check-commit-range.cjs` and finds
    `origin/main` itself: `"check:versioning": "eifi1-version-sync && eifi1-commit-range"`.
    **Before deleting `check-version-sync.cjs`** (Kurvenschmiede's adoption): shared-workflows' `release.yml`
    runs `pre-release-check`, whose default is `node scripts/check-version-sync.cjs`, so the next release fails
    before the cut. Pass `pre-release-check: npm run version:check` in the app's release workflow, with
    `"version:check": "eifi1-version-sync"` in package.json — a bare `run:` has no `node_modules/.bin` on its
    `PATH`, an npm script has. `pre-release-check: npx --no-install eifi1-version-sync` works as well
    (keksdose's): npx finds `node_modules/.bin` itself.
    shared-workflows v1.3.2 makes `npx --no-install eifi1-version-sync` the default, so an app on that pin passes
    nothing.
  - **Every CI job that calls a kit bin installs the workspace** (Kurvenschmiede's PR #47): a job that ran a
    standalone `scripts/` file never needed `npm ci`, and the bin is not there without it ("eifi1-version-sync:
    not found", "eifi1-dead-code: not found"). Give the versioning job, and a backend job that runs
    `check:deadcode:backend`, `actions/setup-node` and `npm ci --ignore-scripts` (in the backend job after its
    tests).
  - `.husky/pre-push`: `… | eifi1-pushed-commits "$1"`; `.husky/commit-msg` (keksdose, kastlan):
    `eifi1-commit-msg "$1"`. `check-commit-msg.cjs` and `check-pushed-commits.cjs` go; the kit holds its
    copies to shared-workflows' pin, which Kurvenschmiede's and Staunlabor's hand-edited copies were not.
  - `.versionrc.json`: the four updaters become `node_modules/@eifi1/ui-kit/dist/tooling/bump-*.cjs`
    (pyproject, init, uvlock, package-lock), and `scripts/bump-*.cjs` go. The uv.lock one finds the
    project's block by `source = { virtual = "." }`, so the app's name leaves it.
  - Kurvenschmiede, Staunlabor: `"check:deadcode:backend": "eifi1-dead-code vulture"` and
    `"check:deadcode:frontend": "eifi1-dead-code ts-prune --skip src/shared/types/index.ts"`; `baseline.cjs`,
    `check-vulture.cjs` and `check-ts-prune.cjs` go, the baseline files stay where they are. keksdose's own
    pair (`check-vulture.py` with `--with vulture==2.16`, the 281-line ts-prune script) does more: keep it,
    or move to the bin once its extras are gone.
  - Kurvenschmiede `"ui-kit": "eifi1-ui-kit-status"` (`ui-kit-status.sh` goes); kastlan, after the pause,
    `ui:status` likewise. It now also names a `file:` build (the round's dev tarballs) and fails CI on one.

## 0.67.1

- **`describeApiFailure` keeps an app's own words** (keksdose's adoption):
  - a 5xx with the app's own `detail` says it, with its `error_id` — a bank connection's 502 with what the bank
    said, an upload guard's 503. The `server` sentence is for a crash: no `detail`, a proxy's page, or
    server-kit's `SERVER_ERROR_DETAIL` (Kurvenschmiede's `apiErrorMessage` did the same before 0.67; an app test
    that asserted 0.67.0's sentence for an app-worded 5xx flips back);
  - a refusal without words (403, 404, 409, any other status, a signed-out step's 401) is the call site's
    `fallback` when it gives one — it names what failed. 413 keeps `tooLarge`, a signed-in 401 `sessionEnded`,
    no answer `offline`. keksdose can move `extractApiErrorMessage` onto it with `REFUSAL_KEYS` as `appCode`
    and its read-only wording as a wrapper in front.
- **`describeApiFailure`, from Kurvenschmiede's adoption:** only `fetch`'s own network TypeError ("Failed to
  fetch" and each engine's wording) is `offline` — any other TypeError is a bug in the page and gets the call
  site's `fallback`; and the app's `appCode` is asked before billing's words, so it can keep its own sentence for
  one billing code (`billing_read_only`, `plan_limit` with its figure) and answer `undefined` for the rest.
- **The number pad after an app switch, again** (keksdose live #544, Marcel on Android Chrome with 0.66.3: the
  pad open on return, Gboard over it). Chrome hands the last focused field its focus back when the app returns;
  the field opened its pad on that focus, and Chrome raised its own keyboard for it, `inputMode="none"`
  notwithstanding. `AmountInput` and `NumberInput` now refuse a focus nobody tapped in the 1.5 s after the
  return (and any while the app is hidden), let go of a field that kept its focus through the trip, and the pad
  is put away on `pagehide` and `freeze` as well as on the visibility change. A tap opens the pad as ever.
- **A `StatTile`'s projection reads as the headline's** (keksdose live #548, Marcel: "so that it is clear they
  belong to the current top month"): its rows are a step smaller (`text-caption`) and still tight under the
  headline, and the `subValues` below start after a clear gap (`mt-3`) when a projection is there. At Large
  text the stacked figures are unchanged.
- **`mockApi` stubs `request(config)`** where the client has one — the kit's accounts client sends through it.
- The showcase's Server kit pages document server-kit 0.33 (a new page, "App, database & health").
- This note, corrected: the search for removed names saw pushed branches only; a test's first file input is
  now Photos; and the release workflow's `pre-release-check` (above).

