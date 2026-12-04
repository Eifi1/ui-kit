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
- **`AccountsProvider` drops more when the account changes**: besides the kit's `["accounts"]`, `["feedback"]`
  and `["teams"]` roots, now `["billing"]` and `["notifications", "settings"]` — the three apps' own keys, so an
  app's own billing and notification-settings queries go too. Wanted: one account's subscription and switches
  are never the next one's. The legal changes (`["legal", "changes"]`) are public and stay.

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
  `followAccount(locale, { i18n })` (in the shell `useFollowAccount`, "The account wired into the shell"),
  `withWords` keeps its name, `use-choose-language.ts` becomes
  `usePickLanguage`. If the translation review's namespace order matters, keep its 12-line loader.
- keksdose: the LanguageDetector and `i18next-browser-languagedetector` go, as do `kitLabelsFor` and its
  static de-CH/fr/it kit imports (~25 kB each in the entry chunk), the device-language store and pick context,
  `languageCodeFor` and the language's device-setting registration; English gets the kit's English catalogue
  ("12,345", was "12345"). Its flag script reads `country` from `languages.ts` by regex: keep that list, or
  move to `flagSubset`.
- kastlan (after the pause): `switch-language.ts`, most of `language-storage.ts` and `config.ts`; the
  bootstrap on its HTTP backend (no `load`), `legacyKeys: ["i18nextLng"]`.

### Client hooks for server-kit 0.34's routes (Kurvenschmiede, keksdose, kastlan)

The client half of server-kit 0.34's layer-2 routes, in `@eifi1/ui-kit/accounts` beside the teams': TanStack
Query hooks on the accounts client's `http` (the bearer, the refresh) and its session (signed in, demo), each
part's routes in a module of its own — `createAccountsClient` keeps its size, and an app that draws no billing
loads none. Their keys join `accountQueryKeys` under the apps' own spellings.

