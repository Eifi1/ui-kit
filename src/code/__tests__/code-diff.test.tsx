import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CodeDiff } from "../code-diff";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/**
 * CodeDiff (0.75): two versions in one column. Pinned here: the marks and numbers, the words a
 * reader hears, the count over it, the folds and their button, two equal versions.
 */

const file = (n: number, change?: (i: number) => string | null) =>
  Array.from({ length: n }, (_, i) => (change ? change(i + 1) : null) ?? `x${i + 1} = ${i + 1}`)
    .filter((line) => line !== "")
    .join("\n");

const BEFORE = file(30);
// Line 10 changed, line 20 removed, a line added after 25 (new line 25: the removal moved it up).
const AFTER = file(30, (i) => (i === 10 ? "x10 = 100" : i === 20 ? "" : i === 25 ? "x25 = 25\nneu = 1" : null));

const changed = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>("[data-change]")].map(
    (row) => `${row.dataset.change} ${row.firstElementChild!.textContent}`,
  );

describe("CodeDiff", () => {
  it("marks each removed and added line − and +, with its old or new number", () => {
    const { container } = render(<CodeDiff before={BEFORE} after={AFTER} language="python" />);
    expect(changed(container)).toEqual(["removed 10−", "added 10+", "removed 20−", "added 25+"]);
    const removed = container.querySelector<HTMLElement>("[data-change='removed']")!;
    expect(removed.className).toContain("bg-danger-soft");
    expect(removed.firstElementChild).toHaveAttribute("aria-hidden", "true");
    // A reader hears the change before the line; a copy does not take it.
    const said = removed.querySelector(".sr-only")!;
    expect(said).toHaveTextContent("removed:");
    expect(said.className).toContain("select-none");
    expect(container.querySelector("[data-change='added'] .sr-only")).toHaveTextContent("added:");
  });

  it("counts the change over the comparison, beside the title", () => {
    render(<CodeDiff before={BEFORE} after={AFTER} title="kennwerte.py, 1.0.0 → 1.1.0" />);
    expect(screen.getByText("kennwerte.py, 1.0.0 → 1.1.0")).toBeInTheDocument();
    expect(screen.getByText("2 lines removed, 2 added")).toBeInTheDocument();
  });

  it("folds the unchanged runs behind a button that says how many lines it holds", async () => {
    const { container } = render(<CodeDiff before={BEFORE} after={AFTER} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Show 6 unchanged lines",
      "Show 3 unchanged lines",
      "Show 2 unchanged lines",
    ]);
    const shownBefore = container.querySelectorAll("code > span:not(:has(button))").length;
    await act(async () => {
      fireEvent.click(buttons[0]!);
    });
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(container.querySelectorAll("code > span:not(:has(button))")).toHaveLength(shownBefore + 6);
    // The focus goes to the first line the fold held, not to the page.
    expect(document.activeElement).toHaveTextContent("x1 = 1");
  });

  it("keeps more context when asked", () => {
    render(<CodeDiff before={BEFORE} after={AFTER} context={5} />);
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual(["Show 4 unchanged lines"]);
  });

  it("says so over two equal versions, the file folded whole", () => {
    const { container } = render(<CodeDiff before={BEFORE} after={BEFORE} />);
    expect(screen.getByText("No changes: both versions are the same.")).toBeInTheDocument();
    expect(container.querySelector("[data-slot='code-diff']")).toHaveAttribute("data-same", "true");
    expect(screen.getByRole("button")).toHaveTextContent("Show 30 unchanged lines");
  });

  it("folds again when the versions change", async () => {
    const { rerender } = render(<CodeDiff before={BEFORE} after={AFTER} />);
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button")[0]!);
    });
    expect(screen.getAllByRole("button")).toHaveLength(2);
    rerender(<CodeDiff before={BEFORE} after={AFTER.replace("x3 = 3", "x3 = 33")} />);
    expect(screen.getAllByRole("button").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole("button")[0]).toHaveTextContent("unchanged");
  });

  it("speaks the app's language", () => {
    const { container } = render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <CodeDiff before={BEFORE} after={AFTER} />
      </UiKitProvider>,
    );
    expect(screen.getByText("2 Zeilen entfernt, 2 neu")).toBeInTheDocument();
    expect(screen.getAllByRole("button")[0]).toHaveTextContent("6 unveränderte Zeilen zeigen");
    expect(container.querySelector("[data-change='removed'] .sr-only")).toHaveTextContent("entfernt:");
  });
});
