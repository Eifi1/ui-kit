import { formatNumber, type FormatNumberBaseOptions } from "../lib/format";

/** What {@link texNumber} takes: the figure's digits and its locale, as `formatNumber`'s. */
export type TexNumberOptions = Pick<FormatNumberBaseOptions, "digits" | "significant" | "locale">;

/** The group marks `Intl` writes as spaces, in TeX: French's narrow no-break space (and a
 *  thin space) as `\,`, Hungarian's no-break space as `~`. KaTeX knows neither character in
 *  text mode: it warned on every render and drew the narrow one in a fallback font. */
const TEX_SPACES: Readonly<Record<string, string>> = { "\u202F": "\\,", "\u2009": "\\,", "\u00A0": "~" };

/**
 * A number for a formula, written the reader's way (0.68; Kurvenschmiede's and Staunlabor's
 * `texNumber`, one function in both): `texNumber(-3.25, { digits: 2, locale: "de" })` is
 * `-\text{3,25}`, ready to put into a {@link Tex} string.
 *
 * The figure goes through `formatNumber` inside `\text{}`, which keeps TeX from reading a
 * decimal comma as punctuation (a space after it) or a Swiss thousands apostrophe as a prime.
 * The sign stays outside, in math mode, where TeX draws its own minus: the kit writes a
 * negative with U+2212 (0.49), and KaTeX knows no such character in text mode — it drew it in
 * a fallback font and warned on every render. A value that rounds to zero gets no sign, as
 * `formatNumber`'s own zero; one that is not finite prints the kit's dash.
 */
export function texNumber(value: number, options: TexNumberOptions = {}): string {
  const formatted = formatNumber(Math.abs(value), options);
  const negative = Number.isFinite(value) && value < 0 && formatted !== formatNumber(0, options);
  const magnitude = formatted.replace(/[\u202F\u2009\u00A0]/g, (space) => TEX_SPACES[space]);
  return `${negative ? "-" : ""}\\text{${magnitude}}`;
}
