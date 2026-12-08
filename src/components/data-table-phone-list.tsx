import { Fragment, useEffect, useLayoutEffect, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { DataTableColumn, DataTableProps, MobileSwipeActions } from "./data-table";
import {
  DataTableLoadMoreFooter,
  emptyGroupLine,
  GroupBandEnd,
  placeHeadGroups,
  withEmptyGroups,
  type DataTableGroupBy,
  type RowGroup,
} from "./data-table-groups";
import { HiddenFilterLine } from "./data-table-filter-popover";
import {
  MobileFilters,
  MobileLeadingRow,
  MobileSelectBar,
  MobileSort,
  StackedFields,
  keepsOwnClicks,
  type mobileCardColumns,
} from "./data-table-mobile";
import { Pagination } from "./data-table-pagination";
import { DataTableMobileRow } from "./data-table-row";
import { LoadingText, sortInForce, type DataTableView } from "./data-table-shared";
import { FullBleedDialog } from "./full-bleed-dialog";
import { cn } from "../lib/cn";
import { dirOf, type Direction } from "../lib/direction";

// DataTable's phone layout, the card list (refactor audit 2026-12-08, TBL-4 step C; the
// 2026-11-22 audit's MOD-3 b): the list, its bars above it, its sections, its cards, the
// totals card, the server pager and the row dialog, with the list's own measuring. Out of
// the DataTable function, where it changed three times after 0.66 (the head sections, the
// caption's `<p>`, `activeRowId` on the cards). A renderer of what DataTable prepared
// (`DataTableView`): what must outlive a crossing of `md` stays DataTable's state — the
// cards revealed (useMobileReveal), selection mode, and the list element the focus return
// looks in — and comes in as props. Its own file: data-table-mobile.tsx holds the cards'
// parts and is long enough.

/** The default card's parts (data-table-mobile.tsx' `mobileCardColumns`, memoised in DataTable). */
type CardColumns<T> = ReturnType<typeof mobileCardColumns<T>>;

/** The public props the phone list reads, by name: a new prop says which layout it is for. */
type PhoneListPublicProps<T> = Pick<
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
  | "mobileGroupBy"
  | "mobileGroupLabel"
  | "mobileCard"
> &
  Required<
    Pick<
      DataTableProps<T>,
      | "fillHeight"
      | "leadingRowSticky"
      | "sortCycle"
      | "mobileExpandAsDialog"
      | "mobileDetailsInRow"
      | "mobileDialogBackCloses"
      | "mobileSort"
    >
  >;

export interface DataTablePhoneListProps<T> extends PhoneListPublicProps<T> {
  view: DataTableView<T>;
  /** The cards revealed so far (useMobileReveal), whether there are more, and the
   *  sentinel's ref that reveals them. */
  cards: readonly T[];
  canRevealMore: boolean;
  revealRef: RefObject<HTMLLIElement | null>;
  /** The list: DataTable's, where the focus return looks for a card (data-table-focus.ts). */
  listRef: RefObject<HTMLUListElement | null>;
  /** The columns the cards draw (memoised in DataTable: the cards compare them by identity). */
  mobileColumns: readonly DataTableColumn<T>[];
  card: CardColumns<T>;
  /** Each card's swipes: the caller's `mobileSwipeActions`, else the row actions'. */
  swipeActionsFor: ((row: T) => MobileSwipeActions | null) | undefined;
  /** The set's line, while its column is not among the columns at all (0.62). */
  keySetLine: { column: string; label: string } | undefined;
  /** Selection mode (0.40): on, anything selected, and its switch — DataTable's state. */
  selecting: boolean;
  anySelected: boolean;
  setSelectMode: (on: boolean) => void;
  /** The focus return's note (data-table-focus.ts), for the row dialog's editor. */
  noteFocus: (key: string | number, target: EventTarget | null) => void;
}

/**
 * Consecutive grouping of the (already-sorted) cards into labelled sections for the
 * "assistance"-style list (feedback #317). Null unless the caller opts in via
 * `mobileGroupBy`. Pure.
 */
function phoneSections<T>(
  cards: readonly T[],
  mobileGroupBy: DataTablePhoneListProps<T>["mobileGroupBy"],
  view: DataTableView<T>,
): { sections: RowGroup<T>[] | null; level: DataTableGroupBy<T> | null } {
  const { emptyGroupsOf, heads, phoneAtHead } = view.model;
  // `mobileGroupBy` may be a desktop `groupBy` level (0.48), its label, end slot and
  // action too.
  const level = typeof mobileGroupBy === "function" ? null : (mobileGroupBy ?? null);
  const keyOf = typeof mobileGroupBy === "function" ? mobileGroupBy : mobileGroupBy?.key;
  // `start`: the section's first card's place in the list (its `data-row-index`, DSP-4).
  // A level's declared empty sections (0.59, live #504), over the cards revealed so far.
  const runs: RowGroup<T>[] | null = keyOf
    ? withEmptyGroups(
        cards.reduce<RowGroup<T>[]>((acc, row, i) => {
          const key = keyOf(row);
          const last = acc[acc.length - 1];
          if (last && last.key === key) last.rows.push(row);
          else acc.push({ key, rows: [row], start: i, children: null });
          return acc;
        }, []),
        emptyGroupsOf(level, 0, cards.length),
        0,
      )
    : null;
  // `headGroups` on the phone (0.66): each path's key at the sections' level — the
  // `groupBy` level `mobileGroupBy` is, else the innermost. The cards start at the head of
  // the list (the row model's `phoneAtHead`, TBL-1).
  const depth = level && view.levels.includes(level) ? view.levels.indexOf(level) : -1;
  const sections =
    runs && heads
      ? placeHeadGroups(
          runs,
          heads.map((p) => [p[depth >= 0 ? depth : p.length - 1]]),
          1,
          phoneAtHead,
        )
      : runs;
  return { sections, level };
}

/**
 * The card list (md:hidden). Renders the same paged/filtered/sorted rows as the desktop, but
 * as stacked cards instead of a horizontally-scrolling table. Column settings stay
 * desktop-only; the filters come through a bottom sheet (feedback #299) and the sort through
 * the opt-in `mobileSort` row (keksdose K10), both on the table's own state.
 */
export function DataTablePhoneList<T>({
  view,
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
  mobileGroupBy,
  mobileGroupLabel,
  mobileCard,
  fillHeight,
  leadingRowSticky,
  sortCycle,
  mobileExpandAsDialog,
  mobileDetailsInRow,
  mobileDialogBackCloses,
  mobileSort,
  cards,
  canRevealMore,
  revealRef,
  listRef,
  mobileColumns,
  card,
  swipeActionsFor,
  keySetLine,
  selecting,
  anySelected,
  setSelectMode,
  noteFocus,
}: DataTablePhoneListProps<T>) {
  const { model, commands, labels, locale, density, compact, large, columns, visibleColumns, keySet } = view;
  const {
    primary: mobilePrimaryCol,
    status: mobileStatusColumns,
    fields: mobileSecondaryColumns,
    actions: mobileActionColumns,
  } = card;

  // The columns the card leaves out, for the opened row (`mobileDetailsInRow`): the
  // hidden ones and, without a `mobileCard`, the ones past the card's three fields.
  const onCard = new Set<DataTableColumn<T>>([
    ...(mobilePrimaryCol ? [mobilePrimaryCol] : []),
    ...mobileStatusColumns,
    ...mobileSecondaryColumns,
    ...mobileActionColumns,
  ]);
  const mobileDetailColumns = mobileDetailsInRow
    ? visibleColumns.filter((c) => (mobileCard ? c.mobileHidden || c.mobile === "hidden" : !onCard.has(c)))
    : [];
  // Large and Extra large (§4 "DataTable phone card"): the card's labels go ABOVE their
  // values, nothing in it truncates, and the rows get more room. Most of it is a
  // `large:` class; the label/value grid needs a different STRUCTURE (each pair in a
  // box of its own), which a class cannot write. (`large` is read by DataTable, for the fit.)
  // What an opened phone row shows: the card's left-out columns first (when asked
  // for), then the app's own `expandedRow`. Desktop keeps `expandedRow` alone.
  const opensRow = !!expandedRow || mobileDetailColumns.length > 0;
  const openedRowContent = (row: T): ReactNode => {
    const detail = expandedRow?.(row) ?? null;
    if (mobileDetailColumns.length === 0) return detail;
    return (
      <div data-row-details="" className={cn("flex flex-col", compact ? "gap-2" : "gap-3")}>
        <StackedFields columns={mobileDetailColumns} row={row} compact={compact} />
        {detail}
      </div>
    );
  };
  // The phone card IS the anchor, so unlike the desktop table there is no other
  // cell to move the row link into: if any cell the card renders owns a link, the
  // card itself cannot be one (feedback #451 — same nesting rule as the desktop's
  // `linkColumn`). It then falls back to the pre-#451 role="button" card, which still
  // opens the row and leaves the cell's own link working. A caller's `mobileCard`
  // renderer is opaque to us; a link inside one is the caller's to declare by
  // marking the column it comes from.
  const mobileCardLinkable = (mobileCard ? mobileColumns : [...onCard]).every((c) => !keepsOwnClicks(c));
  // ...except on the default card (0.50 K4, kastlan): its title becomes the row's link
  // (or, with only `onRowClick`, a button), stretched over the card, and the own-click
  // cells — a tel: link, the actions row — sit above it, so "tap to open" stays and no
  // control nests in another. A `mobileCard` stays the fallback above (its controls
  // cannot be lifted), and so does a card whose title keeps its own clicks.
  const mobileCardStretched =
    !mobileCard && !mobileCardLinkable && !!mobilePrimaryCol && !keepsOwnClicks(mobilePrimaryCol);
  // The card list's reading direction, for the one thing on it CSS cannot flip: which
  // physical drag a logical `start`/`end` swipe action means. Read off the DOM through
  // a ref callback (it runs at commit, like a layout effect) because `dir` is an
  // attribute of some ancestor the table does not own; LTR until the first commit,
  // which is also before any finger can have touched a row.
  const [mobileDir, setMobileDir] = useState<Direction>("ltr");
  const mobileRootRef = (el: HTMLElement | null) => {
    if (!el) return;
    const d = dirOf(el);
    if (d !== mobileDir) setMobileDir(d);
  };

  // `fillHeight` on a phone (0.40, keksdose live #420): the card list is a scroller only
  // while its parent bounds it — its rows overflow the flex room it was given. Under
  // AppShell's phone layout the DOCUMENT scrolls, the list's room is its own content,
  // and a scroller there (with `overscroll-contain`) only swallowed the page's scroll.
  // Measured before paint on every render (rows revealed, filtered, opened), and on a
  // resize of the list or its parent; one read of two heights.
  const phoneFill = fillHeight;
  const [phoneListScrolls, setPhoneListScrolls] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- every render on purpose: what overflows is the rows, and React bails out on an unchanged boolean
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!phoneFill || !el) return;
    setPhoneListScrolls(el.scrollHeight > el.clientHeight + 1);
  });
  useEffect(() => {
    const el = listRef.current;
    if (!phoneFill || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setPhoneListScrolls(el.scrollHeight > el.clientHeight + 1));
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [phoneFill, listRef]);
  // A sticky `leadingRow`'s height on a phone (audit 2026-10-30 DSP-2): the section
  // headers stick under it, as the desktop's group bands stick under the desktop row.
  const [phoneLeadHeight, setPhoneLeadHeight] = useState(0);

  // When dialog-mode is on, the expanded row's detail goes into a bottom-sheet
  // modal instead of unfolding inline. Only one row is ever expanded at a time.
  const mobileDialogRow = mobileExpandAsDialog ? cards.find((r) => isExpanded?.(r)) : undefined;
  const mobileDialogContent = mobileDialogRow ? openedRowContent(mobileDialogRow) : null;
  // The full-screen row dialog. Its panel, header, scroll lock and Back handling all
  // live in {@link FullBleedDialog} now — this was the only copy of that shell until
  // the transactions create card needed the same one (Keksdose live #307's follow-up),
  // and two copies of a dialog is how the row editor and the create form come to look
  // like two different products.
  const dialogOpen = !!(mobileDialogRow && mobileDialogContent);
  const closeDialog = () => {
    if (mobileDialogRow) onRowClick?.(mobileDialogRow);
  };

  // One mobile card (`MobileRow`, data-table-mobile.tsx). A function so the flat list
  // and the grouped list (below) share identical row markup.
  const renderMobileRow = (row: T, index: number) => {
    const key = rowKey(row);
    const expanded = isExpanded?.(row) ?? false;
    return (
      <DataTableMobileRow<T>
        key={key}
        ctx={view.rowCtx}
        rowKey={key}
        rowIndex={index}
        row={row}
        expanded={expanded}
        expansion={expanded ? openedRowContent(row) : null}
        opensRow={opensRow}
        {...view.rowLook(row, key)}
        interactive={!!onRowClick}
        href={mobileCardLinkable || mobileCardStretched ? rowHref?.(row) : undefined}
        swipeActionsFor={swipeActionsFor}
        mobileDir={mobileDir}
        mobileCardLinkable={mobileCardLinkable}
        mobileCardStretched={mobileCardStretched}
        mobileCard={mobileCard}
        mobilePrimaryCol={mobilePrimaryCol}
        mobileStatusColumns={mobileStatusColumns}
        mobileSecondaryColumns={mobileSecondaryColumns}
        mobileActionColumns={mobileActionColumns}
        mobileExpandAsDialog={mobileExpandAsDialog}
        compact={compact}
        large={large}
        selectionOn={!!selection}
        selectActive={selecting}
        selectable={view.canSelect(row)}
        selected={!!selection && selection.isSelected(row)}
      />
    );
  };

  const { sections: mobileGroups, level: mobileLevel } = phoneSections(cards, mobileGroupBy, view);
  const mobileEmptyGroups = !!mobileGroups?.some((g) => g.empty);
  const { serverRows, isLoading } = model;

  return (
    <div ref={mobileRootRef} className={cn(fillHeight && "flex min-h-0 flex-1 flex-col")}>
      {/* Mobile filter access (feedback #299): the per-column filter popovers
            live in the desktop header, which the card list doesn't render — so
            expose the same filters through a bottom sheet here. */}
      {(!serverRows || onFiltersChange || keySet) && (
        <MobileFilters
          columns={columns}
          filters={view.filters}
          selectOptionsByKey={model.selectOptionsByKey}
          isServer={serverRows}
          hasFilterCallback={!!onFiltersChange}
          onSetFilter={commands.setFilterValue}
          onClearFilter={commands.clearFilter}
          onClearAll={commands.clearAllFilters}
          keySet={keySet}
          labels={labels}
          locale={locale}
        />
      )}
      {keySetLine && (
        <HiddenFilterLine
          kind="set"
          label={keySetLine.label}
          // The column's own Clear, as the desktop's line calls it.
          onClear={() => commands.clearFilter(keySetLine.column)}
          labels={labels}
          focusAfter={listRef}
          // The Filters bar's own line, the sort bar's padding when compact.
          className={cn("border-b border-subtle", compact ? "px-3 py-1.5" : "px-4 py-2")}
        />
      )}
      {mobileSort && (
        <MobileSort
          columns={visibleColumns.filter((c) => sortInForce(c, serverRows, !!onSortsChange))}
          sorts={view.sorts}
          sortCycle={sortCycle}
          compact={compact}
          labels={labels}
          onPick={commands.pickSort}
          onFlip={commands.flipSort}
        />
      )}
      {selection && (
        <MobileSelectBar
          active={selecting}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
          compact={compact}
          labels={labels}
          onEnter={() => setSelectMode(true)}
          onToggleAll={selection.onToggleAll}
          onCancel={() => {
            setSelectMode(false);
            if (anySelected) selection.onToggleAll(false);
          }}
        />
      )}
      {view.hasCaption && (
        <p id={view.captionId} className={view.captionClass("px-4 py-2")}>
          {caption}
        </p>
      )}
      <ul
        ref={listRef}
        // Named as the table is, and focusable while empty: where the focus goes when
        // the last card leaves (DSP-4).
        {...view.nameProps}
        tabIndex={cards.length === 0 ? -1 : undefined}
        className={cn(
          "divide-y divide-subtle",
          // Under `fillHeight` the list takes the room its parent gives it, and in a
          // BOUNDED parent it is the scroller, as the table body is on a wide screen:
          // the filter button stays above it and a server pager below. Only then —
          // see `phoneListScrolls` (live #420). The endless-scroll sentinel still
          // fires in here — an IntersectionObserver on the viewport sees through the
          // clipping ancestor.
          fillHeight && "min-h-0 flex-1",
          fillHeight && phoneListScrolls && "overflow-y-auto overscroll-contain",
          // Same busy treatment as the desktop body; see `ServerPagination.isLoading`.
          isLoading && cards.length > 0 && "opacity-60 transition-opacity",
        )}
        aria-busy={isLoading || undefined}
      >
        {/* The desktop's leading row, as the list's first item (0.51.7, audit
              2026-10-30 DSP-2; MobileLeadingRow says what it is and is not). */}
        {leadingRow ? (
          <MobileLeadingRow sticky={leadingRowSticky} onHeight={setPhoneLeadHeight}>
            {leadingRow}
          </MobileLeadingRow>
        ) : null}
        {mobileGroups
          ? mobileGroups.map((g) => (
              <Fragment key={`hb-group:${g.key}`}>
                <li
                  className="sticky top-0 z-10 flex flex-wrap items-baseline justify-between gap-x-3 bg-surface-2 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted backdrop-blur"
                  style={leadingRow && leadingRowSticky ? { top: phoneLeadHeight } : undefined}
                >
                  <span className="min-w-0">
                    {mobileGroupLabel
                      ? mobileGroupLabel(g.key)
                      : mobileLevel?.label
                        ? mobileLevel.label(g.key, g.rows)
                        : g.key}
                  </span>
                  {/* The desktop band's end, `action` included (0.58): 28px, overhanging
                        the header's `py-1.5` so it stays 28px tall. */}
                  <GroupBandEnd
                    end={mobileLevel?.end?.(g.key, g.rows)}
                    action={mobileLevel?.action?.(g.key, g.rows)}
                    size="xs"
                  />
                </li>
                {g.empty
                  ? (() => {
                      // A declared section with no rows (0.59): one line, not a card —
                      // no row link, no swipe, no box, no `data-row-index`.
                      const line = emptyGroupLine(mobileLevel, g.key, labels.empty);
                      return line == null ? null : (
                        <li
                          data-group-empty=""
                          className={cn("text-muted", compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm")}
                        >
                          {line}
                        </li>
                      );
                    })()
                  : g.rows.map((r, i) => renderMobileRow(r, g.start + i))}
              </Fragment>
            ))
          : cards.map(renderMobileRow)}
        {cards.length === 0 && !mobileEmptyGroups && (
          <li className={cn("text-center text-muted", compact ? "px-3 py-3 text-xs" : "px-4 py-6 text-sm")}>
            {isLoading ? <LoadingText label={labels.loading} /> : (empty ?? labels.empty)}
          </li>
        )}
        {/* Endless-scroll sentinel: observed by IntersectionObserver to pull in
              the next chunk as it nears the viewport (feedback #232). */}
        {canRevealMore && (
          <li ref={revealRef} className="px-4 py-4 text-center text-xs text-placeholder">
            {/* Isolated for the reason spelled out on LoadingText. */}
            <bdi>{labels.loading}</bdi>
          </li>
        )}
        {/* The owner's next slice (0.48), once every row held is revealed. */}
        {loadMore && !canRevealMore && (
          <DataTableLoadMoreFooter
            as="li"
            loadMore={loadMore}
            rowCount={model.sorted.length}
            labels={labels}
            compact={compact}
          />
        )}
      </ul>
      {/* The phone's totals: a summary card after the list rather than one more
            `<li>` in it. The list reveals rows in chunks as it is scrolled, so a last
            item would sit mid-list until the end was reached; outside it, and under
            `fillHeight` outside the scroller too, the totals stay in view the way the
            sticky `<tfoot>` keeps them in view on a wide screen. Named by
            `footerLabel` so it is announced as what it is, not as a stray list of
            numbers; `mobileHidden` columns stay hidden here as on the cards. */}
      {view.showFooter && mobileColumns.some((c) => c.footer) && (
        <section
          data-table-footer=""
          aria-labelledby={footerLabel != null ? view.footerHeadingId : undefined}
          className={cn(
            "border-t-2 border-strong bg-surface-2",
            compact ? "px-3 py-2" : "px-4 py-3",
            isLoading && "opacity-60 transition-opacity",
          )}
        >
          {footerLabel != null && (
            <div id={view.footerHeadingId} className={cn("font-semibold", compact ? "mb-1 text-sm" : "mb-2")}>
              {footerLabel}
            </div>
          )}
          <dl className={cn("grid grid-cols-[auto_1fr] gap-x-3", compact ? "gap-y-0.5 text-xs" : "gap-y-1 text-sm")}>
            {mobileColumns
              .filter((c) => c.footer)
              .map((col) => (
                <Fragment key={col.key}>
                  <dt className="self-center text-xs uppercase tracking-wide text-muted">{col.header}</dt>
                  <dd className="min-w-0 self-center font-semibold text-primary">{view.footerValue(col)}</dd>
                </Fragment>
              ))}
          </dl>
        </section>
      )}
      {/* Client-side mobile lists scroll endlessly (sentinel above); only
            server-paginated tables keep the pager here. */}
      {model.isServer && !loadMore && (
        <Pagination
          page={model.safePage}
          totalPages={model.totalPages}
          pageSize={model.paginationPageSize}
          total={model.paginationTotal}
          onPage={commands.goToPage}
          onPageSize={commands.changePageSize}
          labels={labels}
          locale={locale}
          density={density}
        />
      )}
      {/* The row's own first column is this dialog's title — the same cell the card
            behind it shows, so the panel names the row it opened from. */}
      <FullBleedDialog
        open={dialogOpen}
        // The open row's editor is the row's focus too: a Delete in it takes the row,
        // and the dialog with it (DSP-4).
        onFocus={(e) => {
          if (mobileDialogRow) noteFocus(rowKey(mobileDialogRow), e.target);
        }}
        onClose={closeDialog}
        closeLabel={labels.close}
        header={mobileDialogRow ? mobilePrimaryCol?.cell(mobileDialogRow) : null}
        backCloses={mobileDialogBackCloses}
      >
        {mobileDialogContent}
      </FullBleedDialog>
    </div>
  );
}
