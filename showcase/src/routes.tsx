import {
  ALargeSmall,
  AppWindow,
  Blocks,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ChartColumn,
  ChartArea,
  ChartBar,
  ChartPie,
  Bookmark,
  Bell,
  Images,
  KeyRound,
  UserCog,
  Link2,
  Percent,
  ChartLine,
  ChevronsUpDown,
  ClipboardCheck,
  ClipboardCopy,
  Command,
  CreditCard,
  CloudOff,
  Compass,
  Contrast,
  Component as ComponentIcon,
  Contact,
  FileText,
  FileUp,
  Footprints,
  FunctionSquare,
  Gauge,
  Grid3x3,
  FlaskConical,
  Inbox,
  Languages,
  Layers,
  Layout,
  ListTree,
  FileCode,
  List as ListIcon,
  ListChecks,
  Mail,
  PanelTop,
  LayoutGrid,
  LayoutPanelLeft,
  Loader,
  MessageCircleQuestion,
  ListFilter,
  MessageSquarePlus,
  MousePointerClick,
  MoveHorizontal,
  Palette,
  PanelTopClose,
  PanelsTopLeft,
  Paperclip,
  PenLine,
  Pin,
  Puzzle,
  RefreshCw,
  ScrollText,
  Server,
  Settings as SettingsIcon,
  ShieldAlert,
  Sigma,
  Shapes,
  SwatchBook,
  Table,
  Tags,
  TextCursorInput,
  ToggleRight,
  Wand2,
  Wrench,
  LayoutTemplate,
  Radical,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AppShellNavItem } from "@eifi1/ui-kit";
import { lazySection } from "./lib/lazy-section";

