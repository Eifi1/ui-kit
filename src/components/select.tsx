import { useId, useLayoutEffect, useMemo, useRef } from "react";
import type { ChangeEvent, KeyboardEvent, MouseEvent, ReactNode, Ref, SelectHTMLAttributes } from "react";
import { cn } from "../lib/cn";
import { mergeRefs } from "../lib/refs";
import type { CommitScope } from "./write-lock";
import {
  EndHintRow,
  FIELD_BOX,
  LockFrame,
  mergeDescribedBy,
  type DisabledReasonDisplay,
  type FieldHelpProps,
  useFieldError,
  useFieldHint,
  useLockReason,
} from "./field-parts";
import {
  FIELD_BASE,
  FIELD_FLOATING_PAD,
  FIELD_INVALID,
  FieldChevron,
  FieldGroup,
  FloatingField,
  SELECT_MENU_DRESS,
  SELECT_SM,
  fieldBelow,
  keepsBelowBox,
} from "./field-base";

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size">, FieldHelpProps {
  label?: ReactNode;
  /** See {@link Input}'s `invalid`. */
  invalid?: boolean;
  /** See {@link Input}'s `error`. */
  error?: ReactNode;
  /** A {@link FieldHint} for the label line — see {@link FloatingField}. Plain
   *  TEXT (a string or a number) is a caption instead, and goes UNDER the field
   *  like every other field's hint, attached through `aria-describedby`: the label
   *  line is 11px of strip shared with the label, and a sentence placed there was
   *  set in the value's type on top of both the label and the value. On an
   *  UNLABELLED Select (no label line) a FieldHint sits at the field's end edge,
   *  outside the box. Since 0.34 a FieldHint is the caption at Large and on a touch
   *  screen, as on Input (`useInlineHint`); a `HelpPopover` stays a "?". Beside a
   *  `help` (0.36) the hint is the caption at every size: the help's "?" is the only one. */
  hint?: ReactNode;
  /**
   * `"sm"`: a 28px, 12px-type select for a toolbar or a table header, where the
   * 36px field stands a head taller than the buttons beside it. `"md"` (default)
   * is the field every form uses. Unlabelled selects only — a floating label needs
   * the tall box to float in, so a labelled Select ignores `"sm"`.
   *
   * A NUMBER is still the native attribute (the rows of a list box) and is passed
   * straight through, so the one HTML meaning of `size` keeps working. Above 1 (as
   * with `multiple`) the browser draws a list box, and the Select drops its chevron
   * and the end padding reserved for it.
   */
  size?: "sm" | "md" | number;
  /** Classes for the `<select>` itself. `className` styles the WRAPPER — the box
   *  the chevron is positioned against — so it could set a width and nothing
   *  else; this is the way to the element. See {@link Input}'s `inputClassName`. */
  selectClassName?: string;
  /**
   * Why the choice cannot be changed — {@link Button}'s `disabledReason`, for a select
   * that SAVES on change (a role picker in a members table, a status in a row). keksdose
   * K3: those sat inside a hand-rolled `SaveGuard` that forced a native `disabled`, which
   * took the field out of the tab order so the reason never reached a keyboard.
   *
   * With a reason the select is `aria-disabled` instead — still focusable, still showing
   * its value — its list does not open (pointer and keys are swallowed, Tab and Escape
   * excepted), `onChange` is never called, and the reason is a line under the field at
   * Large and on a touch screen, else in the kit {@link Tooltip} (`disabledReasonDisplay`),
   * and on `aria-describedby`. It wears the settled look of a disabled field and drops
   * its chevron, as a disabled Select does (dev#474). It wins over `disabled`.
   *
   * Use it CONTROLLED (`value` + `onChange`): React puts a controlled value back after
   * the swallowed change. A touch platform's own picker may still open; nothing it picks
   * is kept or reported.
   */
  disabledReason?: ReactNode;
  /**
   * Where the reason shows — {@link Button}'s `disabledReasonDisplay`: by default a line
   * under the field at Large and on a touch screen, the tooltip otherwise (§4 "No fact
   * only in a tooltip"; DUP-3, refactor audit 2026-10).
   */
  disabledReasonDisplay?: DisabledReasonDisplay;
  /**
   * This select COMMITS — choosing saves. Under a locked {@link WriteLockProvider} it is
   * locked the `disabledReason` way with the lock's reason (which wins over its own).
   * No provider, or an unlocked one: no effect. Button's `commit`, for keksdose K3; a
   * {@link CommitScope} since 0.33.
   */
  commit?: CommitScope;
  /**
   * Show the chosen option's GROUP in the closed field too (0.73.1): "Speed · Mean in mm/s"
   * for the `<option>` "Mean in mm/s" under `<optgroup label="Speed">`. For a list whose
   * options repeat across its groups ("Mean", "Maximum" under every quantity), where the
   * closed field alone could not say which one is chosen. The open list is the browser's
   * own and stays as it is: a heading per group, the options without it.
   *
   * The two are joined with " · ", the kit's separator for the parts of one name, which
   * reads the same in every language; the words are the caller's `label`s. An option in no
   * group shows alone. The joined text is drawn over the select, whose own text turns
   * transparent beneath it and is still what assistive tech reads (the drawn copy is
   * `aria-hidden`), and it ends in an ellipsis where the field is too narrow. Under forced
   * colours the select's own text shows instead, without the group.
   *
   * Read from the DOM after each render and each change, so the options may come from
   * components of the caller's. A value set from outside WITHOUT a render (a form's reset,
   * `select.value = …`) shows from the next one. Not with a list box (`multiple`, a `size`
   * above 1), which shows its rows' groups already. A {@link SelectWidthFloor} sizing the
   * field takes the joined texts.
   */
  groupInValue?: boolean;
  /** The `<select>`. A React 19 ref prop since 0.34 — see {@link InputProps.ref}. */
  ref?: Ref<HTMLSelectElement>;
}

