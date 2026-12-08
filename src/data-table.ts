// `@eifi1/ui-kit/data-table` — the table suite. Deprecated in 0.72, removed in 0.73.
//
// A re-slicing of the main barrel, not a new API, with no chunk number behind it (the bar is
// CONTRIBUTING's "feature area") and no importer in any app or branch: an unbundled build
// with `sideEffects` tree-shakes `import { DataTable } from "@eifi1/ui-kit"` already, and a
// slice helps only an `import()` of itself, which nobody writes for this one (refactor audit
// 2026-12-08, API-5).
//
// Every name is listed and tagged here, because a tag cannot sit on an `export *`; and the
// barrel names these modules itself, because it re-exported this file whole, and a tag on a
// specifier here would then strike the barrel's name through as well.
//
// It imports `react-router` (a peer dependency), but since 0.49 (KIT-3) a Router is needed
// only for a table with `urlSync`: without it DataTable keeps its view in local state alone.

export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DEFAULT_DATA_TABLE_LABELS,
} from "./components/data-table-labels";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableLabels,
} from "./components/data-table-labels";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  normalizeSorts,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  encodeSorts,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  decodeSorts,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  compareSortValues,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  nextSorts,
} from "./components/data-table-sort";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SortDir,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SortState,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SortCycle,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SortStepOptions,
} from "./components/data-table-sort";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  resolveFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  isFilterActive,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  numberBound,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  rowMatches,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  defaultFilterState,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  encodeFilterValue,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  decodeFilterValueOfType,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  decodeFilterValue,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  textFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  selectFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  dateFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  numberFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  filterHref,
} from "./components/data-table-filters";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  ColumnFilter,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  FilterValue,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableKeyFilter,
} from "./components/data-table-filters";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  PAGE_SIZE_OPTIONS,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  Pagination,
} from "./components/data-table-pagination";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  FilterPopover,
} from "./components/data-table-filter-popover";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTable,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DEFAULT_DATA_TABLE_SORT_LABELS,
} from "./components/data-table";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableSortLabels,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableColumn,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableCellProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableHeadProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  ServerPagination,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  FilterState,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  MobileSwipeActions,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableDensity,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableChrome,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableRowAction,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableDesktopSwipeActions,
} from "./components/data-table";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableGroupBy,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableLoadMore,
} from "./components/data-table-groups";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DataTableVirtualize,
} from "./components/data-table-virtual";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  BooleanMark,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  booleanColumn,
} from "./components/data-table-cells";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  BooleanMarkProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  BooleanColumnOptions,
} from "./components/data-table-cells";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  useTableUrlState,
} from "./components/use-table-state";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  TableUrlState,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  TableUrlSync,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  TableUrlStateProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  UseTableUrlStateOptions,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  UseTableUrlStateReturn,
} from "./components/use-table-state";
