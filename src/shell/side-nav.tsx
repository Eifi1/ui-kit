import { cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, CSSProperties, KeyboardEvent, ReactElement, ReactNode, Ref } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "../lib/cn";
import { dirOf, type Direction } from "../lib/direction";
import { readStored, writeStored } from "../lib/safe-storage";
import { registerDeviceSetting } from "../lib/device-settings";
import { Tooltip } from "../components/tooltip";
import { externalRel, pickLinkRenderer } from "../components/text-link";
import { useAnchoredRect } from "../hooks/use-anchored-rect";
import { anchoredInline } from "../hooks/use-anchored-panel";
import { useDismissLayer } from "../hooks/use-dismiss";
import { useTextSize } from "../theme/text-size";
import { DEFAULT_APP_SHELL_LABELS, useKitLabels, useKitLink } from "../i18n/kit-labels";
import type { KitLinkComponent, KitLinkProps } from "../i18n/kit-labels";
import type { AppShellNavItem, AppShellSidebarFooterItem } from "./app-shell";
import { NavTargetLink, navTargetMatches, useNavLocation, useSubItemActive } from "./nav-match";

/** The width from which a {@link SideNav} shows (and a {@link NavDrawer} gives way to it):
 *  the kit's `md:` or `lg:`, which follow the text size (tokens.css). */
export type SideNavFrom = "md" | "lg";

/** Each `from`'s classes, spelled out whole so Tailwind finds them. */
const FROM_CLASSES: Record<
  SideNavFrom,
  { shown: string; sticky: string; stretch: string; wide: string; narrow: string }
> = {
  md: {
    shown: "hidden md:flex md:flex-col",
    sticky: "md:sticky md:self-start md:top-[var(--side-nav-top)] md:h-[calc(100dvh-var(--side-nav-top))]",
    stretch: "md:self-stretch",
    wide: "md:w-60",
    narrow: "md:w-14",
  },
  lg: {
    shown: "hidden lg:flex lg:flex-col",
    sticky: "lg:sticky lg:self-start lg:top-[var(--side-nav-top)] lg:h-[calc(100dvh-var(--side-nav-top))]",
    stretch: "lg:self-stretch",
    wide: "lg:w-60",
    narrow: "lg:w-14",
  },
};

export interface SideNavProps extends Omit<ComponentPropsWithoutRef<"aside">, "children"> {
  /** The entries — the same list an {@link AppShell} takes. */
  nav: AppShellNavItem[];
  /** How a group's `items` show in the expanded sidebar: `"flyout"` (default) or
   *  `"inline"` — see {@link AppShellProps.subNav}. Icon-only, it is always the flyout. */
  subNav?: "flyout" | "inline";
  /** The bottom area as data: a version link, the legal links, "Random exhibit". */
  footerItems?: AppShellSidebarFooterItem[];
  /** Anything else at the bottom, above the collapse toggle; given the collapsed state. */
  footer?: (collapsed: boolean) => ReactNode;
  /** The router link for `footerItems`. Default: the provider's `linkComponent`, else
   *  react-router's `Link`. */
  renderLink?: KitLinkComponent;
  /**
   * Where the collapsed state is kept on this device (`"1"` / `"0"`), or `null` to keep
   * it for the page's life only. A key the app names is a key the app lists on its
   * privacy page; "Reset this device's settings" unfolds the sidebar and writes `"0"`.
   */
  collapseStorageKey: string | null;
  /** Default: `appShell.collapse` from the {@link UiKitProvider}, else English. */
  collapseLabel?: string;
  /** Default: `appShell.expand` from the {@link UiKitProvider}, else English. */
  expandLabel?: string;
  /** The inline disclosure's name, given the group's label. Default:
   *  `appShell.toggleGroup` from the {@link UiKitProvider}, else English. */
  toggleGroupLabel?: (groupLabel: string) => string;
  /** From which width the sidebar shows; below it, it is `display: none` (a
   *  {@link NavDrawer} is the narrow screen's way to the same list). Default `"md"`. */
  from?: SideNavFrom;
  /**
   * How far below the window's top the sidebar sticks — the height of the header above
   * it, as any CSS length: `"3.5rem"`, `"var(--site-header-h, 3.5rem)"` for a header
   * that grows with the text size. It is then that much shorter than the screen and
   * scrolls its own entries, while the window scrolls the page. Default `"3rem"`, the
   * kit's `TopBar`.
   *
   * `false`: not sticky — the sidebar stretches to the height of the row it sits in (an
   * {@link AppShell} with its own scroll container, `embedded`).
   */
  stickyTop?: string | false;
  ref?: Ref<HTMLElement>;
}