/** Between a group and its option in `groupInValue`'s closed field. */
const GROUP_VALUE_SEPARATOR = " · ";

/** `groupInValue`'s text: the selected option's group, the separator and the option's
 *  label; the option alone outside a group; nothing with no option selected. */
function groupedValueText(select: HTMLSelectElement): string {
  const option = select.options[select.selectedIndex];
  if (!option) return "";
  const group = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label.trim() : "";
  return group ? `${group}${GROUP_VALUE_SEPARATOR}${option.label}` : option.label;
}

/**
 * `groupInValue`'s select: its own text transparent under the drawn value — the disabled
 * look's too. The options and group headings get the colours they inherited from it back,
 * for a browser that draws the open list in the page's colours (Chromium and Firefox on
 * Windows and Linux): transparent, the list was empty. A disabled option is muted
 * explicitly, as the inherited colour would cover a browser's own grey.
 */
const GROUP_VALUE_SELECT =
  "text-transparent disabled:text-transparent [&_optgroup]:text-primary [&_option]:text-primary [&_option:disabled]:text-muted";

/**
 * `groupInValue`'s drawn value, over the select in its own box: the select's padding and
 * type (the classes are the select's, given in the same order), none of its paint, a line
 * centred as the select centres its own. Hidden under forced colours, where the browser
 * paints the select's text whatever its colour, and the two would stand on top of each
 * other.
 */
const GROUP_VALUE_OVERLAY =
  "pointer-events-none absolute inset-0 flex items-center border-transparent bg-transparent shadow-none ring-0 forced-colors:hidden";

/** Keys a locked select still answers: leaving it, and dismissing its tooltip. Every
 *  other key would open the list or step the value. */
const LOCKED_SELECT_KEYS = new Set(["Tab", "Escape", "Shift"]);

/** FIELD_BASE's `disabled:` look, for a select that is locked without being `disabled`
 *  (the `:disabled` variants cannot match it). */
const FIELD_LOCKED = "cursor-not-allowed bg-surface-2 text-muted";

