import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ChartContainer, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "../chart";

/**
 * The chart shell's three consumer-facing defects (module audit 2026-09-22 §7).
 *
 * `ResponsiveContainer` measures its parent with a `ResizeObserver` and renders nothing
 * until it reports a non-zero box — which in jsdom it never does. That would hide the
 * tooltip and the legend from every assertion below, so it is replaced here by a plain
 * div. Nothing in this file is testing recharts' layout; it is testing what the kit
 * puts inside it.
 */
const tooltipProps = vi.hoisted(() => ({ last: null as Record<string, unknown> | null }));

vi.mock("recharts", async () => {
  const { createElement } = await import("react");
  return {
    Legend: () => null,
    // Records what `ChartTooltip` hands recharts, so its defaults can be asserted.
    Tooltip: (props: Record<string, unknown>) => {
      tooltipProps.last = props;
      return null;
    },
    ResponsiveContainer: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  };
});

const CONFIG: ChartConfig = {
  revenue: { label: "Revenue", color: "var(--chart-1)" },
};

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
});

function styleOf(container: HTMLElement): string {
  return container.querySelector("style")?.textContent ?? "";
}

describe("ChartStyle", () => {
  it("writes the well-formed entries as scoped custom properties", () => {
    const { container } = render(
      <ChartContainer id="ok" config={CONFIG}>
        <div />
      </ChartContainer>,
    );
    expect(styleOf(container)).toContain("--color-revenue: var(--chart-1);");
  });

  it("cannot be made to close its own rule by a config KEY", () => {
    // kastlan builds its ChartConfig from category rows in its database, so these keys
    // are user data reaching a <style> through dangerouslySetInnerHTML. A key holding a
    // brace ends the rule and everything after it is a NEW rule, applying to the whole
    // document rather than this one chart.
    const { container } = render(
      <ChartContainer
        id="inj"
        config={{
          ...CONFIG,
          "x} html { display: none } .y": { label: "Evil", color: "#ff0000" },
        }}
      >
        <div />
      </ChartContainer>,
    );
    const css = styleOf(container);
    expect(css).toContain("--color-revenue: var(--chart-1);");
    expect(css).not.toContain("display: none");
    // One rule in, one rule out: exactly one brace pair, and it is the kit's own.
    expect(css.match(/[{}]/g)).toEqual(["{", "}"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("x} html { display: none } .y"));
  });

  it("cannot be made to add a declaration by a config COLOUR", () => {
    const { container } = render(
      <ChartContainer
        id="col"
        config={{
          ...CONFIG,
          evil: { label: "Evil", color: "#fff; position: fixed; inset: 0" },
        }}
      >
        <div />
      </ChartContainer>,
    );
    const css = styleOf(container);
    expect(css).toContain("--color-revenue: var(--chart-1);");
    expect(css).not.toContain("position: fixed");
    expect(css).not.toContain("--color-evil");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("evil"));
  });

  it("keeps every colour form a palette actually produces", () => {
    const { container } = render(
      <ChartContainer
        id="forms"
        config={{
          a: { label: "a", color: "#abc" },
          b: { label: "b", color: "#aabbcc" },
          c: { label: "c", color: "rgb(1, 2, 3)" },
          d: { label: "d", color: "rgba(1, 2, 3, 0.5)" },
          e: { label: "e", color: "hsl(210 40% 50%)" },
          f: { label: "f", color: "var(--chart-9)" },
        }}
      >
        <div />
      </ChartContainer>,
    );
    const css = styleOf(container);
    for (const key of ["a", "b", "c", "d", "e", "f"]) {
      expect(css).toContain(`--color-${key}:`);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives the rule a selector even when the consumer's id is not an identifier", () => {
    // `[data-chart=…]` is an UNQUOTED attribute selector, so the id has to be a CSS
    // identifier or the whole rule is discarded by the parser and the chart loses its
    // colours — silently, because an invalid rule is not an error anywhere.
    const { container } = render(
      <ChartContainer id="my chart #1" config={CONFIG}>
        <div />
      </ChartContainer>,
    );
    const css = styleOf(container);
    const selector = css.slice(0, css.indexOf("{")).trim();
    expect(selector).toMatch(/^\[data-chart=[A-Za-z0-9_-]+\]$/);
    // …and the attribute it selects on is the one actually rendered.
    const id = selector.slice("[data-chart=".length, -1);
    expect(container.querySelector(`[data-chart="${id}"]`)).not.toBeNull();
  });
});

describe("ChartTooltipContent", () => {
  const sparse = [
    { dataKey: "revenue", value: 120 },
    { dataKey: "projected" },
    { dataKey: "target", value: null as unknown as undefined },
  ];

  it("does not print a zero for a value that is not in the data", () => {
    // A gap, a projection that has not happened yet, a field that did not exist at an
    // earlier capture: all three arrive as a missing value, and all three used to read
    // as a confident "0" — a number the series never contained.
    render(
      <ChartContainer id="tip" config={CONFIG}>
        <ChartTooltipContent active payload={sparse} label="March" />
      </ChartContainer>,
    );
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("stays inside a narrow chart: capped at the viewport, names wrap, values never (lenkbank 0.15.1)", () => {
    render(
      <ChartContainer id="tip-narrow" config={CONFIG}>
        <ChartTooltipContent active payload={sparse} label="March" />
      </ChartContainer>,
    );
    const value = screen.getByText("120");
    expect(value.className).toContain("whitespace-nowrap");
    expect(value.previousElementSibling!.className).toContain("break-words");
    expect(value.closest('[class*="max-w-"]')).not.toBeNull();
  });

  it("clamps itself into the viewport when placed past its edge (lenkbank 0.15.2)", () => {
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      // The tooltip box: 320px wide, placed at x=108 on a 390px page.
      if (this.className.includes("max-w-"))
        return {
          left: 108,
          right: 428,
          width: 320,
          top: 0,
          bottom: 100,
          height: 100,
          x: 108,
          y: 0,
          toJSON() {},
        } as DOMRect;
      return { left: 0, right: 0, width: 0, top: 0, bottom: 0, height: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(390);
    render(
      <ChartContainer id="tip-clamp" config={CONFIG}>
        <ChartTooltipContent active payload={sparse} label="March" />
      </ChartContainer>,
    );
    const box = screen.getByText("120").closest('[class*="max-w-"]') as HTMLElement;
    // 428 + 8 margin past 390 → shifted 46px left.
    expect(box.style.transform).toBe("translateX(-46px)");
    rect.mockRestore();
    width.mockRestore();
  });

  it("hands formatValue the missing value rather than a substitute", () => {
    const formatValue = vi.fn((v: number | undefined) => (v == null ? "no data" : `£${v}`));
    render(
      <ChartContainer id="tipfmt" config={CONFIG}>
        <ChartTooltipContent active payload={sparse} formatValue={formatValue} />
      </ChartContainer>,
    );
    expect(formatValue).toHaveBeenCalledWith(120);
    expect(formatValue).toHaveBeenCalledWith(undefined);
    expect(screen.getByText("£120")).toBeInTheDocument();
    expect(screen.getAllByText("no data")).toHaveLength(2);
  });

  it("never asks valueFormatter to format a value that is not there", () => {
    // The narrow prop is the one three apps already pass, as `(v) => money(v)`. It is
    // only ever called with a real number, so those call sites keep compiling AND stop
    // being handed a fabricated 0 to format.
    const valueFormatter = vi.fn((v: number) => `£${v}`);
    render(
      <ChartContainer id="tipnarrow" config={CONFIG}>
        <ChartTooltipContent active payload={sparse} valueFormatter={valueFormatter} />
      </ChartContainer>,
    );
    expect(valueFormatter).toHaveBeenCalledTimes(1);
    expect(valueFormatter).toHaveBeenCalledWith(120);
    expect(screen.getAllByText("—")).toHaveLength(2);
  });
});

describe("ChartLegendContent", () => {
  const payload = [{ dataKey: "revenue" }, { dataKey: "cost" }];

  it("renders nothing focusable when there is nothing to click", () => {
    // Every legend in kastlan is a plain legend. Each series was a <button> with no
    // handler, so a keyboard user paid N tab stops per chart for N no-ops.
    render(
      <ChartContainer id="leg" config={CONFIG}>
        <ChartLegendContent payload={payload} />
      </ChartContainer>,
    );
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("is still a real control when it is interactive", () => {
    const onItemClick = vi.fn();
    render(
      <ChartContainer id="leg2" config={CONFIG}>
        <ChartLegendContent payload={payload} onItemClick={onItemClick} />
      </ChartContainer>,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    expect(onItemClick).toHaveBeenCalledWith("revenue");
  });

  it("in toggle mode, each entry reports whether its series is shown", () => {
    render(
      <ChartContainer id="leg3" config={CONFIG}>
        <ChartLegendContent payload={payload} onItemClick={() => {}} hiddenKeys={["revenue"]} />
      </ChartContainer>,
    );
    const [revenue, other] = screen.getAllByRole("button");
    // Off: not pressed, drawn struck through. On: pressed.
    expect(revenue).toHaveAttribute("aria-pressed", "false");
    expect(revenue.querySelector(".line-through")).not.toBeNull();
    expect(other).toHaveAttribute("aria-pressed", "true");
  });

  // Refactor audit 2026-10-30, DSP-9: the whole entry at `opacity-40` put a switched-off
  // label under 2:1 on a button that brings the series back. Only the swatch fades now.
  it("fades only a switched-off entry's swatch; the label keeps its ink", () => {
    render(
      <ChartContainer id="leg5" config={CONFIG}>
        <ChartLegendContent payload={payload} onItemClick={() => {}} hiddenKeys={["revenue"]} />
      </ChartContainer>,
    );
    const [revenue, other] = screen.getAllByRole("button");
    expect(revenue.className).not.toMatch(/(^|\s)opacity-/);
    expect(revenue.querySelector("span[aria-hidden]")).toHaveClass("opacity-40");
    expect(other.querySelector("span[aria-hidden]")).not.toHaveClass("opacity-40");
  });

  // 0.52 code review (deep, charts), finding 9: DSP-9 left the label its ink and faded the
  // swatch alone, but struck the label through only on a toggle BUTTON. A key (no
  // `onItemClick`) told of a hidden series, and an isolate legend's other entries, by a
  // 10px square at 40 % and nothing else.
  it("strikes a hidden series through in a key too, not only on a toggle", () => {
    render(
      <ChartContainer id="leg6" config={CONFIG}>
        <ChartLegendContent payload={payload} hiddenKeys={["revenue"]} />
      </ChartContainer>,
    );
    expect(screen.getByText("Revenue").closest(".line-through")).not.toBeNull();
    expect(screen.getByText("cost").closest(".line-through")).toBeNull();
  });

  it("writes the entries an isolate legend dims in the muted ink, not struck through", () => {
    render(
      <ChartContainer id="leg7" config={CONFIG}>
        <ChartLegendContent payload={payload} onItemClick={() => {}} activeKey="cost" />
      </ChartContainer>,
    );
    const [revenue, cost] = screen.getAllByRole("button");
    expect(revenue.querySelector(".text-muted")).toHaveTextContent("Revenue");
    expect(revenue.querySelector(".line-through")).toBeNull();
    expect(cost.querySelector(".text-muted")).toBeNull();
  });

  it("claims no pressed state it does not know", () => {
    render(
      <ChartContainer id="leg4" config={CONFIG}>
        <ChartLegendContent payload={payload} onItemClick={() => {}} />
      </ChartContainer>,
    );
    for (const b of screen.getAllByRole("button")) expect(b).not.toHaveAttribute("aria-pressed");
  });
});

/** A legend entry's swatch colour, as jsdom normalised it. A key entry is one <span>
 *  holding the swatch and the label text. */
const swatchOf = (text: string) =>
  (screen.getByText(text).querySelector("span[style]") as HTMLElement).style.backgroundColor;

describe("the key shows the colour the series is painted with", () => {
  // Both entries below are refused by ChartStyle — one for its key, one for its colour —
  // so neither gets a `--color-…` and neither is painted in its configured colour. The
  // swatch used to show that colour anyway: a key promising red for a series drawn in
  // recharts' own colour.
  const REFUSING: ChartConfig = {
    revenue: { label: "Revenue", color: "#00ff00" },
    "bad key": { label: "Bad key", color: "#ff0000" },
    badColour: { label: "Bad colour", color: "#f00; x: y" },
  };

  it("in the legend", () => {
    render(
      <ChartContainer id="legcol" config={REFUSING}>
        <ChartLegendContent
          payload={[
            { dataKey: "revenue", color: "#0000ff" },
            { dataKey: "bad key", color: "#0000ff" },
            { dataKey: "badColour", color: "#0000ff" },
          ]}
        />
      </ChartContainer>,
    );
    expect(swatchOf("Revenue")).toBe("rgb(0, 255, 0)");
    expect(swatchOf("Bad key")).toBe("rgb(0, 0, 255)");
    expect(swatchOf("Bad colour")).toBe("rgb(0, 0, 255)");
  });

  it("in the tooltip", () => {
    render(
      <ChartContainer id="tipcol" config={REFUSING}>
        <ChartTooltipContent
          active
          payload={[
            { dataKey: "revenue", value: 1, color: "#0000ff" },
            { dataKey: "bad key", value: 2, color: "#0000ff" },
            { dataKey: "badColour", value: 3, color: "#0000ff" },
          ]}
        />
      </ChartContainer>,
    );
    const swatch = (text: string) =>
      (screen.getByText(text).parentElement!.querySelector("span[style]") as HTMLElement).style.backgroundColor;
    expect(swatch("Revenue")).toBe("rgb(0, 255, 0)");
    expect(swatch("Bad key")).toBe("rgb(0, 0, 255)");
    expect(swatch("Bad colour")).toBe("rgb(0, 0, 255)");
  });

  it("falls back to the muted text token, not a hex that ignores the theme (round 0.34)", () => {
    // A series with no colour anywhere — not in the config, not from recharts.
    render(
      <ChartContainer id="nocol" config={{}}>
        <ChartLegendContent payload={[{ dataKey: "plain" }]} />
        <ChartTooltipContent active payload={[{ dataKey: "plain", name: "Plain", value: 1 }]} />
      </ChartContainer>,
    );
    const swatches = [...document.querySelectorAll<HTMLElement>("span[style]")];
    expect(swatches.length).toBe(2);
    for (const s of swatches) expect(s.style.backgroundColor).toBe("var(--text-muted)");
  });
});

describe("a planned part (0.73.2): stacks read as a total, a hatched swatch, empty rows left out", () => {
  const PLANNED: ChartConfig = {
    income: { label: "Income", color: "#00ff00" },
    incomePlanned: { label: "Income, planned", color: "#00ff00", pattern: "hatched" },
    net: { label: "Net", color: "#0000ff" },
  };
  const STACKS = [
    {
      label: "Inflow",
      members: [
        { key: "income", label: "booked" },
        { key: "incomePlanned", label: "planned" },
      ],
    },
  ];
  /** The floating box's rows: each one's name and value, a nested one marked "  ". */
  const rows = (container: HTMLElement) =>
    [...container.querySelectorAll("[data-tooltip-row]")].map((row) => {
      const [name, value] = [...row.querySelectorAll(":scope > span")]
        .filter((s) => s.textContent)
        .map((s) => s.textContent);
      return `${row.className.includes("ps-3") ? "  " : ""}${name} ${value}`;
    });

  it("gives a named stack's total, then its layers under it by their names in it", () => {
    const { container } = render(
      <ChartContainer id="stk" config={PLANNED}>
        <ChartTooltipContent
          active
          stacks={STACKS}
          payload={[
            { dataKey: "income", value: 900 },
            { dataKey: "incomePlanned", value: 300 },
            { dataKey: "net", value: -50 },
          ]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Inflow 1200", "  booked 900", "  planned 300", "Net −50"]);
    // The total has no swatch of its own: its layers carry the colours.
    expect(container.querySelector("[data-stack-total] span[style]")).toBeNull();
  });

  it("leaves a series in omitEmpty out where it has no value, and keeps the row of one that is not", () => {
    const { container } = render(
      <ChartContainer id="omit" config={PLANNED}>
        <ChartTooltipContent
          active
          stacks={STACKS}
          omitEmpty={["incomePlanned"]}
          payload={[{ dataKey: "income", value: 900 }, { dataKey: "incomePlanned" }, { dataKey: "net" }]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Inflow 900", "  booked 900", "Net —"]);
  });

  it("keeps a lone layer under its total, so the sum says what it is made of", () => {
    const { container } = render(
      <ChartContainer id="lone" config={PLANNED}>
        <ChartTooltipContent
          active
          stacks={STACKS}
          omitEmpty={["income", "incomePlanned"]}
          payload={[{ dataKey: "income" }, { dataKey: "incomePlanned", value: 750 }]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Inflow 750", "  planned 750"]);
  });

  it("drops a stack whose every layer is empty and left out — its total would be a lone dash", () => {
    const { container } = render(
      <ChartContainer id="none" config={PLANNED}>
        <ChartTooltipContent
          active
          stacks={STACKS}
          omitEmpty={["income", "incomePlanned"]}
          payload={[{ dataKey: "income" }, { dataKey: "incomePlanned" }, { dataKey: "net", value: 5 }]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Net 5"]);
  });

  it("keeps a stack's layers under its total when the payload lists another series between them", () => {
    const { container } = render(
      <ChartContainer id="apart" config={PLANNED}>
        <ChartTooltipContent
          active
          stacks={STACKS}
          payload={[
            { dataKey: "income", value: 900 },
            { dataKey: "net", value: -50 },
            { dataKey: "incomePlanned", value: 300 },
          ]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Inflow 1200", "  booked 900", "  planned 300", "Net −50"]);
  });

  it("keeps a stack in the readout as one cell — its total, its layers under it — every cell kept", () => {
    const { container } = render(
      <ChartContainer id="ro" config={PLANNED}>
        <ChartTooltipContent
          active
          variant="readout"
          stacks={STACKS}
          omitEmpty={["incomePlanned"]}
          payload={[{ dataKey: "income", value: 900 }, { dataKey: "incomePlanned" }, { dataKey: "net", value: 5 }]}
        />
      </ChartContainer>,
    );
    expect(rows(container)).toEqual(["Inflow 900", "  booked 900", "  planned —", "Net 5"]);
    const grid = container.querySelector("[data-chart-readout] .grid")!;
    // The grid's cells: the stack's block, and the lone series' row.
    expect([...grid.children].map((cell) => cell.hasAttribute("data-readout-block"))).toEqual([true, false]);
  });

  it("sizes the readout's columns by its widest cell, its name on one line, and no name is cut", () => {
    // jsdom has no layout: a row measures 180px wide at its own width, 0 otherwise.
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const width = this.style.width === "max-content" ? (this.hasAttribute("data-stack-total") ? 120 : 180.4) : 0;
      return { width, height: 0, x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, toJSON: () => ({}) } as DOMRect;
    });
    try {
      const { container } = render(
        <ChartContainer id="fit" config={PLANNED}>
          <ChartTooltipContent
            variant="readout"
            stacks={STACKS}
            valueChars={13}
            idleKeys={["income", "incomePlanned", "net"]}
          />
        </ChartContainer>,
      );
      const grid = container.querySelector<HTMLElement>("[data-chart-readout] .grid")!;
      expect(grid.style.gridTemplateColumns).toBe("repeat(auto-fill, minmax(min(100%, 181px), 1fr))");
      // The measuring styles are gone again: a name wraps in a cell narrower than it.
      for (const row of container.querySelectorAll<HTMLElement>("[data-tooltip-row]")) expect(row.style.width).toBe("");
      for (const name of container.querySelectorAll<HTMLElement>("[data-tooltip-name]")) {
        expect(name.style.whiteSpace).toBe("");
        expect(name).toHaveClass("break-words");
        expect(name).not.toHaveClass("truncate");
      }
      // Each value keeps the widest figure's width, idle too.
      const values = [...container.querySelectorAll<HTMLElement>("[data-tooltip-row] > span[data-private]")];
      expect(values.map((value) => value.style.minWidth)).toEqual(["13ch", "13ch", "13ch", "13ch"]);
    } finally {
      rect.mockRestore();
    }
  });

  it("leaves the floating box's values their own width", () => {
    const { container } = render(
      <ChartContainer id="own" config={PLANNED}>
        <ChartTooltipContent active valueChars={13} payload={[{ dataKey: "net", value: 5 }]} />
      </ChartContainer>,
    );
    expect(container.querySelector<HTMLElement>("span[data-private]")!.style.minWidth).toBe("");
  });

  it("hatches a patterned series' swatch, in the tooltip and in the legend", () => {
    render(
      <ChartContainer id="hatch" config={PLANNED}>
        <ChartTooltipContent
          active
          payload={[
            { dataKey: "income", value: 900 },
            { dataKey: "incomePlanned", value: 300 },
          ]}
        />
        <ChartLegendContent payload={[{ dataKey: "income" }, { dataKey: "incomePlanned" }]} />
      </ChartContainer>,
    );
    // The tooltip's name is a span beside the swatch; a key's entry holds its swatch itself.
    const swatches = (text: string) =>
      screen
        .getAllByText(text)
        .map(
          (label) =>
            (label.querySelector<HTMLElement>(":scope > span[style]") ??
              label.parentElement!.querySelector<HTMLElement>(":scope > span[style]"))!.style,
        );
    for (const style of swatches("Income, planned")) {
      expect(style.backgroundImage).toContain("repeating-linear-gradient");
      expect(style.backgroundColor).toBe("");
      expect(style.boxShadow).toContain("inset");
    }
    for (const style of swatches("Income")) {
      expect(style.backgroundImage).toBe("");
      expect(style.backgroundColor).toBe("rgb(0, 255, 0)");
    }
  });
});

describe("ChartTooltip — the missing-value path runs by default", () => {
  it("keeps null values (recharts' filterNull defaults to true), and a caller can opt back", () => {
    // Under recharts' default the em dash documented on ChartTooltipContent never ran:
    // a series with no value at the cursor was dropped before the content saw it.
    render(<ChartTooltip />);
    expect(tooltipProps.last?.filterNull).toBe(false);
    render(<ChartTooltip filterNull />);
    expect(tooltipProps.last?.filterNull).toBe(true);
  });

  it("still drops series drawn with `hide`, unless recharts says includeHidden", () => {
    // The other half of the filter recharts no longer applies: a legend toggle must
    // still take its series out of the tooltip.
    const payload = [{ dataKey: "revenue", value: 1 }, { dataKey: "gone", value: 2, hide: true }, { dataKey: "gap" }];
    const { unmount } = render(
      <ChartContainer id="tiphide" config={CONFIG}>
        <ChartTooltipContent active payload={payload} />
      </ChartContainer>,
    );
    expect(screen.queryByText("gone")).toBeNull();
    expect(screen.getByText("gap")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    unmount();
    render(
      <ChartContainer id="tiphide2" config={CONFIG}>
        <ChartTooltipContent active payload={payload} includeHidden />
      </ChartContainer>,
    );
    expect(screen.getByText("gone")).toBeInTheDocument();
  });

  it("renders nothing when every entry is hidden", () => {
    const { container } = render(
      <ChartContainer id="tipnone" config={CONFIG}>
        <ChartTooltipContent active payload={[{ dataKey: "revenue", value: 1, hide: true }]} />
      </ChartContainer>,
    );
    expect(container.querySelector(".shadow-dialog")).toBeNull();
  });
});

describe("chart shell in RTL", () => {
  it("pins the plot's SVG to ltr, so tick anchoring stays physical", () => {
    const { container } = render(
      <div dir="rtl">
        <ChartContainer id="rtl" config={CONFIG}>
          <div />
        </ChartContainer>
      </div>,
    );
    expect(container.querySelector("[data-chart]")).toHaveClass("[&_.recharts-surface]:[direction:ltr]");
  });

  it("puts the tooltip's value at the logical end", () => {
    render(
      <div dir="rtl">
        <ChartContainer id="rtltip" config={CONFIG}>
          <ChartTooltipContent active payload={[{ dataKey: "revenue", value: 7 }]} />
        </ChartContainer>
      </div>,
    );
    const value = screen.getByText("7");
    expect(value).toHaveClass("ms-auto");
    expect(value).not.toHaveClass("ml-auto");
  });

  it("reads an RTL scroller's scrollLeft from its right edge when deciding to flip", () => {
    // 1000px of chart in a 400px RTL scroller, scrolled fully to its START (the right
    // end): scrollLeft 0, and the visible window is x 600…1000. A cursor at x 700 is
    // 100px into it, so the tooltip fits to its right. Read as LTR, 700 - 0 is past the
    // edge and it flipped for no reason.
    const scroller = document.createElement("div");
    scroller.setAttribute("dir", "rtl");
    Object.defineProperties(scroller, {
      scrollLeft: { value: 0 },
      scrollWidth: { value: 1000 },
      clientWidth: { value: 400 },
    });
    document.body.appendChild(scroller);
    const ref = { current: scroller };
    const { container } = render(
      <ChartContainer id="rtlflip" config={CONFIG}>
        <ChartTooltipContent
          active
          payload={[{ dataKey: "revenue", value: 7 }]}
          boundaryRef={ref}
          coordinate={{ x: 700 }}
        />
      </ChartContainer>,
      { container: scroller },
    );
    const tip = container.querySelector(".shadow-dialog") as HTMLElement;
    expect(tip.style.transform).toBe("translateX(12px)");
    scroller.remove();
  });
});
