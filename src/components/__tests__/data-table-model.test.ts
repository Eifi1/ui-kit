import { describe, expect, it } from "vitest";

import type { DataTableColumn } from "../data-table";
import { tableRows, type TableRowsInput } from "../data-table-model";

/**
 * DataTable's row model, the pure part (refactor audit 2026-12-08, TBL-4 step A): the page
 * geometry for each way a table gets its rows, where the page stands in the list (TBL-1), and
 * which filters are in force (TBL-2). The rows themselves — filtered, sorted, paged — are
 * pinned through the table by data-table-filters, -sort, -key-filter, -server-rows and the
 * structure snapshot.
 */

interface Row {
  id: number;
  name: string;
}

const COLUMNS: DataTableColumn<Row>[] = [
  { key: "name", header: "Name", cell: (r) => r.name, filter: { type: "text", getValue: (r) => r.name } },
  {
    key: "kind",
    header: "Kind",
    cell: () => null,
    filter: { type: "select", getValue: () => "a" },
  },
  { key: "note", header: "Note", cell: () => null },
  { key: "id", header: "#", cell: (r) => String(r.id), filter: { type: "number", getValue: (r) => r.id } },
];

const base: TableRowsInput<Row> = {
  columns: COLUMNS,
  serverPagination: undefined,
  serverRows: undefined,
  loadMore: undefined,
  paginated: true,
  page: 0,
  pageSize: 10,
  rowCount: 23,
  filters: {},
  filtersControlled: false,
  hasFilterCallback: false,
  keyFilter: undefined,
};
const more = (hasMore: boolean) => ({ hasMore, onLoadMore: () => {} });
const server = (page: number, extra: { isLoading?: boolean } = {}) => ({
  page,
  pageSize: 10,
  total: 45,
  onPageChange: () => {},
  ...extra,
});
const geometry = (input: Partial<TableRowsInput<Row>>) => {
  const r = tableRows({ ...base, ...input });
  return {
    isServer: r.isServer,
    serverRows: r.serverRows,
    unpaged: r.unpaged,
    wholeList: r.wholeList,
    effectivePageSize: r.effectivePageSize,
    totalPages: r.totalPages,
    safePage: r.safePage,
    pageFrom: r.pageFrom,
    paginationTotal: r.paginationTotal,
    paginationPageSize: r.paginationPageSize,
  };
};

describe("tableRows: the page geometry", () => {
  it("client rows, paged: the page's cut of the rows", () => {
    expect(geometry({ page: 1 })).toEqual({
      isServer: false,
      serverRows: false,
      unpaged: false,
      wholeList: false,
      effectivePageSize: 10,
      totalPages: 3,
      safePage: 1,
      pageFrom: 10,
      paginationTotal: 23,
      paginationPageSize: 10,
    });
  });

  it("client rows: a page past the last is the last, and no rows are one page", () => {
    expect(geometry({ page: 7 })).toMatchObject({ safePage: 2, pageFrom: 20 });
    expect(geometry({ page: 3, rowCount: 0 })).toMatchObject({ totalPages: 1, safePage: 0, pageFrom: 0 });
  });

  it("the page size `Infinity` (all): one page of every row", () => {
    expect(geometry({ pageSize: Infinity, page: 2 })).toMatchObject({
      unpaged: false,
      wholeList: true,
      effectivePageSize: 23,
      totalPages: 1,
      safePage: 0,
      pageFrom: 0,
      paginationPageSize: Infinity,
    });
    expect(geometry({ pageSize: Infinity, rowCount: 0 })).toMatchObject({ effectivePageSize: 1, totalPages: 1 });
  });

  it("`paginated={false}`: unpaged, one page of every row", () => {
    expect(geometry({ paginated: false, page: 1 })).toMatchObject({
      unpaged: true,
      wholeList: true,
      effectivePageSize: 23,
      totalPages: 1,
      safePage: 0,
      pageFrom: 0,
    });
  });

  it("`serverPagination`: the server's page, its total and page size, clamped to its pages", () => {
    expect(geometry({ serverPagination: server(2), pageSize: 25 })).toEqual({
      isServer: true,
      serverRows: true,
      unpaged: false,
      wholeList: true,
      effectivePageSize: 10,
      totalPages: 5,
      safePage: 2,
      pageFrom: 0,
      paginationTotal: 45,
      paginationPageSize: 10,
    });
    expect(geometry({ serverPagination: server(9) })).toMatchObject({ safePage: 4 });
    expect(geometry({ serverPagination: server(-1) })).toMatchObject({ safePage: 0 });
    expect(tableRows({ ...base, serverPagination: server(0, { isLoading: true }) }).isLoading).toBe(true);
    expect(tableRows({ ...base, serverPagination: server(0) }).isLoading).toBe(false);
  });

  it("`loadMore`: server rows, unpaged, every row held on the one page", () => {
    expect(geometry({ loadMore: more(true) })).toMatchObject({
      isServer: false,
      serverRows: true,
      unpaged: true,
      wholeList: true,
      totalPages: 1,
      pageFrom: 0,
    });
    // `serverRows={false}` beside it: the table filters and sorts what it holds.
    expect(geometry({ loadMore: more(true), serverRows: false })).toMatchObject({
      serverRows: false,
      unpaged: true,
    });
  });

  it("`serverRows` alone: unpaged, as the owner sends what there is", () => {
    expect(geometry({ serverRows: true })).toMatchObject({ isServer: false, serverRows: true, unpaged: true });
  });
});

