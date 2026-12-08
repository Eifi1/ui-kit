// What the two TYPED comboboxes share — Combobox (free text) and InlineEntityCombobox
// (an option id): the core (open state, keys' row, refs, lock, the open rules), the field
// frame, the portalled suggestion list and its rows, the phone sheet, the focus-open guard
// against a mouse's back button, and the write lock's Enter. Moved out of combobox.tsx with
// the split of InlineEntityCombobox into its own module (MOD-9, refactor audit 2026-10), so
// neither imports the other. Internal: no name here is part of the package.
import { useCallback, useId, useRef, useState } from "react";
import type {
  AriaAttributes,
  ChangeEvent,
  ComponentPropsWithoutRef,
  FocusEvent,
  KeyboardEvent,
  ReactNode,
  Ref,
  RefObject,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Plus, X } from "lucide-react";
import { cn } from "../lib/cn";
import { useAnchoredPanel } from "../hooks/use-anchored-panel";
import { usePhoneLayout } from "../hooks/use-breakpoint";
import { returnFocusQuietly } from "../lib/focus-left";
import { isQuietFocus } from "../lib/quiet-focus";
import { useAnchorDir } from "./use-anchor-dir";
import { FIELD_BASE, FIELD_FLOATING_PAD, FIELD_INVALID } from "./field-base";
import { PickerSheet, SHEET_ROW_CLASS } from "./picker-sheet";
import {
  ComboboxFieldLabel,
  DISABLED_ROW_CLASS,
  endHintRowProps,
  SUGGESTION_LIST_CLASS,
  suggestionRowClass,
} from "./combobox-core";
import { useDropdown } from "./dropdown";
import {
  assignRef,
  EndHintRow,
  FIELD_BOX,
  FieldCaption,
  LABEL_IN_ROW,
  LockFrame,
  mergeDescribedBy,
  StaticLabelRow,
  useLockReason,
  type DisabledReasonDisplay,
  type FieldHintParts,
} from "./field-parts";
import type { CommitScope } from "./write-lock";

// One look for both combobox flavors — the suggestion list and its rows
// must stay pixel-identical between the free-text and the id-keyed variant (and
// `Autocomplete`, which shares them from the core).
const LIST_CLASS = SUGGESTION_LIST_CLASS;

/**
 * "This focus came from a mouse button that is not the left one" — for the two
 * fields (Combobox, InlineEntityCombobox), which open their list ON FOCUS.
 *
 * Keksdose live #309 rework: *"When clicking the mouse back button now while hovering
 * one of the selects it opens the select as long as I am holding the button down and
 * closes select after releasing."* A mouse's BACK button focuses whatever it is
 * pressed over, exactly as the left one does — the browser only reserves the
 * NAVIGATION for itself — so a field that opens on focus opened a list for a gesture
 * that means "go back", and the release then navigated out from under it. Measured on
 * his own budget: `mousePressed button=back` over the transfer form's account field
 * left `aria-expanded=true`, and the release took the whole add card with it.
 *
 * The press is recorded and read by the focus that the SAME press causes: focus is
 * mousedown's default action, dispatched inside the same task, so the flag is always
 * read before the `setTimeout` below can drop it. And it is always dropped — a press
 * that focuses nothing (the pointer was over a disabled field, the button was
 * released elsewhere) must not leave a latch that swallows the next Tab.
 *
 * Only the OPEN is suppressed, never the navigation: Back still goes back, which is
 * the whole of what the button was pressed for.
 */
export function usePrimaryPressOnly() {
  const auxPress = useRef(false);
  return {
    onMouseDown: (e: { button: number }) => {
      if (e.button === 0) return;
      auxPress.current = true;
      setTimeout(() => {
        auxPress.current = false;
      }, 0);
    },
    /** True while handling the focus a non-primary press just caused. */
    fromAuxButton: () => auxPress.current,
  };
}

