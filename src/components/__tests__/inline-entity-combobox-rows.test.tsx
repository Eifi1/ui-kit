import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InlineEntityCombobox } from "../inline-entity-combobox";
import { stubDesktop, stubPhone } from "../../test/viewport";

/**
 * Refactor audit 2026-12-08, CBX-5: InlineEntityCombobox takes a `ComboOption` but drew only
 * part of it. No `icon` in either list (keksdose's category symbols, live #290, at its 12
 * CategoryCombobox sites), and no `sublabel` in the phone sheet — where `disabled`'s own doc
 * sends the reason, because a hover tooltip is the one explanation a phone cannot show
 * (keksdose's transfer leg: the partner account dimmed with no reason). The panel pickers and
 * Autocomplete draw all three.
 */

afterEach(() => vi.unstubAllGlobals());

const ACCOUNTS = [
  { value: "a", label: "Checking", icon: <svg data-testid="icon-a" /> },
  {
    value: "b",
    label: "Savings",
    icon: <svg data-testid="icon-b" />,
    disabled: true,
    sublabel: "The other leg is on this account",
  },
];

function field() {
  render(<InlineEntityCombobox<string> label="Account" value={null} onChange={() => {}} options={ACCOUNTS} />);
  act(() => screen.getByRole("combobox", { name: /Account/ }).focus());
}

describe("InlineEntityCombobox draws the whole option", () => {
  it("on a phone, the sheet shows a disabled row's reason under its name", () => {
    stubPhone();
    field();
    const row = within(screen.getByRole("dialog")).getByRole("option", { name: /Savings/ });
    expect(row).toHaveAttribute("aria-disabled", "true");
    expect(within(row).getByText("The other leg is on this account")).toBeInTheDocument();
  });

  it.each([
    ["the anchored list", stubDesktop, () => screen.getByRole("listbox")],
    ["the phone sheet", stubPhone, () => screen.getByRole("dialog")],
  ] as const)("%s draws each option's icon, hidden from the name", (_, stub, list) => {
    stub();
    field();
    const row = within(list()).getByRole("option", { name: /Checking/ });
    const icon = within(row).getByTestId("icon-a");
    expect(icon.closest("[aria-hidden]")).not.toBeNull();
    expect(row).toHaveAccessibleName("Checking");
    expect(within(list()).getByTestId("icon-b")).toBeInTheDocument();
  });
});
