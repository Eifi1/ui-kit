import {
  Children,
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentPropsWithRef, MouseEvent, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { useEdgeFade } from "../lib/strip-fade";
import { assignRef } from "./field-parts";
import type { SortDir } from "./data-table-sort";
import { ariaSortOf, SortHeaderButton } from "./sort-header-button";
import { THIN_SCROLLBAR_CLASS, useScrollOverflow } from "./scroll-area";

/** `none` (0.10.0): no cell padding at all — keksdose's VAT summary, a table set
 *  inside a card's own padding whose columns are spaced by hand (`pl-2` on exactly the
 *  columns that need it). Type stays at the body size, as `comfortable`. */
export type TableDensity = "comfortable" | "compact" | "none";
/** CSS `table-layout`. `auto` (the browser default) sizes columns to their content;
 *  `fixed` takes widths from the first row and ignores the rest — keksdose's VAT
 *  summary switches to it while editing so two inputs stop bidding against the
 *  figures for room. */
export type TableLayout = "auto" | "fixed";
export type TableAlign = "start" | "center" | "end";
/**
 * Vertical alignment of a cell's content (0.11.0). The defaults stay as they were — a
 * head cell sits on the `bottom` (a wrapped heading ends on the line above the
 * figures), a body cell at the `top` (a wrapped note starts level with its row). A
 * table whose cells are INPUTS wants `middle`: keksdose's VAT summary
 * (invoices/vat-summary.tsx) sets fields beside derived read-out figures in one row,
 * and a figure at the top of its cell sat above the middle of the field next to it —
 * so it writes `<tr className="align-middle">` over raw `<th>`/`<td>`, because the
 * kit's cells each stated `align-top` and a class on the row could not reach them.
 */
export type TableVAlign = "top" | "middle" | "bottom";
/** The head cell's type size: `xs` (the head's default) or `sm` (the body's). */
export type TableHeaderCellSize = "xs" | "sm";
/** The header cell's weight. Default `medium`. */
export type TableHeaderCellWeight = "normal" | "medium" | "semibold";

/**
 * What a {@link TableRow} is in a statement-style table (0.12.0): an ordinary `row`, a
 * `group` heading ("Current assets", a tinted full-width label row), a `subtotal` under
 * a group, or the `total` of the whole table. kastlan's balance sheet, income statement
 * and journal entry each spelled these as `className="font-medium"`, `"font-bold
 * border-t-2"` and `bg-muted/50` on the cell — three pages, three sets of classes for
 * the same four kinds of line.
 */
export type TableRowVariant = "row" | "group" | "subtotal" | "total";

interface TableContextValue {
  density: TableDensity;
  zebra: boolean;
  hover: boolean;
  rowDividers: boolean;
  captionId: string;
  registerCaption: () => () => void;
}

const TableContext = createContext<TableContextValue>({
  density: "comfortable",
  zebra: false,
  hover: false,
  rowDividers: true,
  captionId: "",
  registerCaption: () => () => {},
});

type TableSection = "head" | "body" | "foot";

/** Which section a row sits in — zebra and hover apply to body rows only. `undefined`
 *  outside the kit's section parts: a raw `<thead>` / `<tbody>`, which
 *  {@link useSection} then reads off the DOM. */
const SectionContext = createContext<TableSection | undefined>(undefined);

const SECTION_OF_TAG: Record<string, TableSection> = { THEAD: "head", TBODY: "body", TFOOT: "foot" };

/**
 * The section a row or cell sits in: the kit part's context where there is one, else the
 * nearest `<thead>` / `<tbody>` / `<tfoot>` in the DOM.
 *
 * keksdose's VAT summary writes a raw `<thead>` round kit cells in places, and a
 * `TableHeaderCell` there took itself for a BODY cell — `scope="row"`, body type — with
 * nothing on the page to say why. React cannot see an ancestor's tag, so the fallback
 * reads it after mount; a layout effect, so the corrected cell is what gets painted.
 */
function useSection<E extends HTMLElement>(): [TableSection, ((el: E | null) => void) | undefined] {
  const fromContext = useContext(SectionContext);
  const [node, setNode] = useState<E | null>(null);
  const [detected, setDetected] = useState<TableSection | undefined>(undefined);
  useLayoutEffect(() => {
    if (fromContext !== undefined || !node) return;
    const section = node.closest("thead, tbody, tfoot");
    const found = section ? SECTION_OF_TAG[section.tagName] : undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read off the DOM, which only exists after mount
    if (found !== detected) setDetected(found);
  }, [fromContext, node, detected]);
  // No ref at all under a kit section: holding the node would cost every row and cell
  // a second render on mount for an answer the context already gave.
  return [fromContext ?? detected ?? "body", fromContext === undefined ? setNode : undefined];
}

/**
 * One callback ref for the caller's `ref` and the part's own (0.16.0). Every part takes
 * a `ref` to its DOM element — React 19 hands it to a function component as a prop —
 * and the parts that hold the node themselves (the table, a row or a head cell reading
 * its section off the DOM) must still get it when the caller passes one too.
 */
function useMergedRef<E>(own: ((el: E | null) => void) | { current: E | null } | undefined, ref: Ref<E> | undefined) {
  return useCallback(
    (node: E | null) => {
      assignRef(own as Ref<E> | undefined, node);
      assignRef(ref, node);
    },
    [own, ref],
  );
}

/** A {@link TableRow}'s `valign`, which its cells take unless they set their own. It
 *  cannot be left to CSS inheritance: every cell states its own default alignment,
 *  and a class on the cell beats one on the row. */
const RowVAlignContext = createContext<TableVAlign | undefined>(undefined);

const VALIGN: Record<TableVAlign, string> = {
  top: "align-top",
  middle: "align-middle",
  bottom: "align-bottom",
};

const HEADER_SIZE: Record<TableHeaderCellSize, string> = {
  xs: "text-xs",
  sm: "text-sm",
};

const HEADER_WEIGHT: Record<TableHeaderCellWeight, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
};

