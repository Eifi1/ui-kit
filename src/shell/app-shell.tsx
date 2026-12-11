import { Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { useHref } from "react-router";
import { MoreHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";
import { scrollIntoStrip, useStripFade } from "../lib/strip-fade";
import { DialogFrame } from "../components/dialog-frame";
import { CompactControls } from "../components/field-parts";
import { mergeRefs } from "../components/field-parts";
import { useBreakpoint } from "../hooks/use-breakpoint";
import { TEXT_SIZES, useTextSize } from "../theme/text-size";
import type { TextSize } from "../theme/text-size";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import type { KitLinkComponent } from "../i18n/kit-labels";
import { DEFAULT_APP_SHELL_MORE_LABELS } from "./app-shell-labels";
import { SideNav } from "./side-nav";
import { NavTargetLink, navTargetMatches, useNavLocation, useSubItemActive } from "./nav-match";
import type { NavLocation, NavTarget } from "./nav-match";

export interface AppShellSubItem {
  /** The page. 0.70: may carry a query (`/exhibits?topic=light`), which then counts for
   *  the highlight — see {@link navTargetMatches}. */
  to: string;
  label: string;
  icon: LucideIcon;
  /** Passed to NavLink's `end` (exact match). Defaults to true. */
  end?: boolean;
  /** 0.70: whether this is the current page, in place of the match on `to` — for an
   *  entry the path alone cannot tell (`/exhibits` beside `/exhibits?topic=light`). Its
   *  answer sets the highlight and `aria-current`, and opens the group. */
  isActive?: (location: NavLocation) => boolean;
  /** 0.70: a number after the label — how many exhibits a topic holds. Drawn in the
   *  sidebar, its flyout, the drawer and the phone's sheets; in the icon-only sidebar it
   *  joins the tooltip ("Light (12)"). The phone bar and its page row leave it out. */
  count?: number | null;
}

export interface AppShellNavItem {
  to: string;
  label: string;
  /** Optional shorter label for the MOBILE BOTTOM BAR only (the sidebar, its
   *  tooltips and any palette built on this list keep `label`).
   *
   *  The bar divides the viewport into `nav.length` equal cells, so a label's room
   *  shrinks with every entry added — at six entries on a 406 px phone that is ~67 px,
   *  and "Import & Export" wrapped to two lines and pushed the row taller than its
   *  neighbours (keksdose feedback live #210). A per-item override is better than
   *  shortening the real label, which the sidebar has ample room for and which is the
   *  name the rest of the product uses. */
  shortLabel?: string;
  /** 0.48: the text size from which the bar uses {@link shortLabel} — `"large"` keeps the
   *  full label at Normal, where five cells hold "Transactions" whole, and shortens it
   *  from Large up (keksdose dev#613, which read `useTextSize()` in its layout to decide).
   *  Default `"normal"`: the short label at every size, as before. */
  shortLabelFrom?: TextSize;
  /** 0.49: `shortLabel` is another word for the page, not a shortening of `label` —
   *  keksdose's "Activity" for "Transactions". Without it a development build warns once
   *  when `shortLabel` does not start with `label`'s first word (an abbreviation of that
   *  word, "Trans." for "Transactions", counts), because a bar cell that names a page
   *  differently from the sidebar, the title and the palette is a page the reader
   *  looks for twice. */
  shortLabelIsAlias?: boolean;
  /** 0.49: which entries sit in the phone bar when they do not all fit
   *  ({@link AppShellProps.mobileMaxItems}). Lower first: the entries with a priority take
   *  the bar's cells in its order, then the rest in the list's order; the bar still shows
   *  its entries in the list's order, and the others go under "More". Unset: the list's
   *  order decides (as before). */
  mobilePriority?: number;
  /** 0.31.0: leave this entry out of the MOBILE BOTTOM BAR; the sidebar keeps it.
   *  For an entry a phone reaches another way — the brand link to the start page —
   *  when one cell fewer is what keeps the others' labels whole (the bar divides its
   *  width evenly, see `shortLabel`). Its group's sub-row still shows while one of its
   *  pages is open. Named like `DataTable`'s column `mobileHidden`. */
  mobileHidden?: boolean;
  icon: LucideIcon;
  /** Passed to NavLink's `end` (exact match). Defaults to true. */
  end?: boolean;
  /** 0.70: as on {@link AppShellSubItem.isActive}. `to` may carry a query too. */
  isActive?: (location: NavLocation) => boolean;
  /** 0.70: as on {@link AppShellSubItem.count}. */
  count?: number | null;
  /** Optional `data-tour` value rendered on this item's link (both the desktop
   *  sidebar and the mobile bottom bar), so a guided tour can spotlight ONE nav
   *  entry precisely instead of matching by href (feedback #338). */
  dataTour?: string;
  /** Optional sub-items. When present, hovering (or focusing) the item opens a
   *  flyout to the right of the sidebar with a header (this item's label) and the
   *  sub-items as icon + title links. Works collapsed or expanded. On the phone (0.49)
   *  the bar's cell opens a sheet of them instead of linking to `to` — the sheet lists
   *  `to` first as "Overview" when no sub-item is that page — and the pages of the group
   *  the reader is in show as the row above the bar (`mobileSubNav`). */
  items?: AppShellSubItem[];
}

/**
 * One entry of the sidebar's bottom area ({@link AppShellProps.sidebarFooterItems}) —
 * the version link and the legal links kastlan hand-built in `sidebarFooter`.
 *
 * - `link` (default): one link. Expanded it shows `icon` + `text` (default `label`),
 *   with `hint` as a tooltip if given; collapsed it is the icon alone, named and
 *   tooltipped by `label`.
 * - `links`: a small group — the legal links. Expanded, a `<nav>` named `label` holding
 *   the links as a wrapping row of small text; collapsed, ONE icon link to `to` (default
 *   the first link's), named and tooltipped by `label`, since a column of icons for
 *   "Imprint", "Privacy" and "Terms" would say nothing an icon can.
 */
export type AppShellSidebarFooterItem =
  | {
      kind?: "link";
      key: string;
      to: string;
      icon: LucideIcon;
      /** The link's name, and the tooltip when collapsed ("What's new · v1.4.0"). */
      label: string;
      /** Visible text when expanded ("Kastlan v1.4.0"). Default `label`. */
      text?: ReactNode;
      /** A tooltip on the expanded link ("What's new"). */
      hint?: string;
      /** Leaves the app: a plain `<a target="_blank" rel="noopener noreferrer">`. */
      external?: boolean;
      /** 0.63: an `external` link that counts for the site it names — `rel="noopener"`
       *  alone (no `noreferrer`, no `nofollow`). See `TextLink`'s `referrer`. Ignored
       *  without `external`. */
      referrer?: boolean;
      /**
       * 0.42.0 (docs/admin-harmonization.md §6.9): a count of what waits behind the link —
       * kastlan's "Administration" with its To-triage count. A pill at the end of the
       * expanded link, a corner dot on the collapsed icon; `0`, `null` or none shows
       * nothing, and above 99 it reads "99+". The count joins the link's name, in
       * `badgeLabel`'s words when given ("Administration, 3 waiting").
       */
      badge?: number | null;
      /** The badge's words for a reader — `adminArea.waiting(count)`. Default: the number. */
      badgeLabel?: string;
    }
  | {
      kind: "links";
      key: string;
      icon: LucideIcon;
      /** The group's name — its `<nav>` label, and the collapsed icon's name ("Legal"). */
      label: string;
      /** The collapsed icon's target. Default the first link's `to`. */
      to?: string;
      /** `external` and `referrer` (0.63) as on a single link. */
      links: { to: string; label: string; external?: boolean; referrer?: boolean }[];
    };

/**
 * The words of the phone bar's "More" cell and its sheet (0.32,
 * docs/text-size-harmonization.md §4 Navigation, §10.7) — the `appShellMore` namespace of
 * `<UiKitProvider labels>`, overridable per shell through `moreLabels`.
 */
export interface AppShellMoreLabels {
  /** The cell's visible label, under its icon — one short word. */
  more: string;
  /** The sheet's heading, and so its accessible name. */
  moreTitle: string;
  /** 0.49: a parent entry's own page in the sheet its bar cell opens, above its pages,
   *  when no page is that one — "Overview". */
  overview: string;
}

// Defined in ./app-shell-labels, which holds no component code (0.34, KS U8).
export { DEFAULT_APP_SHELL_MORE_LABELS };

/**
 * The most cells the phone bar holds, "More" included, per text size (0.49 KIT-6; 0.32
 * §10.7): five at Normal and Large, four at Extra large. Eight entries are four and
 * "More" at Normal; a fifth of a 390 px phone holds one word of the bar's type, and a
 * sixth no longer does once the type grows. A fifth of a 360 px phone at 150 % is 48 px
 * of Normal-sized room.
 */
export const DEFAULT_MOBILE_MAX_ITEMS: Readonly<Record<TextSize, number>> = {
  normal: 5,
  large: 5,
  xlarge: 4,
};

/**
 * The phone bar's cells (0.49 KIT-6): every entry when there are at most `maxItems`,
 * else `maxItems − 1` entries and a "More" cell for the rest. Which entries stay is
 * `priority`'s call — lower first, entries without one after them in the list's order —
 * and both halves keep the list's order. Never fewer than one entry beside More.
 */
export function pickMobileBar<T>(
  entries: readonly T[],
  maxItems: number,
  priority?: (entry: T) => number | undefined,
): { shown: T[]; hidden: T[] } {
  const cells = Math.max(1, Math.floor(maxItems));
  if (entries.length <= cells) return { shown: [...entries], hidden: [] };
  const keep = Math.max(1, cells - 1);
  const rank = (i: number) => priority?.(entries[i]!) ?? Number.POSITIVE_INFINITY;
  const chosen = new Set(
    entries
      .map((_, i) => i)
      .sort((a, b) => rank(a) - rank(b) || a - b)
      .slice(0, keep),
  );
  return {
    shown: entries.filter((_, i) => chosen.has(i)),
    hidden: entries.filter((_, i) => !chosen.has(i)),
  };
}

/** The bar's cell count at `size`: `mobileMaxItems`, else the default. */
function mobileCells(maxItems: AppShellProps["mobileMaxItems"], size: TextSize): number {
  if (maxItems === undefined) return DEFAULT_MOBILE_MAX_ITEMS[size];
  return typeof maxItems === "number" ? maxItems : (maxItems[size] ?? DEFAULT_MOBILE_MAX_ITEMS[size]);
}

/** The kit's dev switch, as `lib/logger.ts` reads it: a development build, never a
 *  production one, never under vitest. Read per call so a test can switch it on. */
function devWarnings(): boolean {
  return Boolean(import.meta.env?.DEV) && !import.meta.env?.VITEST;
}

const warnedNav = new Set<string>();

function warnNavOnce(key: string, message: string): void {
  if (warnedNav.has(key)) return;
  warnedNav.add(key);
  console.warn(message);
}

/** The first word of a label, lower-cased: letters and digits up to the first other
 *  character ("Import & Export" → "import", "Trans." → "trans"). */
function firstWord(text: string): string {
  return (text.trim().match(/^[\p{L}\p{N}]+/u)?.[0] ?? "").toLocaleLowerCase();
}

/** Whether `short` names `label`: its first word is `label`'s first word or an
 *  abbreviation of it ("Trans." for "Transactions"), or the other way round. */
function shortLabelNamesLabel(short: string, label: string): boolean {
  const s = firstWord(short);
  const l = firstWord(label);
  return s === "" || l === "" || l.startsWith(s) || s.startsWith(l);
}

const TEXT_SIZE_WORDS: Record<TextSize, string> = { normal: "Normal", large: "Large", xlarge: "Extra large" };

/** A development build's notes on `nav` (0.49 KIT-6): a `shortLabel` that is another word
 *  than its `label` without `shortLabelIsAlias`. */
function useNavDevWarnings(nav: AppShellNavItem[]): void {
  useEffect(() => {
    if (!devWarnings()) return;
    for (const item of nav) {
      if (item.shortLabel === undefined || item.shortLabelIsAlias) continue;
      if (shortLabelNamesLabel(item.shortLabel, item.label)) continue;
      const from = item.shortLabelFrom ?? "normal";
      const where = from === "normal" ? "at every text size" : `from ${TEXT_SIZE_WORDS[from]} text up`;
      warnNavOnce(
        `shortLabel|${item.to}|${item.shortLabel}|${item.label}`,
        `[ui-kit] AppShell nav "${item.to}": shortLabel "${item.shortLabel}" does not start with ` +
          `"${item.label.trim().split(/\s+/)[0]}", the first word of its label "${item.label}". The phone bar ` +
          `shows it ${where}, so the page has another name there than in the sidebar and its title. ` +
          "Shorten the label instead, or pass shortLabelIsAlias: true if the other word is meant.",
      );
    }
  }, [nav]);
}

/**
 * Exported and `<div>`-shaped. This is the outermost element of every consuming app, so
 * there is nothing above it to hang an id, a landmark label or a `data-tour` anchor on —
 * and nothing a consumer can wrap it in either, since the root owns the `h-dvh` and
 * `overflow-hidden` the whole layout is built on (audit §api-design).
 */
export interface AppShellProps extends ComponentPropsWithoutRef<"div"> {
  /** Navigation entries — shared by the desktop sidebar and mobile bottom bar. */
  nav: AppShellNavItem[];
  /** The composed top bar (e.g. the shared TopBar with app-owned actions). */
  topBar: ReactNode;
  /** Main content — typically the router `<Outlet />`. */
  children: ReactNode;
  /**
   * What the content area shows while a page in `children` suspends — a lazy route's
   * chunk on its way (0.55). Given, the shell wraps `children` in `<Suspense
   * fallback={pageFallback}>` INSIDE `<main>`, so the top bar, the sidebar and the bottom
   * bar are there at once and only the content area waits. keksdose's boundary sat ABOVE
   * the shell until 2026-10-27, and every app load was one centred spinner where the whole
   * app would be (its `PageSuspense`); kastlan (`lazyPage`) and Kurvenschmiede (routes'
   * `Page`) each put one per route inside the `Outlet`. This is the one boundary, in one
   * place, for all three.
   *
   * Which outline fits which route stays the app's: the fallback renders under the
   * router, so it can read the path (keksdose's `PageSkeleton` draws the budget's tables
   * for `/budget`), and it is the app's to hold back for a frame or two (keksdose waits
   * 150 ms, so a chunk from the service worker's cache does not flash an outline).
   * `PageHeaderSkeleton` over a `TableSkeleton` is the kit's pieces for one,
   * `<LoadingState />` the plain one.
   *
   * Everything in `children` waits together, a banner above the `<Outlet />` included;
   * a boundary of the app's own inside it still catches first, so a per-route one keeps
   * working beside this. Left out, there is no boundary here and a suspending page goes on
   * to the app's own, as before. `null` is a boundary that shows nothing. Set it for the
   * shell's life: turning it on or off later mounts the page afresh.
   */
  pageFallback?: ReactNode;
  /** Desktop-only footer rendered below the content (hidden on mobile). */
  footer?: ReactNode;
  /** Extra sidebar content above the collapse toggle (e.g. a version link).
   *  Receives the collapsed state so it can render compact vs. full. */
  sidebarFooter?: (collapsed: boolean) => ReactNode;
  /** The sidebar's bottom area as data — a version link, the legal links — drawn full
   *  when expanded and as icon + tooltip when collapsed. Rendered above
   *  `sidebarFooter`, which stays for anything the data cannot describe. */
  sidebarFooterItems?: AppShellSidebarFooterItem[];
  /** The router link for `sidebarFooterItems`. Default: the provider's
   *  `linkComponent`, else react-router's `Link`. */
  renderLink?: KitLinkComponent;
  /** localStorage key for the persisted collapse state. */
  collapseStorageKey?: string;
  /** Default: `appShell.collapse` from the {@link UiKitProvider}, else English. */
  collapseLabel?: string;
  /** Default: `appShell.expand` from the {@link UiKitProvider}, else English. */
  expandLabel?: string;
  /** How an entry's `items` are revealed in the EXPANDED desktop sidebar.
   *
   *  - `"flyout"` (default) — a panel beside the sidebar on hover/focus. Compact: the
   *    sidebar stays one row per group however many pages a group holds.
   *  - `"inline"` — a disclosure under the entry, the pattern of MUI's nested List and
   *    most documentation sites. Every page is visible at once, and the group holding
   *    the current page opens on its own, so the reader can see where they are without
   *    hovering anything.
   *
   *  The icon-only (collapsed) sidebar always uses the flyout: an indented list has no
   *  room there. The mobile bottom bar ignores `items` in both modes. */
  subNav?: "flyout" | "inline";
  /** Accessible name of the inline disclosure button, given the group's label.
   *  Only used with `subNav="inline"`. Its expanded state is carried by
   *  `aria-expanded`, so one wording serves both directions. Default:
   *  `appShell.toggleGroup` from the {@link UiKitProvider}, else English. */
  toggleGroupLabel?: (groupLabel: string) => string;
  /** Below `md`: show the current group's `items` as a scrollable row above the
   *  bottom bar — the phone's counterpart of the sidebar's second level. Default true;
   *  `false` keeps the single bar, where a group entry only links to its own `to`. */
  mobileSubNav?: boolean;
  /**
   * How the phone sub-nav lays out a group with more pages than fit on one row.
   * `"wrap"`: every page in view, on as many rows as it takes — the bar grows.
   * `"scroll"`: one row that scrolls sideways, faded at a cut edge, with the current
   * page scrolled into view. A long group took four rows (~130px) of a 390px screen
   * above the bottom bar (showcase audit); scrolling gives that back at the price of
   * pages hidden past the edge, so it is the app's call, per shell.
   *
   * Unset (0.32.2, kastlan's 0.32.1 report): `"wrap"` at Normal and `"scroll"` at Large
   * and Extra large, where a wrapped group of eight pages took six or seven rows and
   * covered the page — the other half of what `mobileMaxItems` does for the bar.
   */
  mobileSubNavLayout?: "wrap" | "scroll";
  /**
   * Where the phone sub-nav sits (0.60).
   *
   * - `"bottom"` (default): directly above the bottom bar, in the bar's own box.
   *   `--app-nav-h` measures both rows, so whatever docks on the bar sits on the whole
   *   navigation.
   * - `"top"`: directly under the shell's top bar, `sticky` like the kit's `TopBar`
   *   itself, so it stays in view while the page scrolls. `--app-nav-h` then measures
   *   the bar alone, so `<main>`'s bottom padding shrinks and anything docked at
   *   `bottom: var(--app-nav-h)` sits right on the bar. The row takes its own height in
   *   the page's flow, as the top bar does, so the content starts below it rather than
   *   under it. Its measured height is published as `--app-subnav-h` (0.62; `0px` with
   *   no row at the top), on the shell and on `<html>` like `--app-nav-h`: an anchor's
   *   scroll margin adds it, `scroll-mt-[calc(4rem+var(--app-subnav-h,0px))]`, so a jump
   *   lands below the row rather than under it. The kit's own anchors (LegalSection,
   *   `?focus=`) do.
   *
   * kastlan's UX review (prod feedback #22) asked for `"top"`: at the bottom its one
   * `scroll` row (~43px at Normal text) and the bar (~56px) stacked into one block of
   * about 100px over the end of every page.
   *
   * The row sticks 3rem down: the kit's `TopBar` is `h-12`, the height the sidebar's
   * `md:top-12` already assumes. A top bar of another height leaves a gap or an overlap.
   * It sits under the shell's top bar, never under a page's title, which is the page's
   * own content. Both layouts work there, the faded cut edge and the current page
   * scrolled into view included. Without `mobileSubNav`, or on a page outside every
   * group, there is no row in either place.
   */
  mobileSubNavPlacement?: "bottom" | "top";
  /**
   * The most cells the phone bar holds, "More" included (0.49 KIT-6). When `nav` (after
   * `mobileHidden`) has more entries, the bar keeps `mobileMaxItems − 1` of them and a
   * last "More" cell opens a sheet with the rest, each group with its pages. Which
   * entries stay is the items' `mobilePriority`, else the list's order (so the app puts
   * its most used entries first, or orders by role: kastlan's manager and accountant see
   * different firsts).
   *
   * Default {@link DEFAULT_MOBILE_MAX_ITEMS}: 5 at Normal and Large, 4 at Extra large —
   * eight entries are four and "More". A number replaces the default at every size;
   * `{ xlarge: 5 }` replaces it at one size only. Never fewer than one entry beside More.
   */
  mobileMaxItems?: number | Partial<Record<TextSize, number>>;
  /** The More cell's words over the provider's `appShellMore`. */
  moreLabels?: Partial<AppShellMoreLabels>;
  /**
   * Lay the shell out inside its PARENT'S box instead of the viewport: `h-full` rather
   * than `h-dvh`, its own scroll container at every width, a bottom bar pinned to the
   * shell rather than the window, `--app-nav-h` published on the shell alone, and no
   * persisted collapse state unless `collapseStorageKey` is passed. For an app preview,
   * a device frame, a docs example.
   *
   * Implied for a shell rendered inside another AppShell, which is the case this
   * exists for: the inner one used to publish its own nav height on `<html>`, fight
   * the outer one over it, and remove it on unmount from under the outer app.
   */
  embedded?: boolean;
  /** The shell's root, where the rest of the props go (0.34, API-2, refactor audit
   *  2026-10) — merged with its own ref, which `--app-nav-h` is published on. */
  ref?: Ref<HTMLDivElement>;
}

/** True below an AppShell — how a nested shell knows it is one. */
const AppShellNesting = createContext(false);

/**
 * The bottom nav's own height, published as `--app-nav-h` so anything that has to sit
 * ON it can stop guessing.
 *
 * Keksdose live #314 is what this is for. Its rework — *"Stick it to the bottom
 * touching the bottom icon bar with budget, accounts, … Currently there is a small gap
 * which confuses"* — was a receipt footer pinned at `bottom-20`, because `<main>`
 * reserves `pb-20` for this nav and 20 looked like the nav's height. It is not: the
 * padding is generous CLEARANCE, and the nav is content-sized (icon + label + `py-2`,
 * about 56px), so the footer floated ~24px above the bar.
 *
 * Measured rather than named, because the height is not a constant anyone owns: it is
 * an icon, a translated label that can wrap or truncate, and whatever the platform does
 * with the safe-area inset. A hard-coded `bottom-14` would be the same guess one number
 * lower, and it would be wrong again the first time a label needed two lines.
 *
 * `0px` when the nav is not rendered — above `md` it is `display:none`, which observes
 * as a zero box — so a consumer can write `bottom-[var(--app-nav-h,0px)]` once and get
 * the right answer at both widths without a breakpoint of its own.
 *
 * The same, as `--app-subnav-h` (0.62), for the row of a group's pages stuck under the top
 * bar (`mobileSubNavPlacement="top"`): an anchor that jumped there (`scroll-mt-*`) landed
 * partly under the row, which covers the top of the page. `0px` while there is no row at
 * the top: placed at the bottom (where `--app-nav-h` measures it), on a page outside every
 * group, or from `md` up. `node` is the measured element, `null` while there is none.
 */
function useHeightVar(
  name: "--app-nav-h" | "--app-subnav-h",
  node: HTMLElement | null,
  shellRef: React.RefObject<HTMLElement | null>,
  embedded: boolean,
): void {
  // Re-run when the breakpoint flips. A ResizeObserver SKIPS an element that is not
  // being rendered, so the nav going `display:none` above `md` fires no callback and
  // would leave the last phone height published — a desktop footer would then sit 56px
  // off the bottom after a live resize. `useBreakpoint("md")` is the nav's own `md:hidden`
  // at the text size in force (0.32), so the two cannot disagree about where the
  // boundary is — at Extra large both move to 72rem.
  const isMdUp = useBreakpoint("md", false);
  useEffect(() => {
    const shell = shellRef.current;
    // Always on the shell's own root, so everything inside it — a nested shell's
    // content included — reads the nearest bar's height. On <html> as well only for
    // the OUTERMOST shell, for what it portals to <body> (a sheet docking on the bar).
    // The DOM check backs up the context for a shell mounted in a separate React root.
    const global = !embedded && !shell?.parentElement?.closest("[data-app-shell]");
    const targets = [shell, global ? document.documentElement : null].filter((el): el is HTMLElement => el !== null);
    // `getBoundingClientRect().height`, rounded DOWN — not `offsetHeight`, and not
    // ceil. Measured on the running app at 406x816: the bar is **55.5px** tall, and
    // both `offsetHeight` and `Math.ceil` answer 56. That is why live #314 round four
    // was *"No change. Still a pixel inbetween"* — the previous fix was arithmetically
    // a no-op on the very value it was meant to correct.
    //
    // 56 is the wrong side. A sticky element with `bottom: X` puts its bottom edge X
    // above the viewport bottom, and the bar's TOP edge is at its own height: so
    // X = 56 lands the footer at y=760.0 against a bar starting at y=760.5, i.e. half
    // a CSS pixel of page showing through — about 1.4 device pixels on his phone,
    // which is exactly the hairline in the screenshot.
    //
    // The two errors are not symmetric, and I had them backwards the first time.
    // Too SMALL tucks the sticky element under a bar that is opaque and painted above
    // it (`z-30` against `z-10`): invisible. Too LARGE opens the seam. So floor, and
    // consumers subtract a further pixel (see `invoice-line-totals.tsx`) for the case
    // where the height lands on a whole pixel and floor leaves no overlap at all.
    // The page row's floor is the same trade: a page element stuck under it at
    // `calc(3rem + var(--app-subnav-h))` tucks half a pixel under the opaque row (`z-[35]`)
    // rather than open a seam, and an anchor gains half a pixel of air.
    const publish = () => {
      const value = `${node ? Math.floor(node.getBoundingClientRect().height) : 0}px`;
      for (const el of targets) el.style.setProperty(name, value);
    };
    publish();
    // The observer is the refinement, not the mechanism: `publish()` above is already
    // right for a static nav, and jsdom has no ResizeObserver unless a test stubs one.
    // ONE cleanup for every branch, though — an early `return` on the no-observer path
    // left the variable behind on unmount, which a stale `bottom:` offset on whatever
    // rendered next would have inherited.
    const ro = node && typeof ResizeObserver !== "undefined" ? new ResizeObserver(publish) : null;
    if (ro && node) ro.observe(node);
    return () => {
      ro?.disconnect();
      for (const el of targets) el.style.removeProperty(name);
    };
    // `node`: the page row is keyed by its group, so a new group is a new element to
    // observe, and a page outside every group has none.
  }, [name, node, shellRef, embedded, isMdUp]);
}

/**
 * The responsive application shell: a top bar, a collapsible desktop sidebar
 * (icon-only when collapsed, with tooltips), a mobile bottom nav bar, the main
 * content area, and an optional desktop footer. Router-aware via react-router
 * `NavLink`; domain-free — nav items, brand, footer and the top bar's actions
 * are all supplied by the app.
 */
export function AppShell({
  nav,
  topBar,
  children,
  pageFallback,
  footer,
  sidebarFooter,
  sidebarFooterItems,
  renderLink,
  collapseStorageKey: collapseStorageKeyProp,
  collapseLabel,
  expandLabel,
  subNav = "flyout",
  mobileSubNav = true,
  mobileSubNavLayout: mobileSubNavLayoutProp,
  mobileSubNavPlacement = "bottom",
  mobileMaxItems,
  moreLabels,
  toggleGroupLabel,
  embedded: embeddedProp,
  className,
  ref,
  ...rest
}: AppShellProps) {
  const embedded = useContext(AppShellNesting) || !!embeddedProp;
  const { size: textSize } = useTextSize();
  const large = textSize !== "normal";
  const mobileSubNavLayout = mobileSubNavLayoutProp ?? (large ? "scroll" : "wrap");
  const subNavOnTop = mobileSubNavPlacement === "top";
  // The bottom bar's cells: every entry the phone does not reach another way, up to the
  // text size's limit, More included; the rest go under More (§10.7, KIT-6).
  const maxItems = mobileCells(mobileMaxItems, textSize);
  const { shown: barNav, hidden: moreNav } = pickMobileBar(
    nav.filter((item) => !item.mobileHidden),
    maxItems,
    (item) => item.mobilePriority,
  );
  useNavDevWarnings(nav);
  // An embedded shell sharing the default key would overwrite the outer app's sidebar
  // preference with its own — so it persists only when given a key of its own.
  const collapseStorageKey = collapseStorageKeyProp ?? (embedded ? null : "appLayout.sidebarCollapsed");
  // Publishes `--app-nav-h` for anything that has to sit on the bottom bar, and
  // `--app-subnav-h` for anything that has to clear the page row at the top. Elements in
  // state, not refs: the row comes and goes with the page's group, and each new one is
  // measured again.
  const [navBox, setNavBox] = useState<HTMLDivElement | null>(null);
  const [topRow, setTopRow] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  useHeightVar("--app-nav-h", navBox, rootRef, embedded);
  useHeightVar("--app-subnav-h", topRow, rootRef, embedded);

  return (
    // The caller's attributes go on the shell's own root, never on the `data-tour="nav"`
    // wrappers below — those are the kit's anchors for its own guided tour (#313/#322),
    // and a second element answering to the same selector is a tour that highlights the
    // wrong thing or nothing at all.
    <AppShellNesting.Provider value={true}>
      <div
        {...rest}
        ref={setRoot}
        data-app-shell=""
        className={cn(
          "relative flex flex-col",
          embedded
            ? // `contain: layout` makes this box the containing block for the `fixed`
              // bottom bar below, so it pins to the shell rather than to the window.
              "h-full min-h-0 overflow-hidden [contain:layout]"
            : "min-h-screen md:h-dvh md:overflow-hidden",
          className,
        )}
      >
        {/* §4: "the top bar keeps its essential icons" — its IconButtons stay icons at
            Large (their labels the names and tooltips) and a locked one keeps its reason
            in the tooltip: a bar 3rem tall has no room for words under every glyph. */}
        <CompactControls>{topBar}</CompactControls>
        {/* `mobileSubNavPlacement="top"`: the page row as the shell's next child, between
            the top bar and the content row, so it takes its height in the column's flow
            (the content starts under it, as under the bar) and sticks under the bar. */}
        {mobileSubNav && subNavOnTop && (
          <MobileSubNav nav={nav} layout={mobileSubNavLayout} placement="top" rowRef={setTopRow} />
        )}
        <div className="flex flex-1 min-h-0">
          <SideNav
            nav={nav}
            subNav={subNav}
            footerItems={sidebarFooterItems}
            footer={sidebarFooter}
            renderLink={renderLink}
            collapseStorageKey={collapseStorageKey}
            collapseLabel={collapseLabel}
            expandLabel={expandLabel}
            toggleGroupLabel={toggleGroupLabel}
            // Embedded, the row it sits in is already the shell's height; the sticky
            // offset is measured against the window's top bar, the kit's `h-12`.
            stickyTop={embedded ? false : "3rem"}
          />

          {/* Content column beside the sidebar. main grows to fill so the footer
              sits at the bottom — at the viewport edge when content is short,
              beside the sidebar rather than under it. */}
          <div className="flex flex-1 flex-col min-w-0 md:min-h-0">
            {/* `scrollbar-gutter: stable` reserves the scrollbar's track whether or
                not it is currently needed. Without it this element — the app's only
                scroll container from md up — narrows its own client box by the
                scrollbar width the moment a page's content outgrows it, and widens
                it again when the next page fits. Every centred `mx-auto` container
                inside then jumps sideways by half a scrollbar, and any fluid-width
                content changes width outright. Keksdose feedback #403 caught it as
                "slight width increase/decrease" when switching to the notifications
                settings section and back: that section is the only one tall enough
                to scroll. Platform-dependent, which is why it is easy to miss —
                overlay scrollbars (macOS, most Linux builds) take no layout space,
                classic ones (Windows) take ~15px.

                `both-edges`, not the bare `stable`: a one-sided reservation keeps the
                width stable but moves the middle. On a page short enough not to
                scroll, nothing is painted into the reserved track, so every centred
                `mx-auto` container sits half a scrollbar left of the optical centre
                and every full-bleed child stops ~15px short on the right. Keksdose
                feedback #491 (/settings#data) and #498 (/budgets) both reported it as
                "the left boundary looks smaller / cut off compared to the right" on
                the one element per page whose frame is a saturated colour — the rose
                destructive-action cards. Reserving the track on both edges keeps the
                content centred whether or not the scrollbar is showing. */}
            {/* `relative` makes <main> the containing block for everything absolutely
                positioned inside it. Tailwind's `sr-only` is `position:absolute`; with no
                positioned ancestor it resolves against the INITIAL containing block, is
                laid out at its offset from the top of the DOCUMENT, and grows
                `<html>`'s scroll height past the viewport — a second scrollbar beside this
                one that scrolls into empty space. Guarding it per component (see
                sr-only-containment.test) could never be complete: any page's own
                `sr-only` span re-opened it. Here it is closed for every child at once. */}
            {/* Below `md` the bottom room is the nav plus the larger of 1.5rem and what the
                floating launchers take above it (`--app-float-clearance`, published by
                every kit FAB, FloatingPanel and FloatingActionGroup while mounted — keksdose
                dev#612: the last row ended under the help launcher). From `md` up, where
                there is no nav, the launchers' room alone (0.49 KIT-11): the last row
                scrolls clear of a corner button there too. */}
            <main
              className={cn(
                "relative flex-1 max-w-full overflow-x-clip pb-[calc(var(--app-nav-h,4rem)+max(1.5rem,var(--app-float-clearance,0px)))] md:pb-[var(--app-float-clearance,0px)] md:min-h-0 md:overflow-y-auto md:[scrollbar-gutter:stable_both-edges]",
                // The list page's fill (0.40, docs/page-layout-harmonization.md §1.3): while
                // a `fillHeight` DataTable is inside, a flex column — a banner above the
                // page keeps its own height and the page (a `FillHeight`) takes the rest,
                // so `<main>` no longer overflows by the banner. Its children do not shrink
                // (a banner of a fixed height or `overflow-hidden` would): the page grows
                // into the rest from a zero basis, and a window too short for the page's
                // floor scrolls `<main>`. Every other page lays out as before. Below `md`
                // the document scrolls and nothing fills.
                // The children's `shrink-0` carries no `:has`: `flex-shrink` does nothing
                // outside a flex container, and a `:has(…) > *` rule cost a style recalc of
                // the whole page on every DOM insertion under it (17–45 ms per scrolled step
                // of a `virtualize` table, 0.48.2). `[&&>*]` doubles the class, so it stays
                // as specific as FillHeight's `has-[…]:flex-1` (whose `flex: 1` would set
                // shrink 1) and, emitted after it, still wins.
                "md:has-[[data-fill-height]]:flex md:has-[[data-fill-height]]:flex-col md:[&&>*]:shrink-0",
                // Embedded there is no document scroll to lean on below `md` either.
                embedded && "min-h-0 overflow-y-auto",
              )}
            >
              {/* `undefined` and not `null` decides it: `null` is a boundary with an empty
                  fallback, and "no prop" must stay what it was before 0.55 — no boundary,
                  the suspension going on to the app's own. The boundary adds no element,
                  so `<main>`'s rules above still see the page as its child. */}
              {pageFallback === undefined ? children : <Suspense fallback={pageFallback}>{children}</Suspense>}
            </main>
            {footer}
          </div>
        </div>

        {/* The phone navigation: the group bar, and above it — when the current page
            belongs to a group with pages of its own — the row of those pages. The pair
            is the phone's version of the sidebar's two levels; without the upper row a
            group's `items` were simply unreachable below `md`. ONE measured box, so
            `--app-nav-h` covers both rows and whatever docks on the bar sits on the
            whole of it. With the row at the top (`mobileSubNavPlacement`), the box holds
            the bar alone and measures that. */}
        <div ref={setNavBox} className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-subtle bg-surface">
          {mobileSubNav && !subNavOnTop && <MobileSubNav nav={nav} layout={mobileSubNavLayout} placement="bottom" />}
          <nav
            data-tour="nav"
            className="grid"
            style={{ gridTemplateColumns: `repeat(${barNav.length + (moreNav.length ? 1 : 0)}, minmax(0, 1fr))` }}
          >
            {barNav.map((item) =>
              item.items?.length ? (
                <MobileGroupCell key={item.to} item={item} labels={moreLabels} />
              ) : (
                <MobileNavItem key={item.to} item={item} />
              ),
            )}
            {moreNav.length > 0 && <MobileMoreCell hidden={moreNav} labels={moreLabels} />}
          </nav>
        </div>
      </div>
    </AppShellNesting.Provider>
  );
}

/**
 * A bar cell's look, shared by the entries and the More cell. The active page needs a
 * clear marker, not just a subtle text shade (feedback #327): brand-accent icon + label,
 * bolder weight, and a top accent bar spanning the cell so it reads at a glance.
 */
const mobileCellClass = (active: boolean) =>
  cn(
    // `h-full`: the grid row stretches every cell to the tallest one's height, so a
    // label on two lines never leaves its neighbours a different shape.
    "relative flex h-full w-full flex-col items-center justify-start py-2 text-caption gap-0.5 transition-colors",
    "before:absolute before:content-[''] before:inset-x-4 before:top-0 before:h-0.5 before:rounded-full before:transition-colors",
    active ? "font-semibold text-brand before:bg-brand" : "text-muted before:bg-transparent",
  );

/**
 * A bar cell's label (0.32, §10.7): up to TWO lines, never an ellipsis on one. At Large
 * a cell is a fifth of a phone holding type a quarter bigger, and one line truncated
 * "Transactions" to "Trans…" in every app (Kurvenschmiede). Two lines and then a clamp,
 * centred, a long word broken (and hyphenated where the page's `lang` allows) rather
 * than overflowing into the next cell. `shortLabel` still wins where the app has one.
 *
 * `data-truncate-ok` (text size §10.17, round 0.34 T1): the clamp is that decision, not
 * an accident — the size sweep finds "Sowing calen…" in a 65 px cell at 360 px / Extra
 * large, and a third line would make every cell of the bar taller for one long word.
 * The whole label stays the link's accessible name; an app with a long one gives the bar
 * a `shortLabel`.
 */
function MobileCellLabel({ children }: { children: ReactNode }) {
  return (
    <span
      data-truncate-ok=""
      className="line-clamp-2 max-w-full break-words px-0.5 text-center leading-tight hyphens-auto"
    >
      {children}
    </span>
  );
}

/** One cell of the phone's group bar. Marked while the group's own page OR any of its
 *  pages is current — NavLink alone only knows its own `to`, which left the bar with
 *  nothing marked on every sub-page (the same defect the sidebar had). */
function MobileNavItem({ item }: { item: AppShellNavItem }) {
  const subActive = useSubItemActive(item);
  const label = useCellLabel(item);
  return (
    <NavTargetLink
      entry={item}
      data-tour={item.dataTour}
      className={({ isActive }) => mobileCellClass(isActive || subActive)}
    >
      <span className="relative">
        <item.icon className="size-5" />
      </span>
      <MobileCellLabel>{label}</MobileCellLabel>
    </NavTargetLink>
  );
}

/** The bar cell's label: `shortLabel` from its text size up (0.48), else `label`. */
function useCellLabel(item: AppShellNavItem): string {
  const { size } = useTextSize();
  return item.shortLabel !== undefined &&
    TEXT_SIZES.indexOf(size) >= TEXT_SIZES.indexOf(item.shortLabelFrom ?? "normal")
    ? item.shortLabel
    : item.label;
}

/** A link in one of the phone's sheets — an entry (`level="entry"`) or a page under one. */
function SheetLink({
  entry,
  icon: Icon,
  label,
  count,
  onClick,
  level,
}: {
  entry: NavTarget;
  icon: LucideIcon;
  label: string;
  count?: number | null;
  onClick: () => void;
  level: "entry" | "page";
}) {
  return (
    <NavTargetLink
      entry={entry}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          level === "entry"
            ? "flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm transition-colors"
            : "flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-1.5 text-sm transition-colors",
          isActive
            ? "bg-inverse text-inverse"
            : level === "entry"
              ? "text-primary hover:bg-hover"
              : "text-secondary hover:bg-hover",
        )
      }
    >
      <Icon aria-hidden className={level === "entry" ? "size-5 shrink-0" : "size-4 shrink-0 opacity-70"} />
      <span className="min-w-0 break-words leading-snug">{label}</span>
      {typeof count === "number" && Number.isFinite(count) && (
        <>
          {" "}
          <span data-nav-count="" className="ms-auto shrink-0 ps-1 text-caption tabular-nums opacity-70">
            {count}
          </span>
        </>
      )}
    </NavTargetLink>
  );
}

