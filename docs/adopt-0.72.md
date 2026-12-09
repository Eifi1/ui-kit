# Adopting `@eifi1/ui-kit` 0.72 (and `eifi1-server-kit` 0.37)

ui-kit 0.72 is the refactor audit of 2026-12-08 (Marcel: every finding into the next release, release time
first), plus the gaps keksdose's own audit of the same day found in 0.71's new parts. Six areas were audited
on 0.71.0: DataTable, the account pages and client, the field chrome, the combobox family, the label pipeline
and the public surface. Most of it is internal. What an app notices is listed below, by what it needs to do.

## Must change (breaking)

Nothing is removed or renamed.

**Deprecated in 0.72, removed in 0.73.** None of the five apps imports any of these, on main or a local branch:

- The palette chooser's leftovers, with no replacement: `derivePalette`, `auditPalette`, `deriveChartRamp`,
  `auditChartRamp`, `describe`, and the types `AnchorRole`, `PaletteAnchors`, `DeriveOptions`, `SemanticTokens`,
  `ContrastCheck`, `ContrastReport`, `DerivedPalette`, `ChartRampReport`.
- `DERIVED_PRESETS`, `PALETTES`, `presetById`: use `DEFAULT_PRESET` / `createFixedPalette`.
- The entries `@eifi1/ui-kit/data-table` and `@eifi1/ui-kit/search`: import the same names from `@eifi1/ui-kit`.

**`@sealed` (API-1).** `AppLanguages`, `I18nextBootstrap`, `AccountsClient`, `ReorderRow` and
`FeatureSettingsControl` are built only by the kit. A new member on one of them, or a new key in a `*Labels`
catalogue a kit method returns, is no longer a "Must change" here. An app that writes a double of one by hand
(a test mock) learns of a new member from its own typecheck.

## Fixed (no change needed)

- **InlineEntityCombobox keeps a value whose option is not listed** (keksdose, live: a booking whose category
  was archived, at 12 `CategoryCombobox` sites). A desktop Tab through the field cleared it. Only typing starts
  loose text now, and a value the app changes while the field is focused shows at once.
