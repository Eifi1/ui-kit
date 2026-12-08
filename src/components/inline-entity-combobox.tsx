// The id-keyed sibling of Combobox. Moved out of combobox.tsx as it was (MOD-9,
// refactor audit 2026-10); combobox still exports `InlineEntityCombobox` and its props.
import { useMemo, useState } from "react";
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { claimEscape, takeEscape, useDismissLayer } from "../hooks/use-dismiss";
import { isImeEnter } from "../lib/ime";
import {
  anchoredHeadingClass,
  GroupedOptions,
  groupRuns,
  isOptionEnabled,
  offersCreate,
  SHEET_HEADING_CLASS,
  stepEnabled,
  useTypedListStatus,
  type ComboClearValue,
  type ComboOption,
} from "./combobox-core";
import { DEFAULT_COMBOBOX_LABELS, useKitLabels, useKitLocale } from "../i18n/kit-labels";
import { sameName, searchRanked } from "../lib/text-match";
import { useFieldError, useFieldHint, type DisabledReasonDisplay, type FieldHelpProps } from "./field-parts";
import { hasContent } from "../lib/presence";
import { useCommitReason, type CommitScope } from "./write-lock";
import {
  lockedKeyDown,
  SuggestionList,
  TypedCreateRow,
  TypedFieldFrame,
  TypedOptionRow,
  TypedSheet,
  useTypedCombobox,
} from "./combobox-suggestions";

/** `id` is the INPUT's and `onChange` is the field's — see {@link ComboboxProps}
 *  for why the div's spellings of them are omitted. */
