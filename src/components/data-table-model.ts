import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { DataTableColumn, DataTableProps, FilterState, ServerPagination } from "./data-table";
import { emptyGroupsIn, placeEmptyGroups } from "./data-table-groups";
import type { DataTableGroupBy, DataTableLoadMore, EmptyGroupAt } from "./data-table-groups";
import { isFilterActive, resolveFilter, rowMatches } from "./data-table-filters";
import type { DataTableKeyFilter, FilterValue } from "./data-table-filters";
import type { DataTableLabels } from "./data-table-labels";
import { columnLabel, filterInForce } from "./data-table-shared";
import { compareSortValues, nextSorts, type SortCycle, type SortDir, type SortState } from "./data-table-sort";
import { matchesSearch, searchWords } from "../lib/text-match";

// DataTable's row model (refactor audit 2026-12-08, TBL-4 step A): which rows the table
// holds, filters, sorts and pages, where the page stands in the list, and which filters are
// in force. Out of the DataTable function, where it was written inline and partly twice:
// TBL-1 had two answers to "where does the list start" 120 lines apart, and TBL-2 six copies
// of "is this filter in force". A pure `tableRows` for the geometry and the filter
// accounting, unit-tested; `useTableRows` around it with the memos the rows go through.
// And what changes the model (TBL-4 step B): `useTableCommands`, the sort, filter and page
// commands every control of either layout calls, with what they say.
//
// Internal: neither entry exports it. `@eifi1/ui-kit/data-table` re-exports
// data-table-filters.ts whole, so nothing of this goes there.

/** Where the rows come from (0.48.1, K-052-1): the server filtered and sorted them under
 *  `serverPagination`, `serverRows` or `loadMore` — no client filter, sort or paging, and the
 *  sort/filter UI only reports to the owner. `isServer` keeps meaning "the server pages" (its
 *  pager, its page and page size). */
function holdsServerRows(
  serverPagination: ServerPagination | undefined,
  serverRows: boolean | undefined,
  loadMore: DataTableLoadMore | undefined,
): boolean {
  return !!serverPagination || (serverRows ?? !!loadMore);
}

export interface TableRowsInput<T> {
  columns: readonly DataTableColumn<T>[];
  serverPagination: ServerPagination | undefined;
  /** The `serverRows` prop. */
  serverRows: boolean | undefined;
  loadMore: DataTableLoadMore | undefined;
  paginated: boolean;
  /** The table's own page (0-based) and page size, `Infinity` for "all": its state. */
  page: number;
  pageSize: number;
  /** How many rows the filters let through (the sorted rows' length). */
  rowCount: number;
  filters: FilterState;
  /** The owner hands the filters in (`filters`). */
  filtersControlled: boolean;
  /** The owner hears them (`onFiltersChange`). */
  hasFilterCallback: boolean;
  keyFilter: DataTableKeyFilter | undefined;
}

export interface TableRows<T> {
  /** The server pages: its pager, its page and page size. */
  isServer: boolean;
  /** The server filtered and sorted the rows. */
  serverRows: boolean;
  isLoading: boolean;
  /** No pager: every row the table holds is on the one page. */
  unpaged: boolean;
  /** The page is the whole list, not a cut of it. */
  wholeList: boolean;
  effectivePageSize: number;
  /** The pager's total and page size. */
  paginationTotal: number;
  paginationPageSize: number;
  totalPages: number;
  /** The page on screen, clamped to the pages there are. */
  safePage: number;
  /** The page's first row's place among the rows the table holds. */
  pageFrom: number;
  /** Whether the rows on screen start at the head of the list, per layout (TBL-1). */
  desktopAtHead: boolean;
  phoneAtHead: boolean;
  /** The column filters in force and on, the set's column aside (TBL-2). */
  activeFilterCols: DataTableColumn<T>[];
  /** The columns whose filter is in force: what "Clear all" clears. */
  clearableFilterKeys: string[];
  /** Something narrows the rows: a column filter, the owner's filters, the set. */
  narrowed: boolean;
  /** A level's declared empty groups can be drawn (0.59). */
  declaresEmpty: boolean;
}

/**
 * The page geometry and the filter accounting of a table that holds `rowCount` rows after
 * its filters (refactor audit 2026-12-08, TBL-4 step A). Pure: what DataTable derives from
 * its props and state besides the rows themselves.
 */
