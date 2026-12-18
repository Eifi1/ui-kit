import type { ReactElement } from "react";
import { cloneElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { SeriesChart, oneAxis, type SeriesChartAxis, type SeriesChartSeries } from "../series-chart";
import { AUTO_AXIS_MAX_WIDTH, autoTickWidth, estimatedTickLabelWidth, settledTickBands } from "../series-chart-axes";
import { facingAxes } from "../facing-pair";
import { logAxis } from "../series-chart-log";
import { applyTextSize } from "../../theme/text-size";

/**
 * `width: "auto"` on a y axis: the band follows the labels the axis draws, measured in
 * the chart's own type. recharts is laid out at a fixed 800x300, as in
 * `series-chart.test.tsx`; the plot's left edge is where its grid starts.
 */
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement }) =>
      cloneElement(children, { width: 800, height: 300 } as never),
  };
});

/** Up to 40,000: the ticks run 0, 10000, …, 40000 — "CHF 40000" the widest label. */
const ROWS = [0, 1, 2].map((x) => ({ x, v: 20000 * x }));
const SERIES: SeriesChartSeries[] = [{ key: "v", label: "Balance" }];
const chf = (value: number) => `CHF ${value}`;

/** Where the plot starts: the left band's width. */
const plotLeft = (container: HTMLElement) =>
  Number(container.querySelector(".recharts-cartesian-grid-horizontal line")?.getAttribute("x1"));

describe("autoTickWidth and estimatedTickLabelWidth", () => {
  it("adds recharts' 8 px gap and 4 px of air to the widest label, rounded up", () => {
    expect(autoTickWidth([40, 63.2])).toBe(76);
    expect(autoTickWidth([])).toBe(12);
  });

  it("caps the band at 128 px at Normal, × the text size's scale", () => {
    expect(AUTO_AXIS_MAX_WIDTH).toBe(128);
    expect(autoTickWidth([500])).toBe(128);
    expect(autoTickWidth([500], 1.5)).toBe(192);
  });

  it("estimates a label by its characters — a code point each, so the minus sign is one", () => {
    expect(estimatedTickLabelWidth("CHF 20'000")).toBe(70);
    expect(estimatedTickLabelWidth("−5")).toBe(14);
    expect(estimatedTickLabelWidth("CHF 20'000", 1.25)).toBe(87.5);
  });
});

describe("settledTickBands", () => {
  const prev = { y: 80 };

  it("follows the labels while the chart is not zoomed, narrower too", () => {
    expect(settledTickBands(prev, { y: 60 }, false)).toEqual({ y: 60 });
  });

  it("only grows while the chart is zoomed, so the plot does not move under the pointer", () => {
    expect(settledTickBands(prev, { y: 60 }, true)).toBe(prev);
    expect(settledTickBands(prev, { y: 96 }, true)).toEqual({ y: 96 });
  });

  it("hands back the same object when nothing changed, so a state setter draws nothing again", () => {
    expect(settledTickBands(prev, { y: 80 }, false)).toBe(prev);
  });
});

