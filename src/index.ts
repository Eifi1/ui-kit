// @eifi1/ui-kit — shared design-system barrel.
//
// Domain-free UI + theme surface shared across apps (lead app: Keksdose). Consumers import
// components/theme from "@eifi1/ui-kit" and the token stylesheet from "@eifi1/ui-kit/tokens.css".
//
// Grouped by folder. A subpath entry (chart, shell, feedback, wizard, tour) is re-exported
// whole — `export * from "./chart"` — instead of its list typed out a second time here: the
// two copies had drifted (refactor audit 2026-10, MOD-5). A name that arrives twice that way
// is the same binding from the same module, which ESM does not count as a clash. The two
// entries 0.72 deprecates, data-table and search, are the exception: this file names their
// modules itself, so the tags on their specifiers do not reach its names (refactor audit
// 2026-12-08, API-5).

// ── lib ────────────────────────────────────────────────────────────────────
export * from "./lib/calc";
export { cn } from "./lib/cn";
export { logger, setStoreLog } from "./lib/logger";
// Intl number / money / percent / date / relative-time formatting, and `useKitFormat()`
// for the same bound to the provider's locale (kastlan's formatters.ts, English "5m ago").
export * from "./lib/format";
// localStorage that never throws (Safari private mode, blocked site data). 0.52 (DUP-8,
// refactor audit 2026-10-30): the remove, the sessionStorage pair and a JSON pair with a
// shape check — 16 files in the apps wrap storage by hand, a few of them with no guard.
// 0.62: `createMemoryStorage`, a Storage in the page's memory, for a shared-computer
// session's table views (`<UiKitProvider tableStorage>`) and crash buffer — keksdose's
// `PageMemoryStorage`; the local trio takes one as an optional last argument.
export {
  readStored,
  writeStored,
  removeStored,
  readSessionStored,
  writeSessionStored,
  readStoredJson,
  writeStoredJson,
  createMemoryStorage,
} from "./lib/safe-storage";
// 0.52 (DUP-8): `prefers-reduced-motion`, asked at the moment of the motion (KS copied it).
export { prefersReducedMotion } from "./lib/reduced-motion";
// 0.58: focus that is not a request to open anything — the kit's tours and LineItems' Add
// move the focus this way. `focusQuietly` for an app's own focus move (keksdose's split
// editor). `isQuietFocus` left the barrel in 0.67 (deprecated in 0.66): the kit's controls ask
// it themselves, and no app read it.
export { focusQuietly } from "./lib/quiet-focus";
// 0.59's `focusIsLost`, `focusFirst`, `returnFocus` and `FocusReturn` left the barrel in 0.67
// (deprecated in 0.66, refactor audit 2026-11-22, API-3): a row leaving a list is
// `useRowLeaves`, and lib/focus-left keeps the three for the kit's own overlays.
// Save a fetched Blob as a download, and read the name a Content-Disposition asks for
// (`filename*` first) — 0.34, KS U5; the kit's own three downloads use them.
export { saveBlob, filenameFromDisposition } from "./lib/download";
// The local-calendar ISO date helpers are the "@eifi1/ui-kit/dates" entry, standalone: none
// of its names is in this barrel (public-surface.test.ts, STANDALONE).
// One fold and one ranking for every list's search box (DUP-5), for an app's own lists;
// and the pickers' every-word match (0.51.5), for an async `loadOptions` that filters itself.
export { foldForSearch, rankMatch, searchWords, matchesSearch } from "./lib/text-match";
export type { MatchRank } from "./lib/text-match";
// 0.12.0: the QR encoder QrCode draws with — no dependency, see lib/qr-encode.ts.
export { encodeQr } from "./lib/qr-encode";
export type { QrEncodeOptions, QrErrorCorrection, QrMatrix } from "./lib/qr-encode";
// 0.18: the cold-start notice keksdose built (#199), for every app: the framework-free
// watchdog over the app's requests (the corner notice is components/server-wake).
// 0.55 (keksdose's 0.51 review N4): `ServerWakeToken`, what `start` returns for `end(token)`.
export { createServerWake, serverWake, watchReadsAnd, attachServerWake, wrapFetch } from "./lib/server-wake";
export type {
  ServerWakeStage,
  ServerWakeFilter,
  ServerWakeOptions,
  ServerWakeRequest,
  ServerWakeToken,
  ServerWakeWatcher,
  ServerWakeAxiosConfig,
  AxiosLikeInstance,
} from "./lib/server-wake";
// 0.34 (docs/auth-harmonization.md §11, round 0.34 C7): renewing a session — one refresh
// per tab, a definitive failure ends the session once, a transient one keeps it.
// 0.55 (kastlan reuse audit 2026-11-02, proposal 6): `watchSessionElsewhere`, the session
// ending in another tab, or while the page sat in the back/forward cache.
export {
  createSessionRefresh,
  attachSessionRefresh,
  isTransientRefreshFailure,
  isSignedOutStep,
  watchSessionElsewhere,
} from "./lib/session-refresh";
export type {
  SessionRefresh,
  SessionRefreshOptions,
  SessionRenewal,
  SessionRefreshOutcome,
  SessionElsewhereOptions,
} from "./lib/session-refresh";
// 0.55 (kastlan reuse audit 2026-11-02, proposal 1): one parser for the apps' release
// notes — a CHANGELOG.md as releases, the sections keyed across both presets' headings,
// each item without the generator's links, grouped by scope. Pure: no React.
export { parseChangelog, parseChangelogItem, changelogSectionKey, groupByScope } from "./lib/changelog";
export type {
  ChangelogRelease,
  ChangelogSection,
  ChangelogSectionKey,
  ChangelogItem,
  ChangelogScopeGroup,
} from "./lib/changelog";
// 0.55: the card on it — one release, its sections by key, the notes grouped by scope
// (keksdose's release-notes.tsx and kastlan's changelog page).
export { ReleaseNotes, DEFAULT_RELEASE_NOTES_LABELS } from "./components/release-notes";
export type {
  ReleaseNotesProps,
  ReleaseNotesRelease,
  ReleaseNotesSection,
  ReleaseNotesLabels,
} from "./components/release-notes";
// 0.29.0 (docs/auth-harmonization.md): the person-name order of each language.
export { formatPersonName, personInitials } from "./lib/person-name";
export type { PersonName } from "./lib/person-name";
// Translation review (0.19): one contract for kastlan's and keksdose's review pages — the
// pure rows/status/placeholder logic here, the presentational page parts under components.
export {
  REVIEW_STATUSES,
  fromApiReview,
  toApiWrite,
  flattenStrings,
  keyNamespace,
  placeholderTokens,
  placeholderMismatch,
  reviewStatus,
  keyInArea,
  keyInAreas,
  // 0.28: the area a key is grouped under — `kit.legal.*` in `legal` (legal round §7.5).
  reviewAreaOf,
  translationRows,
  summariseRows,
  DEFAULT_TRANSLATION_REVIEW_FILTER,
  filterTranslationRows,
  reviewWrite,
  mergeReviews,
  dropReviews,
  // 0.54: a save or a reset of any size under server-kit's cap of 2000 (kastlan reuse
  // audit 2026-11-02, proposal 5).
  saveReviewsInChunks,
  clearReviewsInChunks,
  translationCorrections,
  // 0.25: grouping and the approvals' Undo (keksdose live #377).
  groupTranslationRows,
  unreviewedRows,
  reviewUndo,
  // 0.26: swipe bindings for an app's Settings → Interaction (keksdose #377 rework). The ids,
  // `TRANSLATION_REVIEW_SWIPE_ACTIONS`, left the barrel in 0.67: `createSwipeSettingsStore`
  // with `TRANSLATION_REVIEW_SWIPE_SURFACE` holds them.
  DEFAULT_TRANSLATION_REVIEW_SWIPE,
  translationReviewSwipePlan,
} from "./lib/translation-review";
export type {
  TranslationVerdict,
  TranslationReview,
  TranslationReviewWrite,
  TranslationReviewKey,
  ReviewStatus,
  TranslationRow,
  ApiTranslationReview,
  ApiTranslationReviewsResponse,
  ApiTranslationReviewWrite,
  TranslationRowsInput,
  TranslationSummary,
  TranslationReviewFilter,
  TranslationCorrection,
  TranslationRowGroup,
  TranslationReviewUndo,
  TranslationReviewSwipeAction,
  TranslationReviewSwipeBinding,
} from "./lib/translation-review";
// 0.22.0, the inputs round: the country list and the IBAN and phone helpers that
// CountrySelect, IbanInput and PhoneInput are built on.
export { COUNTRY_CODES, countryName } from "./lib/countries";
export { IBAN_LENGTHS, compactIban, formatIban, ibanCheckDigits, ibanProblem, isValidIban, isQrIban } from "./lib/iban";
export type { IbanKind, IbanProblem } from "./lib/iban";
export { PHONE_DIAL_CODES, PHONE_COUNTRIES, parsePhone, formatNationalPhone, formatPhone, isE164 } from "./lib/phone";
export type { PhoneCountryCode, PhoneCountry, ParsedPhone } from "./lib/phone";
// 0.57 (keksdose SL-10, its shopping lists): quantities — an amount and its unit — with
// exact arithmetic in milli-units, and formatting and parsing in the reader's locale.
// QuantityInput and QuantityField are built on them; a list's totals use them directly.
export {
  QUANTITY_UNITS,
  QUANTITY_DIGITS,
  quantityFamily,
  toBaseQuantity,
  convertQuantity,
  sumQuantities,
  formatQuantity,
  parseQuantity,
} from "./lib/quantity";
export type {
  Quantity,
  QuantityUnit,
  QuantityFamily,
  QuantityBaseUnit,
  BaseQuantity,
  FormatQuantityOptions,
  QuantityUnitWords,
} from "./lib/quantity";
// 0.23.0: ColumnMapper's pure half (Kurvenschmiede's columns input, keksdose's import map).
export {
  assignColumnRole,
  guessMapping,
  missingRoles,
  readMappedTable,
  readTextFile,
  roleOfColumn,
} from "./lib/column-mapping";
export type { ColumnMapperResult, ColumnMapping, ColumnRole } from "./lib/column-mapping";

