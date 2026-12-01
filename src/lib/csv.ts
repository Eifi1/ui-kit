import { decimalMark } from "./decimal-marks";
import { saveBlob } from "./download";

/**
 * A CSV file that opens in Excel as a table (0.68, lifted from keksdose's
 * `shared/lib/download-csv.ts`, live #414: a payee export opened in German Excel as
 * "JÃ¤ger", with every column crammed into column A).
 *
 * Two things Excel needs that a plain RFC 4180 file does not say:
 *
 * - **A UTF-8 byte-order mark.** Without one Excel reads the file in the system's ANSI
 *   code page, and every umlaut turns into two characters of mojibake.
 * - **The separator of the reader's region.** Excel splits a double-clicked CSV on the
 *   system's LIST separator, which is ";" wherever the decimal mark is a comma, and in
 *   Switzerland and Liechtenstein too, whose decimal mark is a point. A `sep=;` first line
 *   would say it for every region, but Excel ignores the BOM when it sees one — the
 *   umlauts would break again — so the region is read from the language instead, the
 *   nearest thing to the spreadsheet's own settings a web page can see.
 *
 * Numbers are written bare (no grouping) with the region's decimal mark, so they reach the
 * spreadsheet as figures; a "-29.5" in a decimal-comma region is read as text, or worse,
 * as a date. The file itself is handed over by {@link saveBlob}, like every download.
 */

/** One cell: text as it is, a number as a figure in the reader's dialect. */
export type CsvCell = string | number;

/** Regions whose list separator is ";" although their decimal mark is a point. */
const SEMICOLON_REGIONS = new Set(["CH", "LI"]);

function browserLocale(): string {
  if (typeof navigator === "undefined") return "en";
  return navigator.languages?.[0] ?? navigator.language ?? "en";
}

/**
 * The field separator and the decimal mark a spreadsheet in `locale` expects: `;` and `,`
 * in German, `;` and `.` in Swiss German, `,` and `.` in English. Default: the browser's
 * first language. A tag `Intl` cannot read gets the comma dialect.
 */
export function csvDialect(locale: string = browserLocale()): { separator: "," | ";"; decimal: "," | "." } {
  const decimal = decimalMark(locale);
  let region: string | undefined;
  try {
    region = new Intl.Locale(locale).maximize().region;
  } catch {
    // An unparseable tag: no region, so the separator follows the decimal mark alone.
  }
  const separator = decimal === "," || (region !== undefined && SEMICOLON_REGIONS.has(region)) ? ";" : ",";
  return { separator, decimal };
}

/** A text cell that Excel and LibreOffice would run as a formula, quotes or not. */
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * The CSV text for `rows` (the header row first) in `locale`'s dialect ({@link csvDialect}).
 * Every cell is quoted and its own quotes doubled: names typed by hand or imported from a
 * bank statement hold a separator or a quote as a matter of course.
 *
 * For the same reason a TEXT cell that starts with `=`, `+`, `-`, `@`, a tab or a CR gets
 * a leading `'` (OWASP's CSV-injection neutralisation): a sender name like
 * `=HYPERLINK("https://…?"&A1,"Details")` from a statement would otherwise open as a live
 * formula. A number is never prefixed, so a negative amount stays a figure.
 */
export function toCsv(rows: readonly (readonly CsvCell[])[], locale?: string): string {
  const { separator, decimal } = csvDialect(locale);
  const cell = (value: CsvCell) => {
    const text =
      typeof value === "number" ? String(value).replace(".", decimal) : FORMULA_START.test(value) ? `'${value}` : value;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return rows.map((row) => row.map(cell).join(separator)).join("\n");
}

/**
 * Save `rows` (the header row first) as `filename`: {@link toCsv} in `locale`'s dialect,
 * after a UTF-8 byte-order mark, through {@link saveBlob}. Call it from the click that
 * asked for the file.
 */
export function downloadCsv(filename: string, rows: readonly (readonly CsvCell[])[], locale?: string): void {
  saveBlob(new Blob(["﻿", toCsv(rows, locale)], { type: "text/csv;charset=utf-8" }), filename);
}
