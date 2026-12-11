import { useLayoutEffect, useRef } from "react";
import type { ComponentPropsWithoutRef, ComponentType, MouseEvent, ReactElement, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { scrollIntoStrip, useStripFade } from "../lib/strip-fade";
import { useKitLink } from "../i18n/kit-labels";
import { FOCUS_RING } from "./focus-ring";
import { pickLinkRenderer, RenderedKitLink } from "./text-link";

export interface NavPillItem<T extends string> {
  value: T;
  label: ReactNode;
  /** Where the pill leads. With one it is a link (see `renderLink`); without, a button
   *  that calls `onSelect`. */
  href?: string;
  /** A Lucide icon (or any component taking a `className`), before the label. */
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** Buttons only — a link cannot be disabled. */
  disabled?: boolean;
}

/** What {@link NavPillsProps.renderLink} is handed. Spread it onto your router's link
 *  — `({ href, ...p }) => <Link to={href} {...p} />`. */
export interface NavPillLinkProps {
  href: string;
  className: string;
  children: ReactNode;
  "aria-current": NavPillsCurrent | undefined;
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}

/** The `aria-current` token the current pill carries. */
export type NavPillsCurrent = "page" | "step" | "location" | "true";

export interface NavPillsProps<T extends string> extends Omit<
  ComponentPropsWithoutRef<"nav">,
  "children" | "onSelect"
> {
  items: NavPillItem<T>[];
  /** The pill that is current. `null` or a value not in `items`: none is. */
  current: T | null;
  /** Called with the pill's value on a click — of a button, and of a link too (before
   *  the router follows it), for a caller that keeps the choice in state as well. */
  onSelect?: (value: T) => void;
  /** Your router's link. Default: the `<UiKitProvider linkComponent>` (for an in-app
   *  `href`), then `<a>`. The API `Breadcrumbs`, `Chip` and `ListItem` share. */
  renderLink?: (props: NavPillLinkProps) => ReactElement;
  /** What `aria-current` says on the current pill. Default `page` where the items
   *  are links and `true` where they are buttons (keksdose's swipe-surface picker
   *  switches a panel on the same page, which is not a page). */
  currentType?: NavPillsCurrent;
  /** `sm`: 12px pills — the compact size of a {@link ToggleGroup}. Default `md`. */
  size?: "sm" | "md";
  /** Render a `<nav>` landmark (default) or a plain `<div role="group">` for a picker
   *  that is not the page's navigation. Name either with `aria-label`. */
  landmark?: boolean;
  /** Classes for every pill. */
  itemClassName?: string;
  /**
   * 0.49: `wrap` (default) puts the pills on as many rows as they need. `scroll` keeps
   * them on ONE row that scrolls sideways — faded at a cut edge, the current pill
   * scrolled into view (the row only, never the page) — for a strip that must stay one
   * line high, as a section's pages under a page title on a phone.
   */
  layout?: "wrap" | "scroll";
  /** The `<nav>` (or the `<div role="group">`) — hence `HTMLElement` (0.34, API-2,
   *  refactor audit 2026-10). */
  ref?: Ref<HTMLElement>;
}

// The pill is a ToggleGroup segment's (`rounded`, `px-3 py-1.5`, the inverse fill for
// the current one), so a strip of these beside a segmented control reads as the same
// family. Unlike the segments, a pill never truncates: the strip WRAPS instead. Its focus
// ring is the kit's one focus frame (text-size §5), in brand; until 0.34 it copied the
// segment's `ring-strong` too (refactor audit 2026-10, DOC-7).
//
// Every pill has a 1px border (0.60, keksdose live #514). A segment sits in its control's
// own well, which says "these are pressable"; a pill sits on the page, so the ones that
// were not current were bare words — five on keksdose's swipe settings, two rows at 406px
// in the dark theme, and only the current one looked like something to press. The others
// now rest in the outline of a secondary Button (`border-subtle`), the current one keeps the
// inverse fill, its border transparent so every pill has the same box.
const PILL = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-control border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none ${FOCUS_RING} [&_svg]:size-4 [&_svg]:shrink-0`;
const PILL_SM = "gap-1 px-2 py-1 text-xs [&_svg]:size-3.5";
const PILL_CURRENT = "border-transparent bg-inverse text-inverse";
const PILL_IDLE = "border-subtle text-secondary hover:bg-hover hover:text-primary";
const PILL_DISABLED = "cursor-not-allowed opacity-50 hover:bg-transparent hover:text-secondary";

/**
 * A set of links or buttons that WRAPS onto as many rows as it needs, the current one
 * filled and marked `aria-current`.
 *
 * keksdose's swipe-settings card (swipe-settings-card:152) hand-rolled this: four
 * surface names that do not fit a 406px phone, and a sideways scroll would hide the
 * ones that do not fit behind a gesture nothing announces (live #332: *"Have the tabs
 * in more rows, rather than scrolling sideways"*). It is not {@link Tabs} (which
 * scrolls; its multirow `wrap` went in 0.41) because its items are not tabs: a `role="tab"` promises a tabpanel, a roving tab
 * stop and arrow keys, and a set of links to pages (or of buttons that switch the rest
 * of a card) promises none of that. So every pill is its own tab stop, the set is a
 * list (a screen reader hears "list, 4 items"), and "current" is `aria-current` — the
 * attribute a link to where you already are carries.
 */
export function NavPills<T extends string>({
  items,
  current,
  onSelect,
  renderLink,
  currentType,
  size = "md",
  landmark = true,
  itemClassName,
  layout = "wrap",
  className,
  ref,
  ...rest
}: NavPillsProps<T>) {
  const kitLink = useKitLink();
  const Root = landmark ? "nav" : "div";
  const scroll = layout === "scroll";
  const listRef = useRef<HTMLUListElement>(null);
  const fade = useStripFade(listRef);
  // The current pill into view — the row only, never the page.
  useLayoutEffect(() => {
    const list = listRef.current;
    const currentPill = list?.querySelector<HTMLElement>("[aria-current]");
    if (scroll && list && currentPill) scrollIntoStrip(list, currentPill);
  }, [scroll, current]);
  return (
    <Root
      {...rest}
      ref={ref as Ref<HTMLDivElement> | undefined}
      role={landmark ? undefined : "group"}
      className={cn("min-w-0", className)}
    >
      <ul
        ref={listRef}
        className={cn(
          "m-0 flex list-none gap-1 p-0",
          scroll ? "flex-nowrap overflow-x-auto overscroll-x-contain [scrollbar-width:none]" : "flex-wrap",
        )}
        data-overflow={scroll ? fade.overflow : undefined}
        style={scroll && fade.mask ? { maskImage: fade.mask, WebkitMaskImage: fade.mask } : undefined}
      >
        {items.map((item) => {
          const isCurrent = item.value === current;
          const Icon = item.icon;
          const pillClass = cn(
            PILL,
            size === "sm" && PILL_SM,
            isCurrent ? PILL_CURRENT : PILL_IDLE,
            item.disabled && item.href === undefined && PILL_DISABLED,
            itemClassName,
          );
          const children = (
            <>
              {Icon && <Icon aria-hidden />}
              {item.label}
            </>
          );
          let pill: ReactNode;
          if (item.href !== undefined) {
            const props: NavPillLinkProps = {
              href: item.href,
              className: pillClass,
              children,
              "aria-current": isCurrent ? (currentType ?? "page") : undefined,
              onClick: () => onSelect?.(item.value),
            };
            const kit = pickLinkRenderer<NavPillLinkProps>(undefined, kitLink, item.href);
            pill = renderLink ? (
              renderLink(props)
            ) : kit ? (
              <RenderedKitLink render={kit} props={props} />
            ) : (
              <a
                href={props.href}
                className={props.className}
                aria-current={props["aria-current"]}
                onClick={props.onClick}
              >
                {props.children}
              </a>
            );
          } else {
            pill = (
              <button
                type="button"
                disabled={item.disabled}
                aria-current={isCurrent ? (currentType ?? "true") : undefined}
                onClick={() => onSelect?.(item.value)}
                className={pillClass}
              >
                {children}
              </button>
            );
          }
          return (
            <li key={item.value} className={cn("flex", scroll && "shrink-0")}>
              {pill}
            </li>
          );
        })}
      </ul>
    </Root>
  );
}