// ── hooks ────────────────────────────────────────────────────────────────────
export { useMediaQuery } from "./hooks/use-media-query";
export { useBodyScrollLock } from "./hooks/use-body-scroll-lock";
export { useAnchoredRect } from "./hooks/use-anchored-rect";
export type { AnchorRect } from "./hooks/use-anchored-rect";
export {
  useAnchoredPanel,
  anchoredPanelPlacement,
  useVisualViewport,
  readKeyboardInset,
} from "./hooks/use-anchored-panel";
export type {
  AnchoredPanel,
  AnchoredPanelOptions,
  ViewportBox,
  KeyboardInsetOptions,
} from "./hooks/use-anchored-panel";
export { useEscapeKey, useOutsideClick } from "./hooks/use-dismiss";
// Focus containment for an overlay, and a live region for a change that moves no focus.
// Both were extracted from the two components that already did them correctly (Modal and
// CommandPalette) so the rest of the kit stops being the exception.
export { useFocusTrap } from "./hooks/use-focus-trap";
export type { FocusTrapOptions } from "./hooks/use-focus-trap";
export { useAnnounce } from "./hooks/use-announce";
export type { UseAnnounceReturn, UseAnnounceOptions, AnnounceRegionProps } from "./hooks/use-announce";
export { useOverlayHistory } from "./hooks/use-overlay-history";
export { useCloseTransition, OVERLAY_EXIT_MS } from "./hooks/use-close-transition";
export { useRowSwipe } from "./hooks/use-row-swipe";
// 0.52 (DUP-8): DataTable's press-and-hold, which keksdose wrote first and still keeps.
export { useLongPress } from "./hooks/use-long-press";
export type { LongPressOptions, LongPressResult } from "./hooks/use-long-press";
// 0.28: keksdose's noindex marker, for the legal and auth pages of every app.
export { useNoIndex } from "./hooks/use-noindex";
// 0.49 KIT-9: the window's title from page, section and app, in the provider's format.
export { useDocumentTitle } from "./hooks/use-document-title";
// 0.53: the 55 names no app reads left the entry points (deprecated in 0.52, refactor audit
// 2026-10-30, API-4, decision 4) — here 0.49 KIT-1b's `asciiMinusInNumbers`, the copy
// handler's rule, among them. Their modules keep the ones the kit itself uses.
export { DEFAULT_DOCUMENT_TITLE_FORMAT, formatDocumentTitle } from "./lib/document-title";
export type { DocumentTitleParts } from "./lib/document-title";
export type { SwipeStage, RowSwipeOptions, RowSwipeReturn } from "./hooks/use-row-swipe";
// Any element as a file drop target, screened like FileButton (kastlan).
export { useFileDrop, dragHasFiles } from "./hooks/use-file-drop";
export type { UseFileDropOptions, UseFileDropReturn, FileDropProps } from "./hooks/use-file-drop";
// kastlan's search boxes each carried a hand-rolled copy, two without the cleanup.
export { useDebounce, useDebouncedCallback } from "./hooks/use-debounce";
export type { DebounceOptions, DebouncedCallbackOptions, DebouncedFunction } from "./hooks/use-debounce";
// One search param as state, the active tab in `?tab=`, and a dialog's open state in the
// URL (Modal's `urlParam`) — kastlan's and keksdose's use-search-param-state, in the kit.
export { useSearchParamState, useTabParam, useDialogParam } from "./hooks/use-search-param-state";
export type { SearchParamStateOptions, DialogParam } from "./hooks/use-search-param-state";
// 0.25: several keys, one navigation (keksdose live #378 — four setters in a row clobbered).
export { useSearchParamsState } from "./hooks/use-search-param-state";
export type { SearchParamField, SearchParamFields, SearchParamsUpdate } from "./hooks/use-search-param-state";
// Copy that reports whether it worked — keksdose's copy buttons said "Copied" when it had not.
export { useCopyToClipboard, copyToClipboard } from "./hooks/use-copy-to-clipboard";
export type { CopyState, UseCopyToClipboardOptions, UseCopyToClipboardReturn } from "./hooks/use-copy-to-clipboard";
// Keyboard shortcuts ("Mod+K", "Ctrl+Shift+F") that leave typing in fields alone.
export { useHotkey, parseHotkey, matchesHotkey } from "./hooks/use-hotkey";
export type { Hotkey, ParsedHotkey, UseHotkeyOptions } from "./hooks/use-hotkey";
// A protected file as an object URL, fetched with the app's own auth (kastlan's AuthedImage).
export { useAuthedSrc } from "./hooks/use-authed-src";
export type { AuthedFetcher, AuthedSrcStatus, UseAuthedSrcOptions, UseAuthedSrcResult } from "./hooks/use-authed-src";
// Row windowing for a long list (0.7.0, lenkbank's measured grid is built on it).
export { useWindowedRows, WINDOWED_ROW_INDEX } from "./hooks/use-windowed-rows";
export type { WindowedRows } from "./hooks/use-windowed-rows";
// 0.32.0 (docs/text-size-harmonization.md): the breakpoints, and the hooks components read
// the behaviours at Large from (§4, §10.7–10.9).
export {
  useBreakpoint,
  usePhoneLayout,
  breakpointQuery,
  BREAKPOINT_REM,
  remPx,
  useRemPx,
} from "./hooks/use-breakpoint";
export type { Breakpoint, BreakpointVariant, RemLength } from "./hooks/use-breakpoint";
export { useLargeText, useCoarsePointer, useInlineFacts } from "./hooks/use-large-text";

// ── theme / palettes ─────────────────────────────────────────────────────────
// The chart palette (theme/chart-palette) comes with the chart kit, `./chart` below.
// Colour maths (sRGB ↔ OKLCH, WCAG contrast, CVD simulation), the default preset and the
// token writer.
export * from "./theme/color";
// 0.72: the palette chooser's leftovers, deprecated (refactor audit 2026-12-08, API-4). The
// chooser went in 0.60 and no app offers a palette choice, yet its machinery was still public
// whole: the deriver (one function of it named `describe`, vitest's name, which an editor's
// auto-import offers in every test file), the preset list and its lookup. Only the showcase's
// palette generator and switcher read them, from the modules; the modules stay. Named here,
// not `export *`, so each can carry its tag.
export {
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  derivePalette,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  auditPalette,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  deriveChartRamp,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  auditChartRamp,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  describe,
} from "./theme/palette-derive";
export type {
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  AnchorRole,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  PaletteAnchors,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  DeriveOptions,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  SemanticTokens,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  ContrastCheck,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  ContrastReport,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  DerivedPalette,
  /** @deprecated 0.72 — none: the palette chooser went in 0.60; removed in 0.73 */
  ChartRampReport,
} from "./theme/palette-derive";
export {
  DEFAULT_PRESET,
  PAUL_TOL_PRESET,
  applyTokenSet,
  /** @deprecated 0.72 — `DEFAULT_PRESET`, `createFixedPalette`: the palette chooser went in 0.60; removed in 0.73 */
  DERIVED_PRESETS,
  /** @deprecated 0.72 — `DEFAULT_PRESET`, `createFixedPalette`: the palette chooser went in 0.60; removed in 0.73 */
  PALETTES,
  /** @deprecated 0.72 — `DEFAULT_PRESET`, `createFixedPalette`: the palette chooser went in 0.60; removed in 0.73 */
  presetById,
} from "./theme/palette-presets";
export type { TokenSet, PalettePreset } from "./theme/palette-presets";
export * from "./theme/theme-store";
// 0.59: one palette and no choice of it (no app offers a chart palette since 2026-11-10).
// The store that kept a choice per device, `createPaletteStore` with its pre-paint
// `applyPersistedPalette`, went in 0.60.
export * from "./theme/fixed-palette";
// 0.32.0: text size and contrast (docs/text-size-harmonization.md).
export * from "./theme/text-size";
export * from "./theme/contrast";

// ── i18n: one label tree, one optional provider ──────────────────────────────
// `UiKitLabels` names every string the kit renders; `<UiKitProvider labels locale>`
// hands a translation to every component below it. Precedence: a component's own
// prop > the provider > the English default. See src/i18n/kit-labels.tsx.
export * from "./i18n/kit-labels";
export * from "./i18n/defaults";
// The kit's words as `key → text` rows for an app's translation review (keksdose).
export { kitLabelStrings } from "./i18n/review";
export type { KitLabelStringsOptions } from "./i18n/review";
// The seven languages, how an app resolves one, and the kit catalogue loader for it.
export * from "./i18n/languages";
// CLDR plural categories for an app's i18next catalogue, filled from `_other`; and the
// forms of an app's word a kit part picks from by count (0.33.1, `PlanColumnUsage.label`).
export { withAllPlurals } from "./i18n/plurals";
export type { PluralForms } from "./i18n/plurals";
// An app's languages decided once — offered, fallback, the device's pick, the start order,
// `<html lang>` (0.68, the i18n bootstrap's framework-free half; i18next's is
// `@eifi1/ui-kit/i18next`).
export { createAppLanguages } from "./i18n/app-languages";
export type { AppLanguages, AppLanguagesOptions, StartLanguage } from "./i18n/app-languages";

