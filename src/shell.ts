// `@eifi1/ui-kit/shell` — the composable app chrome.
//
// A re-slicing of the main barrel, not a new API. This entry point requires
// `react-router`: AppShell renders NavLink and TopBarActionMenu renders Link.
export * from "./shell/topbar-controls";
export * from "./shell/top-bar";
// Named, not `*`: 0.53 took `pickMobileBar` off the surface (deprecated in 0.52, refactor
// audit 2026-10-30, API-4) — AppShell's own — and removed `splitMobileBar`, which nothing
// called any more.
export {
  DEFAULT_APP_SHELL_MORE_LABELS,
  DEFAULT_MOBILE_MAX_ITEMS,
  AppShell,
  type AppShellSubItem,
  type AppShellNavItem,
  type AppShellSidebarFooterItem,
  type AppShellMoreLabels,
  type AppShellProps,
} from "./shell/app-shell";
// 0.70 (Staunlabor): the sidebar on its own, for an app whose window scrolls and whose
// header is its own; the drawer and its button for the widths below it; and the rule
// that decides an entry's highlight (a query in `to`, an `isActive`).
export { SideNav } from "./shell/side-nav";
export type { SideNavProps, SideNavFrom } from "./shell/side-nav";
export { NavDrawer, NavDrawerButton } from "./shell/nav-drawer";
export type { NavDrawerProps, NavDrawerButtonProps } from "./shell/nav-drawer";
export { navTargetMatches } from "./shell/nav-match";
export type { NavLocation, NavTarget } from "./shell/nav-match";
export * from "./shell/option-switcher-menu";
export * from "./shell/topbar-action-menu";
export * from "./shell/top-bar-brand";
export * from "./shell/auth-layout";
// 0.40.0: the list page's fill (docs/page-layout-harmonization.md §1.3).
export { FillHeight, FILL_HEIGHT_CLASS } from "./shell/fill-height";
export type { FillHeightProps } from "./shell/fill-height";
// 0.42.0: the account menu's "Administration" row, as an entry and as a HoverMenu row
// (docs/admin-harmonization.md §2.1, §6.6).
export { adminMenuEntry, AdminMenuRow } from "./shell/admin-menu";
export type { AdminMenuEntryOptions, AdminMenuRowProps } from "./shell/admin-menu";
// 0.43.0 (kastlan): the entry with the provider's words.
export { useAdminMenuEntry } from "./shell/admin-menu";
export type { UseAdminMenuEntryOptions } from "./shell/admin-menu";
// 0.45.0 (docs/admin-harmonization.md §9.3.4): the row's waiting pill on its own, for
// IconButton's `badge` (kastlan's platform button); its name is `adminArea.waitingLabel`.
export { AdminWaitingBadge } from "./shell/admin-menu";
export type { AdminWaitingBadgeProps } from "./shell/admin-menu";
// 0.31.0: the settings and admin pages' shell (docs/settings-harmonization.md §3, §5).
export { SettingsLayout } from "./settings/settings-layout";
export type { SettingsLayoutProps, SettingsLayoutWidth, SettingsDocumentTitleParts } from "./settings/settings-layout";
export { useSettingsRoute, settingsFromListState } from "./settings/use-settings-route";
export type {
  UseSettingsRouteOptions,
  SettingsRoute,
  SettingsLayoutMode,
  SettingsLocation,
  SettingsLocationRules,
  SettingsLocationResult,
} from "./settings/use-settings-route";
export { useSettingsFocus, useFocusParam } from "./settings/use-settings-focus";
export { SettingsSection } from "./settings/settings-section";
export type { SettingsSectionProps } from "./settings/settings-section";
export { useSettingsLayout } from "./settings/settings-context";
export type { SettingsLayoutContextValue } from "./settings/settings-context";
export { SettingsHeadingLevel, useSettingsHeadingLevel } from "./settings/settings-heading";
export type { SettingsHeadingLevelProps, SettingsHeadingTag } from "./settings/settings-heading";
export {
  settingsSearchEntries,
  visibleSettingsGroups,
  visibleSettingsEntries,
  settingsHref,
} from "./settings/settings-catalogue";
export type { SettingsGroup, SettingsEntry, SettingsSearchEntriesOptions } from "./settings/settings-catalogue";
// 0.31.0: the public pages' header and the resume (docs/landing-demo-harmonization.md §3, §4.1).
export {
  RootEntry,
  RedirectIfAuthed,
  useLastVisitedPage,
  readLastVisitedPage,
  clearLastVisitedPage,
  safeNextPath,
  NEXT_PARAM,
  DEFAULT_LAST_VISITED_EXCLUDES,
} from "./landing/routing";
// 0.67 (kit round A, A18): one page and none beneath it, as a PathPattern — `publicPaths`'
// exact entries (Kurvenschmiede's `/steering`, whose curves are private).
export { exactPath } from "./lib/path-pattern";
export type {
  RootEntryProps,
  RedirectIfAuthedProps,
  RoutingSession,
  LastVisitedPageOptions,
  PathPattern,
} from "./landing/routing";
export { PublicHeader } from "./landing/public-header";
export type { PublicHeaderProps, PublicHeaderBrand } from "./landing/public-header";
// 0.42.0: the top bar's shared parts (docs/top-bar-harmonization.md §3.1) — the slots in
// §2.1's order, the account menu's language sub-list, the tours menu, the sync status, the
// local-dev menu, and their words.
export { TopBarActions } from "./shell/top-bar-actions";
export type { TopBarActionsProps } from "./shell/top-bar-actions";
// 0.66.3 (Kurvenschmiede, hu at 360 px Extra large): the signed-out "Sign in" for that
// slot — its words where they fit, the sign-in icon named by them where they do not.
export { TopBarSignIn } from "./shell/top-bar-sign-in";
export type { TopBarSignInProps } from "./shell/top-bar-sign-in";
// 0.66 (Staunlabor's public site): the page links between the brand and the actions, folded
// into one menu when they do not fit — TopBar's `nav` slot.
export { TopBarNav, DEFAULT_TOP_BAR_NAV_LABELS } from "./shell/top-bar-nav";
export type { TopBarNavProps, TopBarNavItem, TopBarNavLabels } from "./shell/top-bar-nav";
export { AccountMenuLanguage } from "./shell/account-menu-language";
export type { AccountMenuLanguageProps, AccountMenuLanguageOption } from "./shell/account-menu-language";
// 0.46.0 (keksdose live #426): A− / A+ for the text size, beside the language.
export { AccountMenuTextSize } from "./shell/account-menu-text-size";
export type { AccountMenuTextSizeProps } from "./shell/account-menu-text-size";
export { TourMenu } from "./shell/tour-menu";
export type { TourMenuProps, TourMenuTour } from "./shell/tour-menu";
export { SyncStatusIndicator } from "./shell/sync-status-indicator";
export type { SyncStatus, SyncState, SyncStatusScope, SyncStatusIndicatorProps } from "./shell/sync-status-indicator";
// 0.55 (§2.6.1): the indicator's `blocked` with room for the action — "Switch back" and a
// discard that asks first (keksdose's budget switch, kastlan's handover sync banner).
export { HeldChangesBanner, DEFAULT_HELD_CHANGES_BANNER_LABELS } from "./shell/held-changes-banner";
export type { HeldChangesBannerProps, HeldChangesBannerLabels } from "./shell/held-changes-banner";
// 0.51 (§2.7.1, keksdose): one flask, the kit's Account section and the app's own dev
// sections. 0.42's `DevSwitchers`, a DevMenu with no sections since 0.51, went in 0.52.
export { DevMenu } from "./shell/dev-menu";
export type { DevMenuProps, DevMenuSection } from "./shell/dev-menu";
export { DEFAULT_TOP_BAR_PARTS_LABELS, useTopBarPartsLabels } from "./shell/top-bar-parts-labels";
export type {
  TopBarPartsLabels,
  TourMenuLabels,
  SyncStatusLabels,
  DevSwitchersLabels,
} from "./shell/top-bar-parts-labels";