export function Select(props: SelectProps) {
  const {
    ref,
    className,
    label,
    id,
    children,
    invalid,
    error,
    hint: hintProp,
    help,
    size,
    selectClassName,
    disabledReason,
    disabledReasonDisplay,
    commit,
    groupInValue,
    onMouseDown,
    onKeyDown,
    onChange,
    ...rest
  } = props;
  // See Input's `reserve`.
  const reserve = keepsBelowBox(props);
  const generated = useId();
  const lock = useLockReason(commit, disabledReason);
  const locked = lock.locked;
  // Only a number reaches the DOM; the two words are this component's own.
  const nativeSize = typeof size === "number" ? size : undefined;
  // A numeric size above 1 (or `multiple`) makes the browser draw a LIST BOX — all
  // the rows in the field, no menu to drop. The dropdown dress did not fit it: the
  // chevron was centred on a box several rows tall, sat on top of the rows' text
  // at the end edge, and `pe-9` clipped every option nine units early. A list box
  // gets the plain field instead — its own native scroll, no chevron, even padding.
  const listBox = (nativeSize !== undefined && nativeSize > 1) || Boolean(rest.multiple);
  const small = size === "sm" && label === undefined;
  const fieldId = id ?? generated;
  // Text is a caption under the field; a FieldHint rides the label line — and at Large
  // and on a touch screen is its words, a caption like any text (§4; a HelpPopover stays
  // on the label line, §10.23). See `hint` above. Through useFieldHint since 0.34, not a
  // copy of its rule (DUP-2, refactor audit 2026-10).
  const hintParts = useFieldHint(hintProp, rest["aria-describedby"], { help, name: label ?? rest["aria-label"] });
  const hint = hintParts.labelHint;
  const { isInvalid, describedBy, errorEl } = useFieldError(
    error,
    invalid,
    // The caption goes in BEFORE the error — the standing advice first, the news
    // second, the order useFieldError keeps for a caller's own description. A lock's
    // reason sits between the two.
    mergeDescribedBy(hintParts.describedBy, locked && lock.reasonId),
    rest["aria-invalid"],
  );
  const below = fieldBelow(hintParts, null, errorEl);
  // Custom chevron (native arrow hidden via appearance-none) so it sits a touch
  // in from the end border and matches both themes — feedback #223. A DISABLED
  // select has no menu to drop, so it drops the chevron too: the arrow is the one
  // thing on the control that promises a choice (Keksdose dev#474, where the
  // account type became read-only and still looked exactly like a picker). A locked
  // one has no menu either.
  const chevron =
    rest.disabled || listBox || locked ? null : <FieldChevron className={small ? "end-1.5 size-3.5" : undefined} />;
  // `pe-9` is the room the chevron takes; a list box has none to make room for.
  //
  // A list box's height is `size` rows plus its padding, but its rows are clipped at
  // the PADDING edge, not the content edge — so FIELD_BASE's `pb-2` showed the next
  // row through the bottom padding: `size={4}` drew four and a half. The vertical room
  // moves onto the rows instead (option padding counts toward the row height the
  // browser sizes the box by), and the box keeps no bottom padding: exactly `size`
  // whole rows, at any width.
  const dress = listBox ? "overflow-y-auto [&_option]:py-1" : SELECT_MENU_DRESS;
  // `groupInValue`: the select's text, drawn again with the option's group in front.
  const withGroup = Boolean(groupInValue) && !listBox;
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const setSelect = useMemo(() => mergeRefs(selectRef, ref), [ref]);
  // After every render: a controlled value, new options, a new group label.
  useLayoutEffect(() => {
    if (withGroup && selectRef.current && valueRef.current) {
      valueRef.current.textContent = groupedValueText(selectRef.current);
    }
  });
  // After a change: an uncontrolled select does not render again. A microtask, so a
  // controlled select that refused the change is read once React has put its value back.
  const changed = (e: ChangeEvent<HTMLSelectElement>) => {
    const select = e.currentTarget;
    queueMicrotask(() => {
      if (valueRef.current) valueRef.current.textContent = groupedValueText(select);
    });
    onChange?.(e);
  };
  // Locked: focusable, but nothing opens the list or moves the value, and nothing is
  // reported. The no-op `onChange` keeps a controlled select's value where React put
  // it (and keeps React from warning about a `value` with no handler).
  const interaction = locked
    ? {
        disabled: undefined,
        "aria-disabled": true as const,
        onMouseDown: (e: MouseEvent<HTMLSelectElement>) => e.preventDefault(),
        onKeyDown: (e: KeyboardEvent<HTMLSelectElement>) => {
          if (!LOCKED_SELECT_KEYS.has(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault();
        },
        onChange: () => {},
      }
    : { onMouseDown, onKeyDown, onChange: withGroup ? changed : onChange };
  // A field a lock can reach sits in the reason's frame (LockFrame), its outermost box
  // locked or not — so `className` (a width, a grid cell) is the frame's whenever there is
  // one, and a lock does not move it (refactor audit 2026-12-08, FLD-2). `block` so a
  // full-width field stays full width inside it.
  const boxClass = lock.framed ? undefined : className;
  // The drawn value (`groupInValue`) in the select's own classes — `labelled` adds the
  // floating label's strip — and colour: muted when the select is disabled (its `peer`) or
  // locked.
  const groupedValue = (labelled: boolean) =>
    withGroup ? (
      <span
        aria-hidden
        className={cn(
          FIELD_BASE,
          labelled && FIELD_FLOATING_PAD,
          dress,
          small && SELECT_SM,
          selectClassName,
          GROUP_VALUE_OVERLAY,
          locked ? "text-muted" : "peer-disabled:text-muted",
        )}
      >
        {/* One line at every size, cut with an ellipsis: a select cannot wrap, its own text
            is cut by its box at Large as at Normal, and this copy of it stands in that box.
            The list it opens shows the option whole, under its group's heading. A decided
            exception to group 4's "nothing cut at Large" (truncate-large-034.test.tsx). */}
        <span
          ref={valueRef}
          data-select-value=""
          data-truncate-ok=""
          className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
        />
      </span>
    ) : null;
  const withReason = (box: ReactNode) => (
    <LockFrame lock={lock} display={disabledReasonDisplay} className={className}>
      {box}
    </LockFrame>
  );
  if (label === undefined) {
    const select = (
      <select
        ref={setSelect}
        // `id` is destructured out of the props to feed `fieldId`, and this branch
        // never put it back — so an UNLABELLED Select swallowed it and the
        // consumer's own `<label for="…">` pointed at nothing. The control stayed
        // in the tab order with no accessible name at all: reachable, and silent
        // when it was reached. Input and Textarea both forward it here; this is
        // the third one doing the same thing.
        id={id}
        size={nativeSize}
        {...rest}
        {...interaction}
        // OR-ed with the spread for the reason spelled out on Input's copy: this
        // branch wrote `invalid || undefined`, so passing `aria-invalid` by hand
        // to a Select — which is what a caller does when the validity is
        // `"grammar"` or `"spelling"`, or when the paint is not wanted — had the
        // attribute silently dropped. Input has never done that.
        aria-invalid={isInvalid || rest["aria-invalid"] || undefined}
        aria-describedby={describedBy}
        className={cn(
          FIELD_BASE,
          dress,
          listBox && "py-0",
          small && SELECT_SM,
          locked && FIELD_LOCKED,
          selectClassName,
          isInvalid && FIELD_INVALID,
          withGroup && ["peer", GROUP_VALUE_SELECT],
        )}
      >
        {children}
      </select>
    );
    // A FieldHint with no label line to ride (0.15.5 P8): an unlabelled Select — named
    // by `aria-label` or a `<label>` of the caller's — dropped a non-text `hint`
    // without a trace, so the "?" a caller passed never rendered and a test looking
    // for its button found none. It goes at the end of the field instead, outside the
    // box, as the label line's own hint goes at the end of the label: EndHintRow, which
    // this branch wrote out again (refactor audit 2026-12-08, FLD-5). `className` is the
    // row's with a "?", the field's without.
    return (
      <FieldGroup below={below} reserve={reserve}>
        {withReason(
          <EndHintRow hint={hint} className={boxClass}>
            <div className={cn(FIELD_BOX, hint === undefined && boxClass)}>
              {select}
              {groupedValue(false)}
              {chevron}
            </div>
          </EndHintRow>,
        )}
      </FieldGroup>
    );
  }
  return (
    <FieldGroup below={below} reserve={reserve}>
      {withReason(
        <FloatingField className={boxClass} htmlFor={fieldId} label={label} staticLabel hint={hint}>
          <select
            ref={setSelect}
            id={fieldId}
            size={nativeSize}
            {...rest}
            {...interaction}
            aria-invalid={isInvalid || rest["aria-invalid"] || undefined}
            aria-describedby={describedBy}
            className={cn(
              FIELD_BASE,
              // The floated label takes the top strip of a list box too, so its first
              // row starts under the label rather than behind it. No bottom padding — see
              // `dress`.
              // At Large the label stands above the field (§10.17): no strip.
              listBox ? "pt-5 pb-0 large:pt-2" : FIELD_FLOATING_PAD,
              "peer",
              dress,
              locked && FIELD_LOCKED,
              selectClassName,
              isInvalid && FIELD_INVALID,
              withGroup && GROUP_VALUE_SELECT,
            )}
          >
            {children}
          </select>
          {groupedValue(true)}
          {chevron}
        </FloatingField>,
      )}
    </FieldGroup>
  );
}