const CELL_PAD: Record<TableDensity, string> = {
  comfortable: "px-3 py-2",
  compact: "px-2 py-1",
  none: "p-0",
};

const ALIGN: Record<TableAlign, string> = {
  start: "text-start",
  center: "text-center",
  end: "text-end",
};

/**
 * The alignment a figure column wants: end-aligned (so the units line up under each
 * other in either reading direction) with tabular digits (so they line up at all).
 * Exported for a cell the kit did not render — a DataTable column, a `<td>` of the
 * app's own.
 */
export const NUMERIC_CELL_CLASS = "text-end tabular-nums";

/**
 * Every part's props are `ComponentPropsWithRef` (0.16.0), so `ref` reaches the DOM
 * element: keksdose scrolled a budget row into view through `useId` + `getElementById`
 * because `<TableRow ref>` did not type-check.
 */
export interface TableProps extends ComponentPropsWithRef<"table"> {
  /** `compact` for a dense detail view (a ledger, a spec sheet). */
  density?: TableDensity;
  /** Tint every other body row. */
  zebra?: boolean;
  /** Tint the body row under the pointer. Off by default: a static table whose rows
   *  light up promises a click that does nothing. With `zebra`, a tinted row hovers to
   *  the card colour (0.33): the hover tint is too close to the well. */
  hover?: boolean;
  /** Classes for the overflow wrapper around the `<table>` (a max-height, a border). */
  wrapperClassName?: string;
  /** See {@link TableLayout}. Unset leaves the browser's `auto` and adds no class. */
  layout?: TableLayout;
  /**
   * A rounded border round the whole table (0.12.0) — for a table standing on the page
   * or in a dialog rather than inside a card. kastlan wraps six of them in
   * `<div className="rounded-md border">` by hand (payment allocation, the new-budget
   * lines, the meter readings, the deposit transactions, the unit values editor, the
   * maintenance detail), and a hand-made frame outside the scroll wrapper does not clip
   * the rows' tint to its corners.
   */
  framed?: boolean;
  /**
   * The rule between body rows. Default true. `false` for a small table whose rows are
   * spaced by their own content — keksdose's VAT summary, a block of three quiet
   * columns inside a card — which otherwise had to drop to raw `<tr>`s to lose it. One
   * row can still say otherwise with {@link TableRowProps.bordered}.
   */
  rowDividers?: boolean;
  /**
   * `"phone"`: below `sm` each body row becomes a block — its first cell the row's
   * title, every further cell under its column's header as a small label — and the
   * head row is visually hidden (still read by screen readers). For tables of PROSE,
   * not figures (lenkbank L5: a PID-terms table of three sentence columns wrapped into
   * two-word slivers at 390px and ran its third column off the screen). A table of
   * numbers should keep scrolling sideways, which is why this is opt-in. The labels
   * are the head row's cell texts, read from the DOM; a body cell spanning several
   * columns gets none.
   */
  stack?: "phone";
  /**
   * Fade out an edge of the scroll wrapper while columns are hidden behind it (0.25).
   *
   * A table wider than its box scrolls sideways inside the wrapper, and on a phone —
   * whose scrollbars are overlays that show only while you drag — nothing said there
   * was more: the last visible column simply ended at the edge, often mid-word. 0.24
   * drew a fade for ColumnRoleTable's preview (Kurvenschmiede: the fourth column's
   * role select sat off-screen with no hint) by wrapping this Table and reaching its
   * wrapper as the `<table>`'s `parentElement`; this is that fade as the Table's own,
   * so a table needs neither the reach-around nor a box of its own round it.
   *
   * It is the kit Tabs strip's fade, MEASURED rather than assumed: nothing is drawn
   * while the table fits, so a table that fits paints exactly as without the prop;
   * the end with columns behind it fades, and both ends once scrolled into the
   * middle; the ends are the reading direction's, so in RTL the hidden columns fade
   * on the left. It is a `mask-image` — no layout change, no background colour to
   * fade to, so it works on any surface in either theme — and never animated, so
   * there is nothing for reduced motion to turn off. The wrapper's own scrollbars
   * stay out of it (a fade on a classic scrollbar hid the very thing that says the
   * box scrolls).
   *
   * Focus that lands in a cell behind the fade — a link, a select, a checkbox — is
   * scrolled clear of it, cell and all where the cell fits; the browser's own scroll
   * stops at the edge, under the fade. And while the overflowing wrapper ITSELF holds
   * keyboard focus (it is a tab stop then, for arrow-key scrolling) the fade lifts, so
   * the focus outline round the box is drawn whole rather than faded out at its sides.
   *
   * The wrapper carries `data-overflow` — `"start"`, `"end"` or `"both"`, in
   * reading-direction terms, absent while it fits — for a caller's own affordance
   * (a scroll button) and for tests, which cannot read a mask.
   *
   * Off by default: it changes how every overflowing table looks.
   */
  edgeFade?: boolean;
}

