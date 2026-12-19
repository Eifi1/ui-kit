import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import * as barrel from "../index";
import * as chart from "../chart";
import * as feedback from "../feedback";
import * as shell from "../shell";
import * as tour from "../tour";
import * as wizard from "../wizard";
import * as rhf from "../rhf";
import * as offline from "../offline";
import * as accounts from "../accounts";
import * as sync from "../sync";
import * as syncTesting from "../sync/testing";
import * as pushWorker from "../push-worker";
import * as tableText from "../table-text";
import * as dates from "../lib/dates";
import * as currencies from "../currencies";
import * as testing from "../testing";
import * as testingReact from "../testing/react";
import * as eslintPlugin from "../eslint";
import * as vitePlugins from "../vite";
import * as math from "../math";
import * as code from "../code";
import * as i18nextEntry from "../i18next";
import * as i18nDeCh from "../i18n/locales/de-CH";
import * as i18nEn from "../i18n/locales/en";
import * as i18nEs from "../i18n/locales/es";
import * as i18nFr from "../i18n/locales/fr";
import * as i18nHu from "../i18n/locales/hu";
import * as i18nIt from "../i18n/locales/it";
import * as i18nZh from "../i18n/locales/zh";

/**
 * The public surface, pinned.
 *
 * Nothing asserted what this package exports, so its 56 `export *` statements could add,
 * drop or shadow a name with no CI signal — and did: the README advertised five wizard
 * exports through 0.4.0 and 0.4.1 that had been deleted, because removing them from the
 * barrel broke nothing that anyone ran.
 *
 * Three consumers pin `^0.5.0`. A name leaving this list is a breaking change for them and
 * has to be a decision, not a diff nobody read. Updating the count below is that decision;
 * the failure message prints the entry's whole sorted list. A swap, one name out and one in,
 * keeps the count: `check:api` names the one gone at release (refactor audit 2026-12-08,
 * API-6).
 *
 * 187 -> 189: `DEFAULT_PASSWORD_REVEAL_LABELS` and `resolvePasswordRevealLabels`, so the
 * password reveal toggle's two strings can be translated the same way every other string
 * in the kit is. Both additive; nothing left.
 *
 * 210 -> 212: `currencyName`, the one place the 27 shipped currency names are read, so
 * `CurrencySelect` and `AmountInput` resolve a caller's translation the same way; and
 * `missingDataTableLabels`, which answers which table labels fell back to English (the
 * lenient `Partial` merge cannot, and three apps depend on it staying lenient). Both
 * additive; nothing left.
 *
 * 212 -> 246, all additive:
 *  - i18n (src/i18n): `UiKitProvider`, the `useKit*` hooks, `missingKitLabels`,
 *    `formatFileSize`, `DEFAULT_UI_KIT_LABELS` and one `DEFAULT_*_LABELS` per namespace
 *    — including the four that were module-private (mini-calendar, popover, tour,
 *    command palette), because the complete English reference has to name them. That
 *    is also why /search and /tour each gained one.
 *  - components the apps hand-rolled: `Checkbox`, `Switch`, `Slider` (+ its log-scale
 *    helpers), `MonthPicker`, and keksdose's tile chart as `Treemap` / `TreemapCell` /
 *    `fitLabel` — the last three also on /chart.
 *  - `FIELD_SYNC_FRAME`, the class map `FieldSyncRow` paints a field's frame with.
 *
 * 246 -> 298 (and /chart 15 -> 50), all additive — the rest of what the apps
 * hand-rolled: `TimeInput` (+ `normalizeTime`, `isTimeInRange`), `NumberField`,
 * `SignaturePad`, `PasswordStrengthMeter` (+ its pure scorer and rules), `Sparkline`,
 * `StatTile` / `StatTileGrid`, and lenkbank's `SeriesChart` with its zoom
 * (`withChartZoom`, `SharedXZoom` and the pure zoom maths), `ToggleLegend` and the
 * facing-pair axis geometry. The chart pieces are on both entries, like the rest
 * of the chart kit. The zoom maths was exported because Kurvenschmiede's (then
 * lenkbank's) own tests used it; no app's code or tests name it any more, and 0.34
 * deprecates it with `withChartZoom` for removal in 0.35 (refactor audit 2026-10,
 * API-6b) — `SharedXZoom` stays.
 *
 * 298 -> 302: `PageContents`, `PageContentsLayout`, `useScrollSpy` and
 * `DEFAULT_PAGE_CONTENTS_LABELS` — the "On this page" rail, as a kit component.
 *
 * 303 -> 326 (0.6.0), all additive — the inputs the three apps still hand-rolled after
 * adopting 0.5: `FileButton` / `useFilePicker` / `matchesAccept`, `Autocomplete`,
 * `Label`, `SwatchPicker`, `IconPicker`, `ChoiceCard` / `ChoiceCardGroup`,
 * `DangerConfirm`, `SignatureView`, `Disclosure` / `Collapse` / `DialogFrame`,
 * `stepNumber`, `useKitWeekStart`, and a `DEFAULT_*_LABELS` per new namespace. Two new
 * entries: `/rhf` (the optional react-hook-form adapter — the only module that may
 * import it, see packaging-contract) and `/table-text` (pure, imports nothing).
 *
 * 326 -> 330 (0.7.0): `MeasuredGrid`, `useMeasuredRows`, `DEFAULT_MEASURED_GRID_LABELS`
 * and `useWindowedRows` — lenkbank's measured grid, stages 2–3 of its proposal.
 * 330 -> 331: `DEFAULT_FEEDBACK_ATTACHMENT_LABELS` (also in /feedback, 20 -> 21) — the
 * attachment field reads the provider's new `feedbackAttachment` namespace.
 * New pattern entry `/i18n/<code>`: the kit's translations, one standalone module per
 * language (`UI_KIT_LABELS_XX` + its `uiKitLabelsXx(numberLocale)` factory; de-CH is
 * derived and has only the constant).
 * 331 -> 368 (0.8.0), all additive — the three apps' 0.7 proposals: `ConfirmProvider` /
 * `useConfirm`, `FloatingPanel` / `FloatingActionButton`, `DescriptionList`, `ProgressBar`,
 * `Skeleton`, `CopyButton` / `useCopyToClipboard` / `copyToClipboard`, `useDebounce` /
 * `useDebouncedCallback`, `ButtonGroup`, the static `Table` parts, `Separator`,
 * `ScrollArea`, `TreeView` / `TreeRow`, `useFileDrop` / `dragHasFiles`, the series-chart
 * helpers, and a `DEFAULT_*_LABELS` per new namespace.
 * 374 -> 389 (0.10.0), all additive — the apps' 0.9 audits: `List` / `ListItem`,
 * `MenuItem`, `SectionLabel` / `Caption` (+ their class constants), `StatusDot`,
 * `PageHeader`, `Breadcrumbs`, `BulkActionBar`, `TableEmpty`, and a `DEFAULT_*_LABELS`
 * per new namespace.
 * 389 -> 393 (0.10.0), all additive: `toast`, `Toaster`, `DEFAULT_TOAST_LABELS` and
 * `TOAST_ACTION_DURATION` — the toast layer over sonner both apps wired by hand
 * (keksdose C26, kastlan). sonner stays an optional peer: the module loads it lazily.
 * 393 -> 403 (0.11.0), all additive: `FloatingActionGroup` / `FloatingAction`,
 * `ButtonGroupLink`, `CalendarHeatmap` / `heatmapLevel` / `DEFAULT_CALENDAR_HEATMAP_LABELS`,
 * `Field`, `useOptionalWizardContext`, `ActionCard`, `NavPills`; 403 -> 404: `CLIPS_ATTRIBUTE`.
 * 405 -> 471 (0.12.0), all additive — kastlan's final audit and keksdose's 0.11 notes:
 * TextLink; FormActions, LineItems; SignedAmount / Delta / Tone, LoadingState,
 * ErrorBoundary; formatNumber / formatMoney / formatPercent / formatDate /
 * formatRelativeTime / useKitFormat; useHotkey; readStored / writeStored; PieChart,
 * StaticLegend; ImageGrid, Lightbox, AuthedImage / useAuthedSrc; QrCode / encodeQr,
 * PasskeysSetting; FeedbackThread / FeedbackComposer; AuthLayout, TopBarBrand;
 * BooleanMark / booleanColumn, filter builders, useTableUrlState, useSearchParamState /
 * useTabParam / useDialogParam; the wizard gate hooks; and their DEFAULT_*_LABELS.
 * /chart 55 -> 58 (PieChart, its labels, StaticLegend), /data-table 18 -> 27, /shell 10 -> 12.
 * 0.8.0: `/i18n/de-informal` (the "du" German: `UI_KIT_LABELS_DE_INFORMAL` +
 * `uiKitLabelsDeInformal`) and its Swiss derivative `/i18n/de-CH-informal` (constant only).
 * 0.18.0 (breaking): the kit has ONE German — Swiss, formal. `/i18n/de`,
 * `/i18n/de-informal` and `/i18n/de-CH-informal` are gone; `/i18n/de-CH` gains the
 * factory `uiKitLabelsDeCh(numberLocale)` (1 -> 2), like every other catalogue.
 * 368 -> 374 (and /search 3 -> 9), all additive: `GlobalSearch` and
 * `DEFAULT_GLOBAL_SEARCH_LABELS` (the ⌘K search kastlan and keksdose each hand-built on
 * `CommandPalette`), and its pure matcher `createSearchIndex`, `matchEntries`,
 * `normalizeSearchText` and `SEARCH_TIER_POINTS`.
 */

