import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeBlock } from "../code-block";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/**
 * CodeBlock (0.75): source code to read. jsdom lays nothing out, so the sticky gutter and the
 * sideways scroll are the showcase's to show; here: the lines and their numbers, the colours
 * as classes, the highlight (tint, bar, the sentence before the code, the scroll), the copy.
 */

const SOURCE = `import numpy as np


def mittelwert(werte):
    # das arithmetische Mittel
    return sum(werte) / len(werte)
`;

const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
afterEach(() => {
  if (original) Object.defineProperty(navigator, "clipboard", original);
  else delete (navigator as { clipboard?: unknown }).clipboard;
  vi.restoreAllMocks();
});

const rows = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[data-line]")];

describe("CodeBlock", () => {
  it("shows each line with its number, the numbers hidden from a reader and from a copy", () => {
    const { container } = render(<CodeBlock code={SOURCE} language="python" />);
    const lines = rows(container);
    expect(lines).toHaveLength(6); // the last \n ends line 6, it opens no 7th
    expect(lines.map((l) => l.dataset.line)).toEqual(["1", "2", "3", "4", "5", "6"]);
    const gutter = lines[3]!.firstElementChild as HTMLElement;
    expect(gutter).toHaveAttribute("aria-hidden", "true");
    expect(gutter.className).toContain("select-none");
    expect(gutter.className).toContain("sticky");
    expect(gutter).toHaveTextContent("4");
    expect(lines[3]!.lastElementChild).toHaveTextContent("def mittelwert(werte):");
    // The code is in a <pre>, a text to select and read.
    expect(container.querySelector("pre code")).not.toBeNull();
  });

  it("colours Python by kind, and leaves text one colour", () => {
    const { container, rerender } = render(<CodeBlock code={SOURCE} language="python" />);
    expect(screen.getByText("def").className).toContain("text-hue-purple");
    expect(screen.getByText("mittelwert").className).toContain("text-hue-blue");
    expect(screen.getByText("# das arithmetische Mittel").className).toContain("italic");
    expect(screen.getByText("len").className).toContain("text-hue-indigo");
    rerender(<CodeBlock code={SOURCE} />);
    expect(container.querySelector("code [class*='text-hue']")).toBeNull();
    expect(container.querySelector("[data-slot='code-block']")).toHaveAttribute("data-language", "text");
  });

  it("starts the numbers at `startLine`, and can leave them out", () => {
    const { container, rerender } = render(<CodeBlock code={"a\nb"} startLine={41} />);
    expect(rows(container).map((l) => l.dataset.line)).toEqual(["41", "42"]);
    rerender(<CodeBlock code={"a\nb"} lineNumbers={false} />);
    expect(container.querySelector("[data-line] > [aria-hidden]")).toHaveTextContent("");
  });

  it("sets highlighted lines apart by a tint and a bar, and names them before the code", () => {
    const { container } = render(<CodeBlock code={SOURCE} highlight={[4, 6]} scrollToHighlight={false} />);
    const lit = rows(container).filter((l) => l.dataset.highlighted);
    expect(lit.map((l) => l.dataset.line)).toEqual(["4", "5", "6"]);
    expect(lit[0]!.className).toContain("bg-info-soft");
    expect((lit[0]!.firstElementChild as HTMLElement).className).toContain("border-brand");
    expect((rows(container)[0]!.firstElementChild as HTMLElement).className).toContain("border-transparent");
    expect(screen.getByText("Lines 4 to 6 highlighted").className).toContain("sr-only");
  });

  it("takes one line, or a range given backwards", () => {
    const { container, rerender } = render(<CodeBlock code={SOURCE} highlight={2} scrollToHighlight={false} />);
    expect(screen.getByText("Line 2 highlighted")).toBeInTheDocument();
    rerender(<CodeBlock code={SOURCE} highlight={[5, 4]} scrollToHighlight={false} />);
    expect(
      rows(container)
        .filter((l) => l.dataset.highlighted)
        .map((l) => l.dataset.line),
    ).toEqual(["4", "5"]);
  });

  it("scrolls the first highlighted line into view on opening and when the highlight moves", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { container, rerender } = render(<CodeBlock code={SOURCE} highlight={[4, 6]} />);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(rows(container)[3]);
    expect(scroll).toHaveBeenCalledWith({ block: "start", inline: "nearest" });
    rerender(<CodeBlock code={SOURCE} highlight={[4, 6]} />);
    expect(scroll).toHaveBeenCalledTimes(1);
    rerender(<CodeBlock code={SOURCE} highlight={1} />);
    expect(scroll).toHaveBeenCalledTimes(2);
    expect(scroll.mock.contexts[1]).toBe(rows(container)[0]);
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it("copies the code whole from the button over it, beside the title", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CodeBlock code={SOURCE} title="statistik.py" />);
    expect(screen.getByText("statistik.py")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(writeText).toHaveBeenCalledWith(SOURCE);
  });

  it("names the scrolling code by its title, an aria-label, or the kit's word", () => {
    const { rerender } = render(<CodeBlock code={SOURCE} title="statistik.py" copy={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    const region = () => screen.getByText("def", { exact: false }).closest("[data-orientation]")!;
    expect(region()).toHaveAttribute("aria-label", "statistik.py");
    rerender(<CodeBlock code={SOURCE} aria-label="Mittelwert" copy={false} />);
    expect(region()).toHaveAttribute("aria-label", "Mittelwert");
    rerender(<CodeBlock code={SOURCE} copy={false} />);
    expect(region()).toHaveAttribute("aria-label", "Code");
  });

  it("scrolls within `maxHeight` both ways", () => {
    render(<CodeBlock code={SOURCE} maxHeight="20rem" copy={false} />);
    const region = screen.getByText("def", { exact: false }).closest<HTMLElement>("[data-orientation]")!;
    expect(region).toHaveAttribute("data-orientation", "both");
    expect(region.style.maxHeight).toBe("20rem");
  });

  it("speaks the app's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <CodeBlock code={SOURCE} highlight={[4, 6]} scrollToHighlight={false} />
      </UiKitProvider>,
    );
    expect(screen.getByText("Zeilen 4 bis 6 hervorgehoben")).toBeInTheDocument();
    expect(within(document.body).getByRole("button", { name: "Kopieren" })).toBeInTheDocument();
  });

  it("shows an empty text as one empty line", () => {
    const { container } = render(<CodeBlock code="" copy={false} />);
    expect(rows(container).map((l) => l.dataset.line)).toEqual(["1"]);
  });
});