/**
 * A bar cell for an entry with pages (0.49 KIT-6): on a phone the entry opens a sheet of
 * its pages instead of linking to its own `to` — a tap on "Reports" used to land on the
 * overview with the pages one more step away, in the row above the bar, which only
 * appears once you are in the group. The sheet lists the entry's own page first, as
 * "Overview", when none of the pages is that page. Marked while the entry's page or one
 * of its pages is current, as the link was.
 *
 * Tours find the entry by `a[href]` or its `dataTour`, as on the More cell: an inert,
 * pointer-transparent anchor over the button carries them (see {@link MobileMoreCell}).
 */
function MobileGroupCell({
  item,
  labels: labelsProp,
}: {
  item: AppShellNavItem;
  labels?: LabelOverride<AppShellMoreLabels>;
}) {
  const labels: AppShellMoreLabels = useKitLabels("appShellMore", DEFAULT_APP_SHELL_MORE_LABELS, labelsProp);
  const location = useNavLocation();
  const [open, setOpen] = useState(false);
  const label = useCellLabel(item);
  const active = entryIsCurrent(item, location);
  const close = () => setOpen(false);
  const pages = item.items ?? [];
  const ownPageListed = pages.some((sub) => sub.to === item.to);
  return (
    <div data-slot="app-shell-group" className="relative min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        // The cell may show a shortLabel; the button's name is the entry's.
        aria-label={label === item.label ? undefined : item.label}
        onClick={() => setOpen(true)}
        className={mobileCellClass(active)}
      >
        <span className="relative">
          <item.icon aria-hidden className="size-5" />
        </span>
        <MobileCellLabel>{label}</MobileCellLabel>
      </button>
      <TourAnchor to={item.to} dataTour={item.dataTour} />
      {pages
        .filter((sub) => sub.to !== item.to)
        .map((sub) => (
          <TourAnchor key={sub.to} to={sub.to} />
        ))}
      <DialogFrame open={open} onClose={close} title={item.label} closeButton bodyClassName="space-y-1">
        <ul className="space-y-1">
          {!ownPageListed && (
            <li>
              <SheetLink entry={item} icon={item.icon} label={labels.overview} onClick={close} level="entry" />
            </li>
          )}
          {pages.map((sub) => (
            <li key={sub.to}>
              <SheetLink
                entry={sub}
                icon={sub.icon}
                label={sub.label}
                count={sub.count}
                onClick={close}
                level="entry"
              />
            </li>
          ))}
        </ul>
      </DialogFrame>
    </div>
  );
}

