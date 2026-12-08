import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../data-table";
import type { DataTableColumn, DataTableGroupBy, DataTableProps, MobileSwipeActions } from "../data-table";
import { dateFilter, selectFilter, textFilter } from "../data-table-filters";
import { stubPhone, stubResizeObserver, type ResizeObserverStub } from "../../test/viewport";

/**
 * DataTable's rendered structure, whole, across the configurations its layouts branch on
 * (refactor audit 2026-12-08, TBL-3 a). The rest of the suite queries by role, text and the
 * markers a feature owns, so a block of JSX that moves and drops a class, a `data-*`
 * attribute or a wrapper on the way passes every test that does not ask for that exact
 * thing. These pin the tree instead: tags, attributes (sorted by name; their order in the
 * DOM is the order of the props in the JSX, which means nothing), class strings as
 * written, the inputs' checked and value state, and text. A pure move of code — TBL-4's
 * row model, commands, phone list and desktop view — must leave every file byte-identical;
 * a change that means to change the output updates them in the same commit.
 *
 * `useId` values are numbered by their first appearance, `«id1»` on: an id is the place
 * of its `useId` call among the table's components, and moving the call into a child
 * renumbers it while it still says the same thing. Each tree is the whole `<body>`, so a
 * portal (the phone's row dialog) is in it.
 */

interface Row {
  id: number;
  name: string;
  status: "open" | "paid";
  amount: number;
  date: string;
  email: string;
}

const DATES = [
  "2026-11-22",
  "2026-11-22",
  "2026-11-22",
  "2026-11-21",
  "2026-11-21",
  "2026-11-20",
  "2026-10-30",
  "2026-10-30",
  "2026-10-29",
  "2026-10-29",
  "2026-10-29",
  "2026-10-28",
];
const ROWS: Row[] = DATES.map((date, i) => ({
  id: i + 1,
  name: `Row ${i + 1}`,
  status: i % 3 === 0 ? "paid" : "open",
  amount: (i + 1) * 10.5,
  date,
  email: `row${i + 1}@example.test`,
}));

const COLUMNS: DataTableColumn<Row>[] = [
  { key: "name", header: "Name", cell: (r) => r.name, sortBy: (r) => r.name, filter: textFilter((r) => r.name) },
  {
    key: "status",
    header: "Status",
    cell: (r) => r.status,
    filter: selectFilter((r) => r.status, { open: "Open", paid: "Paid" }),
  },
  {
    key: "amount",
    header: "Amount",
    cell: (r) => r.amount.toFixed(2),
    sortBy: (r) => r.amount,
    className: "text-right",
    footer: (rows) => rows.reduce((sum, r) => sum + r.amount, 0).toFixed(2),
  },
  { key: "date", header: "Date", cell: (r) => r.date, sortBy: (r) => r.date, filter: dateFilter((r) => r.date) },
  { key: "email", header: "Email", cell: (r) => r.email },
];
/** The columns without a totals row. */
const PLAIN = COLUMNS.map((c) => ({ ...c, footer: undefined }));

const PERIOD: DataTableGroupBy<Row> = {
  key: (r) => r.date.slice(0, 7),
  label: (k) => `Period ${k}`,
  end: (_k, rows) => `${rows.length} rows`,
};
const DAY: DataTableGroupBy<Row> = { key: (r) => r.date, label: (k) => `Day ${k}` };

const noop = () => {};
const selected = (ids: number[]): NonNullable<DataTableProps<Row>["selection"]> => ({
  isSelected: (r) => ids.includes(r.id),
  onToggle: noop,
  allSelected: false,
  someSelected: ids.length > 0,
  onToggleAll: noop,
});
const swipes = (): MobileSwipeActions => ({
  end: [{ id: "archive", label: "Archive", tone: "neutral", onCommit: noop }],
  start: [{ id: "reject", label: "Reject", tone: "danger", onCommit: noop }],
});

function table(props: Partial<DataTableProps<Row>>): ReactElement {
  return (
    <MemoryRouter>
      <DataTable<Row> rows={ROWS} columns={PLAIN} rowKey={(r) => r.id} {...props} />
    </MemoryRouter>
  );
}

