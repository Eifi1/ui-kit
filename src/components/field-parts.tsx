import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ReactNode, Ref, RefCallback } from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "../lib/cn";
import { assignRef } from "../lib/refs";
import { firstTabStop } from "../lib/focus-left";
import { hasContent } from "../lib/presence";
import { focusQuietly } from "../lib/quiet-focus";
import { plainText } from "../lib/plain-text";
import { DEFAULT_COMMON_LABELS, useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { useInlineFacts } from "../hooks/use-large-text";
import { FOCUS_RING } from "./focus-ring";
import { HelpPopover } from "./help-popover";
import { Tooltip, type TooltipSide } from "./tooltip";
import { useCommitReason, type CommitScope } from "./write-lock";
import { DEFAULT_FIELD_SUGGESTION_LABELS } from "./field-suggestion-labels";

/**
 * The pieces of a field's anatomy the kit's fields share — the static label, the hint
 * (caption or "?"), the caption and the error under a field, the label strip over a
 * bare group, the write lock on a control that saves itself, and the wiring under them
 * (`aria-describedby`, refs). Private to the package — not re-exported from the barrel,
 * except `FieldLabel`, `FLOATING_LABEL_STATIC`, `FieldHint` and (0.55) `FieldSuggestion`,
 * which the barrel names (ui.tsx did until 0.34 split it).
 *
 * One file since 0.23: until then the pickers' half (`field-anatomy.tsx`: the date and
 * month pickers, whose trigger is a button in a wrapper of their own, and the groups
 * with no field box) sat beside this one with its own copies of `isTextHint` and the
 * caption class (keksdose K4: "uniform field anatomy … today it is a patchwork").
 *
 * Nothing here imports a field module: field-base, input, select and textarea import this, and so do the combobox family,
 * the pickers and the native choice controls — the lint's no-cycle rule holds it.
 */

/* ── the wiring: descriptions and refs ─────────────────────────────────────── */

/**
 * Ids to describe a control by, merged in reading order: whatever the caller already
 * pointed at (standing advice), then the caption or description, then the error (the
 * news). Merge, never replace — see {@link useFieldError}. An empty list is `undefined`,
 * never `""`: a dangling attribute describes the control as nothing at all.
 *
 * Here since 0.34 (DUP-11, refactor audit 2026-10); `choice-parts.ts` held it, beside a
 * copy of the presence rule, for the native choice controls alone.
 */
export function mergeDescribedBy(...ids: Array<string | false | null | undefined>): string | undefined {
  const list = ids.filter(Boolean);
  return list.length ? list.join(" ") : undefined;
}

// The ref plumbing lives in ../lib/refs since round 0.35 (Tooltip needs it, and this module
// renders a Tooltip); the fields keep importing it from here.
export { assignRef, mergeRefs } from "../lib/refs";

/* ── the static label ─────────────────────────────────────────────────────── */

// The TYPE of the small static label, without any placement. Split out so the
// label and anything sharing its line (see `hint` on {@link FloatingField}) are
// laid out by one flex row instead of by two absolute offsets guessing at the
// same baseline — which is what put dev#468's "?" three pixels above the word it
// belongs to.
export const STATIC_LABEL_TYPE = "text-caption leading-tight text-muted peer-disabled:opacity-50";

/**
 * A field's label at Large and Extra large (0.33, docs/text-size-harmonization.md
 * §10.17): a static label ABOVE the field — the phone card's "label above value" (§4) —
 * not a label squeezed into the field's top strip, where a long one ended in "…". It
 * stops being absolute, so it wraps like any text (`truncate-until-large` beside it); it
 * takes the pointer, since nothing of the field lies under it any more; and the field
 * no longer reserves the strip for it (`FIELD_FLOATING_PAD`). In the first row of a box
 * that is a grid at Large ({@link LABEL_ABOVE_BOX}), wherever it sits in the DOM — a
 * floating label FOLLOWS its input, for `peer-*`. `large:` classes, so it costs no
 * render and is right on the first paint; Normal keeps the floating label.
 *
 * The placement only: a label element adds `large:block` (a `<span>` or `<label>` in
 * flow), a label ROW keeps its `flex`.
 */
export const LABEL_ABOVE_AT_LARGE =
  "large:static large:row-start-1 large:mb-1 large:max-w-none large:pointer-events-auto";

/**
 * The box a field's label is positioned in — {@link FloatingField}'s `relative` wrapper,
 * a date or month picker's root — at Large, while it holds a label above
 * ({@link LABEL_ABOVE_AT_LARGE}): one column, the label's row over the field's. The
 * field's own absolute parts in the box (a chevron, a clear ×, a reveal toggle, a
 * calculator) are placed in the second row, start and end, so their `top-1/2` and
 * `inset-y-*` still measure the FIELD and not label and field together, nor the empty
 * rest of a box its row stretched; the label's own elements carry
 * `data-field-label` and stay in the first. Only on a box with a visible label: without
 * one the second row would be empty.
 */
export const LABEL_ABOVE_BOX =
  // `content-start` (0.68.2, Kurvenschmiede's corner page): a box a row stretched taller
  // than label + field — a neighbour with a hint under it — shared the extra among its
  // rows, so the label drifted up from its field (50 px instead of 4) and the field grew.
  // Now both rows keep their height and the rest stays empty under the field, as in a Field.
  // `row-end-3` with it: an absolute part's grid area with an `auto` end runs to the box's
  // bottom edge, so in that taller box a chevron or a calculator sank below its field's
  // middle (the showcase's states grid). Lines 2 to 3 are the field's row and nothing more.
  // `:not(label)` (0.72, the size sweep's OFF-CENTRE gate, FLD-4): a field composed by hand
  // labels a <select> with a plain <label className={FLOATING_LABEL_STATIC}>, which carries no
  // `data-field-label`; it took the field's row, the field the next, and the chevron sat
  // 35–41 px under its select at Large (the showcase's "composing your own").
  "large:grid large:grid-cols-[minmax(0,1fr)] large:content-start large:[&>.absolute:not([data-field-label]):not(label)]:row-start-2 large:[&>.absolute:not([data-field-label]):not(label)]:row-end-3";

/**
 * The box a field's absolute parts hang off — a select's chevron, a clear ×, a reveal
 * toggle, a number field's calculator — when that box is also what the caller's row
 * lays out: {@link FloatingField}'s wrapper, an unlabelled field's `relative` box, a
 * date picker's or a combobox's root. Use it in place of a bare `relative` on such a box
 * in a control of your own.
 *
 * `h-fit` (0.69, keksdose's price filter): a field with no hint, error or counter is
 * not wrapped (FieldGroup renders nothing of its own), so its box IS the flex or grid
 * item, and a row's default `stretch` made it as tall as the tallest neighbour — a field
 * with a hint under it. The parts centre on the box (`top-1/2`, `inset-y-0`), so the
 * chevron of "Ebene" sat 9 px under its select's middle at Normal, while "Güte" beside
 * it, wrapped for its hint, kept its own box. With a height of its own the box is not
 * stretched; it stands at the top of the row as a wrapped field's box does, and a row
 * that aligns its items (`items-end`, `items-center`) places it as before. A caller's
 * own `h-*` still wins, being merged after it. At Large {@link LABEL_ABOVE_BOX}'s rows
 * already kept their height (0.68.2); now the box keeps its own too.
 */
export const FIELD_BOX = "relative h-fit";

// A field that always has a value (select / dropdown trigger) keeps the label
// permanently in the floated position — small, in the top strip, value below. At Large,
// a label above the field (LABEL_ABOVE_AT_LARGE).
export const FLOATING_LABEL_STATIC = cn(
  "pointer-events-none absolute start-3 top-1",
  STATIC_LABEL_TYPE,
  "max-w-[calc(100%-1.5rem)] truncate-until-large",
  LABEL_ABOVE_AT_LARGE,
  "large:block",
);

/**
 * The floating label for a custom-dropdown trigger (a `<span>`, since the trigger is a
 * button not a labelable input). Same placement as {@link FloatingField}'s static label,
 * so every labelled field lines up. Render inside a `relative` wrapper, before the trigger.
 */
export interface FieldLabelProps extends ComponentPropsWithRef<"span"> {
  children: ReactNode;
}

export function FieldLabel({ children, className, ...rest }: FieldLabelProps) {
  return (
    // `data-field-label`: a label of the box it stands in, kept in the first row at Large
    // (LABEL_ABOVE_BOX).
    <span data-field-label="" {...rest} className={cn(FLOATING_LABEL_STATIC, "z-10", className)}>
      {children}
    </span>
  );
}

/* ── hint ─────────────────────────────────────────────────────────────────── */

/**
 * The "?" that explains a field, on the field's own label line (dev#468).
 *
 * Pass it to a labelled `Select` / `Input` as `hint`. It exists as a
 * component rather than as a snippet each form repeats because the previous
 * version was exactly that snippet — an absolutely-positioned button whose
 * `top-1.5` was one guess at where an 11px label sits — and the reporter's
 * follow-up was *"question mark is not centered. Is it part of the hoc?
 * positioning problems seem quite frequently."* It was not part of the HOC. Now
 * it is, and there is one place left where the answer can be wrong.
 *
 * A `<button>` rather than a bare icon: hover alone puts the explanation out of
 * reach of a keyboard and of every touch device, and the tooltip shows on focus
 * too. The text is also its accessible name, so a screen reader gets it without
 * the bubble ever opening.
 *
 * For a FACT — a format, a limit, a consequence — which at Large and on a touch screen
 * becomes the field's caption ({@link useInlineHint}). Paragraph-long HELP the field is
 * usable without belongs in a `HelpPopover` instead (0.34, §10.23), which opens on a tap
 * and stays a "?" at every size.
 */
export interface FieldHintProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** The explanation. It is both the tooltip's text and, by default, the button's
   *  accessible name, so a screen reader gets it without the bubble ever opening. */
  label: string;
  /** Default `"start"`: before the hint in the reading direction (the left in LTR, the
   *  right in RTL). `left` / `right` stay physical. */
  side?: TooltipSide;
}