/**
 * Below `sm` on a `stack="phone"` table: rows as blocks, the head visually hidden,
 * the first cell as a title, the others labelled by `data-label` (set by the table).
 */
const STACK_PHONE_CLASSES = cn(
  "max-sm:block max-sm:[&_tbody]:block max-sm:[&_tfoot]:block",
  "max-sm:[&_thead]:sr-only",
  "max-sm:[&_tbody_tr]:block max-sm:[&_tbody_tr]:py-2 max-sm:[&_tfoot_tr]:block max-sm:[&_tfoot_tr]:py-2",
  "max-sm:[&_tbody_td]:block max-sm:[&_tbody_td]:px-0 max-sm:[&_tbody_td]:py-0.5 max-sm:[&_tbody_td]:text-start",
  "max-sm:[&_tfoot_td]:block max-sm:[&_tfoot_td]:px-0 max-sm:[&_tfoot_td]:py-0.5",
  "max-sm:[&_tbody_td:first-child]:font-medium",
  "max-sm:[&_td[data-label]]:before:block max-sm:[&_td[data-label]]:before:text-caption max-sm:[&_td[data-label]]:before:font-medium max-sm:[&_td[data-label]]:before:text-muted max-sm:[&_td[data-label]]:before:content-[attr(data-label)]",
);