/**
 * The desktop suggestion list, PORTALLED and anchored to the field.
 *
 * It used to be an `absolute` `<ul>` inside the field's own wrapper, and that is
 * Keksdose live #295: *"Category select inside the list is not readable. Some sort
 * of z indexes issue?"*. It was not z-index — a stacking context can be out-ranked,
 * but `overflow` cannot be argued with. The receipt's line table sits in a card
 * carrying `overflow-clip`, so a list opened from the last visible row was cut off
 * at the card's edge: measured at 256px tall with 150px of it painted.
 *
 * Every other panel in this package already learned this — `DropdownPanel`'s
 * `anchorRef` form, the calculator popover, the tooltip — so this reuses the same
 * hook rather than inventing a second placement. What that buys beyond the clip:
 * the list flips above the field when there is no room below, and it caps its own
 * height against the VISIBLE viewport, which on a phone means the on-screen
 * keyboard (see {@link useAnchoredPanel}).
 *
 * `panelRef` is not optional plumbing. Portalled, the list is no longer a
 * descendant of the wrapper, so {@link useDropdown}'s outside-click test answers
 * "outside" for a click on the list itself — the first option a user picked would
 * close the dropdown having picked nothing.
 */
export function SuggestionList({
  id,
  anchorRef,
  panelRef,
  children,
}: {
  /** What the field's `aria-controls` names. */
  id: string;
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const { rect, top, bottom, maxHeight, above } = useAnchoredPanel(anchorRef, true, { preferredHeight: 256 });
  const dir = useAnchorDir(anchorRef, true);
  if (!rect) return null;
  return createPortal(
    <div
      ref={panelRef}
      // A kit layer, for the tour's layer order (0.50, docs/tours-harmonization.md §11.6).
      data-kit-layer=""
      // z-50, not the old z-30: the list is a child of <body> now, so it is
      // competing with the app's own overlays rather than with its own siblings.
      className="fixed z-50"
      // Portalled out of the form's `dir`; the field's is put back. The list is
      // exactly the field's width, so `left` places it in either direction.
      dir={dir}
      // Flipped above, the list hangs from its bottom edge: it filters as the user
      // types, and a short one placed by `top` floated above the field (keksdose K1).
      style={{ ...(above ? { bottom } : { top }), left: rect.left, width: rect.width }}
    >
      <ul id={id} role="listbox" data-clips="" className={LIST_CLASS} style={{ maxHeight }}>
        {children}
      </ul>
    </div>,
    document.body,
  );
}

/** The create row's one look in both twins: a "+" (it is an action, not a record) and the
 *  brand's ink (refactor audit 2026-12-08, CBX-6, decided: Combobox's had no "+"). */
const CREATE_ROW_CLASS = "flex items-center gap-2 font-medium text-brand";

/** A row of {@link TypedOptionRow}'s, or of {@link TypedCreateRow}'s less what that one fixes. */
interface TypedRowProps {
  id: string;
  /** The phone sheet's row; else the anchored list's. */
  sheet: boolean;
  chosen: boolean;
  /** The keyboard's row. */
  active: boolean;
  disabled?: boolean;
  /** Under a group heading: the anchored row is indented beneath it, so the hierarchy is
   *  readable at a glance instead of inferred from grey trailing text. */
  grouped?: boolean;
  onTake: () => void;
  /** The anchored row under the pointer becomes the keyboard's. */
  onHover?: () => void;
  /** The twin's own classes for the row, after the shell's. */
  className?: string;
  children: ReactNode;
}

/**
 * One row of the typed twins' lists, in either shell — the twins' one row renderer
 * (refactor audit 2026-12-08, CBX-6, step 4: each twin drew four of these by hand, the
 * option and the create row in the anchored list and in the phone sheet).
 *
 * `role="option"` rides the BUTTON, not the `<li>` around it: an option may not contain a
 * separately focusable control, and the button is what a pointer presses — the shape
 * `CommandPalette` has always had. `aria-selected` is the CHOSEN row, not the highlighted
 * one: the row the keyboard is on is named by the field's (or on a phone the sheet's search
 * box's) `aria-activedescendant`, and saying "selected" for it would tell a reader that the
 * row they are passing over is already the answer. Never a tab stop: focus stays in the
 * field, or in the sheet's search box, which names the row (CBX-6, decided).
 *
 * In the anchored list a row is taken on MOUSEDOWN, prevented, so the field's blur cannot
 * close (or reconcile) the list before the selection registers — prevented on a disabled
 * row too, so pressing one leaves the field focused and open — and a hover makes it the
 * keyboard's row. In the sheet, a tap is a click. A disabled row is listed, dimmed, never
 * the keyboard's and never taken (the caller's `onTake` refuses it too). Its inside is the
 * twin's: Combobox draws a name and a badge, InlineEntityCombobox an icon, a label and a
 * sublabel.
 */
export function TypedOptionRow({
  id,
  sheet,
  chosen,
  active,
  disabled,
  grouped,
  onTake,
  onHover,
  className,
  children,
}: TypedRowProps) {
  const highlit = active && !disabled;
  return (
    <li role="presentation">
      <button
        type="button"
        id={id}
        role="option"
        aria-selected={chosen}
        aria-disabled={disabled || undefined}
        tabIndex={-1}
        onClick={sheet ? onTake : undefined}
        onMouseDown={
          sheet
            ? undefined
            : (e) => {
                e.preventDefault();
                onTake();
              }
        }
        onMouseEnter={
          sheet
            ? undefined
            : () => {
                if (!disabled) onHover?.();
              }
        }
        className={
          sheet
            ? cn(SHEET_ROW_CLASS, highlit && "bg-active", className, disabled && DISABLED_ROW_CLASS)
            : cn(suggestionRowClass(highlit), grouped && "ps-6", className, disabled && DISABLED_ROW_CLASS)
        }
      >
        {children}
      </button>
    </li>
  );
}

/**
 * The row that makes a value the list does not hold, in the twins' one look: a "+" before
 * the words, in the brand's ink — an action, never chosen (`aria-selected` false), never
 * matched by a typed name. Where it stands is the twin's: Combobox's first ("confirm what I
 * typed"), InlineEntityCombobox's last ("create a record"). Disabled while a write lock
 * holds it (`createCommit`), with the reason in its words. `children` are the words.
 */
export function TypedCreateRow({ children, ...row }: Omit<TypedRowProps, "chosen" | "grouped" | "className">) {
  return (
    <TypedOptionRow {...row} chosen={false} className={CREATE_ROW_CLASS}>
      <Plus aria-hidden className="size-4 shrink-0" />
      {children}
    </TypedOptionRow>
  );
}

/**
 * The write lock on the two TYPED fields — {@link Button}'s `disabledReason`
 * path, for an input (keksdose G2).
 *
 * `readOnly` rather than `disabled`, as everywhere the kit locks a field: still focusable,
 * so the reason in the Tooltip reaches a keyboard; refusing keys, so nothing typed can
 * become a value; and FIELD_BASE paints a `[readonly]` field in the settled grey a
 * disabled one wears. No list opens, by focus, click, chevron or arrow — and Enter is
 * swallowed, so a locked field does not submit the form around it either (Select's
 * lock, `LOCKED_SELECT_KEYS`). Every other key is left alone: the arrows and Home/End
 * still move the caret through a long value someone is trying to read.
 */
export function lockedKeyDown(e: { key: string; preventDefault: () => void }) {
  if (e.key === "Enter") e.preventDefault();
}

/**
 * The typed comboboxes' core: what Combobox and InlineEntityCombobox hold the same way
 * (refactor audit 2026-12-08, CBX-6, step 3). Each wrote it out, and the copies drifted —
 * the click that reopens (dev#549) and the focus return after the sheet's Enter (INP-3) each
 * landed in one copy. The variant keeps its value model, its rows and what Enter, Escape,
 * Tab and the blur do with them.
 *
 * It owns: the ids the field and its list share; the phone layout and the dropdown (the
 * phone sheet owns its own Back entry, live #309, and the Escape layer is the field's own);
 * the row the keyboard is on, -1 again whenever the list closes, however it closed (0.52
 * code review: a row the arrows left on "Migros" came back highlighted on "Aldi"); the
 * field's own ref, the sheet's and its search box's, and the quiet focus back to the field
 * (INP-3); the lock and what a lock arriving closes; and the two rules that open the list
 * — a focus, unless it comes from a mouse's back button (live #309 rework), lands on an
 * inert field or is the tour's quiet focus (§11.8); and a click on the field it is in,
 * which fires no focus (dev#549, CBX-2).
 */
export function useTypedCombobox({
  id,
  ref,
  commit,
  disabledReason,
  disabled,
}: {
  /** The caller's id for the input, else a generated one. */
  id?: string;
  ref?: Ref<HTMLInputElement>;
  commit?: CommitScope;
  disabledReason?: ReactNode;
  disabled?: boolean;
}) {
  const generated = useId();
  const isPhone = usePhoneLayout();
  const { open, setOpen, wrapperRef, panelRef } = useDropdown({ backCloses: !isPhone, escapeLayer: false });
  const primaryOnly = usePrimaryPressOnly();
  const [active, setActive] = useState(-1);
  if (!open && active !== -1) setActive(-1);
  // The sheet's search box, the sheet, and the field itself (the caller's `ref` gets it
  // too) — the focus a pick or a close hands back.
  const sheetInputRef = useRef<HTMLInputElement | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const setInput = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );
  // The box the portalled list hangs off — the inner wrapper, which hugs the input, not
  // the outer one (a grid item that can be taller than the field, feedback #248).
  const fieldRef = useRef<HTMLDivElement>(null);
  // Focusable, `readOnly`, refusing — see `lockedKeyDown`. A lock arriving while the list
  // is up closes it, adjusted while rendering so no frame offers a row that can no longer
  // be taken.
  const lock = useLockReason(commit, disabledReason);
  const locked = lock.locked;
  const inert = locked || Boolean(disabled);
  if (locked && open) setOpen(false);
  return {
    fieldId: id ?? generated,
    listboxId: `${generated}-listbox`,
    optionId: (index: number) => `${generated}-option-${index}`,
    isPhone,
    open,
    setOpen,
    wrapperRef,
    panelRef,
    active,
    setActive,
    sheetInputRef,
    sheetRef,
    inputRef,
    setInput,
    fieldRef,
    lock,
    locked,
    inert,
    /** The press guard for the field's `onMouseDown`. */
    onMouseDown: primaryOnly.onMouseDown,
    /** Back to the field, quietly, from the sheet or from nowhere (INP-3). */
    backToField: () => returnFocusQuietly(inputRef.current, sheetRef.current),
    /** Whether this focus opens the list (see above). */
    focusOpens: (e: FocusEvent<HTMLInputElement>) =>
      !primaryOnly.fromAuxButton() && !inert && !isQuietFocus(e.currentTarget),
    /** Opens the list on no row; on a phone the sheet's own box takes the focus, so the
     *  field behind it neither pulls up the keyboard nor scrolls the page under the dialog. */
    openList: () => {
      setOpen(true);
      setActive(-1);
      if (isPhone) sheetInputRef.current?.focus();
    },
    /** A click on the field: opens a closed list; false on an inert field. */
    clickOpens: () => {
      if (inert) return false;
      if (!open) {
        setOpen(true);
        setActive(-1);
      }
      return true;
    },
  };
}