const ENTRIES: Array<[name: string, mod: object, count: number]> = [
  // 0.13.0: the crash screen's report helpers — `isChunkLoadError`, `formatCrashReport`,
  // `crashFingerprint` (+3).
  // 0.15.4: `currencyMinorDigits`, `roundToCurrency` (keksdose M5);
  // `resolveTooltipPlacement`, `useKitChartTooltipPlacement` (keksdose M1) (+4).
  // 0.15.5: `DEFAULT_MAX_ATTACHMENTS`, the default `max` of
  // `<FeedbackAttachmentField multiple>` (keksdose N3) (+1 here and in /feedback).
  // 0.16.0: `statusDotColor` (+1).
  // 0.18.0 (+25): `WriteLockProvider`, `useWriteLock`, `DEFAULT_WRITE_LOCK_LABELS`;
  // `RoleChip`, `AccountStateChip`, `DateMark`, `dateColumn`, `DEFAULT_ACCOUNT_STATE_LABELS`,
  // `ACCOUNT_STATE_TONES`; `ShareCard`, `ShareDialog`, `SharePanel`,
  // `DEFAULT_SHARE_CARD_LABELS`; `ReauthDialog`, `DEFAULT_REAUTH_DIALOG_LABELS`,
  // `typedMatches`; `refreshChipEdges`; `createServerWake`, `serverWake`, `watchReadsAnd`,
  // `attachServerWake`, `wrapFetch`, `ServerWakeNotice`, `useServerWakeStage`,
  // `DEFAULT_SERVER_WAKE_LABELS` (keksdose's cold-start notice for every app).
  // 0.19.0: `kitLabelStrings`, the kit's words as review rows (keksdose) (+1); the
  // language registry `KIT_LANGUAGES`, `resolveLanguage`, `formatLocaleOf`,
  // `loadUiKitLabels`, `languageOptions` (+5); translation review — 18 pure helpers
  // (`translationRows`, `placeholderMismatch`, `keyInArea`, `fromApiReview`, …) and
  // `TranslationReviewPanel`, `TranslationReviewEditor`, `ReviewStatusChip`,
  // `TranslationProgress`, `TranslationLocaleTabs`, `TranslationExportButton`,
  // `REVIEW_STATUS_TONES`, `DEFAULT_TRANSLATION_REVIEW_LABELS` (+26); the legal pages'
  // shell `LegalLayout`, `LegalSection`, `LegalLinks`, `DEFAULT_LEGAL_LABELS` (+4).
  // 0.20.0: `peekUiKitLabels`, `useUiKitLabels`, `withAllPlurals` (kastlan) (+3).
  // 0.22.0, the inputs round (+39): CheckboxGroup, DEFAULT_CHARACTER_COUNT_LABELS;
  // OneTimeCodeInput, LanguageSelect, TileRadioGroup, TILE_SIZE; InlineEditField,
  // DEFAULT_INLINE_EDIT_LABELS; TypedConfirmField, CurrentPasswordInput; SignChip,
  // DEFAULT_SIGN_CHIP_LABELS; CountrySelect, DEFAULT_COUNTRY_SELECT_LABELS, COUNTRY_CODES,
  // countryName; IbanInput, DEFAULT_IBAN_INPUT_LABELS + 7 IBAN and 3 ISIN helpers;
  // PhoneInput, DEFAULT_PHONE_INPUT_LABELS + 6 phone helpers; DEFAULT_DATA_TABLE_SORT_LABELS;
  // useKitDateFormatter; ChatComposer (FeedbackComposer's neutral name).
  // 0.23.0, the apps' 0.22 adoption round (+10): FieldStrip (keksdose G8); ColumnMapper,
  // ColumnRoleTable, DEFAULT_COLUMN_MAPPER_LABELS and the six column-mapping helpers
  // (assignColumnRole, guessMapping, missingRoles, readMappedTable, readTextFile,
  // roleOfColumn) — Kurvenschmiede's columns input, keksdose's import map step.
  // 0.25.0 (+4): useSearchParamsState (keksdose #378); groupTranslationRows,
  // unreviewedRows, reviewUndo — the review panel's groups and Undo (keksdose #377).
  // 0.26.0 (+3): TRANSLATION_REVIEW_SWIPE_ACTIONS, DEFAULT_TRANSLATION_REVIEW_SWIPE,
  // translationReviewSwipePlan — the review panel's swipe bindings (keksdose #377).
  // 0.27.0, the feedback harmonization (+55, docs/feedback-harmonization.md §5): the
  // shared record's constants and body helpers; label hooks and defaults for statuses,
  // categories, toasts, menu, context, page and detail; useFeedbackStatusUndo and the
  // inbox swipe plan; FeedbackMenu, useFeedbackSubmit, FeedbackContextBox,
  // captureAppScreenshot; the table parts; FeedbackRowDetail, FeedbackReworkSection and
  // the page-URL helpers; createCrashReporter.
  // 0.28.0, the legal harmonization (+7, docs/legal-harmonization.md §5): LegalPage,
  // LegalKitSection, LegalFooter, LegalAcceptCheckbox, LEGAL_SKELETON, useNoIndex, and
  // reviewAreaOf (the review area of a `kit.legal.*` key).
  // 0.28.1 (+3, the apps' adoption): LEGAL_HREFS, legalOperatorText and useLegalLabels —
  // an app's own footer label and links need the kit's words and routes.
  // 0.29.0 (+24, docs/auth-harmonization.md §8): SignInForm, RegisterForm,
  // CompleteNameDialog, ForgotPasswordForm, ResetPasswordForm, VerifyEmailStatus,
  // EmailVerificationBanner, NotFoundPage, AcceptInvitation, CompanySwitcher and their
  // nine DEFAULT_*_LABELS; taggedEmail, isAuthError, authErrorCode, formatPersonName and
  // personInitials.
  // 0.30.0 (+32, docs/user-admin-harmonization.md §7): EmailChangeSetting,
  // SessionsSetting, DeleteAccountSetting, DataExportSetting; the user list
  // (userRosterColumns, useUserRosterColumns, UserIdentityCell, UserRowActions,
  // adminUserStates, userRosterSort, USER_ROSTER_SORT_KEYS); RoleSelect, RolesEditor,
  // ReviewerScopeEditor, AdminActionConfirm, AdminActionLog, ADMIN_ACTION_KINDS,
  // TransferOwnershipDialog, InvitationsPanel; their eleven DEFAULT_*_LABELS;
  // isRateLimited and retryAfterSeconds.
  // 0.31.0 (+54): the settings shell (docs/settings-harmonization.md §7.1) —
  // SettingsLayout, SettingsSection, useSettingsRoute, useSettingsFocus,
  // useSettingsLayout, SettingsHeadingLevel, the catalogue helpers, useAccountLanguage
  // and their constants; the landing and demo (docs/landing-demo-harmonization.md
  // §7.1) — PublicHeader, Hero, FeatureRows, FeatureRow, TrustStrip, CtaBand,
  // PublicFooter, LandingActions, accessAction, usePageSeo, seoCopyProblems,
  // metaContent, RootEntry, RedirectIfAuthed, the last-visited page, DemoStart,
  // DemoBanner, DemoEnded, the countdown, isDemoSession; three DEFAULT_*_LABELS.
  // 0.31.1 (+1): useSettingsLabels.
  // 0.32.0 (+62): text size and contrast (docs/text-size-harmonization.md §8) — the
  // stores, pre-paint, scales and inline snippet, useBreakpoint / usePhoneLayout,
  // useAccountAppearance, TextSizeSetting / ContrastSetting, FOCUS_RING,
  // FIELD_TOUCH_TEXT, DIALOG_GUTTER, readKeyboardInset, the Toaster offsets; billing
  // (docs/billing-harmonization.md §7) — PlanPicker / PlanCard, SubscriptionStatusChip,
  // BillingBanner, PlanLimitNotice, SubscriptionActions, the price and standing
  // helpers, combineWriteLocks, isPlanLimit, isBillingError; two DEFAULT_*_LABELS.
  // 0.32.0 (+15): the behaviours at Large — RowActions, rowActionsColumn,
  // CompactControls, DisabledReasonLine, useDisabledReasonLine, TOUCH_TARGET_LARGE,
  // useLargeText, useCoarsePointer, useInlineFacts, WINDOWED_ROW_INDEX, the "More"
  // cell's labels and splitMobileBar, DEFAULT_MOBILE_BAR_MAX; two DEFAULT_*_LABELS.
  // 0.32.1: `remPx` and `useRemPx`, for the few lengths an app's JS does arithmetic with
  // (keksdose's 0.32 report) (+2).
  // 0.33.0 (+2): `writeLockFor` and `COMMIT_EXCEPT_BILLING`, the write lock's sources
  // (docs/billing-harmonization.md §12.36).
  // 0.33.0, billing's round (+19, docs/billing-harmonization.md §12.36, §14):
  // `useBillingWriteLock`; the way back from a checkout, `CHECKOUT_RETURN_PARAM`,
  // `CHECKOUT_RETURN_VALUE`, `isCheckoutReturn`, `withoutCheckoutReturn`,
  // `checkoutReturnUrl`, and its "processing", `checkoutFingerprint`, `checkoutLanded`,
  // `noteCheckoutStarted`, `useCheckoutProcessing`; the pay page's link,
  // `PAY_PAGE_LANG_PARAM`, `paddleLocale`, `payPageUrl`; `usePlanLimitToast`; and the
  // operator's plan parts, `planColumn`, `usePlanColumn`, `PlanChangeConfirm`,
  // `usePlanChangeResult`, `DEFAULT_PLAN_CHANGE_LABELS`.
  // 0.34.0 (+8 −1): `HelpPopover`; `saveBlob`, `filenameFromDisposition`;
  // `useKitTableStorageKeyPrefix`; session refresh, `createSessionRefresh`,
  // `attachSessionRefresh`, `isTransientRefreshFailure`, `isSignedOutStep`; and
  // `PHONE_QUERY` removed (deprecated since 0.32).
  // and later in 0.34 `foldForSearch`, `rankMatch` (lib/text-match: one search fold for every list).
  // 0.35 (+1): `CURRENCY_COUNTRIES`, code → flag-icons country (keksdose's 0.34 report);
  // also on the new /currencies.
  // 0.35.0 (−15, refactor audit 2026-10, API-6, deprecated in 0.34): the chart-zoom maths
  // and `withChartZoom`, 13 names (API-6b); `ALTERNATIVE_PRESETS` (API-6c);
  // `FeedbackComposer` (API-6d).
  // 0.35.0 (−6, round 0.35 R1, API-6a, deprecated in 0.34): the label helpers from before
  // the provider — `resolveChipInputLabels`, `resolveFieldSyncLabels`,
  // `resolvePasswordRevealLabels`, `resolveWizardLabels`, `resolveDataTableLabels` (now
  // DataTable's own) and `missingDataTableLabels` (`missingKitLabels` checks every namespace).
  // 0.36.0 (+22, round 0.36): reset this device's settings (settings §11) —
  // `registerDeviceSetting`, `deviceSettings`, `resetDeviceSettings`, `DeviceResetSetting`,
  // `DEVICE_RESET_ANCHOR`, `DEFAULT_DEVICE_RESET_LABELS` (+6); the notification cards
  // (docs/notifications-harmonization.md §4.2) — `NotificationTypesSetting`,
  // `QuietHoursSetting`, `TimeZoneSelect`, `timeZoneOptions`, `deviceTimeZone`,
  // `usePushDevice`, `PUSH_SUBSCRIPTION_CHANGED`, `notifyPushSubscriptionChanged`,
  // `pushSupported`, `PushDeviceError`, `PushDeviceSetting`, `PushDevicesSetting`,
  // `describeUserAgent`, `UnsubscribePanel`, `unsubscribeTokenType`,
  // `DEFAULT_NOTIFICATIONS_LABELS` (+16).
  // 0.39.0 (+2, docs/billing-harmonization.md §15.4): `PlanSwitchConfirm`, the payer's
  // plan switch, and `PAY_PAGE_APPS`, the apps every pay page serves.
  // 0.40.0 (+2, docs/feedback-harmonization.md §10.8): `FEEDBACK_QUEUE_STATUSES`, the
  // loops' queue, and `feedbackReworkCount`, the Rework chip's count off the entries.
  // 0.40.0 (+2, docs/page-layout-harmonization.md §1.3): `FillHeight` and
  // `FILL_HEIGHT_CLASS`, the list page's fill (here and in /shell).
  // 0.42.0 (+2, docs/billing-harmonization.md §16.9): `isPermanentGrant`, the grant
  // warning's rule, and `CancelSubscriptionConfirm`, the in-app cancel's dialog.
  // 0.42.0 (+13, docs/admin-harmonization.md §3.1): the admin area's template —
  // `AccountRoleChip`, `adminMenuEntry` and `AdminMenuRow` (here and in /shell),
  // `DEFAULT_ADMIN_AREA_LABELS`, `useAdminAreaLabels`, `ADMIN_SECTIONS`, `adminSections`,
  // `AdminForbidden`, `AdminOverview`, `AttentionTile`, `adminWaitingCount`,
  // `DEFAULT_ADMIN_ATTENTION_HREFS`, `AdminToolLinks`.
  // 0.42.0 (+10, docs/top-bar-harmonization.md §3.1, here and in /shell): `TopBarActions`,
  // `TOP_BAR_ACTION_ORDER`, `AccountMenuLanguage`, `TourMenu`, `SyncStatusIndicator`,
  // `syncState`, `DevSwitchers`, `DEV_ORIGINAL_ROLE_KEY`, `DEFAULT_TOP_BAR_PARTS_LABELS`,
  // `useTopBarPartsLabels`.
  // 0.42.0 (+1, build review keksdose): `GrantWarningConfirm`, PlanPicker's grant warning on
  // its own, for a switch that falls back to a checkout.
  // 0.43.0 (+9, docs/tours-harmonization.md §3, §8, here and in /tour): `TourCatalogue`,
  // `TourCatalogueCard`, `DEFAULT_TOUR_CATALOGUE_LABELS`, `isTourNew`, `isTourReset`,
  // `isTourDone`, `useTourProgress`, `useTourUrlSync`, `useTourCatalogueUrlState`.
  // 0.43.0 (+4, billing §17 and the 0.42 adoptions): `openProviderPage`, `useCancelRequest`,
  // `adminSectionOrder`, `useAdminMenuEntry`.
  // 0.43.0 (+3, build review kastlan A1/A3, here and in /tour): `resetTourProgress`, the
  // device reset's, and `doneCount` / `earnedPoints`, the header's counts by `isTourDone`.
  // 0.44.0 (+1, docs/tours-harmonization.md §9.2, here and in /tour): `completeTour`, the
  // progress writer outside a page.
  // 0.45.0 (+6, admin §9 and tours §10): `MailTestCard`, `DEFAULT_MAIL_TEST_CARD_LABELS`,
  // `MAIL_TEST_ANCHOR`, `maskMailAddress`, and from /shell and /tour `AdminWaitingBadge`,
  // `signOutTourProgress`.
  // 0.46.0 (+3, kastlan K4): `OFFLINE_LOCK`, `COMMIT_EXCEPT_OFFLINE`, `useOfflineWriteLock`.
  // 0.46.0 (+1, keksdose dev#598, here and in /feedback): `feedbackSwipeOmitShown`.
  // 0.46.0 (+10, postponed items): `DateFormatSetting`, `DATE_FORMAT_PREFERENCES`,
  // `isDateFormatPreference`, `resolveDateFormat`, `formatDateWithPreference`, `dateFormatSample`,
  // `dateFormatterFor`; push rotation `handlePushSubscriptionChange`, `resubscribeAfterChange`,
  // `pushSubscriptionInput`.
  // 0.46.0 (+5, docs/notifications-harmonization.md §10.1, §10.3): `NotificationInbox`,
  // `INBOX_BADGE_INTERVAL`, `NotificationBell`, `useDeviceZoneReport`, and `useKitTimeZone`,
  // the provider's `timeZone` (`TimeZoneSetting` dropped before release: the zone is automatic
  // only, amended 2026-10-20).
  // 0.46.1 (+1): `swipePlanRowActions`, via the /data-table slice (keksdose N3).
  // 0.46.1 (+1, keksdose N9): `useFeedbackNotificationTypesLabels`, the words with `adminGroup`;
  // `deviceTimeZone` now comes from notifications/device-zone-report (N6, same name, ±0).
  // 0.47.0 (−2, deprecated in 0.46): `TimeZoneSelect`, `timeZoneOptions` — the zone is
  // automatic only (§10.3), the time-zone-select module is gone with its `deviceTimeZone` alias.
  // 0.47.0 (+3, keksdose N17): `RowActionsHead`, `ROW_ACTIONS_CELL_CLASS`,
  // `ROW_ACTIONS_HEAD_CLASS` — a hand-built table's actions heading and cell.
  // 0.48.0 (+1, keksdose dev #628): `TableSkeleton`, the table/list loading preset.
  // 0.49.0 (+3, KIT-6, 2026-10-22): `SectionNav`, and from /shell `pickMobileBar` and
  // `DEFAULT_MOBILE_MAX_ITEMS`, the phone bar counted in cells.
  // 0.49.0 (+2, KIT-8, 2026-10-22): `statusTone`, `STATUS_KINDS` — Chip/StatusDot `status`.
  // 0.49.0 (+4, KIT-9, 2026-10-22): `useDocumentTitle`, `formatDocumentTitle`,
  // `DEFAULT_DOCUMENT_TITLE_FORMAT`, and the provider's `useKitDocumentTitle`.
  // 0.49.0 (+1, KIT-1b, 2026-10-22): `asciiMinusInNumbers`, the copy handler's rule.
  // 0.50.0 (+1, KIT-1 follow-up): `formatWithMinus`, the kit's minus for an app's own
  // `Intl.NumberFormat` (keksdose's formatCurrency).
  // 0.50.0 (guided form tours, docs/tours-harmonization.md §11, here and in /tour):
  // `useTourGate`, `useTourGateRelease`, `TourGuideButton`, `DEFAULT_TOUR_GUIDE_LABELS` (+4).
  // 0.51.0 (−2): the 0.49 deprecations `IMPRINT_PRESET` and `DEFAULT_MOBILE_BAR_MAX` removed.
  // 0.51.0 (+1): `PublicPage`, the general public page frame.
  // 0.51.0 (+1, docs/top-bar-harmonization.md §2.7.1, here and in /shell): `DevMenu`, the
  // one dev flask (`DevSwitchers` stays, deprecated, until 0.52).
  // 0.51.4 (+1, here and in /shell): `useFocusParam`, `useSettingsFocus` for any page
  // (keksdose run 89).
  // 0.51.5 (+2): `searchWords`, `matchesSearch`, the pickers' every-word match, for an app's
  // own async source (keksdose's shop picker past its first hundred shops).
  // 0.52 (+2, refactor audit 2026-10-30): `releaseThisDevicePush` (FLW-2, an explicit
  // sign-out releases this device's push) and `formatDateTimeWithPreference` (DUP-2).
  // 0.52 (+8, DUP-8, MOD-8): `removeStored`, `readSessionStored`, `writeSessionStored`,
  // `readStoredJson`, `writeStoredJson`, `prefersReducedMotion` and `useLongPress` — the
  // helpers the kit kept private while its showcase and the apps wrote them again — and
  // `AMOUNT_TONE_CLASS`, the tone map keksdose's tests read out of dist/.
  // 0.52 (±0, API-4, MOD-5, decision 4): 55 names no app reads, and RoleSwitcher,
  // SectionNav, the FieldSync family, SignChip and lib/isin, deprecated for 0.53.
  // 0.52 (+1, DSP-5): `DEFAULT_TREEMAP_LABELS`, the `treemap` namespace — a tile's name.
  // 0.52 (−1, breaking): `DevSwitchers`, deprecated in 0.51 — `DevMenu`.
  // 0.52 (+1, here and in /data-table): `compareSortValues`, the client sort's own order
  // (keksdose weaves its scheduled rows into a kit-sorted register).
  // 0.53 (−67, breaking): what 0.52 deprecated — the 52 of the 55 unread names (API-4) the
  // barrel had (`SYNC_DB_STORES` and `DEFAULT_SYNC_BACKOFF_MS` were /sync's), with
  // `feedbackPageHref` and `feedbackPagePath` (−54); RoleSwitcher, SectionNav, the FieldSync
  // family (six), SignChip and its labels, lib/isin's three (−13, MOD-5).
  // 0.54 (+1, here and in /data-table): `numberBound`, what a server-side number filter
  // sends (kastlan reuse audit 2026-11-02, proposal 7).
  // 0.54 (+2): `saveReviewsInChunks`, `clearReviewsInChunks`, the review's writes under
  // server-kit's cap of 2000 (kastlan reuse audit 2026-11-02, proposal 5).
  // 0.54 (+1, keksdose audit follow-up, 2026-11-01): `formatDuration`, seconds as an
  // elapsed time (keksdose's formatElapsed).
  // 0.54 (+1, kastlan reuse audit 2026-11-02, proposal 4): `billingRefusalText`, a billing
  // refusal's words in the `billing` labels.
  // 0.55 (+2, here and in /shell, docs/top-bar-harmonization.md §2.6.1): `HeldChangesBanner`
  // and `DEFAULT_HELD_CHANGES_BANNER_LABELS` — keksdose's and kastlan's held-changes banners.
  // 0.55 (+1, kastlan reuse audit 2026-11-02, proposal 6): `watchSessionElsewhere`, a
  // sign-out in another tab, or one a page missed in the back/forward cache.
  // 0.55 (+4, kastlan reuse audit 2026-11-02, proposal 1): `parseChangelog`,
  // `parseChangelogItem`, `changelogSectionKey`, `groupByScope`, one parser for the apps'
  // release notes.
  // 0.55 (+3, kastlan reuse audit 2026-11-02, proposal 3; billing §7, Marcel 2026-11-04):
  // `SubscriptionStanding` and `subscriptionStanding`, the standing in one line, and
  // `UsageMeter`, a plan limit's meter.
  // 0.55 (+4, kastlan reuse audit 2026-11-02, proposal 8): `useHasCamera`, `CameraButton`,
  // `CameraCapture` and `DEFAULT_CAMERA_LABELS` — keksdose's camera, for every app.
  // 0.55 (+2, here and in /feedback; kastlan reuse audit 2026-11-02, proposal 2):
  // `useFeedbackInbox` and `FeedbackInbox`, the inbox assembled once (feedback §13).
  // 0.55 (+2, keksdose dev #638): `FieldSuggestion` and `DEFAULT_FIELD_SUGGESTION_LABELS`, a
  // field's "suggested from" caption with its clear.
  // 0.55 (+1, keksdose's page outline): `PageHeaderSkeleton`, PageHeader at its own metrics.
  // 0.55 (+2, keksdose's price pool): `ConsentAgainNotice` and `DEFAULT_CONSENT_AGAIN_LABELS`,
  // a consent asked again after its text changed.
  // 0.55 (+2, kastlan reuse audit 2026-11-02, proposal 1): `ReleaseNotes` and
  // `DEFAULT_RELEASE_NOTES_LABELS`, the release card on the changelog parser.
  // 0.55 (+1, here and in /chart): `LegendedSeriesChart`, the chart with its legend —
  // keksdose's report wrapper as the kit's layout.
  // 0.55 (+2, keksdose audit F-63; server-kit 0.21 exports their values): `USER_ROSTER_PAGE_SIZE`
  // and `USER_ROSTER_MAX_PAGE_SIZE`, `GET /admin/users`'s default and largest page.
  // 0.57 (+8, keksdose SL-10): `QUANTITY_UNITS`, `QUANTITY_DIGITS`, `quantityFamily`,
  // `toBaseQuantity`, `convertQuantity`, `sumQuantities`, `formatQuantity`, `parseQuantity` — quantities
  // and their exact arithmetic.
  // 0.57 (+3, keksdose SL-10): `QuantityInput`, `QuantityField` and
  // `DEFAULT_QUANTITY_LABELS` — an amount and its unit as one control.
  // 0.58 (+2, keksdose live #495): `focusQuietly` and `isQuietFocus`, the tours' and
  // LineItems' focus that opens no picker, for an app's own focus moves and pickers.
  // 0.58 (+1, keksdose's HeaderChoice and SL-18 Choice): `ChoiceField`, a segmented group
  // from `md` up and a select on a phone.
  // 0.58 (+1, keksdose's legal audit, legal decision 10): `LegalChangeNotice`, the in-app
  // notice of an announced change to the terms or the privacy policy.
  // 0.58 (+2, keksdose SL-10): `useReorder` and `DEFAULT_REORDER_LABELS`, rows moved by hand.
  // 0.59 (+1, no app offers a chart palette since 2026-11-10): `createFixedPalette`, one
  // palette painted for the mode, which `createPaletteStore` (deprecated) gives way to.
  // 0.59 (+2, keksdose #505): `ZoomableImage` and `DEFAULT_ZOOMABLE_IMAGE_LABELS`, the inline
  // picture that zooms (pinch, wheel, keys, double-tap) where it is.
  // 0.59 (+4, keksdose 846423e6): `focusIsLost`, `focusFirst` and `returnFocus`, the kit's
  // focus rules (lib/focus-left), and `useRowLeaves`, the focus when a row leaves its list.
  // 0.60 (−3, breaking): what 0.59 deprecated — `createPaletteStore` and
  // `applyPersistedPalette` (`createFixedPalette` replaces both), and `PaletteMenu` (none:
  // no app offers a palette choice). The type `PaletteStore` goes with them.
  // 0.60.1 (+1, here and in /feedback; keksdose's 0.60 adoption): `FEEDBACK_SWIPE_ACTIONS`,
  // the feedback swipe's ids, back for an app's settings (0.53 had dropped it unread).
  // 0.61 (+1, here and in /feedback; Marcel 2026-11-12): `FeedbackPageFrame`, the feedback
  // pages' padding and header as keksdose draws them.
  // 0.61 (+1, here and in /feedback): `deployEnvironment`, which copy of the app a report
  // comes from, read off the host by each app's own list (keksdose's rule).
  // 0.61 (+7, Marcel 2026-11-12: the kit owns keksdose's swipe settings):
  // `createSwipeSettingsStore`, `FEEDBACK_SWIPE_SURFACE`, `TRANSLATION_REVIEW_SWIPE_SURFACE`,
  // `SWIPE_NONE`, and the card: `SwipeSetting`, `SWIPE_SETTING_ANCHOR`,
  // `DEFAULT_SWIPE_SETTING_LABELS`.
  // 0.61 (+1, here and in /feedback): `useFeedbackComments`, one report's comment thread
  // through the app's API client (feedback §14.3).
  // 0.61 (+2, here and in /feedback; Marcel 2026-11-12): `useFeedbackPublicPage` and
  // `FeedbackPublicPage`, the public page assembled once (feedback §14).
  // 0.62 (+2, keksdose's shared-computer session): `createMemoryStorage`, a Storage in the
  // page's memory, and `useKitTableStorage`, the provider's new `tableStorage`.
  // 0.62 (+1, Marcel 2026-11-13: every sign-out drops this device's push): `dropPushSubscription`,
  // `releaseThisDevicePush` that never rejects.
  // 0.64 (+1, Kurvenschmiede): `ADMIN_ACTION_CONFIRM_CODES`, the refusals AdminActionConfirm
  // words itself.
  // 0.64 (+1, Kurvenschmiede's U7): `DEFAULT_ADMIN_ATTENTION_HREFS`, listed under 0.42 above
  // and never exported until now.
  // 0.65 (+1, keksdose's budget page, dev #679): `SortStrip`, DataTable's phone sort row
  // for any list; `TableHeaderCell` gains `sort` (a prop, not a name).
  // 0.66 (+1, general; first for Staunlabor's public pages): `StatStrip`, a quiet row of
  // StatTiles.
  // 0.66 (+2, general, via `/shell`; first for Staunlabor's public site): `TopBarNav`, TopBar's
  // and PublicHeader's page links, and its words, `DEFAULT_TOP_BAR_NAV_LABELS`.
  // 0.66 (+3, the AttachButton draft, Marcel 2026-11-16): `AttachButton`,
  // `DEFAULT_ATTACH_LABELS` and `attachDropzoneProps` — one way in for attachments.
  // 0.66 (+1, here and in /feedback; refactor audit 2026-11-22, FLW-2): `isFeedbackBulkPatch`,
  // a bulk patch's error left to the bar's one summary (feedback §13.6).
  // 0.66 (+1, Staunlabor's exhibit pages, Marcel 2026-11-24): `PAGE_CONTENTS_BAR_TARGET`,
  // the scroll margin of the headings PageContents' new `variant="bar"` jumps to.
  // 0.66.3 (+1, Kurvenschmiede in Hungarian, via `/shell`): `TopBarSignIn`, the signed-out
  // "Sign in" that turns into its icon where its words do not fit.
  // 0.67 (+1, kit round A, A13): `routerLink`, react-router's Link as the provider's link,
  // the line all four apps had written.
  // 0.67 (+3, kit round A, A14): `describeApiFailure`, `useDescribeApiFailure` and
  // `DEFAULT_API_FAILURE_LABELS` — a failed request to the app's API as one sentence.
  // 0.67 (+5, kit round A, A17): `QueryState`, `CardPending`, `UnreadyCard`, `isQueryUnready`
  // and `DEFAULT_QUERY_STATE_LABELS` — a read with nothing to draw, never the empty state.
  // 0.67 (+1, here and in /shell; A18): `exactPath`, one page as a PathPattern.
  // 0.67 (+2, A18): `formatPowerOfTen` and `superscriptNumber`, beside formatNumber's new
  // `significant` (Staunlabor's and Kurvenschmiede's formatSig and powers of ten).
  // 0.67 (+5, via /chart; A18): the logarithmic axes' helpers.
  // 0.67 (+1, A19): `SliderField`, the slider with its typed number.
  // 0.67 (−7, the 0.66 deprecations removed): `isQuietFocus`, `focusIsLost`, `focusFirst`,
  // `returnFocus`, `TRANSLATION_REVIEW_SWIPE_ACTIONS`, `releaseThisDevicePush`, and (via
  // /feedback) `FEEDBACK_SWIPE_ACTIONS`; (−2) `ConsentAgainNotice` and
  // `DEFAULT_CONSENT_AGAIN_LABELS`, with the `consentAgain` namespace.
  // 0.68 (+3, kit round B, keksdose's general parts): `csvDialect`, `toCsv`, `downloadCsv` —
  // a CSV that opens in Excel as a table. (+1) `createDateFormatStore`, the preference's device store.
  // (+1) `createPresentationModeStore`, the switch that blurs every `data-private` figure.
  // (+2) `useRememberedSearchParams`, `forgetRememberedSearchParams`: a page as it was left.
  // (+5) `useLeaveGuard`, `useUnsavedGuard`, `useDirtyReport`, `warnBeforeUnload` and
  // `DEFAULT_LEAVE_GUARD_LABELS`: the unsaved-changes guard. (+3) `createUndoJournal`,
  // `useUndoRedo` and `DEFAULT_UNDO_JOURNAL_LABELS`: the undo/redo journal. (+5) `WhatsNewDialog`,
  // `whatsNewNeedsReleases`, `DEFAULT_WHATS_NEW_LABELS`, `compareVersions`, `releasesSince`.
  // 0.68 (+6, kit round B, the explainers): `useFrameLoop`, `RunPauseButton`, `RestartButton`,
  // `DEFAULT_PLAY_CONTROLS_LABELS`, `svgPoint` and `holdTouch` (Staunlabor's play.ts,
  // play-controls.tsx, svg-point.ts and grab.ts).
  // 0.68 (+2, general; kit round C, the i18n bootstrap): `createAppLanguages`, an app's
  // languages decided once (all four apps), and `primeUiKitLabels`, the fallback's bundled kit
  // catalogue handed to the loader (Kurvenschmiede, Staunlabor).
  // 0.68 (+1, general; kit round B): `landingSessionOf`, the three apps' `useLandingSession` rule.
  // 0.68.1 (+1, Staunlabor's checks): `splitPowerOfTen`, formatPowerOfTen's two halves.
  // 0.69 (+4, general, fields in a taller row): `FIELD_BOX` and `LABEL_ABOVE_BOX`, the box a
  // composed field's parts hang off (first for keksdose's sunk chevron); `BesideField` and
  // `FIELD_FRAME_HEIGHT`, a control level with the labelled fields beside it (Kurvenschmiede).
  // 0.70 (+4, Staunlabor's sidebar): `SideNav`, AppShell's sidebar on its own; `NavDrawer` and
  // `NavDrawerButton`, the same entries below it; `navTargetMatches`, an entry's highlight with a
  // query in `to` or an `isActive`.
  // 0.71 (+10, general; first for keksdose's "Simple / Enhanced"): `defineFeatureCatalog`,
  // `resolveFeatureSettings`, `levelReaches`, `featureOn`; `FeatureProvider`, `FeatureGate`,
  // `useFeature`, `useFeatureSettings`; `FeatureLevelSetting` and
  // `DEFAULT_FEATURE_LEVEL_SETTING_LABELS`.
  // 0.71 (+2, keksdose's setup checklist): `OnboardingChecklist`,
  // `DEFAULT_ONBOARDING_CHECKLIST_LABELS`.
  // 0.71 (+1, keksdose's tour launcher): `useOptionalFeatureSettings`.
  // 0.72 (±0, refactor audit 2026-12-08, API-4): the palette chooser's leftovers, deprecated
  // for 0.73 — `derivePalette`, `auditPalette`, `deriveChartRamp`, `auditChartRamp`,
  // `describe`, `DERIVED_PRESETS`, `PALETTES`, `presetById`; the chooser went in 0.60.
  // 0.73 (−4, breaking): `describe`, `DERIVED_PRESETS`, `PALETTES`, `presetById` removed. The
  // deriver and its audits stay, the deprecation withdrawn: a corporate design's colours
  // come through them (docs/corporate-design.md).
  // 0.73.1 (+1, an app's value-and-copy pairs and the kit's own four): `CopyableValue`.
  // 0.74 (+2, an app's measured-file path): `ProcessSteps`, `DEFAULT_PROCESS_STEPS_LABELS`.
  // 0.74 (+5, the same app's live updates): `SseParser`, `connectEventStream`, `useEventStream`,
  // `LiveStatus`, `DEFAULT_LIVE_STATUS_LABELS`.
  ["@eifi1/ui-kit", barrel, 1106],
  // 0.8.0 series-chart marks (+5 here and in the barrel): `anchoredBand`,
  // `visibleSeries`, `seriesLegendEntries`, `axisExtent`, `defaultZoomAxes`.
  // 0.15.4: `resolveTooltipPlacement` (+1 here and in the barrel).
  // 0.35.0 (−13): the zoom maths and `withChartZoom` are the kit's own (API-6b).
  // 0.52 (+1 here and in the barrel): `DEFAULT_TREEMAP_LABELS` (DSP-5).
  // 0.53 (−4, breaking): what 0.52 deprecated — `EDGE_MIN_CONTRAST`, `CHART_INK_HEX`,
  // `resolveTooltipPlacement`, `STROKE_PATTERNS` (API-4).
  // 0.55 (+1 here and in the barrel): `LegendedSeriesChart`.
  // 0.67 (+5, here and in the barrel; A18): `log10Value`, `decadeTicks`, `formatDecade`,
  // `logAxis`, `logX` — the logarithmic axes Kurvenschmiede and Staunlabor each carried.
  ["@eifi1/ui-kit/chart", chart, 56],
  // 0.22.0: DEFAULT_DATA_TABLE_SORT_LABELS, the phone sort control's words (+1).
  // 0.35.0: `resolveDataTableLabels` and `missingDataTableLabels` removed (R1, API-6a) (−2).
  // 0.46.1: `swipePlanRowActions`, the desktop swipe column's derivation (keksdose N3) (+1).
  // 0.52: `compareSortValues`, the client sort's order (+1).
  // 0.53 (−2, breaking): what 0.52 deprecated — `swipePlanRowActions`, `readTableUrlState` (API-4).
  // 0.54: `numberBound`, a server-side number filter's bounds (kastlan proposal 7) (+1).
  // 0.72 (±0, refactor audit 2026-12-08, API-5): the entry is deprecated, every name tagged.
  // 0.73 (breaking): `@eifi1/ui-kit/data-table` removed, its 27 names the barrel's alone.
  // 0.12.0: `FeedbackThread`, `FeedbackComposer` and the `DEFAULT_*_LABELS` of their two
  // namespaces and of `feedbackDialog` (+5 here and in the barrel).
  // 0.15.5: `DEFAULT_MAX_ATTACHMENTS` (+1 here and in the barrel).
  // 0.22.0: ChatComposer, FeedbackComposer under a neutral name (keksdose K17) (+1).
  // 0.27.0: the feedback harmonization's 55 (see the barrel's note above).
  // 0.35.0: `FeedbackComposer` removed, `ChatComposer` stays (API-6d) (−1).
  // 0.40.0: `FEEDBACK_QUEUE_STATUSES`, `feedbackReworkCount` (+2 here and in the barrel).
  // 0.46.0: `feedbackSwipeOmitShown`, the desktop column's omit (dev#598) (+1 here and in the barrel).
  // 0.53 (−14, breaking): what 0.52 deprecated — the slice's 12 unread names (API-4) and
  // `feedbackPageHref`, `feedbackPagePath`.
  // 0.55: `useFeedbackInbox`, `FeedbackInbox` — the inbox assembled once (§13) (+2 here and
  // in the barrel).
  // 0.60.1: `FEEDBACK_SWIPE_ACTIONS` (+1 here and in the barrel).
  // 0.61: `FeedbackPageFrame` (+1 here and in the barrel).
  // 0.61: `deployEnvironment` (+1 here and in the barrel).
  // 0.61: `useFeedbackComments` (+1 here and in the barrel).
  // 0.61: `useFeedbackPublicPage`, `FeedbackPublicPage` — the public page assembled once
  // (§14) (+2 here and in the barrel).
  // 0.66: `isFeedbackBulkPatch` (+1 here and in the barrel).
  // 0.67 (−1): `FEEDBACK_SWIPE_ACTIONS`, deprecated in 0.66.
  ["@eifi1/ui-kit/feedback", feedback, 99],
  // 0.53 (−3, breaking): what 0.52 deprecated — `SEARCH_TIER_POINTS`, `matchEntries`,
  // `normalizeSearchText` (API-4).
  // 0.72 (±0, API-5): the entry is deprecated, as /data-table.
  // 0.73 (breaking): `@eifi1/ui-kit/search` removed, its 6 names the barrel's alone.
  // 0.31.0 (+26): the settings shell and its route, focus, context, heading and
  // catalogue helpers; PublicHeader, RootEntry, RedirectIfAuthed and the
  // last-visited page — the router-aware parts and their companions.
  // 0.32.0 (+3): the phone bar's "More" — AppShellMoreLabels' defaults,
  // DEFAULT_MOBILE_BAR_MAX, splitMobileBar.
  // 0.40.0 (+2): `FillHeight`, `FILL_HEIGHT_CLASS` (docs/page-layout-harmonization.md §1.3).
  // 0.42.0 (+2): `adminMenuEntry`, `AdminMenuRow` (docs/admin-harmonization.md §6.6).
  // 0.42.0 (+10): the top bar's parts (docs/top-bar-harmonization.md §3.1, see the barrel).
  // 0.43.0 (+1): `useAdminMenuEntry` (the 0.42 adoptions, kastlan 2).
  // 0.49.0 (+2, KIT-6, 2026-10-22): `pickMobileBar`, `DEFAULT_MOBILE_MAX_ITEMS`.
  // 0.51.0 (−1): `DEFAULT_MOBILE_BAR_MAX` removed (deprecated in 0.49).
  // 0.51.0 (+1): `DevMenu` (§2.7.1, see the barrel).
  // 0.51.4 (+1): `useFocusParam` (see the barrel).
  // 0.52 (−1): `DevSwitchers` removed (see the barrel).
  // 0.53 (−11, breaking): what 0.52 deprecated — the slice's 10 unread names (API-4) and
  // `RoleSwitcher` (MOD-5).
  // 0.55 (+2): `HeldChangesBanner`, `DEFAULT_HELD_CHANGES_BANNER_LABELS` (§2.6.1, see the barrel).
  // 0.60 (−1, breaking): `PaletteMenu`, deprecated in 0.59 (see the barrel).
  // 0.66 (+2): `TopBarNav`, `DEFAULT_TOP_BAR_NAV_LABELS` (see the barrel).
  // 0.66.3 (+1): `TopBarSignIn` (see the barrel).
  // 0.67 (+1, kit round A, A18): `exactPath`, one page and none beneath it as a PathPattern.
  // 0.70 (+4): `SideNav`, `NavDrawer`, `NavDrawerButton`, `navTargetMatches` (see the barrel).
  ["@eifi1/ui-kit/shell", shell, 58],
  // 0.43.0 (+9): the tours page (see the barrel).
  // 0.43.0 (+3): `resetTourProgress`, `doneCount`, `earnedPoints` (build review, see the barrel).
  // 0.44.0 (+1): `completeTour` (§9.2, see the barrel).
  // 0.50.0 (+4): `useTourGate`, `useTourGateRelease`, `TourGuideButton`,
  // `DEFAULT_TOUR_GUIDE_LABELS` (§11, see the barrel).
  ["@eifi1/ui-kit/tour", tour, 22],
  // 0.11.0: `useOptionalWizardContext` (+1 here and in the barrel), the non-throwing
  // read `useRhfWizardStep` registers through.
  // kastlan 51/52: `IntegerField` and `MoneyField` (+2). Showcase audit: `splitFileName` (+1).
  // 0.12.0: `useWizardStepValidate` and `useWizardNextGate` (+2 here and in the barrel),
  // the non-form step hooks kastlan kept in shared/components/wizard.
  // 0.35.0: `resolveWizardLabels` removed (R1, API-6a) (−1).
  ["@eifi1/ui-kit/wizard", wizard, 11],
  // 0.11.0: `useRhfWizardStep`, the react-hook-form bridge to the wizard's Next gate.
  // 0.12.0: the bound fields — `RhfField`, `RhfTextField`, `RhfTextarea`,
  // `RhfNumberField`, `RhfMoneyField`, `RhfDateField`, `RhfSelect`, `RhfCheckbox`,
  // `RhfCombobox`, `RhfTextCombobox` — and `RhfLineItems` (+11).
  // 0.13.0: `RhfIntegerField`, the digits={0} calculator={false} emptyValue="" preset
  // (kastlan 41) (+1).
  // 0.22.0: RhfTimeInput, RhfDateRangePicker, RhfToggleGroup (kastlan 4), RhfIbanInput,
  // RhfPhoneInput (+5).
  // 0.23.0: RhfCountrySelect, RhfMonthPicker (kastlan) (+2).
  // 0.24.0: RhfInlineEntityCombobox (kastlan's AccountPicker, focus-on-error) (+1).
  // 0.35.0: the shadcn scaffold — FormField, useFormField, FormItem, FormLabel,
  // FormControl, FormDescription, FormMessage — is the bound fields' own (API-6f) (−7).
  // 0.57: RhfQuantityField, a `Quantity` bound to one field (keksdose SL-10) (+1).
  // 0.58: RhfChoiceField, ChoiceField bound to one field (+1).
  ["@eifi1/ui-kit/rhf", rhf, 24],
  // 0.45.0: local-first phase 1 (docs/local-first-harmonization.md §1.6) —
  // `createQueryPersistence`, `DEFAULT_SCRUB_FIELDS`, `SignOutPendingDialog`, `PwaUpdatePrompt`,
  // `SharedComputerChoice`, `isSharedComputer`, `setSharedComputer` and the three
  // `DEFAULT_*_LABELS`. Standalone: its TanStack and idb-keyval peers stay out of the barrel.
  // `isCacheSafe` (+1, keksdose's build review: its query-client tests use it).
  // 0.46.0 (+3, kastlan K2, K3): `removeStaleQueryCopies`, `createServiceWorkerUpdates`,
  // `useServiceWorkerUpdate`.
  // 0.46.0 (+4, local-first §2.3): the leaf utilities `stampAfter`, `isOfflineError`,
  // `readLocalFirst`, `writeLocalFirst`, shared with `/sync` from one module.
  // 0.46.1 (+1, kastlan N5): `uuid5`, the name-based id beside `stampAfter`.
  // 0.61 (+2, Marcel 2026-11-12: the offline thread for every app): `useFeedbackCommentsQuery`
  // and `feedbackCommentsQueryKey`, keksdose's TanStack-backed comment thread.
  // 0.62 (+1, Marcel 2026-11-12: a shared-computer sign-in has a short life):
  // `useSharedComputerIdleSignOut`.
  // 0.66 (+2, refactor audit 2026-11-22, DUP-4): `randomUuid` and `uuid5Sync`, the ids that
  // work over plain http (keksdose's and kastlan's copies).
  // 0.67 (+1, A19): `useSettledQuery`, an answer once the inputs held still.
  ["@eifi1/ui-kit/offline", offline, 25],
  // 0.63 (docs/auth-harmonization.md §12.9): the account layer's frontend half, its first
  // part the session — `createAccountsClient`, `accountStorageEntries`. Standalone: an API of
  // its own, whose later rounds bring TanStack Query hooks the barrel must not reach.
  // 0.63, the round's second part (+4): `describeAccountFailure`, `useDescribeAccountFailure`,
  // `ACCOUNT_FAILURE_CODES` and `DEFAULT_ACCOUNT_FAILURE_LABELS`.
  // (+1) `passkeysAvailable`; the routes are `client.api`, a property, not a name.
  // (+12) the provider and the hooks: `AccountsProvider`, `useAccountsClient`,
  // `accountQueryKeys`, `useCurrentUser`, `useUpdateProfile`, `useChangePassword`,
  // `useEmailChange`, `useAccountSessions`, `usePasskeys`, `useAccountExport`,
  // `useAccountDeletion`, `useInvitationsAdmin`.
  // (+2) the pages: `accountRoutes`, `RequireSession`.
  // (+8) the settings sections: `AccountProfileSection`, `AccountPasswordSection`,
  // `AccountEmailSection`, `AccountSessionsSection`, `AccountPasskeysSection`,
  // `AccountExportSection`, `AccountDeletionSection`, `AccountInvitationsSection`.
  // 0.64 (+2, Staunlabor's dev.1 run): `accountRouteElements`, the pages as JSX `<Route>`s,
  // and `useAccountStorageLines`, the privacy page's lines.
  // 0.64 (+2, Kurvenschmiede's dev.2 run): `accountPage`, one page for a lazy route, and
  // `useFailureBeside`, public for an app's own `describeError`.
  // 0.64 (+6, server-kit 0.30–0.31's user_admin_router): the admin's hooks `useAdminRoster`,
  // `useAdminUserActions`, `useAdminActions`, `useAdminAttention`, `useAdminMail`, `useMailTest`.
  // 0.64 (+5, the admin's sections): `AccountAdminOverviewSection`, `AccountMailTestSection`,
  // `AccountAdminLogSection`, `AccountUserRosterSection` and its words, `DEFAULT_ACCOUNT_ROSTER_LABELS`.
  // 0.64 (+2, server-kit 0.32's second factor): `useTwoFactor` and `AccountTwoFactorSection`.
  // 0.64 (+3, the review page): `AccountTranslationReview`, `useTranslationReviews` and the
  // page's words, `DEFAULT_ACCOUNT_TRANSLATIONS_LABELS`.
  // 0.64 (+5, the feedback pages): `AccountFeedbackPage`, `AccountPublicFeedbackPage`,
  // `useAccountFeedbackSubmit`, `useAccountFeedbackApi` and `accountFeedbackApi`.
  // 0.64 (+9, server-kit 0.32's opt-in teams): `accountTeamsApi`, `ACCOUNT_TEAM_ERROR_CODES`,
  // the hooks `useMyTeams`, `useTeamActions`, `useAdminTeams`, `useAdminTeamActions`, the parts
  // `AccountTeamsSection`, `AccountTeamsPage` and their words, `DEFAULT_ACCOUNT_TEAMS_LABELS`.
  // 0.66 (+1, refactor audit 2026-11-22, API-5): `useAdminActionLog`, the log's query under its
  // own name; `useAdminActions` stays one minor, deprecated.
  // 0.67 (−1): `useAdminActions`, deprecated in 0.66 for `useAdminActionLog`.
  // 0.68 (+10, kit round B, server-kit 0.34's billing layer 2): `useLandingSession`; billing's
  // `accountBillingApi` and `useBillingSwitch`, `useBillingOverview`, `useBillingPlans`,
  // `useBillingActions`, `useBillingPortal`, `useBillingCheckoutReturn`, `useAdminPlans`,
  // `useAdminPlanChange`.
  // 0.68 (+11, kit round B, the rest of server-kit 0.34's layer 2): `accountNotificationsApi`,
  // `useNotificationSettings`, `useUpdateNotificationSettings`, `useUnsubscribe`;
  // `accountLegalApi`, `useLegalChanges`, `useAdminLegalChanges`, `useLegalChangeSend`;
  // `useDemoStart`; `accountTourProgress`, `useAccountTourProgress`.
  // 0.68 (+5, kit round B, the account wired into the shell): `AccountCompleteNamePrompt`,
  // `useAccountZoneReport`, `useAccountLocale`, `useAccountLanguageSave`,
  // `useAccountAppearancePicks`.
  // 0.71 (+1, keksdose): `AccountFeatureProvider`, the feature level and areas on the session.
  ["@eifi1/ui-kit/accounts", accounts, 90],
  // 0.46.0: local-first phase 3 (docs/local-first-harmonization.md §2.3) — `createSyncDb`,
  // `SYNC_DB_STORES`, `createSyncEngine`, `DEFAULT_HOLD_CODES`, `DEFAULT_SYNC_BACKOFF_MS`,
  // `syncEngineFor`, `releaseSyncEngine`, `useSyncWorker`, `useSyncStatus`, `useSyncQuery` and the
  // four leaf utilities `/offline` exports too. Standalone: its Dexie peer stays out of the barrel.
  // 0.46.1 (+3, kastlan N4/N5): `rowByPk`, `SYNC_DB_PK_INDEX` (the opt-in `[entity+pk]` index)
  // and the leaf `uuid5`.
  // 0.53 (−2, breaking): what 0.52 deprecated — `SYNC_DB_STORES`, `DEFAULT_SYNC_BACKOFF_MS` (API-4).
  // 0.66 (+2, DUP-4): the leaf `randomUuid` and `uuid5Sync`, as `/offline`.
  ["@eifi1/ui-kit/sync", sync, 17],
  // 0.46.0: `createFakeSyncTransport`, the scripted `/sync` server for an app's tests.
  ["@eifi1/ui-kit/sync/testing", syncTesting, 1],
  // 0.46.0 (docs/notifications-harmonization.md §10.6 rule 5): the service worker's entry —
  // `handlePushSubscriptionChange`, `resubscribeAfterChange`, `pushSubscriptionInput`,
  // `PUSH_SUBSCRIPTION_CHANGED`. A slice of the barrel that reaches no package
  // (packaging-contract.test.ts).
  ["@eifi1/ui-kit/push-worker", pushWorker, 4],
  // 0.23.0: `parseTextTable`, `tableNumber` — the text door ColumnMapper reads through (+2).
  ["@eifi1/ui-kit/table-text", tableText, 7],
  // 0.34.0: pinned at last (MOD-6, refactor audit 2026-10) — kastlan imports it on 8
  // lines and keksdose on 2, and nothing counted it. The local-calendar ISO helpers.
  // 0.55 (+4, keksdose's 0.51 adoption N2): `setToday`, `todayOverride`, `subscribeToday`,
  // `currentDate` — one "today" the dev clock moves and every helper here reads.
  // 0.66 (+6, refactor audit 2026-11-22, DUP-4): counting from a GIVEN day — `monthStartOf`,
  // `addMonthsIso`, `monthsBetweenIso`, `weekStartOf`, `daysBetweenIso`, `isoWeekNumber`.
  ["@eifi1/ui-kit/dates", dates, 30],
  // 0.35: `CURRENCIES` and `CURRENCY_COUNTRIES` as plain data an app's build tooling
  // imports in Node (keksdose's flag subset read them out of a dist/ file 0.34 moved). A
  // slice of the barrel, not standalone in the sense below: both names are the barrel's
  // too. It imports nothing at all — packaging-contract.test.ts pins that.
  ["@eifi1/ui-kit/currencies", currencies, 2],
  // 0.33.0: the guard an app runs from its own suite — `undeclaredCssVariables`,
  // `KIT_CSS_VARIABLES` and the stylesheet rule they share, `declaredCustomProperties`
  // (docs/colour-roles-harmonization.md §8.3).
  // 0.34.0 (+3): the environment stubs (refactor audit 2026-10, TST-10) —
  // `stubViewportWidth`, `viewportMatchMedia`, `stubResizeObserver`.
  // 0.35 (+1): `setViewportWidth`, a live resize of the active stub (keksdose's 0.34 report).
  // 0.50.1 (+1): `tourStepContext`, a step context for a test (keksdose N4).
  // 0.64 (+1, Kurvenschmiede): `stubDocumentNavigation`.
  // 0.67 (+10, kit round A, A16): `watchActWarnings`, `stubJsdomGaps`, `mockApi`, `MockResponse`,
  // and the catalogue checks `catalogueKeyGaps`, `cataloguePlaceholderMismatches`,
  // `catalogueTextEntries`, `dottedCatalogueKeys`, `informalAddress`, `INFORMAL_ADDRESS`.
  // 0.68.1 (+1, Staunlabor): `configureMockApi`, the setup's one `{ spyOn: vi.spyOn }`.
  ["@eifi1/ui-kit/testing", testing, 20],
  // 0.50: `rowMenuAction`, the row "⋯" opener (keksdose's test/row-menu.ts). Its own entry:
  // it needs Testing Library, and `/testing` reaches no package.
  // 0.67 (+1, kit round A, A16): `settled`, wait until the page has stopped changing.
  ["@eifi1/ui-kit/testing/react", testingReact, 2],
  // 0.35: the ESLint plugin, its `default` export only (`role-utilities`, KS Q6): an app's
  // lint config imports it in Node, so it imports nothing else of the kit.
  ["@eifi1/ui-kit/eslint", eslintPlugin, 1],
  // 0.67 (kit round A, A20): the Node helpers for an app's vite.config.ts — `flagSubset`,
  // `CURRENCY_FLAG_COUNTRIES`, `kitManualChunks`, `KIT_VENDOR_CHUNKS`, `firstWaveGuard`,
  // `firstWaveProblems`.
  // 0.69 (+1, keksdose): `languageFlagCountries`, the language sheet's flags from the kit's table.
  ["@eifi1/ui-kit/vite", vitePlugins, 7],
  // 0.68 (kit round B, the explainers): `Tex`, `texNumber`, `Equation` and
  // `DEFAULT_EQUATION_LABELS` — formulas, with KaTeX an optional peer of this entry alone.
  ["@eifi1/ui-kit/math", math, 4],
  // 0.75: `CodeBlock`, `CodeDiff`, `DEFAULT_CODE_LABELS`, `tokenizePython`, `diffLines`,
  // `foldUnchanged` — source code to read, behind an entry of its own so a page without code
  // loads none of it.
  ["@eifi1/ui-kit/code", code, 6],
  // 0.68 (kit round C, the i18n bootstrap): `createI18nextBootstrap` — i18next and
  // react-i18next optional peers of this entry alone.
  ["@eifi1/ui-kit/i18next", i18nextEntry, 1],
  // 0.18.0: the only German left (see the history above); `uiKitLabelsDeCh` (+1).
  ["@eifi1/ui-kit/i18n/de-CH", i18nDeCh, 2],
  // 0.17.0: `uiKitLabelsEn(numberLocale)`, the English defaults with grouped counts
  // (kastlan 58). Runtime only: a constant would read as the raw-count defaults.
  ["@eifi1/ui-kit/i18n/en", i18nEn, 1],
  ["@eifi1/ui-kit/i18n/es", i18nEs, 2],
  ["@eifi1/ui-kit/i18n/fr", i18nFr, 2],
  ["@eifi1/ui-kit/i18n/hu", i18nHu, 2],
  ["@eifi1/ui-kit/i18n/it", i18nIt, 2],
  ["@eifi1/ui-kit/i18n/zh", i18nZh, 2],
];

