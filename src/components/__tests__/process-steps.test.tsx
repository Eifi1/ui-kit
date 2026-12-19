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

  it("lays the steps side by side, a column each, while each gets 6rem", () => {
    widthOf(972); // a 1340px laptop's card beside the sidebar: 9 × 96px = 864 fit
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    const list = container.querySelector("ol")!;
    expect(list).toHaveAttribute("data-orientation", "horizontal");
    expect(list.style.gridTemplateColumns).toBe("repeat(9, minmax(0px, 1fr))");
  });

  it("turns at 9 × 6rem exactly", () => {
    widthOf(864);
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "horizontal");
    widthOf(863);
    const { container: short } = render(<ProcessSteps steps={RELEASED} />);
    expect(short.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("stacks them where they do not fit — a phone, a narrow column", () => {
    widthOf(358);
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    const list = container.querySelector("ol")!;
    expect(list).toHaveAttribute("data-orientation", "vertical");
    expect(list.className).toContain("flex-col");
    expect(list.style.gridTemplateColumns).toBe("");
  });

  it("stacks them sooner at Large text, whose rem is larger", () => {
    widthOf(972);
    document.documentElement.style.fontSize = "20px"; // 9 × 120px = 1080 > 972
    const { container } = render(<ProcessSteps steps={RELEASED} />);
    expect(container.querySelector("ol")).toHaveAttribute("data-orientation", "vertical");
  });

  it("keeps a few steps side by side in a narrow box", () => {
    widthOf(358); // 4 × 96px = 384 > 358, 2 × 96 = 192 fit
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