// ── components ───────────────────────────────────────────────────────────────
// The kit's core controls, one module each since 0.34 (MOD-2, refactor audit 2026-10):
// Button, IconButton, the field base, Input, Select, Textarea, Card, Spinner, EmptyState
// and Tabs. Named, not `*`, for `button-look` and `field-base`: they also hold parts the
// controls share, which are internal. The others are public whole.
export * from "./components/button";
export {
  buttonClasses,
  TOUCH_TARGET_LARGE,
  type ButtonClassesOptions,
  type ButtonSize,
  type ButtonTone,
  type ButtonVariant,
} from "./components/button-look";
export * from "./components/icon-button";
export {
  FIELD_TOUCH_TEXT,
  FIELD_BASE,
  FIELD_WRITABLE_LOOK,
  FIELD_FLOATING_PAD,
  FIELD_INVALID,
  FLOATING_INPUT_CLASS,
  FIELD_DISPLAY,
  FIELD_TRIGGER,
  FIELD_BOX,
  FieldChevron,
  FLOATING_LABEL_CLASS,
  FloatingField,
  Label,
  DEFAULT_PASSWORD_REVEAL_LABELS,
  DEFAULT_CHARACTER_COUNT_LABELS,
  type FieldChevronProps,
  type FloatingFieldProps,
  type LabelProps,
  type PasswordRevealLabels,
  type CharacterCountLabels,
} from "./components/field-base";
export * from "./components/input";
export * from "./components/select";
export * from "./components/textarea";
export * from "./components/card";
export * from "./components/spinner";
export * from "./components/empty-state";
export * from "./components/tabs";
// The static label lives in field-parts since 0.23 (it is what the field anatomy there
// draws, and field-parts must not import the controls).
export { FieldLabel, FLOATING_LABEL_STATIC, FieldHint } from "./components/field-parts";
// 0.69: the Large grid a composed field's box takes while its label stands above (showcase "composing your own").
export { LABEL_ABOVE_BOX } from "./components/field-parts";
export type { FieldLabelProps, FieldHintProps } from "./components/field-parts";
// 0.55 (keksdose dev #638): a field's "suggested from" caption, as its `hint`, with a clear.
export { FieldSuggestion, DEFAULT_FIELD_SUGGESTION_LABELS } from "./components/field-parts";
export type { FieldSuggestionProps, FieldSuggestionLabels } from "./components/field-parts";
// The kit's focus frame (§5), in its own module so the parts the controls import
// (field-parts, the choice controls) can draw it too.
export { FOCUS_RING, FOCUS_RING_WIDTH } from "./components/focus-ring";
// No fact only in a tooltip (§4): the reason line and the compact region live in
// field-parts, where the self-saving controls (Switch, Checkbox) reach them too.
export {
  CompactControls,
  DisabledReasonLine,
  DISABLED_REASON_LINE_CLASS,
  useDisabledReasonLine,
} from "./components/field-parts";
export type { CompactControlsProps, DisabledReasonDisplay, DisabledReasonLineProps } from "./components/field-parts";
// The label-ABOVE field group (label, hint, error, required), inside wizards or out.
export * from "./components/field";
// 0.69 (Kurvenschmiede's 0.68.2 recipe): a control level with the labelled fields beside it.
export * from "./components/beside-field";
export * from "./components/search-field";
export * from "./components/dropdown";
export * from "./components/popover";
// 0.34 (keksdose K3): paragraph-long help behind a "?", opened on a tap — FieldHint's
// sibling for help rather than a fact (docs/text-size-harmonization.md §10.23).
export { HelpPopover } from "./components/help-popover";
export type { HelpPopoverProps } from "./components/help-popover";
export { SwipeableRow } from "./components/swipeable-row";
export type { SwipeAction, SwipePaint, SwipeTone, SwipeableRowProps } from "./components/swipeable-row";
export * from "./components/calculator";
export * from "./components/numpad-sheet";
export * from "./components/number-input";
export * from "./components/currency-select";
// 0.35: each currency's flag-icons country. `CURRENCIES` and it are also the pure-data
// entry "@eifi1/ui-kit/currencies", which imports nothing, for an app's build in Node.
export { CURRENCY_COUNTRIES } from "./currencies";
export * from "./components/amount-input";
export * from "./components/money-field";
export * from "./components/combobox";
export * from "./components/picker-sheet";
export * from "./components/entity-combobox";
export * from "./components/multi-entity-combobox";
export * from "./components/multi-select";
export * from "./components/tooltip";
export * from "./components/user-avatar";
export * from "./components/settings-fields";
export * from "./components/month-picker";
export * from "./components/checkbox";
export * from "./components/switch";
export * from "./components/slider";
export * from "./components/time-input";
export * from "./components/number-field";
// 0.57 (keksdose SL-10): a quantity's amount and unit as one control, and as a labelled
// field with a suggestion to take. Named, not `export *`: the row both draw is internal.
export { QuantityInput, DEFAULT_QUANTITY_LABELS } from "./components/quantity-input";
export type { QuantityInputProps, QuantityLabels } from "./components/quantity-input";
export { QuantityField } from "./components/quantity-field";
export type { QuantityFieldProps } from "./components/quantity-field";
export * from "./components/sparkline";
export * from "./components/stat-tile";
// 0.66 (Staunlabor's public pages): a quiet row of three to six StatTiles between two hairlines.
export { StatStrip } from "./components/stat-strip";
export type { StatStripProps } from "./components/stat-strip";
export * from "./components/signature-pad";
export * from "./components/password-strength";
export * from "./components/page-contents";
export * from "./components/disclosure";
export * from "./components/dialog-frame";
// Named, not `*`: danger-confirm also holds the password field and pending hook that
// ReauthDialog shares with it, which are kit-internal.
export {
  DangerConfirm,
  DEFAULT_DANGER_CONFIRM_LABELS,
  typedMatches,
  // 0.22.0: the typed-confirmation field on its own (keksdose K7) and the current-password
  // field kastlan wants for sign-in and re-authentication (kastlan 1).
  TypedConfirmField,
  CurrentPasswordInput,
} from "./components/danger-confirm";
export type {
  DangerConfirmLabels,
  DangerConfirmProps,
  TypedMatch,
  DangerConsequence,
  TypedConfirmFieldProps,
  TypedConfirmFieldLabels,
  CurrentPasswordInputProps,
  CurrentPasswordInputLabels,
  // 0.23.0: onConfirm's second argument — the guards' values (keksdose G4b).
  DangerConfirmValues,
} from "./components/danger-confirm";
// 0.18: re-authentication before a sensitive action (Kurvenschmiede 4).
export { ReauthDialog, DEFAULT_REAUTH_DIALOG_LABELS } from "./components/reauth-dialog";
export type { ReauthDialogProps, ReauthDialogLabels } from "./components/reauth-dialog";
// `useConfirm()` — the promise-based replacement for `window.confirm`, one host per app.
export * from "./components/confirm-dialog";
// A non-modal corner panel and its round trigger (keksdose's assistant launcher).
export * from "./components/floating-panel";
// The count / clear / actions bar a selection brings up (keksdose's three copies).
export * from "./components/bulk-action-bar";
export * from "./components/swatch-picker";
export * from "./components/icon-picker";
export * from "./components/choice-card";
export * from "./components/autocomplete";
export * from "./components/measured-grid";
// Named, not `export *`: file-button.tsx also re-exports the screening helpers the
// dropzone shares (hooks/use-file-picker since 0.34, MOD-8), which are internal.
export { FileButton, useFilePicker, matchesAccept, DEFAULT_FILE_PICKER_LABELS } from "./components/file-button";
export type {
  FileButtonProps,
  UseFilePickerOptions,
  UseFilePickerReturn,
  FilePickerLabels,
  FileRejection,
  FileRejectionReason,
  FileScreenOptions,
} from "./components/file-button";
// 0.55: the camera where there is one, the photo picker where there is none — keksdose's
// useHasCamera and in-page viewfinder, for kastlan's handover photos (reuse audit
// 2026-11-02, proposal 8).
export { useHasCamera } from "./hooks/use-has-camera";
export { CameraButton } from "./components/camera-button";
export type { CameraButtonProps } from "./components/camera-button";
export { CameraCapture, DEFAULT_CAMERA_LABELS } from "./components/camera-capture";
export type { CameraCaptureProps, CameraFacing, CameraLabels } from "./components/camera-capture";
// 0.66: one way in for attachments — camera, photos, files and a screenshot behind one
// paperclip; a sheet on a phone, a menu on a desktop, or the tiles inline (the
// AttachButton draft, Marcel 2026-11-16). 0.69: `AttachButtonActions`, its `actions` ref's
// `open(tile)`, for keksdose's scan page that opens the camera on arrival.
export { AttachButton, DEFAULT_ATTACH_LABELS, attachDropzoneProps } from "./components/attach-button";
export type {
  AttachButtonActions,
  AttachButtonProps,
  AttachLabels,
  AttachOptions,
  AttachSource,
  AttachTile,
} from "./components/attach-button";
// The chart kit, whole, from its subpath (`@eifi1/ui-kit/chart`, which names its parts):
// the chart shell and its palette, the treemap, the series chart with its zoom, legend,
// labels and facing-pair axes, the height every chart takes, and the pie chart.
export * from "./chart";
// 0.12.0: the QR code TwoFactorSetting draws its otpauth URI with (encoder in
// lib/qr-encode.ts — no dependency, see there).
export * from "./components/qr-code";
export * from "./components/alert-banner";
export * from "./components/toggle-group";
// 0.58: one answer from a few — the segmented ToggleGroup from `md` up, a Select on a phone
// (keksdose's HeaderChoice and SL-18 Choice, hand-rolled twice).
export * from "./components/choice-field";
// A wrapping set of links/buttons marked `aria-current` — Tabs-like looks, not tabs.
export * from "./components/nav-pills";
// A pill carrying one VALUE — inert, a link, or a toggle, depending on which prop it is
// given — and the list field built from it. Distinct from Button on purpose: a row of
// buttons reads as "choose an action", a row of chips as "here are the things".
export * from "./components/chip";
// 0.49.0 (KIT-8): five domain-free status kinds and their tones — Chip/StatusDot `status`.
export { statusTone, STATUS_KINDS } from "./lib/status-tone";
export type { StatusKind, StatusTone } from "./lib/status-tone";
// ChipInput's own module since MOD-9: it renders Chip, so chip.tsx re-exports only its types.
export * from "./components/chip-input";
export * from "./components/wizard-stepper";
export * from "./components/hover-menu";
export * from "./components/modal";
export * from "./components/full-bleed-dialog";
export * from "./components/grouped-picker";
export * from "./components/file-dropzone";
export * from "./components/mini-calendar";
// Named, not `*`: `heatmapLevel` is CalendarHeatmap's own since 0.53 (API-4).
export {
  CalendarHeatmap,
  DEFAULT_CALENDAR_HEATMAP_LABELS,
  heatmapWindowEnd,
  type CalendarHeatmapLabels,
  type CalendarHeatmapDatum,
  type CalendarHeatmapDay,
  type CalendarHeatmapProps,
} from "./components/calendar-heatmap";
export * from "./components/date-picker";
export * from "./components/tree-view";
// 0.8.0 layout and feedback primitives the apps hand-rolled or took from shadcn/Radix.
export * from "./components/description-list";
// The Save / Cancel row forms and dialogs end in, and the editable line-item repeater
// (journal lines, lease components, invoice positions). 0.12.0.
export * from "./components/form-actions";
// 0.18: lock every opted-in commit under one provider, the reason in its tooltip
// (Kurvenschmiede 2). `useCommitReason` stays internal.
// 0.33: a lock says its source, and a control can be exempt from one
// (docs/billing-harmonization.md §12.36): the kinds, the holds, `CommitScope`,
// `COMMIT_EXCEPT_BILLING` and the pure `writeLockFor`.
export {
  WriteLockProvider,
  useWriteLock,
  writeLockFor,
  COMMIT_EXCEPT_BILLING,
  DEFAULT_WRITE_LOCK_LABELS,
} from "./components/write-lock";
// 0.46 (kastlan K4): the offline lock's scope and its source (the kind, `OFFLINE_LOCK`, left
// the surface in 0.53: it is the string "offline").
export { COMMIT_EXCEPT_OFFLINE, useOfflineWriteLock } from "./components/write-lock";
export type {
  WriteLock,
  WriteLockLabels,
  WriteLockProviderProps,
  WriteLockKind,
  WriteLockHold,
  CommitScope,
} from "./components/write-lock";
// 0.18: the parts both apps' admin rosters repeat (Kurvenschmiede 6).
export {
  RoleChip,
  AccountStateChip,
  DateMark,
  dateColumn,
  DEFAULT_ACCOUNT_STATE_LABELS,
  ACCOUNT_STATE_TONES,
} from "./components/account-chips";
export type {
  RoleChipProps,
  RoleDefinition,
  RoleVocabulary,
  AccountState,
  AccountStateLabels,
  AccountStateChipProps,
  DateMarkProps,
  DateColumnOptions,
} from "./components/account-chips";
// 0.42 (docs/admin-harmonization.md §2.1): the role in the account menu's header, a link
// to the role's tool (`RoleDefinition.href`).
export { AccountRoleChip } from "./components/account-chips";
export type { AccountRoleChipProps } from "./components/account-chips";
// 0.18: the cold-start notice keksdose built (#199), for every app: the corner notice
// that explains the wait (its framework-free watchdog is lib/server-wake).
export { ServerWakeNotice, useServerWakeStage, DEFAULT_SERVER_WAKE_LABELS } from "./components/server-wake";
export type { ServerWakeLabels, ServerWakeNoticeProps } from "./components/server-wake";
// 0.18: sharing — grantees, roles, pending grants, candidates (Kurvenschmiede 1).
export { ShareCard, ShareDialog, SharePanel, DEFAULT_SHARE_CARD_LABELS } from "./components/share-card";
export type {
  ShareCardProps,
  ShareDialogProps,
  SharePanelProps,
  ShareCardLabels,
  ShareRole,
  ShareGrantee,
  SharePendingGrant,
  ShareCandidate,
  ShareAddRequest,
} from "./components/share-card";
export * from "./components/line-items";
export * from "./components/progress-bar";
// Named: skeleton.tsx also holds SKELETON_CLASS, the look StatTile shares — internal.
export { Skeleton } from "./components/skeleton";
export type { SkeletonProps, SkeletonShape } from "./components/skeleton";
// 0.48 (keksdose dev #628): the table/list loading preset, one status label.
export { TableSkeleton } from "./components/table-skeleton";
export type { TableSkeletonProps } from "./components/table-skeleton";
// 0.55 (keksdose's page outline, app/page-skeleton.tsx): PageHeader's outline at its own metrics.
export { PageHeaderSkeleton } from "./components/page-header-skeleton";
export type { PageHeaderSkeletonProps } from "./components/page-header-skeleton";
// 0.12.0: a centred spinner with words, signed figures and deltas, a render-error fallback.
export * from "./components/loading-state";
export * from "./components/signed-amount";
export * from "./components/error-boundary";
export * from "./components/copy-button";
export { AuthedImage, DEFAULT_AUTHED_IMAGE_LABELS } from "./components/authed-image";
export type { AuthedImageProps, AuthedImageLabels } from "./components/authed-image";
// Named, not `*`: `splitFileName` is ImageGrid's own since 0.53 (API-4).
export {
  ImageGrid,
  DEFAULT_IMAGE_GRID_LABELS,
  type ImageGridLabels,
  type ImageGridProps,
} from "./components/image-grid";
export * from "./components/lightbox";
// 0.59 (keksdose #505): a picture shown inline that zooms where it is — fitted to the width,
// pinch and two-finger pan, ⌘/Ctrl + wheel, the + − 0 keys and buttons, double-tap to 100 %.
export { ZoomableImage, DEFAULT_ZOOMABLE_IMAGE_LABELS } from "./components/zoomable-image";
export type { ZoomableImageProps, ZoomableImageLabels } from "./components/zoomable-image";
export * from "./components/button-group";
export * from "./components/table";
export * from "./components/sort-strip";
export * from "./components/separator";
// Named: scroll-area.tsx also holds the overflow hook and scrollbar class Table shares.
export { ScrollArea } from "./components/scroll-area";
export type { ScrollAreaProps } from "./components/scroll-area";
// 0.10.0 rows, menu rows, text primitives and page chrome the apps drew by hand.
export * from "./components/list";
// 0.58 (keksdose SL-10): rows the app orders by hand — "Move up" / "Move down", Alt+arrows,
// the focus kept on the moved row and the move announced.
export { useReorder, DEFAULT_REORDER_LABELS } from "./components/reorder";
export type {
  ReorderDrag,
  ReorderDragHandleProps,
  ReorderDropZoneProps,
  ReorderLabels,
  ReorderRow,
  ReorderRowProps,
  UseReorderOptions,
  UseReorderReturn,
} from "./components/reorder";
// 0.67 (Kurvenschmiede): useReorder's `drag`, and the line a dragged row would land on for
// a row that is not a ListItem.
export { DropLine } from "./components/drop-line";
export type { DropLineEdge, DropLineProps } from "./components/drop-line";
// 0.59 (keksdose 846423e6): the focus when a row LEAVES its list — a ticked item folded into
// "Done" — goes to the same control in the next row, else the previous, else a fallback.
export { useRowLeaves } from "./hooks/use-row-leaves";
export type { RowLeavesProps, UseRowLeavesOptions, UseRowLeavesReturn } from "./hooks/use-row-leaves";
export * from "./components/menu-item";
export * from "./components/text";
export * from "./components/status-dot";
export * from "./components/page-header";
export * from "./components/breadcrumbs";
// The one inline link (kastlan's EntityLink / CellLink / legal and source links), through
// `<UiKitProvider linkComponent>`. Named: the file also holds the kit's internal link picker.
export { TextLink } from "./components/text-link";
// The provider's router link, the line all four apps wrote (0.67, A13).
export { routerLink } from "./components/router-link";
// A failed request to the app's own API as one sentence (0.67, A14): Kurvenschmiede's
// `apiErrorMessage`, which all four apps had in some form.
export { describeApiFailure, useDescribeApiFailure, DEFAULT_API_FAILURE_LABELS } from "./lib/api-failure";
export type { ApiFailureLabels, DescribeApiFailureOptions } from "./lib/api-failure";
// A slider with its typed number beside it (0.67, A19): Kurvenschmiede's SliderField, which
// Staunlabor copied.
export { SliderField } from "./components/slider-field";
export type { SliderFieldProps } from "./components/slider-field";
// A read with nothing to draw — offline, failed with a Try again, loading — never the empty
// state (0.67, A17): keksdose's QueryState and CardPending, kastlan's useQueryGate.
export {
  QueryState,
  CardPending,
  UnreadyCard,
  isQueryUnready,
  DEFAULT_QUERY_STATE_LABELS,
} from "./components/query-state";
export type {
  QueryStateProps,
  CardPendingProps,
  UnreadyCardProps,
  QueryStateQuery,
  QueryStateLabels,
} from "./components/query-state";
export type {
  TextLinkProps,
  TextLinkRenderProps,
  TextLinkTone,
  TextLinkUnderline,
  TextLinkCurrent,
} from "./components/text-link";
// The toast layer over sonner (an OPTIONAL peer, loaded lazily): `toast` mirrors sonner's
// API so apps migrate by swapping the import; `<Toaster>` carries the placement, theme,
// tones and z-index both apps had wired by hand.
export { toast, Toaster, DEFAULT_TOAST_LABELS } from "./components/toast";
export type {
  ToastId,
  ToastAction,
  ToastOptions,
  ToastPromiseOptions,
  ToastUndoOptions,
  ToastRedoOptions,
  ToastLabels,
  ToastPosition,
  ToastSwipeDirection,
  ToasterOffset,
  ToasterProps,
} from "./components/toast";
// Translation review (0.19): the presentational page parts (the pure logic is
// lib/translation-review).
export {
  TranslationReviewPanel,
  TranslationReviewEditor,
  ReviewStatusChip,
  TranslationProgress,
  TranslationLocaleTabs,
  TranslationExportButton,
  REVIEW_STATUS_TONES,
  DEFAULT_TRANSLATION_REVIEW_LABELS,
} from "./components/translation-review";
export type {
  TranslationReviewPanelProps,
  TranslationReviewEditorProps,
  ReviewStatusChipProps,
  TranslationProgressProps,
  TranslationLocaleTab,
  TranslationLocaleTabsProps,
  TranslationExportButtonProps,
  TranslationReviewLabels,
  TranslationReviewSaveInfo,
  TranslationReviewOrigin,
  TranslationReviewGroupBy,
} from "./components/translation-review";
// The legal pages' shell (0.19, H10): Imprint, Privacy Policy, Terms in every app.
// 0.28 (docs/legal-harmonization.md): the shared wording, the page frame, the kit's
// sections, the public footer and the terms checkbox.
export {
  LegalLayout,
  LegalSection,
  LegalLinks,
  LegalFooter,
  DEFAULT_LEGAL_LABELS,
  LEGAL_HREFS,
  legalOperatorText,
  useLegalLabels,
} from "./components/legal";
export type {
  LegalLabels,
  LegalBrowserStandardEntries,
  LegalLink,
  LegalLinksProps,
  LegalSectionProps,
  LegalLayoutProps,
  LegalFooterProps,
  LegalOperator,
  LegalOperatorText,
  LegalPageKey,
  LegalInfoPageKey,
  LegalTextSectionLabels,
  LegalOperatorSectionLabels,
  LegalFramedSectionLabels,
  LegalDisclaimerSectionLabels,
} from "./components/legal";
export { LegalPage, LegalKitSection, LegalAcceptCheckbox, LEGAL_SKELETON } from "./components/legal-page";
export type {
  LegalPageProps,
  LegalKitSectionProps,
  LegalKitSectionKey,
  LegalAcceptCheckboxProps,
  LegalSkeletonEntry,
  LegalSkeletonPage,
  LegalSectionOwner,
  LegalDisclaimerVariant,
} from "./components/legal-page";
// 0.55's `ConsentAgainNotice` (a consent asked again after its text changed) and its
// `consentAgain` words left in 0.67 (deprecated in 0.66, refactor audit 2026-11-22, API-3):
// keksdose's price pool asks nothing again since 2026-11-08, and no other app asked.
// 0.58 (keksdose's legal audit, legal decision 10): the in-app half of a change's notice —
// a banner per announcement from `GET /api/v1/legal/changes` until it takes effect.
export { LegalChangeNotice } from "./components/legal-change-notice";
export type { LegalChangeAnnouncement, LegalChangeNoticeProps } from "./components/legal-change-notice";
// 0.32.0 (docs/text-size-harmonization.md): the appearance settings' words, and a row's
// actions, one of the behaviours at Large (§4, §10.7–10.9).
export { DEFAULT_APPEARANCE_LABELS, useAppearanceLabels } from "./components/appearance-labels";
export type { AppearanceLabels } from "./components/appearance-labels";
// 0.46 (keksdose's date format, lifted): the preference, its resolver and renderer, the
// provider's formatter for it, and the settings field.
export {
  DATE_FORMAT_PREFERENCES,
  isDateFormatPreference,
  resolveDateFormat,
  formatDateWithPreference,
  // 0.52 (refactor audit 2026-10-30, DUP-2): a timestamp, the preference's date and the language's clock.
  formatDateTimeWithPreference,
  dateFormatSample,
  dateFormatterFor,
} from "./lib/date-format";
export type { DateFormatPreference, DateFormatOptions, ResolvedDateFormat } from "./lib/date-format";
export { DateFormatSetting } from "./components/date-format-setting";
export type { DateFormatSettingProps } from "./components/date-format-setting";
export {
  RowActions,
  rowActionsColumn,
  DEFAULT_ROW_ACTIONS_LABELS,
  // 0.47.0 (keksdose N17): a hand-built table's actions heading and cell.
  RowActionsHead,
  ROW_ACTIONS_CELL_CLASS,
} from "./components/row-actions";
export type {
  RowAction,
  RowActionList,
  RowActionsLabels,
  RowActionsProps,
  RowActionsCollapse,
  RowActionsSize,
  RowActionsColumnOptions,
  RowActionsHeadProps,
  RowActionTone,
  // 0.49 KIT-12: a danger action's confirmation words.
  RowActionConfirm,
} from "./components/row-actions";
// 0.22.0: the inputs round (kastlan's, keksdose's and Kurvenschmiede's audits).
export * from "./components/checkbox-group";
export * from "./components/one-time-code-input";
export * from "./components/language-select";
export * from "./components/tile-radio";
export * from "./components/inline-edit-field";
export * from "./components/country-select";
export * from "./components/iban-input";
export * from "./components/phone-input";
// 0.23.0, the apps' 0.22 adoption round: the label strip over custom content (keksdose G8).
export * from "./components/field-strip";
// Paste or drop a table, give each column a role (Kurvenschmiede's columns input,
// keksdose's import map step). The lexer itself stays in `@eifi1/ui-kit/table-text`.
export * from "./components/column-mapper";