describe("tableRows: the head of the list, per layout (TBL-1)", () => {
  const heads = (input: Partial<TableRowsInput<Row>>) => {
    const r = tableRows({ ...base, ...input });
    return [r.desktopAtHead, r.phoneAtHead];
  };

  it("client rows: the desktop on its first page; the phone's cards always start there", () => {
    expect(heads({ page: 0 })).toEqual([true, true]);
    expect(heads({ page: 1 })).toEqual([false, true]);
    expect(heads({ paginated: false, page: 1 })).toEqual([true, true]);
  });

  it("server pages: the first only, on both layouts, though every page starts at its row 0", () => {
    expect(heads({ serverPagination: server(0) })).toEqual([true, true]);
    expect(heads({ serverPagination: server(1) })).toEqual([false, false]);
  });
});

describe("tableRows: the filters in force (TBL-2)", () => {
  const on = { name: { type: "text" as const, q: "al" } };
  const keys = (cols: DataTableColumn<Row>[]) => cols.map((c) => c.key);
  const accounting = (input: Partial<TableRowsInput<Row>>) => {
    const r = tableRows({ ...base, ...input });
    return {
      active: keys(r.activeFilterCols),
      clearable: r.clearableFilterKeys,
      narrowed: r.narrowed,
      declaresEmpty: r.declaresEmpty,
    };
  };

  it("client rows: a filter that is on narrows; one that is empty does not", () => {
    expect(accounting({ filters: on })).toEqual({
      active: ["name"],
      clearable: ["name", "kind", "id"],
      narrowed: true,
      declaresEmpty: false,
    });
    expect(accounting({ filters: { name: { type: "text", q: "" } } })).toEqual({
      active: [],
      clearable: ["name", "kind", "id"],
      narrowed: false,
      declaresEmpty: true,
    });
  });

  it("a state for a column without a filter is no filter", () => {
    expect(accounting({ filters: { note: { type: "text", q: "x" } } })).toMatchObject({ active: [], narrowed: false });
  });

  it("server rows without `onFiltersChange`: a stale saved filter is in force nowhere and narrows nothing", () => {
    expect(accounting({ loadMore: more(false), filters: on })).toEqual({
      active: [],
      clearable: [],
      narrowed: false,
      declaresEmpty: true,
    });
  });

  it("server rows with `onFiltersChange`: the owner applies it", () => {
    expect(accounting({ loadMore: more(false), filters: on, hasFilterCallback: true })).toEqual({
      active: ["name"],
      clearable: ["name", "kind", "id"],
      narrowed: true,
      declaresEmpty: false,
    });
  });

  it("filters the owner hands in narrow, callback or none", () => {
    expect(accounting({ loadMore: more(false), filters: on, filtersControlled: true })).toMatchObject({
      active: [],
      narrowed: true,
      declaresEmpty: false,
    });
  });

  it("the set narrows, and its column's own filter is not counted beside it", () => {
    const keyFilter = { keys: [1, 2], column: "id", onClear: () => {} };
    expect(accounting({ keyFilter, filters: { id: { type: "number", min: "1", max: "", abs: false } } })).toMatchObject(
      { active: [], clearable: ["name", "kind", "id"], narrowed: true, declaresEmpty: false },
    );
  });

  it("declared empty groups: not under `serverPagination`, nor while `loadMore` has more", () => {
    expect(accounting({ serverPagination: server(0) }).declaresEmpty).toBe(false);
    expect(accounting({ loadMore: more(true) }).declaresEmpty).toBe(false);
    expect(accounting({ loadMore: more(false) }).declaresEmpty).toBe(true);
    expect(accounting({}).declaresEmpty).toBe(true);
  });
});