/**
 * Entries that are deliberately NOT slices of the barrel. `/rhf` must stay out of it —
 * the barrel may not import react-hook-form (packaging-contract enforces that), or
 * every app would need it installed. `/table-text` is pure string handling with no
 * component to sit beside, standalone the way `/dates` is. The `/i18n/<code>`
 * translations are data an app opts into per language, never part of the barrel.
 */
const STANDALONE = new Set([
  "@eifi1/ui-kit/rhf",
  "@eifi1/ui-kit/offline",
  "@eifi1/ui-kit/accounts",
  "@eifi1/ui-kit/sync",
  "@eifi1/ui-kit/sync/testing",
  "@eifi1/ui-kit/table-text",
  "@eifi1/ui-kit/dates",
  // Test helpers, never part of an app's bundle.
  "@eifi1/ui-kit/testing",
  "@eifi1/ui-kit/testing/react",
  // Lint tooling, the same.
  "@eifi1/ui-kit/eslint",
  // Build tooling (0.67), the same.
  "@eifi1/ui-kit/vite",
  // KaTeX's entry (0.68): the barrel may not import an optional peer.
  "@eifi1/ui-kit/math",
  // Source code (0.75): its own entry so a page without code loads none of it.
  "@eifi1/ui-kit/code",
  // i18next's entry (0.68): the barrel may not import an optional peer.
  "@eifi1/ui-kit/i18next",
  ...ENTRIES.map(([name]) => name).filter((name) => name.startsWith("@eifi1/ui-kit/i18n/")),
]);