/** What {@link useTypedCombobox} hands its twin, which the renderers below draw from. */
export type TypedCombobox = ReturnType<typeof useTypedCombobox>;

/**
 * The phone's full-screen sheet of the typed twins (live #200: a phone opens the list as a
 * sheet with its own search box, the way a native <select> does) — one for both (refactor
 * audit 2026-12-08, CBX-6, step 4). The core's refs (the sheet, its box, for the quiet
 * focus back to the field), its list's id, and the box named `labels.search` when the caller
 * gives neither placeholder: without it the box was an unnamed textbox (CBX-4). The field's
 * own keys work in the box (`onSearchKeyDown`, INP-6, as BUG-5 gave the panel pickers).
 *
 * "Nothing matched" (`empty`) is a picture for when there is nothing to do either — a create
 * row is not an empty list, it offers to fill it; the status below says it to a reader. What
 * the box's text IS, and what closing does to it, is the twin's (`query`, `onClose`).
 */
export function TypedSheet({
  core,
  onClose,
  title,
  query,
  onQueryChange,
  searchPlaceholder,
  closeLabel,
  onSearchKeyDown,
  activeId,
  empty,
  statusRegion,
  children,
}: {
  core: TypedCombobox;
  onClose: () => void;
  /** The sheet's heading and, as a string, its name: the caller's `sheetTitle`, else the
   *  field's label. */
  title: ReactNode;
  query: string;
  onQueryChange: (query: string) => void;
  /** The caller's `searchPlaceholder`, else its `placeholder`, else `combobox.search`. */
  searchPlaceholder: string;
  closeLabel?: string;
  onSearchKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  activeId: string | undefined;
  /** "No results" in words, or null while there is a row to show. */
  empty: string | null;
  statusRegion: ReactNode;
  /** The rows, in the twin's order. */
  children: ReactNode;
}) {
  const { sheetRef, sheetInputRef, open, inert, listboxId } = core;
  return (
    <PickerSheet
      ref={sheetRef}
      open={open && !inert}
      onClose={onClose}
      title={title}
      query={query}
      onQueryChange={onQueryChange}
      searchPlaceholder={searchPlaceholder}
      inputRef={sheetInputRef}
      closeLabel={closeLabel}
      onSearchKeyDown={onSearchKeyDown}
      listboxId={listboxId}
      activeId={activeId}
    >
      <ul id={listboxId} role="listbox">
        {children}
        {empty !== null && (
          <li aria-hidden className="px-4 py-3 text-sm text-muted">
            {empty}
          </li>
        )}
      </ul>
      {statusRegion}
    </PickerSheet>
  );
}

