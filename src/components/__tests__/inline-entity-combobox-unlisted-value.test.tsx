import { useState } from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InlineEntityCombobox } from "../inline-entity-combobox";
import { stubDesktop } from "../../test/viewport";

/**
 * Refactor audit 2026-12-08, CBX-1 (keksdose: a booking whose category was archived, dropped
 * from the options): a focus held the shown label as loose text, "" for a value with no
 * listed option, and the blur judged "" as "the user emptied the field" — a Tab through the
 * form cleared the answer. Only typing starts loose text now.
 */

afterEach(() => vi.unstubAllGlobals());

const OPTS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

describe("InlineEntityCombobox with a value whose option is not listed", () => {
  it("a focus and a blur keep the value", () => {
    stubDesktop();
    const onChange = vi.fn();
    render(<InlineEntityCombobox<string> label="Category" value="archived" onChange={onChange} options={OPTS} />);
    const input = screen.getByRole("combobox", { name: "Category" });
    expect(input).toHaveValue("");
    act(() => input.focus());
    act(() => input.blur());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a value the app changes while the field has focus shows at once, and the blur keeps it", () => {
    stubDesktop();
    const onChange = vi.fn();
    let set: (v: string) => void = () => {};
    function Field() {
      const [v, setV] = useState<string>("a");
      set = setV;
      return (
        <InlineEntityCombobox<string>
          label="Category"
          value={v}
          onChange={(x) => {
            onChange(x);
            setV(x as string);
          }}
          options={OPTS}
        />
      );
    }
    render(<Field />);
    const input = screen.getByRole("combobox", { name: "Category" });
    act(() => input.focus());
    expect(input).toHaveValue("Alpha");
    act(() => set("b"));
    expect(input).toHaveValue("Beta");
    act(() => input.blur());
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue("Beta");
  });
});