// ── data-table suite ─────────────────────────────────────────────────────────
// DataTable, its sort, filters, pagination and cells, and a server table's state held by its
// owner, URL-synced. Named here since 0.72, which deprecates `@eifi1/ui-kit/data-table`: this
// file re-exported that entry whole, and the tags on its specifiers would have struck these
// names through as well (refactor audit 2026-12-08, API-5). A Router is needed only for a
// table with `urlSync` (0.49, KIT-3).
export * from "./components/data-table-labels";
export * from "./components/data-table-sort";
export * from "./components/data-table-filters";
export * from "./components/data-table-pagination";
export { FilterPopover, type FilterPopoverProps } from "./components/data-table-filter-popover";
// `SortState` comes from data-table-sort above; re-exporting the module wholesale would
// collide with it, which is why these are named.
export { DataTable, DEFAULT_DATA_TABLE_SORT_LABELS } from "./components/data-table";
export type {
  DataTableSortLabels,
  DataTableColumn,
  // The types of a column's `cellProps` and `headProps` (refactor audit 2026-10, MOD-5).
  DataTableCellProps,
  DataTableHeadProps,
  DataTableProps,
  ServerPagination,
  FilterState,
  MobileSwipeActions,
  DataTableDensity,
  DataTableChrome,
  DataTableRowAction,
  DataTableDesktopSwipeActions,
} from "./components/data-table";
// 0.48 (keksdose dev #605): a `groupBy` level (also `mobileGroupBy`'s) and the `loadMore` footer.
export type { DataTableGroupBy, DataTableLoadMore } from "./components/data-table-groups";
// 0.48.2 (keksdose dev #632): `virtualize`'s options.
export type { DataTableVirtualize } from "./components/data-table-virtual";
export * from "./components/data-table-cells";
export { useTableUrlState } from "./components/use-table-state";
export type {
  TableUrlState,
  TableUrlSync,
  TableUrlStateProps,
  UseTableUrlStateOptions,
  UseTableUrlStateReturn,
} from "./components/use-table-state";