describe("public surface", () => {
  it.each(ENTRIES)("%s exports exactly %#", (name, mod, count) => {
    const names = Object.keys(mod).sort();
    expect(names, `${name} gained or lost an export:\n  ${names.join("\n  ")}`).toHaveLength(count);
  });

  // No test here for a star-export collision: `Object.keys` of a namespace never repeats a
  // name, and ESM drops an ambiguous `export *` name without a word, so a test of the merged
  // namespace cannot fail; the one that stood here never could. The typecheck stops it:
  // TS2308, "Module … has already exported a member named …" (refactor audit 2026-12-08,
  // API-6).

  it("every subpath is a strict subset of the barrel", () => {
    // The subpaths are a re-slicing of the main barrel, not a second API. If one grows a
    // name the barrel does not have, there are now two public surfaces to maintain.
    const inBarrel = new Set(Object.keys(barrel));
    for (const [name, mod] of ENTRIES.slice(1).filter(([n]) => !STANDALONE.has(n))) {
      const extra = Object.keys(mod).filter((k) => !inBarrel.has(k));
      expect(extra, `${name} exports names the barrel does not: ${extra.join(", ")}`).toEqual([]);
    }
  });
});

describe("standalone entries", () => {
  it("share no names with the barrel, so an import can never mean two things", () => {
    const inBarrel = new Set(Object.keys(barrel));
    for (const [name, mod] of ENTRIES.filter(([n]) => STANDALONE.has(n))) {
      const both = Object.keys(mod).filter((k) => inBarrel.has(k));
      expect(both, `${name} re-uses barrel names: ${both.join(", ")}`).toEqual([]);
    }
  });
});

