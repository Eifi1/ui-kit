import type { ReactElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LockFrame } from "../field-parts";
import { WriteLockProvider } from "../write-lock";
import { Input } from "../input";
import { Select } from "../select";
import { NumberInput } from "../number-input";
import { DatePicker } from "../date-picker";
import { MonthPicker } from "../month-picker";
import { DateRangePicker } from "../date-range-picker";

/**
 * The fields' one lock frame (0.55, held back from 0.53; 0.52 code review,
 * date-picker.tsx:300): fifteen fields wrote the same ternary around `LockedReason`. The
 * field as it is while unlocked; while locked, LockedReason's frame — the line or the
 * Tooltip — `block`, then the caller's classes. The fields' own lock tests
 * (date-pickers-write-lock, locked-reason.line, field-write-lock, …) pin each field on it.
 */

const REASON = "Shared with you to read";
const LOCKED = { locked: true, reason: REASON, reasonId: "the-reason" };
const OPEN = { locked: false, reason: undefined, reasonId: "no-reason", framed: true };
const NEVER = { locked: false, reason: undefined, reasonId: "no-reason", framed: false };

const classes = (el: Element) => el.className.split(/\s+/);

describe("LockFrame", () => {
  it("a field no lock can reach (not `framed`): the bare field, its classes untouched", () => {
    // No `commit` and never locked: the tree apps were promised, an Input with no error
    // still the bare <input> (field-error-identity.test.tsx).
    const { container } = render(
      <LockFrame lock={NEVER} display="line" className="w-48">
        <input aria-label="Name" />
      </LockFrame>,
    );
    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild).toBe(screen.getByRole("textbox"));
  });

  it("unlocked but `framed`: the field in its frame, a box of its own height with the caller's classes, no reason", () => {
    // The frame stays so a lock arriving does not remount the field (INP-4,
    // lock-frame-keeps-focus.test.tsx). A real box in both states (refactor audit
    // 2026-12-08, FLD-2): `display: contents` while unlocked took no margin and no border,
    // so a parent's `space-y`/`divide-y` skipped the field, and its classes jumped between
    // the field and the frame at every flip. `h-fit`: the frame is the item a row lays out.
    const { container } = render(
      <LockFrame lock={OPEN} display="line" className="w-48">
        <input aria-label="Name" />
      </LockFrame>,
    );
    expect(container.children).toHaveLength(1);
    const frame = container.firstElementChild!;
    expect(classes(frame)).not.toContain("contents");
    expect(classes(frame)).toEqual(expect.arrayContaining(["block", "h-fit", "w-48"]));
    expect(frame).not.toHaveAttribute("data-lock-frame");
    expect(frame.children).toHaveLength(1);
    expect(frame.firstElementChild).toBe(screen.getByRole("textbox"));
    expect(container.querySelector("[data-slot='disabled-reason'], #no-reason")).toBeNull();
  });

  it("locked, as a line: the reason under the field, the field's description; block, then the caller's classes", () => {
    const { container } = render(
      <LockFrame lock={LOCKED} display="line" className="w-48">
        <input aria-label="Name" aria-describedby="the-reason" />
      </LockFrame>,
    );
    const frame = container.firstElementChild!;
    expect(frame).toHaveAttribute("data-slot", "disabled-reason");
    expect(frame).toContainElement(screen.getByRole("textbox"));
    expect(classes(frame)).toEqual(expect.arrayContaining(["block", "w-48"]));
    // `block` replaces the line's own `inline-flex`: a full-width field stays full width.
    expect(classes(frame)).not.toContain("inline-flex");
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(REASON);
    expect(frame).toHaveTextContent(REASON);
  });

  it("locked, as a tooltip: a hidden copy of the reason for the description, the bubble on hover", () => {
    const { container } = render(
      <LockFrame lock={LOCKED} display="tooltip" className="col-span-2">
        <input aria-label="Name" aria-describedby="the-reason" />
      </LockFrame>,
    );
    const frame = container.firstElementChild!;
    expect(frame).toContainElement(screen.getByRole("textbox"));
    expect(classes(frame)).toEqual(expect.arrayContaining(["block", "col-span-2"]));
    expect(classes(frame)).not.toContain("inline-flex");
    const copy = container.querySelector("#the-reason")!;
    expect(copy).toHaveAttribute("hidden");
    expect(copy).toHaveTextContent(REASON);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(REASON);
    // No line on screen in this form.
    expect(container.querySelector("[data-slot='disabled-reason']")).toBeNull();
  });

  it("a display class from the caller replaces block (CountrySelect's flex row)", () => {
    const { container } = render(
      <LockFrame lock={LOCKED} display="line" className="flex w-full items-stretch">
        <button type="button">Switzerland</button>
      </LockFrame>,
    );
    const frame = container.firstElementChild!;
    expect(classes(frame)).toEqual(expect.arrayContaining(["flex", "w-full", "items-stretch"]));
    expect(classes(frame)).not.toContain("block");
  });

  it("without a className: block alone (the Combobox family)", () => {
    const { container } = render(
      <LockFrame lock={LOCKED} display="line">
        <button type="button">Example Ltd</button>
      </LockFrame>,
    );
    expect(classes(container.firstElementChild!)).toContain("block");
  });
});