// ── shell (composable app chrome) ────────────────────────────────────────────
// Whole, from `@eifi1/ui-kit/shell`: the top bar and its controls, AppShell, the switchers
// and AuthLayout, and (0.31.0) the router-aware parts of settings and landing —
// SettingsLayout with its route, focus, section, context, heading and catalogue;
// PublicHeader, RootEntry, RedirectIfAuthed and the last-visited page.
export * from "./shell";
// 0.29.0 (docs/auth-harmonization.md): kastlan's company switcher.
export { CompanySwitcher, DEFAULT_COMPANY_SWITCHER_LABELS } from "./shell/company-switcher";
export type { CompanySwitcherProps, CompanySwitcherLabels, CompanySwitcherCompany } from "./shell/company-switcher";

// ── feedback ─────────────────────────────────────────────────────────────────
// The form somebody files a report with, and the parts an inbox is built from:
// the status vocabulary both apps share value for value, the policy about what a
// row may move to from where it stands, and the look of a status control, a
// category badge and an opened report. The app still wires its own API, columns
// and strings — see the note at the top of `feedback-inbox.tsx` for what is
// deliberately left to it. Whole, from `@eifi1/ui-kit/feedback`, which also has 0.27.0's
// harmonization (docs/feedback-harmonization.md): the record, menu, table, detail and
// crash reporter.
export * from "./feedback";

// ── multi-step wizard ────────────────────────────────────────────────────────
// The engine (step machine, validators, collected data), the chrome around it
// (indicator + nav bar + cancel confirm) and the review step it ends on.
// `components/wizard-stepper` next door is a different, much smaller thing: a bare
// step indicator for a two-step import flow, with no engine.
//
// `wizard-field` was removed here rather than kept as stock: it held a
// `WizardField`/`WizardSelectField` pair that had never been rendered in any app — a
// field group nothing was built from, which this comment used to advertise. A design
// system may carry stock; untested stock nothing has ever rendered is not stock, it is
// a liability with an export. The react-hook-form bridge to the Next gate
// (`useRhfWizardStep`) is NOT here either: it left the barrel in 0.4.x so the barrel
// imports no react-hook-form, and came back in 0.11 under `@eifi1/ui-kit/rhf`
// (src/rhf.ts), where the optional peer is that subpath's alone.
// Whole, from `@eifi1/ui-kit/wizard`.
export * from "./wizard";

// ── guided tours ─────────────────────────────────────────────────────────────
export * from "./tour";

// ── command palette / global search ──────────────────────────────────────────
// The palette, its pure matcher and the ⌘K search on it. The list fold every search box
// shares is lib/text-match, above. Named here since 0.72, which deprecates
// `@eifi1/ui-kit/search` (API-5, as the data-table suite above).
export * from "./search/command-palette";
// Named, not `*`: 0.53 took `SEARCH_TIER_POINTS` and `normalizeSearchText` off the surface
// (deprecated in 0.52, refactor audit 2026-10-30, API-4); the index keeps them.
export {
  createSearchIndex,
  type SearchEntry,
  type SearchMatchField,
  type SearchHit,
  type SearchIndexOptions,
  type SearchIndex,
} from "./search/search-index";
export * from "./search/global-search";