const Foundations = lazySection(() => import("./sections/foundations"), "Foundations");
const PaletteGenerator = lazySection(() => import("./sections/palette-generator"), "PaletteGenerator");
const Designer = lazySection(() => import("./sections/designer"), "Designer");
const ButtonsSurfaces = lazySection(() => import("./sections/buttons-surfaces"), "ButtonsSurfaces");
const ChipsToggles = lazySection(() => import("./sections/chips-toggles"), "ChipsToggles");
const Fields = lazySection(() => import("./sections/fields"), "Fields");
const FormsRhf = lazySection(() => import("./sections/forms-rhf"), "FormsRhf");
const Choices = lazySection(() => import("./sections/choices"), "Choices");
const SliderFieldDemo = lazySection(() => import("./sections/choices"), "SliderFieldDemo");
const TimeInputDemo = lazySection(() => import("./sections/number-time-demo"), "TimeInputDemo");
const FileInputs = lazySection(() => import("./sections/file-inputs"), "FileInputs");
const ComboboxDemo = lazySection(() => import("./sections/combobox"), "ComboboxDemo");
const FieldAnatomyDemo = lazySection(() => import("./sections/field-anatomy-demo"), "FieldAnatomyDemo");
const SelectionDemo = lazySection(() => import("./sections/selection-demo"), "SelectionDemo");
const LayoutDemo = lazySection(() => import("./sections/layout-demo"), "LayoutDemo");
const MeasuredGridDemo = lazySection(() => import("./sections/measured-grid-demo"), "MeasuredGridDemo");
const TableTextDemo = lazySection(() => import("./sections/table-text-demo"), "TableTextDemo");
const ConfirmDemo = lazySection(() => import("./sections/confirm"), "ConfirmDemo");
const NumberStepsDemo = lazySection(() => import("./sections/numbers-more-demo"), "NumberStepsDemo");
const SignatureViewDemo = lazySection(() => import("./sections/numbers-more-demo"), "SignatureViewDemo");
const WeekStartDemo = lazySection(() => import("./sections/numbers-more-demo"), "WeekStartDemo");
const SignaturePasswordDemo = lazySection(() => import("./sections/signature-password-demo"), "SignaturePasswordDemo");
const StatsDemo = lazySection(() => import("./sections/stats-demo"), "StatsDemo");
const SeriesChartDemo = lazySection(() => import("./sections/series-chart-demo"), "SeriesChartDemo");
const Numbers = lazySection(() => import("./sections/numbers"), "Numbers");
const EntityPickers = lazySection(() => import("./sections/entity-pickers"), "EntityPickers");
const DropdownParts = lazySection(() => import("./sections/dropdown-parts"), "DropdownParts");
const Dialogs = lazySection(() => import("./sections/overlays"), "Dialogs");
const PopoversMenusTooltips = lazySection(() => import("./sections/overlays"), "PopoversMenusTooltips");
const Dates = lazySection(() => import("./sections/dates"), "Dates");
const MonthPickerDemo = lazySection(() => import("./sections/month-picker-demo"), "MonthPickerDemo");
const DataTableDemo = lazySection(() => import("./sections/data-table"), "DataTableDemo");
const DataTableServerSection = lazySection(() => import("./sections/data-table-server"), "DataTableServerSection");
const DataTablePartsSection = lazySection(() => import("./sections/data-table-parts"), "DataTablePartsSection");
const Charts = lazySection(() => import("./sections/charts"), "Charts");
const TreemapDemo = lazySection(() => import("./sections/treemap-demo"), "TreemapDemo");
const ChartDrilldowns = lazySection(() => import("./sections/chart-drilldowns"), "ChartDrilldowns");
const ShellSection = lazySection(() => import("./sections/shell"), "ShellSection");
const Settings = lazySection(() => import("./sections/settings"), "Settings");
const FeedbackCompose = lazySection(() => import("./sections/feedback-compose"), "FeedbackCompose");
const FeedbackInbox = lazySection(() => import("./sections/feedback-inbox"), "FeedbackInbox");
const Wizard = lazySection(() => import("./sections/wizard"), "Wizard");
const GuidedTour = lazySection(() => import("./sections/tour"), "GuidedTour");
const CommandPaletteDemo = lazySection(() => import("./sections/command-palette-demo"), "CommandPaletteDemo");
const Search017Demo = lazySection(() => import("./sections/search-017-demo"), "Search017Demo");
const SwipeableRowDemo = lazySection(() => import("./sections/swipeable-row-demo"), "SwipeableRowDemo");
const HooksLib = lazySection(() => import("./sections/hooks-lib"), "HooksLib");
const Helpers = lazySection(() => import("./sections/helpers"), "Helpers");
const GettingStarted = lazySection(() => import("./sections/overview"), "GettingStarted");
const GroupOverview = lazySection(() => import("./sections/overview"), "GroupOverview");
const FeedbackProgress = lazySection(() => import("./sections/feedback-progress"), "FeedbackProgress");
const DescriptionTable = lazySection(() => import("./sections/description-table"), "DescriptionTable");
const TreeViewDemo = lazySection(() => import("./sections/tree-view-demo"), "TreeViewDemo");
const ConfirmFloating = lazySection(() => import("./sections/confirm-floating"), "ConfirmFloating");
const TypedConfirmReauthDemo = lazySection(() => import("./sections/confirm"), "TypedConfirmReauthDemo");
const ClipboardTiming = lazySection(() => import("./sections/clipboard-timing"), "ClipboardTiming");
const SeriesChartMarks = lazySection(() => import("./sections/series-chart-marks"), "SeriesChartMarks");
const Localisation = lazySection(() => import("./sections/localisation"), "Localisation");
const TranslationReviewDemo = lazySection(() => import("./sections/translation-review-demo"), "TranslationReviewDemo");
// The i18n bootstrap: an app's languages decided once, and the start on i18next.
const AppLanguagesDemo = lazySection(() => import("./sections/app-languages"), "AppLanguagesDemo");
const KitReviewPage = lazySection(() => import("./kit-review/kit-review-page"), "KitReviewPage");
const ListsMenus = lazySection(() => import("./sections/lists-menus"), "ListsMenus");
const PageStructure = lazySection(() => import("./sections/page-structure"), "PageStructure");
const ButtonLabelsTones = lazySection(() => import("./sections/button-labels-demo"), "ButtonLabelsTones");
const ChipHuesToggleField = lazySection(() => import("./sections/chip-hues-demo"), "ChipHuesToggleField");
const FeedbackMore = lazySection(() => import("./sections/feedback-more-demo"), "FeedbackMore");
const ToastsDemo = lazySection(() => import("./sections/toast-demo"), "ToastsDemo");
const DescriptionTableMore = lazySection(() => import("./sections/description-table-more"), "DescriptionTableMore");
const DisclosureMore = lazySection(() => import("./sections/disclosure-more-demo"), "DisclosureMore");
const IntegerTicksDemo = lazySection(() => import("./sections/series-chart-ticks-keys"), "IntegerTicksDemo");
const LogAxesDemo = lazySection(() => import("./sections/series-chart-ticks-keys"), "LogAxesDemo");
const KeyboardPointsDemo = lazySection(() => import("./sections/series-chart-ticks-keys"), "KeyboardPointsDemo");
const RowBudgetDemo = lazySection(() => import("./sections/series-chart-thin-demo"), "RowBudgetDemo");
const DialogOpenDemo = lazySection(() => import("./sections/dialog-open-demo"), "DialogOpenDemo");
const TooltipDemo = lazySection(() => import("./sections/tooltip"), "TooltipDemo");
const FloatingActions = lazySection(() => import("./sections/floating-actions-demo"), "FloatingActions");
const CalendarHeatmapDemo = lazySection(() => import("./sections/calendar-heatmap-demo"), "CalendarHeatmapDemo");
const MonthViewDemo = lazySection(() => import("./sections/month-view-demo"), "MonthViewDemo");
const ButtonsMore = lazySection(() => import("./sections/buttons-more-demo"), "ButtonsMore");
const AccountMenuDemo = lazySection(() => import("./sections/account-menu-demo"), "AccountMenuDemo");
const ToggleCaptionDemo = lazySection(() => import("./sections/toggle-caption-demo"), "ToggleCaptionDemo");
const ActionCardDemo = lazySection(() => import("./sections/action-card-demo"), "ActionCardDemo");
const NavPillsDemo = lazySection(() => import("./sections/nav-pills-demo"), "NavPillsDemo");
const NavPillsScrollDemo = lazySection(() => import("./sections/nav-pills-demo"), "NavPillsScrollDemo");
const ProgressSegmentsDemo = lazySection(() => import("./sections/progress-segments-demo"), "ProgressSegmentsDemo");
const ProgressMarkersDemo = lazySection(() => import("./sections/progress-segments-demo"), "ProgressMarkersDemo");
const ProgressLegendTone018Demo = lazySection(
  () => import("./sections/progress-018-demo"),
  "ProgressLegendTone018Demo",
);
const FieldDemo = lazySection(() => import("./sections/field-demo"), "FieldDemo");
const RhfWizardDemo = lazySection(() => import("./sections/rhf-wizard-demo"), "RhfWizardDemo");
const ListDragDemo = lazySection(() => import("./sections/list-drag-demo"), "ListDragDemo");
const List016Demo = lazySection(() => import("./sections/list-016-demo"), "List016Demo");
const AlertBannerBlockDemo = lazySection(() => import("./sections/feedback-more-demo"), "AlertBannerBlockDemo");
const BulkActionBarPanelDemo = lazySection(() => import("./sections/lists-menus"), "BulkActionBarPanelDemo");
const EmptyStateSmallDemo = lazySection(() => import("./sections/feedback-more-demo"), "EmptyStateSmallDemo");
const OnboardingChecklistDemo = lazySection(
  () => import("./sections/onboarding-checklist-demo"),
  "OnboardingChecklistDemo",
);
const ProcessStepsDemo = lazySection(() => import("./sections/process-steps-demo"), "ProcessStepsDemo");
const IconButtonDisabledReasonDemo = lazySection(
  () => import("./sections/buttons-more-demo"),
  "IconButtonDisabledReasonDemo",
);
const DisabledReasonLineDemo = lazySection(() => import("./sections/buttons-more-demo"), "DisabledReasonLineDemo");
const MenuItemBadgeDemo = lazySection(() => import("./sections/lists-menus"), "MenuItemBadgeDemo");
const MinBarLengthDemo = lazySection(() => import("./sections/series-chart-marks"), "MinBarLengthDemo");
const SectionLabelMdDemo = lazySection(() => import("./sections/page-structure"), "SectionLabelMdDemo");
const Layout013Demo = lazySection(() => import("./sections/layout-013-demo"), "Layout013Demo");
const PageHeader014Demo = lazySection(() => import("./sections/page-header-014-demo"), "PageHeader014Demo");
const StatusDotHuesDemo = lazySection(() => import("./sections/page-structure"), "StatusDotHuesDemo");
const TableHeaderValignDemo = lazySection(() => import("./sections/description-table-more"), "TableHeaderValignDemo");
const LinksDemo = lazySection(() => import("./sections/links-demo"), "LinksDemo");
const Links013Demo = lazySection(() => import("./sections/links-013-demo"), "Links013Demo");
const Buttons012 = lazySection(() => import("./sections/buttons-012-demo"), "Buttons012");
const Surfaces016Demo = lazySection(() => import("./sections/surfaces-016-demo"), "Surfaces016Demo");
const Surfaces017Demo = lazySection(() => import("./sections/surfaces-017-demo"), "Surfaces017Demo");
const LineItemsDemo = lazySection(() => import("./sections/line-items"), "LineItemsDemo");
const RhfFieldsDemo = lazySection(() => import("./sections/forms-rhf"), "RhfFieldsDemo");
const Forms013Demo = lazySection(() => import("./sections/forms-013-demo"), "Forms013Demo");
const Forms0142Demo = lazySection(() => import("./sections/forms-0142-demo"), "Forms0142Demo");
const WizardStepHooksDemo = lazySection(() => import("./sections/wizard-012-demo"), "WizardStepHooksDemo");
const DescriptionPlaceholderDemo = lazySection(() => import("./sections/table-012-demo"), "DescriptionPlaceholderDemo");
const TableVariantsDemo = lazySection(() => import("./sections/table-012-demo"), "TableVariantsDemo");
const TableStackDemo = lazySection(() => import("./sections/table-012-demo"), "TableStackDemo");
const TableSortDemo = lazySection(() => import("./sections/table-sort"), "TableSortDemo");
const DataTableUrlFiltersDemo = lazySection(() => import("./sections/data-table-server"), "DataTableUrlFiltersDemo");
const UrlStateDemo = lazySection(() => import("./sections/url-state-demo"), "UrlStateDemo");
const FormattingDemo = lazySection(() => import("./sections/formatting-demo"), "FormattingDemo");
const Signals016Demo = lazySection(() => import("./sections/signals-016-demo"), "Signals016Demo");
const Signals017Demo = lazySection(() => import("./sections/signals-017-demo"), "Signals017Demo");
const FormActionsDemo = lazySection(() => import("./sections/form-actions"), "FormActionsDemo");
const WriteLock018Demo = lazySection(() => import("./sections/write-lock-018-demo"), "WriteLock018Demo");
const LoadingState016Demo = lazySection(() => import("./sections/feedback-more-demo"), "LoadingState016Demo");
const Media016Demo = lazySection(() => import("./sections/media-demo"), "Media016Demo");
const Numbers016Demo = lazySection(() => import("./sections/numbers"), "Numbers016Demo");
const QuantityDemo = lazySection(() => import("./sections/numbers"), "QuantityDemo");
const Files016Demo = lazySection(() => import("./sections/file-inputs"), "Files016Demo");
const Chips016Demo = lazySection(() => import("./sections/chips-toggles"), "Chips016Demo");
const ChipSnapEdges018Demo = lazySection(() => import("./sections/chip-toast-018-demo"), "ChipSnapEdges018Demo");
const ToastMiddleClick018Demo = lazySection(() => import("./sections/chip-toast-018-demo"), "ToastMiddleClick018Demo");
const ServerWake018Demo = lazySection(() => import("./sections/server-wake-018-demo"), "ServerWake018Demo");
const SessionRefresh034Demo = lazySection(() => import("./sections/session-refresh-034-demo"), "SessionRefresh034Demo");
const HotkeyDemo = lazySection(() => import("./sections/states-012-demo"), "HotkeyDemo");
const StatesDemo = lazySection(() => import("./sections/states-012-demo"), "StatesDemo");
const QueryState067Demo = lazySection(() => import("./sections/query-state"), "QueryState067Demo");
const ApiFailure067Demo = lazySection(() => import("./sections/query-state"), "ApiFailure067Demo");
const ErrorBoundary013Demo = lazySection(() => import("./sections/error-boundary-013-demo"), "ErrorBoundary013Demo");
const PieChartDemo = lazySection(() => import("./sections/pie-chart-demo"), "PieChartDemo");
const HeatmapRampDemo = lazySection(() => import("./sections/heatmap-012-demo"), "HeatmapRampDemo");
const MonthStepperDemo = lazySection(() => import("./sections/calendars-012-demo"), "MonthStepperDemo");
const Display013Demo = lazySection(() => import("./sections/display-013-demo"), "Display013Demo");
const OutsideDaysDemo = lazySection(() => import("./sections/calendars-012-demo"), "OutsideDaysDemo");
const PickerSheetClipsDemo = lazySection(() => import("./sections/dropdown-parts"), "PickerSheetClipsDemo");
const MediaDemo = lazySection(() => import("./sections/media-demo"), "MediaDemo");
const AuthAccountDemo = lazySection(() => import("./sections/auth-account-demo"), "AuthAccountDemo");
const FeedbackComposerDemo = lazySection(() => import("./sections/feedback-inbox/composer"), "FeedbackComposerDemo");
const ShellBrandDemo = lazySection(() => import("./sections/shell-012-demo"), "ShellBrandDemo");
const AccountHeaderLinkDemo = lazySection(() => import("./sections/shell"), "AccountHeaderLinkDemo");
const FeedbackAttachment016Demo = lazySection(() => import("./sections/feedback-compose"), "FeedbackAttachment016Demo");
const PasskeysDemo = lazySection(() => import("./sections/passkeys"), "PasskeysDemo");
const AccountRoster018Demo = lazySection(() => import("./sections/account-018-demo"), "AccountRoster018Demo");
const Share018Demo = lazySection(() => import("./sections/share-018-demo"), "Share018Demo");
const LegalDemo = lazySection(() => import("./sections/legal"), "LegalDemo");
const AuthForms029Demo = lazySection(() => import("./sections/auth-forms-029-demo"), "AuthForms029Demo");
const AuthPages029Demo = lazySection(() => import("./sections/auth-pages-029-demo"), "AuthPages029Demo");
const EmailVerificationBanner029Demo = lazySection(
  () => import("./sections/auth-pages-029-demo"),
  "EmailVerificationBanner029Demo",
);
const PersonNames029Demo = lazySection(() => import("./sections/auth-pages-029-demo"), "PersonNames029Demo");
const CompanySwitcher029Demo = lazySection(() => import("./sections/auth-pages-029-demo"), "CompanySwitcher029Demo");
const Account030Demo = lazySection(() => import("./sections/account-030-demo"), "Account030Demo");
const NotificationsPage = lazySection(() => import("./sections/notifications"), "NotificationsPage");
const UserRoster030Demo = lazySection(() => import("./sections/admin-030-demo"), "UserRoster030Demo");
const RolesEditor030Demo = lazySection(() => import("./sections/admin-030-demo"), "RolesEditor030Demo");
const Invitations030Demo = lazySection(() => import("./sections/admin-030-demo"), "Invitations030Demo");
const AccountDeletionChip030Demo = lazySection(() => import("./sections/admin-030-demo"), "AccountDeletionChip030Demo");
const SettingsDesktop031Demo = lazySection(() => import("./sections/settings-031-demo"), "SettingsDesktop031Demo");
const SettingsPhone031Demo = lazySection(() => import("./sections/settings-031-demo"), "SettingsPhone031Demo");
const SettingsAdmin031Demo = lazySection(() => import("./sections/settings-031-demo"), "SettingsAdmin031Demo");
const SettingsSearchEntries031Demo = lazySection(
  () => import("./sections/settings-031-demo"),
  "SettingsSearchEntries031Demo",
);
const SampleLanding031Demo = lazySection(() => import("./sections/landing-031-demo"), "SampleLanding031Demo");
const PublicPage051Demo = lazySection(() => import("./sections/landing-031-demo"), "PublicPage051Demo");
const PublicHeaderStates031Demo = lazySection(() => import("./sections/landing-031-demo"), "PublicHeaderStates031Demo");
const DemoStart031Demo = lazySection(() => import("./sections/landing-031-demo"), "DemoStart031Demo");
const DemoBanner031Demo = lazySection(() => import("./sections/landing-031-demo"), "DemoBanner031Demo");
const DemoEnded031Demo = lazySection(() => import("./sections/landing-031-demo"), "DemoEnded031Demo");
const TableRefs016Demo = lazySection(() => import("./sections/description-table-more"), "TableRefs016Demo");
const Rhf022Demo = lazySection(() => import("./sections/rhf-022-demo"), "Rhf022Demo");
const Country022Demo = lazySection(() => import("./sections/country-022-demo"), "Country022Demo");
const Guards022Demo = lazySection(() => import("./sections/signature-password-demo"), "Guards022Demo");
const FileLock022Demo = lazySection(() => import("./sections/file-inputs"), "FileLock022Demo");
const AttachDemo = lazySection(() => import("./sections/attach"), "AttachDemo");
const InlineEdit022Demo = lazySection(() => import("./sections/measured-grid-demo"), "InlineEdit022Demo");
const OneTimeCode022Demo = lazySection(() => import("./sections/account-fields-022-demo"), "OneTimeCode022Demo");
const OneTimeCodeUnlabelled022Demo = lazySection(
  () => import("./sections/account-fields-022-demo"),
  "OneTimeCodeUnlabelled022Demo",
);
const PasswordStrength022Demo = lazySection(
  () => import("./sections/account-fields-022-demo"),
  "PasswordStrength022Demo",
);
const LanguageSelect022Demo = lazySection(() => import("./sections/account-fields-022-demo"), "LanguageSelect022Demo");
const DateFormatDemo = lazySection(() => import("./sections/date-format"), "DateFormatDemo");
const TileRadioGroup022Demo = lazySection(() => import("./sections/account-fields-022-demo"), "TileRadioGroup022Demo");
const AccountNumbers022Demo = lazySection(() => import("./sections/account-numbers-022-demo"), "AccountNumbers022Demo");
const ToggleGroup022Demo = lazySection(() => import("./sections/chips-toggles"), "ToggleGroup022Demo");
const ChoiceFieldDemo = lazySection(() => import("./sections/chips-toggles"), "ChoiceFieldDemo");
const Choices022Demo = lazySection(() => import("./sections/choices"), "Choices022Demo");
const Dates022Demo = lazySection(() => import("./sections/dates"), "Dates022Demo");
const Month022Demo = lazySection(() => import("./sections/month-picker-demo"), "Month022Demo");
const Numbers022Demo = lazySection(() => import("./sections/numbers-022-demo"), "Numbers022Demo");
const FeedbackAttachmentRefs022Demo = lazySection(
  () => import("./sections/feedback-compose"),
  "FeedbackAttachmentRefs022Demo",
);
const TourStaleSpotlight022Demo = lazySection(() => import("./sections/tour"), "TourStaleSpotlight022Demo");
const TourCatalogueDemo = lazySection(() => import("./sections/tour"), "TourCatalogueDemo");
const GuidedFormTourDemo = lazySection(() => import("./sections/tour-guided-form"), "GuidedFormTourDemo");
const Fields022Demo = lazySection(() => import("./sections/fields"), "Fields022Demo");
const CheckboxGroup022Demo = lazySection(() => import("./sections/choices"), "CheckboxGroup022Demo");
const CommitControls022Demo = lazySection(() => import("./sections/forms-rhf"), "CommitControls022Demo");
// 0.23.0: the apps' 0.22 adoption round.
const TopBarMenuHeadingsDemo = lazySection(() => import("./sections/topbar-023-demo"), "TopBarMenuHeadingsDemo");
// 0.42.0: the top bar's shared parts (docs/top-bar-harmonization.md §3.1).
const TopBar042Demo = lazySection(() => import("./sections/top-bar-parts"), "TopBar042Demo");
const Rhf023Demo = lazySection(() => import("./sections/fields-023-demo"), "Rhf023Demo");
const CountryClear023Demo = lazySection(() => import("./sections/fields-023-demo"), "CountryClear023Demo");
const AmountClass023Demo = lazySection(() => import("./sections/fields-023-demo"), "AmountClass023Demo");
const FeedbackAttachment023Demo = lazySection(() => import("./sections/feedback-compose"), "FeedbackAttachment023Demo");
const FieldStrip023Demo = lazySection(() => import("./sections/strip-023-demo"), "FieldStrip023Demo");
const TileLock023Demo = lazySection(() => import("./sections/strip-023-demo"), "TileLock023Demo");
const EntityComboboxLockDemo = lazySection(() => import("./sections/combobox"), "EntityComboboxLockDemo");
const StepperNavFinishLock023Demo = lazySection(() => import("./sections/wizard"), "StepperNavFinishLock023Demo");
const DateRange023Demo = lazySection(() => import("./sections/date-range-023-demo"), "DateRange023Demo");
const ColumnMapperDemo = lazySection(() => import("./sections/column-mapper"), "ColumnMapperDemo");
// 0.24.0: the apps' 0.23 adoption round.
const Textarea024Demo = lazySection(() => import("./sections/textarea-024-demo"), "Textarea024Demo");
const RhfInlineEntity024Demo = lazySection(() => import("./sections/combobox"), "RhfInlineEntity024Demo");
// 0.25.0: the feedback run and the polish list.
const SearchParams025Demo = lazySection(() => import("./sections/search-params-025-demo"), "SearchParams025Demo");
const TranslationReview025Demo = lazySection(
  () => import("./sections/translation-review-025-demo"),
  "TranslationReview025Demo",
);
const TextareaEdge025Demo = lazySection(() => import("./sections/fields"), "TextareaEdge025Demo");
const FieldSuggestionDemo = lazySection(() => import("./sections/fields"), "FieldSuggestionDemo");
// Fields in a row a neighbour makes taller, and BesideField.
const FieldsTallerRowDemo = lazySection(() => import("./sections/fields"), "FieldsTallerRowDemo");
const FieldPartsCentredDemo = lazySection(() => import("./sections/fields"), "FieldPartsCentredDemo");
const FeedbackDialogButtons025Demo = lazySection(
  () => import("./sections/feedback-compose"),
  "FeedbackDialogButtons025Demo",
);
const FeedbackRecordDemo = lazySection(() => import("./sections/feedback-inbox/record"), "FeedbackRecordDemo");
const TableEdgeFadeDemo = lazySection(() => import("./sections/table-edge-fade"), "TableEdgeFadeDemo");
const DataTableEdgeFadeDemo = lazySection(() => import("./sections/table-edge-fade"), "DataTableEdgeFadeDemo");
// 0.27.0: the feedback harmonization.
const FeedbackSubmit027Demo = lazySection(() => import("./sections/feedback-compose"), "FeedbackSubmit027Demo");
// 0.61: which copy of the app, off the host.
const DeployEnvironmentDemo = lazySection(() => import("./sections/feedback-compose"), "DeployEnvironmentDemo");
const FeedbackTable027Demo = lazySection(() => import("./sections/feedback-inbox/table"), "FeedbackTable027Demo");
const FeedbackSubjectDemo = lazySection(() => import("./sections/feedback-inbox/table"), "FeedbackSubjectDemo");
// 0.55.0: the inbox assembled once (feedback §13).
const FeedbackInboxDemo = lazySection(() => import("./sections/feedback-inbox/table"), "FeedbackInboxDemo");
// 0.61: the feedback pages' frame.
const FeedbackPageFrameDemo = lazySection(() => import("./sections/feedback-inbox/table"), "FeedbackPageFrameDemo");
const FeedbackDetail027Demo = lazySection(() => import("./sections/feedback-inbox/detail"), "FeedbackDetail027Demo");
// 0.38.0: public feedback — the pages every user reads, the switch, the menu row, the notice, the types.
const FeedbackPublic038Demo = lazySection(
  () => import("./sections/feedback-inbox/public-038"),
  "FeedbackPublic038Demo",
);
// 0.61: the public page assembled once (feedback §14).
const FeedbackPublicPageDemo = lazySection(
  () => import("./sections/feedback-inbox/public-038"),
  "FeedbackPublicPageDemo",
);
const FeedbackPublicSwitch038Demo = lazySection(
  () => import("./sections/feedback-inbox/public-038"),
  "FeedbackPublicSwitch038Demo",
);
const FeedbackPublicCompose038Demo = lazySection(
  () => import("./sections/feedback-inbox/public-038"),
  "FeedbackPublicCompose038Demo",
);
const FeedbackNotificationTypes038Demo = lazySection(
  () => import("./sections/feedback-inbox/public-038"),
  "FeedbackNotificationTypes038Demo",
);
// 0.38.0: public feedback — the vote, the replies, the comment thread.
const FeedbackThread038Demo = lazySection(
  () => import("./sections/feedback-inbox/thread-038"),
  "FeedbackThread038Demo",
);
const FeedbackReplies038Demo = lazySection(
  () => import("./sections/feedback-inbox/thread-038"),
  "FeedbackReplies038Demo",
);
const FeedbackRework040Demo = lazySection(
  () => import("./sections/feedback-inbox/rework-040"),
  "FeedbackRework040Demo",
);
const FeedbackMenu040Demo = lazySection(() => import("./sections/feedback-inbox/rework-040"), "FeedbackMenu040Demo");
const FeedbackAttachments047Demo = lazySection(
  () => import("./sections/feedback-inbox/attachments-047"),
  "FeedbackAttachments047Demo",
);
// 0.32.0: text size and contrast, and billing.
const TextSize032Demo = lazySection(() => import("./sections/text-size-032-demo"), "TextSize032Demo");
const TextSizeComponents032Demo = lazySection(
  () => import("./sections/text-size-components-032-demo"),
  "TextSizeComponents032Demo",
);
const Billing032Demo = lazySection(() => import("./sections/billing-032-demo"), "Billing032Demo");
// 0.33.0: colour roles, the checkout's way back and the pay page, the lock's kinds, row
// actions that carry their state, and the label above the field at Large.
const ColourRoles033Demo = lazySection(() => import("./sections/colour-roles-033-demo"), "ColourRoles033Demo");
const RowActions033Demo = lazySection(() => import("./sections/text-size-033-demo"), "RowActions033Demo");
const LabelAbove033Demo = lazySection(() => import("./sections/text-size-033-demo"), "LabelAbove033Demo");
const Billing033Demo = lazySection(() => import("./sections/billing-033-demo"), "Billing033Demo");
const BillingSwitchDemo = lazySection(() => import("./sections/billing"), "BillingSwitchDemo");
// 0.45: local-first phase 1, @eifi1/ui-kit/offline (docs/local-first-harmonization.md §1.6).
const OfflineDemo = lazySection(() => import("./sections/offline-demo"), "OfflineDemo");
const LiveUpdatesDemo = lazySection(() => import("./sections/live-updates-demo"), "LiveUpdatesDemo");
const CodeDemo = lazySection(() => import("./sections/code-demo"), "CodeDemo");
// 0.46: local-first phase 3, @eifi1/ui-kit/sync (docs/local-first-harmonization.md §2.3).
const SyncDemo = lazySection(() => import("./sections/sync-demo"), "SyncDemo");
// 0.55: the changelog parser and the release card on it (App B reuse audit, proposal 1).
const ReleaseNotesPage = lazySection(() => import("./sections/release-notes"), "ReleaseNotesPage");
const PlanChange033Demo = lazySection(() => import("./sections/admin-033-demo"), "PlanChange033Demo");
const GroupActions034Demo = lazySection(() => import("./sections/admin-034-demo"), "GroupActions034Demo");
// 0.42: the admin area's template (docs/admin-harmonization.md).
const AdminWayIn042Demo = lazySection(() => import("./sections/admin-area"), "AdminWayIn042Demo");
const AdminArea042Demo = lazySection(() => import("./sections/admin-area"), "AdminArea042Demo");
const AdminForbidden042Demo = lazySection(() => import("./sections/admin-area"), "AdminForbidden042Demo");
// 0.31.0: the Server kit group — server-kit's modules, read out of its release's api.json.
const ServerModules = lazySection(() => import("./server-kit/server-kit-page"), "ServerModules");
const ServerKitOverview = lazySection(() => import("./server-kit/server-kit-page"), "ServerKitOverview");
// 0.68 (kit round B): the explainers — @eifi1/ui-kit/math, the frame loop, the SVG pointer.
const FormulasDemo = lazySection(() => import("./sections/explainers"), "FormulasDemo");
const FrameLoopDemo = lazySection(() => import("./sections/explainers"), "FrameLoopDemo");
const SvgPointerDemo = lazySection(() => import("./sections/explainers"), "SvgPointerDemo");

