import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";

import { decadeTicks, formatDecade, log10Value, logAxis, logX } from "../series-chart-log";
import { SeriesChart } from "../series-chart";

describe("the logarithmic axes (0.67, A18)", () => {
  it("log10Value: a gap at or below zero, never −∞", () => {
    expect(log10Value(1000)).toBe(3);
    expect(log10Value(0)).toBeUndefined();
    expect(log10Value(-5)).toBeUndefined();
    expect(log10Value(null)).toBeUndefined();
    expect(log10Value(Number.NaN)).toBeUndefined();
  });

  it("decadeTicks: each decade, with 2× and 5× on a narrow domain, every n-th on a wide one", () => {
    expect(decadeTicks([0, 1]).map((v) => Number(v.toFixed(3)))).toEqual([0, 0.301, 0.699, 1]);
    const wide = decadeTicks([-16, 0]);
    expect(wide).toEqual([-16, -14, -12, -10, -8, -6, -4, -2, 0]);
    expect(wide.length).toBeLessThanOrEqual(10);
  });

  it("formatDecade: the value between 0.001 and 10 000, a power of ten outside", () => {
    expect(formatDecade(-6)).toBe("10⁻⁶");
    expect(formatDecade(5)).toBe("10⁵");
    expect(formatDecade(-2, { locale: "en" })).toBe("0.01");
    expect(formatDecade(3, { locale: "en" })).toBe("1,000");
    expect(formatDecade(Math.log10(2), { locale: "en" })).toBe("2");
  });

  it("logAxis and logX keep the caller's options and own the ticks", () => {
    const y = logAxis({ id: "gap", title: "Gap (m)", locale: "en" });
    expect(y).toMatchObject({ id: "gap", title: "Gap (m)", tickValues: decadeTicks, integerTicks: false });
    expect(y.format?.(-9)).toBe("10⁻⁹");
    const x = logX({ title: "Frequency (Hz)", locale: "en" });
    expect(x.type).toBe("number");
    expect(x.format?.(3, { value: 3 })).toBe("1,000");
    expect(x.label?.(Math.log10(1234.5), { value: 0 })).toBe("1,230");
  });
});

describe("SeriesChart grid", () => {
  const rows = [
    { x: 0, y: 1 },
    { x: 1, y: 2 },
  ];
  const props = {
    rows,
    series: [{ key: "y", label: "Y" }],
    axes: [{ id: "y", title: "Y" }],
    x: { title: "X" },
  };
  it('"strong" inks the grid at --border-strong; "faint" (default) leaves the container\'s', () => {
    const { container, rerender } = render(<SeriesChart {...props} grid="strong" />);
    expect(container.innerHTML).toContain("!stroke-strong/30");
    rerender(<SeriesChart {...props} />);
    expect(container.innerHTML).not.toContain("!stroke-strong/30");
  });
});
