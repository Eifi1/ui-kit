import { useCallback, useId } from "react";
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactElement, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { horizontalStep } from "../lib/direction";
import { FIELD_INVALID, FloatingField, Label } from "./field-base";
import { STATIC_LABEL_TYPE } from "./field-parts";
import { Tooltip } from "./tooltip";
import { useCommitReason, type CommitScope } from "./write-lock";
import { hasContent } from "../lib/presence";
import {
  assignRef,
  DISABLED_REASON_LINE_CLASS,
  FIELD_CAPTION_CLASS,
  FIELD_ERROR_CLASS,
  fieldHelpMark,
  isSuggestionHint,
  isTextHint,
  LabelStrip,
  useDisabledReasonLine,
  useInlineHint,
  useLockFocusHandover,
  type DisabledReasonDisplay,
  type FieldHelpProps,
} from "./field-parts";
import { FOCUS_RING_WIDTH } from "./focus-ring";

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
  className?: string;
  /**
   * Drawn before the label, inside the segment — an icon sized to the text (`size-4` at
   * `md`, `size-3.5` at `sm`). Hidden from assistive tech: the segment's name is its
   * `label`, so the radio a screen reader hears is the option a {@link ChoiceField}'s
   * select lists on a phone, where a native `<option>` holds text and nothing else.
   */
  icon?: ReactNode;
}

/**
 * `onChange` is the group's own — the chosen VALUE, not a DOM event — so the div's
 * `onChange` is omitted rather than shadowed: leaving both in scope would give the
 * prop two incompatible meanings depending on which overload TypeScript picked.
 *
 * `children` is omitted too: this renders its `options` and nothing else, so a `children` the type
 * accepted and the component ignored would be a prop that silently does nothing —
 * worse than one that does not compile.
 */