// ── auth ─────────────────────────────────────────────────────────────────────
// 0.29.0 (docs/auth-harmonization.md): sign-in, sign-up and the signed-out pages — forms
// that take callbacks and never send a request themselves. The person-name order of each
// language is lib/person-name, kastlan's company switcher is in the shell section.
export { SignInForm, DEFAULT_SIGN_IN_LABELS } from "./auth/sign-in-form";
export type {
  SignInFormProps,
  SignInLabels,
  SignInAnswer,
  SignInStep,
  SignInAction,
  SignInCredentials,
  SignInCodeValues,
  SignInNewPasswordValues,
} from "./auth/sign-in-form";
export { RegisterForm, DEFAULT_REGISTER_LABELS } from "./auth/register-form";
export type { RegisterFormProps, RegisterLabels, RegisterValues } from "./auth/register-form";
export { CompleteNameDialog, DEFAULT_COMPLETE_NAME_LABELS } from "./auth/complete-name-dialog";
export type { CompleteNameDialogProps, CompleteNameLabels, CompleteNameValues } from "./auth/complete-name-dialog";
export { taggedEmail } from "./auth/email-tag";
// 0.54 (kastlan reuse audit 2026-11-02, proposal 4): `billingRefusalText`, a billing
// refusal's words, which every app mapped from the code by hand.
export { isAuthError, authErrorCode, isBillingError, billingRefusalText } from "./auth/auth-errors";
export type { AuthErrorCode } from "./auth/auth-errors";
export { ForgotPasswordForm, DEFAULT_FORGOT_PASSWORD_LABELS } from "./auth/forgot-password-form";
export type { ForgotPasswordFormProps, ForgotPasswordLabels } from "./auth/forgot-password-form";
export { ResetPasswordForm, DEFAULT_RESET_PASSWORD_LABELS } from "./auth/reset-password-form";
export type {
  ResetPasswordFormProps,
  ResetPasswordLabels,
  ResetPasswordCheck,
  ResetPasswordValues,
  ResetPasswordResult,
} from "./auth/reset-password-form";
export { VerifyEmailStatus, EmailVerificationBanner, DEFAULT_VERIFY_EMAIL_LABELS } from "./auth/verify-email";
export type {
  VerifyEmailStatusProps,
  EmailVerificationBannerProps,
  VerifyEmailLabels,
  VerifyEmailFailure,
} from "./auth/verify-email";
export { NotFoundPage, DEFAULT_NOT_FOUND_LABELS } from "./auth/not-found-page";
export type { NotFoundPageProps, NotFoundLabels } from "./auth/not-found-page";
export { AcceptInvitation, DEFAULT_ACCEPT_INVITATION_LABELS } from "./auth/accept-invitation";
export type {
  AcceptInvitationProps,
  AcceptInvitationLabels,
  AcceptInvitationResult,
  AcceptInvitationFailure,
} from "./auth/accept-invitation";
export type { AuthHeadingLevel } from "./auth/status-parts";
// 0.30.0: a rate limit and its wait, and the codes the account, billing and demo calls
// answer with.
export { isRateLimited, retryAfterSeconds } from "./auth/auth-errors";
export type {
  AccountErrorCode,
  BillingErrorCode,
  BillingRefusalTextOptions,
  DemoErrorCode,
  KitErrorCode,
} from "./auth/auth-errors";

// ── account ──────────────────────────────────────────────────────────────────
// In account/ since 0.34, beside the other account cards (MOD-8, refactor audit 2026-10):
// the profile, password and two-factor cards, and (0.12.0) the fourth account section,
// the passkeys.
export * from "./account/account-settings";
export * from "./account/passkeys-setting";
// 0.30.0 (docs/user-admin-harmonization.md): the account's own settings — email change,
// sessions, deletion, export. Callbacks only; the confirmation level is the server's.
export { EmailChangeSetting, DEFAULT_EMAIL_CHANGE_LABELS } from "./account/email-change-setting";
export type {
  EmailChangeSettingProps,
  EmailChangeLabels,
  EmailChangeValues,
  EmailChangeAction,
} from "./account/email-change-setting";
export { SessionsSetting, DEFAULT_SESSIONS_LABELS } from "./account/sessions-setting";
export type {
  SessionsSettingProps,
  SessionsLabels,
  SessionItem,
  SessionId,
  SessionsAction,
} from "./account/sessions-setting";
export { DeleteAccountSetting, DEFAULT_DELETE_ACCOUNT_LABELS } from "./account/delete-account-setting";
export type {
  DeleteAccountSettingProps,
  DeleteAccountLabels,
  DeleteAccountValues,
  DeletionMode,
  DeleteAccountConsequence,
} from "./account/delete-account-setting";
export { DataExportSetting, DEFAULT_DATA_EXPORT_LABELS } from "./account/data-export-setting";
export type { DataExportSettingProps, DataExportLabels, DataExportFile } from "./account/data-export-setting";

// ── admin ────────────────────────────────────────────────────────────────────
// 0.30.0 (docs/user-admin-harmonization.md): the admin user list and its actions, and the
// invitations panel. Callbacks only; the confirmation level is the server's.
export {
  useUserRosterColumns,
  UserIdentityCell,
  UserRowActions,
  userRosterSort,
  USER_ROSTER_SORT_KEYS,
  USER_ROSTER_PAGE_SIZE,
  USER_ROSTER_MAX_PAGE_SIZE,
  DEFAULT_USER_ROSTER_LABELS,
} from "./admin/user-roster";
export type {
  UserRosterRow,
  AdminUserStateFields,
  RosterState,
  UserRosterSortKey,
  UserRosterLabels,
  UserIdentityCellProps,
  UserRowAction,
  UserRowActionList,
  UserRowActionsProps,
  RoleEditing,
  UserRosterColumnsOptions,
} from "./admin/user-roster";
export { RoleSelect, RolesEditor, DEFAULT_ROLE_SELECT_LABELS } from "./admin/role-select";
export type { RoleSelectProps, RolesEditorProps, RoleSelectLabels, RoleLock, RoleLockCode } from "./admin/role-select";
export { ReviewerScopeEditor, DEFAULT_REVIEWER_SCOPE_LABELS } from "./admin/reviewer-scope-editor";
export type {
  ReviewerScope,
  ReviewerScopeArea,
  ReviewerScopeLanguage,
  ReviewerScopeLabels,
  ReviewerScopeEditorProps,
} from "./admin/reviewer-scope-editor";
export {
  ADMIN_ACTION_CONFIRM_CODES,
  AdminActionConfirm,
  DEFAULT_ADMIN_ACTION_LABELS,
} from "./admin/admin-action-confirm";
export type {
  AdminConfirmLevel,
  AdminActionConfirmValues,
  AdminActionTarget,
  AdminActionLabels,
  AdminActionConfirmProps,
} from "./admin/admin-action-confirm";
export { AdminActionLog, ADMIN_ACTION_KINDS, DEFAULT_ADMIN_ACTION_LOG_LABELS } from "./admin/admin-action-log";
export type {
  AdminActionKind,
  AdminActionLogEntry,
  AdminActionLogLabels,
  AdminActionLogPaging,
  AdminActionLogProps,
  // 0.34 (docs/user-admin-harmonization.md §11): a log target that is not a person, and
  // the app's noun for its groups.
  AdminGroupTarget,
  AdminOtherTarget,
  AdminGroupNoun,
} from "./admin/admin-action-log";
export { TransferOwnershipDialog, DEFAULT_TRANSFER_OWNERSHIP_LABELS } from "./admin/transfer-ownership-dialog";
export type {
  TransferCandidate,
  TransferUnavailable,
  TransferValues,
  TransferOwnershipLabels,
  TransferOwnershipDialogProps,
} from "./admin/transfer-ownership-dialog";
export { InvitationsPanel, DEFAULT_INVITATIONS_LABELS } from "./admin/invitations-panel";
export type {
  InvitationStatus,
  InvitationRow,
  InvitationDraft,
  InvitationSentAnswer,
  InvitationScope,
  InvitationsLabels,
  InvitationsPanelProps,
} from "./admin/invitations-panel";
export type { AdminPerson } from "./admin/admin-parts";
// 0.42.0 (docs/admin-harmonization.md §3.1): the admin area's template — its words, the
// shared sections and the catalogue helper, the 403 page, the overview and its tiles fed
// by `GET /admin/attention`, and the Tools list. The menu row is `./shell`'s.
export { DEFAULT_ADMIN_AREA_LABELS, useAdminAreaLabels } from "./admin/admin-area-labels";
export type { AdminAreaLabels, AdminTileLabels, AdminSharedSection } from "./admin/admin-area-labels";
export { ADMIN_SECTIONS, adminSections } from "./admin/admin-sections";
export type { AdminSectionDefinition, AdminOwnSection, AdminSectionsOptions } from "./admin/admin-sections";
// 0.43.0 (keksdose): the section order as ids, and the narrowed `leaveOut`.
export { adminSectionOrder } from "./admin/admin-sections";
export type { AdminSectionPlace, AdminSectionOrderOptions, AdminKeptSection } from "./admin/admin-sections";
export { AdminForbidden } from "./admin/admin-forbidden";
export type { AdminForbiddenProps } from "./admin/admin-forbidden";
export { AdminOverview, AttentionTile, DEFAULT_ADMIN_ATTENTION_HREFS, adminWaitingCount } from "./admin/admin-overview";
export type {
  AdminAttention,
  AdminAttentionTile,
  AdminExtraTile,
  AdminOverviewProps,
  AttentionTileProps,
  // 0.46 (Kurvenschmiede 1): the feedback tiles with the kit's words.
  AdminFeedbackTile,
  AdminFeedbackTileKey,
  AdminOwnTile,
} from "./admin/admin-overview";
export { AdminToolLinks } from "./admin/admin-tool-links";
export type { AdminToolLink, AdminToolLinksProps } from "./admin/admin-tool-links";
// 0.45.0 (docs/admin-harmonization.md §9.2.4): "Send a test mail to me".
export { MailTestCard, DEFAULT_MAIL_TEST_CARD_LABELS, MAIL_TEST_ANCHOR } from "./admin/mail-test-card";
export type { MailTestCardProps, MailTestCardLabels, MailTestAnswer } from "./admin/mail-test-card";
// 0.33.0: the operator's plan parts (docs/billing-harmonization.md §14.12).
export { usePlanColumn, PlanChangeConfirm, usePlanChangeResult, DEFAULT_PLAN_CHANGE_LABELS } from "./admin/plan-change";
export type {
  PlanChangeLabels,
  PlanColumnOptions,
  PlanColumnUsage,
  PlanChange,
  PlanChangeConfirmProps,
  PlanChangeOutcome,
  PlanChangeTone,
  PlanChangeLine,
  PlanChangeResultOptions,
} from "./admin/plan-change";

