import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import type { DataTableColumn, DataTableDensity, DataTableProps } from "./data-table";
import { ColumnSettingsPanel } from "./data-table-column-settings";
import { GROW_CELL_CLASS, GROW_PEER_CELL_CLASS, useColumnFit } from "./data-table-fit";
import { HiddenFilterLine } from "./data-table-filter-popover";
import {
  DataTableEmptyGroupLine,
  DataTableGroupBand,
  DataTableLoadMoreFooter,
  emptyGroupLine,
  groupBodyKeys,
  groupRows,
  placeHeadGroups,
  useGroupBandTops,
  withEmptyGroups,
  type DataTableGroupBy,
  type RowGroup,
} from "./data-table-groups";
import { DataTableHead } from "./data-table-head";
import { DataTableLeadingRow } from "./data-table-leading-row";
import { keepsOwnClicks } from "./data-table-mobile";
import type { TableRowModel } from "./data-table-model";
import { Pagination } from "./data-table-pagination";
import { useColumnResize } from "./data-table-resize";
import { DataTableRow } from "./data-table-row";
import { isTableOwnColumn } from "./data-table-row-actions";
import { columnLabel, LoadingText, logicalAlign, type DataTableView } from "./data-table-shared";
import {
  VIRTUAL_SELECT_COL,
  useRowWindow,
  type DataTableVirtualize,
  type RowWindow,
  type VirtualGroup,
} from "./data-table-virtual";
import { cn } from "../lib/cn";
import { useEdgeFade } from "../lib/strip-fade";

// DataTable's desktop layout, the table (refactor audit 2026-12-08, TBL-4 step D): its JSX —
// the hidden-filter lines, the scroller, the table with its head, bodies, bands and totals,
// the load-more footer, the pager and the Columns panel — and the plan of its bodies. Out of
// the DataTable function, where every feature since 0.66 touched it in several hunks.
//
// The hooks it needs are `useDesktopLayout`'s, and DataTable calls that, unconditionally and
// before the focus return's check: the fit's keep outlives a crossing of `md` (it is
// promised "for as long as the table is mounted"), and the focus return's `settle()` runs
// after the row window has set its focus mover. The view renders what they return
// (`DesktopLayout`) and what DataTable prepared for both layouts (`DataTableView`).

/**
 * A totals-row cell: pinned to the scroller's bottom edge, on the header's surface.
 * The rule above it is an inset shadow rather than a `border-t`: the table collapses
 * its borders, and a collapsed border belongs to the TABLE, not the cell, so it stays
 * behind at the bottom of the rows while the sticky cell rides over them.
 */
const FOOTER_CELL = "sticky bottom-0 z-10 bg-surface-2 shadow-[inset_0_2px_0_var(--border-strong)]";

// `virtualize`'s constants (0.48.2): the band levels a group's `<tbody>` opens with.
const NO_BANDS: readonly (1 | 2)[] = [];
const BAND_1: readonly (1 | 2)[] = [1];
const BAND_2: readonly (1 | 2)[] = [2];
const BAND_1_2: readonly (1 | 2)[] = [1, 2];
const NO_VIRTUAL_OPTIONS: DataTableVirtualize = {};

/** The desktop's bodies, planned from the rows on screen (see {@link planDesktopBodies}). */
export interface DesktopBodies<T> {
  /** The bands' groups (`groupBy`), the declared empty ones and the head's among them;
   *  `null` ungrouped or off the desktop. */
  groups: RowGroup<T>[] | null;
  /** A declared empty group is drawn: it stands where the table's empty row would. */
  emptyGroups: boolean;
  /** Each group's `<tbody>` keys. */
  bodyKeys: string[][] | null;
  /** Under `virtualize`: one run per innermost group, with its bands, and its body's key. */
  virtualGroups: VirtualGroup[];
  virtualBands: { g1: RowGroup<T>; g2: RowGroup<T> | null }[];
  virtualBodyKeys: string[];
  /** Under `virtualize`: the open rows' indices. */
  expanded: number[];
  /** The header cells' keys, the selection column's first, and the ones the lock may hold. */
  colKeys: string[];
  lockable: Set<string>;
}

/**
 * The desktop table's bodies (refactor audit 2026-12-08, TBL-4 step D): its groups — the
 * bands over the rows on screen, a level's declared empty groups, the head's days — their
 * `<tbody>` keys, and under `virtualize` the row window's runs, open rows and columns. Pure;
 * what DataTable wrote inline between its hooks.
 */