export function FieldHint({ label, side = "start", className, "aria-label": ariaLabel, ...rest }: FieldHintProps) {
  return (
    // `tap="toggle"` (0.25): the "?" exists only to explain, so a tap on a phone shows
    // the bubble and the next tap hides it — the touch rule (no bubble left behind by a
    // tap) would otherwise make it show nothing at all.
    <Tooltip label={label} side={side} portal tap="toggle">
      <button
        {...rest}
        // `type` after the spread, not before. These render inside forms — that is the
        // only place a field has a label line — and a hint that defaulted to `submit`
        // because a caller spread a props object at it would save the form on a click
        // meant to explain a field.
        type="button"
        // The explanation names the button unless the caller says otherwise; passing
        // `aria-label` is how you shorten it for a screen reader without shortening
        // what the bubble shows.
        aria-label={ariaLabel ?? label}
        // Nothing to activate: the tooltip opens on hover and on focus, and a
        // click that did something as well would be a second, undiscoverable
        // behaviour on the same target.
        onClick={(e) => e.preventDefault()}
        // The kit's focus frame (0.32, §5): the "?" is a tab stop, and had no ring at all.
        className={cn(
          "flex rounded-full text-placeholder transition-colors hover:text-secondary",
          FOCUS_RING,
          className,
        )}
      >
        <HelpCircle className="size-3.5" />
      </button>
    </Tooltip>
  );
}

/**
 * A field's `hint` as the field should draw it here (0.32, docs/text-size-harmonization.md
 * §4 "No fact only in a tooltip"): at Large and Extra large, and on a touch screen, a
 * {@link FieldHint} becomes its own words — so the field shows them as its CAPTION under
 * the box, where they are read without hovering or tapping a 14 px "?". Anywhere else,
 * and for any other hint, the hint unchanged.
 *
 * A FieldHint only, on purpose (0.34, §10.23): a FieldHint is a FACT, and a fact stays
 * visible. Paragraph-long HELP — why, how, what the options mean; the field is usable
 * without it — goes in a `HelpPopover`, which this leaves on the label line at every
 * size: printed under the field it was the longest thing in the form (keksdose K3).
 *
 * The kit's fields call it through {@link useFieldHint} / {@link useFieldMessages}; a
 * field that resolves its own `hint` (an app's, or one of the kit's own outside this
 * file) calls it first and then treats the result as it treated a text hint.
 *
 * `withHelp` (round 0.36): the field has a `help`, whose "?" is the field's only one
 * ({@link fieldHelpMark}) — so a FieldHint is its words at EVERY size, not only at Large
 * and on touch.
 */
export function useInlineHint(hint: ReactNode, withHelp = false, name?: ReactNode): ReactNode {
  const inline = useInlineFacts();
  if ((inline || withHelp) && isValidElement(hint) && hint.type === FieldHint) {
    const words = (hint.props as FieldHintProps).label;
    if (words) return words;
  }
  return namedSuggestion(hint, name);
}

/* ── a suggested value: where it came from (0.55, keksdose dev #638) ──────── */

export interface FieldSuggestionLabels {
  /** The caption when the field names no source: the value was filled in for the user. */
  suggested: string;
  /** The button after the caption that takes the suggested value back out. */
  clear: string;
  /** That button's accessible name — with the field's name when it has one ("Clear the
   *  suggestion for “Category”"), else alone. It holds `clear`'s word, the one a voice
   *  user says to press it (WCAG 2.5.3), first where the language allows. */
  clearName: (field?: string) => string;
}

// Defined in ./field-suggestion-labels, which holds no component code (0.34, KS U8).
export { DEFAULT_FIELD_SUGGESTION_LABELS };

export interface FieldSuggestionProps {
  /**
   * Where the value came from, in the app's words: "From the memo", "Last used",
   * "From the receipt". Default the kit's "Suggested" (`fieldSuggestion.suggested`).
   */
  from?: ReactNode;
  /**
   * Take the suggestion back: the app empties the field (or restores what was there), and
   * stops passing the caption. With it, a "Clear" button follows the words; without it,
   * the caption is words alone and the field's own editing is the way to change it.
   */
  onClear?: () => void;
  /** The field's name in the button's accessible name. The kit's fields fill it in from
   *  their label (else `aria-label`); set it for a caption drawn outside a field. */
  field?: string;
  /** Prop > `<UiKitProvider labels={{ fieldSuggestion }}>` > English. */
  labels?: LabelOverride<FieldSuggestionLabels>;
}

/**
 * A suggestion line's text button: the caption's own type, underlined as the kit's
 * secondary TextLink is; the focus outline follows a wrapped line. FieldSuggestion's
 * Clear and QuantityField's take-the-suggestion button (refactor audit 2026-12-08, FLD-5:
 * QuantityField had copied it).
 */
