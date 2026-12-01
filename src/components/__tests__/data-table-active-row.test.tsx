import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DATA_TABLE_ACTIVE_ROW_CLASS, DataTable } from "../data-table";
import type { DataTableColumn, DataTableProps } from "../data-table";
import { stubPhone } from "../../test/viewport";

/**
 * `activeRowId` (0.67, kit round A, A18): the open row — its detail beside or under the table —
 * drawn in the well and marked `aria-current`, where Kurvenschmiede's gear tables and keksdose's
 * price book painted it through `rowClassName` and told no screen reader.
 */

interface Row {
  id: number;
  name: string;
}
const ROWS: Row[] = [
  { id: 1, name: "Spur gear" },
  { id: 2, name: "Worm gear" },
];
const COLUMNS: DataTableColumn<Row>[] = [{ key: "name", header: "Name", cell: (r) => r.name }];

function Page(props: Partial<DataTableProps<Row>>) {
  return (
    <MemoryRouter>
      <DataTable rows={ROWS} columns={COLUMNS} rowKey={(r) => r.id} onRowClick={() => undefined} {...props} />
    </MemoryRouter>
  );
}

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["a wide screen", "row"],
  ["a phone", "listitem"],
] as const)("activeRowId on %s", (where, role) => {
  const rowOf = (name: string) =>
    screen.getAllByRole(role).find((el) => el.textContent?.includes(name)) as HTMLElement;

  it("marks the open row — aria-current and the well — and joins its own rowClassName", () => {
    if (where === "a phone") stubPhone();
    render(<Page activeRowId={2} rowClassName={(r) => (r.id === 2 ? "own-tint" : undefined)} />);
    const open = rowOf("Worm gear");
    const marked = open.closest("[aria-current]") ?? open.querySelector("[aria-current]");
    expect(marked).toHaveAttribute("aria-current", "true");
    expect((marked as HTMLElement).className).toContain("bg-surface-2");
    expect((marked as HTMLElement).className).toContain("own-tint");
    const other = rowOf("Spur gear");
    expect(other.closest("[aria-current]") ?? other.querySelector("[aria-current]")).toBeNull();
  });

  it("compares as the row keys do, as strings; null opens none", () => {
    if (where === "a phone") stubPhone();
    const { rerender } = render(<Page activeRowId="1" />);
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
    rerender(<Page activeRowId={null} />);
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(0);
  });
});

it("is one spelling of the selected-row recipe", () => {
  expect(DATA_TABLE_ACTIVE_ROW_CLASS).toBe(
    "bg-surface-2 hover:bg-surface-2 hover:outline hover:-outline-offset-1 hover:outline-strong",
  );
});