/**
 * A plain, static HTML table in the kit's tokens — for the detail views that need
 * rows and columns and none of {@link DataTable}'s sorting, filtering or paging.
 *
 * kastlan renders about twenty of these on shadcn's Table parts; the part names here
 * are the same idea (`TableHead` is the `<thead>`, `TableHeaderCell` the `<th>`), so
 * the move is a rename rather than a rewrite.
 *
 * The table sits in an overflow-x wrapper, because a table cannot shrink below its
 * content and on a phone it would otherwise widen the page. While it overflows that
 * wrapper becomes a tab stop and a `role="region"` named by the `TableCaption` (or the
 * table's own `aria-label`), so a keyboard user can scroll it and a reader can say
 * what it is — the same contract as {@link ScrollArea}.
 *
 * Alignment is logical throughout (`text-start` / `text-end`), so a right-to-left
 * page gets its first column on the right without a class changing.
 */
export function Table({
  density = "comfortable",
  zebra = false,
  hover = false,
  wrapperClassName,
  layout,
  framed = false,
  rowDividers = true,
  stack,
  edgeFade = false,
  className,
  "aria-label": ariaLabel,
  ref,
  ...rest
}: TableProps) {
  const captionId = useId();
  const [captions, setCaptions] = useState(0);
  const wrapper = useRef<HTMLDivElement | null>(null);
  const overflowing = useScrollOverflow(wrapper);
  const fade = useEdgeFade(wrapper, edgeFade);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const setTableRef = useMergedRef(tableRef, ref);

  // `stack="phone"`: label every body cell with its column's header text, and keep the
  // table's roles explicit — `display: block` on table parts drops their table
  // semantics in some engines. Re-run on any change to the rows, which the caller
  // renders and this component never sees.
  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!stack || !table) return;
    const label = () => {
      const heads = Array.from(table.tHead?.rows[0]?.cells ?? []).map((cell) => cell.textContent?.trim() ?? "");
      table.setAttribute("role", "table");
      for (const row of Array.from(table.rows)) {
        row.setAttribute("role", "row");
        let column = 0;
        for (const cell of Array.from(row.cells)) {
          const span = cell.colSpan || 1;
          if (cell.tagName === "TH") cell.setAttribute("role", cell.closest("thead") ? "columnheader" : "rowheader");
          else cell.setAttribute("role", "cell");
          const text = span === 1 && column > 0 ? heads[column] : undefined;
          if (cell.tagName === "TD" && text) cell.setAttribute("data-label", text);
          else cell.removeAttribute("data-label");
          column += span;
        }
      }
    };
    label();
    const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(label);
    observer?.observe(table, { childList: true, subtree: true, characterData: true });
    return () => observer?.disconnect();
  }, [stack]);

  const ctx = useMemo<TableContextValue>(
    () => ({
      density,
      zebra,
      hover,
      rowDividers,
      captionId,
      registerCaption: () => {
        setCaptions((n) => n + 1);
        return () => setCaptions((n) => n - 1);
      },
    }),
    [density, zebra, hover, rowDividers, captionId],
  );

  const regionName = captions > 0 ? { "aria-labelledby": captionId } : ariaLabel ? { "aria-label": ariaLabel } : null;

  return (
    <TableContext.Provider value={ctx}>
      <div
        ref={wrapper}
        // Only a region when it scrolls AND has a name: a landmark for every short
        // table on a page would bury the real ones.
        role={overflowing && regionName ? "region" : undefined}
        {...(overflowing ? regionName : null)}
        tabIndex={overflowing ? 0 : undefined}
        data-overflowing={overflowing || undefined}
        data-clips=""
        data-framed={framed || undefined}
        // `edgeFade`: the mask, `data-overflow` and the focus handling; nothing while off.
        {...fade}
        className={cn(
          // `relative`: the containing block for an `sr-only` caption.
          "relative w-full overflow-x-auto",
          // On the scroll wrapper itself, so its clipping keeps the rows inside the
          // rounded corners.
          framed && "rounded-box border border-subtle",
          THIN_SCROLLBAR_CLASS,
          "focus-visible:outline-focus focus-visible:-outline-offset-2 focus-visible:outline-focus-ink",
          wrapperClassName,
        )}
      >
        <table
          {...rest}
          ref={setTableRef}
          aria-label={ariaLabel}
          className={cn(
            "w-full caption-bottom border-collapse text-sm text-primary",
            density === "compact" && "text-xs",
            layout === "fixed" && "table-fixed",
            layout === "auto" && "table-auto",
            stack === "phone" && STACK_PHONE_CLASSES,
            className,
          )}
        />
      </div>
    </TableContext.Provider>
  );
}