export interface ToggleGroupBaseProps<T extends string>
  extends Omit<ComponentPropsWithoutRef<"div">, "onChange" | "children">, FieldHelpProps {
  options: ToggleOption<T>[];
  className?: string;
  /** Applied to every option button (e.g. to tune height/rounding to match
   *  adjacent fields). Per-option `className` still wins over this. */
  optionClassName?: string;
  /**
   * What happens when the options do not fit the group's width. `"truncate"`
   * (default): one row, and the labels that do not fit end in an ellipsis — the height
   * never changes. `"wrap"`: the segments flow onto a second row and every label stays
   * whole ("Bewegung", not "Beweg…"), at the price of a taller group on a narrow
   * screen (lenkbank L4: five signal types on a 390px control page). From the width
   * where they fit, both look the same.
   *
   * Since 0.32 a group in the field chrome (`label`, the default placement) with four or
   * more options wraps at Large and Extra large under `"truncate"` too, inside its frame:
   * the type is bigger there and the field would otherwise run past a phone's edge
   * (docs/text-size-harmonization.md §4). The keyboard is the same either way.
   */
  overflow?: "truncate" | "wrap";
  /**
   * Show, refuse the change (Keksdose live #288: a payment dated in the future has no
   * state to set).
   *
   * Whatever `value` says stays pressed and keeps its own fill rather than going grey
   * with the rest — a reader who cannot see WHICH option is chosen has been told less
   * than before it was disabled. A caller with nothing to show passes no value, and
   * the group renders dimmed with nothing pressed, which is the shape Keksdose's
   * status picker uses for a row whose status does not exist yet.
   *
   * On the whole GROUP, not per option: a segmented control where some segments are
   * live and others are not is a menu with holes in it, and no caller here wants one.
   */
  disabled?: boolean;
  /**
   * `sm`: 12px options with `px-2 py-1` — the compact group keksdose's rule editor
   * (rule-editor:204) writes as `optionClassName="px-2 py-1 text-xs"` beside a small
   * caption. `md` (default) is the size every other group has.
   *
   * Honoured inside the field chrome and the strip too (keksdose K1): the 12px type
   * stays, and the field is still 42px — see `CHROME_PAD`.
   */
  size?: "sm" | "md";
  /**
   * Stand in a form row as a FIELD: with a label the group wears the field's chrome —
   * border, surface, the top strip with a small static label in it, a labelled
   * {@link Select}'s height — so beside an Input or a Select it reads as one of them
   * rather than as a control with a caption over it. lenkbank builds exactly this by
   * hand as `ToggleField` (features/gear/common.tsx:97, feedback #69). Its height is the
   * field's by arithmetic — 42 px at Normal, at least 2px + 2.25rem at Large — and no
   * longer by stretching to its row (0.68.2): a neighbour with a hint or a caption under
   * it made the row, and so the toggle, taller than the fields beside it (Kurvenschmiede's
   * corner page; 101 px beside a 42 px field at Normal in the kit's own measurement).
   *
   * The label names the group (`aria-labelledby`), so `aria-label` is not needed. With
   * a label, `className` styles the field's wrapper — as on {@link Select} — and the
   * group's own box is dropped: two nested borders read as a control in a control.
   */
  label?: ReactNode;
  /**
   * Where `label` goes. `"field"` (default): the field chrome described under `label`.
   * `"above"`: the kit's {@link Label} over the bare group — the shape of a {@link Field}
   * — with `hint` beside the label and `error` under the group, for a form that sets
   * its labels above its fields (kastlan's international-rent-calculator.tsx, whose DE
   * cap pair sits in a `Field` column between two labelled-above inputs, where the
   * chrome's inner label would be the only one of its kind).
   *
   * `"strip"`: the 11px static label (and `hint`) in a strip OVER the bare group, for a
   * group that stands in a row of fields but is not one (keksdose K2 — the transaction
   * row's cleared-status picker, live #288 / #431 / dev#468). No field border: the group
   * keeps its own box, and its segments drop their vertical padding and set a 16px line,
   * so the 20px strip plus the 22px group is exactly a labelled {@link Input}'s 42px,
   * the label on the same line as theirs and clear of the group's border (keksdose
   * dev#593 — see `STRIP_SEGMENT`). `error` and `caption` go under the group, as in the
   * other two.
   *
   * Inside a `Field`, pass no `label` at all and spread the render-prop instead —
   * `{(ids, { labelId }) => <ToggleGroup {...ids} aria-labelledby={labelId} … />}` —
   * so the Field's label names the group and its hint and error describe it.
   */
  labelPlacement?: "field" | "above" | "strip";
  /**
   * Classes for the field chrome's own box — the bordered, padded box round the
   * segments — merged last, so they win. `className` styles the wrapper the chrome sits
   * in; this reaches the box itself. Only with `label` in the `"field"` placement.
   *
   * For a field JOINED flush to a neighbour (keksdose K1): reports-filters.tsx joins its
   * "group by" field to the range select on its start edge from `md` up, and squares the
   * shared corners by hand chrome today — here that is
   * `chromeClassName="md:rounded-s-none"` with `className="md:-ms-px"` (the wrapper
   * overlaps the neighbour by the one border they share). A class rather than a
   * `joined="start"` because every such join keksdose has is responsive: on a phone the
   * two stack and both keep their corners.
   */
  chromeClassName?: string;
  /**
   * As on a labelled {@link Select}: a {@link FieldHint} "?" on the label line, and plain
   * text (a string) as a caption under the group. Only with `label`.
   *
   * 0.32.1 (keksdose's 0.32 report): text went on the label line in every placement, so
   * `TextSizeSetting`'s hint with `labelPlacement="above"` sat beside the label in body
   * type, and at Extra large became a column one word wide — on the setting a reader who
   * needs large text opens first. The label line holds the "?" only (`isTextHint`).
   */
  hint?: ReactNode;
  /** The message under the field when it is wrong: paints the field's border with
   *  `--danger`, marks the group `aria-invalid` and describes it with the message, as
   *  {@link Select}'s `error` does. Only with `label`. */
  error?: ReactNode;
  /**
   * Why the group cannot be changed right now — {@link Button}'s `disabledReason`, for
   * a group that saves itself on change (keksdose K3: the last `SaveGuard` sites are
   * self-committing controls like this one, and SaveGuard's native `disabled` took
   * them out of the tab order so the reason never reached a keyboard).
   *
   * The group stays reachable — its segments are `aria-disabled`, not `disabled`, and
   * a radio group's arrow keys still walk them — but nothing reaches `onChange`, and
   * the reason shows in the kit {@link Tooltip} over the segments on hover or focus and
   * describes each segment. The chosen option keeps its fill, as under `disabled`.
   * Wins over `disabled`, as on Button: passing both keeps the group reachable.
   */
  disabledReason?: ReactNode;
  /**
   * Where `disabledReason` shows (0.32, §4 "No fact only in a tooltip"): by default, at
   * Large and on a touch screen, as a line under the group (where its caption goes), and
   * in the tooltip over the segments otherwise. See {@link DisabledReasonDisplay}.
   */
  disabledReasonDisplay?: DisabledReasonDisplay;
  /**
   * This group COMMITS — choosing an option saves it. Under a locked
   * {@link WriteLockProvider} it takes the `disabledReason` path with the lock's
   * reason (which wins over a `disabledReason` of its own): *"everything renders; only
   * the commit is locked"* (keksdose dev#496/#497), and a control that is its own commit
   * must render refused, never live-and-discarding. No provider, or an unlocked one:
   * no effect.
   */
  commit?: CommitScope;
  /**
   * The group — the `radiogroup` (or the pressed shape's `group`) the rest of the props go
   * on — as a React 19 ref prop (0.34, API-3, refactor audit 2026-10). The group itself
   * takes no focus, so its `focus()` lands where a keyboard would: the radio shape's one
   * tab stop (the checked option, else the first), or in the pressed shape the pressed
   * button, else the first. That is react-hook-form's focus-on-error, which /rhf's
   * adapter reached by an id lookup carrying this same rule until now.
   */
  ref?: Ref<HTMLDivElement>;
}

