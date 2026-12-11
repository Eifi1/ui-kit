import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { cn } from "../lib/cn";
import { IconButton, type IconButtonProps } from "../components/icon-button";
import { CompactControls } from "../components/field-parts";
import { useBodyScrollLock } from "../hooks/use-body-scroll-lock";
import { useBreakpoint } from "../hooks/use-breakpoint";
import { useCloseTransition } from "../hooks/use-close-transition";
import { takeEscape, useDismissLayer } from "../hooks/use-dismiss";
import { useFocusTrap } from "../hooks/use-focus-trap";
import { useOverlayHistory } from "../hooks/use-overlay-history";
import { DEFAULT_APP_SHELL_LABELS, useKitLabels } from "../i18n/kit-labels";
import type { KitLinkComponent } from "../i18n/kit-labels";
import type { AppShellNavItem, AppShellSidebarFooterItem } from "./app-shell";
import { NavEntries, SidebarFooterItems, type SideNavFrom } from "./side-nav";
import { useNavLocation } from "./nav-match";

export interface NavDrawerProps {
  /** Whether the drawer is out. The app holds it, beside its {@link NavDrawerButton}. */
  open: boolean;
  /** Called to put it away: the ✕, the scrim, Escape, Back, a followed link, and the
   *  window growing to `from`. */
  onClose: () => void;
  /** The entries — the same list the {@link SideNav} takes. A group lists its pages
   *  underneath here, never in a flyout: a drawer has no room beside it. */
  nav: AppShellNavItem[];
  /**
   * How a group's pages show. `"open"` (default): every group's pages are listed, with no
   * toggle, so any page is one tap from the drawer — Staunlabor's thirteen topics on a
   * phone. `"accordion"`: the sidebar's `subNav="inline"` — the group of the current page
   * open, the others folded behind a toggle, for a nav whose groups together are too long
   * to list.
   */
  groups?: "open" | "accordion";
  /** The sidebar's bottom area as data, drawn as in the expanded sidebar. */
  footerItems?: AppShellSidebarFooterItem[];
  /** The router link for `footerItems`. Default: the provider's `linkComponent`, else
   *  react-router's `Link`. */
  renderLink?: KitLinkComponent;
  /** The width from which the {@link SideNav} shows: there the drawer closes itself, so a
   *  window turned or widened while it is out does not keep both. Default `"md"`. */
  from?: SideNavFrom;
  /** The heading, which names the dialog. Default: `appShell.navigation`. */
  title?: string;
  /** The ✕'s name. Default: `appShell.closeNavigation`. */
  closeLabel?: string;
  /** The inline disclosure's name, given the group's label. Default:
   *  `appShell.toggleGroup`. */
  toggleGroupLabel?: (groupLabel: string) => string;
  /** The `id` of the drawer, for the button's `aria-controls`. */
  id?: string;
  /** Classes for the panel. */
  className?: string;
  /**
   * The app's own content under the entries — on a phone, where the header has no room:
   * the language and light / dark. Rendered in the drawer's last section, which scrolls
   * with the entries when the screen is short. A link in it closes the drawer when it
   * changes the page, as the entries do.
   */
  children?: ReactNode;
}

/**
 * The narrow screen's way to a {@link SideNav}'s entries (0.70, Staunlabor): a panel from
 * the start edge (the left; the right in RTL) over a scrim, with the same `nav`, every
 * group's pages listed underneath (or, `groups="accordion"`, the current group's).
 *
 * A modal dialog: focus stays inside it and goes back to the button on close; the page
 * under it does not scroll. The ✕, a tap on the scrim, Escape and Back put it away, and so
 * does following one of its links. It closes on its own once the window reaches `from`,
 * where the sidebar takes over.
 *
 * ```tsx
 * const [open, setOpen] = useState(false);
 * <NavDrawerButton from="lg" open={open} aria-controls="site-nav" onClick={() => setOpen(true)} />
 * <NavDrawer id="site-nav" from="lg" open={open} onClose={() => setOpen(false)} nav={nav}>
 *   <LanguageSwitcher /> <ThemeToggle />
 * </NavDrawer>
 * ```
 */
export function NavDrawer(props: NavDrawerProps) {
  if (!props.open || typeof document === "undefined") return null;
  return <NavDrawerPanel {...props} />;
}