export function tableRows<T>({
  columns,
  serverPagination,
  serverRows: serverRowsProp,
  loadMore,
  paginated,
  page,
  pageSize,
  rowCount,
  filters,
  filtersControlled,
  hasFilterCallback,
  keyFilter,
}: TableRowsInput<T>): TableRows<T> {
  const isServer = !!serverPagination;
  const serverRows = holdsServerRows(serverPagination, serverRowsProp, loadMore);
  // `paginated={false}` is expressed as "page size = everything" rather than as a
  // second code path, so slicing, the page clamp and the range summary all keep
  // exactly one definition.
  const unpaged = !isServer && (!paginated || !!loadMore || serverRows);
  const effectivePageSize = serverPagination
    ? serverPagination.pageSize
    : unpaged || pageSize === Infinity
      ? rowCount || 1
      : pageSize;
  const totalPages = serverPagination
    ? Math.max(1, Math.ceil(serverPagination.total / Math.max(1, serverPagination.pageSize)))
    : Math.max(1, Math.ceil(rowCount / effectivePageSize));
  const safePage = serverPagination
    ? Math.min(Math.max(0, serverPagination.page), totalPages - 1)
    : Math.min(page, totalPages - 1);
  const wholeList = isServer || unpaged || pageSize === Infinity;
  const pageFrom = wholeList ? 0 : safePage * effectivePageSize;

  // The column filters in force and on (TBL-2: one rule, `filterInForce`), the set's column
  // aside: what narrows the rows, and, among them, what the header cannot show.
  const activeFilterCols = columns.filter(
    (c) =>
      c.key !== keyFilter?.column &&
      !!filterInForce(c, serverRows, hasFilterCallback) &&
      isFilterActive(filters[c.key]),
  );
  // A filter the table holds but neither applies nor reports (server rows, no
  // `onFiltersChange`: a stale saved view) narrows nothing (TBL-2). One the owner hands in
  // (`filters`) does, callback or none: the owner applies what it controls, on the server too.
  const narrowed =
    !!keyFilter ||
    activeFilterCols.length > 0 ||
    (filtersControlled && columns.some((c) => !!resolveFilter(c) && isFilterActive(filters[c.key])));

  return {
    isServer,
    serverRows,
    isLoading: !!serverPagination?.isLoading,
    unpaged,
    wholeList,
    effectivePageSize,
    paginationTotal: serverPagination ? serverPagination.total : rowCount,
    paginationPageSize: serverPagination ? serverPagination.pageSize : pageSize,
    totalPages,
    safePage,
    pageFrom,
    // Whether the rows on screen start at the head of the list, per layout (refactor audit
    // 2026-12-08, TBL-1): a server page is the head on its first page only (`pageFrom` is 0 on
    // every one); the phone's cards start at row 0 whatever page the desktop's pager is on.
    desktopAtHead: isServer ? safePage === 0 : pageFrom === 0,
    phoneAtHead: !isServer || safePage === 0,
    activeFilterCols,
    // Every column the table exposes as a filter, on or not (drives the phone filter sheet's
    // "clear all"): the same rule as above.
    clearableFilterKeys: columns.filter((c) => !!filterInForce(c, serverRows, hasFilterCallback)).map((c) => c.key),
    narrowed,
    // A level's declared groups with no rows (0.59, keksdose live #504; `DataTableGroupBy.keys`):
    // only where the table knows they ARE empty — it holds every row and nothing narrows them
    // (a filter, the set), and never under `virtualize`.
    declaresEmpty: !isServer && !loadMore?.hasMore && !narrowed,
  };
}

/**
 * rowMatches for one column's filter state, the text filter's query folded once (0.52
 * code review, data-table-filters.ts): folded again for every row it tested, a 5000-row
 * table folded the same query 5000 times per keystroke. Module-private: data-table-filters
 * is re-exported whole by @eifi1/ui-kit/data-table, and this is no public API.
 */
function rowMatcher<T>(col: DataTableColumn<T>, state: FilterValue, locale?: string): (row: T) => boolean {
  const filter = resolveFilter(col);
  if (filter?.type === "text" && state.type === "text" && state.q.trim()) {
    const words = searchWords(state.q, locale);
    return (row) => matchesSearch(words, [filter.getValue(row)], locale);
  }
  return (row) => rowMatches(col, row, state, locale);
}