export function planDesktopBodies<T>({
  isMdUp,
  levels,
  model,
  virtualize,
  virtualOn,
  isExpanded,
  expandedRow,
  selectionColumn,
  visibleColumns,
  widths,
}: Pick<DataTableProps<T>, "virtualize" | "isExpanded" | "expandedRow"> & {
  isMdUp: boolean;
  levels: readonly DataTableGroupBy<T>[];
  model: Pick<TableRowModel<T>, "slice" | "pageFrom" | "heads" | "desktopAtHead" | "emptyGroupsOf">;
  /** `virtualize` windows the rows: on the desktop, with rows to window. */
  virtualOn: boolean;
  /** The table has `selection`, and its column. */
  selectionColumn: boolean;
  visibleColumns: readonly DataTableColumn<T>[];
  widths: Record<string, number>;
}): DesktopBodies<T> {
  const { slice, pageFrom, heads, desktopAtHead, emptyGroupsOf } = model;
  // The desktop's bands (0.48, keksdose dev #605), over the rows on screen: a level's declared
  // empty groups among them (the row model's `emptyGroupsOf`), and the `headGroups` paths at
  // the head of the list (`placeHeadGroups`, with the model's `desktopAtHead`, TBL-1).
  const desktopGroups =
    isMdUp && levels.length > 0
      ? (() => {
          const groups = withEmptyGroups(
            groupRows(slice, levels),
            virtualize ? [] : emptyGroupsOf(levels[0], pageFrom, pageFrom + slice.length),
            pageFrom,
          );
          return heads ? placeHeadGroups(groups, heads, levels.length as 1 | 2, desktopAtHead) : groups;
        })()
      : null;
  const desktopEmptyGroups = !!desktopGroups?.some((g) => g.empty || !!g.children?.some((c) => c.empty));
  // Each group's `<tbody>` keys: its key and run, not its first row's index (DSP-1).
  const bodyKeys = desktopGroups ? groupBodyKeys(desktopGroups) : null;
  // ---- Row windowing ---- (0.48.2, keksdose dev #632; data-table-virtual.ts)
  // One run per innermost group, with its bands (`virtualOn` is DataTable's, with the rows' context).
  const virtualGroups: VirtualGroup[] = [];
  const virtualBands: { g1: RowGroup<T>; g2: RowGroup<T> | null }[] = [];
  // In `virtualGroups`' order: one per first-level group without children, else per child.
  const virtualBodyKeys = bodyKeys?.flat() ?? [];
  if (virtualOn) {
    if (!desktopGroups) virtualGroups.push({ start: 0, end: slice.length, bands: NO_BANDS, first: 0 });
    else
      for (const g1 of desktopGroups) {
        const first = virtualGroups.length;
        if (!g1.children) {
          virtualGroups.push({ start: g1.start, end: g1.start + g1.rows.length, bands: BAND_1, first });
          virtualBands.push({ g1, g2: null });
          continue;
        }
        g1.children.forEach((g2, j) => {
          virtualGroups.push({
            start: g2.start,
            end: g2.start + g2.rows.length,
            bands: j === 0 ? BAND_1_2 : BAND_2,
            first,
          });
          virtualBands.push({ g1, g2 });
        });
      }
  }
  const expandedIndices: number[] = [];
  if (virtualOn && isExpanded && expandedRow) slice.forEach((r, i) => isExpanded(r) && expandedIndices.push(i));
  const virtualColKeys = [...(selectionColumn ? [VIRTUAL_SELECT_COL] : []), ...visibleColumns.map((c) => c.key)];
  const virtualLockable = new Set(
    virtualColKeys.filter((k) => !widths[k] && !visibleColumns.some((c) => c.key === k && c.grow)),
  );
  return {
    groups: desktopGroups,
    emptyGroups: desktopEmptyGroups,
    bodyKeys,
    virtualGroups,
    virtualBands,
    virtualBodyKeys,
    expanded: expandedIndices,
    colKeys: virtualColKeys,
    lockable: virtualLockable,
  };
}

/**
 * What the fit and the column lock measure the table again for, built side by side from one
 * record (refactor audit 2026-12-08, TBL-4 step D): the fit's `content`, compared item by
 * item, and the lock's `resetKey`. An input that changes the columns' widths belongs in both,
 * or is left out of one on purpose: the lock's has no `locale`, which the fit's has (0.52
 * code review). After a locale switch under `virtualize` the lock keeps the old header widths
 * until the fit's own column change drops it — a flicker at most, which heals itself; adding
 * it waits for scripts/register-fit-frames.mjs, which measures the two in Chromium (the
 * audit's "Later").
 */
function measureKeys<T>({
  slice,
  rowKey,
  columnSig,
  hiddenCols,
  widths,
  density,
  large,
  locale,
}: {
  slice: readonly T[];
  rowKey: (row: T) => string | number;
  columnSig: string;
  hiddenCols: Set<string>;
  widths: Record<string, number>;
  density: DataTableDensity;
  large: boolean;
  locale: string | undefined;
}): { fitContent: readonly unknown[]; lockKey: string } {
  return {
    // Measured only when one of these changed (0.48.2): not on a ticked box. The columns
    // by their keys (DSP-19): an inline `columns={…}` is a new array every render. The
    // locale (0.52 code review, data-table.tsx): the cells' dates, numbers and the kit's
    // words follow it under the same rows and keys; the fit adds the headers' drawn text.
    fitContent: [slice, columnSig, hiddenCols, widths, density, large, locale],
    lockKey: `${Object.entries(widths).join(";")}|${density}|${large}|${slice.length}:${
      slice.length ? `${rowKey(slice[0])}:${rowKey(slice[slice.length - 1])}` : ""
    }`,
  };
}