/**
 * One page per component area, grouped for the sidebar — and every group with more
 * than one page opens on an OVERVIEW of that group.
 *
 * It began as a single 52,000px page with a section registry, which was wrong in three
 * ways at once: the sidebar's nav items pointed at routes that did not exist so nothing
 * ever changed, an in-page anchor could not be returned to with the back button because
 * no history entry was pushed, and the page was long enough that the browser's own
 * scroll anchoring gave up. Splitting it is not cosmetic — it is what makes the nav,
 * the URL and the back button mean anything.
 *
 * The overviews exist because clicking "Forms" used to land on "Fields" — the first
 * page of the group, which is a page about text inputs and nothing else. A group's
 * entry now answers "what is in here" first, the way MUI's and Carbon's component
 * indexes do, and the pages below it answer "how does this one work".
 *
 * THE ORDER IS THE COMMON THREAD. Each group builds on the ones above it: tokens are
 * what everything paints with; inputs, pickers, displays and charts are built from
 * primitives in those tokens; overlays float those over the page; the app chrome composes all of it
 * into a frame; the API group is what is left when you take the pixels away. The Getting
 * started page says this in prose. The Server kit comes last because it is not a layer of
 * this package at all: it is the backend half of the same contracts, documented here so
 * both halves are one site.
 *
 * SIZE. A page holds one component family — about a dozen specimens, not thirty — and a
 * group holds at most about ten pages. The second limit is the phone's: below `md` the
 * current group's pages are a row of pills above the bottom bar that WRAPS rather than
 * scrolls, so every page added to a group is another line of pills over the content.
 * Inputs outgrew it once the dropdown, date and table pages were split, which is why
 * "Pickers & entry" exists, and Data display outgrew it in 0.8.0, which is why the chart
 * pages became "Charts". A split page leaves its old slug in `RETIRED_SLUGS`.
 */

export interface ShowcasePage {
  /** Path segment, unique across the whole app. */
  slug: string;
  title: string;
  /** The title for the phone's row of page pills, where a group's pages share one
   *  screen width: "Chips" for "Chips & toggles". Often the title itself. */
  short: string;
  blurb: string;
  icon: LucideIcon;
  /** The exported components a page demonstrates — the group overview lists them,
   *  so a reader looking for `MultiSelect` finds which page it lives on. */
  components?: string[];
  /** The page's sections. Each one it renders is a `lazySection`, fetched as its own
   *  chunk when the page first opens (showcase.tsx suspends on it). */
  Body: React.ComponentType;
  /** A Server kit page: the server-kit modules it documents, by short name (`auth`,
   *  `user_admin`), in page order. Its `Body` is `ServerModules` over them (see
   *  `serverPage`); server-kit/links.ts finds a module's page here, and the search
   *  index (scripts/gen-showcase-search-index.mjs) reads this list from the source. */
  serverModules?: readonly string[];
}

export interface ShowcaseGroup {
  /** Path segment of the group's overview page. */
  slug: string;
  label: string;
  /** Shorter label for the mobile bottom bar, which divides the viewport evenly. */
  shortLabel?: string;
  icon: LucideIcon;
  /** One sentence for the overview page: what this layer is FOR. */
  blurb: string;
  pages: ShowcasePage[];
  /** The overview page's body, when the group needs more than its cards (the Server
   *  kit's says which release it documents). Default `GroupOverview`. */
  overview?: React.ComponentType<{ group: ShowcaseGroup }>;
}

/**
 * A Server kit page: its fields, and a `Body` that renders the server-kit modules it
 * names — one list, so the page, its links and its search entries cannot disagree.
 */
function serverPage(page: Omit<ShowcasePage, "Body"> & { serverModules: readonly string[] }): ShowcasePage {
  return { ...page, Body: () => <ServerModules modules={page.serverModules} /> };
}

