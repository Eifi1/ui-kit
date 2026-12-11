import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ComponentPropsWithRef, KeyboardEvent, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/cn";
import { hasContent } from "../lib/presence";
import { upperFirst } from "../lib/text-case";
import { FOCUS_RING, FOCUS_RING_WIDTH } from "./focus-ring";
import { horizontalStep } from "../lib/direction";
import { useAnnounce } from "../hooks/use-announce";
import {
  addMonthsClamped,
  currentDate,
  localeWeekStart,
  monthKey,
  parseIsoDate,
  sameYmd,
  toLocalIso,
} from "../lib/dates";
import { dateFormatter } from "../lib/intl-cache";
import { useKitLabels, useKitLocale, useKitWeekStart, type LabelOverride } from "../i18n/kit-labels";
import { DEFAULT_MINI_CALENDAR_LABELS } from "./mini-calendar-labels";

/**
 * Every string this calendar can speak — the `miniCalendar` namespace of
 * `<UiKitProvider labels>`, overridable per instance through the `labels` prop. The
 * package carries no translation catalog (see the README), so the English defaults
 * below are a starting point and not a commitment. `previousMonth`/`nextMonth` were already props for the
 * reason the audit records: a German app reached this component through a bare
 * re-export and announced its two icon-only arrows in English on a page whose
 * `<html lang>` says `de`.
 *
 * The month caption is deliberately NOT here. It is produced by `Intl` from the
 * `locale` prop, so it is already in the user's language, and the grid takes its
 * accessible name from that element rather than from a string someone has to
 * translate a second time.
 *
 * The ones that interpolate a date are FUNCTIONS taking the formatted date, for the
 * reason `DataTableLabels` gives for its counted strings: a value glued into an
 * English template literal is untranslatable, and the grammar around a date moves
 * with it in most languages.
 */
export interface MiniCalendarLabels {
  previousMonth: string;
  nextMonth: string;
  /**
   * Accessible name of one day cell, given that day formatted in `locale`
   * ("Monday, 14 September 2026").
   *
   * The name has to carry the WHOLE date. The visible text of a cell is the day
   * number alone, and "14" on its own tells a screen-reader user nothing — not the
   * month they have arrowed into, not the year, not the weekday they are picking.
   */
  day: (date: string) => string;
  /** Range mode: what the NEXT click will set. Spoken after every click, and the
   *  grid's description while the panel is open. */
  chooseStart: string;
  chooseEnd: string;
  /** Range mode: spoken after the click that set the start. */
  startSelected: (date: string) => string;
  /** Range mode: spoken after the click that completed the range. */
  rangeSelected: (from: string, to: string) => string;
}

// Defined in ./mini-calendar-labels, which holds no component code (0.34, KS U8).
export { DEFAULT_MINI_CALENDAR_LABELS };

/**
 * How a day is spoken. The weekday is in there on purpose: picking a date is very
 * often picking a *day of the week* ("the first Monday"), and a grid that makes you
 * count columns to find one is a grid you cannot use without sight.
 */
const DAY_NAME_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
};

/**
 * `onSelect` is omitted from the `<div>` attributes and kept as this component's own:
 * the DOM event of that name is a text-selection event taking one argument, and this one
 * answers with the two ISO dates a range is made of. Everything else a `<div>` takes
 * passes through to the root, so a tour anchor or a test id can find the calendar —
 * before this, a closed prop list dropped both (audit §api-design).
 */