export interface InlineEntityComboboxProps<V extends string | number, C extends ComboClearValue = null>
  extends Omit<ComponentPropsWithoutRef<"div">, "id" | "onChange">, FieldHelpProps {
  /** Selected option id; `null` or `clearValue` when nothing is selected. */
  value: V | C | null;
  /** Required and unanswered — see {@link Combobox}'s `invalid`. */
  invalid?: boolean;
  /** What is wrong with the value — see {@link Combobox}'s `error`. */
  error?: ReactNode;
  /** Standing advice — see {@link Combobox}'s `hint` (keksdose K4). */
  hint?: ReactNode;
  /** A picked/typed option emits its id; emptying the field, or the "×", emits
   *  `clearValue`. */
  onChange: (v: V | C) => void;
  /** What a clear emits — `null` by default, `""` for a schema that wants an empty
   *  string. See {@link EntityCombobox}'s `clearValue`. */
  clearValue?: C;
  options: readonly ComboOption<V>[];
  /** The visible label — see {@link Combobox}'s `label` (a ReactNode since 0.34, API-9). */
  label?: ReactNode;
  id?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  /** Focus on mount, the way `<input autoFocus>` does — and, through `onFocus`
   *  below, open the list with it. A click-the-value editor needs it: the cell
   *  the user clicked names the field the editor should land the caret in, and
   *  without a passthrough this component's fixed prop list puts the `<input>`
   *  out of a caller's reach entirely (Keksdose feedback live #218). */
  autoFocus?: boolean;
  /** Phone sheet only — the anchored list has the field itself to type in. Falls
   *  back to `placeholder`, then to `combobox.search` from the {@link UiKitProvider}. */
  searchPlaceholder?: string;
  /** What a query that finds nothing says: on the phone sheet, where a full screen
   *  showing nothing has to say why, and in the field's live status (0.52) — the anchored
   *  list itself simply does not open. Default: `combobox.noResults` from the provider. */
  emptyLabel?: string;
  closeLabel?: string;
  /** The phone sheet's heading (and, as a string, its accessible name) for a field
   *  whose label is drawn by someone else — a bound field's label;
   *  `RhfInlineEntityCombobox` hands its label over here (0.24). Default: `label`.
   *  See {@link Combobox}'s `sheetTitle`. */
  sheetTitle?: ReactNode;
  /** Offer a clear "×" in place of the chevron whenever something is selected.
   *
   *  Emptying the text already clears (see {@link reconcile}), and on a desktop that
   *  is the fast way. It is not a way at all on a PHONE: touching the field opens the
   *  full-screen sheet, which covers the very input the text would have been deleted
   *  from — so a field that had been answered could not be UNanswered by any gesture
   *  the screen offered (Keksdose live #236, filed from a phone). The "×" is the one
   *  affordance both shells share, and it clears without opening anything. */
  clearable?: boolean;
  clearLabel?: string;
  /**
   * Why the choice cannot be changed — {@link Button}'s `disabledReason`, for a picker
   * that SAVES on change. keksdose G2: the statement review's account picker IS the
   * write (picking re-runs the duplicate check on the server), and on the read-only demo
   * the app wrapped it in a hand-made Tooltip over a native `disabled` — out of the tab
   * order, so the reason never reached a keyboard.
   *
   * With a reason the input stays focusable and `aria-disabled`, is `readOnly` (the
   * settled grey), opens no list or sheet, offers no clear "×", and no pick, typed
   * label or clear reaches `onChange`; the reason is in the kit {@link Tooltip} and on
   * the input's `aria-describedby`. Wins over `disabled`. Use it CONTROLLED, as the
   * component always is: the shown label is `value`'s.
   */
  disabledReason?: ReactNode;
  /**
   * This picker COMMITS — choosing saves. Under a locked {@link WriteLockProvider} it is
   * locked the `disabledReason` way with the lock's reason (which wins over its own).
   * A picker inside a form with its own Save stays editable under the lock — leave this
   * off there and put `commit` on the Save. No provider, or an unlocked one: no effect.
   */
  commit?: CommitScope;
  /** Where the reason shows — {@link Button}'s `disabledReasonDisplay`: a line under the
   *  field at Large and on a touch screen by default, the tooltip otherwise (DUP-3). */
  disabledReasonDisplay?: DisabledReasonDisplay;
  /**
   * A last row that makes a new record from what was typed — keksdose G9, whose "Create
   * cash account" had to become a separate button because this picker had no such row.
   *
   * Shown while the typed query is non-empty and names no option exactly
   * (case-insensitive — an exact hit is a record the list already shows), worded
   * `createLabel(query)`, default `combobox.create`: "Create “{query}”". The arrow keys
   * reach it like an option; Enter or a click calls `onCreate(query)` and closes the
   * list. Making the record, and then passing its id as `value`, is the caller's: the
   * field shows the old selection until it does.
   *
   * The same rule as {@link EntityCombobox}'s `onCreate`, so the family agrees. It is a
   * row of the LIST, not an option: it is never `aria-selected`, never matched by a
   * typed label on blur, and never sorted among the records the way a sentinel option
   * would be (the reason keksdose gave for the separate button).
   */
  onCreate?: (query: string) => void;
  /** The create row's words for a query. Default: `combobox.create` from the
   *  {@link UiKitProvider}, else English `Create “{query}”`. */
  createLabel?: (query: string) => string;
  /**
   * Offer the create row with NOTHING typed too, worded as this — keksdose's "Create cash
   * account", which mints an account under a default name and so needs no query.
   * `onCreate` then receives `""`, and the caller supplies the name. Left out, the row
   * needs a query.
   *
   * One string rather than a switch: a row with no query has nothing to quote, so the
   * kit cannot word it — "Create “”" says nothing — and naming it is what turns it on.
   * With both, one handler serves both rows:
   *
   * ```tsx
   * onCreate={(name) => createCash(name || t("cash_account_default_name"))}
   * createEmptyLabel={t("create_cash_account")}
   * ```
   */
  createEmptyLabel?: string;
  /**
   * The create row WRITES while picking does not — keksdose dev#496: on the read-only
   * demo choosing the cash account is draft state and stays live, minting one is a
   * write. Under a locked {@link WriteLockProvider} the row stays in the list, dimmed and
   * passed over by the arrows, with the lock's reason as its second line (a hover is the
   * one explanation a phone cannot show), and `onCreate` is not called. Not needed with
   * `commit`: a locked field opens no list at all.
   */
  createCommit?: CommitScope;
  /**
   * The `<input>` — the focusable control, the one a reader types in — as a React 19
   * ref prop (0.24, kastlan). Its account picker is this component inside an
   * `RhfField` render, and react-hook-form's focus-on-error calls `focus()` on whatever
   * `field.ref` is handed: with no ref there was nothing to hand it, so a line-item form
   * whose account was missing failed its submit and left the caret where it was. Pass
   * `field.ref` here, or use `RhfInlineEntityCombobox`, which does. The wrapper is not
   * reachable this way — focus and selection are the input's. See {@link Combobox}'s `ref`.
   */
  ref?: Ref<HTMLInputElement>;
}