/**
 * The slices and the barrel, types included (refactor audit 2026-10, MOD-5).
 *
 * `Object.keys` sees only what exists at run time, so the checks above are blind to
 * types — and the drift the audit found was type-only: the barrel typed out its own copy
 * of `/data-table`'s list and had `DataTableCellProps` and `DataTableHeadProps`, which
 * `/data-table` did not. Since 0.34 the barrel re-exports each slice whole
 * (`export * from "./chart"`; the data-table suite and the search, which had entries of their
 * own until 0.73, it names itself); these hold
 * that shape. Read from the source, the way a bundler reads it — no type checker, which
 * would load the whole kit for a list of names.
 */
const SRC = join(process.cwd(), "src");
// `currencies` is one module that re-exports nothing, so only the second rule bites:
// `CurrencyOption`, a type, has to reach the barrel too (0.35).
const SLICES = ["chart", "currencies", "feedback", "shell", "tour", "wizard"];

const sourceOf = (base: string) =>
  [".ts", ".tsx", "/index.ts", "/index.tsx"].map((ext) => base + ext).find((f) => existsSync(f));

/** The modules `file`'s own `export … from` statements name, resolved to source files. */
function reExported(file: string): string[] {
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  return sf.statements
    .filter((st): st is ts.ExportDeclaration => ts.isExportDeclaration(st) && !!st.moduleSpecifier)
    .map((st) => {
      const spec = (st.moduleSpecifier as ts.StringLiteral).text;
      const target = sourceOf(resolve(file, "..", spec));
      if (!target) throw new Error(`${file}: cannot resolve ${spec}`);
      return target;
    });
}