export interface MiniCalendarProps extends Omit<ComponentPropsWithRef<"div">, "onSelect"> {
  /** The selection's start as "YYYY-MM-DD"; `""` (the default) for none. */
  from?: string;
  /** The selection's end; `""` (the default) for none. */
  to?: string;
  /**
   * BCP 47 tag for the month caption, the weekday heads, the day numbers and the
   * spoken dates. Optional since the kit grew `<UiKitProvider locale>`: a calendar
   * NESTED in another kit component (the data table's date filter) has no call site
   * of its own to pass one at, so it reads the provider's. Without either, `Intl`
   * uses the runtime's default.
   */
  locale?: string;
  /**
   * The weekday the grid starts on, `0` = Sunday … `6` = Saturday (as `Date#getDay`).
   * Defaults to the LOCALE's first day — Monday in most of Europe, Sunday in the US,
   * Saturday in much of the Arab world — which is what the user's own wall calendar
   * does. It was hard-wired to Monday before, which is wrong for most of the people
   * who use a Sunday-first calendar and invisible to the people who wrote this one.
   *
   * Resolved as: this prop, else `<UiKitProvider weekStartsOn>`, else the locale's
   * week info, else Monday.
   */
  weekStartsOn?: WeekDay;
  onSelect: (from: string, to: string) => void;
  /** `"range"` (default) = two-click from→to; `"single"` = one click selects a
   *  single day (emitted as `onSelect(iso, iso)`). */
  mode?: "single" | "range";
  /** Optional inclusive ISO bounds; days outside `[min, max]` are disabled. */
  min?: string;
  max?: string;
  /** User-facing strings; see {@link MiniCalendarLabels}. */
  labels?: LabelOverride<MiniCalendarLabels>;
  /**
   * Take focus to the day the grid opens on — the selected one, or today — when this
   * calendar mounts. For a panel that opened BECAUSE the user asked to pick a date:
   * landing them on the day they are editing is the difference between one arrow key
   * and a hunt through 42 cells.
   *
   * Off by default, and not called `autoFocus`, because it is not the same promise as
   * the DOM attribute of that name: a calendar rendered INLINE (the data-table's
   * column filter draws one above its from/to inputs) must not take the page's focus
   * merely by existing.
   */
  focusOnOpen?: boolean;
  /**
   * `"sm"` (default) is the compact picker: 32px round days, the size the date
   * pickers and the data-table filter draw. `"lg"` is a MONTH VIEW for a page — tall
   * cells in a ruled grid, the day number in the top corner and {@link renderDay}'s
   * content under it — the calendar a planner page hand-built before this existed.
   * Both are the same grid underneath: the same roles, roving tabindex, keys, RTL
   * mirroring and week start.
   */
  size?: "sm" | "lg";
  /**
   * Custom content for one day: events, an amount, a dot. Called for every day of the
   * month on show; return `null` for none.
   *
   * ⚠️ **It renders INSIDE the day's button** — a dot under the number at `"sm"`, a
   * column under it at `"lg"` — so it must not be interactive: no links, no buttons,
   * no inputs. A control inside a control is invalid HTML, and a screen reader lands
   * on the day and never reaches what is inside it. Events that are themselves
   * clickable are shown here as plain text, and the DAY is what is clicked: pass
   * `mode="single"` and let `onSelect` open a day panel (a drawer, a popover) that
   * lists that day's events as real links.
   *
   * The day's accessible name stays the full date; this content is attached to it as
   * its DESCRIPTION (`aria-describedby`), so "Monday, 14 September 2026" is read
   * first and "Rent due · Plumber" after it. Anything decorative (a coloured dot)
   * should be `aria-hidden` or carry an `sr-only` word for what it means.
   */
  renderDay?: (day: Date, state: MiniCalendarDayState) => ReactNode;
  /**
   * The month on show, as "YYYY-MM". FOLLOWED rather than controlled, exactly like
   * `from`/`to`: when it changes the grid moves there, and in between the user pages
   * freely — every move to another month is reported through {@link onMonthChange}.
   * For a month page whose own header (a month picker, a Today button) drives the
   * calendar. Left out, the grid opens on the selection or today.
   */
  month?: string;
  /** Called with "YYYY-MM" whenever the USER moves the grid to another month (the
   *  arrows, PageUp/PageDown, arrowing off the edge). */
  onMonthChange?: (month: string) => void;
  /**
   * Hide the built-in previous/next arrows and month caption, for a page that draws
   * its own. The caption is kept for assistive technology (visually hidden), because
   * it is what names the grid.
   */
  hideNavigation?: boolean;
  /**
   * Fill the leading and trailing cells with the neighbouring months' days, muted —
   * the wall-calendar look, where the first row does not start on a hole.
   *
   * They are real days, not decoration: each is named with its whole date, honours
   * `min`/`max`, and a click selects it and moves the grid to its month (focus goes
   * with it). They are NOT stops of the roving tabindex — the keyboard already reaches
   * them by arrowing off the month's edge, which moves the grid the same way — and
   * `renderDay` is not called for them, so a day's events are drawn once, in its own
   * month. Default `false`: the cells stay empty.
   */
  showOutsideDays?: boolean;
  /** Extra classes for the calendar's root. */
  className?: string;
}