/**
 * The field chrome's vertical geometry — keksdose K1, the kit reintroducing feedback
 * #117 that keksdose's hand-built chrome had fixed.
 *
 * In px at Normal, as measured; since 0.32 every term but the two borders is rem
 * (§3.2), so the sum stays a labelled Select's at 125 and 150 % too — the Select's own
 * `pt-4 pb-1` and 1.25rem line grow by the same factor (52 px at Large, 62 at Extra
 * large). The md line was `leading-[18px]` and is `leading-[1.125rem]`.
 *
 * The label is the field's static label: `top-1` and 11px in a `leading-tight` line, so
 * its line box runs from 4px to 17.75px. Until 0.22 the chrome was `pt-4` over a 20px
 * (`leading-5`) segment, so the ACTIVE segment's fill — painted from the top of the
 * segment — started at 17px (1px border + 16px), 0.75px INSIDE the label's line box:
 * the highlight touched the word above it, exactly what #117's rework had measured and
 * cured with `pt-5`.
 *
 * Now the strip is `pt-5` and the fill starts at 21px, 3.25px clear, and the segment
 * gives the 4px back so the field stays a labelled Select's 42px: `md` sets its 14px
 * text in an 18px line with a 2px moat under it (the bare group's own `p-0.5` moat),
 * `sm` sets 12px text in a 16px line over `pb-1` — keksdose's measured chrome
 * (price-level-picker, reports-filters: `pt-5 pb-1`, `text-xs md:py-0`), byte for byte.
 * Before, `size="sm"` inside the chrome was overridden to the md 20px line.
 *
 *     md: 1 + 20 + 18 + 2 + 1 = 42        sm: 1 + 20 + 16 + 4 + 1 = 42
 */
// At Large the chrome's label stands above it (0.33, §10.17): no strip, the same moat top
// and bottom.
const CHROME_PAD: Record<"sm" | "md", string> = { md: "pt-5 pb-0.5 large:pt-0.5", sm: "pt-5 pb-1 large:pt-1" };
/**
 * At Large and Extra large, at least a field's height (0.68.2, Kurvenschmiede's share
 * dialog). There a field is FIELD_BASE's `py-2` round a `text-sm` line, 2px + 2.25rem
 * (47 / 56 px), while the chrome's moat and segment come to 2px + 1.375rem (30 / 35 px):
 * level with a field only where a stretched row pulled it up — and the row pulled it past
 * the field wherever a neighbour had a hint. Now its height is this floor and its own
 * content (see `label`). The segments stay centred in the taller box.
 */
const CHROME_MIN_AT_LARGE = "large:min-h-[calc(2.25rem+2px)]";
const CHROME_SEGMENT: Record<"sm" | "md", string> = { md: "py-0 leading-[1.125rem]", sm: "py-0 leading-4" };

/**
 * A group at Large and Extra large (0.32,
 * docs/text-size-harmonization.md §4 "nothing truncates", §3.3): the segments flow onto a
 * second row inside the group's frame instead of overflowing it. At 125 % a 390 px phone
 * is 312 px of Normal type, and "Month / Quarter / Half-year / Year" in one row of the
 * field ran 7 px past it: a one-row flex group is as wide as all its labels end to end
 * when a grid or a stretched column asks how small it can get, however its segments
 * truncate. Wrapped, it is as wide as its longest label.
 *
 * Wrap, not a stacked select-like list: a wrapped radio group is the same radio group —
 * one Tab stop, and the arrow keys walk the options in reading order whichever row
 * they are on (←/↑ back, →/↓ on, Home/End) — so nothing about the keyboard changes with
 * the text size. A list in its place would be a second widget with its own keys.
 *
 * Only where it has to: `flex-wrap` breaks a row only when the segments do not fit, so
 * a wide field at Large stays one row, and a segment shares out what its row leaves
 * (`flex-1`); a label wider than the whole row still truncates as the last resort.
 * A `large:` class, so it costs no render and is right on the first paint.
 * `overflow="wrap"` wraps at every size already.
 *
 * 0.32.1 (Kurvenschmiede's 0.32 report): every count and every placement, not only a
 * field of four or more. Since a row breaks only where its labels do not fit, a wrap
 * only ever replaces a truncation — and three options in a card at Extra large on a
 * 360 px phone read "Syst… Li… D…".
 *
 * 0.34 (round 0.34 T1, text size §10.17): the strip too, which 0.32.1 kept to one row so
 * its 26 px group lined up with the 42 px fields beside it (`STRIP_SEGMENT`). The size
 * sweep read "Op…" in its segments at 360 px / Extra large — the same "Syst… Li… D…" —
 * and a row of fields that grows to a taller cell (keksdose's status strip sits in an
 * `items-start` grid) is the smaller loss. At Normal, and wherever it fits, it is the
 * one row it was.
 */
const WRAP_AT_LARGE = "large:flex-wrap";