export interface TableRowsHookInput<T> extends Omit<TableRowsInput<T>, "rowCount"> {
  rows: readonly T[];
  rowKey: (row: T) => string | number;
  sorts: readonly SortState[];
  locale: string | undefined;
  headGroups: readonly (readonly string[])[] | undefined;
}

export interface TableRowModel<T> extends TableRows<T> {
  /** The columns by their keys: what the memos below, and the fit, are keyed on. */
  columnSig: string;
  /** The set's keys (`keyFilter`) as a signature, `null` without one. */
  keySetSig: string | null;
  /** Each select filter's options: declared, or derived from the rows. */
  selectOptionsByKey: Record<string, { value: string; label: string }[]>;
  /** The rows the filters let through, in the order given. */
  filtered: readonly T[];
  /** …sorted. */
  sorted: readonly T[];
  /** …the page on screen. */
  slice: readonly T[];
  /** The `headGroups` paths drawn, `null` for none. */
  heads: readonly (readonly string[])[] | null;
  /** A level's declared empty groups among the sorted rows `from` to `to`; none where
   *  `declaresEmpty` is false. */
  emptyGroupsOf: (level: DataTableGroupBy<T> | null | undefined, from: number, to: number) => EmptyGroupAt[];
}

/**
 * The rows DataTable shows, and their {@link tableRows} (refactor audit 2026-12-08, TBL-4
 * step A): the select options, the filtered, sorted and paged rows, each memoised on what
 * it reads — the columns by their keys, the set by its keys — as they were inline.
 */
