import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Autocomplete } from "../autocomplete";
import { Combobox, InlineEntityCombobox } from "../combobox";
import { CurrencySelect } from "../currency-select";
import { DatePicker } from "../date-picker";
import { EntityCombobox } from "../entity-combobox";
import { FieldHint } from "../field-parts";
import { Input } from "../input";
import { MonthPicker } from "../month-picker";
import { MultiEntityCombobox } from "../multi-entity-combobox";
import { MultiSelect } from "../multi-select";
import { NumberInput } from "../number-input";
import { SearchField } from "../search-field";
import { Select } from "../select";
import { Textarea } from "../textarea";

/**
 * 0.69 (keksdose's price filter): a field with no hint, error or counter is not wrapped, so
 * its own box is the item of the caller's flex row or grid. A row's default `stretch` made
 * that box as tall as a neighbour with a hint under it, and the parts that centre on the
 * box — a select's chevron, a clear ×, a calculator — sat below the field's middle (9 px
 * at Normal). Every field's outermost box now has a height of its own (FIELD_BOX), so it
 * is not stretched. jsdom has no layout, so this pins the class on the box that a row lays
 * out; the showcase sweep measures the parts.
 */

const noop = () => {};
const OPTIONS = [
  { value: "a", label: "Checking" },
  { value: "b", label: "Savings" },
];

const CHOICES = [
  <option key="a" value="a">
    Checking
  </option>,
  <option key="b" value="b">
    Savings
  </option>,
];

/** The element a caller's row lays out: the first thing the field renders. */
function rowItem(ui: ReactElement): HTMLElement {
  const { container } = render(ui);
  return container.firstElementChild as HTMLElement;
}

const FIELDS: [string, ReactElement][] = [
  ["Input, labelled", <Input key="i" label="Reference" />],
  ["Input, unlabelled with its reveal toggle", <Input key="iu" aria-label="Password" type="password" />],
  [
    "Select, labelled",
    <Select key="s" label="Level">
      {CHOICES}
    </Select>,
  ],
  [
    "Select, unlabelled",
    <Select key="su" aria-label="Level">
      {CHOICES}
    </Select>,
  ],
  ["Textarea", <Textarea key="t" label="Notes" />],
  ["NumberInput", <NumberInput key="n" label="Rate" value="" onChange={noop} />],
  ["DatePicker", <DatePicker key="d" label="Day" value="" onChange={noop} locale="en-GB" />],
  ["MonthPicker", <MonthPicker key="m" label="Month" value="" onChange={noop} locale="en-GB" />],
  ["SearchField", <SearchField key="sf" variant="inline" value="" onChange={noop} aria-label="Search" />],
  ["Combobox", <Combobox key="c" label="Payee" value="" onChange={noop} options={["Migros", "Coop"]} />],
  ["Autocomplete", <Autocomplete key="a" aria-label="Address" value="" onChange={noop} />],
  ["EntityCombobox", <EntityCombobox<string> key="e" label="Account" value={null} options={OPTIONS} onChange={noop} />],
  [
    "InlineEntityCombobox",
    <InlineEntityCombobox<string> key="ie" label="Account" value={null} onChange={noop} options={OPTIONS} />,
  ],
  [
    "MultiEntityCombobox",
    <MultiEntityCombobox<string> key="me" label="Accounts" value={[]} onChange={noop} options={OPTIONS} />,
  ],
  ["MultiSelect", <MultiSelect key="ms" label="Tags" options={OPTIONS} value={[]} onChange={noop} />],
  ["CurrencySelect", <CurrencySelect key="cs" value="EUR" onChange={noop} />],
];

describe("a field's own box keeps its height in a row that stretches its items (0.69)", () => {
  it.each(FIELDS)("%s", (_name, ui) => {
    expect(rowItem(ui)).toHaveClass("h-fit");
  });

  it("a caller's own height still wins over it", () => {
    const item = rowItem(
      <Select label="Level" className="h-full">
        {CHOICES}
      </Select>,
    );
    expect(item).toHaveClass("h-full");
    expect(item).not.toHaveClass("h-fit");
  });

  it("an unlabelled Select with a hint: the row of select and '?' keeps its own height too", () => {
    const item = rowItem(
      <Select aria-label="Level" hint={<FieldHint label="Why" />}>
        {CHOICES}
      </Select>,
    );
    // A hint keeps the field wrapped (FieldGroup), so the wrapper is the row's item and
    // the select's row inside it stands at its own height.
    expect(item.firstElementChild).toHaveClass("flex", "h-fit");
  });

  it("a field wrapped for its message is unchanged: the wrapper is the item, the box inside it", () => {
    const item = rowItem(<Input label="Reference" error="Too short" />);
    expect(item.tagName).toBe("DIV");
    expect(item).not.toHaveClass("h-fit");
    expect(item.firstElementChild).toHaveClass("relative", "h-fit");
  });
});
