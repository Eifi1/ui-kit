import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProcessSteps, type ProcessStep, type ProcessStepState } from "../process-steps";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/**
 * ProcessSteps (0.74): the path of a process through fixed steps, only shown — a state per
 * step, a time and a note, the marks joined by a line that is solid up to the last step
 * reached. jsdom lays nothing out: the shapes and the line are pinned on classes and data
 * attributes, the orientation on a stubbed width. The look is the showcase's (status page).
 */

const NAMES = [
  "Measured",
  "Uploaded",
  "Booked",
  "Recognised",
  "Unified",
  "Computed",
  "Released",
  "Receipt collected",
  "Deleted locally",
];

const path = (...states: ProcessStepState[]): ProcessStep[] =>
  states.map((state, i) => ({ key: `s${i}`, label: NAMES[i]!, state }));

/** Released, its receipt waiting: seven done, a warning, one to come. */
const RELEASED = path("done", "done", "done", "done", "done", "done", "done", "warning", "pending");
/** Held at recognition (quarantine): the rest never reached, the receipt still open. */
const HELD = path("done", "done", "done", "halted", "skipped", "skipped", "skipped", "warning", "pending");

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.style.fontSize = "";
});

describe("ProcessSteps (full)", () => {
  it("is a named list, a step's state read out after its name", () => {
    render(<ProcessSteps steps={RELEASED} aria-label="Path of the file" />);
    const list = screen.getByRole("list", { name: "Path of the file" });
    const items = screen.getAllByRole("listitem");
    expect(list.tagName).toBe("OL");
    expect(items).toHaveLength(9);
    expect(items[0]).toHaveTextContent("Measured: done");
    expect(items[7]).toHaveTextContent("Receipt collected: open with a problem");
    expect(items[8]).toHaveTextContent("Deleted locally: not yet");
    // The visible name is hidden from the reader, which hears the sentence instead.
    expect(screen.getAllByText("Measured", { exact: true })[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("marks the running step with aria-current, and only that one", () => {
    render(<ProcessSteps steps={path("done", "done", "done", "active", "pending")} />);
    const items = screen.getAllByRole("listitem");
    expect(items[3]).toHaveAttribute("aria-current", "step");
    expect(items.filter((li) => li.hasAttribute("aria-current"))).toHaveLength(1);
  });

  it("draws the line solid into a step reached (done, active, halted), dashed into any other", () => {
    const { container } = render(<ProcessSteps steps={HELD} />);
    const lines = [...container.querySelectorAll("[data-line]")].map((l) => l.getAttribute("data-line"));
    // 8 lines for 9 steps: none after the last.
    expect(lines).toEqual(["solid", "solid", "solid", "dashed", "dashed", "dashed", "dashed", "dashed"]);
    expect(container.querySelectorAll("li")[8]!.querySelector("[data-line]")).toBeNull();

    const { container: released } = render(<ProcessSteps steps={RELEASED} />);
    const into = [...released.querySelectorAll("[data-line]")].map((l) => l.getAttribute("data-line"));
    // Into the open receipt (warning) and the step after it: dashed.
    expect(into.slice(5)).toEqual(["solid", "dashed", "dashed"]);

    const { container: running } = render(<ProcessSteps steps={path("done", "active", "pending")} />);
    expect([...running.querySelectorAll("[data-line]")].map((l) => l.getAttribute("data-line"))).toEqual([
      "solid",
      "dashed",
    ]);
  });

  it("tells each state by its shape as well as its colour", () => {
    const { container } = render(
      <ProcessSteps steps={path("done", "active", "warning", "halted", "skipped", "pending")} />,
    );
    const mark = (state: string) => container.querySelector<HTMLElement>(`[data-mark="${state}"]`)!.className;
    expect(mark("done")).toContain("rounded-full");
    expect(mark("done")).toContain("bg-success");
    expect(mark("active")).toContain("bg-brand");
    expect(mark("warning")).toContain("border-2");
    expect(mark("warning")).toContain("border-warning-strong");
    expect(mark("halted")).toContain("rounded-[4px]");
    expect(mark("halted")).not.toContain("rounded-full");
    expect(mark("skipped")).toContain("border-dotted");
    expect(mark("pending")).toContain("border-dashed");
    // done ✓, warning and halted !, pending a clock: an icon each; skipped none.
    expect(container.querySelector('[data-mark="done"] svg')).not.toBeNull();
    expect(container.querySelector('[data-mark="halted"] svg')).not.toBeNull();
    expect(container.querySelector('[data-mark="skipped"] svg')).toBeNull();
  });

  it("shows a step's time and note, a step in trouble in the warning colour", () => {
    const steps: ProcessStep[] = [
      { key: "a", label: "Uploaded", state: "done", time: "13.12. 01:56:40", detail: "939 KB, checksum matches" },
      { key: "b", label: "Receipt collected", state: "warning", time: "open", detail: <b>P1 silent since 13.12.</b> },
    ];
    render(<ProcessSteps steps={steps} />);
    expect(screen.getByText("13.12. 01:56:40").className).toContain("text-secondary");
    expect(screen.getByText("939 KB, checksum matches").className).toContain("text-muted");
    expect(screen.getByText("open").className).toContain("text-warning");
    expect(screen.getByText("P1 silent since 13.12.").tagName).toBe("B");
    expect(screen.getAllByText("Receipt collected", { exact: true })[0]!.className).toContain("text-warning");
    expect(screen.getAllByText("Uploaded", { exact: true })[0]!.className).toContain("text-primary");
  });

  it("hyphenates a long word in the name, the time and the detail before cutting it", () => {
    const steps: ProcessStep[] = [
      {
        key: "a",
        label: "Released",
        state: "done",
        time: "13.12. 01:57:55",
        detail: "Version 1.0.0, Frieda Fachverantwortung",
      },
    ];
    render(<ProcessSteps steps={steps} />);
    for (const text of ["Released", "13.12. 01:57:55", "Version 1.0.0, Frieda Fachverantwortung"]) {
      const el = screen.getAllByText(text, { exact: true })[0]!;
      expect(el.className).toContain("hyphens-auto");
      expect(el.className).toContain("break-words");
    }
  });

  it("speaks the app's language: the kit's German catalogue", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <ProcessSteps steps={HELD} />
      </UiKitProvider>,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[3]).toHaveTextContent("Recognised: angehalten");
    expect(items[4]).toHaveTextContent("Unified: nicht erreicht");
    expect(items[8]).toHaveTextContent("Deleted locally: noch offen");
  });

  it("takes a label override", () => {
    render(<ProcessSteps steps={path("done")} labels={{ states: { done: "complete" } }} />);
    expect(screen.getByRole("listitem")).toHaveTextContent("Measured: complete");
  });
});

describe("ProcessSteps orientation", () => {
  const widthOf = (px: number) => vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(px);
  /** jsdom lays out no text: a word is 8px a letter at 16px, and grows with the rem. */
  const wordsMeasure = () =>
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const rem = parseFloat(document.documentElement.style.fontSize) || 16;
      return { width: (this.textContent ?? "").length * 8 * (rem / 16) } as DOMRect;
    });

  it("lays the steps side by side, a column each, while the longest word fits every column", () => {
    wordsMeasure();
    widthOf(972); // a 1340px laptop's card beside the sidebar
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    const list = container.querySelector("ol")!;
    expect(list).toHaveAttribute("data-orientation", "horizontal");
    expect(list.style.gridTemplateColumns).toBe("repeat(9, minmax(0px, 1fr))");
  });

  it("turns where nine columns of the longest word and their gaps no longer fit", () => {
    wordsMeasure();
    // "Recognised", 80px: 9 × 80 + 8 × 6 = 768.
    widthOf(768);
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    widthOf(767);
    const { container: short } = render(<ProcessSteps steps={RELEASED} />);
    expect(short.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("keeps four short names side by side on a phone, which a fixed 6rem a step stacked", () => {
    wordsMeasure();
    widthOf(374); // a 406px phone less the page's padding; 4 × 6rem = 384 did not fit
    const names = ["Hochgeladen", "Analysiert", "Geprüft", "Gebucht"];
    const steps = names.map((label, i): ProcessStep => ({ key: label, label, state: i < 2 ? "done" : "pending" }));
    const { container } = render(<ProcessSteps steps={steps} />);
    // "Hochgeladen", 88px here: 4 × 88 + 3 × 6 = 370.
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
  });

  it("counts a time's longest word too", () => {
    wordsMeasure();
    widthOf(374);
    const steps = path("done", "done", "active", "pending");
    steps[0]!.time = "2026-12-20T14:32:00"; // 152px, one word: 4 × 152 + 18 > 374
    const { container } = render(<ProcessSteps steps={steps} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("measures again when a name changes", () => {
    wordsMeasure();
    widthOf(374);
    const steps = path("done", "done", "active", "pending");
    const { container, rerender } = render(<ProcessSteps steps={steps} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    rerender(
      <ProcessSteps steps={steps.map((s, i) => (i === 1 ? { ...s, label: "Vereinheitlichungsschritt" } : s))} />,
    );
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("gives every column at least 4rem, however short its words", () => {
    wordsMeasure();
    const steps = ["A", "B", "C", "D", "E"].map((label): ProcessStep => ({ key: label, label, state: "done" }));
    widthOf(344); // 5 × 64 + 4 × 6
    const { container } = render(<ProcessSteps steps={steps} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    widthOf(343);
    const { container: short } = render(<ProcessSteps steps={steps} />);
    expect(short.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("leaves no probe behind", () => {
    wordsMeasure();
    widthOf(972);
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelectorAll("[data-whole-words] > span")).toHaveLength(0);
    expect(container.querySelector("li")).toHaveTextContent(/^Measured: /);
  });

  it("stacks them where they do not fit — a phone, a narrow column", () => {
    wordsMeasure();
    widthOf(358);
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    const list = container.querySelector("ol")!;
    expect(list).toHaveAttribute("data-orientation", "vertical");
    expect(list.className).toContain("flex-col");
    expect(list.style.gridTemplateColumns).toBe("");
  });

  it("stacks them sooner at Large text, whose rem and words are larger", () => {
    wordsMeasure();
    widthOf(950); // Normal: 768 fit. Large: 9 × 100 + 8 × 7.5 = 960 do not
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    document.documentElement.style.fontSize = "20px";
    const { container: large } = render(<ProcessSteps steps={RELEASED} />);
    expect(large.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("keeps a few steps side by side in a narrow box", () => {
    wordsMeasure();
    widthOf(358); // 2 × 64 + 6
    const { container } = render(<ProcessSteps steps={path("done", "active")} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
  });

  it("follows an explicit orientation whatever the width", () => {
    widthOf(358);
    const { container } = render(<ProcessSteps steps={RELEASED} orientation="horizontal" />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    const { container: stacked } = render(<ProcessSteps steps={path("done")} orientation="vertical" />);
    expect(stacked.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("stays side by side with no width to read (a hidden tab, a test's DOM)", () => {
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
  });
});

describe("ProcessSteps align", () => {
  const words = (c: HTMLElement) => c.querySelector("[data-whole-words]")!.parentElement!.className;

  it("starts mark and words at the column's edge by default", () => {
    const { container } = render(<ProcessSteps steps={path("done", "pending")} />);
    expect(words(container)).not.toContain("text-center");
    expect(container.querySelector("[data-line]")!.className).not.toContain("absolute");
  });

  it("centres mark and words on each other, one line from mark to mark", () => {
    const { container } = render(<ProcessSteps steps={path("done", "done", "pending")} align="center" />);
    expect(words(container)).toContain("text-center");
    expect(container.querySelector("[data-mark]")!.parentElement!.className).toContain("justify-center");
    const lines = [...container.querySelectorAll("[data-line]")];
    expect(lines.map((l) => l.getAttribute("data-line"))).toEqual(["solid", "dashed"]);
    for (const line of lines) expect(line.className).toContain("absolute");
  });

  it("leaves stacked steps as they are, the words beside their mark", () => {
    const { container } = render(
      <ProcessSteps steps={path("done", "pending")} align="center" orientation="vertical" />,
    );
    expect(words(container)).not.toContain("text-center");
    expect(container.querySelector("[data-line]")!.className).not.toContain("absolute");
  });
});

describe("ProcessSteps (dots)", () => {
  it("is a dot a step, hidden, and one sentence for the reader", () => {
    const { container } = render(<ProcessSteps steps={RELEASED} variant="dots" />);
    expect(container.querySelector("ol")).toBeNull();
    const dots = container.querySelectorAll("[data-state]");
    expect(dots).toHaveLength(9);
    expect(dots[0]!.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".sr-only")).toHaveTextContent(
      "7 of 9 done, Receipt collected: open with a problem",
    );
    expect(container.textContent).toBe("7 of 9 done, Receipt collected: open with a problem");
  });

  it("names every step that is running, stopped or in trouble", () => {
    const { container } = render(<ProcessSteps steps={HELD} variant="dots" />);
    expect(container).toHaveTextContent("3 of 9 done, Recognised: halted, Receipt collected: open with a problem");
    const { container: running } = render(<ProcessSteps steps={path("done", "active", "pending")} variant="dots" />);
    expect(running).toHaveTextContent("1 of 3 done, Uploaded: in progress");
  });

  it("keeps the dots in one evenly spaced row that gets smaller, never wraps (0.75.1)", () => {
    const { container } = render(<ProcessSteps steps={path("done", "done", "warning", "pending")} variant="dots" />);
    const outer = container.querySelector<HTMLElement>("[data-variant='dots']")!;
    const row = container.querySelector<HTMLElement>("[data-state]")!.parentElement!;
    // Beside a title that truncates, the row keeps its size; it gives way only to the room itself.
    expect(outer.className).toContain("shrink-0");
    expect(outer.className).toContain("max-w-full");
    expect(row.className).not.toContain("flex-wrap");
    expect(row.className).toContain("min-w-0");
    for (const dot of container.querySelectorAll<HTMLElement>("[data-state]")) {
      expect(dot.className).toContain("aspect-square");
      expect(dot.className).toContain("min-w-1.5");
      expect(dot.className).not.toContain("shrink-0");
    }
  });

  it("tells the states apart by shape: a square for halted, rings for open ones", () => {
    const { container } = render(<ProcessSteps steps={HELD} variant="dots" />);
    const dot = (state: string) => container.querySelector<HTMLElement>(`[data-state="${state}"]`)!.className;
    expect(dot("done")).toContain("bg-success");
    expect(dot("halted")).toContain("rounded-[2px]");
    expect(dot("warning")).toContain("border-warning-strong");
    expect(dot("skipped")).toContain("border-dotted");
    expect(dot("pending")).toContain("border-2");
    expect(dot("pending")).not.toContain("border-dotted");
  });

  it("speaks German from the kit's catalogue", () => {
    const steps = RELEASED.map((s, i) => ({ ...s, label: i === 7 ? "Quittung abgeholt" : s.label }));
    const { container } = render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <ProcessSteps steps={steps} variant="dots" />
      </UiKitProvider>,
    );
    expect(container).toHaveTextContent("7 von 9 fertig, Quittung abgeholt: offen mit Problem");
  });
});