/** Whether the current route is `item`'s page or one of its pages. */
function entryIsCurrent(item: AppShellNavItem, location: NavLocation): boolean {
  return navTargetMatches(item, location) || !!item.items?.some((sub) => navTargetMatches(sub, location));
}

/** A hidden entry's link, resolved as the router would write it (basename included). */
function TourAnchor({ to, dataTour }: { to: string; dataTour?: string }) {
  const href = useHref(to);
  return (
    // eslint-disable-next-line jsx-a11y/anchor-has-content -- a tour anchor, aria-hidden and inert; the More button under it is the control (see MobileMoreCell)
    <a
      href={href}
      data-tour={dataTour}
      // Not a control: no name, no tab stop, no pointer — the More button under it
      // takes the tap. It exists only to be FOUND (see MobileMoreCell).
      aria-hidden
      tabIndex={-1}
      className="pointer-events-none absolute inset-0"
    />
  );
}

/**
 * The bar's "More" cell (0.32, docs/text-size-harmonization.md §4, §10.7): the entries
 * past `mobileMaxItems`, in a sheet — each entry as a link, and under a group its pages,
 * since a group the bar no longer shows has no sub-row to reach them by either. Marked
 * active while the current page is one of them, as the cell it replaced would be.
 *
 * **Tour anchors.** A guided tour finds a nav entry by `[data-tour="nav"] a[href="/x"]`
 * (keksdose's tours) or by the entry's own `dataTour`. An entry under More has no link
 * in the bar, and the sidebar's copy is `display:none` on a phone, so such a step would
 * spotlight nothing. So the More cell carries the hidden entries' links — one `<a>` per
 * entry and per page of a hidden group, with the entry's `href` and `dataTour` — laid
 * over the cell (`absolute inset-0`): both selectors resolve to a visible box, and that
 * box is the More cell, which is where the reader has to go next. They are
 * `aria-hidden`, out of the tab order and pointer-transparent, so neither a screen
 * reader nor a tap ever meets them; the button under them is the one control.
 */