export const GROUPS: ShowcaseGroup[] = [
  {
    slug: "start",
    label: "Getting started",
    shortLabel: "Start",
    icon: Compass,
    blurb: "What the kit is, how it is layered, and how to read the pages that follow.",
    pages: [
      {
        slug: "overview",
        title: "Overview",
        short: "Overview",
        blurb: "What @eifi1/ui-kit is, the eight layers it is built in, and how to read a page of this showcase.",
        icon: Compass,
        Body: GettingStarted,
      },
    ],
  },
  {
    slug: "foundations",
    label: "Foundations",
    shortLabel: "Tokens",
    icon: Layers,
    blurb:
      "The values every component paints with, and the language every component speaks. Nothing below this layer hardcodes a colour or a word.",
    pages: [
      {
        slug: "tokens",
        title: "Tokens",
        short: "Tokens",
        blurb:
          "Every value in the active TokenSet, live. Flip the theme or the palette in the top bar and watch this page move — anything that does not move is hardcoded.",
        icon: Palette,
        components: ["TokenSet", "DEFAULT_PRESET", "applyPersistedTheme", "createFixedPalette"],
        Body: Foundations,
      },
      {
        // 0.33: after Tokens — the semantic layer tokens.css adds on top of the TokenSet
        // (docs/colour-roles-harmonization.md), and the guard an app runs against a
        // variable nothing declares (`@eifi1/ui-kit/testing`, §8).
        slug: "colour-roles",
        title: "Colour roles",
        short: "Roles",
        blurb:
          "The semantic layer over the palette: which tone a status takes, every fill with the foreground it names, each tone as text, wash and line, the strong lines, the well on a card, the hover rule, the role utilities that replace text-[var(--…)], and the test that catches a variable nothing declares.",
        icon: Contrast,
        components: [
          "statusTone",
          "STATUS_KINDS",
          "StatusKind",
          "undeclaredCssVariables",
          "KIT_CSS_VARIABLES",
          "declaredCustomProperties",
          "Card",
          "contrast",
        ],
        Body: ColourRoles033Demo,
      },
      {
        // 0.32: after Tokens — the root scale is a foundation every page sits on, and the
        // breakpoints move with it.
        slug: "text-size",
        title: "Text size & contrast",
        short: "Text size",
        blurb:
          "Normal, Large and Extra large on one root scale, with the breakpoints that move with it, the More contrast step, the account rule that carries both between devices — and what the components do at Large.",
        icon: ALargeSmall,
        components: [
          "TextSizeSetting",
          "ContrastSetting",
          "useTextSize",
          "useBreakpoint",
          "usePhoneLayout",
          "useAccountAppearance",
          "RowActions",
          "rowActionsColumn",
          "RowActionsHead",
          "IconButton",
          "CompactControls",
          "AppShell",
          "DataTable",
          "Input",
          "FieldHint",
        ],
        Body: () => (
          <>
            <TextSize032Demo />
            <TextSizeComponents032Demo />
            <RowActions033Demo />
            <LabelAbove033Demo />
          </>
        ),
      },
      {
        slug: "palette",
        title: "Palette generator",
        short: "Palette",
        blurb:
          "One brand colour in, both themes out — with every contrast ratio measured rather than asserted, and the compromises named.",
        icon: SwatchBook,
        components: ["derivePalette", "deriveChartRamp", "auditChartRamp"],
        Body: PaletteGenerator,
      },
      {
        slug: "corporate-design",
        title: "Corporate design",
        short: "Corporate design",
        blurb:
          "Design an app's look in the browser: the company's colours, logo and typeface, its corners, shadows, controls and focus colour — seen at once on a sample app, its sign-in page and its mail, measured for contrast, and handed over as the files an app pastes.",
        icon: Shapes,
        components: ["derivePalette", "createFixedPalette", "applyTokenSet", "TopBar", "AuthLayout", "SignInForm"],
        Body: Designer,
      },
      {
        slug: "localisation",
        title: "Localisation",
        short: "Localisation",
        blurb:
          "Every string the kit renders, as one typed tree — and the provider that hands a translation to every component at once.",
        icon: Languages,
        components: [
          "UiKitProvider",
          "UiKitLabels",
          "TranslationProgress",
          "TranslationReviewEditor",
          "DEFAULT_UI_KIT_LABELS",
          "missingKitLabels",
          "UI_KIT_LABELS_DE_CH",
          "uiKitLabelsDeCh",
          "KIT_LANGUAGES",
          "resolveLanguage",
          "loadUiKitLabels",
          "kitLabelStrings",
          "TranslationReviewPanel",
          "ReviewStatusChip",
          "TranslationExportButton",
          "createAppLanguages",
          "createI18nextBootstrap",
          "primeUiKitLabels",
        ],
        Body: () => (
          <>
            <Localisation />
            <AppLanguagesDemo />
            <TranslationReviewDemo />
            <TranslationReview025Demo />
          </>
        ),
      },
      // 0.36: from App chrome, which reached its ten pages with Notifications. The links
      // are set once on the provider, as the words are; the slug is unchanged.
      {
        slug: "links",
        title: "Links",
        short: "Links",
        blurb:
          "Every kit link routed by the app's own router, set once on the provider: the text link and its tones, a button or an action card that is a link, and links that leave the app.",
        icon: Link2,
        components: ["TextLink", "UiKitProvider", "useKitLink", "Button", "ActionCard"],
        Body: () => (
          <>
            <LinksDemo />
            <Links013Demo />
          </>
        ),
      },
      {
        slug: "kit-review",
        title: "Kit review (live)",
        short: "Kit review",
        blurb:
          "The kit's own words in every language the configured app ships, reviewed against that app's review database: the same kit. rows and verdicts as its Translations page, opened from there with a review token.",
        icon: ListChecks,
        components: [
          "TranslationReviewPanel",
          "TranslationLocaleTabs",
          "ServerWakeNotice",
          "createServerWake",
          "useServerWakeStage",
        ],
        Body: KitReviewPage,
      },
    ],
  },
  {
    slug: "inputs",
    label: "Inputs",
    shortLabel: "Inputs",
    icon: TextCursorInput,
    blurb:
      "Every way to type or set a value: text, choices, numbers, dates, files, and the form adapter around them. They share one anatomy — a floating label, the value, a helper line below — so a form reads as one thing.",
    pages: [
      {
        slug: "fields",
        title: "Text fields",
        short: "Text",
        blurb: "Inputs, and the class constants an app composes its own fields from.",
        icon: TextCursorInput,
        components: [
          "Input",
          "Select",
          "Textarea",
          "Label",
          "SearchField",
          "FloatingField",
          "FieldHint",
          "FieldSuggestion",
          "FieldLabel",
          "FieldChevron",
          "HelpPopover",
          "Field",
          "IbanInput",
          "PhoneInput",
          "FieldStrip",
          "BesideField",
        ],
        Body: () => (
          <>
            <Fields />
            <FieldAnatomyDemo />
            <FieldDemo />
            <Fields022Demo />
            <AccountNumbers022Demo />
            <FieldStrip023Demo />
            <Textarea024Demo />
            <TextareaEdge025Demo />
            <FieldSuggestionDemo />
            <FieldsTallerRowDemo />
            <FieldPartsCentredDemo />
          </>
        ),
      },
      {
        slug: "forms",
        title: "Forms (react-hook-form)",
        short: "Forms",
        blurb:
          "The react-hook-form adapter at @eifi1/ui-kit/rhf: a field's label, control, description and message wired to each other and to the form's state, with the messages only where the user can see them.",
        icon: ClipboardCheck,
        components: [
          "Form",
          "useRhfWizardStep",
          "Field",
          "RhfField",
          "RhfTextField",
          "RhfNumberField",
          "RhfIntegerField",
          "RhfMoneyField",
          "RhfDateField",
          "RhfTextarea",
          "RhfSelect",
          "RhfCheckbox",
          "RhfCombobox",
          "RhfTextCombobox",
          "RhfLineItems",
          "FormActions",
          "LineItems",
          "WriteLockProvider",
          "RhfTimeInput",
          "RhfDateRangePicker",
          "RhfToggleGroup",
          "RhfIbanInput",
          "RhfPhoneInput",
          "RhfCountrySelect",
          "RhfMonthPicker",
          "RhfInlineEntityCombobox",
          "MoneyField",
          "IntegerField",
        ],
        Body: () => (
          <>
            <FormsRhf />
            <RhfWizardDemo />
            <RhfFieldsDemo />
            <LineItemsDemo />
            <Forms013Demo />
            <Forms0142Demo />
            <FormActionsDemo />
            <WriteLock018Demo />
            <Rhf022Demo />
            <CommitControls022Demo />
            <Rhf023Demo />
            <RhfInlineEntity024Demo />
          </>
        ),
      },
      {
        slug: "choices",
        title: "Choices",
        short: "Choices",
        blurb: "On or off, one of a few, a value on a scale — and picking a colour, an icon or a card.",
        icon: ToggleRight,
        components: [
          "Checkbox",
          "Switch",
          "Slider",
          "SliderField",
          "SwatchPicker",
          "IconPicker",
          "ChoiceCard",
          "ChoiceCardGroup",
          "ActionCard",
          "TileRadioGroup",
          "CheckboxGroup",
        ],
        Body: () => (
          <>
            <Choices />
            <SliderFieldDemo />
            <SelectionDemo />
            <ActionCardDemo />
            <TileRadioGroup022Demo />
            <Choices022Demo />
            <CheckboxGroup022Demo />
            <TileLock023Demo />
          </>
        ),
      },
      {
        slug: "numbers",
        title: "Numbers & money",
        short: "Numbers",
        blurb:
          "The numeric stack: a calculator-backed number field, a field whose value is a number, the money field and its tones, and the currency picker.",
        icon: Sigma,
        components: [
          "NumberInput",
          "NumberField",
          "AmountInput",
          "CalculatorButton",
          "CurrencySelect",
          "CurrencyFlag",
          "NumberPadSheet",
          "QuantityInput",
          "QuantityField",
          "RhfQuantityField",
          "formatQuantity",
          "parseQuantity",
          "sumQuantities",
          "convertQuantity",
          "toBaseQuantity",
          "quantityFamily",
        ],
        Body: () => (
          <>
            <Numbers />
            <NumberStepsDemo />
            <Numbers016Demo />
            <Numbers022Demo />
            <AmountClass023Demo />
            <QuantityDemo />
          </>
        ),
      },
      {
        slug: "calendars",
        title: "Calendars & date pickers",
        short: "Calendars",
        blurb:
          "Picking a day or a range of days: the calendar itself, the date and range pickers built on it, their presets, bounds and read-only lock, and the first day of the week.",
        icon: CalendarDays,
        components: [
          "MiniCalendar",
          "DatePicker",
          "DateRangePicker",
          "DateMark",
          "calendarMonthPresets",
          "UiKitProvider",
          "useKitDateFormatter",
        ],
        Body: () => (
          <>
            <Dates />
            <WeekStartDemo />
            <OutsideDaysDemo />
            <Dates022Demo />
            <DateRange023Demo />
          </>
        ),
      },
      {
        slug: "month-view",
        title: "Calendar month view",
        short: "Month view",
        blurb:
          "The calendar as a page: a ruled month with each day's events drawn in its cell, a header of the page's own driving it, and a panel for the day that is picked.",
        icon: CalendarRange,
        components: ["MiniCalendar", "MiniCalendarDayState"],
        Body: MonthViewDemo,
      },
      {
        slug: "month-time",
        title: "Month & time",
        short: "Month & time",
        blurb:
          "The coarser and the finer grain: a month picked on its own, in a field or between step buttons, and a time of day.",
        icon: CalendarClock,
        components: ["MonthPicker", "TimeInput"],
        Body: () => (
          <>
            <MonthPickerDemo />
            <MonthStepperDemo />
            <TimeInputDemo />
            <Month022Demo />
          </>
        ),
      },
      {
        slug: "files",
        title: "Files",
        short: "Files",
        blurb:
          "Picking files: a button that opens the picker or the camera, the drop area, and refusals reported where the user is looking, never as a toast.",
        icon: FileUp,
        components: [
          "FileButton",
          "useFilePicker",
          "CameraButton",
          "CameraCapture",
          "useHasCamera",
          "FileDropzone",
          "useFileDrop",
          "AttachButton",
          "attachDropzoneProps",
        ],
        Body: () => (
          <>
            <FileInputs />
            <Files016Demo />
            <FileLock022Demo />
            <AttachDemo />
          </>
        ),
      },
      {
        slug: "media",
        title: "Images & media",
        short: "Media",
        blurb:
          "Showing what was uploaded: a grid of thumbnails with actions and captions, the full-screen viewer with keys, swipe and zoom, a picture that zooms in place, and images that need a signed-in fetch.",
        icon: Images,
        components: ["ImageGrid", "Lightbox", "ZoomableImage", "AuthedImage", "useAuthedSrc"],
        Body: () => (
          <>
            <MediaDemo />
            <Media016Demo />
          </>
        ),
      },
    ],
  },
  {
    slug: "pickers",
    label: "Pickers & entry",
    shortLabel: "Pickers",
    icon: ListFilter,
    blurb:
      "Choosing from a list rather than typing, and the heavier kinds of entry: a table of measurements, a field saved as you leave it, a signature, a password, a form in steps.",
    pages: [
      {
        slug: "comboboxes",
        title: "Comboboxes",
        short: "Comboboxes",
        blurb:
          "Free text with suggestions: the combobox whose value is whatever was typed, and the autocomplete that searches as you type.",
        icon: ChevronsUpDown,
        components: ["Combobox", "Autocomplete"],
        Body: () => (
          <>
            <ComboboxDemo />
          </>
        ),
      },
      {
        slug: "entity-pickers",
        title: "Entity pickers",
        short: "Entities",
        blurb:
          "Picking a record by its id: inline and button-shaped pickers, static and loaded options, several at once, and the invalid, error and disabled states they share.",
        icon: Contact,
        components: ["InlineEntityCombobox", "EntityCombobox", "MultiEntityCombobox", "CountrySelect"],
        Body: () => (
          <>
            <EntityPickers />
            <Country022Demo />
            <CountryClear023Demo />
            <EntityComboboxLockDemo />
          </>
        ),
      },
      {
        slug: "dropdown-parts",
        title: "Dropdown parts",
        short: "Parts",
        blurb:
          "Multi-select, the grouped picker and the phone sheet — and the hooks and panel every dropdown in the kit is built from.",
        icon: Puzzle,
        components: [
          "MultiSelect",
          "GroupedPicker",
          "PickerSheet",
          "useDropdown",
          "useDropdownSearch",
          "DropdownPanel",
          "DropdownSearchHeader",
        ],
        Body: () => (
          <>
            <DropdownParts />
            <PickerSheetClipsDemo />
          </>
        ),
      },
      {
        slug: "measured-grid",
        title: "Table entry",
        short: "Table entry",
        blurb:
          "Typing a table of measurements: a keyboard grid of cells, a block pasted from a spreadsheet, and the same table as text — thousands of rows, only the visible ones mounted.",
        icon: Grid3x3,
        components: [
          "MeasuredGrid",
          "useMeasuredRows",
          "useWindowedRows",
          "parseTable",
          "parseRows",
          "InlineEditField",
          "ColumnMapper",
          "ColumnRoleTable",
          "parseTextTable",
        ],
        Body: () => (
          <>
            <MeasuredGridDemo />
            <TableTextDemo />
            <InlineEdit022Demo />
            <ColumnMapperDemo />
          </>
        ),
      },
      {
        slug: "signature-password",
        title: "Signature, password & confirmation",
        short: "Signature",
        blurb:
          "Capturing a signature — and showing a saved one — telling a user how strong their password is, and confirming a destructive action.",
        icon: PenLine,
        components: [
          "SignaturePad",
          "SignatureView",
          "PasswordStrengthMeter",
          "DangerConfirm",
          "TypedConfirmField",
          "CurrentPasswordInput",
        ],
        Body: () => (
          <>
            <SignaturePasswordDemo />
            <SignatureViewDemo />
            <ConfirmDemo />
            <Guards022Demo />
          </>
        ),
      },
      // 0.32: from App chrome, which reached its ten pages with Subscription. A wizard is
      // the heaviest kind of entry; the slug is unchanged, so every link still lands.
      {
        slug: "wizard",
        title: "Wizard",
        short: "Wizard",
        blurb: "The multi-step engine, its chrome and its review step.",
        icon: Wand2,
        components: [
          "useWizard",
          "WizardContextProvider",
          "StepperNav",
          "WizardStepper",
          "WizardSummary",
          "WizardStep",
          "useWizardStepValidate",
          "useWizardNextGate",
        ],
        Body: () => (
          <>
            <Wizard />
            <WizardStepHooksDemo />
            <StepperNavFinishLock023Demo />
          </>
        ),
      },
    ],
  },
  {
    slug: "data-display",
    label: "Data display",
    shortLabel: "Display",
    icon: ComponentIcon,
    blurb:
      "Showing values rather than taking them: the building blocks, feedback and progress, lists, trees and the table.",
    pages: [
      {
        slug: "buttons",
        title: "Buttons & surfaces",
        short: "Buttons",
        blurb:
          "Buttons, button groups, icon buttons, cards, spinners and avatars — the pieces everything else is built from.",
        icon: Blocks,
        components: [
          "Button",
          "ButtonGroup",
          "ButtonGroupLink",
          "IconButton",
          "Card",
          "Spinner",
          "UserAvatar",
          "buttonClasses",
          "DisabledReasonLine",
        ],
        Body: () => (
          <>
            <ButtonsSurfaces />
            <ButtonLabelsTones />
            <ButtonsMore />
            <IconButtonDisabledReasonDemo />
            <DisabledReasonLineDemo />
            <Buttons012 />
            <Surfaces016Demo />
            <Surfaces017Demo />
          </>
        ),
      },
      {
        slug: "chips-toggles",
        title: "Chips & toggles",
        short: "Chips",
        blurb:
          "Chips and the chip field, the toggle group, and tabs — the small controls that pick one of a few or hold a short list.",
        icon: Tags,
        components: ["Chip", "ChipInput", "ToggleGroup", "ChoiceField", "RhfChoiceField", "Tabs"],
        Body: () => (
          <>
            <ChipsToggles />
            <ChipHuesToggleField />
            <ToggleCaptionDemo />
            <Display013Demo />
            <Chips016Demo />
            <ChipSnapEdges018Demo />
            <ToggleGroup022Demo />
            <ChoiceFieldDemo />
          </>
        ),
      },
      {
        slug: "feedback",
        title: "Feedback & progress",
        short: "Feedback",
        blurb:
          "How far a job has got, that content is on its way, that there is nothing here, and that something needs reading: progress bars and meters, skeletons, empty states, a getting-started checklist, the steps of a process and banners.",
        icon: Loader,
        components: [
          "ProgressBar",
          "Skeleton",
          "TableSkeleton",
          "EmptyState",
          "OnboardingChecklist",
          "ProcessSteps",
          "AlertBanner",
          "alertFrameClass",
          "toneFrameClass",
          "toast",
          "Toaster",
          "LoadingState",
          "ErrorBoundary",
          "ServerWakeNotice",
          "QueryState",
          "CardPending",
          "UnreadyCard",
          "isQueryUnready",
          "describeApiFailure",
          "useDescribeApiFailure",
          "createUndoJournal",
          "useUndoRedo",
        ],
        Body: () => (
          <>
            <FeedbackProgress />
            <ProgressSegmentsDemo />
            <ProgressMarkersDemo />
            <ProgressLegendTone018Demo />
            <FeedbackMore />
            <AlertBannerBlockDemo />
            <EmptyStateSmallDemo />
            <OnboardingChecklistDemo />
            <ProcessStepsDemo />
            <ToastsDemo />
            <ToastMiddleClick018Demo />
            <ServerWake018Demo />
            <SessionRefresh034Demo />
            <StatesDemo />
            <LoadingState016Demo />
            <QueryState067Demo />
            <ApiFailure067Demo />
            <ErrorBoundary013Demo />
          </>
        ),
      },
      {
        slug: "description-list",
        title: "Description list & table",
        short: "Lists & tables",
        blurb:
          "Facts laid out without any machinery: a list of terms and details, a plain static table, and the separator and scroll area that sit between them.",
        icon: ListIcon,
        components: [
          "DescriptionList",
          "DescriptionItem",
          "Table",
          "TableBody",
          "TableEmpty",
          "TableCaption",
          "TableFoot",
          "SortStrip",
          "NUMERIC_CELL_CLASS",
          "Separator",
          "ScrollArea",
        ],
        Body: () => (
          <>
            <DescriptionTable />
            <DescriptionTableMore />
            <TableHeaderValignDemo />
            <TableVariantsDemo />
            <TableStackDemo />
            <TableSortDemo />
            <TableRefs016Demo />
            <DescriptionPlaceholderDemo />
            <TableEdgeFadeDemo />
          </>
        ),
      },
      {
        slug: "tree-view",
        title: "Tree view",
        short: "Tree",
        blurb:
          "A hierarchy walked with the keyboard — one Tab stop, arrows to open and close, type-ahead — with children loaded on demand, controlled from outside, right-to-left, and its row on its own.",
        icon: ListTree,
        components: ["TreeView", "TreeRow", "TreeNode"],
        Body: TreeViewDemo,
      },
      {
        slug: "lists-menus",
        title: "Lists & menus",
        short: "Lists & menus",
        blurb:
          "The row every app draws by hand — a button, a link or a record, with its actions beside it — the row of a menu, and the bar a selection of rows brings up.",
        icon: ListChecks,
        components: ["List", "ListItem", "useReorder", "DropLine", "useRowLeaves", "MenuItem", "BulkActionBar"],
        Body: () => (
          <>
            <ListsMenus />
            <ListDragDemo />
            <List016Demo />
            <MenuItemBadgeDemo />
            <BulkActionBarPanelDemo />
          </>
        ),
      },
      {
        slug: "data-table",
        title: "Data table",
        short: "Table",
        blurb:
          "The largest component in the kit, whole: sorting, filtering, selection and expansion, controlled from outside, short and unpaginated, filling a pane, and right-to-left.",
        icon: Table,
        components: ["DataTable", "BooleanMark", "booleanColumn", "CopyableValue", "FillHeight"],
        Body: () => (
          <>
            <DataTableDemo />
            <DataTableEdgeFadeDemo />
          </>
        ),
      },
      {
        slug: "data-table-server",
        title: "Data table: server, URL & phone",
        short: "Server & phone",
        blurb:
          "The table when it does not own everything: the view kept in the address, the rows paged by a server, and the phone layout of cards, groups and swipe actions.",
        icon: Server,
        components: ["DataTable", "useTableUrlState", "filterHref"],
        Body: () => (
          <>
            <DataTableServerSection />
            <DataTableUrlFiltersDemo />
          </>
        ),
      },
      {
        slug: "data-table-parts",
        title: "Data table: parts & helpers",
        short: "Table parts",
        blurb:
          "What the table is assembled from, usable on its own: the pager, the filter popover, the label tree, and the pure sort, filter and URL helpers.",
        icon: Wrench,
        components: ["Pagination", "FilterPopover", "DEFAULT_DATA_TABLE_LABELS", "nextSorts", "rowMatches"],
        Body: DataTablePartsSection,
      },
      {
        slug: "layout",
        title: "Disclosure & dialog frame",
        short: "Disclosure",
        blurb: "A section that folds away, and the header-body-actions frame every dialog repeats.",
        icon: PanelTopClose,
        components: ["Disclosure", "Collapse", "DialogFrame"],
        Body: () => (
          <>
            <LayoutDemo />
            <DisclosureMore />
          </>
        ),
      },
    ],
  },
  {
    slug: "charts",
    label: "Charts",
    shortLabel: "Charts",
    icon: ChartArea,
    blurb:
      "Values as pictures: the themed shell over Recharts, the tile chart, the zoomable series chart with its bars and areas, and the KPI tile.",
    pages: [
      {
        slug: "chart-shell",
        title: "Chart shell",
        short: "Charts",
        blurb:
          "The themed chart shell over Recharts — container, tooltip and legend — and the colour system every chart in the kit draws from.",
        icon: ChartColumn,
        components: [
          "ChartContainer",
          "ChartTooltip",
          "ChartTooltipContent",
          "ChartLegend",
          "ChartLegendContent",
          "useChart",
          "paletteFor",
        ],
        Body: Charts,
      },
      {
        slug: "tile-chart",
        title: "Tile chart",
        short: "Tiles",
        blurb:
          "The treemap: a share of a whole as tiles, with labels that fit, tiles you can click, walk with the keyboard and hear read out, tiles grouped in labelled frames — and drilling down, through a bar chart as well as through tiles.",
        icon: LayoutPanelLeft,
        components: ["Treemap", "TreemapCell", "fitLabel"],
        Body: () => (
          <>
            <TreemapDemo />
            <ChartDrilldowns />
          </>
        ),
      },
      {
        slug: "pie-chart",
        title: "Pie chart",
        short: "Pie",
        blurb:
          "A share of a whole as a donut or a pie: legend modes, slices that can be clicked and reached by keyboard, hidden amounts, the empty chart, right-to-left — and the legend on its own.",
        icon: ChartPie,
        components: ["PieChart", "StaticLegend"],
        Body: PieChartDemo,
      },
      {
        slug: "series-chart",
        title: "Series chart",
        short: "Series",
        blurb:
          "The zoomable series chart the apps share: an axis per unit, a legend of switches, one zoom for a stack of charts, a row budget for long tables, and the helpers underneath.",
        icon: ChartLine,
        components: [
          "SeriesChart",
          "StaticSeriesChart",
          "SharedXZoom",
          "ToggleLegend",
          "LegendColumn",
          "LegendGroup",
          "facingAxes",
          "logAxis",
          "logX",
          "log10Value",
          "decadeTicks",
          "formatDecade",
        ],
        Body: () => (
          <>
            <SeriesChartDemo />
            <IntegerTicksDemo />
            <LogAxesDemo />
            <RowBudgetDemo />
          </>
        ),
      },
      {
        slug: "series-chart-marks",
        title: "Series chart: bars, areas & time",
        short: "Bars & areas",
        blurb:
          "The same chart drawing bars, areas and stacks, over categories and real time, with reference lines, markers, dots and clicks — a legend whose colours hold still, and the chart with its legend as one.",
        icon: ChartBar,
        components: ["SeriesChart", "visibleSeries", "seriesLegendEntries", "LegendedSeriesChart"],
        Body: () => (
          <>
            <SeriesChartMarks />
            <KeyboardPointsDemo />
            <MinBarLengthDemo />
          </>
        ),
      },
      {
        slug: "stats",
        title: "Stats & sparklines",
        short: "Stats",
        blurb:
          "The KPI tile every dashboard repeats — value, change, trend — and the tiny line that fits in a table cell.",
        icon: Gauge,
        components: ["StatTile", "StatTileGrid", "StatStrip", "Sparkline"],
        Body: StatsDemo,
      },
      {
        slug: "calendar-heatmap",
        title: "Calendar heatmap",
        short: "Heatmap",
        blurb:
          "Days as shaded squares: a year of weeks or one month, a day that can be picked, the scale's steps, top and colour, a long window cut to its latest days, and right-to-left.",
        icon: CalendarDays,
        components: ["CalendarHeatmap", "heatmapWindowEnd"],
        Body: () => (
          <>
            <CalendarHeatmapDemo />
            <HeatmapRampDemo />
          </>
        ),
      },
      {
        slug: "explainers",
        title: "Formulas, motion & drawings",
        short: "Explainers",
        blurb:
          "What a page that teaches with a drawing needs: formulas typeset and explained symbol by symbol, an animation's frame loop with its Run/Pause and Restart, and a handle the reader drags in a drawing.",
        icon: Radical,
        components: [
          "Tex",
          "Equation",
          "texNumber",
          "RunPauseButton",
          "RestartButton",
          "useFrameLoop",
          "svgPoint",
          "holdTouch",
        ],
        Body: () => (
          <>
            <FormulasDemo />
            <FrameLoopDemo />
            <SvgPointerDemo />
          </>
        ),
      },
      {
        slug: "code",
        title: "Code",
        short: "Code",
        blurb:
          "Source code to read: line numbers that stay while a long line scrolls, Python's colours, a copy button, the lines a link leads to, and two versions compared in one column.",
        icon: FileCode,
        components: ["CodeBlock", "CodeDiff", "tokenizePython", "diffLines", "foldUnchanged"],
        Body: CodeDemo,
      },
    ],
  },
  {
    slug: "overlays",
    label: "Overlays",
    // Ten groups share a 390px bar since the Server kit joined (0.31): a cell is 39px,
    // and "Overlays" at 11px is 46.
    shortLabel: "Popups",
    icon: MousePointerClick,
    blurb: "Everything that floats above the page, and the one timing they all share on the way out.",
    pages: [
      {
        slug: "dialogs",
        title: "Dialogs",
        short: "Dialogs",
        blurb:
          "Modal and full-bleed dialog, the backdrop press that closes them, and the close-transition timing every overlay shares.",
        icon: AppWindow,
        components: [
          "Modal",
          "ModalCloseContext",
          "FullBleedDialog",
          "useBackdropClose",
          "OVERLAY_EXIT_MS",
          "useCloseTransition",
          "useDialogParam",
        ],
        Body: () => (
          <>
            <Dialogs />
            <DialogOpenDemo />
          </>
        ),
      },
      {
        slug: "confirm-floating",
        title: "Confirm dialog & floating panel",
        short: "Confirm",
        blurb:
          "The promise that replaces window.confirm — with tones, its own words and a queue — and the non-modal panel docked in a corner behind a floating button.",
        icon: MessageCircleQuestion,
        components: ["ConfirmProvider", "useConfirm", "FloatingPanel", "FloatingActionButton", "ReauthDialog"],
        Body: () => (
          <>
            <ConfirmFloating />
            <TypedConfirmReauthDemo />
          </>
        ),
      },
      {
        slug: "floating-actions",
        title: "Floating actions",
        short: "Floating",
        blurb:
          "The corner controls: an extended button that reports a status and is announced when it changes, the kit tooltip on a floating button, and a pill of corner toggles, links and counts.",
        icon: Pin,
        components: ["FloatingActionButton", "FloatingActionGroup", "FloatingAction", "FloatingPanel"],
        Body: FloatingActions,
      },
      {
        slug: "popovers",
        title: "Popovers, menus & tooltips",
        short: "Popovers",
        blurb:
          "The overlays anchored to a trigger: popover, hover menu and tooltip — flipped and clamped against the window, mirrored right-to-left, and the pure placement behind them.",
        icon: MousePointerClick,
        components: ["Popover", "HoverMenu", "Tooltip", "placeTooltip", "CLIPS_ATTRIBUTE"],
        Body: () => (
          <>
            <PopoversMenusTooltips />
            <TooltipDemo />
          </>
        ),
      },
      {
        slug: "tour",
        title: "Guided tour",
        short: "Tour",
        blurb:
          "A spotlight tour over the real page: steps that point at any element by selector, wait for a click, run code first, and survive a missing target.",
        icon: Footprints,
        components: [
          "TourProvider",
          "useTour",
          "useTourOptional",
          "TourStep",
          "TourCatalogue",
          "TourCatalogueCard",
          "DEFAULT_TOUR_CATALOGUE_LABELS",
          "isTourNew",
          "isTourReset",
          "isTourDone",
          "doneCount",
          "earnedPoints",
          "useTourProgress",
          "resetTourProgress",
          "completeTour",
          "useTourUrlSync",
          "useTourCatalogueUrlState",
          "useTourGate",
          "useTourGateRelease",
          "TourGuideButton",
          "DEFAULT_TOUR_GUIDE_LABELS",
        ],
        Body: () => (
          <>
            <GuidedTour />
            <GuidedFormTourDemo />
            <TourStaleSpotlight022Demo />
            <TourCatalogueDemo />
          </>
        ),
      },
      {
        slug: "command-palette",
        title: "Command palette",
        short: "Commands",
        blurb:
          "The ⌘K palette: a searchable list of places and actions, opened by the shortcut anywhere on the page, with results that can arrive late.",
        icon: Command,
        components: ["CommandPalette", "useCommandKey", "GlobalSearch"],
        Body: () => (
          <>
            <CommandPaletteDemo />
            <Search017Demo />
          </>
        ),
      },
      {
        slug: "swipeable-row",
        title: "Swipeable row",
        short: "Swipe",
        blurb:
          "A list row that reveals its actions when dragged sideways — by finger or mouse, in stages, right-to-left — with the same actions reachable by keyboard.",
        icon: MoveHorizontal,
        components: ["SwipeableRow", "useRowSwipe"],
        Body: SwipeableRowDemo,
      },
    ],
  },
  {
    slug: "app-chrome",
    label: "App chrome",
    shortLabel: "Chrome",
    icon: PanelsTopLeft,
    blurb: "The frame an app lives in and the flows every app repeats: settings, accounts, subscriptions, feedback.",
    pages: [
      {
        slug: "shell",
        title: "Shell",
        short: "Shell",
        blurb: "The app frame you are looking at, taken apart.",
        icon: Layout,
        components: [
          "AppShell",
          "SideNav",
          "NavDrawer",
          "NavDrawerButton",
          "TopBar",
          "TopBarBrand",
          "TopBarNav",
          "PageContents",
          "PageContentsLayout",
          "ThemeToggle",
          "LanguageMenu",
          "OptionSwitcherMenu",
          "TopBarActionMenu",
          "UserAvatar",
          "CompanySwitcher",
          "TopBarActions",
          "TopBarSignIn",
          "AccountMenuLanguage",
          "AccountMenuTextSize",
          "TourMenu",
          "SyncStatusIndicator",
          "SyncStatus",
          "HeldChangesBanner",
          "DevMenu",
          "DevMenuSection",
        ],
        Body: () => (
          <>
            <ShellSection />
            <AccountMenuDemo />
            <ShellBrandDemo />
            <AccountHeaderLinkDemo />
            <TopBarMenuHeadingsDemo />
            <TopBar042Demo />
            <CompanySwitcher029Demo />
          </>
        ),
      },
      {
        slug: "page-structure",
        title: "Page header & breadcrumbs",
        short: "Page header",
        blurb:
          "The parts of a page that are not its content: the header with its trail and actions, the breadcrumbs on their own, and the section label, caption and status dot.",
        icon: PanelTop,
        components: [
          "PageHeader",
          "PageHeaderSkeleton",
          "Breadcrumbs",
          "useDocumentTitle",
          "formatDocumentTitle",
          "SectionLabel",
          "Caption",
          "StatusDot",
          "NavPills",
          "SECTION_LABEL_CLASS",
          "CAPTION_CLASS",
        ],
        Body: () => (
          <>
            <PageStructure />
            <NavPillsDemo />
            <NavPillsScrollDemo />
            <SectionLabelMdDemo />
            <Layout013Demo />
            <PageHeader014Demo />
            <StatusDotHuesDemo />
          </>
        ),
      },
      {
        // 0.31: the page and its rows on one page — App chrome holds at most ten (the
        // phone's row of page pills wraps), and the settings shell is where the rows go.
        slug: "settings",
        title: "Settings",
        short: "Settings",
        blurb:
          "The settings page and the admin page on one shell — the sidebar on a desktop, the drill-down list on a phone, a group per path, search, the card a link rings — and the account-settings rows that go on it: theme, language, profile, password, two-factor, which swipe does what and how much of the app shows.",
        icon: SettingsIcon,
        components: [
          "SettingsLayout",
          "SettingsSection",
          "useSettingsRoute",
          "useSettingsFocus",
          "useSettingsLayout",
          "SettingsHeadingLevel",
          "settingsSearchEntries",
          "useAccountLanguage",
          "ThemeSetting",
          "LanguageSetting",
          "ProfileSetting",
          "PasswordSetting",
          "TwoFactorSetting",
          "LanguageSelect",
          "SwipeSetting",
          "createSwipeSettingsStore",
          "FeatureLevelSetting",
          "FeatureProvider",
          "FeatureGate",
          "useFeature",
          "useFeatureSettings",
          "useOptionalFeatureSettings",
          "defineFeatureCatalog",
          "featureOn",
          "resolveFeatureSettings",
          "levelReaches",
          "DeviceResetSetting",
          "registerDeviceSetting",
          "deviceSettings",
          "resetDeviceSettings",
          "DateFormatSetting",
          "dateFormatterFor",
          "formatDateWithPreference",
          "createDateFormatStore",
        ],
        Body: () => (
          <>
            <SettingsDesktop031Demo />
            <SettingsPhone031Demo />
            <SettingsAdmin031Demo />
            <SettingsSearchEntries031Demo />
            <Settings />
            <PasswordStrength022Demo />
            <LanguageSelect022Demo />
            <DateFormatDemo />
          </>
        ),
      },
      {
        // 0.36 (docs/notifications-harmonization.md §4.2): beside the settings page, whose
        // notifications group these cards fill.
        slug: "notifications",
        title: "Notifications",
        short: "Notifications",
        blurb:
          "The notification settings every app shares: the types the server answers with a switch per channel (in the app, push, e-mail), quiet hours and the account's time zone, the inbox and the top bar's bell, push on this device and the list of devices with the types each one mutes, and the page an e-mail's unsubscribe link opens.",
        icon: Bell,
        components: [
          "NotificationTypesSetting",
          "QuietHoursSetting",
          "deviceTimeZone",
          "usePushDevice",
          "PushDeviceSetting",
          "PushDevicesSetting",
          "PUSH_SUBSCRIPTION_CHANGED",
          "notifyPushSubscriptionChanged",
          "pushSupported",
          "PushDeviceError",
          "UnsubscribePanel",
          "unsubscribeTokenType",
          "DEFAULT_NOTIFICATIONS_LABELS",
          "useFeedbackNotificationTypes",
          "DEFAULT_FEEDBACK_NOTIFICATION_TYPES_LABELS",
          "NotificationInbox",
          "NotificationBell",
          "INBOX_BADGE_INTERVAL",
          "useDeviceZoneReport",
        ],
        Body: () => (
          <>
            <NotificationsPage />
            <FeedbackNotificationTypes038Demo />
          </>
        ),
      },
      {
        slug: "landing-demo",
        title: "Landing & demo",
        short: "Landing",
        blurb:
          "The public start page and the try-it demo: the header in its three states, the landing's sections, the SEO checks, the resume, and the demo's start, countdown and end.",
        icon: LayoutTemplate,
        components: [
          "PublicHeader",
          "Hero",
          "FeatureRows",
          "FeatureRow",
          "TrustStrip",
          "CtaBand",
          "PublicFooter",
          "PublicPage",
          "LandingActions",
          "accessAction",
          "usePageSeo",
          "seoCopyProblems",
          "metaContent",
          "RootEntry",
          "RedirectIfAuthed",
          "useLastVisitedPage",
          "readLastVisitedPage",
          "safeNextPath",
          "exactPath",
          "DemoStart",
          "DemoBanner",
          "useDemoCountdown",
          "DemoEnded",
          "isDemoSession",
        ],
        Body: () => (
          <>
            <SampleLanding031Demo />
            <PublicPage051Demo />
            <PublicHeaderStates031Demo />
            <DemoStart031Demo />
            <DemoBanner031Demo />
            <DemoEnded031Demo />
          </>
        ),
      },
      {
        slug: "auth-account",
        title: "Sign-in & account security",
        short: "Auth",
        blurb:
          "The pages before the app — a narrow sign-in and a wide legal page — and the account's security: two-factor set up from a QR code, and passkeys added, renamed and removed.",
        icon: KeyRound,
        components: [
          "AuthLayout",
          "TwoFactorSetting",
          "QrCode",
          "PasskeysSetting",
          "DEFAULT_ACCOUNT_SETTINGS_LABELS",
          "ShareCard",
          "ShareDialog",
          "SharePanel",
          "RoleChip",
          "AccountStateChip",
          "dateColumn",
          "LegalLayout",
          "LegalSection",
          "LegalLinks",
          "LegalPage",
          "LegalKitSection",
          "LegalFooter",
          "LegalAcceptCheckbox",
          "LegalChangeNotice",
          "LEGAL_SKELETON",
          "useNoIndex",
          "OneTimeCodeInput",
          "SignInForm",
          "RegisterForm",
          "CompleteNameDialog",
          "taggedEmail",
          "isAuthError",
          "ForgotPasswordForm",
          "ResetPasswordForm",
          "VerifyEmailStatus",
          "EmailVerificationBanner",
          "NotFoundPage",
          "AcceptInvitation",
          "formatPersonName",
          "personInitials",
          "EmailChangeSetting",
          "SessionsSetting",
          "DeleteAccountSetting",
          "DataExportSetting",
          "isRateLimited",
          "retryAfterSeconds",
        ],
        Body: () => (
          <>
            <AuthAccountDemo />
            <PasskeysDemo />
            <AccountRoster018Demo />
            <Share018Demo />
            <LegalDemo />
            <OneTimeCode022Demo />
            <OneTimeCodeUnlabelled022Demo />
            <AuthForms029Demo />
            <AuthPages029Demo />
            <EmailVerificationBanner029Demo />
            <PersonNames029Demo />
            <Account030Demo />
          </>
        ),
      },
      {
        slug: "user-admin",
        title: "User administration",
        short: "Users",
        blurb:
          "The admin side of accounts: the user list with its roles and states, the four admin actions with the server's confirmation, the audit log with its group actions, invitations, handing work on, and the operator's plan column and plan change.",
        icon: UserCog,
        components: [
          "useUserRosterColumns",
          "UserIdentityCell",
          "UserRowActions",
          "userRosterSort",
          "RoleSelect",
          "RolesEditor",
          "ReviewerScopeEditor",
          "AdminActionConfirm",
          "AdminActionLog",
          "TransferOwnershipDialog",
          "InvitationsPanel",
          "AccountStateChip",
          "usePlanColumn",
          "PlanChangeConfirm",
          "usePlanChangeResult",
          "AccountRoleChip",
          "adminMenuEntry",
          "AdminMenuRow",
          "ADMIN_SECTIONS",
          "adminSections",
          "AdminOverview",
          "AttentionTile",
          "adminWaitingCount",
          "AdminToolLinks",
          "AdminForbidden",
          "adminSectionOrder",
          "useAdminMenuEntry",
          "AdminWaitingBadge",
          "MailTestCard",
        ],
        Body: () => (
          <>
            <AdminWayIn042Demo />
            <AdminArea042Demo />
            <AdminForbidden042Demo />
            <UserRoster030Demo />
            <GroupActions034Demo />
            <PlanChange033Demo />
            <RolesEditor030Demo />
            <Invitations030Demo />
            <AccountDeletionChip030Demo />
          </>
        ),
      },
      {
        // 0.32: beside the user admin — both are the account's business with the app.
        slug: "subscription",
        title: "Subscription",
        short: "Billing",
        blurb:
          "Paying for an app: the plan picker in two currencies and two intervals, the subscription's status and its standing in one line, what is used of each limit, the banners from trial to lapse, the plan-limit notice and toast, the read-only lock and the kinds of lock, the provider's portal, the way back from the checkout, the pay page, and the imprint's commercial disclaimer.",
        icon: CreditCard,
        components: [
          "PlanPicker",
          "PlanCard",
          "SubscriptionStatusChip",
          "BillingBanner",
          "PlanLimitNotice",
          "SubscriptionActions",
          "isPlanLimit",
          "combineWriteLocks",
          "useCheckoutProcessing",
          "noteCheckoutStarted",
          "isCheckoutReturn",
          "withoutCheckoutReturn",
          "checkoutReturnUrl",
          "checkoutFingerprint",
          "usePlanLimitToast",
          "payPageUrl",
          "paddleLocale",
          "useBillingWriteLock",
          "useWriteLock",
          "writeLockFor",
          "COMMIT_EXCEPT_BILLING",
          "WriteLockProvider",
          "ShareCard",
          "PlanSwitchConfirm",
          "PAY_PAGE_APPS",
          "CancelSubscriptionConfirm",
          "isPermanentGrant",
          "GrantWarningConfirm",
          "openProviderPage",
          "useCancelRequest",
          "SubscriptionStanding",
          "subscriptionStanding",
          "UsageMeter",
        ],
        Body: () => (
          <>
            <Billing032Demo />
            <Billing033Demo />
            <BillingSwitchDemo />
          </>
        ),
      },
      {
        slug: "feedback-compose",
        title: "Feedback — compose",
        short: "Compose",
        blurb: "The report form and its attachment field.",
        icon: MessageSquarePlus,
        components: [
          "FeedbackDialog",
          "FeedbackAttachmentField",
          "FeedbackMenu",
          "useFeedbackSubmit",
          "FeedbackContextBox",
          "captureAppScreenshot",
          "createCrashReporter",
          "deployEnvironment",
        ],
        Body: () => (
          <>
            <FeedbackCompose />
            <FeedbackAttachment016Demo />
            <FeedbackAttachmentRefs022Demo />
            <FeedbackAttachment023Demo />
            <FeedbackDialogButtons025Demo />
            <FeedbackSubmit027Demo />
            <DeployEnvironmentDemo />
            <FeedbackPublicCompose038Demo />
          </>
        ),
      },
      {
        slug: "feedback-inbox",
        title: "Feedback — inbox",
        short: "Inbox",
        blurb: "The shared status vocabulary, the transition policy, and the parts an inbox is built from.",
        icon: Inbox,
        components: [
          "FeedbackInbox",
          "useFeedbackInbox",
          "FeedbackPageFrame",
          "FeedbackSubject",
          "FeedbackDetail",
          "FeedbackDetailSection",
          "FeedbackProse",
          "FeedbackStatusBadge",
          "FeedbackCategoryBadge",
          "FeedbackStatusTransitions",
          "FeedbackNoteEditor",
          "FeedbackThread",
          "ChatComposer",
          "useFeedbackColumns",
          "FeedbackAwaitingToggle",
          "FeedbackEmptyState",
          "FeedbackMobileCard",
          "FeedbackRowDetail",
          "FeedbackReworkSection",
          "useFeedbackStatusUndo",
          "feedbackSwipePlan",
          "FeedbackVoteButton",
          "FeedbackCommentThread",
          "FeedbackReplyTimeline",
          "FeedbackReplyComposer",
          "FeedbackEntryFile",
          "useFeedbackEntryUpload",
          "FeedbackPublicPage",
          "useFeedbackPublicPage",
          "useFeedbackComments",
          "FeedbackPublicList",
          "FeedbackPublicDetail",
          "FeedbackPublicSwitch",
          "useFeedbackPublicLabels",
          "DEFAULT_FEEDBACK_PUBLIC_LABELS",
        ],
        Body: () => (
          <>
            <FeedbackInbox />
            <FeedbackInboxDemo />
            <FeedbackPageFrameDemo />
            <FeedbackTable027Demo />
            <FeedbackSubjectDemo />
            <FeedbackDetail027Demo />
            <FeedbackPublicPageDemo />
            <FeedbackPublic038Demo />
            <FeedbackPublicSwitch038Demo />
            <FeedbackThread038Demo />
            <FeedbackReplies038Demo />
            <FeedbackRework040Demo />
            <FeedbackMenu040Demo />
            <FeedbackAttachments047Demo />
            <FeedbackRecordDemo />
            <FeedbackComposerDemo />
          </>
        ),
      },
    ],
  },
  {
    slug: "api",
    label: "API",
    icon: BookOpen,
    blurb:
      "What is left when you take the pixels away: the hooks components are built from, and the pure helpers and constants an app calls directly.",
    pages: [
      {
        slug: "hooks-lib",
        title: "Hooks & lib",
        short: "Hooks",
        blurb: "The non-visual exports: hooks read live, and the pure helpers as input → output.",
        icon: FileText,
        components: [
          "useMediaQuery",
          "useAnchoredPanel",
          "useOverlayHistory",
          "cn",
          "useHotkey",
          "saveBlob",
          "filenameFromDisposition",
          "downloadCsv",
          "toCsv",
          "csvDialect",
        ],
        Body: () => (
          <>
            <HooksLib />
            <HotkeyDemo />
          </>
        ),
      },
      {
        slug: "clipboard-timing",
        title: "Clipboard & timing",
        short: "Clipboard",
        blurb:
          "Copying that says whether it worked, and waiting until the typing stops: the copy button and its hook, and the debounced value and callback.",
        icon: ClipboardCopy,
        components: [
          "CopyButton",
          "CopyableValue",
          "useCopyToClipboard",
          "copyToClipboard",
          "useDebounce",
          "useDebouncedCallback",
        ],
        Body: ClipboardTiming,
      },
      {
        slug: "helpers",
        title: "Helpers & constants",
        short: "Helpers",
        blurb:
          "The functions and data behind the inputs, shown as input → output: date arithmetic at @eifi1/ui-kit/dates, the calculator's evaluator, the currency table, and the class constants a custom field is composed from.",
        icon: FunctionSquare,
        components: [
          "todayIso",
          "setToday",
          "currentDate",
          "dateRangePresets",
          "calendarMonthPresets",
          "lastFullMonthsRange",
          "monthStartOf",
          "addMonthsIso",
          "monthsBetweenIso",
          "weekStartOf",
          "daysBetweenIso",
          "isoWeekNumber",
          "evaluateExpression",
          "CURRENCIES",
          "FIELD_BASE",
        ],
        Body: Helpers,
      },
      {
        slug: "formatting",
        title: "Formatting & signed values",
        short: "Formatting",
        blurb:
          "Numbers, money, percentages, dates and relative times in the reader's locale — as input → output in several languages — and the signed amount and change that colour themselves.",
        icon: Percent,
        components: [
          "formatNumber",
          "formatPowerOfTen",
          "superscriptNumber",
          "formatMoney",
          "formatPercent",
          "formatDate",
          "formatRelativeTime",
          "formatDuration",
          "useKitFormat",
          "SignedAmount",
          "Delta",
          "Tone",
          "toneTextClass",
          "createPresentationModeStore",
        ],
        Body: () => (
          <>
            <FormattingDemo />
            <Signals016Demo />
            <Signals017Demo />
          </>
        ),
      },
      {
        slug: "url-state",
        title: "State in the URL",
        short: "URL state",
        blurb:
          "A value, a tab and an open dialog kept in the address, so a reload keeps them and Back undoes them: the search-param hooks and the dialog that opens from a link.",
        icon: Bookmark,
        components: [
          "useSearchParamState",
          "useTabParam",
          "useDialogParam",
          "Modal",
          "useSearchParamsState",
          "useRememberedSearchParams",
          "forgetRememberedSearchParams",
          "useLeaveGuard",
          "useUnsavedGuard",
          "useDirtyReport",
          "warnBeforeUnload",
        ],
        Body: () => (
          <>
            <UrlStateDemo />
            <SearchParams025Demo />
          </>
        ),
      },
      {
        // 0.45: what an app keeps on the device, and asks before it lets it go. In API, not App
        // chrome: that group is at its ten pages (the phone's row of page pills).
        slug: "offline",
        title: "Offline",
        short: "Offline",
        blurb:
          "Working without a connection: the persisted query cache with its scrub list, the question before signing out while changes still wait, the update prompt that waits for a tour, the shared-computer choice, and live updates over server-sent events.",
        icon: CloudOff,
        components: [
          "createQueryPersistence",
          "DEFAULT_SCRUB_FIELDS",
          "SignOutPendingDialog",
          "PwaUpdatePrompt",
          "SharedComputerChoice",
          "isSharedComputer",
          "setSharedComputer",
          "useSharedComputerIdleSignOut",
          "useEventStream",
          "connectEventStream",
          "SseParser",
          "LiveStatus",
        ],
        Body: () => (
          <>
            <OfflineDemo />
            <LiveUpdatesDemo />
          </>
        ),
      },
      {
        // 0.46: the sync engine on the device's copy, beside Offline (API has room; App chrome is full).
        slug: "sync",
        title: "Sync engine",
        short: "Sync",
        blurb:
          "Working on the device's copy: the sync engine with its queue, one request per scope, refused changes kept, the waits after an error and the guarded sign-out; its worker, its status for the indicator and the live read of the copy.",
        icon: RefreshCw,
        components: [
          "createSyncDb",
          "createSyncEngine",
          "useSyncWorker",
          "useSyncStatus",
          "useSyncQuery",
          "stampAfter",
          "isOfflineError",
          "readLocalFirst",
          "writeLocalFirst",
          "randomUuid",
          "uuid5Sync",
        ],
        Body: () => <SyncDemo />,
      },
      {
        // 0.55: the parser and the card the apps' changelog pages and what's-new dialog draw.
        // In API, not App chrome: that group is at its ten pages (the phone's row of page pills).
        slug: "release-notes",
        title: "Release notes",
        short: "Releases",
        blurb:
          "A CHANGELOG.md for a reader: the parser for the file every repository writes with commit-and-tag-version, and the card that shows one release — its version and day, its sections by key, the notes grouped by scope.",
        icon: ScrollText,
        components: [
          "ReleaseNotes",
          "DEFAULT_RELEASE_NOTES_LABELS",
          "parseChangelog",
          "parseChangelogItem",
          "changelogSectionKey",
          "groupByScope",
          "WhatsNewDialog",
          "whatsNewNeedsReleases",
          "compareVersions",
          "releasesSince",
        ],
        Body: () => <ReleaseNotesPage />,
      },
    ],
  },
  {
    // The other half of the components above: eifi1-server-kit, the Python package the
    // apps' backends share (Marcel, 2026-10-07: one site for both kits). Its pages are
    // DATA — server-kit's api.json, pinned per release by scripts/sync-server-kit.mjs —
    // so a page here is a list of modules, not a section file. Last, after the API: it
    // is what is left when you take the browser away as well.
    slug: "server-kit",
    label: "Server kit",
    shortLabel: "Server",
    icon: Server,
    blurb:
      "The Python package behind the apps' backends: the contracts these components speak, as code — every module's signatures and docstrings, pinned to one server-kit release.",
    overview: ServerKitOverview,
    pages: [
      serverPage({
        slug: "server-auth",
        title: "Sign-in & account",
        short: "Auth",
        blurb:
          "Registration, sign-in, one-time tokens, session claims and the account's wire shapes — and since 0.29 the routes themselves: one router over the app's stores, the account mails, passkeys and ready tables. The server half of the sign-in, register and account pages.",
        icon: KeyRound,
        // server-kit 0.29 (docs/auth-harmonization.md §12): the account layer — the routes,
        // their service, ports, mails, passkeys and the `[sql]` tables — joins layer 1 here:
        // one page for the sign-in, as the frontend has one group (the Server kit holds ten).
        serverModules: [
          "auth",
          "auth.router",
          "auth.service",
          "auth.ports",
          "auth.mails",
          "auth.passkeys",
          "auth.sql",
          "auth.jobs",
          "auth.jwt_signer",
          "auth.bcrypt_hasher",
          "auth.seal",
        ],
      }),
      serverPage({
        slug: "server-user-admin",
        title: "User admin",
        short: "Users",
        blurb:
          "The user list's query, the four admin actions and their confirmation levels, the audit entry, two-stage deletion and the data export.",
        icon: UserCog,
        serverModules: [
          "user_admin",
          "user_admin.router",
          "user_admin.service",
          "user_admin.scope",
          "user_admin.ports",
          // server-kit 0.32: the opt-in teams — the shapes and refusals, the routes, the tables.
          "teams",
          "teams.router",
          "teams.sql",
        ],
      }),
      serverPage({
        slug: "server-settings",
        title: "Settings, language & tours",
        short: "Settings",
        blurb:
          "One rule for every settings body — left out keeps, null clears, unknown is refused — the account's one canonical language, and its tour progress, where the later completion wins.",
        icon: SettingsIcon,
        // server-kit 0.34: tour progress's table and store, the `sql` extra.
        serverModules: ["settings", "tours", "tours.router", "tours.sql"],
      }),
      serverPage({
        slug: "server-demo",
        title: "Demo",
        short: "Demo",
        blurb:
          "The throwaway demo account: its settings, the gate's checks in order, the refusals and their codes, the read-only rule and its one lifetime. And the local-only switch for role and plan.",
        icon: FlaskConical,
        // server-kit 0.34: the demo's start route and its accounts over the app's table.
        serverModules: ["demo", "demo.router", "demo.sql", "dev_switch", "dev_switch.router"],
      }),
      serverPage({
        slug: "server-billing",
        title: "Billing",
        short: "Billing",
        blurb:
          "Plans and their limits, the subscription's standing with the trial's and the beta's dates, the read-only gate on lapse, and Paddle's webhooks: signatures checked, events normalised, one dispatch. And the routes themselves — the payer's, the provider's webhook, an operator's plan change — over one service, its ports, the notice job and ready tables.",
        icon: CreditCard,
        // server-kit 0.34 (round C, billing layer 2): the routes, their service and ports, the
        // `sql` extra's tables — the server half of the kit's `/accounts` billing hooks.
        serverModules: ["billing", "billing.router", "billing.service", "billing.ports", "billing.sql"],
      }),
      // Mail and notifications on one page (0.68): the Server kit group stays at ten pages,
      // the phone's row of page pills. `notifications` (server-kit 0.9, docs/
      // notifications-harmonization.md §4.1) is the server half of the kit's Notifications page.
      serverPage({
        slug: "server-mail",
        title: "Mail & notifications",
        short: "Mail",
        blurb:
          "Account mail: the words per language, one escaped layout, two transports that never raise — and the sample mails of the release, rendered. And the legal-change announcement: the list the in-app notice reads, and its mail to every account. The app's notification types and each account's switches, the settings PATCH, who gets an inbox row, a push or a mail, quiet hours and the digest, the push payload and a push service's answer, and the signed one-click unsubscribe token.",
        icon: Mail,
        // server-kit 0.34: the legal change's routes, record and daily send; the notification
        // settings and unsubscribe routes and the switches' table.
        serverModules: [
          "mail",
          "legal",
          "legal.router",
          "legal.service",
          "legal.sql",
          "notifications",
          "notifications.router",
          "notifications.settings_router",
          "notifications.sql",
        ],
      }),
      serverPage({
        slug: "server-feedback",
        title: "Feedback, assistant & uploads",
        short: "Feedback",
        blurb:
          "The feedback contract as pure functions — schemas, statuses, the PATCH rules, rework, crash filing, erasure — its routes as one router factory, the command that reads the reports and writes back what was done, and attachments judged by their bytes. And the object store an app keeps its files in: one interface over the local disk, Cloud Storage or S3. The help assistant, too: answers from a corpus the app builds from its own screens, through a model behind a port, within daily ceilings, and its routes.",
        icon: Paperclip,
        // `feedback.router` (server-kit 0.9) is a module of its own because it needs the
        // `fastapi` extra, which the feedback package does not import. `objects` (0.26) is
        // the store behind an app's feedback `AttachmentStorage`, so it follows `uploads`.
        // `clock` (0.10) is the layer-2 services' shared clock port; feedback was its first
        // user. server-kit 0.34: `feedback.loop`, the command that works through the reports,
        // and the help assistant — the kit's help menu links to it — here rather than on an
        // eleventh page (the Server kit holds ten).
        serverModules: [
          "feedback",
          "feedback.router",
          "feedback.sql",
          "feedback.loop",
          "uploads",
          "objects",
          "clock",
          "assistant",
          "assistant.router",
          "assistant.corpus_build",
          "assistant.gemini",
        ],
      }),
      serverPage({
        slug: "server-limits",
        title: "Limits, errors, CORS & sync",
        short: "Limits",
        blurb:
          "The sliding-window rate limiter and whose address it counts, every kit refusal answered with its contract status, CORS for a few extra origins, the scheduler's token on job routes, and local-first sync: the latest edit wins, refusals per change. And the dependency audit every backend's gate runs, and the local Dependabot its pre-push hook runs.",
        icon: ShieldAlert,
        serverModules: [
          "limiter",
          "errors",
          "cors",
          "jobs",
          // server-kit 0.34: the registry's one route, `POST /ops/jobs/{name}`.
          "jobs.router",
          "sync",
          "dependency_audit",
          "dependency_check",
        ],
      }),
      // Round A of the kit inventory (server-kit 0.33): what every backend wrote around its
      // FastAPI app — the routes built once, the database and its unit of work, the drift
      // check, the test plugin and the local setup, the version and health routes, the
      // request log.
      serverPage({
        slug: "server-app",
        title: "App, database & health",
        short: "App",
        blurb:
          "The routes built once and quickly, the database with one unit of work per request and the work owed after its commit, the schema checked against the models at boot, a test database per worker and the local one set up once. And the running version with its changelog and health, one log line per request and metrics pushed over OpenTelemetry. And what a person wrote, encrypted at rest under a key ring that rotates.",
        icon: Server,
        serverModules: [
          "app_routes",
          "database",
          "database.dependencies",
          "database.schema",
          "database.testing",
          "database.local_setup",
          "version",
          "version.router",
          "request_log",
          // server-kit 0.34 (round C of the kit inventory): OpenTelemetry metrics, and the
          // database's content encrypted at rest — the key ring, the column types, the rotation.
          "metrics",
          "at_rest",
          "at_rest.sql",
          "at_rest.rotation",
        ],
      }),
      serverPage({
        slug: "server-translation-review",
        title: "Translation review",
        short: "Review",
        blurb:
          "The translation review's wire shapes, who may review which keys and languages, and the review tokens a reviewer opens the kit's review page with.",
        icon: Languages,
        // `translation_review.router` (server-kit 0.10) needs the `fastapi` extra, as
        // `feedback.router` does.
        serverModules: ["translation_review", "translation_review.router", "translation_review.sql"],
      }),
    ],
  },
];