// ── billing ──────────────────────────────────────────────────────────────────
// 0.32.0: plans, standing, banners, the limit notice (docs/billing-harmonization.md §7).
export { DEFAULT_BILLING_LABELS, useBillingLabels, SUBSCRIPTION_STATUSES } from "./billing/billing-labels";
export type { BillingLabels, SubscriptionStatus } from "./billing/billing-labels";
export { BILLING_INTERVALS, planPrice, minorToMajor, formatPlanPrice, billingCurrencyFor } from "./billing/plan-price";
export type {
  BillingInterval,
  BillingCurrency,
  PlanIntervalPrices,
  PlanPrices,
  PlanPriceAnswer,
} from "./billing/plan-price";
export { PlanCard, PlanPicker, GrantWarningConfirm } from "./billing/plan-card";
export type {
  BillingPlan,
  PlanRelation,
  PlanCardProps,
  PlanPickerProps,
  PlanChoice,
  GrantWarningConfirmProps,
} from "./billing/plan-card";
export { SubscriptionStatusChip, SUBSCRIPTION_STATUS_TONES } from "./billing/subscription-status-chip";
export type { SubscriptionStatusChipProps } from "./billing/subscription-status-chip";
export { BillingBanner } from "./billing/billing-banner";
export type { BillingBannerProps, BillingBannerKind } from "./billing/billing-banner";
export { PlanLimitNotice, planLimitMailto } from "./billing/plan-limit-notice";
export type { PlanLimitNoticeProps } from "./billing/plan-limit-notice";
export { isPlanLimit } from "./billing/plan-limit";
export type { PlanLimitRefusal } from "./billing/plan-limit";
// 0.33.0: sources name their kind, the combined lock holds them all, and billing's is one
// hook (docs/billing-harmonization.md §12.36).
export { combineWriteLocks, useBillingLockReason, useBillingWriteLock } from "./billing/billing-lock";
export type { WriteLockSource, CombinedWriteLock, BillingLockReasonOptions } from "./billing/billing-lock";
export { billingLockAt, isBillingReadOnly, billingDaysLeft } from "./billing/billing-standing";
export type { BillingStanding } from "./billing/billing-standing";
export { SubscriptionActions } from "./billing/subscription-actions";
export type { SubscriptionActionsProps } from "./billing/subscription-actions";
// 0.33.0, billing's round 0.33 (docs/billing-harmonization.md §14):
// the way back from a checkout and its "processing", router-agnostic (§14.4).
export {
  CHECKOUT_RETURN_PARAM,
  CHECKOUT_RETURN_VALUE,
  isCheckoutReturn,
  withoutCheckoutReturn,
  checkoutReturnUrl,
} from "./billing/checkout-return";
export { checkoutFingerprint, noteCheckoutStarted, useCheckoutProcessing } from "./billing/checkout-processing";
export type { CheckoutOverview, CheckoutProcessingOptions } from "./billing/checkout-processing";
// The link to the pay page and Paddle's locale (§14.4); the page itself ships as dist/pay/.
export { paddleLocale, payPageUrl } from "./billing/pay-page";
export type { PaddleEnvironment } from "./billing/pay-page";
// 0.39 (§15.2.6): the apps every pay page serves, by their `billing_app` tag.
export { PAY_PAGE_APPS } from "./billing/pay-page";
export type { PayPageApp } from "./billing/pay-page";
// The API's shapes the parts read, server-kit 0.7's (§4, §14.5), and the plan limit as
// a toast (§14.11).
export type { BillingOverview, SubscriptionSource, PortalTarget, PortalRequest } from "./billing/billing-overview";
export { usePlanLimitToast } from "./billing/plan-limit-toast";
export type { PlanLimitToastOptions } from "./billing/plan-limit-toast";
// 0.39 (§15.2.10): the payer's plan switch, its shapes, and what the payer pays.
export { PlanSwitchConfirm } from "./billing/plan-switch";
export type { PlanSwitchConfirmProps, PlanSwitchSide } from "./billing/plan-switch";
export type { PaidPrice, PlanSwitchRequest, PlanSwitchPreview } from "./billing/billing-overview";
// 0.42 (§16): the portal for the buyer only, the in-app cancel, the permanent-grant warning.
export { isPermanentGrant } from "./billing/billing-overview";
export type { BillingPortalAccess } from "./billing/billing-overview";
export { CancelSubscriptionConfirm } from "./billing/cancel-subscription";
export type { CancelSubscriptionConfirmProps } from "./billing/cancel-subscription";
// 0.43 (§17): the provider's portal in a new tab; the in-app cancel's follow-up.
export { openProviderPage } from "./billing/provider-page";
export type { OpenProviderPageOptions, ProviderPageWay } from "./billing/provider-page";
export { useCancelRequest } from "./billing/cancel-request";
export type { CancelRequest, CancelRequested, CancelRequestView } from "./billing/cancel-request";
// 0.55 (§7, Marcel 2026-11-04; kastlan reuse audit 2026-11-02, proposal 3): the
// subscription's standing in one line, and what is used of each limit.
export { SubscriptionStanding, subscriptionStanding } from "./billing/subscription-standing";
export type { SubscriptionStandingOverview, SubscriptionStandingProps } from "./billing/subscription-standing";
export { UsageMeter } from "./billing/usage-meter";
export type { UsageMeterProps } from "./billing/usage-meter";
// The operator's plan parts (§14.12) are admin/plan-change, in the admin section.

// ── settings ─────────────────────────────────────────────────────────────────
// 0.31.0 (docs/settings-harmonization.md): the settings page and the admin page on one
// shell. The router-aware layout with its
// route and focus hooks, and the router-free section, context, heading level and catalogue,
// come with `./shell` above (also `@eifi1/ui-kit/shell`).
export { DEFAULT_SETTINGS_LABELS, useSettingsLabels } from "./settings/settings-labels";
export type { SettingsLabels, SettingsGroupLabels, SettingsCoreGroup } from "./settings/settings-labels";
// 0.36.0 (§11): "Reset this device's settings" — the registry the kit's stores, provider
// and shell join on their own and an app adds its own device keys to, and the card, the
// appearance group's last.
export { registerDeviceSetting, deviceSettings, resetDeviceSettings } from "./lib/device-settings";
export type { DeviceSetting, DeviceSettingKind } from "./lib/device-settings";
export { DeviceResetSetting, DEVICE_RESET_ANCHOR, DEFAULT_DEVICE_RESET_LABELS } from "./settings/device-reset-setting";
export type { DeviceResetSettingProps, DeviceResetLabels } from "./settings/device-reset-setting";
// 0.61 (Marcel 2026-11-12: the kit owns them): which swipe does what, per list — the store,
// with the kit's two lists as surfaces and room for an app's own, and the card. keksdose's
// Settings → Interaction, moved in; Kurvenschmiede offers it for its inbox.
export {
  createSwipeSettingsStore,
  FEEDBACK_SWIPE_SURFACE,
  TRANSLATION_REVIEW_SWIPE_SURFACE,
  SWIPE_NONE,
} from "./settings/swipe-settings-store";
export type {
  SwipeActionOf,
  SwipeBinding,
  SwipeLadderMap,
  SwipeLadders,
  SwipeNone,
  SwipeSettingsLegacy,
  SwipeSettingsOptions,
  SwipeSettingsState,
  SwipeSettingsStore,
  SwipeSide,
  SwipeSlot,
  SwipeSurface,
  SwipeSurfaces,
} from "./settings/swipe-settings-store";
export { SwipeSetting, SWIPE_SETTING_ANCHOR, DEFAULT_SWIPE_SETTING_LABELS } from "./settings/swipe-setting";
export type { SwipeSettingProps, SwipeSettingLabels, SwipeSurfaceLabels } from "./settings/swipe-setting";
// The language follows the account (§6.2); since 0.32 so do the text size and the
// contrast (useAccountAppearance below, docs/text-size-harmonization.md §6).
export { useAccountLanguage, resolveAccountLanguage, matchOfferedLanguage } from "./settings/use-account-language";
export type {
  UseAccountLanguageOptions,
  AccountLanguage,
  AccountLanguageSource,
  ResolveAccountLanguageInput,
  ResolvedAccountLanguage,
} from "./settings/use-account-language";
export { useAccountAppearance } from "./settings/use-account-appearance";
export type {
  AppearanceSource,
  AccountAppearanceFields,
  DeviceAppearance,
  AccountAppearancePatch,
  ResolvedAccountAppearance,
  UseAccountAppearanceOptions,
  AccountAppearance,
} from "./settings/use-account-appearance";

// ── feature level and areas ──────────────────────────────────────────────────
// 0.71 (keksdose's "Simple / Enhanced"): how much of an app shows — a catalogue of its
// features by level and opt-in area, the provider on the account's stored choice, the
// hooks and the gate, and the settings card. `AccountFeatureProvider` is in /accounts.
export { defineFeatureCatalog, resolveFeatureSettings, levelReaches, featureOn } from "./features/feature-catalog";
export type {
  FeatureCatalog,
  FeatureEntry,
  FeatureSettings,
  StoredFeatureSettings,
  FeatureLevelOf,
  FeatureAreaOf,
  FeatureIdOf,
  FeatureEntryOf,
} from "./features/feature-catalog";
export {
  FeatureProvider,
  FeatureGate,
  useFeature,
  useFeatureSettings,
  useOptionalFeatureSettings,
} from "./features/feature-provider";
export type {
  FeatureProviderProps,
  FeatureGateProps,
  FeaturePatch,
  FeatureSettingsControl,
} from "./features/feature-provider";
export { FeatureLevelSetting, DEFAULT_FEATURE_LEVEL_SETTING_LABELS } from "./features/feature-level-setting";
export type {
  FeatureLevelSettingProps,
  FeatureLevelSettingLabels,
  FeatureChoiceText,
} from "./features/feature-level-setting";
// 0.71 (keksdose): "Getting started", the first steps ticked by the app's data.
export { OnboardingChecklist, DEFAULT_ONBOARDING_CHECKLIST_LABELS } from "./features/onboarding-checklist";
export type {
  OnboardingChecklistProps,
  OnboardingStep,
  OnboardingChecklistLabels,
} from "./features/onboarding-checklist";