export interface TableHeadProps extends ComponentPropsWithRef<"thead"> {
  /** The rule under the head. Default true; `false` for a quiet header over a small
   *  table (keksdose's VAT summary wrote `className="border-b-0"` to lose it). */
  bordered?: boolean;
}

export function TableHead({ bordered = true, className, ...rest }: TableHeadProps) {
  return (
    <SectionContext.Provider value="head">
      <thead {...rest} className={cn(bordered && "border-b border-subtle", className)} />
    </SectionContext.Provider>
  );
}

export interface TableBodyProps extends ComponentPropsWithRef<"tbody"> {
  /**
   * Shown as ONE full-width row (a {@link TableEmpty}) when the body has no rows —
   * `children` that render nothing: an empty `.map`, a `false`, `null`. kastlan hand-
   * writes that row with a counted `colSpan` in unit-values-editor, the meeting agenda
   * and invitations tabs, the journal-entry and invoice detail pages, and a column
   * added later leaves every one of those counts one short.
   */
  empty?: ReactNode;
}

export function TableBody({ className, empty, children, ...rest }: TableBodyProps) {
  // `toArray` drops null/undefined/booleans and flattens arrays, so `[[], false]` —
  // an empty map beside a conditional row that is off — is no rows.
  const hasRows = Children.toArray(children).length > 0;
  return (
    <SectionContext.Provider value="body">
      <tbody {...rest} className={cn("[&>tr:last-child]:border-b-0", className)}>
        {hasRows || empty === undefined || empty === null || empty === false ? (
          children
        ) : (
          <TableEmpty>{empty}</TableEmpty>
        )}
      </tbody>
    </SectionContext.Provider>
  );
}

export interface TableEmptyProps extends Omit<ComponentPropsWithRef<"tr">, "children"> {
  children: ReactNode;
  /** Columns to span. Default: MEASURED — the widest row of the table it renders in,
   *  counted after mount, so the row stays full width when a column is added. */
  colSpan?: number;
  /** Classes for the `<td>`. */
  cellClassName?: string;
}

/**
 * The "nothing here" row: one cell across every column, centred, muted. What
 * {@link TableBodyProps.empty} renders, and usable on its own for a body whose rows
 * are not its direct children.
 */
export function TableEmpty({ children, colSpan, cellClassName, className, ...rest }: TableEmptyProps) {
  const { density } = useContext(TableContext);
  const cell = useRef<HTMLTableCellElement | null>(null);
  const [measured, setMeasured] = useState(1);
  // Every render, deliberately: a column can appear in the head without anything this
  // row depends on changing. It cannot loop — setting the same count is a bail-out.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (colSpan !== undefined) return;
    const row = cell.current?.parentElement;
    const table = cell.current?.closest("table");
    if (!row || !table) return;
    let widest = 1;
    for (const r of Array.from(table.rows)) {
      if (r === row) continue;
      let n = 0;
      for (const c of Array.from(r.cells)) n += c.colSpan || 1;
      widest = Math.max(widest, n);
    }
    setMeasured(widest);
  });
  return (
    <tr {...rest} data-table-empty="" className={className}>
      <td
        ref={cell}
        colSpan={colSpan ?? measured}
        className={cn(
          // `none` keeps the message off the edges regardless: it is text, not a figure.
          density === "none" ? "py-2" : CELL_PAD[density],
          "text-center text-muted",
          cellClassName,
        )}
      >
        {children}
      </td>
    </tr>
  );
}