/** What {@link MiniCalendarProps.renderDay} is told about the day it draws. */
export interface MiniCalendarDayState {
  /** The day as "YYYY-MM-DD". */
  iso: string;
  /** The day number as drawn, in the calendar's locale. */
  label: string;
  today: boolean;
  /** Outside `min`/`max`. */
  disabled: boolean;
  /** Part of the selection — an end or a day between. */
  selected: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  /** Strictly between the two ends of a range. */
  inRange: boolean;
  /** The day that holds the tab stop. */
  active: boolean;
  size: "sm" | "lg";
}

export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Where `d` sits in a week that starts on `weekStart` (the first column = 0). */
const weekdayIndex = (d: Date, weekStart: WeekDay) => (d.getDay() - weekStart + 7) % 7;

/** Move `d` by whole months without rolling over (see {@link addMonthsClamped}). */
const stepMonths = addMonthsClamped;

/** A month-view cell: tall enough for two or three event lines, shorter on a phone. */
const LG_CELL_HEIGHT = "min-h-16 md:min-h-24";

/** The 1st of a "YYYY-MM" month, or null when absent or malformed. */
const monthStart = (key: string | undefined) => (key ? parseIsoDate(`${key}-01`) : null);

/** `day`'s day of the month in `first`'s month, clamped to that month's length. */
function sameDayIn(first: Date, day: Date): Date {
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(day.getDate(), last));
}

/**
 * Month-grid range picker used by the data-table date filter. Click once to set
 * the start (and clear the end), click again to set the end; clicking with a
 * full range already selected starts over. The week starts where the locale's does
 * (or at `weekStartsOn`), and every label comes from `Intl` in that locale.
 * In `single` mode each click selects one day. Days outside `min`/`max` (when
 * given) are disabled.
 *
 * **It is a grid, in the APG sense** (audit §a11y, "MiniCalendar is unusable with a
 * keyboard or screen reader"). Before this it was 42 buttons in a `grid-cols-7` div:
 * every one of them in the tab order, none of them saying which date it was, and no
 * way to reach next month without a mouse. Now the month is a `role="grid"` of rows
 * and `gridcell`s, exactly one day is tabbable (the roving tabindex), and the arrows
 * walk the calendar the way the pattern says — day, week, month — crossing into the
 * neighbouring month by MOVING the grid rather than stopping at its edge.
 *
 * Out-of-range days are `aria-disabled` rather than `disabled`, which is the APG
 * guidance and not a shortcut: a `disabled` button cannot be focused, so a bounded
 * month would have holes that the roving tabindex falls into. They stay reachable and
 * readable, and the click handler is what refuses them.
 */