// A plain string, not a `cn(…)` call: a call at module level is kept in every bundle that
// imports this module (Button's among them), used or not; a string is dropped where unused.
export const SUGGESTION_BUTTON_CLASS =
  "rounded-sm font-medium text-secondary underline underline-offset-2 transition-colors hover:text-primary " +
  "focus-visible:outline-focus focus-visible:outline-offset-2 focus-visible:outline-focus-ink " +
  "disabled:cursor-default disabled:no-underline disabled:opacity-50";

/**
 * A field's "suggested from" caption (0.55, keksdose dev #638): the line under a field
 * the app filled in for the user, saying where the value came from — "From the memo",
 * "Last used" — and, with `onClear`, a button that takes it back out.
 *
 * keksdose drew it by hand twice: the memo's category under the category field (a `<p>`
 * of the caption's type, wired to the field's `aria-describedby` by its own id) and the
 * create card's "Last used account" as a plain `hint`. The kit's fields take it as their
 * `hint`, so the wiring is theirs:
 *
 * ```tsx
 * <CategoryCombobox
 *   hint={fromMemo ? <FieldSuggestion from={t("from_memo")} onClear={clearCategory} /> : undefined}
 * />
 * ```
 *
 * It is a CAPTION at every size, as a text hint is — under the field, on its
 * `aria-describedby`, never a "?" on the label line — in every field that takes a `hint`
 * (Input, Select, Textarea, the comboboxes, the pickers, the number fields, `Field`,
 * `RhfField` and the bound fields, the groups). The hint slot is one: while the value is
 * the suggestion, the caption takes the place of the field's own hint, and the app passes
 * its hint back once the user has chosen. A fact that must stay beside it goes in `help`.
 *
 * The button is part of the caption, so the field's description is the words and then the
 * button ("From the memo … Clear"; the "·" between them is not read): a screen reader
 * learns there is a way back, and the button is the next tab stop after the field.
 */
export function FieldSuggestion({ from, onClear, field, labels: labelsProp }: FieldSuggestionProps) {
  const labels = useKitLabels("fieldSuggestion", DEFAULT_FIELD_SUGGESTION_LABELS, labelsProp);
  return (
    // Inline: the field's caption (`<p>`) holds it, and a `<p>` holds no block.
    <span data-slot="field-suggestion">
      {hasContent(from) ? from : labels.suggested}
      {onClear && (
        <>
          <span aria-hidden="true"> · </span>
          <button
            type="button"
            onClick={(e) => {
              // Into the field first: the app's `onClear` stops passing the caption, so
              // this button leaves the page in the commit it was pressed in and a
              // keyboard Clear dropped the focus to <body> (INP-2, refactor audit
              // 2026-11-22). Quietly, so a picker that opens on focus stays shut.
              const control = describedControl(e.currentTarget);
              if (control) focusQuietly(control);
              onClear();
            }}
            aria-label={labels.clearName(field)}
            className={SUGGESTION_BUTTON_CLASS}
          >
            {labels.clear}
          </button>
        </>
      )}
    </span>
  );
}

/**
 * The control a suggestion's caption describes: the nearest element round the button that
 * carries an id some control's `aria-describedby` names — the kit field's caption, or the
 * `<p id>` an app draws outside a kit field (keksdose's split editor). A group described
 * as a whole (ToggleGroup, CheckboxGroup) gives its first tab stop. One rule for both, so
 * no field has to hand its control down.
 */
function describedControl(button: HTMLElement): HTMLElement | null {
  const root = button.getRootNode() as Document | ShadowRoot;
  const described = Array.from(root.querySelectorAll<HTMLElement>("[aria-describedby]"));
  for (let at = button.parentElement; at; at = at.parentElement) {
    if (!at.id) continue;
    const id = at.id;
    const control = described.find((el) => el.getAttribute("aria-describedby")!.split(/\s+/).includes(id));
    if (control) return firstTabStop(control);
  }
  return null;
}

/** Whether a `hint` is a {@link FieldSuggestion} — a caption under the field at every
 *  size, as text is (0.55). */
export function isSuggestionHint(hint: ReactNode): boolean {
  return isValidElement(hint) && hint.type === FieldSuggestion;
}

/** A {@link FieldSuggestion} hint with the field's name for its button, when it names no
 *  field of its own; any other hint unchanged. */
function namedSuggestion(hint: ReactNode, name: ReactNode): ReactNode {
  if (!isValidElement<FieldSuggestionProps>(hint) || hint.type !== FieldSuggestion) return hint;
  if (hint.props.field !== undefined) return hint;
  const field = plainText(name);
  return field === undefined ? hint : cloneElement(hint, { field });
}

/* ── help (round 0.36, docs/text-size-harmonization.md §4, §10.23) ─────────── */

/**
 * The doc every field's `help` prop points at.
 *
 * A field may carry two kinds of words (§10.23): a FACT — a format, a limit, a
 * consequence — which stays visible, and HELP — why the field exists, how to choose,
 * what the options mean — which the field is usable without and which may sit behind a
 * "?". Until 0.36 a field had one slot, `hint`, so a field with both had to drop one or
 * print a paragraph (Kurvenschmiede's "How it was measured", round 0.36 H). Now:
 *
 * - `hint` is the fact, the caption under the field, on its `aria-describedby`;
 * - `help` is the help, a {@link HelpPopover} "?" on the label line (an unlabelled
 *   field's at its end edge, as a hint's), named "About “<label>”" (`common.aboutField`,
 *   from the label's text, else the `aria-label`, else `common.help`). Pass a
 *   `HelpPopover` as `help` to name it yourself ("What do the statuses mean?").
 *
 * The help's "?" is then the field's ONLY "?": a `FieldHint` passed as `hint` beside it
 * draws none of its own and shows its words as the caption at every size, as it does at
 * Large and on touch; any other `hint` is the caption too. Two "?" side by side would
 * look the same and open different things.
 */
export interface FieldHelpProps {
  /**
   * Help the field is usable without — why it exists, how to choose, what the options
   * mean — behind the field's one "?" on its label line: a {@link HelpPopover} named
   * "About “<label>”" that opens on a tap (round 0.36, docs/text-size-harmonization.md §4).
   * Pass a `HelpPopover` to name it yourself. `hint` stays the visible fact: with `help`
   * set it is the caption under the field at every size, a `FieldHint` included.
   */
  help?: ReactNode;
}

/**
 * The "?" for a field's `help` — the field's own name, "About “<label>”", in the reader's
 * language. A component so that a field without `help` asks the labels nothing.
 */
function FieldHelp({ name, children }: { name: ReactNode; children: ReactNode }) {
  const common = useKitLabels("common", DEFAULT_COMMON_LABELS);
  const text = plainText(name);
  return <HelpPopover label={text === undefined ? common.help : common.aboutField(text)}>{children}</HelpPopover>;
}

/**
 * A field's `help` as the "?" for its label line, or `undefined` when there is none. A
 * {@link HelpPopover} is used as it is (it carries its own name); anything else is put
 * in one named "About “<name>”" — `name` is the field's label, else its `aria-label`.
 */
export function fieldHelpMark(help: ReactNode, name: ReactNode): ReactNode | undefined {
  if (!hasContent(help)) return undefined;
  if (isValidElement(help) && help.type === HelpPopover) return help;
  return <FieldHelp name={name}>{help}</FieldHelp>;
}