// ---- The environment a configuration needs, undone after each case ----

const restore: (() => void)[] = [];
afterEach(() => {
  while (restore.length) restore.pop()!();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function phone() {
  restore.push(stubPhone());
}

/** The row window's geometry, as data-table-head-groups.test.tsx models it: the scroller
 *  shows 400px, the first windowed body starts under a 40px header. */
function windowGeometry() {
  const rect = (top: number, height: number) =>
    ({
      top,
      bottom: top + height,
      height,
      left: 0,
      right: 800,
      width: 800,
      x: 0,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this instanceof HTMLElement && this.querySelector(":scope > table[data-virtualized]")) return rect(0, 400);
    if (this.matches("tbody[data-vt-body]")) return rect(40, 0);
    return rect(0, 0);
  });
}

/** The fit's widths, as data-table-fit.test.tsx models the auto layout: each header its
 *  natural width, the `grow` column the rest, the scroller `avail` wide. */
function fitWidths(avail: number) {
  // By the header's text, which is how the model finds a `<th>`'s column.
  const width: Record<string, number> = { Name: 200, Status: 120, Amount: 140, Date: 160, Email: 260 };
  const ro: ResizeObserverStub = stubResizeObserver();
  restore.push(() => ro.restore());
  const stub = (name: "clientWidth" | "offsetWidth", get: (this: HTMLElement) => number) => {
    const before = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
    restore.push(() => {
      if (before) Object.defineProperty(HTMLElement.prototype, name, before);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
    });
  };
  const keyOf = (th: HTMLElement) => th.textContent?.trim() ?? "";
  const layout = (t: HTMLElement) => {
    const ths = [...t.querySelectorAll<HTMLElement>("thead th")];
    const growTh = ths.find((th) => th.className.includes("w-full"));
    const others = ths.filter((th) => th !== growTh).reduce((sum, th) => sum + (width[keyOf(th)] ?? 50), 0);
    const grow = growTh ? Math.max(avail - others, 160) : 0;
    return { table: growTh ? others + grow : Math.max(avail, others), grow, growTh };
  };
  stub("clientWidth", function () {
    return this.hasAttribute("data-clips") ? avail : 0;
  });
  stub("offsetWidth", function () {
    if (this.tagName === "TABLE") return layout(this).table;
    if (this.tagName === "TH" && this.closest("thead")) {
      const l = layout(this.closest("table") as HTMLElement);
      return l.growTh === this ? l.grow : (width[keyOf(this)] ?? 50);
    }
    return 0;
  });
}

// ---- The serialization ----

/** React's `useId` spellings: 19.2's `_r_1_`, 19.1's `«r1»`, 18's `:r1:`. */
const REACT_ID = /_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g;

function structure(root: Element): string {
  const ids = new Map<string, string>();
  const named = (value: string) =>
    value.replace(REACT_ID, (id) => {
      if (!ids.has(id)) ids.set(id, `«id${ids.size + 1}»`);
      return ids.get(id)!;
    });
  const lines: string[] = [];
  const walk = (node: Node, depth: number) => {
    const pad = "  ".repeat(depth);
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent) lines.push(`${pad}${JSON.stringify(node.textContent)}`);
      return;
    }
    if (!(node instanceof Element)) return;
    const attrs = [...node.attributes]
      .map((a) => a.name)
      .sort()
      .map((name) => ` ${name}=${JSON.stringify(named(node.getAttribute(name) ?? ""))}`);
    // What a property holds and no attribute says: a box's state, a field's value.
    if (node instanceof HTMLInputElement && (node.type === "checkbox" || node.type === "radio")) {
      attrs.push(` :checked=${node.checked}`);
      if (node.indeterminate) attrs.push(" :indeterminate=true");
    } else if (
      node instanceof HTMLInputElement ||
      node instanceof HTMLSelectElement ||
      node instanceof HTMLTextAreaElement
    ) {
      attrs.push(` :value=${JSON.stringify(node.value)}`);
    }
    lines.push(`${pad}<${node.tagName.toLowerCase()}${attrs.join("")}>`);
    for (const child of node.childNodes) walk(child, depth + 1);
  };
  walk(root, 0);
  return `${lines.join("\n")}\n`;
}