/**
 * Slugs that no longer name a page, each mapped to the page that took over its FIRST
 * specimens. Pages were split when they grew past what a reader scrolls through — the
 * old Primitives page held 29 specimens — and a link written before the split (in a
 * README, a commit message, an issue, another page of this showcase) has to keep
 * landing somewhere sensible rather than on "No such page". The router redirects
 * `/<old>` to `/<new>`, keeping the query and the `#anchor`.
 */
export const RETIRED_SLUGS: Record<string, string> = {
  primitives: "buttons",
  dropdowns: "comboboxes",
  dates: "calendars",
  "tour-search-files": "tour",
  // `charts` redirected to "chart-shell" until 0.8.0, when the charts left Data display
  // for a group of their own — which took the slug for its overview. An old /charts link
  // now lands one level up, on the index of the chart pages, which is still right.
};

/** A group whose sidebar entry opens an overview page rather than its only page. */
export const hasOverview = (group: ShowcaseGroup) => group.pages.length > 1;

/** The overview pages, synthesised from the groups so a group cannot exist without one. */
function overviewPage(group: ShowcaseGroup): ShowcasePage {
  return {
    slug: group.slug,
    title: group.label,
    short: group.shortLabel ?? group.label,
    blurb: group.blurb,
    icon: LayoutGrid,
    Body: group.overview
      ? () => {
          const Overview = group.overview!;
          return <Overview group={group} />;
        }
      : () => <GroupOverview group={group} />,
  };
}

