import { useState } from "react";
import {
  DateFormatSetting,
  DatePicker,
  UiKitProvider,
  createDateFormatStore,
  formatDateTimeWithPreference,
  formatDateWithPreference,
} from "@eifi1/ui-kit";
import { useLocale } from "../i18n";
import { Example, Note, Row, code, READOUT } from "../lib/section";

/**
 * 0.46: an app's date format, lifted (Settings ▸ Appearance). 0.68: the device store that
 * keeps it, under a showcase key — so the Settings page's device reset puts it back too.
 */
const { useDateFormat, useDateFormatter } = createDateFormatStore("uikit-showcase-date-format");

export function DateFormatDemo() {
  const { code: locale } = useLocale();
  const preference = useDateFormat((s) => s.preference);
  const setPreference = useDateFormat((s) => s.setPreference);
  const [day, setDay] = useState("2026-09-06");
  const formatDate = useDateFormatter(locale);
  return (
    <Example
      label="DateFormatSetting — how a day is written, apart from the language"
      hint="each option is the date it produces; the kit's date fields follow it through the provider"
    >
      <div className="max-w-sm space-y-3">
        <DateFormatSetting value={preference} onChange={setPreference} />
        <UiKitProvider formatDate={formatDate}>
          <DatePicker label="A day in a kit field" value={day} onChange={setDay} />
        </UiKitProvider>
        <Row>
          <span className={READOUT}>
            column: {formatDateWithPreference(day, preference, locale, { weekday: true })}
          </span>
          <span className={READOUT}>sentence: {formatDateWithPreference(day, preference, locale)}</span>
          <span className={READOUT}>
            timestamp: {formatDateWithPreference("2026-09-06T23:30:00Z", preference, locale)}
          </span>
          <span className={READOUT}>
            with its clock: {formatDateTimeWithPreference("2026-09-06T23:30:00Z", preference, locale)}
          </span>
        </Row>
      </div>
      <Note>
        {code("createDateFormatStore(key)")} keeps the preference on the device (it survives a reload here) and joins
        the device reset; an app makes one at module scope. It is read in two places: the app&apos;s own{" "}
        {code("formatDate")} calls {code("formatDateWithPreference(value, preference, language)")}, and{" "}
        {code("<UiKitProvider formatDate>")} takes the store&apos;s {code("useDateFormatter(language)")} — that is{" "}
        {code("dateFormatterFor(preference, language)")}, kept stable — so a DatePicker, a DateRangePicker&apos;s ends
        and a DateMark write the day the same way. A month or a year, a weekday&apos;s name and a clock time stay the
        language&apos;s: they have no day, month and year to order — {code("formatDateTimeWithPreference")} writes the
        preference&apos;s day and the language&apos;s clock. Every kit card that prints a day asks the provider&apos;s{" "}
        {code("formatDate")} too (the inbox, push devices, passkeys, sessions, feedback, billing, tours).
      </Note>
    </Example>
  );
}