// ---- The configurations ----

interface Config {
  name: string;
  setup?: () => void;
  ui: () => ReactElement;
}

const DESKTOP: Config[] = [
  {
    name: "desktop-paged",
    ui: () => table({ defaultPageSize: 5 }),
  },
  {
    name: "desktop-selection-link",
    ui: () =>
      table({
        selection: selected([2, 3]),
        onRowClick: noop,
        rowHref: (r) => `/rows/${r.id}`,
        activeRowId: 2,
        caption: "Invoices",
        expandedRow: (r) => <p>Details of {r.name}</p>,
        isExpanded: (r) => r.id === 1,
        rowClassName: (r) => (r.status === "paid" ? "text-muted" : undefined),
        rowAttributes: (r) => ({ "data-status": r.status }),
      }),
  },
  {
    name: "desktop-groups-heads",
    ui: () =>
      table({
        groupBy: [
          { ...PERIOD, keys: ["2026-12", "2026-11", "2026-10", "2026-09"] },
          { ...DAY, empty: () => null },
        ],
        headGroups: [
          ["2026-11", "2026-11-25"],
          ["2026-11", "2026-11-24"],
          ["2026-11", "2026-11-23"],
          ["2026-11", "2026-11-22"],
        ],
      }),
  },
  {
    name: "desktop-virtual-grouped",
    setup: windowGeometry,
    ui: () => (
      <MemoryRouter>
        <DataTable<Row>
          rows={Array.from({ length: 60 }, (_, i) => ({ ...ROWS[i % 12], id: i + 1, name: `Row ${i + 1}` }))}
          columns={PLAIN}
          rowKey={(r) => r.id}
          paginated={false}
          virtualize={{ estimateRowHeight: 40, overscan: 2 }}
          groupBy={[PERIOD, DAY]}
          onRowClick={noop}
          selection={selected([])}
          leadingRow={<span>Opening balance</span>}
        />
      </MemoryRouter>
    ),
  },
  {
    name: "desktop-server-loading",
    ui: () =>
      table({
        rows: [],
        serverPagination: { page: 0, pageSize: 10, total: 0, onPageChange: noop, isLoading: true },
      }),
  },
  {
    name: "desktop-server-page",
    ui: () =>
      table({
        rows: ROWS.slice(0, 5),
        serverPagination: {
          page: 1,
          pageSize: 5,
          total: 14,
          onPageChange: noop,
          onPageSizeChange: noop,
          isLoading: true,
        },
        onSortsChange: noop,
        onFiltersChange: noop,
      }),
  },
  {
    name: "desktop-load-more",
    ui: () =>
      table({
        paginated: false,
        groupBy: PERIOD,
        loadMore: { hasMore: true, onLoadMore: noop, label: "Load September" },
      }),
  },
  {
    name: "desktop-footer-leading",
    ui: () =>
      table({
        columns: COLUMNS,
        footerLabel: "Total",
        leadingRow: <span>Opening balance</span>,
        leadingRowSticky: true,
        defaultPageSize: 10,
      }),
  },
  {
    name: "desktop-fit",
    setup: () => fitWidths(700),
    ui: () =>
      table({
        columns: PLAIN.map((c) =>
          c.key === "name"
            ? { ...c, grow: true }
            : c.key === "email"
              ? { ...c, fitPriority: 1 }
              : c.key === "date"
                ? { ...c, fitPriority: 2 }
                : c,
        ),
      }),
  },
  {
    name: "desktop-hidden-filter",
    setup: () => localStorage.setItem("hbui-table:structure", JSON.stringify({ hidden: ["status"] })),
    ui: () =>
      table({
        storageKey: "structure",
        filters: { status: { type: "select", values: ["open"] } },
        onFiltersChange: noop,
      }),
  },
  {
    name: "desktop-row-actions",
    ui: () =>
      table({
        rows: ROWS.slice(0, 3),
        rowActions: [
          { kind: "edit", onAction: noop },
          { kind: "delete", onAction: noop },
        ],
        mobileSwipeActions: swipes,
        desktopSwipeActions: { collapse: "menu" },
        rowName: (r) => r.name,
      }),
  },
  {
    name: "desktop-minimal",
    ui: () =>
      table({
        rows: ROWS.slice(0, 4),
        frame: false,
        density: "compact",
        chrome: "minimal",
        toolbar: <button type="button">Export</button>,
        edgeFade: true,
        caption: "Hidden caption",
        hideCaption: true,
        sorts: [{ key: "amount", dir: "desc" }],
        keyFilter: { keys: [1, 2], column: "ref", label: "Only these 2 rows", onClear: noop },
        empty: "Nothing here",
      }),
  },
];