/** Every name `file` exports, value or type: its own declarations, the names it re-exports,
 *  and, through `export *`, every name of the modules it re-exports whole. */
/** Each source file parsed once for the whole file: the props guard walks every entry's module
 *  graph, the barrel's reaching nearly all of src/, and parsing it again per entry ran past the
 *  test timeout under the full check's load. */
const PARSED = new Map<string, ts.SourceFile>();
function parsed(file: string): ts.SourceFile {
  let sf = PARSED.get(file);
  if (!sf) PARSED.set(file, (sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true)));
  return sf;
}

function exportedNames(file: string, seen = new Set<string>()): Set<string> {
  const names = new Set<string>();
  if (seen.has(file)) return names;
  seen.add(file);
  const sf = parsed(file);
  for (const st of sf.statements) {
    if (ts.isExportDeclaration(st)) {
      if (st.exportClause && ts.isNamedExports(st.exportClause)) {
        for (const el of st.exportClause.elements) names.add(el.name.text);
      } else if (st.exportClause) {
        names.add(st.exportClause.name.text);
      } else {
        const target = sourceOf(resolve(file, "..", (st.moduleSpecifier as ts.StringLiteral).text));
        for (const name of exportedNames(target!, seen)) if (name !== "default") names.add(name);
      }
    } else if (ts.canHaveModifiers(st) && ts.getModifiers(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) names.add(d.name.text);
      } else if ("name" in st && st.name && ts.isIdentifier(st.name as ts.Node)) {
        names.add((st.name as ts.Identifier).text);
      }
    }
  }
  return names;
}

