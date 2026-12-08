import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { useComboboxCore, type ComboClearValue, type ComboOption } from "./combobox-core";
import type { DisabledReasonDisplay, FieldHelpProps } from "./field-parts";
import { PickerTriggerField } from "./picker-trigger-field";
import type { CommitScope } from "./write-lock";

export type { ComboClearValue, ComboOption } from "./combobox-core";

/** `onChange` is the kit's — "a selection was made", carrying values — rather
 *  than the div's form event, so the DOM's spelling of it is omitted. */
export interface EntityComboboxProps<V extends string | number, C extends ComboClearValue = null>
  extends Omit<ComponentPropsWithoutRef<"div">, "onChange">, FieldHelpProps {
  /** Selected id; `null`, `undefined` or `clearValue` when nothing is selected. */
  value: V | C | null | undefined;
  /** Selecting an option emits its value; the clear button emits `clearValue`. */
  onChange: (value: V | C) => void;
  /**
   * What the clear button emits. Default `null`. Pass `""` for a form whose schema
   * wants an empty string for "no choice" (a zod `z.string()` field), rather than
   * mapping `null` in every `onChange` — the type of `onChange` follows it, so the
   * mapping cannot be forgotten on one field and not another. The picker also reads
   * the value back as empty, so `value=""` shows the placeholder and no "×".
   * See {@link ComboClearValue} for why the choice is closed.
   */
  clearValue?: C;
  /** Already-loaded options (client-side filtered). Also used to resolve the
   *  trigger label for the current `value`. */
  options?: ComboOption<V>[];
  /** Async option source, debounced and called on open + as the query changes
   *  (at `minChars` and up). Stale responses are ignored; a rejection empties the
   *  list and says `loadErrorLabel` instead of leaving the last query's rows up. When set, `options` is used only for label
   *  resolution, not as the result list. */
  loadOptions?: (query: string) => Promise<ComboOption<V>[]>;
  /** External loading flag (OR-ed with the internal async state). */
  loading?: boolean;
  label?: ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  /** Offer a clear "×" in place of the chevron while something is chosen; it emits
   *  `clearValue`. A pointer shortcut inside the trigger, out of the tab order — the
   *  keyboard's way is Delete or Backspace on the CLOSED trigger (0.23, as
   *  {@link CountrySelect}). Not offered while `disabled` or locked. */
  clearable?: boolean;
  clearLabel?: string;
  /** The phone sheet's close button. Its own prop rather than a reuse of
   *  `clearLabel`: "clear the selection" and "close this screen" are different
   *  actions, and on a full-screen sheet the close button is the only way out —
   *  so it is the one control here that MUST be in the reader's language. */
  closeLabel?: string;
  /** The phone sheet's heading (and, as a string, its accessible name) for a picker
   *  whose label is drawn by someone else — a bound field's label; `RhfCombobox`
   *  hands its label over here (0.24). Default: `label`, then `placeholder`. */
  sheetTitle?: ReactNode;
  disabled?: boolean;
  /**
   * Why the choice cannot be changed — {@link Button}'s `disabledReason`, for a picker
   * that SAVES on change (keksdose G2: the statement's account, where picking IS the
   * write). The trigger stays focusable and `aria-disabled`, the list does not open,
   * the clear "×" is gone and `onChange` never fires; the reason is in the kit
   * {@link Tooltip} and on the trigger's `aria-describedby`. Wins over `disabled`.
   * {@link CountrySelect}'s lock, which is built on the same core.
   */
  disabledReason?: ReactNode;
  /**
   * This picker COMMITS — choosing saves. Under a locked {@link WriteLockProvider} it is
   * locked the `disabledReason` way with the lock's reason (which wins over its own).
   * A picker inside a form with its own Save stays editable under the lock: leave this
   * off there and put `commit` on the Save. No provider, or an unlocked one: no effect.
   */
  commit?: CommitScope;
  /** Where the reason shows — {@link Button}'s `disabledReasonDisplay`: a line under the
   *  field at Large and on a touch screen by default, the tooltip otherwise (DUP-3). */
  disabledReasonDisplay?: DisabledReasonDisplay;
  /** When set, a "create" row appears for a non-empty query with no exact match. */
  onCreate?: (query: string) => void;
  createLabel?: (query: string) => string;
  /**
   * Offer the create row with NOTHING typed too, worded as this — keksdose G9's
   * "Create cash account", which mints a record under a default name and so needs no
   * query. `onCreate` then receives `""`. Left out, the row needs a query, as before.
   * See {@link InlineEntityCombobox}'s `createEmptyLabel`.
   */
  createEmptyLabel?: string;
  /**
   * The create row WRITES (it mints the record on the server) while picking does not.
   * Under a locked {@link WriteLockProvider} the row stays in the list but cannot be
   * taken, with the lock's reason as its second line — the picker itself stays live.
   * keksdose dev#496: on the read-only demo choosing is draft state, minting is not.
   */
  createCommit?: CommitScope;
  /** Required and unanswered — {@link FIELD_INVALID}. See {@link Input}'s `invalid`. */
  invalid?: boolean;
  /** What is wrong with the value, as {@link Input}'s `error`: rendered under the
   *  field, on the trigger's `aria-describedby`, and implies `invalid`. */
  error?: ReactNode;
  /**
   * Standing advice — {@link Combobox}'s `hint`, so the pickers read like every other
   * field (keksdose K4): plain TEXT is a caption under the field on the trigger's
   * `aria-describedby`, before any error; a {@link FieldHint} "?" rides the label line,
   * or with no label sits at the trigger's end edge, outside the box.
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
  /**
   * The TRIGGER — the focusable `<button>` a reader meets — as a React 19 ref prop, as
   * on {@link CountrySelect}, which is built on the same core (0.24, kastlan: react-hook-
   * form's focus-on-error calls `focus()` on whatever `field.ref` is handed, and a
   * picker with no ref gave it nothing to focus). Not the wrapper: focus belongs on the
   * trigger, which is also where the panel hands it back after a pick.
   */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * An id-keyed, searchable entity picker: a field-styled trigger showing the
 * selected item's label, and a portalled dropdown of `{label, sublabel, icon}`
 * options — loaded up front via `options` or lazily via `loadOptions`. Built on
 * the shared field/anchor/dismiss/search primitives (no cmdk/Radix). For picking
 * several entities use {@link MultiEntityCombobox}.
 */
export function EntityCombobox<V extends string | number, C extends ComboClearValue = null>(
  props: EntityComboboxProps<V, C>,
) {
  // The value model and the option source are this picker's; the field — chrome, lock,
  // labels, panel — is PickerTriggerField's, shared with MultiEntityCombobox (refactor
  // audit 2026-12-08, CBX-7).
  const {
    value,
    onChange,
    clearValue = null as C,
    options,
    loadOptions,
    loading,
    filter,
    minChars,
    debounceMs,
    ...field
  } = props;
  const core = useComboboxCore<V>({
    options,
    loadOptions,
    loading,
    filter,
    minChars,
    debounceMs,
  });
  // The clear value is "nothing selected" too, whichever one the caller picked.
  const chosen: V | null = value == null || value === clearValue ? null : (value as V);
  const selectedOption = chosen == null ? null : core.resolve(chosen);
  /** What the closed control is showing — the second half of its accessible name. */
  const triggerText = selectedOption?.label ?? field.placeholder ?? "";

  return (
    <PickerTriggerField
      core={core}
      field={field}
      display={
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.icon && <span className="shrink-0">{selectedOption.icon}</span>}
          <span
            className={cn(
              // One line at Normal; from Large up the value wraps and the trigger
              // grows, as DatePicker's does (text size §10.17, round 0.34 T1).
              "truncate-until-large",
              // A chosen value is the field's VALUE, so it is set in the same ink an
              // <input>'s value is — FIELD_BASE's own text colour, inherited rather
              // than restated (Keksdose dev#477). It used to be one notch lighter
              // than the typeahead fields beside it, which is visible when a picker
              // and a text field share a form row. Nothing selected keeps the
              // placeholder tone (`--text-placeholder`), which every field here
              // agrees on.
              !selectedOption && "text-placeholder",
            )}
          >
            {triggerText}
          </span>
        </span>
      }
      valueText={triggerText}
      hasValue={chosen != null}
      onClear={() => onChange(clearValue)}
      isSelected={(v) => v === value}
      onChoose={(o) => {
        onChange(o.value);
        // Back to the trigger, not to <body>: the panel that held focus is about to
        // unmount, and a keyboard user who just answered this field should be standing
        // on it, ready to Tab to the next one.
        core.closeToTrigger();
      }}
      afterCreate="close"
    />
  );
}