function NavDrawerPanel({
  onClose,
  nav,
  footerItems,
  renderLink,
  from = "md",
  title,
  closeLabel,
  toggleGroupLabel,
  groups = "open",
  id,
  className,
  children,
}: NavDrawerProps) {
  const labels = useKitLabels("appShell", DEFAULT_APP_SHELL_LABELS, { toggleGroup: toggleGroupLabel });
  const panelRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  // What the reader dismissed slides out; a followed link or the window's width closes at
  // once, since the page under it is changing anyway.
  const { closing, requestClose } = useCloseTransition(onClose);
  useDismissLayer(true, requestClose);
  useFocusTrap(panelRef, { active: true });
  useBodyScrollLock(true);
  useOverlayHistory(true, requestClose);

  // A page changed under it — a link in `children`, or the router moved on its own.
  const location = useNavLocation();
  const shown = useRef(location);
  useEffect(() => {
    if (location !== shown.current) onClose();
  }, [location, onClose]);

  // The sidebar is there from `from` up; two navigations at once is one too many.
  const wide = useBreakpoint(from, false);
  useEffect(() => {
    if (wide) onClose();
  }, [wide, onClose]);

  return createPortal(
    <>
      {/* The scrim: a tap on the page behind puts the drawer away. Hidden and not
          focusable: Escape, Back and the ✕ are the keyboard's and the screen reader's ways
          out. */}
      <div
        aria-hidden
        data-nav-drawer-scrim=""
        className={cn("fixed inset-0 z-50 bg-black/40", closing ? "animate-overlay-out" : "animate-overlay")}
        onClick={requestClose}
      />
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the
          dialog container, per the APG dialog pattern: `onKeyDown` hands Escape to the
          layer stack for whatever inside holds focus. */}
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        data-nav-drawer=""
        data-kit-layer=""
        data-tour-obstruction=""
        // For the focus trap, which focuses the panel: the Enter that opened it does not
        // press the first entry.
        tabIndex={-1}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => takeEscape(e)}
        className={cn(
          // Never wider than most of a phone, so a strip of the page shows beside it and
          // it reads as a panel over the page.
          "fixed inset-y-0 start-0 z-50 flex w-[min(18rem,85vw)] flex-col border-e border-subtle bg-surface shadow-overlay outline-none",
          closing ? "animate-drawer-out" : "animate-drawer",
          className,
        )}
        style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center gap-2 border-b border-subtle py-2 ps-4 pe-2">
          <h2 id={headingId} className="min-w-0 flex-1 truncate-until-large text-base font-semibold text-primary">
            {title ?? labels.navigation}
          </h2>
          {/* The ✕ stays a glyph at Large and Extra large, as the top bar's do: drawn as its
              words ("Close navigation", 280 px at Extra large) it squeezed the heading to a
              letter per line on a phone (Staunlabor's dev.2 shots). Its label stays its name
              and tooltip. */}
          <CompactControls>
            <IconButton size="sm" tone="muted" label={closeLabel ?? labels.closeNavigation} onClick={requestClose}>
              <X />
            </IconButton>
          </CompactControls>
        </div>
        {/* One scroll for everything under the heading: on a short phone at Extra large the
            app's own section is not pushed out of reach under a fixed list. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
          <nav aria-labelledby={headingId} className="flex-1 px-2 py-3">
            <div className="space-y-1">
              <NavEntries
                nav={nav}
                collapsed={false}
                inline
                toggleGroupLabel={labels.toggleGroup}
                openGroup={openGroup}
                setOpenGroup={setOpenGroup}
                onNavigate={onClose}
                allOpen={groups === "open"}
              />
            </div>
          </nav>
          {!!footerItems?.length && (
            <SidebarFooterItems items={footerItems} collapsed={false} renderLink={renderLink} onNavigate={onClose} />
          )}
          {children !== undefined && children !== null && children !== false && (
            <div data-slot="nav-drawer-extra" className="border-t border-subtle p-3">
              {children}
            </div>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}

export interface NavDrawerButtonProps extends Omit<IconButtonProps, "children" | "label"> {
  /** Whether the drawer is out — the button's `aria-expanded`. */
  open: boolean;
  /** The width from which the sidebar shows: the button is hidden there. Default `"md"`. */
  from?: SideNavFrom;
  /** Its name and tooltip. Default: `appShell.openNavigation`. */
  label?: string;
}

/**
 * The header's button for a {@link NavDrawer} (0.70): the menu glyph, named "Open
 * navigation", and gone from `from` up, where the {@link SideNav} shows. Pass the drawer's
 * `id` as `aria-controls`.
 */
export function NavDrawerButton({ open, from = "md", label, wrapperClassName, ...rest }: NavDrawerButtonProps) {
  const labels = useKitLabels("appShell", DEFAULT_APP_SHELL_LABELS);
  return (
    <IconButton
      {...rest}
      label={label ?? labels.openNavigation}
      aria-expanded={open}
      aria-haspopup="dialog"
      wrapperClassName={cn(from === "lg" ? "lg:hidden" : "md:hidden", wrapperClassName)}
    >
      <Menu />
    </IconButton>
  );
}