// ── notifications ────────────────────────────────────────────────────────────
// 0.36.0 (docs/notifications-harmonization.md §4.2): the notification cards — the types
// the server answers (the kit keeps no list of its own), quiet hours with the zone picker,
// this device's push on its hook, the device list — and the signed-out unsubscribe page.
// Each card takes the app's request functions; the kit makes no request itself.
export { DEFAULT_NOTIFICATIONS_LABELS } from "./notifications/notifications-labels";
export type { NotificationsLabels, NotificationRegionLabels } from "./notifications/notifications-labels";
export type {
  DigestCadence,
  NotificationSwitches,
  NotificationTypesValue,
  NotificationTypeEntry,
  NotificationTypeGroup,
  NotificationSettingsPatch,
  PushDeviceItem,
  NotificationChannel,
} from "./notifications/notification-types";
export { NotificationTypesSetting } from "./notifications/notification-types-setting";
export type { NotificationTypesSettingProps } from "./notifications/notification-types-setting";
export { QuietHoursSetting } from "./notifications/quiet-hours-setting";
export type { QuietHoursSettingProps } from "./notifications/quiet-hours-setting";
// 0.46 (docs/notifications-harmonization.md §10.1, §10.3): the inbox list, the bell and
// the device-zone report (the account's zone is automatic only, amended 2026-10-20).
export { NotificationInbox, INBOX_BADGE_INTERVAL } from "./notifications/notification-inbox";
export type {
  NotificationInboxAction,
  NotificationInboxItem,
  NotificationInboxProps,
} from "./notifications/notification-inbox";
export { NotificationBell } from "./notifications/notification-bell";
export type { NotificationBellProps } from "./notifications/notification-bell";
// `deviceTimeZone` lives beside the report since 0.46.1 (keksdose N6; sign-up needs it).
export { useDeviceZoneReport, deviceTimeZone } from "./notifications/device-zone-report";
export type { DeviceZoneReportOptions } from "./notifications/device-zone-report";
export {
  usePushDevice,
  PUSH_SUBSCRIPTION_CHANGED,
  notifyPushSubscriptionChanged,
  pushSupported,
  PushDeviceError,
  // 0.62 (Marcel 2026-11-13): every sign-out releases this device's push, never rejecting.
  // 0.52's `releaseThisDevicePush`, which rejected, left in 0.67.
  dropPushSubscription,
} from "./notifications/use-push-device";
export type {
  PushDevice,
  UsePushDeviceOptions,
  PushSubscriptionInput,
  PushPermission,
  PushDeviceErrorCode,
} from "./notifications/use-push-device";
// 0.46 (NT:1028): the service worker re-registers a rotated subscription. A worker imports
// them from `@eifi1/ui-kit/push-worker` (§10.6 rule 5); the barrel keeps them too.
export {
  handlePushSubscriptionChange,
  resubscribeAfterChange,
  pushSubscriptionInput,
} from "./notifications/push-worker";
export type {
  PushReplaceInput,
  PushSubscriptionChangeOptions,
  PushSubscriptionChangeEventLike,
  PushResubscribeOutcome,
  PushWorkerScope,
} from "./notifications/push-worker";
export { PushDeviceSetting } from "./notifications/push-device-setting";
export type { PushDeviceSettingProps, PushDeviceAction } from "./notifications/push-device-setting";
export { PushDevicesSetting } from "./notifications/push-devices-setting";
export type { PushDevicesSettingProps } from "./notifications/push-devices-setting";
export { UnsubscribePanel, unsubscribeTokenType } from "./notifications/unsubscribe-panel";
export type { UnsubscribePanelProps } from "./notifications/unsubscribe-panel";
// 0.38.0 (docs/feedback-harmonization.md §9.11): the two feedback types' setting words.
// 0.46.1 (keksdose N9): `useFeedbackNotificationTypesLabels`, the words resolved, for `adminGroup`.
export {
  useFeedbackNotificationTypes,
  useFeedbackNotificationTypesLabels,
  DEFAULT_FEEDBACK_NOTIFICATION_TYPES_LABELS,
} from "./notifications/feedback-notification-types";
export type {
  FeedbackNotificationTypeId,
  FeedbackNotificationTypesLabels,
} from "./notifications/feedback-notification-types";

// ── landing ──────────────────────────────────────────────────────────────────
// 0.31.0 (docs/landing-demo-harmonization.md): the public landing page. Its router-aware parts — the header and the resume (RootEntry,
// RedirectIfAuthed, the last-visited page) — come with `./shell` above.
export { DEFAULT_LANDING_LABELS, useLandingLabels } from "./landing/landing-labels";
export type { LandingLabels } from "./landing/landing-labels";
export { accessAction, useAccessAction } from "./landing/access";
export type { AccessChoice, AccessLink, AccessLabels } from "./landing/access";
export { LandingActions } from "./landing/landing-actions";
export type { LandingActionsProps, LandingSession } from "./landing/landing-actions";
// 0.68 (kit round B): the three apps' `useLandingSession` rule over a session store's state.
export { landingSessionOf } from "./landing/landing-session";
export type { LandingSessionSource } from "./landing/landing-session";
export { Hero, FeatureRows, FeatureRow, TrustStrip, CtaBand, PublicFooter } from "./landing/landing-sections";
export type {
  HeroProps,
  FeatureRowsProps,
  FeatureRowProps,
  TrustItem,
  TrustStripProps,
  CtaBandProps,
  PublicFooterProps,
} from "./landing/landing-sections";
export { usePageSeo, seoCopyProblems, metaContent } from "./landing/page-seo";
export type { PageSeo, SeoCopy, SeoCopyLimits, SeoCopyProblem, SeoCopyProblemCode } from "./landing/page-seo";
// 0.51.0 (Marcel 2026-10-26): the frame of a public page that is not the landing or a legal page.
export { PublicPage } from "./landing/public-page";
export type { PublicPageProps } from "./landing/public-page";

// ── demo ─────────────────────────────────────────────────────────────────────
// 0.31.0 (docs/landing-demo-harmonization.md): the demo's start, banner, countdown and end.
export { DEFAULT_DEMO_LABELS, useDemoLabels } from "./demo/demo-labels";
export type { DemoLabels } from "./demo/demo-labels";
export { isDemoSession } from "./demo/demo-session";
export type { DemoModel, DemoSessionUser } from "./demo/demo-session";
export { useDemoCountdown } from "./demo/demo-countdown";
export type { DemoCountdown, DemoCountdownOptions, DemoExpiry } from "./demo/demo-countdown";
export { DemoStart } from "./demo/demo-start";
export type { DemoStartProps } from "./demo/demo-start";
export { DemoBanner } from "./demo/demo-banner";
export type { DemoBannerProps } from "./demo/demo-banner";
export { DemoEnded } from "./demo/demo-ended";
export type { DemoEndedProps } from "./demo/demo-ended";

// ── keksdose's general parts (0.68, kit round B) ─────────────────────────────
// Each from keksdose alone, but general enough that a second app is likely to need it
// (Marcel's kit-candidate rule, 2026-12-01).
// A CSV that opens in Excel as a table: a byte-order mark, the reader's separator and
// decimal mark, formulas neutralised (keksdose's download-csv, live #414).
export { csvDialect, toCsv, downloadCsv } from "./lib/csv";
export type { CsvCell } from "./lib/csv";
// The date-format preference's device store, beside the theme's (keksdose's
// date-format-store, feedback #180): the kit had the vocabulary since 0.46, not the value.
export { createDateFormatStore } from "./theme/date-format-store";
export type { DateFormatState, DateFormatStore } from "./theme/date-format-store";
// Presentation mode: the switch, its pre-paint apply, and (in tokens.css) the rule that
// blurs every `data-private` figure under it (keksdose's ui-prefs-store and app.css, #286).
export { createPresentationModeStore } from "./theme/presentation-mode";
export type { PresentationModeOptions, PresentationModeState, PresentationModeStore } from "./theme/presentation-mode";
// A page that looks the way it was left: its search params kept and restored on a bare
// visit (keksdose's use-persisted-search-params, feedback #4).
export { useRememberedSearchParams, forgetRememberedSearchParams } from "./hooks/use-remembered-search-params";
export type { RememberedSearchParamsOptions } from "./hooks/use-remembered-search-params";
// The unsaved-changes guard: Back, a mouse's side button, a reload or a closed tab asks
// before edits are thrown away (keksdose's use-soft-leave-guard and its three helpers, #48).
export {
  useLeaveGuard,
  useUnsavedGuard,
  useDirtyReport,
  warnBeforeUnload,
  DEFAULT_LEAVE_GUARD_LABELS,
} from "./hooks/use-leave-guard";
export type { LeaveGuardOptions, LeaveGuardLabels } from "./hooks/use-leave-guard";
// The undo/redo journal: one entry per action, the handler per kind, the toast that
// offers the opposite step, and Mod+Z / Mod+Shift+Z (keksdose's shared/undo, #184).
export { createUndoJournal, useUndoRedo, DEFAULT_UNDO_JOURNAL_LABELS } from "./hooks/use-undo-journal";
export type {
  UndoCommand,
  UndoEntry,
  UndoHandler,
  UndoJournal,
  UndoJournalOptions,
  UndoJournalLabels,
  UseUndoRedoOptions,
} from "./hooks/use-undo-journal";
// "What's new" after an update: the releases since this device's last visit, once, or the
// latest few by hand (keksdose's whats-new dialog, #171), and the version order under it.
export { compareVersions, releasesSince } from "./lib/changelog";
export { WhatsNewDialog, whatsNewNeedsReleases, DEFAULT_WHATS_NEW_LABELS } from "./components/whats-new-dialog";
export type { WhatsNewDialogProps, WhatsNewLabels } from "./components/whats-new-dialog";
// ── explainers ───────────────────────────────────────────────────────────────
// 0.68 (kit round B): what Kurvenschmiede's course and Staunlabor's exhibits both animate and
// drag with. The formulas, which need KaTeX, are `@eifi1/ui-kit/math`.
export { useFrameLoop } from "./hooks/use-frame-loop";
export { RunPauseButton, RestartButton, DEFAULT_PLAY_CONTROLS_LABELS } from "./components/play-controls";
export type { RunPauseButtonProps, RestartButtonProps, PlayControlsLabels } from "./components/play-controls";
export { svgPoint, holdTouch } from "./lib/svg-pointer";
