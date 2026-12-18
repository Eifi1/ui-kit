import type { ReactElement } from "react";
import { cloneElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { SeriesChart, seriesLegendEntries, type SeriesChartProps, type SeriesChartSeries } from "../series-chart";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/**
 * A planned part of a bar (0.73.2, from an app's cash-flow bars): `pattern: "hatched"`,
 * named stacks (`stackLabels`, `layerLabel`) and `tooltipOmitsEmpty` — drawn by REAL
 * recharts at a fixed 800x300 (see `series-chart.test.tsx` for why that works in jsdom).
 * The tooltip's rows are `ChartTooltipContent`'s, in `chart.test.tsx`.
 */
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement }) =>
      cloneElement(children, { width: 800, height: 300 } as never),
  };
});

const MONTHS = [
  { period: "Aug", income: 900 },
  { period: "Sep", income: 600, incomePlanned: 300 },
];

const SERIES: SeriesChartSeries[] = [
  { key: "income", label: "Income", layerLabel: "booked", type: "bar", stack: "in" },
  {
    key: "incomePlanned",
    label: "Income, planned",
    layerLabel: "planned",
    type: "bar",
    stack: "in",
    pattern: "hatched",
    tooltipOmitsEmpty: true,
  },
];

const draw = (props: Partial<SeriesChartProps> = {}) =>
  render(
    <SeriesChart
      rows={MONTHS}
      x={{ type: "category", key: "period" }}
      series={SERIES}
      stackLabels={{ in: "Income" }}
      valueFormat={(v) => `€${v}`}
      onPointClick={vi.fn()}
      {...props}
    />,
  );

const stopNames = () =>
  within(screen.getByRole("group", { name: /chart values|werte/i }))
    .getAllByRole("button")
    .map((stop) => stop.getAttribute("aria-label"));

describe("pattern: 'hatched'", () => {
  it("fills the bar with a pattern of its colour, outlined, defined in the chart's own SVG", () => {
    const { container } = draw();
    const patterns = [...container.querySelectorAll("svg defs pattern")];
    expect(patterns).toHaveLength(1);
    const id = patterns[0].id;
    // A plain name `url(#…)` reads: `useId`'s «» and colons are gone.
    expect(id).toMatch(/^hatch-[A-Za-z0-9_-]+-incomePlanned$/);
    // The stripes and their tint, in the series' colour.
    for (const rect of patterns[0].querySelectorAll("rect")) {
      expect(rect.getAttribute("fill")).toBe("var(--color-incomePlanned)");
    }
    const hatchedBars = [...container.querySelectorAll(`path[fill="url(#${id})"]`)];
    expect(hatchedBars).toHaveLength(1);
    expect(hatchedBars[0].getAttribute("stroke")).toBe("var(--color-incomePlanned)");
    // The booked layer stays flat, with no outline.
    const flat = [...container.querySelectorAll('path[fill="var(--color-income)"]')];
    expect(flat.length).toBeGreaterThan(0);
    for (const bar of flat) expect(bar.getAttribute("stroke")).toBeNull();
  });

  it("gives two charts on a page patterns of their own", () => {
    const { container } = render(
      <>
        <SeriesChart rows={MONTHS} x={{ type: "category", key: "period" }} series={SERIES} />
        <SeriesChart rows={MONTHS} x={{ type: "category", key: "period" }} series={SERIES} />
      </>,
    );
    const ids = [...container.querySelectorAll("svg defs pattern")].map((pattern) => pattern.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it("fills an area with it, whole by default, and leaves a line alone", () => {
    const { container } = render(
      <SeriesChart
        rows={MONTHS}
        x={{ type: "category", key: "period" }}
        series={[
          { key: "income", label: "Income", type: "area", pattern: "hatched" },
          { key: "incomePlanned", label: "Planned", pattern: "hatched" },
        ]}
      />,
    );
    expect([...container.querySelectorAll("svg defs pattern")].map((p) => p.id)).toEqual([
      expect.stringMatching(/-income$/),
    ]);
    const area = container.querySelector(".recharts-area-area")!;
    expect(area.getAttribute("fill")).toMatch(/^url\(#hatch-.+-income\)$/);
    expect(area.getAttribute("fill-opacity")).toBe("1");
  });

  it("puts the pattern on the legend entry of a bar or an area, never a line's", () => {
    const entries = seriesLegendEntries([
      ...SERIES,
      { key: "trend", label: "Trend", pattern: "hatched" },
    ] as SeriesChartSeries[]);
    expect(entries.map((entry) => entry.pattern)).toEqual([undefined, "hatched", undefined]);
  });
});

describe("a named stack", () => {
  it("has a stop on a layer say the stack's total and that layer", () => {
    draw();
    expect(stopNames()).toEqual([
      // August has no planned part: no stop for it, and the total is the booked part.
      "Aug — Income: €900, of which booked: €900",
      "Sep — Income: €900, of which booked: €600",
      "Sep — Income: €900, of which planned: €300",
    ]);
  });

  it("says it in the app's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <SeriesChart
          rows={MONTHS}
          x={{ type: "category", key: "period" }}
          series={SERIES}
          stackLabels={{ in: "Zufluss" }}
          valueFormat={(v) => `€${v}`}
          onPointClick={vi.fn()}
        />
      </UiKitProvider>,
    );
    expect(stopNames()).toContain("Sep — Zufluss: €900, davon planned: €300");
  });

  it("counts only the layers drawn, as the bar's height does", () => {
    draw({ series: [SERIES[1]] });
    expect(stopNames()).toEqual(["Sep — Income: €300, of which planned: €300"]);
  });

  it("leaves an unnamed stack as it was: each layer by its own label and value", () => {
    draw({ stackLabels: undefined });
    expect(stopNames()).toEqual(["Aug — Income: €900", "Sep — Income: €600", "Sep — Income, planned: €300"]);
  });
});

describe("the readout row of a planned part", () => {
  it("keeps every value the widest figure's width — the layers' and the stack's — from the idle row on", () => {
    // The figures: booked 900 and 600, planned 300, the stack's sums 900 and 900 — the
    // widest, formatted, is "€900", four characters.
    const { container } = draw({ tooltip: { placement: "above" } });
    const readout = container.querySelector("[data-chart-readout]")!;
    expect(readout.getAttribute("data-chart-readout")).toBe("idle");
    const values = [...readout.querySelectorAll<HTMLElement>("[data-tooltip-row] > span[data-private]")];
    expect(values).toHaveLength(3);
    for (const value of values) expect(value.style.minWidth).toBe("4ch");
  });

  it("counts a stack's sum and a negative figure, whichever is the wider", () => {
    const { container } = draw({
      tooltip: { placement: "above" },
      rows: [
        { period: "Aug", income: -40 },
        { period: "Sep", income: 6000, incomePlanned: 4500 },
      ],
    });
    // "€10500", the September stack: wider than any one layer's figure.
    const value = container.querySelector<HTMLElement>("[data-chart-readout] span[data-private]")!;
    expect(value.style.minWidth).toBe("6ch");
  });

  it("keeps the plot at least 10rem high, the block growing past its height rather than flattening it", () => {
    const { container } = draw({ tooltip: { placement: "above" }, height: "h-40" });
    const block = container.querySelector("[data-tooltip-readout]")!.parentElement!;
    expect(block).toHaveClass("flex", "flex-col", "min-h-min", "h-40");
    const plot = block.querySelector("[data-chart]") ?? block.children[1];
    expect(plot).toHaveClass("min-h-40", "flex-1");
  });
});
