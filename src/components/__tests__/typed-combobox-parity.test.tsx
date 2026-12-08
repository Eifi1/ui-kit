import { useState, type ReactElement } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "../combobox";
import { InlineEntityCombobox } from "../inline-entity-combobox";
import { stubDesktop, stubPhone } from "../../test/viewport";

/**
 * The two typed comboboxes, held to ONE rule per aspect (refactor audit 2026-12-08, CBX-6):
 * Combobox (free text) and InlineEntityCombobox (an option id) were one control written
 * twice, and four of the five defects that audit found were drift between the copies. Each
 * case runs on both twins; the rows Marcel decided (2026-12-08, "as recommended") are the
 * behaviour changes: a desktop blur closes the list, Combobox's sheet says "No results",
 * sheet rows are not tab stops, InlineEntityCombobox ranks in four tiers, and Combobox's
 * create row — still first — is reachable by the arrows and carries the "+".
 */

afterEach(() => vi.unstubAllGlobals());

const NAMES = ["Parent", "Rental", "Rent"];
const OPTIONS = NAMES.map((name) => ({ value: name.toLowerCase(), label: name }));

/** Each twin, with what its create row offers and how a typed text becomes one. */
const TWINS: Record<string, { field: (create?: boolean) => ReactElement }> = {
  Combobox: {
    field: (create) => {
      function Field() {
        const [value, setValue] = useState("");
        return (
          <Combobox
            label="Payee"
            value={value}
            onChange={setValue}
            options={NAMES}
            createLabel={create ? (q) => `Use “${q}”` : undefined}
          />
        );
      }
      return <Field />;
    },
  },
  InlineEntityCombobox: {
    field: (create) => {
      function Field() {
        const [value, setValue] = useState<string | null>(null);
        return (
          <InlineEntityCombobox<string>
            label="Payee"
            value={value}
            onChange={(next) => setValue(next as string | null)}
            options={OPTIONS}
            onCreate={create ? () => {} : undefined}
            createLabel={create ? (q) => `Use “${q}”` : undefined}
          />
        );
      }
      return <Field />;
    },
  },
};

const field = () => screen.getByRole("combobox", { name: /Payee/ });
const rowNames = (list: HTMLElement) =>
  within(list)
    .getAllByRole("option")
    .map((o) => o.textContent?.trim());

describe.each(Object.keys(TWINS))("%s on a desktop", (name) => {
  const twin = TWINS[name];

  it("a click on the field it is in reopens a closed list", () => {
    stubDesktop();
    render(twin.field());
    act(() => field().focus());
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(field());
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("a blur closes the list (decided)", () => {
    stubDesktop();
    render(twin.field());
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "r" } });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    act(() => field().blur());
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("ranks the whole name, then its start, then a match inside it (decided: four tiers)", () => {
    stubDesktop();
    render(twin.field());
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "rent" } });
    expect(rowNames(screen.getByRole("listbox"))).toEqual(["Rent", "Rental", "Parent"]);
  });

  it("the create row has the one look — a “+” — and the arrows reach it (decided)", () => {
    stubDesktop();
    render(twin.field(true));
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: "re" } });
    const list = screen.getByRole("listbox");
    const rows = within(list).getAllByRole("option");
    const create = within(list).getByRole("option", { name: /Use “re”/ });
    expect(create.querySelector("svg")).not.toBeNull();
    expect(create).toHaveAttribute("id");
    // Combobox's stays first, InlineEntityCombobox's last: the position is the variant's.
    const first = name === "Combobox";
    expect(rows.indexOf(create)).toBe(first ? 0 : rows.length - 1);
    for (let i = 0; i < (first ? 1 : rows.length); i++) fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(field()).toHaveAttribute("aria-activedescendant", create.id);
  });
});

describe.each(Object.keys(TWINS))("%s on a phone", (name) => {
  const twin = TWINS[name];
  const open = () => {
    stubPhone();
    render(twin.field());
    act(() => field().focus());
    return screen.getByRole("dialog");
  };

  it("the sheet's rows are not tab stops: its search box names the row (decided)", () => {
    const sheet = open();
    const rows = within(sheet).getAllByRole("option");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveAttribute("tabindex", "-1");
  });

  it("a search that matches nothing says so in the sheet (decided)", () => {
    const sheet = open();
    fireEvent.change(document.activeElement as HTMLElement, { target: { value: "zzz" } });
    expect(within(sheet).getByText("No results", { selector: "li" })).toBeVisible();
  });

  it("the search box is named, with no placeholder", () => {
    const sheet = open();
    expect(within(sheet).getByRole("textbox")).toHaveAccessibleName("Search");
  });

  it("a close hands the focus back to the field", () => {
    const sheet = open();
    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(field());
  });
});