const PHONE: Config[] = [
  {
    name: "phone-default-card",
    setup: phone,
    ui: () =>
      table({
        columns: [
          { ...PLAIN[0], mobile: "primary" },
          { ...PLAIN[1], role: "status" },
          PLAIN[2],
          PLAIN[3],
          PLAIN[4],
          {
            key: "actions",
            header: "Actions",
            role: "actions",
            cell: (r) => <button type="button">Edit {r.name}</button>,
          },
        ],
        mobileGroupBy: { ...PERIOD, keys: ["2026-12", "2026-11", "2026-10"] },
        mobileDetailsInRow: true,
        onRowClick: noop,
        rowHref: (r) => `/rows/${r.id}`,
        isExpanded: (r) => r.id === 2,
        expandedRow: (r) => <p>Notes for {r.name}</p>,
        activeRowId: 3,
        mobileSwipeActions: swipes,
      }),
  },
  {
    name: "phone-mobile-card",
    setup: phone,
    ui: () =>
      table({
        defaultPageSize: 5,
        mobileCard: (r) => (
          <div>
            <strong>{r.name}</strong> {r.amount.toFixed(2)}
          </div>
        ),
        onRowClick: noop,
      }),
  },
  {
    name: "phone-dialog-open",
    setup: phone,
    ui: () =>
      table({
        rows: ROWS.slice(0, 3),
        mobileExpandAsDialog: true,
        onRowClick: noop,
        isExpanded: (r) => r.id === 2,
        expandedRow: (r) => <p>Editing {r.name}</p>,
      }),
  },
  {
    name: "phone-fill-bounded",
    setup: () => {
      phone();
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
    },
    ui: () =>
      table({
        fillHeight: true,
        paginated: false,
        loadMore: { hasMore: true, onLoadMore: noop },
      }),
  },
  {
    name: "phone-select-mode",
    setup: phone,
    ui: () => table({ rows: ROWS.slice(0, 4), selection: selected([2]), mobileSwipeActions: swipes }),
  },
  {
    name: "phone-sort-filters-footer",
    setup: phone,
    ui: () =>
      table({
        rows: ROWS.slice(0, 5),
        columns: COLUMNS,
        mobileSort: true,
        sorts: [{ key: "amount", dir: "asc" }],
        onSortsChange: noop,
        keyFilter: { keys: [1, 2, 3], column: "ref", onClear: noop },
        footerLabel: "Total",
        leadingRow: <span>Opening balance</span>,
        leadingRowSticky: true,
        mobileGroupBy: (r) => r.status,
        mobileGroupLabel: (k) => `Status ${k}`,
        caption: "Ledger",
        serverPagination: { page: 0, pageSize: 5, total: 12, onPageChange: noop },
      }),
  },
];

describe("DataTable's structure (refactor audit 2026-12-08, TBL-3 a)", () => {
  it.each([...DESKTOP, ...PHONE])("$name", async ({ name, setup, ui }) => {
    setup?.();
    render(ui());
    await expect(structure(document.body)).toMatchFileSnapshot(`./__snapshots__/data-table-structure/${name}.txt`);
  });
});