/**
 * The id-keyed sibling of {@link Combobox}: identical anatomy (a real text input
 * with the shared field styling, chevron and inline as-you-type filtering) but
 * the value is an option id, not free text. Built so an entity picker can sit
 * next to a free-text combobox without any visible difference — a button-trigger
 * panel picker ({@link EntityCombobox}) never matches an input field exactly.
 *
 * Text-vs-value reconciliation: the input's text is transient. Picking a row or
 * typing an exact (unique) label commits that option; emptying the text commits
 * a clear; anything else reverts to the selected option's label on blur/Escape.
 *
 * **On a phone the list opens as a full-screen sheet**, exactly like {@link Combobox}
 * beside it (Keksdose live #200, extended by dev#477 — the account picker moved onto
 * this component and must not lose its sheet). The sheet carries its OWN query state
 * rather than reusing `text`: `text` is what {@link reconcile} judges on blur, so a
 * sheet that emptied it to show the full list would read as "the user cleared the
 * field" the moment it closed.
 */
export function InlineEntityCombobox<V extends string | number, C extends ComboClearValue = null>(
  props: InlineEntityComboboxProps<V, C>,
) {
  const {
    value: rawValue,
    onChange,
    clearValue = null as C,
    options,
    label,
    id,
    placeholder,
    className,
    disabled,
    autoFocus,
    searchPlaceholder,
    emptyLabel,
    closeLabel,
    sheetTitle,
    clearable,
    clearLabel,
    disabledReason,
    disabledReasonDisplay,
    commit,
    onCreate,
    createLabel,
    createEmptyLabel,
    createCommit,
    invalid,
    error,
    hint,
    help,
    ref,
    "aria-label": ariaLabel,
    // Off `rest` and onto the <input>, which is the combobox a reader meets: `Field`'s
    // render-prop spreads `{ id, aria-describedby, aria-invalid, aria-required }`, and
    // on the wrapper div the hint and required state described nothing.
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    ...rest
  } = props;
  // The clear value reads as "nothing selected", whichever one the caller picked —
  // so from here down `value` is the id or `null`, as it always was.
  const value: V | null = rawValue == null || rawValue === clearValue ? null : (rawValue as V);
  const hintParts = useFieldHint(hint, ariaDescribedBy, { help, name: label ?? ariaLabel });
  const field = useFieldError(error, invalid, hintParts.describedBy, ariaInvalid);
  // The core both twins share (refactor audit 2026-12-08, CBX-6): the ids, the phone
  // layout and the dropdown, the keyboard's row, the refs and the quiet focus back to the
  // field (INP-3), the lock, and the rules that open the list. See `useTypedCombobox`.
  const core = useTypedCombobox({ id, ref, commit, disabledReason, disabled });
  const { listboxId, optionId, isPhone, open, setOpen, panelRef, active, setActive } = core;
  const { fieldRef, backToField, locked, inert } = core;
  // null = not editing → the input shows the selected option's label.
  const [text, setText] = useState<string | null>(null);
  // The sheet's search box. Starts empty on every open, so a field that already
  // holds a value still offers the whole list — the shape a native <select> has
  // on a phone, and what the anchored panel gets from `query` below.
  const [sheetQuery, setSheetQuery] = useState("");
  // Props first, provider second — see `EntityCombobox`. `emptyLabel` used to render
  // nothing when omitted, which left a phone user staring at a blank full-screen
  // sheet; now an omitted one says "No results" in the provider's language.
  const labels = useKitLabels("combobox", DEFAULT_COMBOBOX_LABELS, {
    search: searchPlaceholder,
    noResults: emptyLabel,
    clear: clearLabel,
    create: createLabel,
  });
  // The lock (see `lockedKeyDown` above; the core closes the list). A lock arriving
  // mid-edit drops the loose text too, adjusted while rendering: nothing typed before it
  // may be judged by `reconcile` after it.
  if (locked && text !== null) setText(null);
  // The create row's own lock (`createCommit`): the list stays live, the row does not.
  const createReason = useCommitReason(createCommit, undefined);
  const createLocked = hasContent(createReason);

  const selected = useMemo(
    () => (value == null ? null : (options.find((o) => o.value === value) ?? null)),
    [options, value],
  );
  const shown = text ?? selected?.label ?? "";
  // Nothing selected has nothing to clear, and the chevron comes back — the field
  // keeps exactly one trailing control, so the "×" never crowds the value it sits on.
  const showClear = Boolean(clearable && value != null && !inert);

  // Focusing select-alls the current label; filtering only kicks in once the
  // text actually differs from it, so an already-filled field still opens on
  // the FULL list instead of a single-row "filter" of its own value.
  const typedQuery = text !== null && text !== (selected?.label ?? "") ? text.trim() : "";
  const query = isPhone ? sheetQuery.trim() : typedQuery;
  // Folded as every kit list folds (DUP-5): accents off and the locale's case, so
  // "zurich" finds Zürich and, in Turkish, "ı" finds "IRMAK".
  const locale = useKitLocale();
  const matches = useMemo(() => {
    let ranked = options;
    if (query) {
      // Every word of the query, in the label or the sublabel (0.51.4), ranked by the
      // label in Combobox's four tiers: its whole name, then its start, then a match inside
      // it, then the words apart or in the sublabel; a stable sort keeps the options' order
      // within each. The whole name and the start were one tier here, so "Rental" stood
      // above "Rent" typed out in full (refactor audit 2026-12-08, CBX-6, decided). Not the
      // group (0.40, kk run 79): with first-letter groups one typed letter matched its
      // whole group. Each option folded once (`searchRanked`).
      ranked = searchRanked(options, query, (o) => [o.label, o.sublabel], { locale })
        .sort((a, b) => a.rank - b.rank)
        .map((x) => x.row);
    }
    if (!ranked.some((o) => o.group)) return ranked;
    // Keep each group contiguous so the headings below appear once instead of
    // re-appearing every time the ranking interleaves two groups — while preserving
    // "best match first": a Map keeps insertion order, so groups come out ordered by
    // their best-ranked member and members keep their rank order inside the group.
    const blocks = new Map<string, ComboOption<V>[]>();
    for (const o of ranked) {
      const key = o.group ?? "";
      if (!blocks.has(key)) blocks.set(key, []);
      blocks.get(key)!.push(o);
    }
    return [...blocks.values()].flat();
  }, [options, query, locale]);

  // The create row (`onCreate`), on the query as typed — not lowercased: it becomes a
  // name. Compared against EVERY option, not `matches`: an exact hit anywhere is a
  // record that exists, disabled or not. Restated from `text` rather than derived from
  // `typedQuery`: this value is handed to the caller's `onCreate`, and the React
  // Compiler cannot then keep `matches` memoised on anything it was derived from.
  const createQuery = isPhone
    ? sheetQuery.trim()
    : text !== null && text !== (selected?.label ?? "")
      ? text.trim()
      : "";
  const showCreate = offersCreate(
    onCreate,
    createQuery,
    options.map((o) => o.label),
    createEmptyLabel,
    locale,
  );
  const createText = createQuery ? labels.create(createQuery) : createEmptyLabel;
  // Every row the keyboard can land on: the options, then the create row — passed over
  // like a disabled option while a write lock holds it.
  const rows: readonly { disabled?: boolean }[] = showCreate ? [...matches, { disabled: createLocked }] : matches;
  const createIndex = matches.length;

  const close = () => {
    setOpen(false);
    setActive(-1);
    setSheetQuery("");
  };
  // Whether a list shows, the row the keyboard is on — in the anchored list or the phone
  // sheet, whose search box takes the same keys (INP-6) — and the live status, as
  // Combobox has them. A disabled row is never the keyboard's, even if the list changed
  // under it.
  const { showing, expanded, activeOption, statusRegion } = useTypedListStatus({
    isPhone,
    open,
    inert,
    rowCount: matches.length,
    extraRow: showCreate,
    query,
    active: isOptionEnabled(rows[active]) ? active : -1,
    optionId,
    labels,
  });
  // A layer while the list SHOWS, and Escape puts the label back.
  useDismissLayer(showing, () => {
    setText(null);
    close();
  });
  const take = (o: ComboOption<V>) => {
    // A `disabled` option is listed, never taken — by any path; nor is anything while
    // the field is locked.
    if (o.disabled || locked) return;
    if (o.value !== value) onChange(o.value);
    backToField();
    setText(null);
    close();
  };
  /** Turn loose text into a decision: empty clears, an exact label match that names
   *  ONE entity commits, anything else reverts to the selected label.
   *
   *  Unique by VALUE, not by row. An option may deliberately appear twice — Keksdose
   *  repeats recently-used categories in a "Recent" group at the top (live #203) — and
   *  counting rows made every such option uncommittable: two hits, so nothing fired and
   *  the field reverted to whatever was selected before. Typing a category you had just
   *  used, then tabbing away, silently discarded it, and the more categories you used
   *  the more of them stopped working. Two rows naming the same id are not an ambiguity;
   *  two ids sharing a label are. */
  const create = () => {
    if (!onCreate || locked || createLocked) return;
    onCreate(createQuery);
    backToField();
    setText(null);
    close();
  };
  // The ONE option a name typed out in full names, else null. A disabled option's label
  // is not a hit — typing it is not a way round `disabled` — and a label is typed out in
  // full as the list matches it, so "cafe" names Café (DUP-5).
  const exactHit = (q: string): ComboOption<V> | null => {
    const hits = options.filter((o) => !o.disabled && sameName(o.label, q, locale));
    return new Set(hits.map((h) => h.value)).size === 1 ? hits[0] : null;
  };
  const reconcile = () => {
    // Locked, loose text is dropped rather than judged: nothing reaches `onChange`.
    if (text !== null && !locked) {
      const q = text.trim();
      if (!q) {
        if (value != null) onChange(clearValue);
      } else {
        // Anything but a hit reverts, like any other non-answer.
        const hit = exactHit(q);
        if (hit && hit.value !== value) onChange(hit.value);
      }
    }
    setText(null);
    close();
  };
  // The phone sheet's way out — the X, Escape, Back — keeps the value and judges nothing.
  // Not `reconcile`: on a phone `text` is never typed in (the sheet's own box is), so it
  // only holds what the field showed at focus, and that is "" for a value whose option
  // has not loaded yet — judged, it read as "the user emptied the field" and the X
  // cleared the answer (0.52 code review, inline-entity-combobox.tsx).
  const dismissSheet = () => {
    backToField();
    setText(null);
    close();
  };

  /** The list's keys — in the field and, on a phone, in the sheet's search box (INP-6).
   *  Disabled rows are passed over; Up from "nothing highlighted" lands on the first
   *  takeable row, as it always landed on row 0. The create row is the last row the
   *  arrows reach. */
  const listKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => stepEnabled(rows, i, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i < 0 ? stepEnabled(rows, -1, 1) : stepEnabled(rows, i, -1)));
    } else if (e.key === "Enter") {
      // An IME's Enter takes nothing, and judges no loose text (BUG-9).
      if (isImeEnter(e)) return;
      if (open && isOptionEnabled(rows[active])) {
        e.preventDefault();
        if (active === createIndex && showCreate) create();
        else take(matches[active]);
      } else if (isPhone) {
        // The sheet's search box: its QUERY is what was typed, and a name typed out in
        // full is taken, as the desktop field takes it. Anything else leaves the sheet
        // and its search as they are — the panel pickers' sheet does the same. This was
        // `reconcile`, which judged the field's text from before the sheet opened and
        // closed: the search was thrown away and "Groceries" typed out was not taken
        // (0.52 code review, inline-entity-combobox.tsx).
        const hit = exactHit(sheetQuery.trim());
        if (hit) {
          e.preventDefault();
          take(hit);
        }
      } else {
        reconcile();
      }
    }
  };

  // An option row's inside, one for both shells, as the panel pickers and Autocomplete draw
  // it: the icon, the label, and the sublabel as a second line. The anchored list drew no
  // icon and its sublabel after the label; the sheet drew the label alone — and a disabled
  // row's reason goes in `sublabel`, because a phone cannot hover (refactor audit
  // 2026-12-08, CBX-5: keksdose's category symbols, live #290, and its transfer leg's
  // dimmed partner account). The icon is decoration: the label names the row. Both lines
  // wrap from Large up (text size §10.17).
  const optionInside = (o: ComboOption<V>) => (
    <>
      {o.icon != null && (
        <span aria-hidden className="flex shrink-0 items-center">
          {o.icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate-until-large">{o.label}</span>
        {o.sublabel && <span className="block truncate-until-large text-xs text-placeholder">{o.sublabel}</span>}
      </span>
    </>
  );

  /** An option's row, in either shell (`TypedOptionRow`): the chosen one in medium weight,
   *  a disabled one dimmed and passed over, its inside as `optionInside` draws it. */
  const optionRow = (sheet: boolean, o: ComboOption<V>, i: number) => (
    <TypedOptionRow
      id={optionId(i)}
      sheet={sheet}
      chosen={o.value === value}
      active={i === active}
      disabled={o.disabled}
      grouped={Boolean(o.group)}
      onTake={() => take(o)}
      onHover={() => setActive(i)}
      className={cn(!sheet && "flex items-center gap-2", o.value === value && "font-medium")}
    >
      {optionInside(o)}
    </TypedOptionRow>
  );

  /** The rows in their runs, each group a `role="group"` its heading names (INP-8), for
   *  the sheet or the anchored list — a group heading at each boundary rather than the
   *  group on every row (feedback #136). `matches` is group-contiguous, so comparing with
   *  the row above is enough. An option may deliberately appear in two groups (see
   *  `reconcile`): a value is a row's key within its group. */
  const groupedRows = (sheet: boolean) => (
    <GroupedOptions
      runs={groupRuns(matches, (o) => o.group)}
      listboxId={listboxId}
      rowKey={(o) => String(o.value)}
      row={(o, i) => optionRow(sheet, o, i)}
      headingClassName={(run) => (sheet ? SHEET_HEADING_CLASS : anchoredHeadingClass(run))}
    />
  );

  // The create row: last, an action at the foot of the list, not one more record (see
  // `onCreate`). Its words after the twins' one "+": what it makes and — while a write lock
  // holds it — the lock's reason as a second line. Both lines wrap from Large up (text size
  // §10.17, round 0.34 T1): the words hold what the reader typed, which an ellipsis would cut.
  const createRowFor = (sheet: boolean) =>
    showCreate && (
      <TypedCreateRow
        id={optionId(createIndex)}
        sheet={sheet}
        active={active === createIndex}
        disabled={createLocked}
        onTake={create}
        onHover={() => setActive(createIndex)}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate-until-large">{createText}</span>
          {createLocked && (
            <span className="block truncate-until-large text-xs font-normal text-placeholder">{createReason}</span>
          )}
        </span>
      </TypedCreateRow>
    );

  return (
    // The twins' one field (`TypedFieldFrame`) — see Combobox.
    <TypedFieldFrame
      core={core}
      rest={rest}
      className={className}
      label={label}
      hintPassed={"hint" in props}
      hintParts={hintParts}
      field={field}
      lockDisplay={disabledReasonDisplay}
      disabled={disabled}
      value={shown}
      placeholder={placeholder}
      ariaLabel={ariaLabel}
      ariaRequired={ariaRequired}
      focusOnMount={autoFocus}
      expanded={expanded}
      activeOption={activeOption}
      statusRegion={statusRegion}
      onFocus={(e) => {
        // The core's rule (`focusOpens`): not a back/forward button's focus (live #309
        // rework), not on a locked field, which takes focus to say why, and not the
        // tour's quiet focus (§11.8), whose list would cover its card (0.50.1).
        //
        // Nor does a quiet focus freeze the text: it is the kit moving the focus
        // ahead of a value change of its own, and a text held at the label shown
        // now outlives that change. FieldSuggestion's Clear focuses the field and
        // then empties it (0.66, INP-2); with the old label held, the field kept
        // showing it and the blur committed it again, so Clear did not clear
        // (keksdose's full check on 0.66, 0.66.1).
        if (!core.focusOpens(e)) return;
        // No loose text on focus either (refactor audit 2026-12-08, CBX-1): only
        // typing starts it (`onChange`), so the blur, Tab and Escape judge typed
        // text alone. Held at the label shown, a value whose option is not listed
        // (keksdose: an archived category) held "", and a Tab through the field
        // read that as "emptied" and cleared the answer.
        e.currentTarget.select();
        core.openList();
      }}
      // A click on the field already focused fires no `focus`: after the tour's quiet
      // focus, and after a pick by mouse or an Escape, both of which leave the focus
      // here (the rows suppress `mousedown`). The core's rule: a click opens a closed
      // list, and an open one stays as it is (refactor audit 2026-12-08, CBX-2).
      onClick={() => {
        core.clickOpens();
      }}
      onBlur={() => {
        // On a phone the blur is the SHEET taking focus, not the user leaving the
        // field — reconciling there would close the sheet the instant it opened.
        if (!isPhone) reconcile();
      }}
      onChange={(e) => {
        if (locked) return;
        setText(e.target.value);
        setOpen(true);
        setActive(-1);
      }}
      onKeyDown={(e) => {
        if (locked) return lockedKeyDown(e);
        listKeyDown(e);
        if (e.key === "Escape") {
          // A showing list takes the key and stops it — see the twin in
          // {@link Combobox} (round 0.34 BUG-1).
          if (showing && takeEscape(e)) return;
          // With no list, putting loose text back is this field's own undo step,
          // and the step is all the key does: claimed, so the dialog around the
          // field stays — it closed with the form in it (refactor audit
          // 2026-10-30, INP-5; ChipInput's draft is the rule). With nothing to
          // undo the key goes on, as before.
          if (text !== null && text !== (selected?.label ?? "")) claimEscape(e);
          setText(null);
          close();
        } else if (e.key === "Tab") {
          // Focus is in THIS input and stays there, so the browser's own Tab is
          // left alone; all that is needed is that the list stop covering what
          // the user is tabbing to. `reconcile` rather than `close`, because
          // leaving the field is exactly when loose text has to be judged.
          reconcile();
        }
        // Home/End stay with the caret — see the note in {@link Combobox}: this
        // field is editable, and its text is what `reconcile` judges.
      }}
      clear={
        showClear
          ? {
              label: labels.clear,
              onClear: () => {
                setText(null);
                close();
                if (!locked) onChange(clearValue);
              },
            }
          : undefined
      }
    >
      {isPhone && (
        <TypedSheet
          core={core}
          // Closing without choosing keeps the value — see `dismissSheet`.
          onClose={dismissSheet}
          title={sheetTitle ?? label}
          query={sheetQuery}
          onQueryChange={(v) => {
            setSheetQuery(v);
            setActive(-1);
          }}
          searchPlaceholder={searchPlaceholder ?? placeholder ?? labels.search}
          closeLabel={closeLabel}
          onSearchKeyDown={listKeyDown}
          activeId={activeOption}
          // With a create row the list is not empty, it is offering to fill itself.
          empty={matches.length === 0 && !showCreate ? labels.noResults : null}
          statusRegion={statusRegion}
        >
          {groupedRows(true)}
          {createRowFor(true)}
        </TypedSheet>
      )}
      {showing && (
        <SuggestionList id={listboxId} anchorRef={fieldRef} panelRef={panelRef}>
          {groupedRows(false)}
          {createRowFor(false)}
        </SuggestionList>
      )}
    </TypedFieldFrame>
  );
}
