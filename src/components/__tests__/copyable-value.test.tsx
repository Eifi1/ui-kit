import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyableValue } from "../copyable-value";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/**
 * CopyableValue (0.73.1): a value and the button that copies it, on one line — the pair the kit
 * wrote by hand in four places and an app set a few pixels off its line.
 *
 * jsdom lays nothing out: the shape is pinned on the classes, and "cut" (the tooltip) on a
 * stubbed scrollWidth. The line itself is the showcase's (clipboard page), in the size sweep.
 */

const SHA = "fe5b201f8a7c3d90e4b6125a7f0c9d3e8b1a4f6c2d7e9a0b3c5d8e1f4a6ba3c9";

const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
afterEach(() => {
  if (original) Object.defineProperty(navigator, "clipboard", original);
  else delete (navigator as { clipboard?: unknown }).clipboard;
  vi.restoreAllMocks();
});

const valueOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("code, span[data-truncate-ok], span > span")!;

describe("CopyableValue", () => {
  it("shows the value in a <code> beside a button named for what it copies", () => {
    const { container } = render(<CopyableValue value={SHA} name="SHA-256" />);
    const code = container.querySelector("code")!;
    expect(code).toHaveTextContent(SHA);
    expect(code).toHaveAttribute("dir", "ltr");
    expect(screen.getByRole("button", { name: "Copy SHA-256" })).toBeInTheDocument();
    // One flex row in the value's type; a wrapped value's first line and the button's
    // line (a zero-width space beside it) share a baseline.
    const outer = container.firstElementChild!;
    expect(outer.className).toContain("inline-flex");
    expect(outer.className).toContain("text-xs");
    expect(outer.className).toContain("items-baseline");
    expect(screen.getByRole("button", { name: "Copy SHA-256" }).closest("span.shrink-0")!.textContent).toContain(
      "\u200b",
    );
  });

  it("names the button in the app's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <CopyableValue value={SHA} name="SHA-256" />
      </UiKitProvider>,
    );
    expect(screen.getByRole("button", { name: "SHA-256 kopieren" })).toBeInTheDocument();
  });

  it("is plain 'Copy' without a name, and `copyLabel` wins over `name`", () => {
    const { unmount } = render(<CopyableValue value="x" />);
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    unmount();
    render(<CopyableValue value="x" name="key" copyLabel="Copy the sign-in link" />);
    expect(screen.getByRole("button", { name: "Copy the sign-in link" })).toBeInTheDocument();
  });

  it("copies `value`, whatever `children` shows", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const onCopied = vi.fn();
    render(
      <CopyableValue value="https://app.example.test/x?y=1" onCopied={onCopied}>
        /x
      </CopyableValue>,
    );
    expect(screen.getByText("/x")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(writeText).toHaveBeenCalledWith("https://app.example.test/x?y=1");
    expect(onCopied).toHaveBeenCalledWith(true);
  });

  describe("overflow", () => {
    it("wraps whole by default, a long word broken at the line's end, never cut", () => {
      const { container } = render(<CopyableValue value={SHA} />);
      const code = container.querySelector("code")!;
      expect(code.className).toContain("break-words");
      expect(code.className).toContain("whitespace-normal");
      // break-all would make a table column one character wide.
      expect(code.className).not.toContain("break-all");
      expect(code).not.toHaveAttribute("data-truncate-ok");
    });

    it("cuts the end on one line, as a value one tap away", () => {
      const { container } = render(<CopyableValue value={SHA} overflow="end" />);
      const code = container.querySelector("code")!;
      expect(code.className).toContain("truncate");
      expect(code).toHaveAttribute("data-truncate-ok");
      // One line: the button centred on it.
      expect(container.firstElementChild!.className).toContain("items-center");
    });

    it("cuts the middle: the start truncates, the last `endChars` stay, the text is whole", () => {
      const { container } = render(<CopyableValue value={SHA} overflow="middle" endChars={4} />);
      const code = container.querySelector("code")!;
      expect(code).toHaveTextContent(SHA);
      expect(code).toHaveAttribute("data-truncate-ok");
      const [head, tail] = Array.from(code.children) as HTMLElement[];
      expect(head.textContent).toBe(SHA.slice(0, -4));
      expect(head.className).toContain("truncate");
      expect(tail.textContent).toBe("a3c9");
      expect(tail.className).toContain("shrink-0");
    });

    it("keeps six characters by default, and a value no longer than that whole", () => {
      const { container, rerender } = render(<CopyableValue value={SHA} overflow="middle" />);
      expect(container.querySelector("code")!.lastElementChild!.textContent).toBe(SHA.slice(-6));
      rerender(<CopyableValue value="abc" overflow="middle" />);
      const code = container.querySelector("code")!;
      expect(code.children).toHaveLength(1);
      expect(code).toHaveTextContent("abc");
    });

    it("rounds the cut start down to whole characters, so the ellipsis meets the end", () => {
      // Layout is the browser's (checked in Chromium: flush at 150–400 px, 12–18 px type,
      // 100–150 % zoom, and a value that fits is never cut); this pins the rule itself.
      const { container, rerender } = render(<CopyableValue value={SHA} overflow="middle" endChars={4} />);
      const head = () => container.querySelector("code")!.firstElementChild as HTMLElement;
      // jsdom writes `calc(round(down, calc(100% - 4ch), 1ch) + 0.5px)` in its own order.
      expect(head().style.maxWidth).toMatch(/round\(down, (calc\()?100% - 4ch\)?, 1ch\)/);
      expect(head().style.maxWidth).toContain("0.5px");
      // In the text's own face characters differ in width: nothing to round to.
      rerender(<CopyableValue value={SHA} overflow="middle" endChars={4} mono={false} />);
      expect(container.querySelector("span[data-truncate-ok] > span")!.getAttribute("style")).toBeNull();
    });

    it("cuts a child that is not a string at its end", () => {
      const { container } = render(
        <CopyableValue value="v" overflow="middle">
          <b>bold</b>
        </CopyableValue>,
      );
      expect(container.querySelector("code")!.className).toContain("truncate");
    });

    it("puts the whole text in the tooltip while it is cut, and takes it away when it fits", () => {
      const widths = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
      const { container, rerender } = render(<CopyableValue value={SHA} overflow="middle" />);
      expect(container.querySelector("code")).toHaveAttribute("title", SHA);
      widths.mockReturnValue(100);
      rerender(<CopyableValue value={SHA} overflow="middle" />);
      expect(container.querySelector("code")).not.toHaveAttribute("title");
    });

    it("sets no tooltip on a wrapped value", () => {
      vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
      const { container } = render(<CopyableValue value={SHA} />);
      expect(container.querySelector("code")).not.toHaveAttribute("title");
    });
  });

  describe("from Large up", () => {
    it("lets the button go under the value, a cut value keeping ten characters beside it first", () => {
      const { container } = render(<CopyableValue value={SHA} overflow="middle" name="SHA-256" />);
      expect(container.firstElementChild!.className).toContain("large:flex-wrap");
      const code = container.querySelector("code")!.className;
      expect(code).toContain("large:basis-[10ch]");
      expect(code).toContain("large:grow");
    });

    it("keeps the pair together in running text, which moves it to the next line whole", () => {
      const { container } = render(<CopyableValue value="run-0042" size="inline" overflow="end" />);
      expect(container.firstElementChild!.className).not.toContain("large:flex-wrap");
      expect(container.querySelector("code")!.className).not.toContain("large:basis");
    });
  });

  describe("size and face", () => {
    it("sm: the 14px type and the same 28px button", () => {
      const { container } = render(<CopyableValue value="x" size="sm" />);
      expect(container.firstElementChild!.className).toContain("text-sm");
      expect(screen.getByRole("button").className).toContain("size-7");
    });

    it("inline: the text's own type, and a 24px button that keeps the line's height", () => {
      const { container } = render(<CopyableValue value="x" size="inline" />);
      const outer = container.firstElementChild!.className;
      expect(outer).not.toMatch(/\btext-(xs|sm)\b/);
      // Set solid, so the line keeps its height.
      expect(outer).toContain("leading-none");
      const button = screen.getByRole("button");
      expect(button.className).toContain("size-6");
      expect(button.className).toContain("-my-1");
    });

    it("mono={false}: a <span> in the text's face, in the page's direction", () => {
      const { container } = render(<CopyableValue value="ada@example.com" mono={false} />);
      expect(container.querySelector("code")).toBeNull();
      const value = valueOf(container);
      expect(value.tagName).toBe("SPAN");
      expect(value).toHaveTextContent("ada@example.com");
      expect(value).not.toHaveAttribute("dir");
    });
  });

  it("gives the caller the outer span: its ref, its attributes, its classes", () => {
    const ref = { current: null as HTMLSpanElement | null };
    const { container } = render(
      <CopyableValue ref={ref} value="x" className="text-secondary" data-private="">
        x
      </CopyableValue>,
    );
    const outer = container.firstElementChild as HTMLElement;
    expect(ref.current).toBe(outer);
    expect(outer).toHaveAttribute("data-private");
    expect(outer.className).toContain("text-secondary");
  });

  it("keeps the click from a clickable row with `stopPropagation`", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    const row = vi.fn();
    render(
      // A clickable row stand-in, as CopyButton's own test has it.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
      <div onClick={row}>
        <CopyableValue value="x" stopPropagation />
      </div>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(row).not.toHaveBeenCalled();
  });
});