- **The focus survives a lock** arriving or lifting on Checkbox, Switch, ListItem, ToggleGroup, SwatchPicker,
  DangerConfirm's arm button, InlineEditField's value and FeedbackStatusTransitions' pills. It fell to `<body>`
  (keksdose: the shopping list, the shop rows, the notification switches, the password danger cards, the
  budget's rename and assigned cells; Kurvenschmiede: the notification switches, the segment editor). An
  uncontrolled Checkbox or Switch also keeps its tick through a lock flip.
- **DataTable `headGroups`**: under `serverPagination` they were drawn on every page, and over the first load's
  Loading row. On a phone opened past page 1 they were dropped. A stale saved filter on a `loadMore` table
  without `onFiltersChange` (one the table holds but neither applies nor reports) no longer hides the declared
  empty groups and head days. A filter the app hands in through `filters` still narrows.
- **The account session**: a late `/auth/me` answer of one account no longer lands in another account's session
  (a sign-in as someone else in between). The verify and confirm pages re-read `/auth/me` instead of writing
  the link's address into whoever is signed in.
- **Combobox's phone sheet**: Enter with no row hands the focus back to the field, and the search box is named
  "Search" when there is no placeholder (keksdose's PayeeField, Kurvenschmiede 3).
- **InlineEntityCombobox** draws its options' `icon` (keksdose's category symbols, live #290) and, on a phone,
  their `sublabel` (a dimmed account's reason). A click on the field you are already in reopens the list,
  for Autocomplete too.
- A locked AmountInput swallows an IME's Enter, like NumberInput. RhfMoneyField marks the field touched again
  after its first lock lifts (kastlan).
- EntityCombobox and MultiEntityCombobox close their list when `disabled` turns on. GroupedPicker's trigger
  shows the focus ring.

## Changed behaviour

- **The two typed comboboxes follow one rule each** (Marcel, 2026-12-08; keksdose 26 InlineEntityCombobox and
  7 Combobox sites, Kurvenschmiede 3):
  - a desktop blur closes Combobox's list;
  - Combobox's phone sheet shows "No results" instead of nothing;
  - the sheet's rows are no longer tab stops;
  - InlineEntityCombobox ranks matches in four tiers, like Combobox;
  - Combobox's create row stays first, gets the "+", and the arrow keys reach it.
- **Failures on the kit's account parts**:
  - A bug's TypeError, or the client's own "answered no session", reads "That didn't work" instead of "Can't
    reach the server".
  - The teams, the roster and the invitations show an uncoded 4xx's `detail`, the server's own sentence,
    instead of "That didn't work" (Marcel, 2026-12-08). The feedback pages now do it with an axios client too.
- **A `commit` field's outer frame** is a real box that carries `className` while unlocked too. It was a
  `display: contents` frame, so a parent's `space-y`/`divide-y` skipped it (Kurvenschmiede 13 sites, keksdose's
  tax setup card). An unlabelled Select with a "?" gets one more `<div>`.
- `missingKitLabels` names a missing key at every depth, not only `namespace.key`. An app's catalogue test may
  now name a deeper gap.

**Legal wording: Privacy Policy (fr only).** Three French strings on the privacy page
(`legal.sections.privacy.browser.standardEntries.recentData`, `.sharedComputer`, `.session`) gained a narrow
no-break space inside « ». No word changed. Move the privacy page's `updated` date.

## New

- **Every public component names its props:** `ThemeToggleProps`, `LanguageMenuProps`, `TopBarActionMenuProps`,
  `OptionSwitcherMenuProps`, `TourProviderProps`, `StepperNavProps<TData>`, `WizardSummaryProps`,
  `WizardStepperProps`, `SharedXZoomProps`, `LegendColumnProps`, `LegendGroupProps`, `ChartContainerProps`,
  `ChartTooltipContentProps`, `ChartLegendContentProps`, `PasswordSettingProps`, `TwoFactorSettingProps`,
  `CalculatorButtonProps`, `NumberPadSheetProps`, `CommandPaletteProps`, `PaginationProps`,
  `FilterPopoverProps<T>`, `CompactControlsProps`, `DisabledReasonLineProps`, and the feedback inbox's
  `Feedback{CategoryBadge,StatusBadge,StatusTransitions,Detail,DetailSection,NoteEditor,Prose}Props`. A test
  keeps it so. `TourEngine` is now the exported interface `useTour()` returns.
- `MultiEntityCombobox sheetTitle` (optional).

### keksdose's gaps in 0.71's new parts (keksdose's audit, 2026-12-08)

- **`OnboardingChecklist storage`** (optional): the `Storage` that `dismissStorageKey` is read from on mount,
  written to by "Hide" and removed from by the reset. Pass `accountStorage()` to keep "Hide" for the account
  rather than the device. The key is now written only when "Hide" is pressed ("1"), and "Reset this device's
  settings" removes it instead of writing "0". A "0" stored by 0.71 still reads as not hidden.
- **`useFeatureSettings().setChoice({ level?, areas? })`**: both fields in one `onChange` patch
  (`FeaturePatch` gains `{ feature_level, feature_areas }`; server-kit 0.36's `PATCH /auth/me` takes both).
  An app's own `onChange` that branches on one field (`"feature_level" in patch ? … : …`) must read both
  once it calls `setChoice`.
- **`FeatureProvider` writes one at a time**: each `onChange` waits until the previous one settles, so the last
  choice is the last write; a choice with nothing in flight is still sent at once, and `pending` stays true
  while one waits. A choice made here is dropped field by field, only once that field's write is done and its
  stored value moved, so a change to the level no longer discards the areas being chosen.

### server-kit 0.37

- Rotating the at-rest key takes **two deploys**, and the docs and `rotate --help` now say so. First add the
  new key AFTER the current one, so every instance can read it and none writes with it. Once every instance
  runs that, move it to the front and run the rotation. The one-step order was unsafe with several instances.
- `rotation_command` tells a ring function that takes `writes` whether the run writes (`RingForRun`: `True`
  for a rotation, `False` for `--status` and `--dry-run`). A ring function without the parameter is called as
  before.
- `AccountService.reset_two_factor(user, *, pending_only=False)`: the admin's two-factor reset, with 2FA off,
  drops a setup left pending (an unreadable `totp_pending_secret`), with no confirmation, mail or log row. A
  live factor still goes only through the confirmed reset.

## For the kit's own work

- `npm run check:i18n` (about 7 s) runs every label rule. It runs at the start of `check:static` now, and a
  pre-commit hook runs it when a label module, a catalogue or the showcase's dictionaries are staged
  (`HUSKY=0` skips it). With `CHECK_PARALLEL=1`, the first failing group stops the others
  (`CHECK_KEEP_GOING=1` keeps them going).
- CONTRIBUTING follows the kit-candidate rule: a part goes into the kit once a second app likely needs it.
  Only a "for X's …" name whose use depends on X is pruned when X does not take it. TopBarNav stays.
- Internal:
  - DataTable is split into a row model, its commands, a phone list and a desktop view (1,712 → 624
    lines), held by a structure snapshot.
  - The two typed comboboxes share one core and one set of renderers, and CountrySelect uses the trigger
    pickers' trigger.
  - One reading of a failed request runs under every describer, held by a table test.
  - LegalLinks and SyncStatusIndicator take only their own words: the shell set is 11.5 kB smaller.

## Per app

- **keksdose:**
  - Nothing to change. The archived-category fix and the focus fixes are yours.
  - Optional: `use-landing-session.ts` can become `useAuth((s) => landingSessionOf(s))`, and the two
    `ReturnType<typeof useTour>` can be `TourEngine`.
- From keksdose's own audit (Marcel's word in keksdose's session):
    - `dismissStorageKey={null}` can become `dismissStorageKey={setupChecklistKey(user.id)}
      storage={accountStorage()}`;
    - HiddenFeatureNotice's `setLevel` + `setAreas` can become `setChoice`. If it does, the demo branch in
      `AppFeatureProvider` must read both fields;
    - the work-arounds in HiddenFeatureNotice and use-features for the dropped and out-of-order choices can go;
    - the rotation's `_writes` flag parser can go: pass `ring=_ring` (server-kit 0.37).
- **Kurvenschmiede:**
  - Nothing to change.
  - Recommended, 4 lines in `shared/api/client.ts`. Its entry chunk carries the kit's whole English
    tree (+64 kB min, +21 kB gzip) since it followed adopt-0.68's `?? DEFAULT_UI_KIT_LABELS`; outside
    React, fall back to the namespace's own `DEFAULT_*`:
    - import `DEFAULT_API_FAILURE_LABELS` instead of `DEFAULT_UI_KIT_LABELS` (:8);
    - `kitLabels()` returns `UiKitLabels | undefined` (:152-154);
    - `kitLabels()?.billing` and `kitLabels()?.accountFailure` (:213, :248);
    - `kitLabels()?.apiFailure ?? DEFAULT_API_FAILURE_LABELS` (:301).
  - Optional: `features/billing/subscription-settings.tsx:138` copied `useBillingActions`' old
    per-call `onSuccess` example; the docs now use `mutateAsync`.
- **Staunlabor:**
  - Nothing to change.
  - Optional: `<StatStrip>` for `Figures` in `overview-page.tsx`, which draws the band by hand.
- **kastlan (paused):** nothing to change.

## 0.72.1

A unit drawn behind the digits is named for a screen reader too: Marcel wants units behind the numbers, not in
the label ("Wheelbase (mm)"), and 0.72.0 lost the unit for a screen reader there. Nothing is removed or renamed;
no new export. Legal wording: none. The showcase's server-kit pages show server-kit 0.38.0.

**Must change:** nothing.

Behaviour change an app's tests may see:

- **`NumberField` with a `unit` and the default `unitPlacement="suffix"`** puts a visually hidden " (mm)" in its
  label, so the field is named "Wheelbase (mm)", as with `unitPlacement="label"`. The visible suffix stays
  `aria-hidden`. Without a visible label, a string `aria-label` gets " (mm)" appended; an empty unit adds nothing.
  In 0.72.0 the name was "Wheelbase". A test that finds a suffix field by `getByLabelText("Wheelbase")` exactly now
  finds "Wheelbase (mm)"; one that queries with the unit, as for the label placement, keeps passing.
  `SliderField`'s readout box is named the same way ("Gain (dB)").

Per app (adopting is Marcel's call in each app's session):

- **Kurvenschmiede:** the wrapper's `unitPlacement: "label"` (`shared/ui/number-field.tsx:53`, also behind
  `IntegerField`) and `features/gear/kinematics-dialog.tsx:174, :183` can take the suffix. Keep `"label"` only where
  four or five fields stand in a row and the suffix eats the digits.
- **Staunlabor:** the wrapper takes the suffix by default (prepared for 0.1.24). The Laplace lesson's fields, two
  per row, fit "123.45 Hz" at 360 px in Chromium and WebKit, so no field needs `"label"`.
- **keksdose:** sets no `unitPlacement`; a suffix field with a unit is now named with it.