/**
 * The typed twins' field, written once (refactor audit 2026-12-08, CBX-6, step 4): the box,
 * the label, the end "?" row, the lock's frame, the `<input>` with the combobox ARIA, the
 * chevron or the clear "×", the caption, the error and, on a pointer device, the live
 * status. The twin hands in its value, its handlers and what goes after the field — the
 * phone sheet and the anchored list.
 */
export function TypedFieldFrame({
  core,
  rest,
  className,
  label,
  hintPassed,
  hintParts,
  field,
  lockDisplay,
  disabled,
  value,
  placeholder,
  ariaLabel,
  ariaRequired,
  focusOnMount,
  expanded,
  activeOption,
  statusRegion,
  onFocus,
  onClick,
  onBlur,
  onChange,
  onKeyDown,
  clear,
  children,
}: {
  core: TypedCombobox;
  /** The caller's props for the outer box — a `data-tour` anchor, a test id. */
  rest: ComponentPropsWithoutRef<"div">;
  className?: string;
  label: ReactNode;
  /** Whether the caller passed `hint` at all (`"hint" in props`): the end row keeps its
   *  box (the 0.22 rule). */
  hintPassed: boolean;
  hintParts: FieldHintParts;
  /** `useFieldError`'s answer. */
  field: { isInvalid: boolean; describedBy: string | undefined; errorEl: ReactNode };
  lockDisplay?: DisabledReasonDisplay;
  disabled?: boolean;
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  ariaRequired?: AriaAttributes["aria-required"];
  /** The caller's `autoFocus`: focus on mount, and through `onFocus` open the list — a
   *  click-the-value editor needs it (live #218). */
  focusOnMount?: boolean;
  expanded: boolean;
  activeOption: string | undefined;
  statusRegion: ReactNode;
  onFocus: (e: FocusEvent<HTMLInputElement>) => void;
  onClick: () => void;
  onBlur: () => void;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  /** The clear "×" in place of the chevron (InlineEntityCombobox's `clearable` with a
   *  value): its name and what it does. */
  clear?: { label: string; onClear: () => void };
  /** After the field: the phone sheet, the anchored list. */
  children: ReactNode;
}) {
  const { fieldId, listboxId, isPhone, lock, locked, inert, wrapperRef, fieldRef, setInput, setOpen } = core;
  const invalid = field.isInvalid;
  return (
    // `rest` dresses the outer box — a `data-tour` anchor, a test id. Not the NAME,
    // description, invalid or required state: those belong on the <input> below,
    // which is the combobox a reader meets. Spread FIRST, so the field's ARIA and the
    // handlers carrying live #309 and dev#549 cannot be replaced from outside.
    <div {...rest} ref={wrapperRef} className={cn(FIELD_BOX, className)}>
      {/* A real <label for> since lenkbank's tests met a field `getByLabelText` could
          not find: it used to be a <span>, with the text copied onto `aria-label`. The
          name a reader hears is the same words either way. With a "?" it moves into a
          row after the field, below. */}
      {label !== undefined && hintParts.labelHint === undefined && (
        <ComboboxFieldLabel htmlFor={fieldId} className={inert ? "opacity-50" : undefined}>
          {label}
        </ComboboxFieldLabel>
      )}
      <EndHintRow {...endHintRowProps(hintPassed, label !== undefined, hintParts.labelHint)}>
        {/* While locked the field sits in the reason's Tooltip — in a fragment with a hidden
            copy of the reason, Button's anatomy; `block` so a full-width field stays full
            width. */}
        <LockFrame lock={lock} display={lockDisplay}>
          {/* The chevron centers against this inner wrapper, which hugs the input. The
              outer div can be taller than the input (as a grid item it stretches to the
              row height, e.g. next to the editor's category cell with its split button),
              which used to drag a top-1/2 chevron down to the input's bottom edge
              (feedback #248). It is also what the portalled list anchors to.
              Dimmed as a whole when disabled (or locked), the way EntityCombobox dims its
              trigger. FIELD_BASE's grey alone left a disabled picker looking like a
              filled-in one beside the pickers that do dim (the label is not the input's
              `peer`, so it is dimmed by hand above). */}
          <div ref={fieldRef} className={cn("relative", inert && "cursor-not-allowed opacity-50")}>
            <input
              ref={setInput}
              id={fieldId}
              value={value}
              placeholder={placeholder}
              // The caller's name, over the <label for> above — which is what names the
              // field otherwise (dev#477: a field with neither announces only its text).
              // Just the label, never "label: value" the way a trigger button has to
              // compose it: an input already exposes its value separately.
              aria-label={ariaLabel}
              role="combobox"
              aria-expanded={expanded}
              // The list this field is the mouth of. Required by the role, and the half
              // that was missing: the field said it was expanded and never said what it
              // had expanded, so a reader had no way from the box to the options
              // (ESLint's `role-has-required-aria-props`, the audit's §a11y).
              aria-controls={listboxId}
              // Only on a pointer device: on a phone the sheet's own search box holds
              // focus and names the row, and the field behind it says nothing.
              aria-activedescendant={isPhone ? undefined : activeOption}
              aria-autocomplete="list"
              aria-invalid={invalid || undefined}
              aria-describedby={mergeDescribedBy(field.describedBy, locked && lock.reasonId)}
              aria-required={ariaRequired}
              autoComplete="off"
              // Locked: focusable, `readOnly`, `aria-disabled` — see `lockedKeyDown`.
              disabled={locked ? undefined : disabled}
              readOnly={locked || undefined}
              aria-disabled={locked || undefined}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- a documented prop the caller opts into (off by default); the field never takes focus on its own.
              autoFocus={focusOnMount}
              // `inputMode="none"` rather than readOnly: the field must not look
              // uneditable (FIELD_BASE greys a read-only field since dev#468) and must
              // still take focus — it just has no keyboard of its own, the same trick
              // the amount field uses for the numpad. The sheet carries the keyboard.
              inputMode={isPhone ? "none" : undefined}
              onMouseDown={core.onMouseDown}
              onFocus={onFocus}
              onClick={onClick}
              onBlur={onBlur}
              onChange={onChange}
              onKeyDown={onKeyDown}
              className={cn(FIELD_BASE, label !== undefined && FIELD_FLOATING_PAD, "pe-9", invalid && FIELD_INVALID)}
            />
            {clear ? (
              <button
                type="button"
                // Out of the tab order, like the clear on `EntityCombobox`: the keyboard
                // already clears this field by selecting its text and deleting, and a
                // second stop between every picker and the next field is a worse trade
                // than the one gesture it saves.
                tabIndex={-1}
                aria-label={clear.label}
                // preventDefault, exactly as the chevron does: without it the press
                // focuses the input, which on a phone opens the sheet over the field the
                // press was clearing.
                onMouseDown={(e) => e.preventDefault()}
                onClick={clear.onClear}
                // Centred on the input, as the chevron below: the size sweep measures both
                // (FieldChevron's note).
                data-field-part="clear"
                className={cn(
                  "absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-placeholder",
                  "hover:text-secondary",
                )}
              >
                <X aria-hidden className="size-4" />
              </button>
            ) : (
              <ChevronDown
                aria-hidden
                onMouseDown={(e) => {
                  // Toggle on the chevron without stealing focus from the input — and
                  // not at all on a disabled or locked field, which the input's own
                  // `disabled`/`readOnly` does not stop from here.
                  e.preventDefault();
                  if (!inert) setOpen((o) => !o);
                }}
                // Centred on the input: the size sweep measures it (FieldChevron's note).
                data-field-part="chevron"
                className={cn(
                  "absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-placeholder",
                  // The box above does the dimming; dimming here too would halve it again.
                  !inert && "cursor-pointer",
                )}
              />
            )}
          </div>
        </LockFrame>
      </EndHintRow>
      {/* The label and its "?" share the top strip — after the field in the DOM, so the
          "?" follows the control in the tab order, as it does on Input and Select. */}
      {label !== undefined && hintParts.labelHint !== undefined && (
        <StaticLabelRow hint={hintParts.labelHint}>
          <ComboboxFieldLabel htmlFor={fieldId} className={cn(LABEL_IN_ROW, inert && "opacity-50")}>
            {label}
          </ComboboxFieldLabel>
        </StaticLabelRow>
      )}
      <FieldCaption parts={hintParts} />
      {field.errorEl}
      {/* The live status — see `useTypedListStatus` for where it goes and why. On a phone
          it is in the sheet. */}
      {!isPhone && statusRegion}
      {children}
    </div>
  );
}