- **The landing's session.** In the barrel: **`landingSessionOf({ token, user })`** → `"none" | "demo" |
  "user"` — no token is `"none"`, a demo's (`isDemoSession`) `"demo"`, any other `"user"`, a token whose user is
  not written yet an account (keksdose's order); for an app on its own store, `useAuth((s) =>
  landingSessionOf(s))`. In `/accounts`: **`useLandingSession()`**, the same over the client's session; the new
  hooks gate on it.
- **Billing** (`billing_router`, `billing_admin_router`): **`accountBillingApi(http, paths?)`** — status,
  overview, plans, checkout (exactly plan/interval/currency: the route forbids extras), previewSwitch,
  switchPlan, portal(target), cancel, resume; `admin.plans` and `admin.changePlan`, where kastlan passes its
  `/platform` prefix and `/companies/{id}/plan`. **`useBillingSwitch`** → `{ enabled, pending, standing }`;
  **`useBillingOverview({ enabled, waiting })`**; **`useBillingPlans`**; **`useBillingActions`** (checkout and
  switch note the departure under `storageKey`, the switch then sets `?checkout=done`; cancel and resume read the
  overview again); **`useBillingPortal`** → `{ open(target), opening }` (a new tab inside the click, never
  rejects, `onError`); **`useBillingCheckoutReturn`** (the kit's `useCheckoutProcessing` wired to the router and
  the overview; on landing the status and the plans again, then the app's `onLanded`); **`useAdminPlans`** (read
  once), **`useAdminPlanChange`** (the admin's and billing's queries read again). Keys: `billing`,
  `billingStatus`, `billingOverview`, `billingPlans` (the apps' `["billing", …]`), `adminPlans`.
- **Notifications** (`notification_settings_router`): **`accountNotificationsApi`** (settings, update,
  unsubscribe, unsubscribeAll → `{ stopped }`); **`useNotificationSettings({ enabled })`** — never for a demo or
  signed out; **`useUpdateNotificationSettings`**, whose answer, the whole resource, replaces the cache;
  **`useUnsubscribe`** → `{ onStop, onStopAll }` for `UnsubscribePanel`. Key `notificationSettings`
  (`["notifications", "settings"]`, all three apps').
- **Legal changes** (`legal.router`): **`accountLegalApi`** (changes; `admin.standing`, `admin.send`);
  **`useLegalChanges({ enabled })`** — public, an hour fresh, kept across accounts; **`useAdminLegalChanges`**
  and **`useLegalChangeSend`**, keksdose's loop: batch after batch until `stopped` is not `"batch"`, each batch's
  counts written into the row, the list read again at the end. Keys `legalChanges` (`["legal", "changes"]`,
  keksdose's), `adminLegalChanges`.
- **Demo** (`demo_session_router`): **`useDemoStart({ locale, home })`** → `DemoStart`'s `start` (`POST
  /auth/demo-session {locale}`) and `onStarted` (`client.storeSession`, then `home` with replace).
- **Tours** (`tour_progress_router`): **`accountTourProgress(http, { storageKey, accountKey?, migrate?, adopt?
  })`** → `{ account, optionsFor(user), forget(user) }`, one stable options object per key;
  **`useAccountTourProgress(tours)`** for the session's user. A demo's marks get a key of their own, dropped at
  its end (Kurvenschmiede's; kastlan put them on the device's record, so the next visitor inherited them).

Where the apps differed, the choice: billing's status is not asked for a demo (a demo pays nothing and is
refused every other route); 5 minutes fresh (kastlan's, whose answer carries the standing; keksdose and
Kurvenschmiede 10); a failed or offline first answer retries and counts as "maybe" while pending or paused
(Kurvenschmiede's: a link into the Subscription group keeps its place, a transient failure does not hide a
payment-failed banner); who reads the overview is the app's rule (`enabled` on every hook, gating the status
too — kastlan's tenant is refused it); the overview 60 s fresh, the plans 10 minutes, `waiting` polls every 3 s
(kastlan's in-app cancel).

- Kurvenschmiede: delete `features/billing/use-billing.ts` (keep `isPayer` as the `enabled` rule:
  `useBillingOverview({ enabled: isPayer(user) })`; `useBillingMaybe` is `useBillingSwitch().pending ||
  enabled`), `checkout-return.ts` (→ `useBillingCheckoutReturn({ storageKey: STORAGE.billingCheckout, enabled
  })`), `billingApi`, `notificationsApi`, `legalApi`, `toursApi`, `authApi.startDemo` and `adminApi.plans` /
  `changePlan` in `endpoints.ts` with their `queryKeys.billing*`, `adminPlans` and `notificationSettings`;
  `types/billing.ts`' `BillingStatusResponse`, `BillingPlanOut`, `CheckoutAnswer` (→ `AccountBillingStatus`,
  `AccountBillingPlan`, `AccountProviderPage`). The mutations in `subscription-settings.tsx` become
  `useBillingActions` and `useBillingPortal`; `NotificationsCard` reads `useNotificationSettings` /
  `useUpdateNotificationSettings`; `unsubscribe-page.tsx` spreads `useUnsubscribe()`; `legal-changes.tsx` is
  `useLegalChanges({ enabled: signedIn })` (its key moves from `["legal-changes"]` to `["legal", "changes"]`);
  `demo-pages.tsx` spreads `useDemoStart({ locale: language, home: "/dashboard" })`; `app-tours.ts`' `ACCOUNT`,
  `VISITOR`, `byKey` and `tourProgressOptions` become ``accountTourProgress(accounts.http, { storageKey:
  `${STORAGE.tourProgress}visitor`, accountKey: tourProgressKey })``, and `session-end.ts` calls
  `tours.forget(user)`; `landing/access.ts`' `useLandingSession` goes (import it from `/accounts`).
- keksdose: on its own auth store, so no `AccountsProvider` yet. Now: `use-landing-session.ts`' body becomes
  `useAuth((s) => landingSessionOf(s))`; the api factories (`accountBillingApi(api)`, `accountNotificationsApi`,
  `accountLegalApi`: its axios fits `AccountsHttp`) and the keys. At its account-layer round the hooks
  (`use-billing.ts`, `checkout-return.ts`, `useProviderPortal`; `usePlanName` stays, its words), and
  `legal-changes-panel.tsx`'s send loop is `useLegalChangeSend`; then `use-landing-session.ts` goes.
- kastlan (paused), at its unpause: `hooks/use-billing.ts` and `api.ts` with `{ admin: "/platform", planPath }`
  and payer `current_company_id`; `use-notification-settings.ts`, the unsubscribe page, `tour-progress.ts` (`{
  storageKey: DEVICE_KEY, migrate: fromIdList, adopt: { storageKey: DEVICE_KEY, discard: true } }`) and the demo
  page; `useLandingSession` from `/accounts` (its `useRestoredSession` has nothing to restore there).

### The account wired into the shell (Kurvenschmiede, keksdose, kastlan)

What each app wrote between its session and the kit's account-dependent parts — `CompleteNameDialog`,
`useDeviceZoneReport`, `useAccountAppearance`, the language's pick and follow — a few lines over its own store and
`useUpdateProfile`, the same in all three. In `/accounts` on the client's session; the language's side only, since
applying a language is `/i18next`'s and neither entry reaches the other's optional peer.

- **`<AccountCompleteNamePrompt storageKey labels? />`**: the name question, once, in the layout of the
  signed-in pages (outside the app's write lock): asked while `/auth/me` answers `name_incomplete`, never of a
  demo. "Later" holds until the next sign-in, blocking nothing; it is kept in the tab's `sessionStorage` under
  the app's `storageKey` (list it under the sign-in's line on the privacy page) with the account and
  server-kit's `sid` claim — a sign-in starts a new server session, a refresh or a password change keeps it — so
  no app forgets it in a session-end hook any more, and another account signed in here is asked. It reads
  `/auth/me`, so a session stored before the flag existed is asked once the server answers. A failed save stays
  open with the names, worded as the account cards word it.
- **`useAccountZoneReport()`**: this device's zone to the account when it differs from the stored one, once per
  start and account, never for a demo.
- **`useAccountLocale()`** with the bootstrap's new **`useFollowAccount(account)`**: `useFollowAccount(
  useAccountLocale())`, once, in the shell — the account's language as `/auth/me` answered it (never the stored
  copy the bootstrap started from), applied where this device has no pick of its own. An app on its own store
  passes its user's locale.
- **`useAccountLanguageSave()`** → `{ account, save, isDemo }`: every switcher's `usePickLanguage(
  useAccountLanguageSave())` — a pick becomes the device's and, signed in and not a demo, the account's.
- **`useAccountAppearancePicks({ textSize: useTextSizeStore, contrast: useContrastStore }, { onSaveFailed? })`**:
  the text size and contrast in force and the picks, on the session's account and the app's two kit stores; the
  picks never reject, a failed save is the kit's `appearance.saveFailed` toast. `<TextSizeSetting
  value={a.textSize} onChange={a.pickTextSize} />`, and the same for `AccountMenuTextSize`.

The appearance and language cards stay the apps': the wiring above is shared by all three, the layouts are not
(Kurvenschmiede: text size and contrast as two sections beside a theme and a language section; keksdose: one
section with the feature set and the date format besides; kastlan: one section with the theme and the language).

- Kurvenschmiede: delete `app/complete-name-gate.tsx`, `shared/state/name-deferred.ts` (and `forgetTheAccount`'s
  forget line), `app/device-zone-report.tsx` and `app/use-session-user.ts`, with their tests; the layout mounts
  `<AccountCompleteNamePrompt storageKey={STORAGE.nameDeferred} />` and calls `useAccountZoneReport()` and
  `useFollowAccount(useAccountLocale())`. `use-choose-language.ts` becomes `usePickLanguage(
  useAccountLanguageSave())` (its `.catch(() => {})` stays where a switcher must not reject);
  `settings-page.tsx`'s `AppearanceCards` takes `useAccountAppearancePicks({ textSize: useTextSizeStore,
  contrast: useContrastStore })` and its `notSaved` toast goes. The zustand record under `nameDeferred` reads as
  none, so a tab that said "Later" before the update is asked once more.
- keksdose: now, `AccountLanguageProvider`'s apply effect becomes `useFollowAccount(token && user ? user.locale :
  undefined)` (with the bootstrap, which takes its pick context). At its account-layer round:
  `complete-name-prompt.tsx` and the auth store's `nameDeferred` / `deferNameCompletion` (and
  `use-login-success.ts`' reset) → `AccountCompleteNamePrompt`; the zone half of `account-language.tsx` →
  `useAccountZoneReport`; `use-appearance-picks.ts` → `useAccountAppearancePicks` (the settings card and the
  account menu drop their `catch`); `useLanguagePick` → `usePickLanguage(useAccountLanguageSave())`. "Later"
  then holds per tab, not per device: a second tab asks once more.
- kastlan (paused), at its unpause: `features/auth/components/complete-name-prompt.tsx` (its "Later" held per
  page load), `app-layout.tsx`'s `useDeviceZoneReport`, the settings page's `AppearanceGroup` wiring and its
  language switch.

### `flagSubset({ inlineLimit })` (Kurvenschmiede)

A flag larger than `inlineLimit` bytes is named by its file and Vite emits it as an asset of its own, fetched
only when it is drawn; the rest stay inline. Kurvenschmiede's eight language flags were 112 kB (26.6 kB gzip)
of render-blocking CSS inlined (`es.svg` 81 kB); on a Vite 8 build the sheet with `inlineLimit: 4096` is
1.8 kB. Default unchanged.

## 0.68.1

The gaps the apps found adopting 0.68.0 (Kurvenschmiede's and Staunlabor's reports). Nothing is removed or renamed;
two new exports, `splitPowerOfTen` (barrel) and `configureMockApi` (`/testing`). Legal wording: none.

**Must change:** only an app that builds an `AppLanguages` or an `I18nextBootstrap` by hand — a test double in place
of `createAppLanguages` or `createI18nextBootstrap` — adds the new `kitLabels(code)` or `getKitLabels(into?)` to it
(each answers `undefined` before a catalogue has loaded). Objects the two factories make have them.

Behaviour changes an app's tests may see:

- **`loadBundle(code)` rejects a code that means no offered language.** In 0.68.0 `loadBundle("pt")` resolved to the
  fallback and answered the German catalogue (an app's own loader before 0.68 answered `{}`); a test that expected
  either now sees a rejection naming the code (`/"pt"/`). A tag of an offered language still answers (`de` →
  `de-CH`).
- **`SliderField` speaks exactly `digits` fraction digits:** `aria-valuetext` "2.0 mm" at `digits={1}`, was "2 mm".
- A kit account part words a billing refusal in billing's sentence, where it said "did not work"; an inlined flag's
  bytes in `flagSubset`'s sheet change (both below).

- **`loadBundle` keeps the file's namespace order and refuses an unknown code** (`@eifi1/ui-kit/i18next`). The new
  bootstrap option `order: (code) => namespaces` (a list, or a promise of one) puts a catalogue cut into a core and
  `parts` back in its file's order, which the translation review groups its rows by; a namespace the order does not
  name is kept, after the rest. Without it: the core, then each part, as before. A code no offered language matches
  (`"pt"`) rejects instead of reviewing the fallback's words under its name; `de` still means `de-CH`.
- **The kit's words outside React, synchronously:** `getKitLabels(into?)` on the bootstrap (the language on
  screen's catalogue, else the fallback's; `undefined`, as `useKitLabels`, only before the first arrived), and the
  same read as **`languages.kitLabels(code)`** on what `createAppLanguages` returns — for an API client that cannot
  import the bootstrap, which imports the client's session. Neither falls back to the kit's English itself, which
  would put the whole English catalogue into every app's entry chunk: `?? DEFAULT_UI_KIT_LABELS` where a test may
  word a failure before i18n starts.
- **`describeAccountFailure` words billing's codes** with the new `billing` option (`BillingLabels`), after the
  app's `appCode` — `describeApiFailure`'s order since 0.67.1, so an app keeps its own sentence for one billing code
  by answering it and `undefined` for the rest. `useDescribeAccountFailure`, `useFailureBeside` and the team pages
  pass the provider's billing words. Behaviour change: a kit account part that said "did not work" for a billing
  refusal (a manager's team add that server-kit's `billing_gate` refused) now says billing's sentence.
- **`flagSubset` writes an inlined flag as Vite writes an SVG** — the markup URL-encoded, not base64. Measured on the
  generated sheet (gzip −9): Kurvenschmiede's eight language flags at `inlineLimit: 4096` 1,670 → 1,076 B; the same
  eight all inline 26,459 → 16,475 B; the currency sheet 47,539 → 37,378 B. `inlineLimit: 0` is documented: every
  flag a file, Vite's `build.assetsInlineLimit` decides. Behaviour change: the bytes of an inlined flag (a snapshot
  of the sheet moves).
- **`RunPauseButton started`** (default `true`, as before): with `started={false}` the paused button offers the new
  `playControls.start` — Start, Starten, Lancer, Avvia, Empezar, Indítás, 开始 — rather than Run ("Weiter"), which
  reads as going on. Pass what the animation knows, `started={t > 0}`, so a restart while paused offers Start again.
- **KaTeX's stylesheet is an explicit step** (README, "Formulas"): import `katex/dist/katex.min.css` in a module the
  formula pages load. `/math` cannot import it: a stylesheet imported from `dist/math.js` breaks Node, which loads
  the kit in an app's tests (externalised by vitest: "Unknown file extension .css"), in `verify-package` and in any
  script. A development build of `Tex` now says on the console, once per page load, when `.katex` lacks KaTeX's font
  (never under vitest, dead code in production).
- **`SliderField`'s spoken value at `digits`** (Staunlabor): "2.0 mm", as the page's figures write it; without
  `digits`, up to two, trimmed, as before. The typed box keeps `NumberField`'s rule (at most `digits`, zeros
  trimmed).
- **`formatPowerOfTen(v, { significant })`** (Staunlabor): the mantissa at most that many significant digits,
  trailing zeros dropped, as `formatNumber`'s; it takes over from `digits`. And **`splitPowerOfTen(v, { digits |
  significant })`** → `{ mantissa, exponent }`, rounded the same way with the carry in the exponent, for a layout of
  the app's own: `` `${formatNumber(mantissa, { significant: 2, locale })} · 10${superscriptNumber(exponent)}` ``.
- **`configureMockApi({ spyOn: vi.spyOn })`** (`@eifi1/ui-kit/testing`, Staunlabor): once in the test setup, the
  options every later `mockApi` call takes unless it passes its own — so the runner's `restoreMocks` puts the
  client back, which it does not for a client `mockApi` patched directly.
- No default for the bootstrap's `kitLabels` (Staunlabor asked): compiling the fallback's kit catalogue in needs the
  app's own static import — the bootstrap would have to bundle all seven, or `de-CH` into every app's entry
  (keksdose's too) — and a default fetched at start would only add a request for every other reader. The line is
  `kitLabels: uiKitLabelsDeCh()`, which formats as `de-CH` already.
- `fast-xml-parser` 5.12.1 in the kit's lock (GHSA-7cfw-w2rf-f3jc, dev only, under commit-and-tag-version).
- The showcase's Server kit pages document server-kit 0.34: its 22 new modules on the existing ten pages (Feedback's
  is now "Feedback, assistant & uploads"), each linked to the kit pages its routes feed.

What each app changes — each item removes a local workaround; none is required:

- Kurvenschmiede:
  - `shared/i18n/index.ts`: delete its own `loadBundle`; pass `order: (code) => (code === FALLBACK_LOCALE ?
    deCHOrder : FETCHED[code]?.().then((core) => core.order))` to `createI18nextBootstrap` and export `loadBundle`
    from `i18nStart` under the same name (the translations page imports it as before; `catalogue-loading.test.ts`'s
    `loadBundle("pt")` still rejects naming "pt").
  - `shared/api/client.ts`: `kitLabels()` becomes `languages.kitLabels(i18n.language) ?? DEFAULT_UI_KIT_LABELS`
    (`languages` from `shared/i18n/languages.ts`, no import cycle); `peekUiKitLabels` and `FALLBACK_LOCALE` go
    from its imports.
  - `appRefusal` (a kit part's `appCode`) drops `billingRefusalText(coded, billingWords())`: the kit's parts word
    billing's codes after it. It keeps `ownBillingRefusal` first (`billing_read_only`, `plan_limit` with its
    figure). `describeAccountRefusal` passes `billing: billingWords()` beside its `appCode`, or billing's codes stay
    unworded there (it calls `describeAccountFailure` itself).
  - `vite.config.ts`: `inlineLimit: 0` stays as it is, now the documented form; its comment's 0.8 kB of gzip no
    longer holds — the kit inlines a flag in Vite's own encoding, so 0 and 4096 now come out alike.
  - The chain animation and the corner's sweep keep their own `labels`; nothing to change. The formula pages
    already import KaTeX's sheet (`lesson-frame.tsx`).
- Staunlabor:
  - `shared/ui/slider-field.tsx` drops its `formatValue` (formatQuantity / formatNumber at `digits`): the kit's
    spoken value is that now, and the comment's "where the kit trims to 2 mm" goes.
  - `features/experiments/check-section.tsx`' `scientific()` is `splitPowerOfTen(value, { significant: 2 })` with
    `formatNumber(mantissa, { significant: 2, locale })` and `superscriptNumber(exponent)` — no `Math.log10`.
  - The test setup calls `configureMockApi({ spyOn: vi.spyOn })` once; the seven `{ spyOn: vi.spyOn }` in
    `exhibits-1.test.tsx` and the rest go.
  - `shared/i18n/index.ts`: `kitLabels: uiKitLabelsDeCh()` — the `tagOf(FALLBACK_LOCALE)` argument is the default.
  - An exhibit that starts paused (`startsRunning` false under reduced motion) passes `started={t > 0}` — or its own
    "has run" — to `RunPauseButton`; its reviewed "Weiter" stays for going on. `formula-styles.ts` already imports
    KaTeX's sheet.
  - `shared/i18n/i18n.test.ts`' `expect(await loadBundle("pt")).toEqual(de)` becomes `await
    expect(loadBundle("pt")).rejects.toThrow(/"pt"/)`.
- keksdose: `shared/api/error.ts`' `peekUiKitLabels(i18n.resolvedLanguage ?? …)` can be `languages.kitLabels(…)`
  once its languages are `createAppLanguages`'. The kit's account parts word billing's codes for it. Its lock still
  has `fast-xml-parser` 5.12.0 (the same advisory, under its commit-and-tag-version): `npm update fast-xml-parser
  --package-lock-only`.
- kastlan (paused): nothing now.

## 0.68.2

`eifi1-version-sync` finds the repository's top level from a hook. git hands a hook `GIT_DIR`, and a `GIT_DIR`
without `GIT_WORK_TREE` makes `git rev-parse --show-toplevel` answer the directory it is asked in; a pre-push that
ran the check from a subdirectory of a worktree (`frontend/`) read no `.versionrc`. The top level is now first
discovered with `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` unset, as the commit check does — server-kit 0.34.2
fixes the same in `dependency_check`, found on Kurvenschmiede's release push. Nothing to change; an app that unsets
the three variables in its hook can drop that. Legal wording: none.

The landing's `Hero`, `FeatureRow` and `CtaBand` titles break a word wider than their column. Kurvenschmiede's de-CH
hero ("Sollwertkurven für den Prüfstand …") ran 11 px past a 360 px phone at Extra large: one German word at
`text-4xl` is wider than the column, and nothing let it break. The titles now carry `overflow-wrap: anywhere`: only a
word that fits no line is broken, so every title that fitted before looks as it did. No automatic hyphenation, which
would hyphenate any word at a line end and by `<html lang>`. A title that wants a hyphen at its break can carry soft
hyphens (U+00AD, `\u00AD` in a locale string) where it may break: "Soll\u00ADwert\u00ADkurven". Nothing to change.
Legal wording: none.

`ShareCard`/`ShareDialog`'s invite row: the role choice is a labelled field beside the address field, level with it
at every text size. Kurvenschmiede measured the bare toggle at 46 px beside the 42 px field at Normal, and 22 px
higher and 10 px taller than it at Large. The toggle now wears `ToggleGroup`'s field chrome, so `labels.role` (default
"Role") shows as its label as well as naming it; it is the word the group was already announced by. And a labelled
`ToggleGroup` is at least a field's height at Large and Extra large (47 / 56 px). It reached that only where a
stretched row pulled it up, so one in a row aligned to the top was 17 px short. At Normal it is also at least as wide as a
string label where it sizes itself: the label is drawn over it, and a group narrower than its words cut them
(Kurvenschmiede's French "Ce que la personne peut faire" over two roles). Nothing to change; check that your
`labels.role` reads as a field label. Legal wording: none.

A field in a row that something else makes taller keeps its own height. Kurvenschmiede's corner page has `Titel`, a
labelled `ToggleGroup` and a number field with a hint in one row. At Large the hint made the row taller, and the other
two grew with it: an Input's label rose 50 px above its frame and the frame grew to 67 px, and the toggle's frame came
out lower and taller than its neighbours. Two causes, both fixed. The label-above box of every labelled field at
Large (`LABEL_ABOVE_BOX`) shared a stretched row's extra height among its label row and field row; it now keeps both at
their own height (`content-start`) and leaves the rest empty under the field; a field's own parts (a select's chevron,
a number field's calculator, a clear ×) stay in the field's row, centred on the field. And a labelled `ToggleGroup` no longer
stretches to its row (`h-full`/`flex-1` are gone): its height is a field's by arithmetic, 42 px at Normal and at least
2px + 2.25rem at Large. Nothing to change; a row that set `items-start` only to stop that stretch can drop it.

Two layouts leaned on that stretch and show it now (Kurvenschmiede's run over 70 pages). A control centred in a
row beside a labelled field, such as a checkbox, was level with the field's middle only while the field grew with the
row. At Large it now sits below that middle. Align the pair at the end (`items-end`) and centre the control in a box a
field tall (`min-h-[42px] large:min-h-[calc(2.25rem+2px)]`). Two fields side by side whose labels wrap to a different
number of lines at Large now start at different heights, each frame right under its label. Before, the field with
the shorter label stretched until the bottoms met, so its frame came out taller than a field. A shorter label lines
the frames up, or `items-end` on a row where no field shows a hint or message under itself.
Legal wording: none.
