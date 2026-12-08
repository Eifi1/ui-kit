import { useMemo } from "react";
import type { DataTableColumn, FilterState, ServerPagination } from "./data-table";
import type { DataTableLoadMore } from "./data-table-groups";
import { isFilterActive, resolveFilter, rowMatches } from "./data-table-filters";
import type { DataTableKeyFilter, FilterValue } from "./data-table-filters";
import { filterInForce } from "./data-table-shared";
import { compareSortValues, type SortState } from "./data-table-sort";
import { matchesSearch, searchWords } from "../lib/text-match";

// DataTable's row model (refactor audit 2026-12-08, TBL-4 step A): which rows the table
// holds, filters, sorts and pages, where the page stands in the list, and which filters are
// in force. Out of the DataTable function, where it was written inline and partly twice:
// TBL-1 had two answers to "where does the list start" 120 lines apart, and TBL-2 six copies
// of "is this filter in force". A pure `tableRows` for the geometry and the filter
// accounting, unit-tested; `useTableRows` around it with the memos the rows go through.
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

  return { ...shape, columnSig, keySetSig, selectOptionsByKey, filtered, sorted, slice, heads };
}