/**
 * The strip placement's segments (keksdose dev#593, kk K4): a 22px group under the 20px
 * strip, which is a labelled Input's 42px at Normal —
 *
 *     strip 20 + group (1 + 2 + 16 + 2 + 1) 22 = 42 = Input (1 + 16 + 20 + 4 + 1)
 *
 * — both sizes setting their text in a 16px line with no padding (`md`'s 14px, `sm`'s
 * 12px). Until 0.34 the strip was 16px over a 26px group (a 20px line), and the label
 * row, which ends 18px down, crossed the group's top border by 2px; see
 * `LABEL_STRIP_PAD` in field-parts.tsx for the label row's sum. keksdose had the same
 * fix locally: `pt-5` and `@3xl:leading-4`.
 *
 * At Large and Extra large the label stands above the group and there is no strip to
 * share out, so the segments keep the line they had: `md` its text-sm line
 * (`large:leading-5` — a label that wraps there, WRAP_AT_LARGE, needs it), `sm` its 2px
 * either side.
 */
const STRIP_SEGMENT: Record<"sm" | "md", string> = {
  md: "py-0 leading-4 large:leading-5",
  sm: "py-0 leading-4 large:py-0.5",
};

/**
 * The strip placement's group is BLOCK-level (keksdose dev#593). Drawn `inline-flex`, it
 * sat on a line box of the strip's own line height, and a 22px box on a taller line
 * gained a pixel of leading above and below — 44px, not 42. Block-level, the group is
 * exactly its box. keksdose wrote it as `[&>[role=radiogroup]]:flex` on the strip.
 */
const STRIP_GROUP = "flex";

/**
 * Where the group's `focus()` lands (see {@link ToggleGroupBaseProps.ref}): the radio
 * shape's one tab stop, or the pressed shape's pressed button — else the first option a
 * keyboard can reach. The rule /rhf's ToggleGroup adapter applied by id until 0.34.
 */
function groupFocusTarget(group: HTMLElement): HTMLElement | null {
  return (
    group.querySelector<HTMLElement>('button[tabindex="0"], button[aria-pressed="true"]') ??
    group.querySelector<HTMLElement>("button:not(:disabled)")
  );
}

/**
 * A line under the group saying what the CHOSEN option means — lenkbank's ToggleField
 * `hint` (features/gear/common.tsx:97): not help behind a "?" but a caption, and one
 * that changes as the choice does. Pass a function of the value for that; it is
 * attached with `aria-describedby`, and a function caption is also a polite live
 * region, because a description is read when the group is entered and not again when
 * an arrow key changes the choice underneath it.
 *
 * In muted caption-size text under the field (or the bare group), above an `error`.
 */
type ToggleGroupCaption<V> = ReactNode | ((value: V) => ReactNode);

/** The group as it has always been: one option is always the answer. */
export interface ToggleGroupRequiredProps<T extends string> extends ToggleGroupBaseProps<T> {
  allowEmpty?: false;
  /**
   * What the options ARE to a screen reader, separately from whether the group can be
   * emptied (kastlan feedback #47).
   *
   *  - `"radio"` (default) — a `radiogroup` of radios: one Tab stop, arrow keys MOVE the
   *    choice. Right for a choice between answers ("Monthly / Yearly").
   *  - `"pressed"` — a `group` of toggle buttons (`aria-pressed`), each its own Tab stop,
   *    Space/Enter to press; still one option always pressed. Right for a row that reads
   *    as a set of switches — a view mode, a toolbar-like filter — where arrows moving the
   *    selection on focus would be a surprise.
   *
   * Before this the only way to `aria-pressed` was `allowEmpty`, which also let a second
   * press clear the choice — so kastlan took the clearable shape and threw the `null`
   * away in `onChange` (`(v) => v && setMode(v)`), a group announcing that a press would
   * unpress what it would not. Here a press on the pressed option re-sends its value, as
   * the radio shape does, and nothing is ever unpressed. A clearable group
   * (`allowEmpty`) is always `"pressed"`: a radio cannot be unchecked by activating it.
   */
  semantics?: "radio" | "pressed";
  value: T;
  onChange: (value: T) => void;
  /** See {@link ToggleGroupCaption}. */
  caption?: ToggleGroupCaption<T>;
}

/**
 * A group that can be emptied: clicking the active option clears it, and `onChange`
 * receives `null` (Keksdose's support-panel filters, where "no filter" is reached by
 * clicking the filter that is on).
 *
 * The options become TOGGLE BUTTONS (`aria-pressed`, in a `role="group"`) rather than
 * radios. A radio cannot be unchecked by activating it — no screen reader user expects
 * a second press on "Open, radio, checked" to leave nothing checked, and nothing would
 * tell them it had. "Open, toggle button, pressed" says exactly what a press will do.
 */
export interface ToggleGroupClearableProps<T extends string> extends ToggleGroupBaseProps<T> {
  allowEmpty: true;
  /** Always toggle buttons — see {@link ToggleGroupRequiredProps.semantics}. Accepted so
   *  a wrapper can forward one `semantics` to either shape. */
  semantics?: "pressed";
  value: T | null;
  onChange: (value: T | null) => void;
  /** See {@link ToggleGroupCaption}. `null` while nothing is chosen. */
  caption?: ToggleGroupCaption<T | null>;
}

