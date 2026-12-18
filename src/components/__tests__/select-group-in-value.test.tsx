import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Select } from "../select";
import { WriteLockProvider } from "../write-lock";

/**
 * `groupInValue` (0.73.1): the closed field names the chosen option's group too — "Speed · Mean
 * in mm/s" — while the open list stays the browser's: a heading per group, the options without
 * it. An app's chart picker listed "Mean in mm/s" under several quantities, and the closed field
 * could not say which one was chosen.
 *
 * jsdom lays nothing out: this pins the text, the classes that put the drawn copy over the
 * select's own (transparent) text, and when it follows the value.
 */

const OPTIONS = (
  <>
    <optgroup label="Speed">
      <option value="speed-mean">Mean in mm/s</option>
      <option value="speed-max">Maximum in mm/s</option>
    </optgroup>
    <optgroup label="Force">
      <option value="force-mean">Mean in N</option>
      <option value="force-off" disabled>
        Peak in N
      </option>
    </optgroup>
    <option value="none">No quantity</option>
  </>
);

const drawn = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-select-value]");
const microtask = () => act(() => Promise.resolve());

describe("Select — groupInValue", () => {
  it("draws the group and the option in the closed field, over the select's own text", () => {
    const { container } = render(
      <Select aria-label="Quantity" groupInValue value="speed-mean" onChange={vi.fn()}>
        {OPTIONS}
      </Select>,
    );
    const value = drawn(container);
    expect(value?.textContent).toBe("Speed · Mean in mm/s");
    // The copy is decoration: the select's own value is what is read.
    expect(value?.closest("[aria-hidden]")).not.toBeNull();
    const select = screen.getByRole("combobox", { name: "Quantity" }) as HTMLSelectElement;
    expect(select.className).toContain("text-transparent");
    // The open list keeps its colours and its words: no option carries the group.
    expect(select.className).toContain("[&_option]:text-primary");
    expect(select.className).toContain("[&_option:disabled]:text-muted");
    expect([...select.options].map((o) => o.textContent)).toEqual([
      "Mean in mm/s",
      "Maximum in mm/s",
      "Mean in N",
      "Peak in N",
      "No quantity",
    ]);
    // Over the select, in its box, out of the pointer's way; not under forced colours.
    const overlay = value!.parentElement!;
    expect(overlay.className).toContain("absolute");
    expect(overlay.className).toContain("inset-0");
    expect(overlay.className).toContain("pointer-events-none");
    expect(overlay.className).toContain("forced-colors:hidden");
    expect(value!.className).toContain("text-ellipsis");
    expect(value).toHaveAttribute("data-truncate-ok");
  });

  it("shows an option in no group alone", () => {
    const { container } = render(
      <Select aria-label="Quantity" groupInValue value="none" onChange={vi.fn()}>
        {OPTIONS}
      </Select>,
    );
    expect(drawn(container)?.textContent).toBe("No quantity");
  });

  it("follows a controlled value", () => {
    function Picker() {
      const [value, setValue] = useState("speed-mean");
      return (
        <Select aria-label="Quantity" groupInValue value={value} onChange={(e) => setValue(e.target.value)}>
          {OPTIONS}
        </Select>
      );
    }
    const { container } = render(<Picker />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "force-mean" } });
    expect(drawn(container)?.textContent).toBe("Force · Mean in N");
  });

  it("follows an uncontrolled select, which does not render again", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select aria-label="Quantity" groupInValue defaultValue="speed-max" onChange={onChange}>
        {OPTIONS}
      </Select>,
    );
    expect(drawn(container)?.textContent).toBe("Speed · Maximum in mm/s");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "force-mean" } });
    await microtask();
    expect(drawn(container)?.textContent).toBe("Force · Mean in N");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("keeps showing a controlled value that refused the change", async () => {
    const { container } = render(
      <Select aria-label="Quantity" groupInValue value="speed-mean" onChange={() => {}}>
        {OPTIONS}
      </Select>,
    );
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "force-mean" } });
    await microtask();
    expect(drawn(container)?.textContent).toBe("Speed · Mean in mm/s");
  });

  it("follows a new group label", () => {
    const options = (label: string) => (
      <optgroup label={label}>
        <option value="a">Mean</option>
      </optgroup>
    );
    const { container, rerender } = render(
      <Select aria-label="Quantity" groupInValue value="a" onChange={vi.fn()}>
        {options("Speed")}
      </Select>,
    );
    rerender(
      <Select aria-label="Quantity" groupInValue value="a" onChange={vi.fn()}>
        {options("Geschwindigkeit")}
      </Select>,
    );
    expect(drawn(container)?.textContent).toBe("Geschwindigkeit · Mean");
  });

  it("forwards the caller's ref", () => {
    const ref = { current: null as HTMLSelectElement | null };
    render(
      <Select aria-label="Quantity" groupInValue ref={ref} value="speed-mean" onChange={vi.fn()}>
        {OPTIONS}
      </Select>,
    );
    expect(ref.current).toBe(screen.getByRole("combobox"));
  });

  it("draws it in a labelled field's strip, muted when disabled", () => {
    const { container } = render(
      <Select label="Quantity" groupInValue disabled value="speed-mean" onChange={vi.fn()}>
        {OPTIONS}
      </Select>,
    );
    const overlay = drawn(container)!.parentElement!;
    expect(drawn(container)?.textContent).toBe("Speed · Mean in mm/s");
    // FIELD_FLOATING_PAD, as the select's: the value under the label, not behind it.
    expect(overlay.className).toContain("pt-4");
    expect(overlay.className).toContain("peer-disabled:text-muted");
    const select = screen.getByLabelText("Quantity");
    expect(select.className.split(/\s+/)).toContain("peer");
    expect(select.className).toContain("disabled:text-transparent");
  });

  it("is muted when a write lock holds the select", () => {
    const { container } = render(
      <WriteLockProvider locked reason="Read only">
        <Select aria-label="Quantity" groupInValue commit value="speed-mean" onChange={vi.fn()}>
          {OPTIONS}
        </Select>
      </WriteLockProvider>,
    );
    expect(drawn(container)!.parentElement!.className.split(/\s+/)).toContain("text-muted");
  });

  it("keeps the small select's padding and type", () => {
    const { container } = render(
      <Select aria-label="Quantity" size="sm" groupInValue value="speed-mean" onChange={vi.fn()}>
        {OPTIONS}
      </Select>,
    );
    const overlay = drawn(container)!.parentElement!.className;
    expect(overlay).toContain("text-xs");
    expect(overlay).toContain("ps-2");
    expect(overlay).toContain("pe-7");
  });

  it("does nothing on a list box, nor without the prop", () => {
    const { container } = render(
      <>
        <Select aria-label="Many" groupInValue multiple value={["speed-mean"]} onChange={vi.fn()}>
          {OPTIONS}
        </Select>
        <Select aria-label="Plain" value="speed-mean" onChange={vi.fn()}>
          {OPTIONS}
        </Select>
      </>,
    );
    expect(drawn(container)).toBeNull();
    for (const name of ["Many", "Plain"]) {
      expect(screen.getByRole(name === "Many" ? "listbox" : "combobox", { name }).className).not.toContain(
        "text-transparent",
      );
    }
  });
});

describe("Select — a chosen value wider than the field", () => {
  it("ends in an ellipsis, labelled or not, and a list box does not", () => {
    render(
      <>
        <Select label="Language" defaultValue="de-CH">
          <option value="de-CH">Deutsch (Schweiz)</option>
        </Select>
        <Select aria-label="Bare" defaultValue="de-CH">
          <option value="de-CH">Deutsch (Schweiz)</option>
        </Select>
        <Select aria-label="List" size={3}>
          <option value="de-CH">Deutsch (Schweiz)</option>
        </Select>
      </>,
    );
    expect(screen.getByLabelText("Language")).toHaveClass("text-ellipsis");
    expect(screen.getByLabelText("Bare")).toHaveClass("text-ellipsis");
    expect(screen.getByLabelText("List")).not.toHaveClass("text-ellipsis");
  });
});