describe("the slices are the barrel's, types included (MOD-5)", () => {
  it("the barrel names a slice's modules only through that slice", () => {
    // A second, hand-typed copy of a slice's list in the barrel is how the two drifted.
    const barrelModules = new Set(reExported(join(SRC, "index.ts")));
    for (const slice of SLICES) {
      const copied = reExported(join(SRC, `${slice}.ts`)).filter((m) => barrelModules.has(m));
      expect(copied, `src/index.ts names /${slice}'s modules itself; use \`export * from "./${slice}"\``).toEqual([]);
    }
  });

  it("every name a slice exports, types included, is the barrel's too", () => {
    const inBarrel = exportedNames(join(SRC, "index.ts"));
    for (const slice of SLICES) {
      const missing = [...exportedNames(join(SRC, `${slice}.ts`))].filter((name) => !inBarrel.has(name));
      expect(missing, `/${slice} exports names the barrel does not: ${missing.join(", ")}`).toEqual([]);
    }
  });

  it("is not vacuous: it reads the types, and the slices' modules", () => {
    const names = exportedNames(join(SRC, "index.ts"));
    // Type-only names, which `Object.keys` cannot see; the two the audit found missing.
    expect(names.has("DataTableCellProps") && names.has("DataTableHeadProps")).toBe(true);
    expect(names.size).toBeGreaterThan(Object.keys(barrel).length);
    expect(reExported(join(SRC, "chart.ts")).length).toBeGreaterThan(5);
  });
});

