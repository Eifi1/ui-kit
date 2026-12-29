import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AmountInput } from "../amount-input";
import { NumberInput } from "../number-input";
import { PHONE_WIDTH, stubViewportWidth } from "../../test/viewport";

/**
 * The pad edits at the field's caret, as the keyboard it stands in for does. It used to
 * append every digit and delete the last character wherever the caret stood.
 */
beforeEach(() => stubViewportWidth(PHONE_WIDTH, { coarse: true, reducedMotion: true }));
afterEach(() => {
  // @ts-expect-error jsdom leaves it undefined by default; restore that.
  delete window.matchMedia;
});

const onValue = vi.fn();
afterEach(() => onValue.mockClear());

function Field({ initial, locale, money }: { initial: string; locale: string; money?: boolean }) {
  const [value, setValue] = useState(initial);
  const Input = money ? AmountInput : NumberInput;
  return (
    <Input
      aria-label="amount"
      locale={locale}
      value={value}
      onChange={(next: string) => {
        onValue(next);
        setValue(next);
      }}
    />
  );
}

/** The focused field, its caret at `start` or `start`–`end` selected. */
function open(initial: string, start: number, end = start, opts: { locale?: string; money?: boolean } = {}) {
  render(<Field initial={initial} locale={opts.locale ?? "en"} money={opts.money} />);
  const input = screen.getByLabelText<HTMLInputElement>("amount");
  act(() => input.focus());
  input.setSelectionRange(start, end);
  return input;
}
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** What the field shows, its caret as "|". */
const shown = (input: HTMLInputElement) => {
  expect(input.selectionStart).toBe(input.selectionEnd);
  return `${input.value.slice(0, input.selectionStart!)}|${input.value.slice(input.selectionStart!)}`;
};

describe.each([
  ["NumberInput", false],
  ["AmountInput", true],
])("the numpad at the caret of %s", (_name, money) => {
  it("inserts in the middle, the caret after each digit", () => {
    const input = open("1234", 2, 2, { money });
    press("5");
    expect(shown(input)).toBe("125|34");
    press("6");
    expect(shown(input)).toBe("1256|34");
    expect(onValue).toHaveBeenLastCalledWith("125634");
  });

  it("inserts at the start, and deletes nothing there", () => {
    const input = open("12", 0, 0, { money });
    press("Backspace");
    expect(onValue).not.toHaveBeenCalled();
    press("7");
    expect(shown(input)).toBe("7|12");
  });

  it("deletes the character before the caret", () => {
    const input = open("1234", 2, 2, { money });
    press("Backspace");
    expect(shown(input)).toBe("1|34");
  });

  it("replaces a selection, and deletes one", () => {
    const input = open("12345", 1, 4, { money });
    press("9");
    expect(shown(input)).toBe("19|5");
    input.setSelectionRange(0, 2);
    press("Backspace");
    expect(shown(input)).toBe("|5");
  });

  it("replaces the whole text when all of it is selected", () => {
    const input = open("12345", 0, 5, { money });
    press("8");
    expect(shown(input)).toBe("8|");
  });

  it("still appends and deletes with the caret at the end", () => {
    const input = open("12", 2, 2, { money });
    press("3");
    press("Backspace");
    press("4");
    expect(shown(input)).toBe("124|");
  });

  it("puts the locale's decimal mark at the caret", () => {
    const input = open("1234", 2, 2, { money, locale: "de-DE" });
    press("Decimal point");
    expect(shown(input)).toBe("12,|34");
    expect(onValue).toHaveBeenLastCalledWith("12.34");
  });

  it("keeps one decimal mark, the caret still at the edit", () => {
    const input = open("1.23", 3, 3, { money });
    press("Decimal point"); // "1.2.3": the second is dropped
    expect(shown(input)).toBe("1.2|3");
    input.setSelectionRange(0, 0);
    press("9");
    press("Decimal point"); // "9.1.23": the first one typed stays
    expect(shown(input)).toBe("9.|123");
  });

  it("edits inside a grouped figure, whichever mark groups", () => {
    const input = open("", 0, 0, { money, locale: "de-DE" });
    fireEvent.change(input, { target: { value: "1.234,5" } });
    input.setSelectionRange(5, 5);
    press("9");
    expect(shown(input)).toBe("1.2349|,5");
    expect(onValue).toHaveBeenLastCalledWith("12349.5");
  });

  it("does not read a grouping comma as the decimal point", () => {
    const input = open("", 0, 0, { money });
    fireEvent.change(input, { target: { value: "1,234.5" } });
    input.setSelectionRange(7, 7);
    press("6");
    expect(shown(input)).toBe("1,234.56|");
    expect(onValue).toHaveBeenLastCalledWith("1234.56");
  });

  it("edits inside a calculation", () => {
    const input = open("12+5", 2, 2, { money });
    press("0");
    expect(shown(input)).toBe("120|+5");
  });
});