function MobileMoreCell({
  hidden,
  labels: labelsProp,
}: {
  hidden: AppShellNavItem[];
  labels?: LabelOverride<AppShellMoreLabels>;
}) {
  const labels: AppShellMoreLabels = useKitLabels("appShellMore", DEFAULT_APP_SHELL_MORE_LABELS, labelsProp);
  const location = useNavLocation();
  const [open, setOpen] = useState(false);
  const active = hidden.some((item) => entryIsCurrent(item, location));
  const close = () => setOpen(false);
  return (
    <div data-slot="app-shell-more" className="relative min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={mobileCellClass(active)}
      >
        <span className="relative">
          <MoreHorizontal aria-hidden className="size-5" />
        </span>
        <MobileCellLabel>{labels.more}</MobileCellLabel>
      </button>
      {hidden.flatMap((item) => [
        <TourAnchor key={item.to} to={item.to} dataTour={item.dataTour} />,
        ...(item.items ?? []).map((sub) => <TourAnchor key={`${item.to} ${sub.to}`} to={sub.to} />),
      ])}
      <DialogFrame open={open} onClose={close} title={labels.moreTitle} closeButton bodyClassName="space-y-1">
        <ul className="space-y-1">
          {hidden.map((item) => (
            <li key={item.to}>
              <SheetLink
                entry={item}
                icon={item.icon}
                label={item.label}
                count={item.count}
                onClick={close}
                level="entry"
              />
              {!!item.items?.length && (
                <ul aria-label={item.label} className="ms-[1.3rem] mt-0.5 space-y-0.5 border-s border-subtle ps-2">
                  {item.items.map((sub) => (
                    <li key={sub.to}>
                      <SheetLink
                        entry={sub}
                        icon={sub.icon}
                        label={sub.label}
                        count={sub.count}
                        onClick={close}
                        level="page"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </DialogFrame>
    </div>
  );
}

/**
 * The upper row of the phone navigation: the pages of the group the reader is in, as
 * a sideways-scrolling row of pills. Rendered only while such a group is current —
 * on a page outside every group the bar stays one row, rather than showing an empty
 * shelf or guessing a group.
 *
 * It slides in over 200ms (fade only under reduced motion): up out of the bottom bar,
 * or down out of the top bar at `placement="top"`. Its layout is the shell's
 * `mobileSubNavLayout`, the same in both places.
 *
 * At the bottom it is a plain block in the bar's fixed box. At the top it is its own
 * sticky box, so it carries what that box carried: `md:hidden`, the surface, a layer.
 * The layer is `z-[35]`, between the two the chrome already uses. Under the top bar's
 * `z-40`: the top bar's menus hang inside that layer (HoverMenu's `absolute top-full`),
 * and a row level with it, later in the document, would paint over them. Over `z-30`:
 * the bottom box is `z-30` too and beats a page's own `z-30` sticky element (keksdose's
 * open transaction editor, the reason the top bar is `z-40`) by coming after it in the
 * document. At the top the row comes BEFORE the page, so `z-30` would lose that tie and
 * the editor would scroll over the row.
 */
function MobileSubNav({
  nav,
  layout,
  placement,
  rowRef,
}: {
  nav: AppShellNavItem[];
  layout: "wrap" | "scroll";
  placement: "bottom" | "top";
  /** The row's element, for `--app-subnav-h`: at the top only. */
  rowRef?: (node: HTMLElement | null) => void;
}) {
  const location = useNavLocation();
  const scroll = layout === "scroll";
  const listRef = useRef<HTMLUListElement>(null);
  const fade = useStripFade(listRef);
  // The current page into view — the row only, never the page.
  useLayoutEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (scroll && list && current) scrollIntoStrip(list, current);
  }, [scroll, location]);
  const group = nav.find((item) => !!item.items?.length && entryIsCurrent(item, location));

  if (!group) return null;
  return (
    <nav
      ref={rowRef}
      aria-label={group.label}
      // Keyed by group so switching groups replays the entrance.
      key={group.to}
      data-slot="app-shell-subnav"
      // tokens.css turns the entrance round on `top`.
      data-placement={placement}
      className={cn(
        "animate-subnav border-b border-subtle",
        placement === "top" && "md:hidden sticky top-12 z-[35] bg-surface",
      )}
    >
      <ul
        ref={listRef}
        // `wrap` (default) takes as many rows as the group needs: a sideways row hides
        // pages past the edge, and every page of the group in view is the point of the
        // row. The bar grows with it — `--app-nav-h` measures it. `scroll` is the app's
        // opt-in trade: one row, the cut edge faded (see mobileSubNavLayout).
        className={cn(
          "flex gap-1.5 px-3 py-2",
          scroll ? "overflow-x-auto overscroll-x-contain [scrollbar-width:none]" : "flex-wrap",
        )}
        data-overflow={scroll ? fade.overflow : undefined}
        style={scroll && fade.mask ? { maskImage: fade.mask, WebkitMaskImage: fade.mask } : undefined}
      >
        {group.items!.map((sub) => (
          <li key={sub.to} className="shrink-0">
            <NavTargetLink
              entry={sub}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
                  isActive
                    ? "border-brand bg-brand font-medium text-brand-contrast"
                    : "border-subtle text-secondary hover:bg-hover",
                )
              }
            >
              <sub.icon className="size-3.5 shrink-0" aria-hidden />
              {sub.label}
            </NavTargetLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