export interface DesktopLayoutInput<T> extends Pick<
  DataTableProps<T>,
  "rowKey" | "expandedRow" | "isExpanded" | "loadMore" | "leadingRow" | "virtualize"
> {
  /** The desktop table is shown (`usePhoneLayout()` says no phone). */
  isMdUp: boolean;
  model: TableRowModel<T>;
  columns: readonly DataTableColumn<T>[];
  /** The person's hidden columns, and the widths React renders the columns at (useTableState). */
  hiddenCols: Set<string>;
  widths: Record<string, number>;
  setWidths: Dispatch<SetStateAction<Record<string, number>>>;
  headRefs: Map<string, HTMLTableCellElement>;
  levels: readonly DataTableGroupBy<T>[];
  density: DataTableDensity;
  compact: boolean;
  large: boolean;
  locale: string | undefined;
  edgeFade: boolean;
  leadingRowSticky: boolean;
  /** The table has `selection`, and its column. */
  selectionColumn: boolean;
  /** The totals row is drawn. */
  showFooter: boolean;
  /** `virtualize` windows the rows (DataTable's, which the rows' context reads too). */
  virtualOn: boolean;
  tableRef: RefObject<HTMLTableElement | null>;
  /** Where the window's focus mover goes, for the rows' arrows and the focus return. */
  focusRowRef: RefObject<((index: number) => void) | undefined>;
  /** The roving tab stop's row: the window keeps it drawn. */
  tabRowKey: string | number | null;
}

export interface DesktopLayout<T> {
  /** The desktop scroller. */
  scrollerRef: RefObject<HTMLDivElement | null>;
  /** The columns the fit leaves out for width, and the Columns panel's keep. */
  autoHidden: Set<string>;
  keepColumn: (key: string, on: boolean) => void;
  /** The columns drawn: not hidden by the person, not left out for width. */
  visibleColumns: DataTableColumn<T>[];
  /** The resize handles' (data-table-resize.ts). */
  startResize: ReturnType<typeof useColumnResize<T>>["startResize"];
  moveResize: ReturnType<typeof useColumnResize<T>>["moveResize"];
  finishResize: ReturnType<typeof useColumnResize<T>>["finishResize"];
  autoSizeAll: () => void;
  /** `edgeFade`'s props for the scroller. */
  edgeFadeProps: ReturnType<typeof useEdgeFade>;
  bodies: DesktopBodies<T>;
  /** The bands' sticky offsets. */
  bandTops: ReturnType<typeof useGroupBandTops>;
  /** The row window under `virtualize`, else `null`. */
  rowWindow: RowWindow | null;
}

/**
 * The desktop table's hooks (refactor audit 2026-12-08, TBL-4 step D), in the order DataTable
 * called them: the fit, the columns drawn, the resize, the scroller's visible width, the edge
 * fade, the bands' offsets, the row window and its focus mover. Called by DataTable on both
 * layouts, before the focus return's check — never by the view, which mounts per layout: the
 * fit's keep lasts while the table is mounted, and `settle()` uses the mover set here.
 */
