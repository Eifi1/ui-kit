/**
 * Logarithmic axes for {@link SeriesChart} (0.67, kit round A, A18) — Kurvenschmiede's
 * `log-axis.ts`, which Staunlabor carries as a copy: a logarithmic axis is a linear axis over
 * `log₁₀` of the values, ticked at whole decades and labelled with the decade's value.
 *
 * The ROWS carry the logarithm ({@link log10Value}), not the chart: the tooltip, the read-out,
 * the keyboard stops and every accessible name read the plotted number, and an axis option
 * that transformed the drawing alone would have them say "−6" where the line stands at 10⁻⁶.
 * So the x axis's `label` (the tooltip heading) and a series' `valueFormat` write the value
 * back as `10 ** v` — {@link logX} does it for the abscissa.
 *
 * Neither thins a row nor picks a domain: the chart does that, as for any axis.
 */

import { formatNumber, superscriptNumber } from "../lib/format";
import type { SeriesChartAxis, SeriesChartX } from "./series-chart";

/** The most whole decades an axis is ticked at: across sixteen decades (Staunlabor's chaos
 *  gap, from 10⁻¹⁶ up) a tick at each crowded the labels into one another, so a wide domain
 *  is ticked every second or third. */
const MOST_DECADES = 10;

/** A value's `log₁₀`, its coordinate on a logarithmic axis — `undefined` for a value at or
 *  below zero, which has no logarithm: a gap in the line, not a dive to −∞. */
export function log10Value(value: number | null | undefined): number | undefined {
  return typeof value === "number" && value > 0 && Number.isFinite(value) ? Math.log10(value) : undefined;
}

/** Whole decades across a domain given in `log₁₀` — every one, or every n-th on a wide
 *  domain — and the 2× and 5× ticks between them where the domain spans three decades or
 *  fewer. A `tickValues` function: it is asked again for every zoom window. */
export function decadeTicks([lo, hi]: [number, number]): number[] {
  const from = Math.floor(lo);
  const to = Math.ceil(hi);
  const step = Math.max(1, Math.ceil((to - from) / MOST_DECADES));
  const ticks: number[] = [];
  for (let d = Math.floor(from / step) * step; d <= to; d += step) {
    ticks.push(d);
    if (to - from <= 3) ticks.push(d + Math.log10(2), d + Math.log10(5));
  }
  return ticks.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9);
}

/** A decade's label, given its `log₁₀`: the value itself between 0.001 and 10 000, a power of
 *  ten outside — "10⁻⁶" reads, "0.000001" has to be counted. */
export function formatDecade(exponent: number, options: { locale?: string } = {}): string {
  const rounded = Math.round(exponent);
  if (Math.abs(exponent - rounded) < 1e-9 && (rounded < -3 || rounded > 4)) return `10${superscriptNumber(rounded)}`;
  const digits = Math.max(0, -Math.floor(exponent + 1e-9));
  return formatNumber(10 ** exponent, { digits, locale: options.locale });
}

/** What {@link logAxis} takes: a y axis's own options, but its ticks and their format. */
export type LogAxisOptions = Omit<SeriesChartAxis, "tickValues" | "format" | "integerTicks"> & {
  /** The ticks' locale. Default: the runtime's. */
  locale?: string;
};

/** A y axis over `log₁₀` values: ticked at decades, labelled "10⁻⁶" or "0.01". */
export function logAxis({ locale, ...axis }: LogAxisOptions): SeriesChartAxis {
  return {
    ...axis,
    tickValues: decadeTicks,
    format: (v) => formatDecade(v, { locale }),
    integerTicks: false,
  } as SeriesChartAxis;
}

/** What {@link logX} takes. */
export interface LogXOptions extends Omit<SeriesChartX, "type" | "tickValues" | "format" | "label" | "integerTicks"> {
  locale?: string;
  /** The tooltip heading's significant digits for the value itself. Default 3. */
  significant?: number;
}

/** An x axis over `log₁₀` values: decades on the axis, the value itself (`10 ** v`) heading
 *  the tooltip. */
export function logX({ locale, significant = 3, ...x }: LogXOptions = {}): SeriesChartX {
  return {
    ...x,
    type: "number",
    tickValues: decadeTicks,
    format: (v) => formatDecade(v, { locale }),
    label: (v) => formatNumber(10 ** v, { significant, locale }),
    integerTicks: false,
  };
}
