import { useMemo, type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { cn } from "../lib/cn";
import { useComboboxCore, type ComboOption } from "./combobox-core";
import { DEFAULT_COMBOBOX_LABELS, useKitLabels, useKitLocale } from "../i18n/kit-labels";
import { PickerTriggerField } from "./picker-trigger-field";
import type { DisabledReasonDisplay, FieldHelpProps } from "./field-parts";
import type { CommitScope } from "./write-lock";

/** `onChange` is the kit's — "a selection was made", carrying values — rather
 *  than the div's form event, so the DOM's spelling of it is omitted. */
export interface MultiEntityComboboxProps<V extends string | number>
  extends Omit<ComponentPropsWithoutRef<"div">, "onChange">, FieldHelpProps {
  /** Selected ids. */
  value: V[];
  onChange: (value: V[]) => void;
  /** Already-loaded options (client-side filtered); also resolves selected labels. */
  options?: ComboOption<V>[];
  /** Async option source, debounced + race-safe; a rejection shows
   *  `loadErrorLabel`. When set, `options` resolves labels only. */
  loadOptions?: (query: string) => Promise<ComboOption<V>[]>;
  loading?: boolean;
  label?: ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  /** Trigger summary when 1+ selected (default: the labels as a locale-formatted
   *  list, or `combobox.selectedCount` when a label can't be resolved). */
  itemLabel?: (count: number) => string;
  /** Offer a clear "×" while anything is chosen; it emits `[]`. A pointer shortcut out
   *  of the tab order — the keyboard's way is Delete or Backspace on the CLOSED trigger,
   *  or unticking rows in the open list. Not offered while `disabled` or locked. */
  clearable?: boolean;
  clearLabel?: string;
  /** The phone sheet's close button. Its own prop rather than a reuse of
   *  `clearLabel`: "clear the selection" and "close this screen" are different
   *  actions, and on a full-screen sheet the close button is the only way out —
   *  so it is the one control here that MUST be in the reader's language. */
  closeLabel?: string;
  /** The phone sheet's heading (and, as a string, its accessible name) for a picker
   *  whose label is drawn by someone else — a `<Field label>` round it. Default: `label`,
   *  then `placeholder`. EntityCombobox's since 0.24; here since refactor audit
   *  2026-12-08, CBX-7 (inside a `<Field label>` the placeholder titled the sheet). */
  sheetTitle?: ReactNode;
  disabled?: boolean;
  /** Why the selection cannot be changed — {@link EntityCombobox}'s `disabledReason`:
   *  focusable and `aria-disabled`, no list, no clear, no `onChange`, the reason in the
   *  kit {@link Tooltip}. Wins over `disabled`. */
  disabledReason?: ReactNode;
  /** This picker COMMITS — toggling saves. Locked the `disabledReason` way under a
   *  locked {@link WriteLockProvider}. See {@link EntityCombobox}'s `commit`. */
  commit?: CommitScope;
  /** Where the reason shows — {@link Button}'s `disabledReasonDisplay`: a line under the
   *  field at Large and on a touch screen by default, the tooltip otherwise (DUP-3). */
  disabledReasonDisplay?: DisabledReasonDisplay;
  /** When set, a "create" row appears for a non-empty query with no exact match.
   *  The panel stays open (adding the new entity to `value` is the caller's job). */
  onCreate?: (query: string) => void;
  createLabel?: (query: string) => string;
  /** Offer the create row with nothing typed too, worded as this. See
   *  {@link EntityCombobox}'s `createEmptyLabel`. */
  createEmptyLabel?: string;
  /** The create row is a write while toggling is not: locked on its own under a locked
   *  {@link WriteLockProvider}. See {@link EntityCombobox}'s `createCommit`. */
  createCommit?: CommitScope;
  /** Required and unanswered — {@link FIELD_INVALID}. See {@link Input}'s `invalid`. */
  invalid?: boolean;
  /** What is wrong with the value, as {@link Input}'s `error`: rendered under the
   *  field, on the trigger's `aria-describedby`, and implies `invalid`. */
  error?: ReactNode;
  /**
   * Standing advice — the rest of the Combobox family's `hint` since 0.22, which this
   * one was left without (keksdose K4): plain TEXT is a caption under the field on the
   * trigger's `aria-describedby`, before any error; a {@link FieldHint} "?" rides the
   * label line, or with no label sits at the trigger's end edge, outside the box.
   * Passed at all — even `undefined` — the field keeps one box, so a hint coming and
   * going never rebuilds the trigger under the cursor (the 0.22 rule).
   */
  hint?: ReactNode;
  /** Narrow `options` client-side by the query. Default `true`; `false` shows them
   *  as given (a server-ranked list). */
  filter?: boolean;
  /** Offer nothing, and call no `loadOptions`, below this many characters. Default
   *  `0`, i.e. the list loads as the panel opens. */
  minChars?: number;
  /** `loadOptions` debounce. Default 150 ms. */
  debounceMs?: number;
  /** Shown when `loadOptions` rejects. Default: `combobox.loadError`. */
  loadErrorLabel?: string;
  /** The TRIGGER — the focusable `<button>` — as a React 19 ref prop, as on
   *  {@link EntityCombobox} and {@link CountrySelect} (0.24, kastlan: react-hook-form's
   *  focus-on-error focuses whatever `field.ref` is handed). Not the wrapper. */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Multi-value sibling of {@link EntityCombobox}: pick several entities by search,
 * with the same async `loadOptions`/`onCreate` support. Rows show a checkbox and
 * toggle without closing the panel; the trigger summarises the selection.
 */
export function MultiEntityCombobox<V extends string | number>(props: MultiEntityComboboxProps<V>) {
  // The value model and the option source are this picker's; the field — chrome, lock,
  // labels, panel — is PickerTriggerField's, shared with EntityCombobox (refactor audit
  // 2026-12-08, CBX-7).
  const { value, onChange, itemLabel, options, loadOptions, loading, filter, minChars, debounceMs, ...field } = props;
  const core = useComboboxCore<V>({
    options,
    loadOptions,
    loading,
    filter,
    minChars,
    debounceMs,
  });
  const { resolve } = core;
  const labels = useKitLabels("combobox", DEFAULT_COMBOBOX_LABELS);
  const valueSet = useMemo(() => new Set(value), [value]);
  // A list of NAMES, not a sentence, so the narrow conjunction: English gets
  // "Food, Rent, Travel" (no "and" squeezed into a truncating trigger), German and
  // French still get their "und"/"et" where the language insists on it, and Japanese
  // and Chinese get the ideographic comma "、". The `unit` type looked like the
  // natural fit for a summary, but in ja/zh it concatenates the names with nothing
  // between them at all.
  const locale = useKitLocale();
  const listFormat = useMemo(() => new Intl.ListFormat(locale, { type: "conjunction", style: "narrow" }), [locale]);
  const summary = (() => {
    if (value.length === 0) return field.placeholder ?? "";
    if (itemLabel) return itemLabel(value.length);
    const chosen = value.map(resolve);
    return chosen.every(Boolean) ? listFormat.format(chosen.map((o) => o!.label)) : labels.selectedCount(value.length);
  })();

  return (
    <PickerTriggerField
      core={core}
      field={field}
      multi
      display={
        <span
          className={cn(
            // Wraps from Large up, as MultiSelect's summary does (text size §10.17,
            // round 0.34 T1).
            "min-w-0 truncate-until-large",
            // Inherit FIELD_BASE's ink for a value, keep the placeholder tone
            // (`--text-placeholder`) — the same rule every field on a form row
            // follows (Keksdose dev#477).
            !value.length && "text-placeholder",
          )}
        >
          {summary}
        </span>
      }
      valueText={summary}
      hasValue={value.length > 0}
      onClear={() => onChange([])}
      isSelected={(v) => valueSet.has(v)}
      onChoose={(o) => {
        if (valueSet.has(o.value)) onChange(value.filter((v) => v !== o.value));
        else onChange([...value, o.value]);
        // Stay open — multi-select keeps adding.
      }}
      afterCreate="clear-query"
    />
  );
}