export function useTableRows<T>(input: TableRowsHookInput<T>): TableRowModel<T> {
  const { rows, columns, rowKey, filters, sorts, locale, keyFilter, headGroups } = input;
  const serverRows = holdsServerRows(input.serverPagination, input.serverRows, input.loadMore);

  // Every call site builds `columns` inline — `columns={[{ key: "name", … }]}` right
  // there in the JSX — so the array is a new object on every render of the page around
  // the table, and a `useMemo` keyed on its identity memoises nothing. The three below
  // walk all the rows; a sibling field being typed into re-filtered and re-sorted the
  // whole dataset on every keystroke.
  //
  // What they actually need from `columns` is WHICH columns there are, so that is what
  // they are keyed on. The trade-off is deliberate and narrow: swapping a column's
  // `sortBy`/`filter`/`filterBy` FUNCTION while its `key` stays the same no longer
  // invalidates on its own. A rule that changes is a different column — give it a
  // different key — and anything the rule reads (rows, filters, sorts) is a dependency
  // in its own right.
  const columnSig = columns.map((c) => c.key).join("\u0000");
  // The select filters' declared option lists are the one part of a column definition
  // the memo below reads as DATA rather than as a rule, and a caller may recompute
  // them (a lookup that arrived, a saved view applied) without the column set moving.
  const selectOptionsSig = columns
    .map((c) => {
      const f = resolveFilter(c);
      if (!f || f.type !== "select" || !f.options) return "";
      return `${c.key}:${f.options.map((o) => `${o.value}=${o.label ?? ""}`).join(",")}`;
    })
    .join("\u0000");

  const selectOptionsByKey = useMemo(() => {
    const map: Record<string, { value: string; label: string }[]> = {};
    for (const col of columns) {
      const f = resolveFilter(col);
      if (!f || f.type !== "select") continue;
      if (f.options && f.options.length > 0) {
        map[col.key] = f.options.map((o) => ({ value: o.value, label: o.label ?? o.value }));
        continue;
      }
      const seen = new Set<string>();
      for (const row of rows) {
        const v = f.getValue(row);
        if (v && !seen.has(v)) seen.add(v);
      }
      map[col.key] = Array.from(seen)
        .sort((a, b) => compareSortValues(a, b, locale))
        .map((v) => ({ value: v, label: v }));
    }
    return map;
    // `columns` by signature — see the note above the signatures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnSig, selectOptionsSig, rows, locale]);

  // The set's keys as a signature (0.59): the owner builds `keyFilter` inline.
  const keySetSig = keyFilter ? keyFilter.keys.map(String).join("\u0000") : null;
  const keySetColumn = keyFilter?.column;
  const filtered = useMemo(() => {
    if (serverRows) return rows;
    let result = rows;
    if (keySetSig !== null) {
      const set = new Set(keySetSig.split("\u0000"));
      result = result.filter((row) => set.has(String(rowKey(row))));
    }
    for (const col of columns) {
      // The set wins over its column's own filter (a link's `f.id` beside `ids`).
      if (col.key === keySetColumn) continue;
      const state = filters[col.key];
      if (!state || !isFilterActive(state)) continue;
      // One matcher per filter, its query folded once (0.52 code review, data-table-filters.ts).
      result = result.filter(rowMatcher(col, state, locale));
    }
    return result;
    // `rowKey` is written inline at every call site; the set by its signature.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, columnSig, filters, serverRows, locale, keySetSig, keySetColumn]);

  const sorted = useMemo(() => {
    if (serverRows) return filtered;
    // Priority chain: the first sort key that distinguishes two rows wins;
    // nulls sort last for that key regardless of direction (as before).
    const chain = sorts
      .map((s) => {
        const col = columns.find((c) => c.key === s.key);
        return col?.sortBy ? { sortBy: col.sortBy, dir: s.dir } : null;
      })
      .filter((c): c is { sortBy: (row: T) => string | number | null | undefined; dir: "asc" | "desc" } => c !== null);
    if (!chain.length) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      for (const { sortBy, dir } of chain) {
        const av = sortBy(a);
        const bv = sortBy(b);
        if (av == null && bv == null) continue;
        if (av == null) return 1;
        if (bv == null) return -1;
        // The order `compareSortValues` exports (0.52): one rule, here and in an app's
        // own list beside the table. Nulls are last above, in either direction.
        const order = compareSortValues(av, bv, locale);
        if (order !== 0) return dir === "asc" ? order : -order;
      }
      return 0;
    });
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, sorts, columnSig, serverRows, locale]);

  const shape = tableRows({ ...input, rowCount: sorted.length });
  const { wholeList, safePage, effectivePageSize } = shape;
  // Memoised (refactor audit 2026-10-30, DSP-19): the fit, the rows' window and the
  // range selection compare the page's rows by identity, and a fresh `slice(…)` on every
  // render of a paginated table — the default — had the fit lay the whole table out on a
  // ticked box, a keystroke, any parent render.
  const slice = useMemo(
    () =>
      wholeList ? sorted : sorted.slice(safePage * effectivePageSize, safePage * effectivePageSize + effectivePageSize),
    [wholeList, sorted, safePage, effectivePageSize],
  );

  // `headGroups` (0.66, live #536): unless the rows are narrowed; on the page with the anchor,
  // or the first. Not over the first load's Loading row: "no rows" while the first page is in
  // flight is no claim the table can make.
  const heads = !shape.narrowed && !(shape.isLoading && slice.length === 0) && headGroups?.length ? headGroups : null;

  // A level's declared groups with no rows (0.59, keksdose live #504), where `declaresEmpty`
  // says the table knows they ARE empty. Placed over ALL the rows, so a page draws the ones
  // that fall on it (`emptyGroupsIn`) and a group on another page is no empty one here.
  const emptyGroupsOf = (level: DataTableGroupBy<T> | null | undefined, from: number, to: number) =>
    shape.declaresEmpty && level?.keys
      ? emptyGroupsIn(placeEmptyGroups(sorted, level.key, level.keys), from, to, sorted.length)
      : [];

  return { ...shape, columnSig, keySetSig, selectOptionsByKey, filtered, sorted, slice, heads, emptyGroupsOf };
}

// ---------- The commands (refactor audit 2026-12-08, TBL-4 step B) ----------

/** How long a filter's "n of m rows" waits for the typing to pause (DSP-23 d): longer than
 *  the gap between two keystrokes, short enough to answer the word just typed. */
const FILTER_ANNOUNCE_DELAY_MS = 500;

const flipDir = (d: SortDir): SortDir => (d === "asc" ? "desc" : "asc");

export interface TableCommandsInput<T> extends Pick<
  DataTableProps<T>,
  "onSortsChange" | "onFiltersChange" | "onPageSizeChange" | "keyFilter" | "serverPagination"
> {
  columns: readonly DataTableColumn<T>[];
  labels: DataTableLabels;
  /** The table's live region (use-announce.ts). */
  announce: (message: string) => void;
  multiSort: boolean;
  sortCycle: SortCycle;
  /** The table's state (use-table-state.ts). */
  sorts: readonly SortState[];
  filters: FilterState;
  setInternalSorts: Dispatch<SetStateAction<SortState[]>>;
  setInternalFilters: Dispatch<SetStateAction<FilterState>>;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  /** The row model's (useTableRows). */
  isServer: boolean;
  serverRows: boolean;
  totalPages: number;
  clearableFilterKeys: readonly string[];
  keySetSig: string | null;
  /** The rows the filters let through, and the rows given: the count a filter says. */
  shownCount: number;
  rowCount: number;
}

export interface TableCommands {
  /** A header's sort button: the cycle's next step, Shift adding a criterion. */
  toggleSort: (key: string, shiftKey: boolean) => void;
  /** The phone sort control's pick: a column, or `null` for the rows' own order. */
  pickSort: (key: string | null) => void;
  /** …and its direction button. */
  flipSort: () => void;
  setFilterValue: (key: string, value: FilterValue) => void;
  clearFilter: (key: string) => void;
  clearAllFilters: () => void;
  /** To a page, 0-based. */
  goToPage: (p: number) => void;
  /** The pager's page-size select, `undefined` where the server's page size is not the
   *  owner's to change. */
  changePageSize: ((pageSize: number) => void) | undefined;
}

/**
 * What changes the table's sort, filters and page, for the header, the phone's controls and
 * the pagers alike: to the owner when it holds the state, else into the table's own, with
 * what the live region says (refactor audit 2026-12-08, TBL-4 step B). Called where the
 * commands were written inline, so the filter count's effects keep their place among
 * DataTable's.
 */
export function useTableCommands<T>({
  columns,
  labels,
  announce,
  multiSort,
  sortCycle,
  sorts,
  filters,
  setInternalSorts,
  setInternalFilters,
  setPage,
  setPageSize,
  onSortsChange,
  onFiltersChange,
  onPageSizeChange,
  keyFilter,
  serverPagination,
  isServer,
  serverRows,
  totalPages,
  clearableFilterKeys,
  keySetSig,
  shownCount,
  rowCount,
}: TableCommandsInput<T>): TableCommands {
  const toggleSort = (key: string, shiftKey: boolean) => {
    const col = columns.find((c) => c.key === key);
    // The cycle is the table's, the first direction the column's. The announcement
    // below reads the RESULT, so it can never describe a step the cycle did not take.
    const next = nextSorts(sorts, key, multiSort && shiftKey, {
      firstDir: col?.firstSort,
      cycle: sortCycle,
    });
    commitSorts(next, key);
  };

  // Header clicks and the phone sort control (`mobileSort`) land here alike, so both
  // go through the same owner and say the same thing.
  const commitSorts = (next: SortState[], key: string) => {
    const col = columns.find((c) => c.key === key);
    if (onSortsChange) onSortsChange(next);
    else setInternalSorts(next);

    // Announce the column the user just pressed, not `next[0]`: a shift-click adds a
    // criterion BEHIND the existing one, and answering "Sorted by Date" to a click on
    // Name misreports what the click did. The third click drops the column entirely,
    // which is the state a user is most likely to have reached by accident.
    const name = col ? columnLabel(col, labels) : key;
    const entry = next.find((s) => s.key === key);
    announce(
      !entry
        ? labels.sortCleared(name)
        : entry.dir === "asc"
          ? labels.sortedAscending(name)
          : labels.sortedDescending(name),
    );
  };

  const pickSort = (key: string | null) => {
    if (key === null) {
      if (sorts.length > 0) commitSorts([], sorts[0].key);
      return;
    }
    if (sorts[0]?.key === key) return;
    // A newly picked column starts where its header's first click would.
    const col = columns.find((c) => c.key === key);
    commitSorts([{ key, dir: col?.firstSort ?? "asc" }], key);
  };

  const flipSort = () => {
    if (sorts.length === 0) return;
    commitSorts(
      sorts.map((s, i) => (i === 0 ? { ...s, dir: flipDir(s.dir) } : s)),
      sorts[0].key,
    );
  };

  const setFilterValue = (key: string, value: FilterValue) => {
    if (onFiltersChange) {
      onFiltersChange({ ...filters, [key]: value });
      // No `setPage(0)` here: the page resets when the new value comes back in
      // through the prop — see the controlled reset in useTableState. Resetting now
      // would move to page 1 for a change the owner may yet refuse.
      return;
    }
    setInternalFilters((s) => ({ ...s, [key]: value }));
    setPage(0);
  };

  const clearFilter = (key: string) => {
    // The set's column clears the set with it (0.59): the owner drops `?ids=`.
    if (keyFilter && key === keyFilter.column) keyFilter.onClear();
    if (onFiltersChange) {
      const rest = { ...filters };
      delete rest[key];
      onFiltersChange(rest);
      return;
    }
    setInternalFilters((s) => {
      const rest = { ...s };
      delete rest[key];
      return rest;
    });
    setPage(0);
  };

  // Clear every column filter at once (drives the mobile filter sheet's
  // "clear all"). Only touches keys the table actually exposes as filters.
  const clearAllFilters = () => {
    keyFilter?.onClear();
    const keys = clearableFilterKeys;
    if (!keys.length) return;
    if (onFiltersChange) {
      const rest = { ...filters };
      for (const k of keys) delete rest[k];
      onFiltersChange(rest);
      return;
    }
    setInternalFilters((s) => {
      const rest = { ...s };
      for (const k of keys) delete rest[k];
      return rest;
    });
    setPage(0);
  };

  // The result count only exists AFTER the table has re-filtered, so the sentence is
  // spoken from the render that produced the new number rather than from the handler
  // that changed the filter. Keyed on a serialised copy of the filter state, for two
  // reasons: a controlled `filters` prop arrives with a fresh identity on every
  // parent render, and a change the OWNER makes (a saved view applied, a filter chip
  // dismissed outside the table) moves the same rows and deserves the same sentence.
  // The set (0.59) is a filter too: clearing it says the count.
  const filterKey = useMemo(() => JSON.stringify([filters, keySetSig]), [filters, keySetSig]);
  // Seeded with the mount value: a live region that speaks on first paint talks over
  // the page the user has just opened, and every table on that page does it at once.
  const announcedFilterKey = useRef(filterKey);
  // Spoken once the typing pauses (refactor audit 2026-10-30, DSP-23 d): every keystroke
  // in a text filter is a new filter, and "12 of 137 rows" on each one — through the live
  // region's 50 ms reset — talked over the very letters being typed. The count is read
  // when the sentence goes out, so it is the rows the pause left on screen.
  const filterSpeech = useRef({ shown: shownCount, total: rowCount, labels });
  useLayoutEffect(() => {
    filterSpeech.current = { shown: shownCount, total: rowCount, labels };
  });
  const filterTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(filterTimer.current), []);
  useEffect(() => {
    if (announcedFilterKey.current === filterKey) return;
    announcedFilterKey.current = filterKey;
    // A server-paginated table does not do the filtering: the matching rows arrive on
    // some later render from the caller, and `serverPagination.total` is ALREADY the
    // filtered total — so the "n of m" sentence has no second number to give here.
    // Saying nothing is better than announcing the page size as a result count.
    if (serverRows) return;
    clearTimeout(filterTimer.current);
    filterTimer.current = setTimeout(() => {
      const { shown, total, labels: words } = filterSpeech.current;
      announce(words.filterResults(shown, total));
    }, FILTER_ANNOUNCE_DELAY_MS);
  }, [filterKey, serverRows, announce]);

  // 1-based, because that is what the page strip shows and what a person says.
  const goToPage = (p: number) => {
    if (isServer) serverPagination!.onPageChange(p);
    else setPage(p);
    announce(labels.pageChanged(p + 1, totalPages));
  };

  const changePageSize = isServer
    ? serverPagination!.onPageSizeChange
    : (n: number) => {
        // To the owner when it holds the page size, as `commitSorts` does.
        if (onPageSizeChange) onPageSizeChange(n);
        else setPageSize(n);
        setPage(0);
      };

  return {
    toggleSort,
    pickSort,
    flipSort,
    setFilterValue,
    clearFilter,
    clearAllFilters,
    goToPage,
    changePageSize,
  };
}