/** What {@link useFieldHint} needs to draw a field's `help`. */
export interface FieldHelpSource {
  /** The field's `help`. */
  help?: ReactNode;
  /** What names its "?": the field's label, else its `aria-label`. */
  name?: ReactNode;
}

/**
 * Whether a `hint` is a CAPTION (plain text: a non-empty string or a number) or
 * something for the label line (a {@link FieldHint} "?", or any other node).
 *
 * The rule {@link Select} and `NumberInput` already keep: the label line is 11px of
 * strip shared with the label, and a sentence placed there ran over the label and into
 * the value; a "?" under the field would be a button floating free of the label it
 * explains.
 */
export function isTextHint(hint: ReactNode): hint is string | number {
  return (typeof hint === "string" && hint !== "") || typeof hint === "number";
}

/** The caption's type, without its place: {@link FIELD_CAPTION_CLASS} less the `mt-1`,
 *  for a caption whose container spaces it — the bound form's FormDescription
 *  (refactor audit 2026-12-08, FLD-5: it restated the string). */
export const CAPTION_TYPE = "text-caption leading-tight text-muted";

/** The caption under a field — Select's and NumberInput's type, so every field's
 *  standing advice reads alike. */
export const FIELD_CAPTION_CLASS = `mt-1 ${CAPTION_TYPE}`;

export interface FieldHintParts {
  /** The caller's `aria-describedby` with the caption's id appended — standing
   *  advice first; the error (the news) is appended after this by the field. */
  describedBy: string | undefined;
  /** The caption's id while there is one. */
  captionId: string | undefined;
  /** The caption itself — a text hint, or any hint beside a `help` — or `undefined`. */
  captionText: ReactNode | undefined;
  /** What rides the label line — the `help`'s "?" ({@link fieldHelpMark}), else a
   *  non-text hint (a FieldHint) — or, on a field with no label line, the end edge
   *  outside the box. `undefined` when there is none. */
  labelHint: ReactNode | undefined;
}

/**
 * Whether a resolved `hint` goes under the field as its caption: text always (see
 * {@link isTextHint}), and a {@link FieldSuggestion} (0.55); with a `help` beside it,
 * whatever it is — the label line's "?" is the help's (round 0.36, §4).
 */
export function isHintCaption(hint: ReactNode, withHelp: boolean): boolean {
  return isTextHint(hint) || isSuggestionHint(hint) || (withHelp && hasContent(hint));
}

/**
 * Split a field's `hint` into the caption under it (attached with `aria-describedby`)
 * or the "?" on its label line. See {@link isTextHint}. With a `help` ({@link
 * FieldHelpProps}), the help's "?" takes the label line and the hint is the caption.
 */
export function useFieldHint(
  hintProp: ReactNode,
  describedBy: string | undefined,
  { help, name }: FieldHelpSource = {},
): FieldHintParts {
  const helpMark = fieldHelpMark(help, name);
  const withHelp = helpMark !== undefined;
  const hint = useInlineHint(hintProp, withHelp, name);
  const captionId = useId();
  const caption = isHintCaption(hint, withHelp);
  return {
    describedBy: caption ? mergeDescribedBy(describedBy, captionId) : describedBy,
    captionId: caption ? captionId : undefined,
    captionText: caption ? hint : undefined,
    labelHint: helpMark ?? (!caption && hasContent(hint) ? hint : undefined),
  };
}

/** The error's type, without its place: {@link FIELD_ERROR_CLASS} less the `mt-1`, for
 *  the bound form's FormMessage and RangeBody's messages (refactor audit 2026-12-08,
 *  FLD-5: both restated the string). */
export const ERROR_TYPE = "text-caption leading-tight text-danger";

/** The error line under a field — one type for every field's message (DUP-8, refactor
 *  audit 2026-10: ChipInput and FileDropzone printed theirs in `text-xs`). */
export const FIELD_ERROR_CLASS = `mt-1 ${ERROR_TYPE}`;

/**
 * The message under a field that is wrong, and the wiring that attaches it.
 *
 * `invalid` paints the field (`FIELD_INVALID`) and sets `aria-invalid`, and there it
 * stopped: a field that announces "invalid" and nothing else has told a screen-reader
 * user only that they are stuck. The message was always on screen — a sibling `<p>`
 * beside the field — and never in the accessibility tree, because attaching it needs an
 * id on the message and an `aria-describedby` on the control, and no caller was going to
 * mint one by hand for every field on a form.
 *
 * Two rules the wiring has to keep:
 *
 *  - **Merge, never replace.** A field may already point at a hint ("at least twelve
 *    characters"). Overwriting that reference to say the field is wrong trades one half
 *    of the answer for the other — and it keeps the half the user has already read. The
 *    hint stays first: it is the standing advice, the error is the news.
 *  - **`invalid` keeps working alone**, for the forms whose message lives somewhere else
 *    entirely (a summary at the top of a dialog). There is nothing to point at then, and
 *    a dangling id describes the field as nothing at all.
 *
 * Deliberately NOT `role="alert"`. `aria-describedby` is read when focus reaches the
 * control, which is where a field's own error is wanted; an alert would also interrupt
 * whatever is being read at the time, on every keystroke of a form that re-validates as
 * you type.
 *
 * Every field's since 0.34 (DUP-8, refactor audit 2026-10): it was ui.tsx's own, so the
 * combobox family restated it as `useComboboxFieldError` — without the fourth argument,
 * so Autocomplete announced a form library's `aria-invalid` and did not paint it — and
 * ten fields restated it inline.
 */
export function useFieldError(
  error: ReactNode,
  invalid: boolean | undefined,
  describedBy: string | undefined,
  /** The caller's own `aria-invalid`. A form library sets THIS (see `@eifi1/ui-kit/rhf`
   *  `RhfField`), not our `invalid` prop — and a field that announces invalid should
   *  look it too. */
  ariaInvalid?: unknown,
): { isInvalid: boolean; describedBy: string | undefined; errorEl: ReactNode } {
  const errorId = useId();
  const hasError = hasContent(error);
  return {
    /** A field carrying a message that says what is wrong with it IS wrong. */
    isInvalid: Boolean(invalid) || hasError || ariaInvalid === true || ariaInvalid === "true",
    describedBy: mergeDescribedBy(describedBy, hasError && errorId),
    errorEl: hasError ? (
      <p id={errorId} className={FIELD_ERROR_CLASS}>
        {error}
      </p>
    ) : null,
  };
}

/** The caption under a field, as {@link Select} draws its own. */
export function FieldCaption({ parts, className }: { parts: FieldHintParts; className?: string }) {
  if (parts.captionText === undefined) return null;
  return (
    <p id={parts.captionId} className={cn(FIELD_CAPTION_CLASS, className)}>
      {parts.captionText}
    </p>
  );
}

/**
 * Classes that take a static floating label (`FLOATING_LABEL_STATIC`: `FieldLabel`,
 * `ComboboxFieldLabel`) out of its own absolute slot and into a {@link StaticLabelRow}.
 * `static` wins over `absolute` through `cn`'s merge; `min-w-0` lets it truncate in
 * the row. At Large the ROW stands above the field, so the label inside it drops the
 * margin a label above takes alone (`large:mb-0`), and stays level with its "?".
 */
export const LABEL_IN_ROW = "static min-w-0 large:mb-0";

/** The "?" beside a label in its row: it takes the pointer the row passes through, keeps
 *  its width while the label gives way, and centres on the label's line. One class for
 *  the four rows that wrote it (refactor audit 2026-12-08, FLD-5): FloatingField's,
 *  StaticLabelRow's (FieldLabelLine's too) and LabelStrip's. */