export type TableFootProps = ComponentPropsWithRef<"tfoot">;

/** The totals row. Not in the brief, but every ledger view has one and a `<tfoot>`
 *  is what tells a reader it is a total rather than one more row. */
export function TableFoot({ className, ...rest }: TableFootProps) {
  return (
    <SectionContext.Provider value="foot">
      <tfoot {...rest} className={cn("border-t border-strong font-medium", className)} />
    </SectionContext.Provider>
  );
}

const ROW_VARIANT: Record<TableRowVariant, string | false> = {
  row: false,
  group: "bg-surface-2 font-semibold",
  subtotal: "font-medium",
  // A 2px rule over the 1px divider the row above draws on its bottom: collapsed
  // borders meet on one line, the wider wins, and the heavier rule is what says "sum".
  total: "border-t-2 border-t-strong font-semibold",
};

/** The deprecated HTML `valign` attribute is replaced by a class-backed one. */
export interface TableRowProps extends ComponentPropsWithRef<"tr"> {
  /** Vertical alignment for every cell of the row that does not set its own. See
   *  {@link TableVAlign}. Left out, each cell keeps its default. */
  valign?: TableVAlign;
  /** See {@link TableRowVariant}. Default `row`. Zebra and hover tint ordinary rows
   *  only: a group heading or a total is not one more record. */
  variant?: TableRowVariant;
  /** The rule under this body row. Default: the table's `rowDividers`. */
  bordered?: boolean;
}

export function TableRow({ valign, variant = "row", bordered, className, ref: refProp, ...rest }: TableRowProps) {
  const { zebra, hover, rowDividers } = useContext(TableContext);
  const [section, sectionRef] = useSection<HTMLTableRowElement>();
  const ref = useMergedRef(sectionRef, refProp);
  const body = section === "body";
  const record = body && variant === "row";
  const row = (
    <tr
      ref={ref}
      {...rest}
      data-variant={variant === "row" ? undefined : variant}
      className={cn(
        body && (bordered ?? rowDividers) && "border-b border-subtle",
        record && zebra && "even:bg-surface-2",
        record && hover && "transition-colors hover:bg-hover",
        // A zebra row rests on the well, and `--bg-hover` sits only 1.00–1.02:1 from it
        // (0.33: the light well is the page colour): it hovers to the card instead, the
        // one fill that both steps 1.09–1.13:1 from the well and keeps every text role at
        // 4.5:1 (docs/colour-roles-harmonization.md §12.2). `even:hover:` outranks the
        // row's own `hover:`.
        record && zebra && hover && "even:hover:bg-surface",
        ROW_VARIANT[variant],
        // On the row as well, for a raw `<td>` of the caller's, which inherits it.
        valign && VALIGN[valign],
        className,
      )}
    />
  );
  return valign ? <RowVAlignContext.Provider value={valign}>{row}</RowVAlignContext.Provider> : row;
}

interface CellAlignProps {
  /** Shorthand for a figure column: end-aligned, tabular digits. */
  numeric?: boolean;
  /** Logical alignment. Default `start` (`end` when `numeric`). */
  align?: TableAlign;
  /** Vertical alignment. Default: the row's `valign`, else `bottom` for a head cell and
   *  `top` for a body cell. See {@link TableVAlign}. */
  valign?: TableVAlign;
}