/**
 * Every public component's props are exported, from the entry that exports the component
 * (CONTRIBUTING rule 4's checklist: "Its props are exported as `<Name>Props`").
 *
 * The rule was checked by hand, one audit at a time: 2026-10's API-9 and 2026-11-22's API-5(c)
 * each exported a batch, and 2026-12-08 found 30 more (23 inline, 7 named but private), 15 of
 * them read by an app (refactor audit 2026-12-08, API-2). Read from the source, like the MOD-5
 * test above: each exported function with a capitalised name, from every entry but the two
 * leaving in 0.73, must take as its first parameter a type that entry exports, types
 * included (or `ComponentProps*<…>`, or `PropsWithChildren<…>` of an exported one). An inline
 * `{ … }` fails.
 */
const UNEXPORTED_PROPS: Record<string, string> = {};

/** The source file behind each entry of package.json's `exports` (`./dist/x.d.ts` → `src/x`). */
function entrySources(): Array<[entry: string, file: string]> {
  const { exports } = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
    exports: Record<string, string | { types?: string }>;
  };
  return Object.entries(exports).flatMap(([key, target]) => {
    if (typeof target !== "object" || !target.types || key.includes("*")) return [];
    const file = sourceOf(join(process.cwd(), target.types.replace(/^\.\/dist\//, "src/").replace(/\.d\.ts$/, "")));
    return file ? [[key, file] as [string, string]] : [];
  });
}

type Declared = ts.FunctionLikeDeclaration | ts.VariableDeclaration;

/** The function-like declarations `file` exports by name, followed through its re-exports. */
/** Shared across entries: a file's exported functions do not depend on who asks. */
const FUNCTIONS = new Map<string, Map<string, Declared>>();
function exportedFunctions(file: string, seen = FUNCTIONS): Map<string, Declared> {
  const cached = seen.get(file);
  if (cached) return cached;
  const out = new Map<string, Declared>();
  seen.set(file, out);
  const sf = parsed(file);
  const local = new Map<string, Declared>();
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name) local.set(st.name.text, st);
    if (ts.isVariableStatement(st))
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) local.set(d.name.text, d);
  }
  const exported = (st: ts.Statement) =>
    ts.canHaveModifiers(st) && ts.getModifiers(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  for (const st of sf.statements) {
    if (ts.isExportDeclaration(st) && !st.isTypeOnly) {
      const from = st.moduleSpecifier
        ? exportedFunctions(sourceOf(resolve(file, "..", (st.moduleSpecifier as ts.StringLiteral).text))!, seen)
        : local;
      if (!st.exportClause) for (const [name, d] of from) out.set(name, d);
      else if (ts.isNamedExports(st.exportClause))
        for (const el of st.exportClause.elements) {
          const d = !el.isTypeOnly && from.get((el.propertyName ?? el.name).text);
          if (d) out.set(el.name.text, d);
        }
    } else if (exported(st) && ts.isFunctionDeclaration(st) && st.name) out.set(st.name.text, st);
    else if (exported(st) && ts.isVariableStatement(st))
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) out.set(d.name.text, d);
  }
  return out;
}

/** The props parameter's type as written: a function's first parameter's, an arrow's. */
function propsType(d: Declared): ts.TypeNode | "none" | undefined {
  let fn: ts.Node | undefined = d;
  if (ts.isVariableDeclaration(d)) {
    fn = d.initializer;
    // `memo(function X(props: P) …)` and the like: the function inside the call.
    while (fn && ts.isCallExpression(fn)) fn = fn.arguments.find((a) => ts.isFunctionLike(a)) ?? undefined;
  }
  if (!fn || !ts.isFunctionLike(fn)) return undefined;
  const [first] = (fn as ts.SignatureDeclaration).parameters;
  return first ? first.type : "none";
}

/** Why `type` is not a props type an app can name from `exported`; `null` when it is. */
function unnamedProps(type: ts.TypeNode | undefined, exported: Set<string>): string | null {
  if (!type) return "no annotation";
  if (ts.isUnionTypeNode(type) || ts.isIntersectionTypeNode(type)) {
    for (const part of type.types) {
      const why = unnamedProps(part, exported);
      if (why) return why;
    }
    return null;
  }
  if (ts.isParenthesizedTypeNode(type)) return unnamedProps(type.type, exported);
  if (!ts.isTypeReferenceNode(type)) return `inline ${type.getText().slice(0, 40).replace(/\s+/g, " ")}…`;
  const name = ts.isIdentifier(type.typeName) ? type.typeName.text : type.typeName.right.text;
  if (/^ComponentProps/.test(name)) return null;
  if (name === "PropsWithChildren") return unnamedProps(type.typeArguments?.[0], exported);
  return exported.has(name) ? null : `${name} is not exported`;
}

describe("every public component's props are exported (refactor audit 2026-12-08, API-2)", () => {
  const entries = entrySources();

  it("from the entry that exports the component", () => {
    const missing: string[] = [];
    for (const [entry, file] of entries) {
      const exported = exportedNames(file);
      for (const [name, d] of exportedFunctions(file)) {
        if (!/^[A-Z]/.test(name) || name in UNEXPORTED_PROPS) continue;
        const type = propsType(d);
        if (type === "none") continue;
        // A constant that is no function (`ChartLegend = RechartsLegend`, `DEFAULT_*`).
        if (type === undefined && !(ts.isFunctionLike(d) || (ts.isVariableDeclaration(d) && d.initializer))) continue;
        const why = type === undefined ? null : unnamedProps(type, exported);
        if (why) missing.push(`${entry === "." ? "@eifi1/ui-kit" : `@eifi1/ui-kit/${entry.slice(2)}`} ${name}: ${why}`);
      }
    }
    expect([...new Set(missing)].sort()).toEqual([]);
  }, 60_000);

  it("keeps its exceptions to components that still need one", () => {
    const all = new Map(entries.flatMap(([, file]) => [...exportedFunctions(file)]));
    for (const name of Object.keys(UNEXPORTED_PROPS)) {
      const d = all.get(name);
      expect(d, `${name} is no exported component`).toBeDefined();
      expect(unnamedProps(propsType(d!) as ts.TypeNode, exportedNames(join(SRC, "index.ts"))), name).not.toBeNull();
    }
  });

  it("is not vacuous: it reads the components behind `export *`, and finds an inline props type", () => {
    const barrel = exportedFunctions(join(SRC, "index.ts"));
    expect(barrel.has("Button") && barrel.has("DataTable") && barrel.has("ThemeToggle")).toBe(true);
    const sf = ts.createSourceFile("x.tsx", "function X(props: { a: string }) {}", ts.ScriptTarget.Latest, true);
    const fn = sf.statements[0] as ts.FunctionDeclaration;
    expect(unnamedProps(fn.parameters[0].type, new Set())).toMatch(/^inline/);
  });
});