export const LABEL_HINT_SLOT = "pointer-events-auto flex shrink-0 items-center";

/**
 * A static label and its "?" on one line, in the top strip of a field that lays out its
 * own label — the combobox family, which cannot use {@link FloatingField} because the
 * trigger, the anchored panel and the label hang off a box of their own.
 *
 * FloatingField's static row, with one difference: it stops at `end-9`, the column the
 * chevron (or the clear "×") takes, so a long label truncates before it rather than
 * putting the "?" on top of the chevron. The hint keeps its width; the label gives way.
 */
export function StaticLabelRow({ hint, children }: { hint: ReactNode; children: ReactNode }) {
  return (
    <div
      data-field-label=""
      className={cn(
        "pointer-events-none absolute start-3 end-9 top-1 z-10 flex items-center gap-1",
        LABEL_ABOVE_AT_LARGE,
      )}
    >
      {children}
      <span className={LABEL_HINT_SLOT}>{hint}</span>
    </div>
  );
}

/**
 * A field with no label line and a FieldHint "?": the hint at the end edge, OUTSIDE the
 * box, as an unlabelled {@link Select} has placed it since 0.15.5. Without a hint the
 * field is returned exactly as it was, so the wrapper costs nothing where it does not
 * apply.
 */
export function EndHintRow({
  hint,
  className,
  children,
}: {
  hint: ReactNode | undefined;
  className?: string;
  children: ReactNode;
}) {
  if (hint === undefined) return <>{children}</>;
  return (
    // `h-fit`: unboxed, the row is the item a flex or grid row lays out, and it keeps its
    // own height as FIELD_BOX does (refactor audit 2026-12-08, FLD-5; Select's own copy of
    // this row had it).
    <div className={cn("flex h-fit items-center gap-1.5", className)}>
      <div className="min-w-0 flex-1">{children}</div>
      <span className="flex shrink-0 items-center">{hint}</span>
    </div>
  );
}

/* ── the write lock on a control that saves itself (keksdose K3) ───────────── */

export interface LockReason {
  /** The reason in force — the lock's (with `commit` under a locked
   *  `WriteLockProvider`), else the control's own `disabledReason`. */
  reason: ReactNode;
  /** There is a reason: the control is locked the focusable way. */
  locked: boolean;
  /** The id of the reason's hidden copy, for the control's `aria-describedby`. */
  reasonId: string;
  /** {@link LockFrame} keeps its frame: the control takes a write lock's `commit`, or has
   *  been locked once in this mount. A control that can never lock stays bare. */
  framed?: boolean;
}

/**
 * {@link Button}'s `commit` + `disabledReason`, for a control that IS its own commit — a
 * switch, a checkbox or a select that saves on change, a list row whose click writes.
 * The lock's reason wins over the control's own (`useCommitReason`).
 */
export function useLockReason(commit: CommitScope | undefined, disabledReason: ReactNode): LockReason {
  const reason = useCommitReason(commit, disabledReason);
  const reasonId = useId();
  const locked = hasContent(reason);
  // Once locked, framed for good (INP-4): a lock lifting must not remount the field either.
  const [wasLocked, setWasLocked] = useState(false);
  if (locked && !wasLocked) setWasLocked(true);
  return { reason, locked, reasonId, framed: commit !== undefined || locked || wasLocked };
}

/** {@link useRefusal}'s answer: the lock's, and whether the button refuses at all. */
export interface Refusal extends LockReason {
  /** The button refuses: it has a reason (`locked`), or `refused` was given as `true`. */
  refused: boolean;
}

/**
 * Button's and IconButton's `refused`, `disabledReason` and `commit`, read as one (0.52
 * code review 2026-10-31, held to 0.55). `refused` as words is the reason, the path
 * `disabledReason` has always taken, and its words win over `disabledReason`'s;
 * `refused={true}` refuses with no words of its own; a lock's reason wins over both, as
 * {@link useLockReason} has it.
 */
export function useRefusal(refused: ReactNode, disabledReason: ReactNode, commit: CommitScope | undefined): Refusal {
  const lock = useLockReason(commit, refused !== true && hasContent(refused) ? refused : disabledReason);
  return { ...lock, refused: lock.locked || refused === true };
}

/**
 * A locked control and its reason — the kit's ONE frame for it, used by Button,
 * IconButton, Chip, Checkbox, Switch and every field that locks (the fields through
 * {@link LockFrame} since 0.55) (DUP-3, refactor audit
 * 2026-10: Button's `ReasonFrame` and Chip's `ChipReasonFrame` were copies of it, and
 * only those two drew the line, so a field locked through `commit` kept its reason in a
 * tooltip on a phone while the Save beside it said it in words). Where it shows is
 * {@link DisabledReasonDisplay}'s: by default a LINE under the control at Large and on a
 * touch screen ({@link DisabledReasonLine}), the kit {@link Tooltip} otherwise.
 *
 * A component of its own so only a LOCKED control asks the text size and the pointer;
 * the hundreds of unlocked controls on a page subscribe to nothing.
 *
 * Tooltip form: the control in a FRAGMENT with a `hidden` copy of the reason for its
 * `aria-describedby`, so the Tooltip does not also clone its bubble's id into the
 * description — the same sentence twice would be read on every focus. Line form: the
 * line IS the description (it carries `reasonId`), and no bubble repeats what is on
 * screen.
 *
 * `className` is the wrapper's, which becomes the outermost element while locked — a
 * control moves its own layout classes here so a lock does not reflow the form.
 *
 * Either wrapper carries `data-lock-frame`, for a parent whose layout has to pass through
 * it to the control. The frame keeps the control at the control's own width — in a row the
 * frame is as wide as the reason's words, and a button stretched to them would grow with
 * every lock — so a column that stretches its items stretches only the frame: FormActions'
 * phone stack reaches through it (`[&>[data-lock-frame]]:items-stretch`) and stretches a
 * locked action as it stretches a bare one.
 */
export function LockedReason({
  lock,
  display,
  line: lineProp,
  side,
  portal,
  className,
  lineClassName,
  children,
}: {
  /** The reason, and the id the control's `aria-describedby` names. */
  lock: Pick<LockReason, "reason" | "reasonId">;
  /** Where the reason shows — the control's `disabledReasonDisplay`. Default `"auto"`. */
  display?: DisabledReasonDisplay;
  /** The answer of a caller that asked {@link useDisabledReasonLine} for its own layout
   *  already (Checkbox, Switch); wins over `display`. */
  line?: boolean;
  /** The bubble's side and portal — IconButton's `tooltipSide` / `tooltipPortal`. */
  side?: TooltipSide;
  portal?: boolean;
  className?: string;
  /** Classes for the line itself — a list row's padding, so the words line up with the
   *  row's. */
  lineClassName?: string;
  children: ReactNode;
}) {
  const asked = useDisabledReasonLine(display);
  if (lineProp ?? asked) {
    return (
      <DisabledReasonLine id={lock.reasonId} reason={lock.reason} className={className} lineClassName={lineClassName}>
        {children}
      </DisabledReasonLine>
    );
  }
  return (
    <Tooltip data-lock-frame="" label={lock.reason} side={side} portal={portal} className={className}>
      <>
        {children}
        <span id={lock.reasonId} hidden>
          {lock.reason}
        </span>
      </>
    </Tooltip>
  );
}