/** The deprecated HTML `align` and `valign` attributes are replaced by class-backed ones. */
export interface TableHeaderCellProps extends Omit<ComponentPropsWithRef<"th">, "align" | "valign">, CellAlignProps {
  /**
   * Type size. Left out: `xs` in the head, the table's own size in the body — as
   * before. keksdose's VAT summary heads its columns at the body size and normal weight
   * (vat-summary.tsx:158–168, `font-normal` on each `<th>`), a quiet header over a
   * small table of figures, and could not say so without overriding classes.
   */
  size?: TableHeaderCellSize;
  /** Default `medium`. `normal` for the quiet header above; see {@link size}. */
  weight?: TableHeaderCellWeight;
  /**
   * A sortable column (0.65): the header becomes DataTable's sort button — its arrow
   * both ways at 40 % while `dir` is `null`, up or down while sorted — and the cell says
   * the sort with `aria-sort`. The caller holds the sort and orders the rows; `onToggle`
   * is the press. keksdose's budget page (dev #679) copied DataTable's header for this.
   */
  sort?: TableHeaderCellSort;
}

/** A {@link TableHeaderCell}'s sort: the column's direction, or `null` while unsorted. */
export interface TableHeaderCellSort {
  dir: SortDir | null;
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * A `<th>`. `scope` defaults to `col` in the head and `row` in the body — a header
 * cell in a body row is the row's label ("Net rent" in a key-value table), and a
 * reader needs the scope to read it with each cell beside it.
 */
export function TableHeaderCell({
  numeric = false,
  align,
  valign,
  size,
  weight = "medium",
  scope,
  sort,
  className,
  children,
  ref: refProp,
  ...rest
}: TableHeaderCellProps) {
  const { density } = useContext(TableContext);
  const [section, sectionRef] = useSection<HTMLTableCellElement>();
  const ref = useMergedRef(sectionRef, refProp);
  const rowVAlign = useContext(RowVAlignContext);
  const head = section === "head";
  const textSize = size ?? (head ? "xs" : undefined);
  return (
    <th
      ref={ref}
      {...rest}
      scope={scope ?? (section === "head" ? "col" : "row")}
      aria-sort={sort ? ariaSortOf(sort.dir) : rest["aria-sort"]}
      className={cn(
        CELL_PAD[density],
        ALIGN[align ?? (numeric ? "end" : "start")],
        numeric && "tabular-nums",
        VALIGN[valign ?? rowVAlign ?? (head ? "bottom" : "top")],
        HEADER_WEIGHT[weight],
        head ? "text-muted" : "text-secondary",
        textSize && HEADER_SIZE[textSize],
        className,
      )}
    >
      {sort ? (
        // Inline, so the cell's own alignment (`numeric`, `align`) places it.
        <SortHeaderButton className="inline-flex" dir={sort.dir} onClick={sort.onToggle}>
          {children}
        </SortHeaderButton>
      ) : (
        children
      )}
    </th>
  );
}

export interface TableCellProps extends Omit<ComponentPropsWithRef<"td">, "align" | "valign">, CellAlignProps {}

export function TableCell({ numeric = false, align, valign, className, ...rest }: TableCellProps) {
  const { density } = useContext(TableContext);
  const rowVAlign = useContext(RowVAlignContext);
  return (
    <td
      {...rest}
      className={cn(
        CELL_PAD[density],
        VALIGN[valign ?? rowVAlign ?? "top"],
        ALIGN[align ?? (numeric ? "end" : "start")],
        numeric && "tabular-nums whitespace-nowrap",
        className,
      )}
    />
  );
}

export type TableCaptionProps = ComponentPropsWithRef<"caption">;

/**
 * The table's title. Beneath the table by default (`caption-bottom`, the shadcn
 * convention kastlan's views already follow); `className="caption-top"` moves it.
 * `className="sr-only"` keeps it for readers only — the wrapper is `relative`, so
 * the hidden caption stays inside it.
 *
 * It also names the scroll region when the table overflows: it registers itself
 * with the {@link Table} so the wrapper points at an id that exists, and never at
 * one that does not.
 */
export function TableCaption({ className, id, ...rest }: TableCaptionProps) {
  const { captionId, registerCaption } = useContext(TableContext);
  useLayoutEffect(() => (id ? undefined : registerCaption()), [id, registerCaption]);
  return <caption {...rest} id={id ?? captionId} className={cn("mt-2 text-start text-sm text-muted", className)} />;
}