export function useDesktopLayout<T>({
  isMdUp,
  model,
  rowKey,
  columns,
  hiddenCols,
  widths,
  setWidths,
  headRefs,
  levels,
  density,
  compact,
  large,
  locale,
  edgeFade,
  expandedRow,
  isExpanded,
  loadMore,
  leadingRow,
  leadingRowSticky,
  virtualize,
  selectionColumn,
  showFooter,
  virtualOn,
  tableRef,
  focusRowRef,
  tabRowKey,
}: DesktopLayoutInput<T>): DesktopLayout<T> {
  const { slice, columnSig } = model;
  // `edgeFade` (0.25) on the desktop scroller; the phone list never scrolls sideways.
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const { fitContent, lockKey } = measureKeys({
    slice,
    rowKey,
    columnSig,
    hiddenCols,
    widths,
    density,
    large,
    locale,
  });

  // 0.48 (keksdose live #451): the `fitPriority` columns the table's width leaves out
  // (data-table-fit.ts). Desktop only; the scroller is read after render.
  // Large and Extra large: read by DataTable, as the fit re-measures when it changes.
  const { autoHidden, keep: keepColumn } = useColumnFit({
    columns,
    hiddenCols,
    headRefs,
    scroller: () => scrollerRef.current,
    enabled: isMdUp,
    content: fitContent,
  });
  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.key) && !autoHidden.has(c.key)),
    [columns, hiddenCols, autoHidden],
  );

  // ---- Column resize ---- (data-table-resize.ts: pointer capture, one `setWidths` per
  // drag, and the page's cursor and selection handed back on an unmount mid-drag)
  const { startResize, moveResize, finishResize, autoSizeAll } = useColumnResize({
    headRefs,
    widths,
    setWidths,
    columns,
    // The columns left out for width have no header to measure either.
    hiddenCols: autoHidden.size > 0 ? new Set([...hiddenCols, ...autoHidden]) : hiddenCols,
  });

  // 0.47 (keksdose S4): the scroller's visible width, as `--dt-visible-w` on it, for the
  // expansion row's pinned content. Set on the element, not in state: a resize
  // re-renders nothing. Only a table that can expand a row measures.
  // The group bands and the load-more footer pin their content the same way (0.48).
  const measuresVisibleWidth = isMdUp && (!!expandedRow || levels.length > 0 || !!loadMore);
  useEffect(() => {
    const el = scrollerRef.current;
    if (!measuresVisibleWidth || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => el.style.setProperty("--dt-visible-w", `${el.clientWidth}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [measuresVisibleWidth]);
  const edgeFadeProps = useEdgeFade(scrollerRef, edgeFade && isMdUp);

  const bodies = planDesktopBodies({
    isMdUp,
    levels,
    model,
    virtualize,
    virtualOn,
    isExpanded,
    expandedRow,
    selectionColumn,
    visibleColumns,
    widths,
  });
  const bandTops = useGroupBandTops(
    tableRef,
    !!bodies.groups,
    `${levels.length}:${leadingRowSticky && !!leadingRow}:${bodies.groups?.[0]?.key ?? ""}`,
  );
  const rowWindow = useRowWindow({
    enabled: virtualOn,
    rows: slice,
    rowKey,
    groups: bodies.virtualGroups,
    expanded: bodies.expanded,
    pinnedKeys: [tabRowKey],
    scrollerRef,
    tableRef,
    options: typeof virtualize === "object" ? virtualize : NO_VIRTUAL_OPTIONS,
    compact,
    rowsBefore: 1 + (leadingRow ? 1 : 0),
    rowsAfter: showFooter ? 1 : 0,
    colKeys: bodies.colKeys,
    lockable: bodies.lockable,
    resetKey: lockKey,
  });
  // What `moveFocus` (in the rows' context, DataTable's) reaches: the window's focus mover.
  const focusRowAt = rowWindow?.focusRow;
  useLayoutEffect(() => {
    focusRowRef.current = focusRowAt;
  }, [focusRowAt, focusRowRef]);

  return {
    scrollerRef,
    autoHidden,
    keepColumn,
    visibleColumns,
    startResize,
    moveResize,
    finishResize,
    autoSizeAll,
    edgeFadeProps,
    bodies,
    bandTops,
    rowWindow,
  };
}

/** The public props the desktop table reads, by name: a new prop says which layout it is for. */
type DesktopPublicProps<T> = Pick<
  DataTableProps<T>,
  | "rowKey"
  | "onRowClick"
  | "rowHref"
  | "expandedRow"
  | "isExpanded"
  | "selection"
  | "caption"
  | "empty"
  | "leadingRow"
  | "loadMore"
  | "footerLabel"
  | "onFiltersChange"
  | "onSortsChange"
> &
  Required<Pick<DataTableProps<T>, "fillHeight" | "leadingRowSticky" | "maxBodyHeight" | "frame">>;

export interface DataTableDesktopProps<T> extends DesktopPublicProps<T> {
  view: DataTableView<T>;
  /** useDesktopLayout's, called by DataTable. */
  layout: DesktopLayout<T>;
  /** The table element: DataTable's, which the focus return and the window read. */
  tableRef: RefObject<HTMLTableElement | null>;
  /** The roving tab stop's row (DataTable's, from the focus return's lookup). */
  tabRowKey: string | number | null;
  /** The base of each open row's detail id, for its disclosure button's `aria-controls`. */
  detailIdBase: string;
  /** `chrome`'s: sort by more than one column, resize, the Columns panel. */
  multiSort: boolean;
  resizable: boolean;
  columnSettings: boolean;
  /** The table's state (use-table-state.ts): widths, hidden columns, the panel. */
  widths: Record<string, number>;
  setWidths: Dispatch<SetStateAction<Record<string, number>>>;
  headRefs: Map<string, HTMLTableCellElement>;
  hiddenCols: Set<string>;
  setHiddenCols: Dispatch<SetStateAction<Set<string>>>;
  showSettings: boolean;
  setShowSettings: (open: boolean) => void;
}

/** The desktop table (md and up): the rows DataTable prepared, as a table. */
export function DataTableDesktop<T>({
  view,
  layout,
  rowKey,
  onRowClick,
  rowHref,
  expandedRow,
  isExpanded,
  selection,
  caption,
  empty,
  leadingRow,
  loadMore,
  footerLabel,
  onFiltersChange,
  onSortsChange,
  fillHeight,
  leadingRowSticky,
  maxBodyHeight,
  frame,
  tableRef,
  tabRowKey,
  detailIdBase,
  multiSort,
  resizable,
  columnSettings,
  widths,
  setWidths,
  headRefs,
  hiddenCols,
  setHiddenCols,
  showSettings,
  setShowSettings,
}: DataTableDesktopProps<T>) {
  const {
    model,
    commands,
    sorts,
    filters,
    labels,
    locale,
    density,
    compact,
    columns,
    visibleColumns,
    rowCtx,
    canSelect,
    hasCaption,
    captionId,
    captionClass,
    keySet,
    showFooter,
    footerValue,
    levels,
  } = view;
  const { slice, sorted, isLoading, serverRows, selectOptionsByKey, unpaged } = model;
  const { safePage, totalPages, paginationPageSize, paginationTotal } = model;
  const { scrollerRef, autoHidden, keepColumn, edgeFadeProps, bandTops, rowWindow, bodies } = layout;
  const { startResize, moveResize, finishResize, autoSizeAll } = layout;
  const {
    groups: desktopGroups,
    emptyGroups: desktopEmptyGroups,
    bodyKeys,
    virtualGroups,
    virtualBands,
    virtualBodyKeys,
  } = bodies;
  // The rows take the focus themselves with `onRowClick` (DataTable's roving rows).
  const rowsFocusable = !!onRowClick;

  // A filter whose column the desktop does not draw (0.60): hidden by the person, left out
  // for width, or not among the columns. Only a column's header says its filter is on, so
  // the rows stayed narrowed with no word and no Clear — the set under a notice's `?ids=`
  // with the # column hidden, and any column's own filter: live #500's saved layout, DONE
  // only with Status hidden, showed 2 of 5 reports and never said why. A line above the
  // table says each instead. The filter loop runs over every column, drawn or not (hiding
  // a column keeps its filter, as it keeps its width), so these are exactly the filters that
  // narrow the rows unseen. A column filter counts where the loop applies it or the owner
  // does (`serverRows` with `onFiltersChange`), as `clearAllFilters` counts them.
  const drawn = (key: string) => visibleColumns.some((c) => c.key === key);
  const keySetLine = keySet && !drawn(keySet.column) ? keySet : undefined;
  const keySetLineCol = keySetLine ? columns.find((c) => c.key === keySetLine.column) : undefined;
  const hiddenFilterLineClass = frame ? cn("border-b border-subtle", compact ? "px-2 py-1.5" : "px-3 py-2") : "pb-3";
  // Among the column filters in force and on (TBL-2, the row model's `activeFilterCols`),
  // what the header cannot show.
  const hiddenFilterCols = model.activeFilterCols.filter((c) => !drawn(c.key));
  // With a `grow` column drawn, every other cell keeps one line at Normal (kastlan S2,
  // 0.48): the `w-full` column squeezed them to their min-content width.
  const growDrawn = visibleColumns.some((c) => c.grow);

  // Which cell carries the row's link when `rowHref` is set (feedback #451). The
  // `mobilePrimary` column is the row's headline by declaration, so it is both the
  // widest target and the one the pointer is already over; falls back to the first
  // column, and falls back again if the user has hidden the primary one from the
  // column panel. Resolved from `visibleColumns` for exactly that reason — off a
  // raw `columns` lookup a hidden headline would leave the row with no link at all.
  //
  // `noRowLink` (and `role: "actions"`) columns are skipped in BOTH steps: wrapping a
  // cell that owns an anchor nests two links and disables the inner one (see the prop's
  // note). If nothing visible is left to wrap, the row gets NO anchor — an anchor
  // over the one cell there is would cancel that cell's own click and hand back
  // nothing, and a row without a link still behaves exactly as it did before #451.
  const linkColumn = rowHref
    ? (visibleColumns.find((c) => c.mobilePrimary && !keepsOwnClicks(c)) ??
      visibleColumns.find((c) => !keepsOwnClicks(c)))
    : undefined;

  const visibleCount = visibleColumns.length;
  const totalCount = columns.length;
  // Spans the full row width including the optional leading selection column.
  const totalColSpan = visibleCount + (selection ? 1 : 0);
  // The totals row's header sits in the first visible column that has nothing of its own to
  // show — so hiding the "Account" column moves "Total" into "Name" rather than
  // dropping it — and on the first visible column when every one carries a value.
  const footerLabelCol = showFooter
    ? (visibleColumns.find((c) => !c.footer && !isTableOwnColumn(c.key)) ?? visibleColumns[0])
    : undefined;
  // The actions column is the table's own, not one the user can hide: out of the count.
  const ownColumns = columns.filter((c) => isTableOwnColumn(c.key)).length;
  const ownVisible = visibleColumns.filter((c) => isTableOwnColumn(c.key)).length;
  const columnsCountLabel = labels.columnsCount(visibleCount - ownVisible, totalCount - ownColumns);

  return (
    <div className={cn("flex", fillHeight && "flex-1")}>
      {/* Under `fillHeight` neither wrapper is `min-h-0`: a flex item's automatic
        minimum is its content's, and the content's height counts the body at its
        basis (`basis-48`, below), not at its rows — so the floor carries up. */}
      <div className={cn("relative min-w-0 flex-1", fillHeight && "flex flex-col")}>
        {keySetLine && (
          <HiddenFilterLine
            kind="set"
            label={keySetLine.label}
            name={keySetLineCol ? columnLabel(keySetLineCol, labels) : undefined}
            // The column's own Clear, as its header's panel calls it: the set's
            // `onClear`, and the column's filter with it.
            onClear={() => commands.clearFilter(keySetLine.column)}
            labels={labels}
            focusAfter={tableRef}
            // Drawn as the toolbar's line is, framed or not.
            className={hiddenFilterLineClass}
          />
        )}
        {hiddenFilterCols.map((col) => (
          <HiddenFilterLine
            key={col.key}
            kind="column"
            // The column's filter button's own name, "Filter Status (active)": the line
            // stands in for it, in words every catalogue has.
            label={labels.filterColumn(columnLabel(col, labels), true)}
            onClear={() => commands.clearFilter(col.key)}
            labels={labels}
            focusAfter={tableRef}
            className={hiddenFilterLineClass}
          />
        ))}
        {/* scrollbar-gutter:stable reserves the vertical-scrollbar space up
          front. Expanding a row adds height, which can bring the scrollbar
          in, which narrows the content box — and in an `auto` table layout
          that re-computes every column width. Reserving the gutter is the
          other half of the `w-0 min-w-full` fix on the expansion cell below
          (feedback #104: "expanding an item resizes the columns"). */}
        <div
          ref={scrollerRef}
          // The scroller: marked for the Tooltip's auto-portal (see DataTable's root).
          data-clips=""
          // Under `fillHeight` the body grows into the room from a 12rem basis (0.40,
          // §1.3): about five rows is its floor. A window too short for the page's
          // header and that much body scrolls `<main>` instead (keksdose's review).
          className={cn("overflow-auto [scrollbar-gutter:stable]", fillHeight && "min-h-0 grow basis-48")}
          // `edgeFade`: the mask, `data-overflow` and the focus handling; nothing
          // while off. The height bound is merged over the mask, not replaced by it.
          {...edgeFadeProps}
          style={fillHeight ? edgeFadeProps.style : { ...edgeFadeProps.style, maxHeight: maxBodyHeight }}
        >
          {/* A table with no name is "table" in a screen reader's list of tables, and
        an app renders several: `aria-labelledby`, `caption` or `aria-label` say which
        (`nameProps`, DataTable's), `labels.table` where none does. */}
          {/* `aria-busy` while a server page is in flight: a reader holds off announcing
        the rows that are about to be replaced, and the dimmed body says the same
        to the eye. The pager stays live — see `ServerPagination.isLoading`. */}
          <table
            ref={tableRef}
            className={cn("w-full", compact ? "text-xs" : "text-sm")}
            data-fit-grow={growDrawn ? "" : undefined}
            {...view.nameProps}
            // Focusable while empty: where the focus goes when the last row leaves (DSP-4).
            tabIndex={slice.length === 0 ? -1 : undefined}
            aria-busy={isLoading || undefined}
            // `virtualize` (0.48.2): every row counted, rendered or not.
            aria-rowcount={rowWindow?.rowCount}
            data-virtualized={rowWindow ? "" : undefined}
          >
            {/* The first child, as HTML wants it; drawn at the top (the prop says why). */}
            {hasCaption && (
              <caption
                id={captionId}
                className={cn("caption-top", captionClass(compact ? "px-2 py-1.5" : "px-3 py-2"))}
              >
                {caption}
              </caption>
            )}
            {/* The locked column widths (0.48.2, `virtualize`): rows coming and going no
          longer move the columns. */}
            {rowWindow && (
              <colgroup>
                {bodies.colKeys.map((key) => {
                  const w = rowWindow.colWidths?.[key];
                  return <col key={key} style={w !== undefined ? { width: w } : undefined} />;
                })}
              </colgroup>
            )}
            {/* Sticky header. position:sticky pins to the nearest scroll-container
          ancestor — so the header can only stick to THIS wrapper, never the
          page. For that to actually hold the header in place, the wrapper
          must be the thing that scrolls vertically: hence overflow-auto +
          a bounded max-height (rather than overflow-x-auto, which scrolls
          only sideways and lets the header ride away on page scroll). The
          header then stays put as you scroll the rows. position:sticky on
          <thead> isn't reliable across browsers, so we put it on each <th>
          (see DataTableHead, data-table-head.tsx). */}
            <DataTableHead
              visibleColumns={visibleColumns}
              selection={selection}
              compact={compact}
              labels={labels}
              locale={locale}
              isServer={serverRows}
              hasSortCallback={!!onSortsChange}
              hasFilterCallback={!!onFiltersChange}
              sorts={sorts}
              filters={filters}
              selectOptionsByKey={selectOptionsByKey}
              multiSort={multiSort}
              resizable={resizable}
              widths={widths}
              setWidths={setWidths}
              headRefs={headRefs}
              toggleSort={commands.toggleSort}
              setFilterValue={commands.setFilterValue}
              clearFilter={commands.clearFilter}
              startResize={startResize}
              moveResize={moveResize}
              finishResize={finishResize}
              ariaRowIndex={rowWindow ? 1 : undefined}
              lockedWidths={rowWindow?.colWidths}
              selectionLockKey={VIRTUAL_SELECT_COL}
              keySet={keySet}
            />
            {(() => {
              const bodyClass = cn(isLoading && slice.length > 0 && "opacity-60 transition-opacity");
              const leading = leadingRow ? (
                <DataTableLeadingRow
                  colSpan={totalColSpan}
                  sticky={leadingRowSticky}
                  ariaRowIndex={rowWindow ? 2 : undefined}
                >
                  {leadingRow}
                </DataTableLeadingRow>
              ) : null;
              // One memoised row each (0.48.2, K-052-2; data-table-row.tsx): the table
              // derives each row's own inputs here, as primitives, so a tick re-renders
              // only the rows whose inputs changed.
              const renderRow = (row: T, rowIndex: number) => {
                const expanded = isExpanded?.(row) ?? false;
                const key = rowKey(row);
                return (
                  <DataTableRow<T>
                    key={key}
                    row={row}
                    rowIndex={rowIndex}
                    rowKey={key}
                    ctx={rowCtx}
                    columns={visibleColumns}
                    widths={widths}
                    growDrawn={growDrawn}
                    linkColumn={linkColumn}
                    href={rowHref?.(row)}
                    selectionColumn={!!selection}
                    selectable={canSelect(row)}
                    selected={!!selection && selection.isSelected(row)}
                    expanded={expanded}
                    expansion={expanded ? expandedRow?.(row) : null}
                    disclosure={rowsFocusable && !!expandedRow}
                    detailId={`${detailIdBase}-${rowIndex}`}
                    rowsFocusable={rowsFocusable}
                    rowInteractive={!!onRowClick || !!selection}
                    tabbable={key === tabRowKey}
                    {...view.rowLook(row, key)}
                    compact={compact}
                    totalColSpan={totalColSpan}
                    rowDetailsLabel={labels.rowDetails}
                    selectRowLabel={labels.selectRow}
                    ariaRowIndex={rowWindow?.ariaRow(rowIndex)}
                  />
                );
              };
              // The table's own empty state — unless declared groups stand there (0.59).
              const emptyRow =
                slice.length === 0 && !desktopEmptyGroups ? (
                  <tr>
                    <td
                      colSpan={totalColSpan}
                      className={cn("text-center text-muted", compact ? "px-2 py-2" : "px-3 py-4")}
                    >
                      {/* Nothing is not the same as not-yet: "no results" while the first
                    page is still in flight is a claim the table cannot make. */}
                      {isLoading ? <LoadingText label={labels.loading} /> : (empty ?? labels.empty)}
                    </td>
                  </tr>
                ) : null;
              const band = (
                level: 1 | 2,
                def: DataTableGroupBy<T>,
                g: { key: string; rows: T[] },
                ariaRowIndex?: number,
              ) => (
                <DataTableGroupBand
                  level={level}
                  colSpan={totalColSpan}
                  top={level === 1 ? bandTops[0] : bandTops[1]}
                  compact={compact}
                  label={def.label ? def.label(g.key, g.rows) : g.key}
                  end={def.end?.(g.key, g.rows)}
                  action={def.action?.(g.key, g.rows)}
                  ariaRowIndex={ariaRowIndex}
                />
              );
              if (rowWindow) {
                // Windowed (0.48.2): each group's own `<tbody>` with its bands and the
                // rendered rows, spacer rows between; one spacer `<tbody>` per run of groups
                // with nothing rendered. Spacers are hidden from the accessibility tree.
                const spacer = (key: string, height: number) => (
                  <tr key={key} aria-hidden="true" data-vt-spacer="">
                    <td colSpan={totalColSpan} style={{ height, padding: 0, border: 0 }} />
                  </tr>
                );
                return (
                  <>
                    {leading && <tbody className={bodyClass}>{leading}</tbody>}
                    {rowWindow.bodies.map((b) => {
                      if (b.kind === "spacer")
                        return (
                          <tbody key={b.key} data-vt-body="" aria-hidden="true">
                            {spacer("s", b.height)}
                          </tbody>
                        );
                      const g = virtualGroups[b.group];
                      const vb = virtualBands[b.group];
                      return (
                        <tbody key={vb ? `vg:${virtualBodyKeys[b.group]}` : "vg"} data-vt-body="" className={bodyClass}>
                          {vb && g.bands.includes(1) && band(1, levels[0], vb.g1, rowWindow.ariaBand(b.group, 1))}
                          {vb?.g2 && band(2, levels[1], vb.g2, rowWindow.ariaBand(b.group, 2))}
                          {b.items.map((it) =>
                            it.kind === "gap" ? spacer(it.key, it.height) : renderRow(slice[it.index], it.index),
                          )}
                        </tbody>
                      );
                    })}
                  </>
                );
              }
              if (!desktopGroups) {
                return (
                  <tbody className={bodyClass}>
                    {leading}
                    {slice.map(renderRow)}
                    {emptyRow}
                  </tbody>
                );
              }
              // Grouped (0.48, keksdose dev #605): one `<tbody>` per innermost group, its
              // band the row header; the leading row (and the empty state) in their own
              // before the first group.
              const rowsOf = (g: { rows: T[]; start: number }) => g.rows.map((r, i) => renderRow(r, g.start + i));
              // The row under an empty declared group's band, when it has a line.
              const emptyLineRow = (def: DataTableGroupBy<T>, key: string) => {
                const line = emptyGroupLine(def, key, labels.empty);
                return line == null ? null : (
                  <DataTableEmptyGroupLine colSpan={totalColSpan} compact={compact}>
                    {line}
                  </DataTableEmptyGroupLine>
                );
              };
              return (
                <>
                  {(leading || emptyRow) && (
                    <tbody className={bodyClass}>
                      {leading}
                      {emptyRow}
                    </tbody>
                  )}
                  {/* One flat list of keyed `<tbody>`s (DSP-1): a nested array is
                    matched by its place, so a group inserted above re-mounted every
                    two-level group below it whatever its key. */}
                  {desktopGroups.flatMap((g1, i) =>
                    g1.empty ? (
                      // A declared group with no rows (0.59): its band and one line.
                      <tbody key={`g:${bodyKeys![i][0]}`} className={bodyClass}>
                        {band(1, levels[0], g1)}
                        {emptyLineRow(levels[0], g1.key)}
                      </tbody>
                    ) : g1.children ? (
                      g1.children.map((g2, j) => (
                        <tbody key={`g:${bodyKeys![i][j]}`} className={bodyClass}>
                          {j === 0 && band(1, levels[0], g1)}
                          {band(2, levels[1], g2)}
                          {/* A head day with no rows (0.66, `headGroups`): its line. */}
                          {g2.empty ? emptyLineRow(levels[1], g2.key) : rowsOf(g2)}
                        </tbody>
                      ))
                    ) : (
                      <tbody key={`g:${bodyKeys![i][0]}`} className={bodyClass}>
                        {band(1, levels[0], g1)}
                        {rowsOf(g1)}
                      </tbody>
                    ),
                  )}
                </>
              );
            })()}
            {showFooter && (
              // Sticky to the scroller's bottom edge for the same reason the header is
              // sticky to its top: the body scrolls inside a bounded wrapper, and a
              // total that scrolls away with the last row is a total nobody sees on a
              // 25-row page. Each cell carries its own background and its own `sticky`,
              // as the header's do — `position: sticky` on a `<tfoot>` is not reliable.
              <tfoot
                data-table-footer=""
                className={cn("font-semibold text-primary", isLoading && "opacity-60 transition-opacity")}
              >
                <tr aria-rowindex={rowWindow?.rowCount}>
                  {/* The selection column has nothing to total: an empty cell keeps the
                values under their own headers. */}
                  {selection && <td className={cn(FOOTER_CELL, compact ? "w-8 px-2 py-1" : "w-10 px-3 py-2")} />}
                  {visibleColumns.map((col) => {
                    const width = widths[col.key];
                    const pinned = width ? { width, minWidth: width, maxWidth: width } : undefined;
                    const isLabel = col === footerLabelCol;
                    const Cell = isLabel ? "th" : "td";
                    return (
                      <Cell
                        key={col.key}
                        data-col={col.key}
                        scope={isLabel ? "row" : undefined}
                        style={pinned}
                        className={cn(
                          FOOTER_CELL,
                          "align-top",
                          compact ? "px-2 py-1" : "px-3 py-2",
                          width && "overflow-hidden text-ellipsis",
                          // A `<th>` centres by default; the label reads from the start
                          // like the cells above it, unless the column says otherwise.
                          isLabel && "text-start",
                          col.grow ? GROW_CELL_CLASS : growDrawn && GROW_PEER_CELL_CLASS,
                          logicalAlign(col.className),
                        )}
                      >
                        {col.footer ? footerValue(col) : isLabel ? footerLabel : null}
                      </Cell>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
          {/* In the scroller, after the rows (0.48): it comes into view as the last row
        does, under `fillHeight` too, where the body is the scroller. */}
          {loadMore && (
            <DataTableLoadMoreFooter loadMore={loadMore} rowCount={sorted.length} labels={labels} compact={compact} />
          )}
        </div>
        {!unpaged && !loadMore && (
          <Pagination
            page={safePage}
            totalPages={totalPages}
            pageSize={paginationPageSize}
            total={paginationTotal}
            onPage={commands.goToPage}
            onPageSize={commands.changePageSize}
            labels={labels}
            locale={locale}
            density={density}
          />
        )}
      </div>
      {columnSettings && (
        <ColumnSettingsPanel
          columns={columns}
          hiddenCols={hiddenCols}
          setHiddenCols={setHiddenCols}
          autoHidden={autoHidden}
          keepColumn={keepColumn}
          showSettings={showSettings}
          setShowSettings={setShowSettings}
          columnsCountLabel={columnsCountLabel}
          labels={labels}
          autoSizeAll={autoSizeAll}
        />
      )}
    </div>
  );
}