/**
 * A field in its lock's frame: in {@link LockedReason} while `lock` holds (a write lock's
 * reason through `commit`, or the field's own `disabledReason`), else the field as it is —
 * no element and no hook added.
 *
 * The fields' ONE helper for it, held back from 0.53 (0.52 code review,
 * date-picker.tsx:300). Fifteen fields wrote the same ternary around the same frame:
 * `withReason` in DatePicker, MonthPicker, Input and Select, `withLock` in Combobox,
 * InlineEntityCombobox, EntityCombobox, MultiEntityCombobox and Autocomplete, one inline in
 * DateRangePicker, NumberInput, MultiSelect, CountrySelect and CurrencySelect, and
 * AmountInput's `LockedOrNot` — so a change to the frame's box had to be made in each.
 *
 * The frame is `block h-fit`, so a full-width field stays full width in it and a row does
 * not stretch it (FIELD_BOX's rule, as it is the item the row lays out), then `className`.
 * A field whose root it is moves the caller's layout classes (a width, a grid cell) here
 * whenever it is framed, locked or not, so a lock does not reflow the form; a display class
 * there replaces `block` (CountrySelect's `flex w-full items-stretch`, so its trigger keeps
 * the full width).
 */
export function LockFrame({
  lock,
  display,
  className,
  children,
}: {
  /** The field's lock (`useLockReason`): in LockedReason's box while `locked`; in an
   *  invisible frame while unlocked if it is `framed`; bare otherwise. */
  lock: Pick<LockReason, "locked" | "reason" | "reasonId" | "framed">;
  /** Where the reason shows — the field's `disabledReasonDisplay`. Default `"auto"`. */
  display?: DisabledReasonDisplay;
  /** The frame's classes, after `block`. */
  className?: string;
  children: ReactNode;
}) {
  // ONE tree in every state (refactor audit 2026-11-22, INP-4). Bare while unlocked and in
  // LockedReason's frame while locked, a lock arriving or lifting moved the field to
  // another place in the tree, and React remounted it: a field that held the focus lost
  // it to <body>, with its caret — keksdose's add-item field when another member's Done
  // arrives by sync, kastlan's offline lock on every connection drop. So a field a lock can
  // reach (`framed`: it takes `commit`, or was locked once) keeps one frame: the Tooltip's
  // wrapper (`keepFrame`, an empty label while there is no bubble to show), the same box in
  // both states, the line or the hidden copy after the field while locked. The cost: every
  // such field asks the text size and the pointer for the form it would take, where only a
  // locked one did.
  const locked = lock.locked;
  const framed = locked || lock.framed;
  // A field with no `commit` is bare until its first lock (its own `disabledReason`), and
  // that first lock is the one remount left: the frame arrives around it. Note where the
  // focus is while the old control is still in the document — this render, before the
  // commit — and hand it, with the caret, to the new control after.
  const [wasFramed, setWasFramed] = useState(framed);
  const [moved, setMoved] = useState<FocusSnapshot | null>(null);
  if (framed && !wasFramed) {
    setWasFramed(true);
    setMoved(focusSnapshot());
  }
  const frame = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (moved) restoreFocus(moved, frame.current);
  }, [moved]);
  // A field that can never lock (no `commit`, never locked) keeps the bare tree apps were
  // promised — "an Input that never passes `error` is still a bare <input>", its className
  // on the field: only a field a lock can reach pays for the frame.
  if (!framed) return children;
  return (
    <FramedLock lock={lock} display={display} className={className} frameRef={frame}>
      {children}
    </FramedLock>
  );
}

/**
 * The ref for a control drawn bare while unlocked and in {@link LockedReason} while locked
 * (Button, IconButton, Chip): the flip remounts it, so a control that held the focus hands
 * it to its new self rather than to <body> — the showcase's "Lock saving" switch under a
 * focused Save, in real Chromium (0.66 browser probe, 2026-11-23). The focus is noted in
 * the render that flips, while the old control is still in the document.
 *
 * Also Checkbox, Switch and ListItem's row (refactor audit 2026-12-08, FLD-1), and a root
 * that holds several controls: a bare ToggleGroup moves into the stack that carries its
 * reason line, and the focus on one of its segments goes to the segment at the same place.
 */
export function useLockFocusHandover<T extends HTMLElement>(locked: boolean, ref?: Ref<T>): RefCallback<T> {
  const [was, setWas] = useState(locked);
  const [moved, setMoved] = useState<FocusSnapshot | null>(null);
  if (locked !== was) {
    setWas(locked);
    setMoved(focusSnapshot());
  }
  const current = useRef<T | null>(null);
  const previous = useRef<T | null>(null);
  const own = useCallback(
    (node: T | null) => {
      if (node) current.current = node;
      else if (current.current) {
        previous.current = current.current;
        current.current = null;
      }
      assignRef(ref, node);
    },
    [ref],
  );
  useLayoutEffect(() => {
    const old = previous.current;
    if (!moved || !old) return;
    if (moved.node === old) handOver(moved, current.current);
    else if (moved.ancestors.includes(old)) handOver(moved, samePlace(moved.node, current.current));
  }, [moved]);
  return own;
}

/** Every control in a root, tab stop or not: a radio group's segments are `tabIndex={-1}`
 *  off the checked one, so the place is counted by element. */
const CONTROL_SELECTOR = "a[href],button,input,select,textarea,[tabindex]";

/**
 * In `next`, the control at the place `node` had among what left the document with it —
 * the same segment of a group drawn anew. Counted in the removed subtree, not in the old
 * root: React reuses an element of the same type at the same place (a bare ToggleGroup's
 * `<div>` becomes the stack's `<div>` round the new group), and removes only the top of
 * what goes, so that subtree is intact and the old root may hold the new controls by now.
 */
function samePlace(node: HTMLElement, next: HTMLElement | null): HTMLElement | null {
  let gone: Element = node;
  while (gone.parentElement) gone = gone.parentElement;
  const at = Array.from(gone.querySelectorAll(CONTROL_SELECTOR)).indexOf(node);
  return at < 0 ? null : (next?.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)[at] ?? null);
}

/**
 * The ref for an UNCONTROLLED box the kit may draw anew — Checkbox and Switch, which a lock
 * moves in or out of its reason's frame (see {@link useLockFocusHandover}): the new box takes
 * the old one's tick. Drawn with its `defaultChecked`, it undid what the user had set, so a
 * lock arriving by sync unticked a box nobody touched (refactor audit 2026-12-08, FLD-1).
 *
 * Handed over as the PROPERTY, as the user's click set it, not as `defaultChecked`: a form's
 * reset still goes back to the caller's default. React's own record of the value follows the
 * property, so the box reports its next change. A controlled box is drawn with its `checked`
 * and takes nothing. The ref is called with the new box after the old one has left the
 * document, in the same commit, so no frame shows the default.
 */
export function useKeepChecked(uncontrolled: boolean, ref?: Ref<HTMLInputElement>): RefCallback<HTMLInputElement> {
  // The box last drawn, kept when it leaves: the next one is its successor. A ref callback
  // that only changed (a new `ref`) is handed the same box again and copies nothing.
  const last = useRef<HTMLInputElement | null>(null);
  return useCallback(
    (node: HTMLInputElement | null) => {
      if (node) {
        const old = last.current;
        if (uncontrolled && old && old !== node && !old.isConnected) node.checked = old.checked;
        last.current = node;
      }
      assignRef(ref, node);
    },
    [uncontrolled, ref],
  );
}