/**
 * Refactor audit 2026-12-08, FLD-2: a field a lock can reach (`commit`) stood in LockFrame's
 * `display: contents` frame while unlocked — no margin, no border — so a parent's `space-y`
 * skipped it, and its `className` sat on the inner box while unlocked and on the frame while
 * locked: the field gained its margin only once locked, and the form jumped at every flip
 * (the kit's own NotificationTypesSetting puts a `commit` Select first in a `space-y-2`).
 */
describe("a `commit` field in a space-y stack", () => {
  const noop = () => {};
  const FIELDS: Record<string, ReactElement> = {
    Input: <Input label="Threshold" commit value="1" onChange={noop} className="max-w-44" />,
    Select: (
      <Select label="Digest" commit value="weekly" onChange={noop} className="max-w-44">
        <option value="weekly">Weekly</option>
      </Select>
    ),
    NumberInput: <NumberInput label="Threshold" commit value="1" onChange={noop} className="max-w-44" />,
    DatePicker: (
      <DatePicker label="From" commit value="2026-12-01" onChange={noop} locale="en-GB" className="max-w-44" />
    ),
    MonthPicker: (
      <MonthPicker label="Month" commit value="2026-12" onChange={noop} locale="en-GB" className="max-w-44" />
    ),
    DateRangePicker: (
      <DateRangePicker
        label="Period"
        commit
        from="2026-12-01"
        to="2026-12-07"
        onChange={noop}
        locale="en-GB"
        className="max-w-44"
      />
    ),
  };

  it.each(Object.keys(FIELDS))(
    "%s: its outermost element is a box with the caller's classes, locked or not",
    (name) => {
      const at = (locked: boolean) => (
        <WriteLockProvider locked={locked} reason={REASON}>
          <div data-testid="stack" className="space-y-2">
            {FIELDS[name]}
            <Input label="Next" defaultValue="" />
          </div>
        </WriteLockProvider>
      );
      const { rerender } = render(at(false));
      const item = () => screen.getByTestId("stack").firstElementChild as HTMLElement;
      const unlocked = item();
      expect(classes(unlocked), "unlocked").not.toContain("contents");
      expect(classes(unlocked), "unlocked").toContain("max-w-44");
      rerender(at(true));
      expect(item(), "the same element once locked").toBe(unlocked);
      expect(classes(item()), "locked").not.toContain("contents");
      expect(classes(item()), "locked").toContain("max-w-44");
      // One place for the classes: not also on a box inside.
      expect(item().querySelectorAll(".max-w-44"), "locked").toHaveLength(0);
    },
  );
});
