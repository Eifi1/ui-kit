import { useMemo } from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Link, NavLink, matchPath, useLocation } from "react-router";

/**
 * Where the reader is, as a nav entry's `isActive` sees it (0.70): the path, and the query
 * as `URLSearchParams`. The hash plays no part.
 */
export interface NavLocation {
  pathname: string;
  search: URLSearchParams;
}

/** What decides whether a nav entry is the current page: its `to`, `end` and `isActive`. */
export interface NavTarget {
  to: string;
  end?: boolean;
  isActive?: (location: NavLocation) => boolean;
}

/** `to` split at its query and hash: the path, and the query's parameters or `null`. */
function splitTo(to: string): { path: string; query: URLSearchParams | null } {
  const hash = to.indexOf("#");
  const bare = hash < 0 ? to : to.slice(0, hash);
  const q = bare.indexOf("?");
  return q < 0
    ? { path: bare, query: null }
    : { path: bare.slice(0, q), query: new URLSearchParams(bare.slice(q + 1)) };
}

/** Whether `target` needs more than react-router's `NavLink` knows: an `isActive` of its
 *  own, or a query in `to` (NavLink compares the path alone). */
function decidesItself(target: NavTarget): boolean {
  return !!target.isActive || splitTo(target.to).query !== null;
}

/**
 * Whether `target` is the current page at `location` (0.70, Staunlabor).
 *
 * - `isActive` given: its answer, and nothing else.
 * - `to` with a query (`/exhibits?topic=light`): the path matches as below, and every
 *   parameter the query names has that value in the address — other parameters are the
 *   page's own (a sort, a page number) and do not count.
 * - otherwise: the path, as before 0.70 — `matchPath` with `end` (default `true`).
 *
 * Two entries on one path told apart by a query need the plain one to say so: `/exhibits`
 * matches `/exhibits?topic=light` too, so "All exhibits" takes an `isActive` that rules the
 * topic out (`({ pathname, search }) => pathname === "/exhibits" && !search.has("topic")`).
 */
export function navTargetMatches(target: NavTarget, location: NavLocation): boolean {
  if (target.isActive) return target.isActive(location);
  const { path, query } = splitTo(target.to);
  if (!matchPath({ path, end: target.end ?? true }, location.pathname)) return false;
  if (!query) return true;
  for (const [key, value] of query) if (!location.search.getAll(key).includes(value)) return false;
  return true;
}

/** The router's location as a {@link NavLocation}, kept while path and query stay. */
export function useNavLocation(): NavLocation {
  const { pathname, search } = useLocation();
  return useMemo(() => ({ pathname, search: new URLSearchParams(search) }), [pathname, search]);
}

type NavTargetLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "to" | "className" | "children"> & {
  entry: NavTarget;
  className: (state: { isActive: boolean }) => string;
  children: ReactNode;
};

/**
 * A nav entry's link. React-router's `NavLink` where the path decides, exactly as before
 * 0.70; a `Link` with the kit's own answer ({@link navTargetMatches}) and `aria-current`
 * where the entry has an `isActive` or a query.
 */
export function NavTargetLink({ entry, className, children, ...rest }: NavTargetLinkProps) {
  const location = useNavLocation();
  if (!decidesItself(entry)) {
    return (
      <NavLink {...rest} to={entry.to} end={entry.end ?? true} className={className}>
        {children}
      </NavLink>
    );
  }
  const isActive = navTargetMatches(entry, location);
  return (
    <Link {...rest} to={entry.to} aria-current={isActive ? "page" : undefined} className={className({ isActive })}>
      {children}
    </Link>
  );
}

/** Whether any of an entry's sub-items is the current page. A link only knows about
 *  its OWN `to`, so without this a group whose pages live at sibling paths
 *  (`/fields`, `/numbers`, …) lost its highlight the moment the reader left the one
 *  page the group linked to — the sidebar then marked nothing at all, and the only
 *  "you are here" left was inside a flyout that is closed unless hovered. */
export function useSubItemActive(item: { items?: readonly NavTarget[] }): boolean {
  const location = useNavLocation();
  return !!item.items?.some((sub) => navTargetMatches(sub, location));
}