/** The focused control at a field's first lock: the node, its id, its caret, and the
 *  elements it sat in. */
interface FocusSnapshot {
  node: HTMLElement;
  id: string;
  selection: readonly [number, number] | null;
  ancestors: readonly Element[];
}

function focusSnapshot(): FocusSnapshot | null {
  if (typeof document === "undefined") return null;
  const node = document.activeElement;
  if (!(node instanceof HTMLElement) || node === document.body) return null;
  const ancestors: Element[] = [];
  for (let up = node.parentElement; up; up = up.parentElement) ancestors.push(up);
  const text = node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement ? node : null;
  const start = text?.selectionStart;
  const end = text?.selectionEnd;
  const selection = typeof start === "number" && typeof end === "number" ? ([start, end] as const) : null;
  return { node, id: node.id, selection, ancestors };
}

/** The old control left the document with the focus: the field's new control takes it
 *  back, quietly, so a picker that opens on focus stays shut — the one with the old id
 *  (the field above LockFrame keeps its `useId`), else the frame's first tab stop when the
 *  frame sits where the old control sat (DatePicker's trigger has no id). Focus that moved
 *  on by itself is left where it is. */
function restoreFocus(moved: FocusSnapshot, frame: HTMLElement | null) {
  const byId = moved.id ? document.getElementById(moved.id) : null;
  const here = frame?.parentElement ? moved.ancestors.includes(frame.parentElement) : false;
  handOver(moved, byId ?? (frame && here ? firstTabStop(frame) : null));
}

/** The focus, and the caret, from a control that left the document to `next` — only while
 *  nothing else took the focus since. */
function handOver({ node, selection }: FocusSnapshot, next: HTMLElement | null) {
  if (node.isConnected || !next || next === node) return;
  const active = document.activeElement;
  if (active && active !== document.body) return;
  focusQuietly(next, { preventScroll: true });
  if (selection && (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement)) {
    try {
      next.setSelectionRange(selection[0], selection[1]);
    } catch {
      // A type without a caret (number, date): the focus is what matters.
    }
  }
}

function FramedLock({
  lock,
  display,
  className,
  frameRef,
  children,
}: {
  lock: Pick<LockReason, "locked" | "reason" | "reasonId">;
  display?: DisabledReasonDisplay;
  className?: string;
  /** The frame's element, for LockFrame's focus hand-over at a first lock. */
  frameRef?: Ref<HTMLSpanElement>;
  children: ReactNode;
}) {
  const line = useDisabledReasonLine(display);
  const locked = lock.locked;
  return (
    <Tooltip
      ref={frameRef}
      keepFrame
      label={locked && !line ? lock.reason : null}
      data-lock-frame={locked ? "" : undefined}
      data-slot={locked && line ? "disabled-reason" : undefined}
      // One box in both states (refactor audit 2026-12-08, FLD-2). `contents` while unlocked
      // took no margin and no border, so a parent's `space-y`/`divide-y` skipped the field,
      // and the caller's classes sat on the field while unlocked and here while locked: the
      // form jumped at every flip — the trade-off FieldGroup's doc had rejected.
      className={cn("block h-fit", locked && line && "max-w-full", className)}
    >
      {/* A fragment, so the Tooltip does not clone its bubble's id into the description —
          the hidden copy is it (see LockedReason). */}
      <>
        {children}
        {locked &&
          (line ? (
            <span id={lock.reasonId} className={DISABLED_REASON_LINE_CLASS}>
              {lock.reason}
            </span>
          ) : (
            <span id={lock.reasonId} hidden>
              {lock.reason}
            </span>
          ))}
      </>
    </Tooltip>
  );
}

/* ── no fact only in a tooltip (0.32, docs/text-size-harmonization.md §4, §10.8) ── */

/**
 * Where a control's `disabledReason` is shown (§4 "No fact only in a tooltip"):
 *
 * - `"auto"` (default): as a LINE under the control at Large and Extra large and on a
 *   touch screen (`useInlineFacts`) — the reader asked for bigger type, or cannot hover
 *   — and in the kit {@link Tooltip} otherwise, where a pointer can hover it open and
 *   the form keeps its rhythm. Inside {@link CompactControls} (a top bar, a dense row's
 *   inline actions) it stays the tooltip at every size: there is no room for a line.
 * - `"line"`: always the line — a form whose locked submit should say why at once.
 * - `"tooltip"`: always the tooltip — a place the caller knows has no room, and where
 *   the reason is also said elsewhere on the screen (a banner over the form).
 *
 * Either way the reason is the control's `aria-describedby`, so a screen reader hears
 * it on focus; the line IS that description (one copy), the tooltip keeps its hidden
 * copy as before.
 */
export type DisabledReasonDisplay = "auto" | "line" | "tooltip";

/**
 * Marks a region where the controls must stay compact at every text size (§4, §10.8):
 * an IconButton keeps its icon alone (its `label` stays the name and the tooltip) and a
 * `disabledReason` stays in the tooltip rather than a line. AppShell puts its top bar
 * in one ("the top bar keeps its essential icons"); `RowActions` its inline icons.
 *
 * For a toolbar that has no room, not for a whole page: the contract asks that the icon
 * alone be rare. A dense row's actions belong in `RowActions`, which collapses them
 * into a "⋯" menu at Large instead.
 */
export const CompactControlsContext = createContext(false);

export interface CompactControlsProps {
  children: ReactNode;
  /** `false` lifts the region again inside a compact one. Default `true`. */
  compact?: boolean;
}

export function CompactControls({ children, compact = true }: CompactControlsProps) {
  return <CompactControlsContext.Provider value={compact}>{children}</CompactControlsContext.Provider>;
}

/** Whether a control's `disabledReason` is drawn as a line here — see
 *  {@link DisabledReasonDisplay}. For the kit's own controls (Button, IconButton, Chip,
 *  ToggleGroup) and an app's control that has a reason to give. */
export function useDisabledReasonLine(display: DisabledReasonDisplay = "auto"): boolean {
  const compact = useContext(CompactControlsContext);
  const inline = useInlineFacts();
  if (display === "line") return true;
  if (display === "tooltip") return false;
  return inline && !compact;
}

/** The reason line's type: a field caption's ({@link FIELD_CAPTION_CLASS}), so a locked
 *  control's "why" reads like a field's standing advice. Capped, so a long reason under
 *  a small control wraps rather than widening its row without end. */
export const DISABLED_REASON_LINE_CLASS = "mt-1 block max-w-[20rem] text-caption leading-tight text-muted";

/**
 * A control and its `disabledReason` as a line under it — the `"line"` form of
 * {@link DisabledReasonDisplay}. The wrapper is the flex item now (`className`: the
 * control's own layout, e.g. `self-stretch`); `items-start` keeps the control its own
 * width, and a column parent still stretches the wrapper (FormActions' phone stack).
 * The line carries `id`, which the control's `aria-describedby` names.
 */
export interface DisabledReasonLineProps {
  /** The line's id, which the control's `aria-describedby` names. */
  id: string;
  reason: ReactNode;
  className?: string;
  /** Classes for the line itself (0.34) — a list row's padding, so its words start
   *  where the row's do. */
  lineClassName?: string;
  children: ReactNode;
}