describe('SeriesChart — a y axis with width: "auto"', () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-text-size");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps 48 px for an axis that does not ask", () => {
    const { container } = render(<SeriesChart rows={ROWS} series={SERIES} axes={oneAxis(chf, "")} />);
    expect(plotLeft(container)).toBe(48);
  });

  it("without layout, estimates the widest label: 9 characters × 7 + 12", () => {
    const { container } = render(<SeriesChart rows={ROWS} series={SERIES} axes={oneAxis(chf, "", "auto")} />);
    expect(plotLeft(container)).toBe(75);
  });

  it("adds the title's strip on top, and grows both with the text size", () => {
    const titled: SeriesChartAxis[] = [{ id: "y", title: "Balance (CHF)", width: "auto", format: chf }];
    const { container, unmount } = render(<SeriesChart rows={ROWS} series={SERIES} axes={titled} />);
    expect(plotLeft(container)).toBe(75 + 16);
    unmount();
    act(() => applyTextSize("xlarge"));
    const large = render(<SeriesChart rows={ROWS} series={SERIES} axes={titled} />);
    // At Extra large: 3 ticks instead of 5 (0, 20000, 40000), the same widest label —
    // 9 × 7 × 1.5 + 12, rounded up — and a strip of 16 × 1.5.
    expect(plotLeft(large.container)).toBe(107 + 24);
  });

  it("measures the labels in the chart's own box, and leaves nothing behind", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return { width: this.tagName === "SPAN" ? (this.textContent?.length ?? 0) * 6 : 0 } as DOMRect;
    });
    const { container } = render(<SeriesChart rows={ROWS} series={SERIES} axes={oneAxis(chf, "", "auto")} />);
    // "CHF 40000": 9 × 6 + 12.
    expect(plotLeft(container)).toBe(66);
    expect(container.querySelector("[data-chart] > div[aria-hidden]")).toBeNull();
  });

  it("measures again when the labels change", () => {
    const { container, rerender } = render(<SeriesChart rows={ROWS} series={SERIES} axes={oneAxis(chf, "", "auto")} />);
    expect(plotLeft(container)).toBe(75);
    const small = [0, 1, 2].map((x) => ({ x, v: 2 * x }));
    rerender(<SeriesChart rows={small} series={SERIES} axes={oneAxis(chf, "", "auto")} />);
    // 0, 1, 2, 3, 4: "CHF 4" — 5 × 7 + 12.
    expect(plotLeft(container)).toBe(47);
  });

  it("is what the axis budget weighs: long labels on a phone leave no room for the right axis", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return { width: this.tagName === "SPAN" ? (this.textContent?.length ?? 0) * 8 : 300 } as DOMRect;
    });
    const rows = [0, 1, 2].map((x) => ({ x, v: 20000 * x, n: x }));
    const series: SeriesChartSeries[] = [
      { key: "v", label: "Balance", axis: "money" },
      { key: "n", label: "Count", axis: "count" },
    ];
    const axes = (width: number | "auto"): SeriesChartAxis[] => [
      { id: "money", title: "", width, format: (value) => `CHF ${value}.00` },
      { id: "count", title: "Count", orientation: "right" },
    ];
    const report = vi.fn();
    const { unmount } = render(<SeriesChart rows={rows} series={series} axes={axes(48)} onAxisBudget={report} />);
    // 300 − 48 − (48 + 16): a plot of 188 px keeps both.
    expect(screen.getByText("Count", { selector: "svg *" })).toBeInTheDocument();
    unmount();
    render(<SeriesChart rows={rows} series={series} axes={axes("auto")} onAxisBudget={report} />);
    // "CHF 40000.00": 12 × 8 + 12 = 108, and 300 − 108 − 64 leaves 128 px, under 160.
    expect(screen.queryByText("Count", { selector: "svg *" })).toBeNull();
    expect(report).toHaveBeenLastCalledWith(["count"]);
  });

  it("measures a log axis' decade labels too", () => {
    // log₁₀ of 1e-6 … 0.1: decades from "10⁻⁶" to "0.1", the widest "0.001" — 5 × 7 + 12.
    const rows = [-6, -4, -1].map((v, x) => ({ x, v }));
    const { container } = render(
      <SeriesChart rows={rows} series={SERIES} axes={[logAxis({ id: "y", title: "", width: "auto", locale: "en" })]} />,
    );
    expect(plotLeft(container)).toBe(47);
  });

  it("is not what a facing pair takes: its bands stay numbers, equal by arithmetic", () => {
    const [left] = facingAxes({ side: "left", title: "Joint (mm)" });
    const [right] = facingAxes({ side: "right", title: "Joint (mm)" });
    expect(typeof left.width).toBe("number");
    expect(typeof right.width).toBe("number");
  });
});
