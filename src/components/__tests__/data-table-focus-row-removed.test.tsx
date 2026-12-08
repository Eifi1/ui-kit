import { useEffect, useMemo, useRef, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../data-table";
import type { DataTableColumn } from "../data-table";
import { flushMicrotasks } from "../../test/tasks";
import { stubPhone } from "../../test/viewport";

/**
 * When the row holding the focus leaves the table — its own delete, a status change that
 * filters it out, an approval — focus fell to `<body>`, and a keyboard or screen-reader
 * user started again from the top of the page (refactor audit 2026-10-30, DSP-4). The
 * table now puts it on the row that took the removed row's place, else the last row, else
 * the table itself, and says how many rows are left.
 */

interface Row {
  id: number;
  name: string;
}
const ABC: Row[] = [
  { id: 1, name: "A" },
  { id: 2, name: "B" },
  { id: 3, name: "C" },
];

function Host({
  initial = ABC,
  focusable = true,
  confirmFirst = false,
  optimistic = false,
  ownClose = false,
  unfocusableFirst = false,
}: {
  initial?: Row[];
  focusable?: boolean;
  /** A confirm dialog outside the table asks first, as `useConfirm` does. */
  confirmFirst?: boolean;
  /** Yes removes the row at once and the dialog stays, "Deleting…", until Done. */
  optimistic?: boolean;
  /** …and Done closes it through the dialog's own state: the table does not render. */
  ownClose?: boolean;
  /** Each row's first control cannot take the focus (`display: none`). */
  unfocusableFirst?: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [asking, setAsking] = useState<number | null>(null);
  const remove = (id: number) => setRows((rs) => rs.filter((r) => r.id !== id));
  const columns = useMemo<DataTableColumn<Row>[]>(
    () => [
      { key: "name", header: "Name", cell: (r) => r.name },
      {
        key: "del",
        header: "Delete",
        noRowLink: true,
        cell: (r) => (
          <>
            {unfocusableFirst && (
              <button type="button" style={{ display: "none" }}>
                Undo {r.name}
              </button>
            )}
            <button type="button" onClick={() => (confirmFirst ? setAsking(r.id) : remove(r.id))}>
              Delete {r.name}
            </button>
          </>
        ),
      },
    ],
    [confirmFirst, unfocusableFirst],
  );
  return (
    <MemoryRouter>
      <button type="button">Outside</button>
      <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} onRowClick={focusable ? () => {} : undefined} />
      {asking !== null &&
        (optimistic ? (
          <PendingBox key={asking} onYes={() => remove(asking)} onDone={ownClose ? undefined : () => setAsking(null)} />
        ) : (
          <ConfirmBox
            onYes={() => {
              remove(asking);
              setAsking(null);
            }}
          />
        ))}
      <button type="button" onClick={() => remove(2)}>
        Remove B from outside
      </button>
    </MemoryRouter>
  );
}

function ConfirmBox({ onYes }: { onYes: () => void }) {
  const yes = useRef<HTMLButtonElement>(null);
  useEffect(() => yes.current?.focus(), []);
  return (
    <div role="alertdialog" aria-label="Delete?">
      <button type="button" ref={yes} onClick={onYes}>
        Yes
      </button>
    </div>
  );
}

/** Yes removes the row and keeps the dialog — an optimistic delete, its request in flight —
 *  until Done; without `onDone` the dialog closes itself (`useConfirm`'s provider, a
 *  Modal's exit), and the table does not render with it. */
function PendingBox({ onYes, onDone }: { onYes: () => void; onDone?: () => void }) {
  const [open, setOpen] = useState(true);
  const yes = useRef<HTMLButtonElement>(null);
  useEffect(() => yes.current?.focus(), []);
  if (!open) return null;
  return (
    <div role="alertdialog" aria-label="Delete?">
      <button type="button" ref={yes} onClick={onYes}>
        Yes
      </button>
      <button type="button" onClick={onDone ?? (() => setOpen(false))}>
        Done
      </button>
    </div>
  );
}

const deleteButton = (name: string) => screen.getByRole("button", { name: `Delete ${name}` });
const rowOf = (name: string) => screen.getByRole("cell", { name }).closest("tr");

/** Focus a control the way a user's press does, then press it. */
function press(el: HTMLElement) {
  act(() => el.focus());
  fireEvent.click(el);
}

afterEach(() => vi.useRealTimers());

describe("DataTable keeps the focus when its row leaves (audit 2026-10-30 DSP-4)", () => {
  it("a focusable row's own delete: the row now in its place takes the focus", () => {
    render(<Host />);
    press(deleteButton("B"));
    expect(screen.queryByRole("cell", { name: "B" })).toBeNull();
    expect(document.activeElement).toBe(rowOf("C"));
  });

  it("rows without onRowClick: the next row's first control takes it", () => {
    render(<Host focusable={false} />);
    press(deleteButton("B"));
    expect(document.activeElement).toBe(deleteButton("C"));
  });

  it("the last row goes: the row now last takes it", () => {
    render(<Host />);
    press(deleteButton("C"));
    expect(document.activeElement).toBe(rowOf("B"));
  });

  it("the only row goes: the table itself, by its name", () => {
    render(<Host initial={[ABC[0]]} />);
    press(deleteButton("A"));
    expect(document.activeElement).toBe(screen.getByRole("table", { name: "Data table" }));
  });

  it("says how many rows are left", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Host />);
    press(deleteButton("B"));
    await act(async () => {
      vi.advanceTimersByTime(60);
    });
    expect(screen.getByRole("status")).toHaveTextContent("2 of 2 rows");
  });

  it("a confirm dialog that held the focus while the row went: back into the table", () => {
    render(<Host confirmFirst />);
    press(deleteButton("B"));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Yes" }));
    press(screen.getByRole("button", { name: "Yes" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(rowOf("C"));
  });

  it("an overlay that held the focus while the row went, closed later: back into the table (0.52 code review)", () => {
    // An optimistic delete: the row goes while the confirm still says "Deleting…"; the
    // confirm closes once the request is done, and hands the focus to its opener — the
    // removed row's button — so it fell to <body>.
    render(<Host confirmFirst optimistic />);
    press(deleteButton("B"));
    press(screen.getByRole("button", { name: "Yes" }));
    expect(screen.queryByRole("cell", { name: "B" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Yes" }));
    press(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(rowOf("C"));
  });

  it("…and when the overlay closes without the table rendering (0.52 code review)", async () => {
    render(<Host confirmFirst optimistic ownClose />);
    press(deleteButton("B"));
    press(screen.getByRole("button", { name: "Yes" }));
    press(screen.getByRole("button", { name: "Done" }));
    await flushMicrotasks();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(rowOf("C"));
  });

  it("a click on the page's background, the focus left nowhere: a later removal leaves it alone (0.52 code review)", async () => {
    // A background refetch, a sync from another tab: no user action, and the focus — and
    // the scroll, and a screen reader's announcement — went back into the table.
    render(<Host />);
    act(() => deleteButton("B").focus());
    act(() => deleteButton("B").blur());
    await flushMicrotasks();
    fireEvent.click(screen.getByRole("button", { name: "Remove B from outside" }));
    expect(screen.queryByRole("cell", { name: "B" })).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("a next row whose first control cannot take the focus: its next one does (0.52 code review)", () => {
    render(<Host focusable={false} unfocusableFirst />);
    press(deleteButton("B"));
    expect(document.activeElement).toBe(deleteButton("C"));
  });

  it("leaves alone a focus the user has taken elsewhere", () => {
    render(<Host />);
    act(() => deleteButton("B").focus());
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    act(() => screen.getByRole("button", { name: "Outside" }).blur());
    fireEvent.click(screen.getByRole("button", { name: "Remove B from outside" }));
    expect(screen.queryByRole("cell", { name: "B" })).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("on a phone: the card now in its place", () => {
    const restore = stubPhone();
    try {
      render(<Host />);
      press(deleteButton("B"));
      // The stretched card's title control is the card's way in (0.50 K4).
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "C" }));
    } finally {
      restore();
    }
  });

  it("on a phone, the only card goes: the list, by the table's name", () => {
    const restore = stubPhone();
    try {
      render(<Host initial={[ABC[0]]} />);
      press(deleteButton("A"));
      expect(document.activeElement).toBe(screen.getByRole("list", { name: "Data table" }));
    } finally {
      restore();
    }
  });
});

/**
 * Under `virtualize` the row now at the gone row's index need not be drawn: the focus goes
 * through the row window's mover, which draws it, then focuses it (refactor audit
 * 2026-12-08, TBL-3 b). The focus return's check runs after the layout effect that hands it
 * the window's mover (data-table.tsx, `focusReturn.settle()`): a split of DataTable that
 * leaves the mover unset there leaves the focus on <body>.
 */
describe("DataTable keeps the focus when its row leaves, under virtualize (audit 2026-12-08 TBL-3 b)", () => {
  // The row window's geometry, as data-table-virtual.test.tsx models it: the scroller shows
  // 400px under a 40px header, every row counts as 40px.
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
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this instanceof HTMLElement && this.querySelector(":scope > table[data-virtualized]")) return rect(0, 400);
      if (this.matches("tbody[data-vt-body]")) {
        const scroller = this.closest("table[data-virtualized]")?.parentElement;
        return rect(40 - (scroller?.scrollTop ?? 0), 0);
      }
      return rect(0, 0);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  function Windowed() {
    const [rows, setRows] = useState<Row[]>(() =>
      Array.from({ length: 1000 }, (_, i) => ({ id: i, name: `Row ${i}` })),
    );
    const columns = useMemo<DataTableColumn<Row>[]>(
      () => [
        { key: "name", header: "Name", cell: (r) => r.name },
        {
          key: "del",
          header: "Delete",
          noRowLink: true,
          cell: (r) => (
            <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}>
              Delete {r.name}
            </button>
          ),
        },
      ],
      [],
    );
    return (
      <MemoryRouter>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(r) => r.id}
          paginated={false}
          virtualize={{ estimateRowHeight: 40, overscan: 5 }}
          onRowClick={() => {}}
        />
      </MemoryRouter>
    );
  }

  it("the row now at its index, drawn by the window's mover, takes the focus", () => {
    render(<Windowed />);
    const table = screen.getByRole("table");
    const scroller = table.parentElement as HTMLElement;
    // Row 3's own delete holds the focus while the rows scroll far below it: the focused
    // row stays drawn, the row after it does not.
    act(() => deleteButton("Row 3").focus());
    act(() => {
      scroller.scrollTop = 500 * 40;
      fireEvent.scroll(scroller);
    });
    expect(screen.getByRole("cell", { name: "Row 3" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Row 4" })).toBeNull();

    fireEvent.click(deleteButton("Row 3"));
    expect(screen.queryByRole("cell", { name: "Row 3" })).toBeNull();
    const now = document.activeElement as HTMLElement;
    expect(now.tagName).toBe("TR");
    expect(now.dataset.rowIndex).toBe("3");
    expect(now).toBe(rowOf("Row 4"));
  });
});