export function DisabledReasonLine({ id, reason, className, lineClassName, children }: DisabledReasonLineProps) {
  return (
    <span
      data-slot="disabled-reason"
      // LockedReason's mark for a parent to reach the control through (FormActions' stack).
      data-lock-frame=""
      className={cn("inline-flex max-w-full flex-col items-start", className)}
    >
      {children}
      <span id={id} className={cn(DISABLED_REASON_LINE_CLASS, lineClassName)}>
        {reason}
      </span>
    </span>
  );
}

/* ── groups ───────────────────────────────────────────────────────────────── */

/**
 * Set by {@link CheckboxGroup}: its legend carries the one required star, so a box
 * inside it keeps the native `required` (a form still refuses an empty set) but draws no
 * star of its own — four stars on four languages would read as four separate demands.
 * ChoiceCardGroup's `InGroupContext`, for the plain checkbox.
 */
export const RequiredStarOnLegend = createContext(false);

/* ── fields not built on FloatingField: pickers and bare groups ──────────── */

export interface FieldMessages {
  /** `invalid`, a message, or an `aria-invalid` from outside (a form library). */
  isInvalid: boolean;
  /** The caller's description, then the caption, then a lock's reason, then the error —
   *  the standing advice before the news, as {@link useFieldError} orders them. */
  describedBy: string | undefined;
  /** The caption and the error, for under the field; `null` when there is neither. */
  below: ReactNode;
  /** What rides the LABEL line — the `help`'s "?", else a `FieldHint` — or `undefined`
   *  when the hint is a caption and there is no help. */
  labelHint: ReactNode;
}

/**
 * `hint` / `help` / `error` / `invalid` resolved the way `Select` resolves them —
 * {@link useFieldHint} and {@link useFieldError} together, for a field that draws what
 * goes under it in one place (a picker, a group, a field built on another).
 */
export function useFieldMessages({
  hint,
  help,
  name,
  error,
  invalid,
  describedBy,
  ariaInvalid,
  reasonId,
}: FieldHelpSource & {
  hint?: ReactNode;
  error?: ReactNode;
  invalid?: boolean;
  describedBy?: string;
  ariaInvalid?: unknown;
  /** A lock's reason (`useLockReason`'s `reasonId`, while locked): described after the
   *  caption and before the error, as on Select. */
  reasonId?: string | false;
}): FieldMessages {
  const hintParts = useFieldHint(hint, describedBy, { help, name });
  const field = useFieldError(error, invalid, mergeDescribedBy(hintParts.describedBy, reasonId), ariaInvalid);
  return {
    isInvalid: field.isInvalid,
    describedBy: field.describedBy,
    below:
      hintParts.captionText !== undefined || field.errorEl !== null ? (
        <>
          <FieldCaption parts={hintParts} />
          {field.errorEl}
        </>
      ) : null,
    labelHint: hintParts.labelHint,
  };
}

/**
 * The static label in a trigger field's top strip — a {@link FieldLabel}, or, with a
 * `FieldHint`, the label and its "?" laid out on ONE flex row (dev#468: two absolute
 * offsets guessing at the same baseline put the "?" three pixels above its word).
 * {@link StaticLabelRow}, which stops at `end-9`: the date and month triggers keep that
 * column (`pe-9`) for the calendar glyph or the clear ×, and a long label truncates before
 * it rather than putting the "?" on top of it. It wrote the row's class string out again
 * until refactor audit 2026-12-08, FLD-5.
 */
export function FieldLabelLine({ label, hint }: { label: ReactNode; hint?: ReactNode }) {
  if (!hasContent(hint)) return <FieldLabel>{label}</FieldLabel>;
  return (
    <StaticLabelRow hint={hint}>
      <FieldLabel className={cn(LABEL_IN_ROW, "max-w-full")}>{label}</FieldLabel>
    </StaticLabelRow>
  );
}

/**
 * How tall the strip over a bare group is: 20px at Normal, for every group the kit
 * draws one over — ToggleGroup's `labelPlacement="strip"`, SwatchPicker, IconPicker
 * and {@link FieldStrip} (whose `pad` named two heights until 0.34).
 *
 * The label ROW, not the label, is what has to fit (keksdose dev#593, kk K4, measured in
 * headless Chromium): it sits `top-1` (4px) and is as tall as the taller of the label
 * (11px `text-caption` in a `leading-tight` line, 13.75px) and its "?" (a 14px icon,
 * `size-3.5`) — so it ends 18px down. The strip has to be at least that:
 *
 *     label row: 4 + max(13.75, 14) = 18   ≤   strip: 20   (2px clear of the content)
 *
 * Until 0.34 a 16px strip (`"field"`) stood over the segmented group so that 16 + its
 * 26px box made a labelled Input's 42px (keksdose's `ClearedStatusPicker`, live #288 /
 * #431). The label and its "?" then crossed the group's top border by 2px — *"the
 * question mark even interferes with it"* (at 125 %: label row 424–438, border at 436).
 * The 4px come out of the group's segments instead (`STRIP_SEGMENT` in
 * toggle-group.tsx): 20 + 22 = 42. A tile, a map, a row of buttons — content with no
 * inset — needed the 20px already (keksdose's `FlagPicker` and location field, `pt-5`).
 *
 * Every term is rem, so the sum holds at any browser font size. At Large and Extra large
 * there is no strip: the label row stands above the content, in flow
 * ({@link LABEL_ABOVE_AT_LARGE}), and the padding goes (`large:pt-0` in
 * {@link LabelStrip}), so nothing lies under the label to cross.
 */
export const LABEL_STRIP_PAD = "pt-5";

/**
 * The 11px label (and its `FieldHint`) over a group that is NOT a field — keksdose K2:
 * a segmented control or a row of swatches standing in a form row beside labelled
 * inputs, whose label must sit on the same line as theirs (`top-1`, `inset-x-3`, the
 * type of a field's static label) without the group growing a field's border round
 * it. `id` goes on the label so the group can be `aria-labelledby` it.
 *
 * `relative` is load-bearing twice over: the row is positioned against it, and a
 * caller's `sr-only` label cannot escape it (sr-only-containment).
 *
 * Any other attribute (`rest`) lands on the wrapper — {@link FieldStrip} makes it the
 * `role="group"` its label names. The kit's own groups pass none, so their wrapper is
 * the bare box it was in 0.22.
 */
export function LabelStrip({
  labelId,
  label,
  hint,
  disabled,
  className,
  children,
  ...rest
}: Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  labelId: string;
  label: ReactNode;
  /** What rides the label line beside the label — a resolved `labelHint`
   *  ({@link useFieldMessages}), never a raw `hint`: a FieldHint is the caption at Large
   *  and on touch, and the caller draws that under its group. */
  hint?: ReactNode;
  /** Dim the label with its group, as `peer-disabled:` dims a field's own. */
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    // At Large the row is a label above the group, in flow (0.33, §10.17), and the
    // strip's padding goes: nothing lies under it any more.
    <div {...rest} className={cn("relative min-w-0", LABEL_STRIP_PAD, "large:pt-0", className)}>
      <div
        data-field-label=""
        className={cn("pointer-events-none absolute inset-x-3 top-1 flex items-center gap-1", LABEL_ABOVE_AT_LARGE)}
      >
        {/* `static`: FieldLabel positions itself absolutely; here the ROW is
            positioned, so the label and its "?" are centred on one line by the flex
            layout (dev#468). */}
        <FieldLabel id={labelId} className={cn(LABEL_IN_ROW, "max-w-full", disabled && "opacity-50")}>
          {label}
        </FieldLabel>
        {hasContent(hint) && <span className={LABEL_HINT_SLOT}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}