/**
 * The sidebar of an {@link AppShell}, on its own (0.70, Staunlabor): for an app whose page
 * scrolls the window and whose header is its own, which the shell's scroll container, its
 * `h-12` top bar and its phone bar do not fit.
 *
 * The entries are {@link AppShellNavItem}s — icon, label, an optional `count`, and a
 * group's `items` as a flyout or (`subNav="inline"`) a list that opens while the reader is
 * in the group. A toggle at the bottom collapses it to a column of icons with their names
 * in tooltips; that state is kept under `collapseStorageKey`. At Large and Extra large it
 * never collapses: a glyph with its name in a tooltip is what a reader who asked for
 * bigger type cannot use, so the toggle goes while it could do nothing.
 *
 * Below `from` it is not there at all; put a {@link NavDrawerButton} in the header and a
 * {@link NavDrawer} with the same `nav` beside it for those widths.
 */
export function SideNav({
  nav,
  subNav = "flyout",
  footerItems,
  footer,
  renderLink,
  collapseStorageKey,
  collapseLabel,
  expandLabel,
  toggleGroupLabel,
  from = "md",
  stickyTop = "3rem",
  className,
  style,
  ref,
  ...rest
}: SideNavProps) {
  const { size: textSize } = useTextSize();
  const large = textSize !== "normal";
  const labels = useKitLabels("appShell", DEFAULT_APP_SHELL_LABELS, {
    collapse: collapseLabel,
    expand: expandLabel,
    toggleGroup: toggleGroupLabel,
  });
  // Through the guarded helpers, not `window.localStorage` directly. The read runs
  // inside a `useState` initialiser — i.e. during render of the top-level shell — and
  // `localStorage` THROWS where site data is blocked (Safari private browsing, a
  // partitioned webview). Unguarded, that was not a lost sidebar preference: nothing
  // in the application mounted at all.
  const [collapsed, setCollapsed] = useState(
    () => collapseStorageKey !== null && readStored(collapseStorageKey) === "1",
  );
  // The inline sidebar is an ACCORDION: one group open at a time, keyed by its `to`.
  // Held here rather than per group so opening one can close the other — two lists
  // open at once pushed every entry below them off a laptop screen.
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  useEffect(() => {
    if (collapseStorageKey !== null) writeStored(collapseStorageKey, collapsed ? "1" : "0");
  }, [collapsed, collapseStorageKey]);
  // Reset this device's settings (docs/settings-harmonization.md §11.4): the sidebar
  // unfolds, live, and the effect above writes "0". A sidebar without a key stores
  // nothing and joins nothing.
  useEffect(() => {
    if (collapseStorageKey === null) return;
    return registerDeviceSetting({ key: collapseStorageKey, kind: "view", reset: () => setCollapsed(false) });
  }, [collapseStorageKey]);
  // §4: at Large and Extra large the sidebar never collapses to icons only — a glyph
  // with its name in a tooltip is the very thing a reader who asked for bigger type
  // cannot use. The persisted preference is left alone, so Normal gets it back, and the
  // toggle goes while it could not do anything.
  const iconOnly = collapsed && !large;
  const at = FROM_CLASSES[from];

  return (
    <aside
      {...rest}
      ref={ref}
      data-side-nav=""
      className={cn(
        // `border-e`: the sidebar sits at the START, which is the right in RTL.
        "border-e border-subtle bg-surface transition-[width] duration-200 ease-out overflow-hidden",
        at.shown,
        stickyTop === false ? at.stretch : at.sticky,
        iconOnly ? at.narrow : at.wide,
        className,
      )}
      style={stickyTop === false ? style : ({ ...style, "--side-nav-top": stickyTop } as CSSProperties)}
    >
      {/* The `<nav>` is flex-1 so it fills the sidebar's height (with empty
          space below the items); the data-tour marker goes on the INNER,
          fit-content wrapper so the guided-tour spotlight hugs the actual nav
          items instead of the whole tall column (feedback #322). The marker
          also tags the mobile bottom bar; the tour targets `[data-tour="nav"]`
          and resolves to whichever is visible (#313). */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto overflow-x-hidden">
        <div data-tour="nav" className="space-y-1">
          <NavEntries
            nav={nav}
            collapsed={iconOnly}
            inline={subNav === "inline"}
            toggleGroupLabel={labels.toggleGroup}
            openGroup={openGroup}
            setOpenGroup={setOpenGroup}
          />
        </div>
      </nav>
      {!!footerItems?.length && <SidebarFooterItems items={footerItems} collapsed={iconOnly} renderLink={renderLink} />}
      {footer?.(iconOnly)}
      {/* No toggle at Large: the sidebar cannot collapse there (see `iconOnly`). */}
      {!large && (
        <div className="border-t border-subtle p-2">
          {collapsed ? (
            <Tooltip label={labels.expand} side="end" portal className="block">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label={labels.expand}
                className="flex w-full items-center justify-center min-h-9 rounded-control text-muted hover:bg-hover hover:text-secondary"
              >
                <PanelLeftOpen className="size-4 shrink-0 rtl:-scale-x-100" />
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label={labels.collapse}
              className="flex w-full items-center gap-3 min-h-9 px-3 py-2 rounded-control text-sm text-muted hover:bg-hover hover:text-secondary"
            >
              <PanelLeftClose className="size-4 shrink-0 rtl:-scale-x-100" />
              {/* Never drawn at Large (the toggle is not), so the class matters at
                  Normal only — the kit's one name for it all the same (round 0.34 T1). */}
              <span className="truncate-until-large">{labels.collapse}</span>
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

/**
 * The entries of a sidebar or a drawer, one {@link SidebarNavItem} each. Exported to the
 * shell's own files only (NavDrawer): the public pieces are SideNav and NavDrawer.
 */
export function NavEntries({
  nav,
  collapsed,
  inline,
  toggleGroupLabel,
  openGroup,
  setOpenGroup,
  onNavigate,
  allOpen = false,
}: {
  nav: AppShellNavItem[];
  collapsed: boolean;
  inline: boolean;
  toggleGroupLabel: (groupLabel: string) => string;
  openGroup: string | null;
  setOpenGroup: (to: string | null) => void;
  /** Called when one of the links is followed (the drawer closes on it). */
  onNavigate?: () => void;
  /** Every group's pages listed, with no toggle (the drawer's `groups="open"`). */
  allOpen?: boolean;
}) {
  return (
    <>
      {nav.map((item) => (
        <SidebarNavItem
          key={item.to}
          item={item}
          collapsed={collapsed}
          inline={inline}
          toggleGroupLabel={toggleGroupLabel}
          openGroup={openGroup}
          setOpenGroup={setOpenGroup}
          onNavigate={onNavigate}
          allOpen={allOpen}
        />
      ))}
    </>
  );
}

/** An entry's count as drawn after its label: nothing for none, else the number. */
function countText(count: number | null | undefined): string | null {
  return typeof count === "number" && Number.isFinite(count) ? String(count) : null;
}

/** The count after a label in the expanded sidebar, the drawer and the flyout: small and
 *  quiet, in the link's own colour so it reads on the current page's inverse fill too. */
function NavCount({ count }: { count: number | null | undefined }) {
  const text = countText(count);
  if (text === null) return null;
  // The space keeps the link's name "Light 12", not "Light12": a flex row draws no
  // whitespace between its items, but the name is computed from the text.
  return (
    <>
      {" "}
      <span data-nav-count="" className="ms-auto shrink-0 ps-1 text-caption tabular-nums opacity-70">
        {text}
      </span>
    </>
  );
}

/** A label with its count, for a tooltip or a name where the count cannot be drawn. */
function withCount(label: string, count: number | null | undefined): string {
  const text = countText(count);
  return text === null ? label : `${label} (${text})`;
}

const routerLink: KitLinkComponent = ({ href, ...p }) => <Link to={href} {...p} />;
const plainLink: KitLinkComponent = ({ children, ...p }) => <a {...p}>{children}</a>;

const FOOTER_ICON_LINK =
  "flex min-h-8 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-secondary";

/** A footer link's count as drawn: nothing for none, "99+" past 99. */
function footerBadgeText(badge: number | null | undefined): string | null {
  if (typeof badge !== "number" || !(badge > 0)) return null;
  return badge > 99 ? "99+" : String(Math.floor(badge));
}

/** The count's pill — the solid "count" look of `Chip` (warning, the pending count's
 *  tone, as `FloatingActionGroup`'s badge), sized for the footer's small text. */
const FOOTER_BADGE =
  "inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-warning px-1 text-micro font-semibold leading-4 tabular-nums text-warning-contrast";

/** Calls the link renderer as a component, so a router link's hooks are its own. */
function RenderedLink({ render, ...props }: KitLinkProps & { render: KitLinkComponent }) {
  return render(props);
}

/** The sidebar's bottom area, from {@link AppShellSidebarFooterItem}s. Exported to the
 *  shell's own files only (NavDrawer). */
export function SidebarFooterItems({
  items,
  collapsed,
  renderLink,
  onNavigate,
}: {
  items: AppShellSidebarFooterItem[];
  collapsed: boolean;
  renderLink?: KitLinkComponent;
  /** Called when an in-app link is followed (the drawer closes on it). */
  onNavigate?: () => void;
}) {
  const kitLink = useKitLink();
  const linkTo = (
    to: string,
    external: boolean | undefined,
    referrer: boolean | undefined,
    { children, ...props }: Omit<KitLinkProps, "href">,
  ) => {
    // The kit's one link rule (`pickLinkRenderer`): an external `to` or an in-page
    // `#anchor` is a plain `<a>` even without `external`; only `external` opens a tab.
    const InApp = pickLinkRenderer(renderLink, kitLink ?? routerLink, to) ?? plainLink;
    return external ? (
      <a href={to} target="_blank" rel={externalRel(referrer)} {...props}>
        {children}
      </a>
    ) : (
      <RenderedLink render={InApp} href={to} onClick={onNavigate} {...props}>
        {children}
      </RenderedLink>
    );
  };

  return (
    <div data-slot="sidebar-footer-items" className={cn("px-2 py-1", collapsed ? "space-y-1" : "space-y-1.5")}>
      {items.map((item) => {
        if (collapsed) {
          const to = item.kind === "links" ? (item.to ?? item.links[0]?.to) : item.to;
          if (!to) return null;
          const target = item.kind === "links" ? item.links.find((l) => l.to === to) : item;
          const external = target?.external;
          const referrer = target?.referrer;
          const count = item.kind === "links" ? null : footerBadgeText(item.badge);
          const spoken = count === null || item.kind === "links" ? null : (item.badgeLabel ?? count);
          return (
            <Tooltip key={item.key} label={item.label} side="end" portal className="block">
              {linkTo(to, external, referrer, {
                "aria-label": spoken === null ? item.label : `${item.label}, ${spoken}`,
                className: cn(FOOTER_ICON_LINK, count !== null && "relative"),
                children: (
                  <>
                    <item.icon className="size-4" aria-hidden />
                    {count !== null && (
                      <span aria-hidden data-badge="" className={cn(FOOTER_BADGE, "absolute -top-0.5 end-0.5")}>
                        {count}
                      </span>
                    )}
                  </>
                ),
              })}
            </Tooltip>
          );
        }
        if (item.kind === "links") {
          return (
            <nav
              key={item.key}
              aria-label={item.label}
              className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-caption text-muted"
            >
              {item.links.map((l) => (
                <span key={l.to}>
                  {linkTo(l.to, l.external, l.referrer, {
                    className: "rounded-sm hover:text-secondary hover:underline",
                    children: l.label,
                  })}
                </span>
              ))}
            </nav>
          );
        }
        const count = footerBadgeText(item.badge);
        const link = linkTo(item.to, item.external, item.referrer, {
          className: cn(FOOTER_ICON_LINK, "gap-1.5 text-xs font-medium"),
          children: (
            <>
              <item.icon className="size-3.5 shrink-0" aria-hidden />
              {/* Wraps from Large up (text size §10.17, round 0.34 T1): the link is
                  `min-h-8`, so it grows a line rather than cut "Feedb…". */}
              <span className="min-w-0 truncate-until-large">{item.text ?? item.label}</span>
              {count !== null && (
                <>
                  <span aria-hidden data-badge="" className={FOOTER_BADGE}>
                    {count}
                  </span>
                  <span className="sr-only">, {item.badgeLabel ?? count}</span>
                </>
              )}
            </>
          ),
        });
        return item.hint ? (
          <Tooltip key={item.key} label={item.hint} side="top" portal className="block">
            {link}
          </Tooltip>
        ) : (
          <div key={item.key}>{link}</div>
        );
      })}
    </div>
  );
}

/** `strong` is the current page; `trail` is the group that CONTAINS the current page
 *  while the page itself is shown elsewhere (the inline list below it). */
const navLinkClass =
  (collapsed: boolean, forceActive: boolean, trail = false) =>
  ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 min-h-9 ${collapsed ? "justify-center px-2" : "px-3"} py-2 rounded-control text-sm transition-colors duration-150 ${
      isActive || (forceActive && !trail)
        ? "bg-inverse text-inverse"
        : forceActive
          ? "font-medium text-primary hover:bg-hover"
          : "text-secondary hover:bg-hover"
    }`;

/** A single desktop sidebar entry. Plain link (with a tooltip when collapsed) —
 *  unless it has sub-items, in which case hovering/focusing opens a flyout, or (with
 *  `inline`) a disclosure lists them underneath. */
function SidebarNavItem({
  item,
  collapsed,
  inline,
  toggleGroupLabel,
  openGroup,
  setOpenGroup,
  onNavigate,
  allOpen = false,
}: {
  item: AppShellNavItem;
  collapsed: boolean;
  inline: boolean;
  toggleGroupLabel: (groupLabel: string) => string;
  openGroup: string | null;
  setOpenGroup: (to: string | null) => void;
  onNavigate?: () => void;
  allOpen?: boolean;
}) {
  const hasSub = !!item.items?.length;
  const subActive = useSubItemActive(item);

  // In the EXPANDED sidebar a group is one component in both styles, so switching
  // between them is a transition of the same element (the page list folding away or
  // unfolding) rather than one tree replaced by another. The icon-only sidebar keeps
  // the plain flyout below: an indented list has no room there.
  if (hasSub && !collapsed) {
    return (
      <SidebarGroup
        item={item}
        subActive={subActive}
        inline={inline}
        toggleGroupLabel={toggleGroupLabel}
        open={openGroup === item.to}
        setOpenGroup={setOpenGroup}
        onNavigate={onNavigate}
        allOpen={allOpen}
      />
    );
  }

  const link = (
    <NavTargetLink
      entry={item}
      data-tour={item.dataTour}
      className={navLinkClass(collapsed, subActive)}
      aria-haspopup={hasSub ? "menu" : undefined}
      // Icon-only, the link has no text of its own and the tooltip only describes it: the
      // label (with its count) is its name, or a screen reader says "link" and nothing more
      // (Kurvenschmiede's 0.70 shots, in every release before).
      aria-label={collapsed ? withCount(item.label, item.count) : undefined}
      onClick={onNavigate}
    >
      <span className="relative shrink-0">
        <item.icon className="size-4" />
      </span>
      {/* Wraps rather than truncates: in the sidebar a label cut to "Checkbox, switch
          & sl…" hides the one word that tells two pages apart, and there is height
          to spare. (The phone bar clamps at two lines instead, since 0.32 §10.7.) */}
      {!collapsed && <span className="min-w-0 flex-1 break-words leading-snug">{item.label}</span>}
      {!collapsed && <NavCount count={item.count} />}
      {!collapsed && hasSub && <ChevronRight className="size-3.5 shrink-0 opacity-60 rtl:-scale-x-100" />}
    </NavTargetLink>
  );

  if (hasSub) return <SidebarFlyout item={item}>{link}</SidebarFlyout>;
  return collapsed ? (
    <Tooltip label={withCount(item.label, item.count)} side="end" portal className="block">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/**
 * An entry with sub-items in the expanded sidebar.
 *
 * - `inline`: the entry's own link (its overview page) plus a chevron button that
 *   shows or hides the sub-items indented beneath it. Two controls rather than one
 *   because they do two different things — a row that both navigated AND toggled
 *   would make "open the overview" and "peek at the pages" the same click.
 * - flyout: the link alone, with the sub-items in a panel beside the sidebar on
 *   hover/focus. The inline list is still rendered, folded shut, so that switching
 *   styles animates it rather than swapping it.
 *
 * THE FOLD is a `grid-template-rows` transition from `0fr` to `1fr` — the one way to
 * animate to a content-sized height without measuring it, so a translated label that
 * wraps to two lines unfolds exactly as far as it needs. `visibility` rides the same
 * transition so a shut list drops out of the accessibility tree only once it has
 * finished closing, and `inert` takes its links out of the tab order immediately.
 */
function SidebarGroup({
  item,
  subActive,
  inline,
  toggleGroupLabel,
  open,
  setOpenGroup,
  onNavigate,
  allOpen,
}: {
  item: AppShellNavItem;
  subActive: boolean;
  inline: boolean;
  toggleGroupLabel: (groupLabel: string) => string;
  /** Whether this is the sidebar's one open group (see SideNav's `openGroup`). */
  open: boolean;
  setOpenGroup: (to: string | null) => void;
  onNavigate?: () => void;
  /** Listed open with no toggle: the drawer's `groups="open"`, where a page is one tap. */
  allOpen: boolean;
}) {
  const listId = useId();
  const location = useNavLocation();
  const onOwnPage = navTargetMatches(item, location);
  // Opening follows the reader: arriving on this group's overview or one of its pages
  // (by link, by the pager, by Back) opens it — and, the sidebar holding ONE open
  // group, closes whichever was open before. Both folds run at once, so the eye sees
  // one list hand over to the other. Run in an effect after mount, so the current
  // group UNFOLDS into view on load rather than appearing already open.
  const here = subActive || onOwnPage;
  useEffect(() => {
    if (here) setOpenGroup(item.to);
  }, [here, item.to, setOpenGroup]);
  const expanded = allOpen || (inline && open);

  const link = (
    <NavTargetLink
      entry={item}
      data-tour={item.dataTour}
      aria-haspopup={inline ? undefined : "menu"}
      onClick={onNavigate}
      // `trail` (inline only): while a page of the group is current, the group row is
      // the breadcrumb, not the destination — the page's own row below carries the
      // strong marker, and two inverse rows would say "you are here" twice. In the
      // flyout style the pages are out of sight, so the group row IS the marker.
      className={(state) => cn(navLinkClass(false, subActive, inline)(state), "min-w-0 flex-1")}
    >
      <span className="relative shrink-0">
        <item.icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 break-words leading-snug">{item.label}</span>
      <NavCount count={item.count} />
      {!inline && <ChevronRight className="size-3.5 shrink-0 opacity-60 rtl:-scale-x-100" />}
    </NavTargetLink>
  );

  return (
    <div>
      {allOpen ? (
        <div className="flex items-center gap-0.5">{link}</div>
      ) : inline ? (
        <div className="flex items-center gap-0.5">
          {link}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={toggleGroupLabel(item.label)}
            onClick={() => setOpenGroup(open ? null : item.to)}
            className="flex size-9 shrink-0 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-secondary"
          >
            <ChevronRight
              aria-hidden
              className={cn(
                "size-3.5 transition-transform duration-200 ease-out motion-reduce:transition-none rtl:-scale-x-100",
                // Under dir="rtl" the chevron is MIRRORED first (scale applies before rotate), so
                // it starts pointing left and a +90° turn would point it UP — hence −90° there.
                open && "rotate-90 rtl:-rotate-90",
              )}
            />
          </button>
        </div>
      ) : (
        <SidebarFlyout item={item}>{link}</SidebarFlyout>
      )}
      <div
        id={listId}
        inert={!expanded}
        className="grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none"
        style={{
          gridTemplateRows: expanded ? "1fr" : "0fr",
          visibility: expanded ? "visible" : "hidden",
        }}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity duration-200 ease-out motion-reduce:transition-none",
            expanded ? "opacity-100" : "opacity-0",
          )}
        >
          {/* The rule and indent live on the list INSIDE the clipping box: margin or
              padding on the element whose row is collapsing to 0fr would hold it open
              by that much. */}
          <ul className="ms-[1.3rem] mt-0.5 space-y-0.5 border-s border-subtle ps-2">
            {item.items!.map((sub) => (
              <li key={sub.to}>
                <NavTargetLink
                  entry={sub}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-8 items-center gap-2.5 rounded-control px-2.5 py-1.5 text-sm transition-colors",
                      isActive ? "bg-inverse text-inverse" : "text-secondary hover:bg-hover",
                    )
                  }
                >
                  <sub.icon className="size-4 shrink-0 opacity-70" aria-hidden />
                  <span className="min-w-0 break-words leading-snug">{sub.label}</span>
                  <NavCount count={sub.count} />
                </NavTargetLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// Only ONE sidebar flyout should be on screen at a time. Each open flyout parks its
// "close now" here so the next item to open can dismiss it immediately, instead of
// leaving the previous panel up for the 140ms travel delay while the cursor moves
// down the nav list — which showed two panels at once.
let activeFlyoutClose: (() => void) | null = null;

/**
 * Wraps a nav item that has sub-items: on hover or keyboard focus it opens a
 * portalled flyout to the right of the sidebar (portalled so the sidebar's
 * `overflow-hidden` can't clip it) with the item's label as a header and each
 * sub-item as an icon + title link. A short close delay lets the cursor travel
 * from the item onto the panel; Escape / outside-move close it.
 *
 * The keyboard way in (0.71, Kurvenschmiede's 0.70 shots: the panel is portalled to the
 * end of the page, so Tab never reached it, and a group's pages were out of reach): the
 * menu-button pattern. On the entry, ArrowDown or the arrow towards the panel (Right,
 * Left right to left) opens it on its first page; in it, ArrowUp/ArrowDown, Home/End
 * move, Escape or the arrow back returns to the entry, and Tab leaves it for the entry
 * after. Enter on the entry still follows its own link (the group's overview).
 */
function SidebarFlyout({
  item,
  children,
}: {
  item: AppShellNavItem;
  children: ReactElement<{ "aria-expanded"?: boolean }>;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  // The flyout is portalled out of the subtree whose `dir` it inherited; read on open.
  const [dir, setDir] = useState<Direction>("ltr");

  // Anchor the flyout to the item's END edge — its right, or its left in RTL, where
  // the sidebar sits on the right of the window — and keep it on the glass (Wave 2,
  // DUP-7). Right to left it hangs by its `right`, which a fixed box measures from
  // inside the scrollbar: `innerWidth` counted the bar and put the flyout a bar's width
  // off its item. The hook re-measures on scroll/resize (the nav list can scroll); the
  // panel's own width is measured once it is up, before paint.
  const rect = useAnchoredRect(wrapperRef, open);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelWidth, setPanelWidth] = useState(0);
  const placed = rect !== null;
  useLayoutEffect(() => {
    if (open && placed) setPanelWidth(panelRef.current?.offsetWidth ?? 0);
  }, [open, placed]);
  const at = rect ? anchoredInline(rect, panelWidth, { dir, align: "after" }) : null;
  const pos = rect && at ? { top: rect.top, ...(dir === "rtl" ? { right: at.right } : { left: at.left }) } : null;

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);
  // Stable identity: the coordinator above holds this so a sibling item can close
  // THIS flyout without waiting out its travel delay.
  const closeNow = useCallback(() => {
    cancelClose();
    setOpen(false);
  }, [cancelClose]);
  const openMenu = useCallback(() => {
    cancelClose();
    if (activeFlyoutClose && activeFlyoutClose !== closeNow) activeFlyoutClose();
    activeFlyoutClose = closeNow;
    setDir(dirOf(wrapperRef.current));
    setOpen(true);
  }, [cancelClose, closeNow]);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      if (activeFlyoutClose === closeNow) activeFlyoutClose = null;
    }, 140);
  }, [cancelClose, closeNow]);

  const menuItems = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  // Asked for from the entry while the panel was not up yet: focus its first page once
  // it is placed.
  const focusFirst = useRef(false);
  useEffect(() => {
    if (!open || !placed || !focusFirst.current) return;
    focusFirst.current = false;
    menuItems()[0]?.focus();
  }, [open, placed]);
  // Focus coming back to the entry from the panel closes it; it must not reopen it.
  const returning = useRef(false);
  const backToEntry = () => {
    returning.current = true;
    wrapperRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    returning.current = false;
    closeNow();
  };

  // Close on Escape while open — a layer on the kit's Escape stack (Wave 2, DUP-1). From
  // inside the panel, focus goes back to the entry rather than to the page's body.
  useDismissLayer(open, () => {
    if (panelRef.current?.contains(document.activeElement)) backToEntry();
    else setOpen(false);
  });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const towards = dirOf(wrapperRef.current) === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = towards === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
    // The panel's keys bubble here too: React carries events up through the portal.
    if (!panelRef.current?.contains(event.target as Node)) {
      if (event.key !== "ArrowDown" && event.key !== towards) return;
      event.preventDefault();
      const first = menuItems()[0];
      if (open && first) first.focus();
      else {
        focusFirst.current = true;
        openMenu();
      }
      return;
    }
    const items = menuItems();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const moveTo = (index: number) => {
      event.preventDefault();
      items[(index + items.length) % items.length]?.focus();
    };
    if (event.key === "ArrowDown") moveTo(at + 1);
    else if (event.key === "ArrowUp") moveTo(at - 1);
    else if (event.key === "Home") moveTo(0);
    else if (event.key === "End") moveTo(items.length - 1);
    else if (event.key === back) {
      event.preventDefault();
      backToEntry();
    } else if (event.key === "Tab") {
      // Back on the entry, the browser's own Tab moves on from there to the next one;
      // Shift+Tab stops on the entry itself.
      if (event.shiftKey) event.preventDefault();
      backToEntry();
    }
  };

  useEffect(
    () => () => {
      cancelClose();
      if (activeFlyoutClose === closeNow) activeFlyoutClose = null;
    },
    [cancelClose, closeNow],
  );

  return (
    // Not a control: hover and focus-within on the nav link inside. Focus (the
    // keyboard path) opens it exactly as hover does, Escape closes it.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- hover/focus-within wrapper around a real link
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
      onFocus={() => {
        if (returning.current) cancelClose();
        else openMenu();
      }}
      onBlur={scheduleClose}
      onKeyDown={onKeyDown}
    >
      {cloneElement(children, { "aria-expanded": open })}
      {open &&
        pos &&
        createPortal(
          // Keeps the flyout open while the pointer crosses into it; keyboard users
          // reach it by focus, which the wrapper above already handles.
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- pointer-only hover bridge
          <div
            ref={panelRef}
            dir={dir}
            style={{ position: "fixed", ...pos }}
            className="z-40 ps-1"
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
          >
            <div
              role="menu"
              aria-label={item.label}
              className="animate-flyout min-w-52 overflow-hidden rounded-popover border border-subtle bg-surface shadow-overlay"
            >
              <div className="border-b border-subtle px-3 py-2 text-caption font-semibold caps tracking-caps text-muted">
                {item.label}
              </div>
              <ul className="py-1">
                {item.items!.map((sub) => (
                  <li key={sub.to}>
                    <NavTargetLink
                      entry={sub}
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 px-3 py-2 text-sm",
                          isActive ? "bg-active font-medium text-primary" : "text-secondary hover:bg-hover",
                        )
                      }
                    >
                      <sub.icon className="size-4 shrink-0 text-placeholder" />
                      <span className="min-w-0 break-words leading-snug">{sub.label}</span>
                      <NavCount count={sub.count} />
                    </NavTargetLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