/** Flat list, in reading order — each overview before its pages. For routing,
 *  prev/next, and the render test. */
export const PAGES: ShowcasePage[] = GROUPS.flatMap((g) => (hasOverview(g) ? [overviewPage(g), ...g.pages] : g.pages));

export const HOME_SLUG = PAGES[0].slug;

/** The group a page belongs to — its own group for an overview page. */
export function groupOf(slug: string): ShowcaseGroup | undefined {
  return GROUPS.find((g) => g.slug === slug || g.pages.some((p) => p.slug === slug));
}

/**
 * Nav for `AppShell`. A group with one page links straight to it; a group with several
 * links to its OVERVIEW and lists its pages as `items` — a flyout or an inline
 * disclosure, depending on the sidebar style picked in the top bar.
 */
export const NAV: AppShellNavItem[] = GROUPS.map((group) => ({
  to: `/${hasOverview(group) ? group.slug : group.pages[0].slug}`,
  label: group.label,
  shortLabel: group.shortLabel,
  // Ten groups would leave each bottom-bar cell 39px at 390, and five labels clipped.
  // The phone reaches the start page through the brand link in the top bar, so its
  // cell goes and the other nine keep their 43px (0.31: the Server kit group).
  mobileHidden: group.slug === "start" || undefined,
  icon: group.icon,
  // The group entry is highlighted while ANY of its pages is open — AppShell matches
  // the sub-items itself — so `end` only has to cover the overview route.
  end: true,
  dataTour: group.slug === "data-display" ? "nav" : undefined,
  items: hasOverview(group) ? group.pages.map((p) => ({ to: `/${p.slug}`, label: p.title, icon: p.icon })) : undefined,
}));
