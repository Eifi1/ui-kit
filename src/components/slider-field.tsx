import type { ReactNode } from "react";

import { useKitLocale } from "../i18n/kit-labels";
import { formatNumber } from "../lib/format";
import { NumberField } from "./number-field";
import { Slider, type SliderProps } from "./slider";

/**
 * A slider with its number beside it: drag for the shape, type for the value (0.67, kit round
 * A, A19) — Kurvenschmiede's `SliderField`, which Staunlabor carries as a near copy.
 *
 * The number is the truth and the slider a view of it. The readout is a {@link NumberField},
 * so a value typed outside the track's range is kept and the thumb pins at the end — a range
 * is a suggestion about where the interesting values are, and a gain of five hundred is still
 * a gain — and it commits on blur or Enter, so typing "12.5" asks once, not for "1", "12" and
 * "12." on the way. A screen reader hears the value with its unit, in the kit's locale.
 */
export interface SliderFieldProps extends Omit<SliderProps, "readout" | "label" | "formatValue"> {
  /** The words above the track; also the typed number's name. */
  label: ReactNode;
  /** The unit, after the typed number and in what a screen reader hears — "mm", "Hz". */
  unit?: string;
  /** Decimals the number is rounded to: the typed box shows at most this many (trailing zeros
   *  trimmed, as `NumberField`), and a screen reader hears exactly this many — "2.0 mm" at
   *  `1`, as the page's own figures write it (0.68.1; it heard "2 mm"). Left out: up to two,
   *  trimmed. */
  digits?: number;
  /** What a screen reader hears for the value. Default: the number with its unit, in the
   *  kit's locale, at `digits` fraction digits. */
  formatValue?: SliderProps["formatValue"];
  /** The typed number's width. Default `"w-32"`. */
  readoutClassName?: string;
  /** BCP 47 tag; else the provider's. */
  locale?: string;
}

export function SliderField({
  label,
  unit,
  digits,
  value,
  onChange,
  disabled,
  formatValue,
  readoutClassName = "w-32",
  locale: localeProp,
  className,
  ...slider
}: SliderFieldProps) {
  const locale = useKitLocale(localeProp);
  const name = typeof label === "string" ? label : undefined;
  return (
    <Slider
      {...slider}
      label={label}
      value={value}
      onChange={onChange}
      disabled={disabled}
      formatValue={formatValue ?? ((v) => formatNumber(v, { locale, unit, digits: digits ?? { max: 2 } }))}
      readout={
        <NumberField
          aria-label={name}
          unit={unit}
          value={value}
          digits={digits}
          locale={locale}
          disabled={disabled}
          className={readoutClassName}
          onCommit={onChange}
        />
      }
      className={className ?? "space-y-1"}
    />
  );
}
