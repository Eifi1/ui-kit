// A bar's or an area's fill drawn in a pattern rather than flat, in the plot and in every
// swatch that stands for it (the legends, the tooltip). A module of its own, with no
// recharts in it, so `ToggleLegend` can draw the swatch without the chart library.

import { createElement, type CSSProperties, type ReactElement } from "react";

/**
 * A fill in a pattern: `"hatched"`, diagonal stripes in the series' colour over a faint
 * tint of it, with a 1 px outline in the plot. For a part that is not booked yet:
 * planned, projected, estimated. The stripes tell it apart without the colour, where a
 * lighter fill of the same hue tells it apart only for a reader who sees the difference
 * in lightness, and not at all in print or in grey.
 */
export type ChartFillPattern = "hatched";

/** One stripe and the gap after it, in px: the same in the plot and in a swatch. */
const HATCH_PERIOD = 4;
/** A stripe's width, in px. */
const HATCH_LINE = 1.5;
/** The tint under the stripes, so the part reads as one with the bar it stands on. */
const HATCH_TINT = 0.15;

/**
 * The stripes as a CSS background, for a swatch: `/` like the plot's (the SVG pattern is
 * turned 45°, which CSS's gradient angle says as 135°).
 */
export function hatchedBackground(color: string): string {
  return `repeating-linear-gradient(135deg, ${color} 0 ${HATCH_LINE}px, transparent ${HATCH_LINE}px ${HATCH_PERIOD}px)`;
}

/** A swatch's fill: flat in `color`, or that pattern of it. */
export function swatchFill(color: string, pattern: ChartFillPattern | undefined): CSSProperties {
  return pattern === "hatched" ? { backgroundImage: hatchedBackground(color) } : { backgroundColor: color };
}

/**
 * The SVG `<pattern>` a hatched bar or area is filled with (`fill="url(#id)"`), for the
 * chart's `<defs>`. In user space, so the stripes run on across a bar's edges at the same
 * pitch whatever its size; `color` may be a `var(--color-…)`, which resolves where the
 * pattern is defined, inside the chart.
 */
export function hatchPattern(id: string, color: string): ReactElement {
  return createElement(
    "pattern",
    {
      key: id,
      id,
      patternUnits: "userSpaceOnUse",
      width: HATCH_PERIOD,
      height: HATCH_PERIOD,
      patternTransform: "rotate(45)",
    },
    createElement("rect", { width: HATCH_PERIOD, height: HATCH_PERIOD, fill: color, fillOpacity: HATCH_TINT }),
    createElement("rect", { width: HATCH_LINE, height: HATCH_PERIOD, fill: color }),
  );
}