export function MiniCalendar({
  from = "",
  to = "",
  locale: localeProp,
  weekStartsOn,
  onSelect,
  mode = "range",
  min,
  max,
  labels: labelsProp,
  focusOnOpen,
  size = "sm",
  renderDay,
  month,
  onMonthChange,
  hideNavigation,
  showOutsideDays = false,
  className,
  ...rest
}: MiniCalendarProps) {
  const lg = size === "lg";
  const labels = useKitLabels("miniCalendar", DEFAULT_MINI_CALENDAR_LABELS, labelsProp);
  const locale = useKitLocale(localeProp);
  const providerWeekStart = useKitWeekStart();
  const weekStart = useMemo(
    () => weekStartsOn ?? providerWeekStart ?? localeWeekStart(locale),
    [weekStartsOn, providerWeekStart, locale],
  );
  // Day numbers through `Intl` too: `getDate()` is always ASCII digits, and a locale
  // that writes its own (Arabic, Persian, Bengali …) would get a grid of foreign
  // numerals under a caption in its own script.
  const dayNumber = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const fromDate = parseIsoDate(from);
  const toDate = parseIsoDate(to);
  const minDate = min ? parseIsoDate(min) : null;
  const maxDate = max ? parseIsoDate(max) : null;
  const isDisabled = (d: Date) => Boolean((minDate && d < minDate) || (maxDate && d > maxDate));

  const gridRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const monthId = `${id}-month`;
  const hintId = `${id}-hint`;
  const { announce, regionProps } = useAnnounce();

  /**
   * The day that holds the tab order, and with it the visible month — one piece of
   * state, not two, because they cannot be allowed to disagree: a tabbable cell in a
   * month that is not on screen is a tab stop that focuses nothing.
   *
   * Starts on the selection, or on today when there is none, pulled inside `[min, max]`
   * so a bounded calendar opens on a day it will actually let you pick.
   */
  const [activeIso, setActiveIso] = useState(() => {
    // Today is the kit's (`currentDate`), so a dev clock that moved it opens the grid
    // there too (0.55).
    let start = fromDate ?? toDate ?? currentDate();
    // A `month` wins over the selection's month: the page asked for THAT month. The
    // selection (or today) is kept when it falls inside it, else the 1st.
    const first = monthStart(month);
    if (first && monthKey(start) !== month) start = first;
    if (minDate && start < minDate) return toLocalIso(minDate);
    if (maxDate && start > maxDate) return toLocalIso(maxDate);
    return toLocalIso(start);
  });

  // Follow the caller's value when it changes from outside (a preset, a cleared
  // filter, a form reset). Written as a render-phase adjustment rather than an effect
  // so the grid never paints one frame on the old month.
  const [lastValue, setLastValue] = useState({ from, to });
  if (lastValue.from !== from || lastValue.to !== to) {
    // Follow the end that actually CHANGED, not `from` unconditionally. Picking the
    // end of a range that spans months used to send the grid back to the start's
    // month — which with a roving tabindex means the cell the user just activated is
    // no longer rendered, and their focus goes with it to `<body>`.
    const changed = lastValue.from !== from ? from : to;
    setLastValue({ from, to });
    const next = parseIsoDate(changed) ?? fromDate ?? toDate;
    if (next && toLocalIso(next) !== activeIso) setActiveIso(toLocalIso(next));
  }

  // …and the caller's month, the same way. Only a CHANGE moves the grid, so paging
  // with the arrows is not snapped back by a parent that ignores `onMonthChange`.
  const [lastMonth, setLastMonth] = useState(month);
  if (lastMonth !== month) {
    setLastMonth(month);
    const first = monthStart(month);
    const current = parseIsoDate(activeIso) ?? currentDate();
    if (first && monthKey(current) !== month) {
      // Keep the day of the month, clamped: the 31st in a 30-day month is the 30th.
      setActiveIso(toLocalIso(sameDayIn(first, current)));
    }
  }

  const activeDate = parseIsoDate(activeIso) ?? currentDate();
  const view = { year: activeDate.getFullYear(), month: activeDate.getMonth() };

  const firstOfMonth = new Date(view.year, view.month, 1);
  const lastOfMonth = new Date(view.year, view.month + 1, 0);
  // Leading blanks up to the first of the month, counted from the week's first day —
  // or the previous month's last days, with `showOutsideDays` (and the next month's
  // first ones at the end). `new Date(y, m, 0)` is the day before the 1st, so the
  // offsets below roll into the neighbouring month by themselves.
  const startWeekday = weekdayIndex(firstOfMonth, weekStart);
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(showOutsideDays ? new Date(view.year, view.month, i - startWeekday + 1) : null);
  }
  for (let d = 1; d <= lastOfMonth.getDate(); d++) cells.push(new Date(view.year, view.month, d));
  for (let extra = 1; cells.length % 7 !== 0; extra++) {
    cells.push(showOutsideDays ? new Date(view.year, view.month + 1, extra) : null);
  }
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  // The first letter only, not CSS `capitalize`, which upper-cased every word: Spanish
  // read "Septiembre De 2026" and Hungarian "2026. Szeptember" (refactor audit
  // 2026-10-30, DUP-11) — while the same panel with `monthJump` read them right.
  // Both through the kit's formatter cache: every day cell names its date, which was a
  // formatter per cell and render (keksdose audit follow-up, 2026-11-01).
  const monthLabel = upperFirst(dateFormatter(locale, { month: "long", year: "numeric" }).format(firstOfMonth), locale);
  const formatDay = (d: Date) => dateFormatter(locale, DAY_NAME_FORMAT).format(d);

  // Weekday labels via locale, from the week's first day: the narrow one for the
  // column head, the long one as its accessible name — "M" is the same letter for
  // Monday, March and May, and a column header is the one place a screen reader
  // reads it on its own.
  const weekdayLabels = useMemo(() => {
    const ref = new Date(2024, 0, 7 + weekStart); // 7 January 2024 was a Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ref);
      d.setDate(ref.getDate() + i);
      return {
        narrow: d.toLocaleDateString(locale, { weekday: "narrow" }),
        short: d.toLocaleDateString(locale, { weekday: "short" }),
        long: d.toLocaleDateString(locale, { weekday: "long" }),
      };
    });
  }, [locale, weekStart]);

  /**
   * A day whose cell has to take focus once it exists. Arrowing off the edge of the
   * month renders a different month, so the element to focus is not in the DOM at the
   * time the key is handled — it is one commit away.
   */
  const pendingFocus = useRef<string | null>(null);
  useEffect(() => {
    const iso = pendingFocus.current;
    if (!iso) return;
    pendingFocus.current = null;
    gridRef.current?.querySelector<HTMLElement>(`[data-iso="${iso}"]`)?.focus();
  });

  // The roving tab stop is the day to open on, so there is nothing else to work out
  // here — it is already the selection, or today, pulled inside the bounds.
  useEffect(() => {
    if (!focusOnOpen) return;
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [focusOnOpen]);

  /** Move the roving tabindex, and the month with it when the day lands outside. */
  const moveTo = (d: Date, focus: boolean) => {
    const iso = toLocalIso(d);
    if (iso === activeIso) return;
    if (focus) pendingFocus.current = iso;
    setActiveIso(iso);
    const key = monthKey(d);
    if (key !== monthKey(activeDate)) onMonthChange?.(key);
  };

  /**
   * On each day rather than once on the grid: the cell is where focus is, and a
   * container listening for keys it cannot itself receive is the shape
   * `jsx-a11y/interactive-supports-focus` objects to. One shared function, not a
   * closure per cell — it reads the active day from state, which is always the
   * focused one.
   */
  const onDayKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next = new Date(activeDate);
    // ←/→ are "previous/next day" along the READING direction: the grid's columns run
    // right-to-left in RTL (it is a CSS grid, so the browser mirrors it), and ArrowLeft
    // there moves to the day that sits to the left — the next one.
    const step = horizontalStep(e.key, e.currentTarget);
    switch (step ? "horizontal" : e.key) {
      case "horizontal":
        next.setDate(next.getDate() + step);
        break;
      case "ArrowUp":
        next.setDate(next.getDate() - 7);
        break;
      case "ArrowDown":
        next.setDate(next.getDate() + 7);
        break;
      case "Home":
        next.setDate(next.getDate() - weekdayIndex(next, weekStart));
        break;
      case "End":
        next.setDate(next.getDate() + (6 - weekdayIndex(next, weekStart)));
        break;
      // Shift+Page is the year step, as in the APG example. It is the only way to
      // reach a birth year without holding PageUp for four hundred keystrokes.
      case "PageUp":
        next.setTime(stepMonths(next, e.shiftKey ? -12 : -1).getTime());
        break;
      case "PageDown":
        next.setTime(stepMonths(next, e.shiftKey ? 12 : 1).getTime());
        break;
      default:
        return;
    }
    // Before the no-op check: every key above also scrolls the panel this calendar
    // usually sits in, and a day that cannot move still must not move the page.
    e.preventDefault();
    moveTo(next, true);
  };

  const moveMonth = (delta: number) => {
    // Focus stays on the arrow button the user is pressing — only the grid moves.
    moveTo(stepMonths(activeDate, delta), false);
  };

  const handleClick = (d: Date) => {
    // The guard that `disabled` used to be. Out-of-range days are focusable on
    // purpose (see the component note), so refusing the click is this function's job.
    if (isDisabled(d)) return;
    const iso = toLocalIso(d);
    // Keep the tab order on the day that was just activated even if the caller
    // ignores the selection — a controlled component may reject it, and the roving
    // tabindex is this component's own state, not an echo of the value.
    moveTo(d, false);
    if (mode === "single") {
      onSelect(iso, iso);
      return;
    }
    const f = parseIsoDate(from);
    const tt = parseIsoDate(to);
    if (!f || (f && tt)) {
      // start a new selection
      onSelect(iso, "");
      announce(labels.startSelected(formatDay(d)));
      return;
    }
    // f set, tt empty
    if (d < f) {
      onSelect(iso, toLocalIso(f));
      announce(labels.rangeSelected(formatDay(d), formatDay(f)));
    } else {
      onSelect(toLocalIso(f), iso);
      announce(labels.rangeSelected(formatDay(f), formatDay(d)));
    }
  };

  // The ring and `aria-current="date"` on the kit's today: a day a dev clock moved it to
  // with `setToday`, else the device's (0.55, keksdose's 0.51 adoption N2).
  const today = currentDate();
  const hasBand = Boolean(fromDate && toDate && !sameYmd(fromDate, toDate));
  const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const inRange = (d: Date) => {
    if (!fromDate || !toDate) return false;
    return d >= fromDate && d <= toDate;
  };

  // What the next click does. A range is two clicks and nothing on screen says which
  // one you are on — sighted users read it off the highlighted start.
  const awaitingEnd = Boolean(fromDate) && !toDate;
  const rangeHint = awaitingEnd ? labels.chooseEnd : labels.chooseStart;

  return (
    // The caller's classes come last, so tailwind-merge lets them win the way
    // `className` does everywhere else in the kit; `...rest` first, as in the rest of
    // this wave, so nothing from outside can take the grid's own wiring away.
    <div {...rest} className={cn("select-none", className)}>
      {hideNavigation ? (
        // Still in the tree: the caption is what names the grid.
        <div id={monthId} className="sr-only-fixed">
          {monthLabel}
        </div>
      ) : (
        <div className={cn("flex items-center justify-between", lg ? "pb-2" : "pb-1")}>
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            aria-label={labels.previousMonth}
            className="rounded p-1 text-muted hover:bg-hover"
          >
            {/* Mirrored in RTL: "previous" points to the reading START, which is right. */}
            <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden />
          </button>
          {/* Named by this element rather than by a string of its own, and `aria-live`
            so paging months says which month you have landed on — the caption is the
            only thing on screen that changes when the grid moves, and the user
            pressing the arrow is not inside the grid to hear the cells change. */}
          <div
            id={monthId}
            aria-live="polite"
            className={lg ? "text-base font-semibold text-primary" : "text-xs font-medium text-secondary"}
          >
            {monthLabel}
          </div>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label={labels.nextMonth}
            className="rounded p-1 text-muted hover:bg-hover"
          >
            <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </button>
        </div>
      )}
      <div
        ref={gridRef}
        role="grid"
        aria-labelledby={monthId}
        aria-describedby={mode === "range" ? hintId : undefined}
        className={cn(
          "grid",
          // The month view is RULED: a 1px gap over a border-coloured ground draws the
          // lines between the cells, the way a wall calendar does.
          lg ? "gap-px overflow-hidden rounded-surface border border-subtle bg-[var(--border)]" : "gap-y-0.5",
        )}
      >
        <div
          role="row"
          className={cn(
            "grid grid-cols-7 text-center font-medium",
            lg ? "gap-px text-xs text-muted" : "text-micro caps text-placeholder",
          )}
        >
          {weekdayLabels.map((w, i) => (
            <div key={i} role="columnheader" aria-label={w.long} className={lg ? "bg-surface py-2" : "py-0.5"}>
              {lg ? w.short : w.narrow}
            </div>
          ))}
        </div>
        {weeks.map((week, wi) => (
          // No column gap: the days of a range join into ONE band. With a gap each day
          // was its own tinted box, and a selected fortnight read as fourteen chips.
          <div key={wi} role="row" className={cn("grid grid-cols-7", lg && "gap-px")}>
            {week.map((d, di) => {
              // The padding cells still have to BE cells, or the rows are ragged and
              // a screen reader's "column 3" stops meaning Wednesday.
              if (!d) {
                return <div key={di} role="gridcell" className={lg ? cn(LG_CELL_HEIGHT, "bg-surface-2") : "h-8"} />;
              }
              const iso = toLocalIso(d);
              const disabled = isDisabled(d);
              // A neighbouring month's day (`showOutsideDays`): a muted, selectable
              // cell outside the tab order — see the prop.
              if (d.getMonth() !== view.month) {
                return (
                  <div
                    key={di}
                    role="none"
                    className={cn(
                      "relative flex",
                      lg ? cn("min-w-0", LG_CELL_HEIGHT) : "h-8 items-center justify-center",
                    )}
                  >
                    <button
                      type="button"
                      role="gridcell"
                      data-iso={iso}
                      data-outside=""
                      tabIndex={-1}
                      aria-label={labels.day(formatDay(d))}
                      aria-selected={!disabled && inRange(d)}
                      aria-disabled={disabled || undefined}
                      onClick={() => {
                        if (disabled) return;
                        // Focus follows into the month the click moves the grid to:
                        // this button is gone after the next commit.
                        pendingFocus.current = iso;
                        handleClick(d);
                      }}
                      onKeyDown={onDayKeyDown}
                      className={cn(
                        "text-xs tabular-nums text-placeholder transition-colors",
                        FOCUS_RING,
                        "focus-visible:ring-inset",
                        disabled ? "cursor-not-allowed opacity-60" : "hover:bg-hover",
                        lg
                          ? cn("flex w-full min-w-0 items-start bg-surface-2 p-1.5", LG_CELL_HEIGHT)
                          : "size-8 rounded-full",
                      )}
                    >
                      {lg ? (
                        <span className="inline-flex size-6 items-center justify-center">
                          {dayNumber.format(d.getDate())}
                        </span>
                      ) : (
                        dayNumber.format(d.getDate())
                      )}
                    </button>
                  </div>
                );
              }
              const isStart = !disabled && fromDate && sameYmd(d, fromDate);
              const isEnd = !disabled && toDate && sameYmd(d, toDate);
              const isToday = sameYmd(d, today);
              const isInRange = !disabled && inRange(d) && !isStart && !isEnd;
              const isActive = iso === activeIso;
              const isSelected = Boolean(isStart || isEnd || isInRange);
              const label = dayNumber.format(d.getDate());
              const content = renderDay?.(d, {
                iso,
                label,
                today: isToday,
                disabled,
                selected: isSelected,
                rangeStart: Boolean(isStart),
                rangeEnd: Boolean(isEnd),
                inRange: isInRange,
                active: isActive,
                size,
              });
              const filled = hasContent(content);
              const contentId = `${id}-day-${iso}`;
              // The band behind the day: full width between the ends, half width at an
              // end (so the round endpoint sits ON the band's tip), rounded where a row
              // or the month breaks it. Only when both ends exist and differ — a lone
              // start is a dot, not a band of one. The month view tints whole cells
              // instead, so it has no band.
              const banded = !lg && hasBand && !disabled && (isStart || isEnd || isInRange);
              const lastOfMonth = d.getDate() === daysInMonth(d);
              const band = banded
                ? cn(
                    "pointer-events-none absolute inset-y-0 bg-brand-soft",
                    isStart ? "start-1/2 end-0" : isEnd ? "start-0 end-1/2" : "inset-x-0",
                    isInRange && (di === 0 || d.getDate() === 1) && "rounded-s-full",
                    isInRange && (di === 6 || lastOfMonth) && "rounded-e-full",
                    isStart && (di === 6 || lastOfMonth) && "hidden",
                    isEnd && (di === 0 || d.getDate() === 1) && "hidden",
                  )
                : null;
              return (
                <div
                  key={di}
                  role="none"
                  className={cn("relative flex", lg ? "min-w-0" : "h-8 items-center justify-center")}
                >
                  {band && <span aria-hidden className={band} />}
                  <button
                    key={di}
                    type="button"
                    role="gridcell"
                    data-iso={iso}
                    // The roving tabindex: ONE tab stop for the whole month. Every day
                    // being tabbable meant 31 stops between a date field and the next
                    // control, which is the same reason the pattern exists.
                    tabIndex={isActive ? 0 : -1}
                    aria-label={labels.day(formatDay(d))}
                    // The custom content is the day's DESCRIPTION: `aria-label` replaces
                    // the button's text as its name, so without this link a screen
                    // reader would hear the date and never the events drawn under it.
                    aria-describedby={filled ? contentId : undefined}
                    aria-selected={isSelected}
                    aria-disabled={disabled || undefined}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => handleClick(d)}
                    onKeyDown={onDayKeyDown}
                    className={
                      lg
                        ? cn(
                            "flex w-full min-w-0 flex-col items-stretch gap-1 overflow-hidden p-1.5 text-start text-xs transition-colors",
                            LG_CELL_HEIGHT,
                            FOCUS_RING,
                            "focus-visible:ring-inset",
                            disabled
                              ? "cursor-not-allowed bg-surface text-placeholder"
                              : isSelected
                                ? "bg-brand-soft text-primary hover:bg-brand-soft-hover"
                                : "bg-surface text-primary hover:bg-hover",
                          )
                        : cn(
                            "relative size-8 rounded-full text-xs tabular-nums transition-colors",
                            // A grid you can walk with the keyboard needs to show where the
                            // keyboard IS. Inset because the cells sit half a pixel apart and
                            // an outset ring would be drawn over by its neighbours; the
                            // colour flips on the selected days for the reason the numpad's
                            // "Done" key does — a --brand ring on a --brand fill is a ring
                            // that exists only in the DOM.
                            FOCUS_RING_WIDTH,
                            "focus-visible:outline-none focus-visible:ring-inset",
                            isStart || isEnd ? "focus-visible:ring-brand-contrast" : "focus-visible:ring-focus-ink",
                            disabled
                              ? "cursor-not-allowed text-placeholder"
                              : // The two selected states are the BRAND, not a fixed sky: the endpoints
                                // are the solid fill and the days between them its soft tint. Hardcoding
                                // them left an app that changed `--brand` with a calendar in the old
                                // colour (docs/module-audit-2026-09-22.md §theming). Both token pairs
                                // flip light/dark themselves, so there is no `dark:` partner to carry —
                                // one would override the token and bring the hardcoded hue back.
                                isStart || isEnd
                                ? "bg-brand text-brand-contrast hover:bg-brand-hover"
                                : isInRange
                                  ? "font-medium text-brand-muted hover:bg-brand-soft-hover"
                                  : "text-primary hover:bg-hover",
                            isToday && !isStart && !isEnd && !isInRange && !disabled && "ring-1 ring-inset ring-strong",
                          )
                    }
                  >
                    {lg ? (
                      <>
                        <span
                          className={cn(
                            "inline-flex size-6 shrink-0 items-center justify-center self-start rounded-full tabular-nums",
                            isStart || isEnd
                              ? "bg-brand font-semibold text-brand-contrast"
                              : isToday && !disabled
                                ? "font-semibold text-brand ring-1 ring-inset ring-brand"
                                : isInRange && "font-medium text-brand-muted",
                          )}
                        >
                          {label}
                        </span>
                        {filled && (
                          <span id={contentId} className="flex min-w-0 flex-col gap-0.5">
                            {content}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        {label}
                        {/* Under the number, inside the circle: room for a dot or two. */}
                        {filled && (
                          <span
                            id={contentId}
                            className="pointer-events-none absolute inset-x-0 bottom-0.5 flex justify-center gap-px leading-none"
                          >
                            {content}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {/* `sr-only-fixed`, not `sr-only`: this renders inside whatever panel a consumer
          opens it in, and there is no wrapper we can require to be `relative` — see
          the note on the class in tokens.css. */}
      {mode === "range" && (
        <span id={hintId} className="sr-only-fixed">
          {rangeHint}
        </span>
      )}
      <span {...regionProps} />
    </div>
  );
}