/** `allowEmpty` picks the shape, so `onChange` is typed `(T) => void` unless the group
 *  can actually emit `null` — no existing caller has a `null` to handle. */
export type ToggleGroupProps<T extends string> = ToggleGroupRequiredProps<T> | ToggleGroupClearableProps<T>;

/**
 * Overloaded rather than typed by the union alone (keksdose, "Gaps found adopting
 * 0.6.0" #7). Inferring `T` through a union of prop shapes let TypeScript settle on
 * `string`, so `<ToggleGroup allowEmpty value={filter} onChange={setFilter} />` over a
 * `useState<Status | null>` did not compile unless the caller spelled
 * `<ToggleGroup<Status>>`. One signature per mode lets each infer `T` from its own
 * `value`/`onChange`/`options`; the third keeps a caller that forwards a
 * {@link ToggleGroupProps} union (a wrapper component) compiling.
 */
export function ToggleGroup<T extends string>(props: ToggleGroupClearableProps<T>): ReactElement;
export function ToggleGroup<T extends string>(props: ToggleGroupRequiredProps<T>): ReactElement;
export function ToggleGroup<T extends string>(props: ToggleGroupProps<T>): ReactElement;
export function ToggleGroup<T extends string>(props: ToggleGroupProps<T>): ReactElement {
  const {
    value,
    options,
    className,
    optionClassName,
    overflow = "truncate",
    disabled = false,
    size = "md",
    label,
    labelPlacement = "field",
    chromeClassName,
    hint,
    help,
    error,
    disabledReason: ownDisabledReason,
    disabledReasonDisplay,
    commit,
    "aria-label": ariaLabelAttr,
    ref,
    ...restWithMode
  } = props;
  const labelId = useId();
  const errorId = useId();
  const reasonId = useId();
  const hintCaptionId = useId();
  // The group's `focus()` is a no-op on a div with no tabindex; the caller's ref gets one
  // that lands where the keyboard would (see `ref`).
  const setGroup = useCallback(
    (el: HTMLDivElement | null) => {
      if (el) el.focus = (options?: FocusOptions) => groupFocusTarget(el)?.focus(options);
      assignRef(ref, el);
    },
    [ref],
  );
  // The lock's reason under a locked provider (with `commit`), else the group's own.
  const disabledReason = useCommitReason(commit, ownDisabledReason);
  const locked = hasContent(disabledReason);
  // §4: at Large and on touch the reason is a line under the group, not a bubble.
  const reasonLine = useDisabledReasonLine(disabledReasonDisplay) && locked;
  // §4: likewise a FieldHint "?" on the label line becomes a caption under the group at
  // Large and on touch; text is a caption at every size, as Select's (see `hint`). With
  // a `help` (0.36, only with `label`, as `hint`), its "?" is the label line's only one,
  // and the hint — a FieldHint's words included — is the caption at every size.
  const helpMark = fieldHelpMark(hasContent(label) ? help : undefined, label);
  const withHelp = helpMark !== undefined;
  const inlineHint = useInlineHint(hint, withHelp, label);
  // A FieldSuggestion (0.55) is a caption at every size, as text is.
  const hintAsCaption = withHelp
    ? hasContent(inlineHint)
      ? inlineHint
      : undefined
    : isTextHint(hint)
      ? hint
      : isSuggestionHint(hint) || inlineHint !== hint
        ? inlineHint
        : undefined;
  const labelHint = helpMark ?? (hintAsCaption === undefined ? hint : undefined);
  // Locked looks disabled — the dimmed group, the not-allowed cursor, no hover offer —
  // but stays focusable; `disabled` alone also takes the segments out of the tab order.
  const dimmed = disabled || locked;
  const labelled = hasContent(label);
  // `field` is the chrome; a label placed above or in a strip keeps the bare group's
  // own box.
  const field = labelled && labelPlacement === "field";
  const above = labelled && labelPlacement === "above";
  const strip = labelled && labelPlacement === "strip";
  // At Large and Extra large a truncating group wraps instead, the strip too since 0.34
  // (see WRAP_AT_LARGE).
  const wrapAtLarge = overflow === "truncate";
  const hasError = labelled && hasContent(error);
  // Taken off the rest so neither reaches the DOM; `props` keeps them paired, which is
  // what lets the `onChange` below be called with `null` only in the mode that allows it.
  const { allowEmpty: _allowEmpty, onChange: _onChange, caption, semantics: _semantics, ...rest } = restWithMode;
  // Invalid from outside too: a `Field` hands the bare group `aria-invalid`, and the
  // border has to say what the attribute says.
  const outsideInvalid = rest["aria-invalid"] === true || rest["aria-invalid"] === "true";
  const captionId = useId();
  const captionIsLive = typeof caption === "function";
  const captionNode = captionIsLive ? (caption as (v: T | null) => ReactNode)(value) : caption;
  const hasCaption = hasContent(captionNode);
  // The bare group stacks what goes under it in a box of its own (see the return below),
  // so a reason LINE arriving or lifting moves the group into or out of that box and mounts
  // it anew — KS's segment editor at Large, a `commit` group under the setpoint lock. The
  // focused segment hands the focus to the one at its place in the new group (refactor
  // audit 2026-12-08, FLD-1). The bubble's frame round the segments stays in every state
  // (below), so the tooltip form moves nothing.
  const bareStacked =
    !field && !above && !strip && (hasCaption || captionIsLive || hintAsCaption !== undefined || reasonLine);
  const ownGroup = useLockFocusHandover(bareStacked, setGroup);
  const choose = (next: T) => {
    // A locked group swallows the change: it saves on change, and a lock that let the
    // value move and then discarded it would show a state that was never stored.
    if (locked) return;
    if (props.allowEmpty) props.onChange(next === value ? null : next);
    else props.onChange(next);
  };
  // `pressed`: toggle buttons. Every clearable group is; a required one is when it asks
  // (kastlan #47) — the role, and not whether a second press clears, is what this flag
  // decides from here on, so `choose` above still keys off `allowEmpty` alone.
  const pressed = props.allowEmpty === true || props.semantics === "pressed";
  // A radio group is ONE tab stop (the checked radio, else the first) and arrows move
  // the choice — the pattern `role="radiogroup"` promises a screen-reader user. Before
  // 0.7.0 each segment was its own tab stop with no arrow keys. The toggle-button shape
  // is a row of buttons, where separate tab stops are the pattern.
  const tabStop = options.some((o) => o.value === value) ? value : options[0]?.value;
  const onRadioKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = options.length - 1;
    let next: number | null = null;
    const step = horizontalStep(e.key, e.currentTarget);
    if (step !== 0) next = index + step;
    else if (e.key === "ArrowDown") next = index + 1;
    else if (e.key === "ArrowUp") next = index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    next = next < 0 ? last : next > last ? 0 : next;
    // The segments' own parent: the bubble's row inside the group (see `group`).
    const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(":scope > button");
    buttons?.[next]?.focus();
    // Locked: the focus walks (each segment says why on arrival), the choice does not.
    choose(options[next].value);
  };
  const segments = options.map((opt, index) => {
    const active = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role={pressed ? undefined : "radio"}
        aria-checked={pressed ? undefined : active}
        aria-pressed={pressed ? active : undefined}
        // A reason wins over `disabled` (as on Button): reachable, and refusing.
        disabled={disabled && !locked}
        aria-disabled={locked || undefined}
        // On each segment rather than the group: the segment is what takes focus, and
        // a group's description is not read reliably when focus lands inside it.
        aria-describedby={locked ? reasonId : undefined}
        tabIndex={pressed ? undefined : opt.value === tabStop ? 0 : -1}
        onKeyDown={pressed ? undefined : (e) => onRadioKey(e, index)}
        onClick={() => choose(opt.value)}
        className={cn(
          // `truncate` (which carries whitespace-nowrap) rather than letting a
          // label wrap: a segmented control sizes its whole row to the tallest
          // option, so one two-word option — Keksdose feedback #147's "Where I
          // am" — silently doubles the height of every segment beside it.
          //
          // `basis-auto` is what keeps that ellipsis a LAST resort rather than
          // the normal state (Keksdose dev#475). With flex-1's `basis-0`, a
          // shrink-to-fit group (`w-auto`) still resolves to the sum of the
          // labels' widths — and then splits it EQUALLY, so the short option
          // got 66px it did not need and "Where I am" got 66 of the 81 it did:
          // truncated at 1778px of free screen. Basing each segment on its own
          // content and sharing only the LEFTOVER space keeps a full-width
          // group's segments near-equal and an auto-width group's exact.
          //
          // `focus-visible` + `ring-inset`, not `focus` + an outset ring. A ring
          // is a box-shadow that spreads OUTWARD, so on a flush group it painted
          // 2px of ring over both neighbours and over the container's own border
          // — and on a phone it appeared on every TAP, because a tap focuses the
          // button. That is the other half of what live #268's rework saw
          // overlaying the selected segment's boundary. Inset keeps the ring
          // inside the segment it belongs to; focus-visible keeps it for the
          // keyboard, which is the only input that needs it.
          //
          // The ring is the kit's focus frame (0.32, §5): `--focus-ring-width` wide.
          //
          // From Large up the group wraps its ROW first (WRAP_AT_LARGE), so a segment's
          // own text breaks only when one label is wider than a whole row — and then it
          // wraps rather than ending in an ellipsis (`truncate-until-large`, text size
          // §10.17; round 0.34 T1: the sweep read 'confirmVariant="da…' at 360 px).
          overflow === "wrap" ? "whitespace-nowrap" : "min-w-0 truncate-until-large",
          "flex-1 basis-auto rounded px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-inset focus-visible:ring-strong",
          FOCUS_RING_WIDTH,
          size === "sm" && "px-2 py-1 text-xs",
          // In the field chrome: no vertical padding, and the line that makes the
          // field 42px under a strip that clears the label — see CHROME_PAD. `sm`
          // keeps its 12px type here (it used to be overridden to the md line).
          field && CHROME_SEGMENT[size],
          // In the strip placement: a 22px group under a 20px strip — STRIP_SEGMENT.
          strip && STRIP_SEGMENT[size],
          active ? "bg-inverse text-inverse" : "text-secondary hover:bg-hover",
          // No hover fill on a group that cannot be changed — a segment that
          // lights up under the pointer is an offer, and there is none here. Not on
          // the chosen segment: its fill IS its state, and its inverse text would
          // vanish on a transparent hover.
          dimmed && "cursor-not-allowed",
          dimmed && !active && "hover:bg-transparent dark:hover:bg-transparent",
          optionClassName,
          opt.className,
        )}
      >
        {opt.icon == null ? (
          opt.label
        ) : (
          // The icon and the label as one inline box no wider than the segment, which the
          // segment still centres; the LABEL in it ends in the ellipsis (or wraps from Large
          // up). The segment's own `truncate` cannot cut an inline-flex box: it would be
          // clipped whole, the words cut off with no ellipsis. `align-top`: a flex box's
          // baseline is its first item's, here the icon's bottom edge, which would push the
          // line box taller than the segment's line.
          <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 align-top">
            <span aria-hidden className="inline-flex shrink-0 items-center">
              {opt.icon}
            </span>
            <span className={overflow === "wrap" ? undefined : "min-w-0 truncate-until-large"}>{opt.label}</span>
          </span>
        )}
      </button>
    );
  });
  const group = (
    <div
      // The audit's named example of a closed prop list (§"Public API design"): the
      // tour locates a step by CSS SELECTOR, so a component that drops every attribute
      // it was not expecting cannot be spotlighted at all — and Keksdose's rule editor
      // carries a comment explaining that it wraps this group in a bare <div> for
      // exactly that reason.
      //
      // `...rest` first, then the attributes the group cannot do without: a caller
      // hanging an anchor or a test id on the group must not be able to overwrite the
      // radiogroup role or the disabled state by accident. `className` is destructured
      // out entirely and merged through `cn`, so it is never in here.
      {...rest}
      ref={ownGroup}
      role={pressed ? "group" : "radiogroup"}
      aria-label={ariaLabelAttr}
      aria-labelledby={labelled && ariaLabelAttr === undefined ? labelId : rest["aria-labelledby"]}
      aria-invalid={hasError || rest["aria-invalid"] || undefined}
      aria-describedby={
        [
          rest["aria-describedby"],
          hintAsCaption !== undefined && hintCaptionId,
          hasCaption && captionId,
          hasError && errorId,
        ]
          .filter(Boolean)
          .join(" ") || undefined
      }
      // `aria-disabled` on the group as well as on (or `disabled` on) each button: a
      // radio group is what the user is being refused, and a screen reader announcing
      // three separately-disabled radios does not say that.
      aria-disabled={dimmed || undefined}
      className={cn(
        // `gap-0.5` — the same 2px as the container's own padding, so EVERY segment
        // sits in a uniform 2px moat and no two fills ever touch. Flush segments were
        // Keksdose live #268's rework: the pressed segment wears a saturated fill and
        // an unpressed neighbour wears a pale hover fill, and with a shared edge the
        // two rectangles read as one smeared shape — *"the boundary of the selected
        // option and hovering next to it overlays the boundary of the selected
        // button"*. A gap is what makes each segment its own chip; it cannot be
        // undone by a caller's per-option colour, which a hover-only fix could.
        //
        // (The hover fill is the DESKTOP half of that report: Tailwind v4 wraps every
        // `hover:` in `@media (hover: hover)`, so a phone never paints it. The half a
        // phone does see is the focus ring — see the segment's own note below.)
        "inline-flex w-full gap-0.5 rounded-control border border-strong bg-surface p-0.5 shadow-raised",
        // Block-level under the strip, so it adds no line box's leading — STRIP_GROUP.
        strip && STRIP_GROUP,
        overflow === "wrap" && "flex-wrap",
        wrapAtLarge && WRAP_AT_LARGE,
        // The whole group fades, the way every other disabled control in this
        // package does; `cursor-not-allowed` is on the buttons, which is what a
        // pointer is actually over.
        dimmed && "opacity-60",
        // The bare group (no chrome to paint) wears the invalid border itself.
        !field && (outsideInvalid || ((above || strip) && hasError)) && FIELD_INVALID,
        // Inside the field's chrome the group is only a row of segments: no border, no
        // surface, no padding of its own, and the field (not the group) is what dims.
        field && "border-0 bg-transparent p-0 shadow-none opacity-100",
        !labelled && className,
      )}
    >
      {/* The reason's bubble wraps the SEGMENTS, inside the group, not the group: a
          wrapper outside it would become the flex or grid item in the caller's row in the
          group's place, and a `w-full` / `md:w-auto` on the group would size the wrong
          box. This row inherits the group's gap and wrap, so the segments lay out as they
          would in the group itself, and `:scope > button` above finds them.

          In EVERY state (`keepFrame`, an empty label while there is no bubble), as
          LockFrame keeps a field's frame: drawn only while locked, the row moved the
          segments in the tree at each flip and React mounted them anew, so a focused
          segment dropped the focus to <body> (refactor audit 2026-12-08, FLD-1: KS's
          segment editor under the setpoint lock; ChoiceField's segments too). A fragment
          child, so the Tooltip describes nothing itself — each segment points at the
          hidden copy, the way a locked Button does. */}
      <Tooltip
        keepFrame
        label={locked && !reasonLine ? disabledReason : null}
        className="flex min-w-0 flex-1 gap-[inherit] [flex-wrap:inherit]"
      >
        <>
          {segments}
          {locked && !reasonLine && (
            <span id={reasonId} hidden>
              {disabledReason}
            </span>
          )}
        </>
      </Tooltip>
    </div>
  );
  // Rendered whenever the caption is — `aria-live` must be on the element BEFORE its
  // text changes, or the change is not announced — but empty (no height, no margin)
  // when there is nothing to say, so a function caption that returns null for some
  // options leaves no gap. Empty rather than `hidden`: some readers do not announce
  // text that appears inside an element coming back from `display: none`.
  const captionEl =
    hasCaption || captionIsLive ? (
      <p
        id={captionId}
        aria-live={captionIsLive ? "polite" : undefined}
        className={cn("text-caption leading-snug text-muted", hasCaption && "mt-1")}
      >
        {hasCaption ? captionNode : null}
      </p>
    ) : null;
  const errorEl = hasError ? (
    <p id={errorId} className={FIELD_ERROR_CLASS}>
      {error}
    </p>
  ) : null;
  // §4: the FieldHint's words and the lock's reason, under the group, before the caption
  // (standing advice first) and the error (the news). The reason line IS what each
  // segment's `aria-describedby` names.
  const belowEl =
    hintAsCaption !== undefined || reasonLine ? (
      <>
        {hintAsCaption !== undefined && (
          <p id={hintCaptionId} className={FIELD_CAPTION_CLASS}>
            {hintAsCaption}
          </p>
        )}
        {reasonLine && (
          <p id={reasonId} className={DISABLED_REASON_LINE_CLASS}>
            {disabledReason}
          </p>
        )}
      </>
    ) : null;
  if (above) {
    // `relative` so a caller's `sr-only` label cannot escape (sr-only-containment).
    return (
      <div className={cn("relative grid min-w-0 gap-1.5", className)}>
        <div className="flex items-center gap-1">
          {/* A `<label>` with no `htmlFor`: a group is not labelable, so it is named
              by `aria-labelledby` on the group; the element keeps the Field look. */}
          <Label
            id={labelId}
            disabled={dimmed}
            data-error={hasError || undefined}
            className="data-[error=true]:text-danger"
          >
            {label}
          </Label>
          {labelHint}
        </div>
        <div className="min-w-0">
          {group}
          {belowEl}
          {captionEl}
          {errorEl}
        </div>
      </div>
    );
  }
  if (strip) {
    return (
      <LabelStrip labelId={labelId} label={label} hint={labelHint} disabled={dimmed} className={className}>
        {group}
        {belowEl}
        {captionEl}
        {errorEl}
      </LabelStrip>
    );
  }
  if (!field) {
    if (!captionEl && !belowEl) return group;
    // The group keeps its `className`, as without a caption; the wrapper only stacks.
    return (
      <div className="min-w-0">
        {group}
        {belowEl}
        {captionEl}
      </div>
    );
  }
  return (
    // Its own height, not the row's (0.68.2): see `label`. A stretched row leaves the
    // space under the caption or error, as it does under an Input.
    <div className={cn("flex flex-col", className)}>
      {typeof label === "string" && (
        // The label's width as a floor where the group sizes itself (0.68.2, Kurvenschmiede's
        // share dialog, fr "Ce que la personne peut faire" over two short roles): the label
        // is drawn over the chrome, out of flow, so a group narrower than its words cut them
        // at Normal. At Large it stands above in flow and widens the group itself. As
        // SelectWidthFloor: generated content in an unpainted, zero-height box, so a test's
        // `getByText(label)` still finds the one label and nothing is read twice. Wrapping,
        // so a narrow column is not pushed wider than its longest word.
        <span
          aria-hidden
          data-label-floor={label}
          className={cn(
            STATIC_LABEL_TYPE,
            "invisible block h-0 overflow-hidden px-3 large:hidden before:content-[attr(data-label-floor)]",
          )}
        />
      )}
      <FloatingField className="flex flex-col" label={<span id={labelId}>{label}</span>} staticLabel hint={labelHint}>
        <div
          className={cn(
            "flex flex-col justify-center rounded-control border border-subtle bg-surface px-1 shadow-raised",
            CHROME_PAD[size],
            CHROME_MIN_AT_LARGE,
            dimmed && "bg-surface-2 opacity-60",
            hasError && FIELD_INVALID,
            chromeClassName,
          )}
        >
          {group}
        </div>
      </FloatingField>
      {belowEl}
      {captionEl}
      {errorEl}
    </div>
  );
}
