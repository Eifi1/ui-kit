import { useCallback, useId } from "react";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { X } from "lucide-react";
import { cn } from "../lib/cn";
import { FieldChevron, FIELD_TRIGGER, FIELD_FLOATING_PAD, FIELD_INVALID } from "./field-base";
import {
  assignRef,
  EndHintRow,
  FIELD_BOX,
  FieldCaption,
  FieldLabel,
  LABEL_IN_ROW,
  LockFrame,
  mergeDescribedBy,
  StaticLabelRow,
  useFieldError,
  useFieldHint,
  useLockReason,
  type DisabledReasonDisplay,
  type FieldHelpProps,
} from "./field-parts";
import { ComboboxPanel, endHintRowProps, offersCreate, type ComboboxCore, type ComboOption } from "./combobox-core";
import { DEFAULT_COMBOBOX_LABELS, DEFAULT_COMMON_LABELS, useKitLabels, useKitLocale } from "../i18n/kit-labels";
import { useCommitReason, type CommitScope } from "./write-lock";

/**
 * The props {@link EntityCombobox} and {@link MultiEntityCombobox} share and hand on whole:
 * the field's chrome, its lock, its labels and its create row. Each variant keeps its own
 * value model and the option source it feeds the core. Package-private.
 */
export interface PickerFieldProps extends Omit<ComponentPropsWithoutRef<"div">, "onChange">, FieldHelpProps {
  label?: ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  clearable?: boolean;
  clearLabel?: string;
  closeLabel?: string;
  sheetTitle?: ReactNode;
  disabled?: boolean;
  disabledReason?: ReactNode;
  commit?: CommitScope;
  disabledReasonDisplay?: DisabledReasonDisplay;
  onCreate?: (query: string) => void;
  createLabel?: (query: string) => string;
  createEmptyLabel?: string;
  createCommit?: CommitScope;
  invalid?: boolean;
  error?: ReactNode;
  hint?: ReactNode;
  loadErrorLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The trigger picker's field, written once (refactor audit 2026-12-08, CBX-7): the ref
 * merge, the lock and the inert close, the trigger's role and ARIA, ArrowUp/Down and
 * Delete/Backspace, the clear "×", the chevron, the label rows, the caption and the error,
 * and the `ComboboxPanel` with its labels. EntityCombobox and MultiEntityCombobox were two
 * copies of it, about 110 lines each, and had drifted: Multi took no `sheetTitle`, and
 * neither closed its panel when `disabled` turned on (CountrySelect does).
 *
 * The variants come in as props: what the closed trigger shows (`display`, and
 * `valueText` for its name), whether there is a value to clear and how (`onClear`), the
 * panel's `multi`, `isSelected` and `onChoose`, and what a create does after it
 * (`afterCreate`: close, or clear the query and stay to add more). Package-private.
 */
export function PickerTriggerField<V extends string | number>({
  core,
  field,
  display,
  valueText,
  hasValue,
  onClear,
  multi,
  isSelected,
  onChoose,
  afterCreate,
}: {
  core: ComboboxCore<V>;
  /** The variant's props, less its value model and its option source. */
  field: PickerFieldProps;
  /** The closed trigger's content: its first child, the value (FIELD_TRIGGER holds one
   *  line box open on it). */
  display: ReactNode;
  /** What the closed trigger shows, as words — the second half of its name. */
  valueText: string;
  hasValue: boolean;
  onClear: () => void;
  multi?: boolean;
  isSelected: (value: V) => boolean;
  /** A row was taken (the lock and `disabled` are checked here, and the row remembered). */
  onChoose: (option: ComboOption<V>) => void;
  /** After a create: close the panel (one value), or empty its search and stay (several). */
  afterCreate: "close" | "clear-query";
}) {
  const {
    label,
    placeholder,
    searchPlaceholder,
    emptyLabel,
    clearable,
    clearLabel,
    closeLabel,
    sheetTitle,
    disabled,
    disabledReason,
    disabledReasonDisplay,
    commit,
    onCreate,
    createLabel,
    createEmptyLabel,
    createCommit,
    className,
    invalid,
    error,
    hint,
    help,
    loadErrorLabel,
    ref,
    "aria-label": ariaLabel,
    // The control's own wiring, taken off `rest` so it lands on the TRIGGER rather than
    // the wrapper: `Field`'s render-prop spreads `{ id, aria-describedby, aria-invalid,
    // aria-required }`, and on the role-less wrapper div the label's `htmlFor` named
    // nothing and the hint and required state described nothing — kastlan's
    // communication-page To/Cc/Bcc and lease-tenants-step.tsx read as unnamed pickers.
    id,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    ...rest
  } = field;
  const hintParts = useFieldHint(hint, ariaDescribedBy, { help, name: label ?? ariaLabel });
  const messages = useFieldError(error, invalid, hintParts.describedBy, ariaInvalid);
  // The props are the per-instance overrides, the provider the app-wide ones; a
  // prop left `undefined` falls through to the provider rather than masking it.
  const labels = useKitLabels("combobox", DEFAULT_COMBOBOX_LABELS, {
    search: searchPlaceholder,
    noResults: emptyLabel,
    clear: clearLabel,
    create: createLabel,
  });
  const common = useKitLabels("common", DEFAULT_COMMON_LABELS);
  const { open, results, setOpen, query, triggerRef } = core;
  // The core anchors the panel to the trigger and hands focus back to it; the caller's
  // `ref` wants the same element. One callback feeds both — CountrySelect's.
  const setTrigger = useCallback(
    (el: HTMLButtonElement | null) => {
      triggerRef.current = el;
      assignRef(ref, el);
    },
    [ref, triggerRef],
  );
  // The lock: this picker's own reason, or the provider's under `commit`. The trigger
  // stays reachable and says why.
  const lock = useLockReason(commit, disabledReason);
  const inert = lock.locked || Boolean(disabled);
  // A lock arriving — or `disabled` turning on — while the list is up closes it, adjusted
  // while rendering as the core adjusts its own query, so no frame offers a pick that would
  // be thrown away. `disabled` closed nothing here until refactor audit 2026-12-08, CBX-7
  // (CountrySelect's rule; RhfCombobox passes react-hook-form's `field.disabled`).
  if (inert && open) setOpen(false);
  // The create row's own lock, for a picker whose choosing is draft and whose create
  // is the write (`createCommit`).
  const createReason = useCommitReason(createCommit, undefined);
  // One id per instance, generated here rather than in the core: `aria-controls` on
  // the trigger has to name the list while the list is still closed, so the id
  // belongs to whoever renders both ends of it.
  const listboxId = useId();
  const q = query.trim();
  // The create row's "is this name already listed" folds as the list's match does (DUP-5).
  const locale = useKitLocale();
  const showCreate = offersCreate(
    onCreate,
    q,
    results.map((o) => o.label),
    createEmptyLabel,
    locale,
  );
  const showClear = Boolean(clearable && hasValue && !inert);

  return (
    // `rest` dresses the wrapper, which has no role; the accessible NAME — and the
    // id, description, invalid and required state above — go on the trigger, which
    // has one. Spread FIRST so the trigger's ARIA and the
    // handlers that open the panel cannot be clobbered from outside.
    <div {...rest} className={cn(FIELD_BOX, className)}>
      {label !== undefined && hintParts.labelHint === undefined && <FieldLabel>{label}</FieldLabel>}
      <EndHintRow {...endHintRowProps("hint" in field, label !== undefined, hintParts.labelHint)}>
        {/* While locked the trigger sits in the reason's Tooltip — in a fragment with a
            hidden copy of the reason, Button's anatomy — `block` so a full-width field
            stays full width. */}
        <LockFrame lock={lock} display={disabledReasonDisplay}>
          <button
            ref={setTrigger}
            id={id}
            type="button"
            // A combobox, not a button. The distinction is not pedantry: this control
            // carried `aria-invalid`, which `button` does not support, so a required
            // field left empty painted a rose border and told a reader nothing at all —
            // and ESLint flagged it as exactly that (`role-supports-aria-props`). The
            // fix the audit asked for is the role that describes what this IS: a closed
            // choice that expands into the list named below. `combobox` supports
            // `aria-invalid`, so the border and the announcement finally agree.
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-haspopup="listbox"
            // The label is a floating <span>, not a <label for>, so without this the
            // trigger's accessible name is whatever value happens to be selected —
            // "Checking" with nothing saying it is the account. The label AND the
            // value, because `aria-label` replaces the content rather than adding to
            // it, and a control that announces only its name has lost the answer.
            // A caller's own name wins over the composition: two fields labelled
            // "Account" on a transfer form are the from and the to, and only the
            // caller knows which is which.
            aria-label={ariaLabel ?? (typeof label === "string" ? common.fieldValue(label, valueText) : undefined)}
            // The focusable kind of disabled while locked (Button's rule): a native
            // `disabled` would take the field out of the tab order, and the reason with it.
            disabled={lock.locked ? undefined : disabled}
            aria-disabled={lock.locked || undefined}
            aria-invalid={messages.isInvalid || undefined}
            aria-describedby={mergeDescribedBy(messages.describedBy, lock.locked && lock.reasonId)}
            aria-required={ariaRequired}
            onClick={() => !inert && setOpen((o) => !o)}
            // Down/Up opens the list from the closed trigger, per the APG. Enter and
            // Space already do it through the button's own click.
            onKeyDown={(e) => {
              if (inert) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setOpen(true);
              } else if (showClear && !open && (e.key === "Delete" || e.key === "Backspace")) {
                // The keyboard's clear: the "×" is a pointer shortcut out of the tab
                // order, so without this a cleared-by-mouse field was set-only from the
                // keyboard. The closed trigger only — CountrySelect's rule (0.23).
                e.preventDefault();
                onClear();
              }
            }}
            className={cn(
              FIELD_TRIGGER,
              "pe-9",
              label !== undefined && FIELD_FLOATING_PAD,
              inert && "cursor-not-allowed opacity-50",
              messages.isInvalid && FIELD_INVALID,
            )}
          >
            {display}
            {showClear ? (
              /* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- tabIndex -1 inside
                  the trigger <button>, so it never holds focus and a key handler here could
                  never fire; the keys go to the trigger, where Delete and Backspace clear. */
              <span
                role="button"
                tabIndex={-1}
                aria-label={labels.clear}
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                // Centred on the trigger: the size sweep measures it (FieldChevron's note).
                data-field-part="clear"
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-placeholder hover:text-secondary"
              >
                <X className="size-4" />
              </span>
            ) : (
              <FieldChevron />
            )}
          </button>
        </LockFrame>
      </EndHintRow>
      {/* With a "?" the label shares the top strip with it — after the trigger, so the
          "?" follows the control in the tab order, as on Input and Select. */}
      {label !== undefined && hintParts.labelHint !== undefined && (
        <StaticLabelRow hint={hintParts.labelHint}>
          <FieldLabel className={LABEL_IN_ROW}>{label}</FieldLabel>
        </StaticLabelRow>
      )}
      <ComboboxPanel
        core={core}
        listboxId={listboxId}
        multi={multi}
        // On a phone the panel becomes a full-screen sheet, which needs the field's
        // own label to say what it is asking for (live #200).
        sheetTitle={sheetTitle ?? label ?? placeholder}
        searchPlaceholder={labels.search}
        emptyLabel={labels.noResults}
        closeLabel={closeLabel}
        loadErrorLabel={loadErrorLabel}
        isSelected={isSelected}
        onChoose={(o) => {
          if (inert) return;
          core.rememberOption(o);
          onChoose(o);
        }}
        showCreate={showCreate}
        onCreate={() => {
          if (lock.locked) return;
          onCreate?.(q);
          if (afterCreate === "close") core.closeToTrigger();
          else core.setQuery("");
        }}
        createContent={q ? labels.create(q) : createEmptyLabel}
        createDisabledReason={createReason}
      />
      <FieldCaption parts={hintParts} />
      {messages.errorEl}
    </div>
  );
}
