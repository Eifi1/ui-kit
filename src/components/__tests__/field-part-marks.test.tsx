import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AmountInput } from "../amount-input";
import { Combobox } from "../combobox";
import { CountrySelect } from "../country-select";
import { CurrencySelect } from "../currency-select";
import { DatePicker } from "../date-picker";
import { EntityCombobox } from "../entity-combobox";
import { InlineEntityCombobox } from "../inline-entity-combobox";
import { Input } from "../input";
import { MonthPicker } from "../month-picker";
import { MultiEntityCombobox } from "../multi-entity-combobox";
import { MultiSelect } from "../multi-select";
import { NumberInput } from "../number-input";
import { Select } from "../select";

/**
 * The size sweep's OFF-CENTRE check measures every `[data-field-part]` against its
 * control's middle in a real browser (refactor audit 2026-12-08, FLD-4): the height fixes
 * of 0.68.2 and 0.69 were each found by eye. It measures only what is marked, so a part
 * that loses its mark leaves the gate blind without failing it. This pins the marks.
 */

const noop = () => {};
const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

// With `clearable` and a value, the × takes the chevron's place.
const FIELDS: Record<string, { field: ReactElement; parts: string[] }> = {
  Select: {
    field: (
      <Select label="Kind" value="a" onChange={noop}>
        <option value="a">Alpha</option>
      </Select>
    ),
    parts: ["chevron"],
  },
  "Input (password)": { field: <Input type="password" label="Password" defaultValue="x" />, parts: ["reveal"] },
  NumberInput: {
    field: <NumberInput label="Speed" value="12" onChange={noop} suffix="km/h" />,
    parts: ["end"],
  },
  AmountInput: { field: <AmountInput label="Rent" value="12" onChange={noop} currency="CHF" />, parts: ["end"] },
  "DatePicker (empty)": {
    field: <DatePicker label="From" value="" onChange={noop} locale="en-GB" />,
    parts: ["calendar"],
  },
  "DatePicker (clearable, set)": {
    field: <DatePicker label="From" value="2026-12-01" onChange={noop} clearable locale="en-GB" />,
    parts: ["clear"],
  },
  MonthPicker: {
    field: <MonthPicker label="Month" value="2026-12" onChange={noop} locale="en-GB" />,
    parts: ["calendar"],
  },
  Combobox: { field: <Combobox label="Payee" value="" onChange={noop} options={["Alpha"]} />, parts: ["chevron"] },
  "InlineEntityCombobox (empty)": {
    field: <InlineEntityCombobox<string> label="Category" value={null} onChange={noop} options={OPTIONS} />,
    parts: ["chevron"],
  },
  "InlineEntityCombobox (clearable, set)": {
    field: <InlineEntityCombobox<string> label="Category" value="a" onChange={noop} options={OPTIONS} clearable />,
    parts: ["clear"],
  },
  EntityCombobox: {
    field: <EntityCombobox<string> label="Shop" value="a" onChange={noop} options={OPTIONS} clearable />,
    parts: ["clear"],
  },
  MultiEntityCombobox: {
    field: <MultiEntityCombobox<string> label="Shops" value={["a"]} onChange={noop} options={OPTIONS} clearable />,
    parts: ["clear"],
  },
  CountrySelect: {
    field: <CountrySelect label="Country" value="CH" onChange={noop} clearable />,
    parts: ["clear"],
  },
  CurrencySelect: { field: <CurrencySelect label="Currency" value="CHF" onChange={noop} />, parts: ["chevron"] },
  MultiSelect: {
    field: <MultiSelect<string> label="Markets" value={["a"]} onChange={noop} options={OPTIONS} />,
    parts: ["chevron"],
  },
};

describe("each field's absolute parts carry data-field-part", () => {
  it.each(Object.keys(FIELDS))("%s", (name) => {
    const { container } = render(FIELDS[name].field);
    const marked = Array.from(container.querySelectorAll("[data-field-part]"), (el) =>
      el.getAttribute("data-field-part"),
    );
    expect(marked.sort()).toEqual([...FIELDS[name].parts].sort());
  });
});
