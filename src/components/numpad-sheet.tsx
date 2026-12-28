import { Delete } from "lucide-react";
import { useLayoutEffect, useMemo, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { cn } from "../lib/cn";
import { FOCUS_RING } from "./focus-ring";
import { BottomSheet } from "./bottom-sheet";
import { evaluateExpression, formatResult, sanitizeLive } from "../lib/calc";
import { localizeMark } from "../lib/decimal-marks";
import { DEFAULT_CALCULATOR_LABELS, useKitLabels, type CalculatorLabels } from "../i18n/kit-labels";

/**
 * A full calculator keypad rendered as a bottom sheet — the mobile counterpart to
 * the desktop {@link CalculatorButton} popover, and the replacement for the old
 * under-the-field operator bar (`MathKeys`, feedback #334).
 *
 * A native app (YNAB) can swap the system keyboard for its own keypad; a PWA
 * cannot — but it CAN suppress the OS keyboard with `inputMode="none"` on the
 * host field and paint its own keypad in the freed space. So the host input keeps
 * real focus/caret/selection + the existing value/commit contract, while this
 * sheet drives it: digits + operators + a live `= …` preview, evaluated through
 * the shared {@link evaluateExpression} engine. Desktop is untouched (it keeps the
 * native keyboard and the calculator popover); the host gates this to mobile.
 *
 * Buttons commit through the host's `onChange`/blur, so the sheet is stateless —
 * the field text is the single source of truth. `onPointerDown` preventDefault on
 * the root keeps the host input focused (caret stays, keyboard stays hidden) as
 * the user taps keys; the buttons' `onClick` still fires.
 */
/** Names for the pad itself and its four non-digit keys. The first four are
 *  screen-reader names; `done` is the one string here that is READ OFF THE SCREEN —
 *  the brand-filled primary button — and it was a hardcoded English literal while
 *  its three neighbours each took an override, so a German phone showed "Done"
 *  among German labels with no prop able to change it. */
export interface NumberPadSheetLabels extends Partial<CalculatorLabels> {
  /** The pad's own name — the `calculator.panel` key under its older name here. */
  pad?: string;
  backspace?: string;
  clear?: string;
  equals?: string;
  /** Visible text on the primary key, not an `aria-label`. */
  done?: string;
}

type PadKey = { kind: "ins"; label: string; ins: string; accent?: boolean; name?: PadKeyName } | { kind: "back" };

/** The {@link CalculatorLabels} key naming a non-digit key; digits are their glyph. */
type PadKeyName = "plus" | "minus" | "times" | "divide" | "decimal";

// Insert chars `sanitizeLive` keeps as they are (`× ÷` and ASCII `+ - * /`; it maps the
// unicode minus `−` to "-" since 0.51.7, INP-3), so minus inserts the ASCII "-" its
// field shows while the key shows the nicer glyph. The evaluator normalises `× ÷` back
// to `* /`.
const PAD_KEYS: PadKey[] = [
  { kind: "ins", label: "7", ins: "7" },
  { kind: "ins", label: "8", ins: "8" },
  { kind: "ins", label: "9", ins: "9" },
  { kind: "ins", label: "÷", ins: "÷", accent: true, name: "divide" },
  { kind: "ins", label: "4", ins: "4" },
  { kind: "ins", label: "5", ins: "5" },
  { kind: "ins", label: "6", ins: "6" },
  { kind: "ins", label: "×", ins: "×", accent: true, name: "times" },
  { kind: "ins", label: "1", ins: "1" },
  { kind: "ins", label: "2", ins: "2" },
  { kind: "ins", label: "3", ins: "3" },
  { kind: "ins", label: "−", ins: "-", accent: true, name: "minus" },
  { kind: "ins", label: ".", ins: ".", name: "decimal" },
  { kind: "ins", label: "0", ins: "0" },
  { kind: "back" },
  { kind: "ins", label: "+", ins: "+", accent: true, name: "plus" },
];

/** Every key's shape — including the thing this pad used to delete without replacing.
 *
 *  `focus:outline-none` alone is not a style choice, it is the removal of the only
 *  signal a keyboard user has; on a 4×4 grid of identical tiles it leaves no way at all
 *  to tell which key Enter is about to press (the audit's §a11y, and the same defect as
 *  the dropdown search box).
 *
 *  `focus-visible` and `ring-inset`, for the two reasons {@link ToggleGroup} already
 *  writes down. This is a touch control first, and a plain `focus:` ring paints itself
 *  on every TAP, because a tap focuses the button. And the keys sit 6px apart, which is
 *  thinner than an outward ring plus the neighbour it would spill onto — inset keeps the
 *  ring inside the key it describes.
 *
 *  --brand rather than --border-strong: the operator keys are filled with a step of the
 *  ink, and a ring in the colour of the thing it surrounds is not an indicator. */
const PAD_BTN = `flex h-14 items-center justify-center rounded-[calc(var(--radius-control)*4/3)] text-lg font-medium transition-transform select-none focus:outline-none ${FOCUS_RING} focus-visible:ring-inset active:scale-[0.97]`;
// Digits on the well, operators a step down on `--bg-active`, each pressing toward the
// other. `--bg-active`, not `--border` (0.33, docs/colour-roles-harmonization.md §12.9):
// More contrast steps the border until it is a 3:1 LINE, and as a fill under the label
// that left 2.7–3.3:1; `--bg-active` carries the ink at 7:1 and up at both levels.
const PAD_DIGIT = "bg-surface-2 text-primary active:bg-active";
const PAD_ACCENT = "bg-active text-primary active:bg-surface-2";

export interface NumberPadSheetProps {
  value: string;
  /** Fired with the raw (sanitised) field text on every key — same contract as
   * the host field's own `onChange`. */
  onChange: (value: string) => void;
  /** The host `<input>`, showing `value`. With it, a key edits where the field's caret is,
   *  as a keyboard does: it inserts there, replaces a selection, and backspace deletes the
   *  selection or the character before the caret, which stays at the edit. The text then
   *  comes back exactly as the key left it, unsanitized, like the input's own `onChange`.
   *  Without it (or while the field has no focus) keys append and delete at the end. */
  field?: RefObject<HTMLInputElement | null>;
  /** The glyph on the decimal key — "," where the host shows a comma (AmountInput
   *  in fr-CH, kastlan 40). With "," the key inserts a comma and the text is handed
   *  back unsanitized, for the host to read by its locale (keksdose G1). */
  decimalMark?: "." | ",";
  /** "=": the evaluated result, dot-decimal. Default `onChange`. A host that reads
   *  typed text by the locale's marks takes it apart from keystrokes, since a result
   *  like "1.234" is a decimal and never a grouped thousand. */
  onResult?: (value: string) => void;
  /** Fired on "Done": the host blurs the input, which commits (evaluates) and
   * unmounts the sheet via its existing blur handler. */
  onDone: () => void;
  /** Optional field label, echoed in the sheet header so the user still knows
   * which field they're editing when the sheet covers it. */
  label?: ReactNode;
  /** Names for the pad itself and its non-digit keys — screen-reader names, except
   * `done`, which is the visible text on the primary key. Merged over `calculator`
   * from `<UiKitProvider labels>`: this is the same keypad as `CalculatorButton`'s,
   * on a phone, and one translation covers both. Digits need no name — their glyph
   * IS the name; the operators do (see {@link CalculatorLabels.plus}). */
  labels?: NumberPadSheetLabels;
}

/** A key's edit: the text it left, and where in it the caret stands. */
interface PadEdit {
  text: string;
  caret: number;
}

/** The field's selection, while it has the focus and shows `value`; else `null`. */
function selectionIn(input: HTMLInputElement | null | undefined, value: string): { start: number; end: number } | null {
  if (!input || input.ownerDocument.activeElement !== input || input.value !== value) return null;
  const { selectionStart: start, selectionEnd: end } = input;
  return start === null || end === null ? null : { start, end };
}

/**
 * Where the caret goes in what the field shows after an edit. That is the edit's own text,
 * unless the host dropped something from it (a second decimal point): then after what is
 * left of the text before the caret, or as far from the end as it was.
 */
function caretAfter({ text, caret }: PadEdit, shown: string, mark: "." | ","): number {
  if (shown === text) return caret;
  const before = localizeMark(sanitizeLive(text.slice(0, caret)), mark);
  return shown.startsWith(before) ? before.length : Math.max(0, shown.length - (text.length - caret));
}

export function NumberPadSheet({
  value,
  onChange,
  onDone,
  label,
  labels,
  decimalMark = ".",
  onResult,
  field,
}: NumberPadSheetProps) {
  // `pad` is this sheet's older spelling of `panel`, so it is folded in as that.
  const fromProps = useMemo(() => {
    if (!labels) return undefined;
    const { pad, ...rest } = labels;
    return pad === undefined ? rest : { ...rest, panel: pad };
  }, [labels]);
  const text = useKitLabels("calculator", DEFAULT_CALCULATOR_LABELS, fromProps);

  // NO `useBodyScrollLock`, and that is the point of the control (Keksdose live
  // #317: *"Background not scrollable when the amount input calculator field is
  // open"*).
  //
  // This sheet is a KEYBOARD, not a dialog. It is opened by focusing a field and
  // exists only because a PWA cannot swap the system keyboard for its own — so it
  // suppresses the OS keyboard with `inputMode="none"` and paints itself in the
  // freed space. An OS keyboard does not freeze the page behind it; it takes the
  // bottom of the screen and leaves you free to scroll what is left, which is how
  // you reach the field you are typing into when the keys cover it.
  //
  // Locking here made the page unreachable at exactly the moment it matters most:
  // correcting a receipt total against the running line sum, where the figure you
  // are comparing against sits below the keypad. The other four holders of that
  // hook are all modal — `Modal`, `PickerSheet`, `FullBleedDialog`, the DataTable
  // row dialog — and they stay locked, because for them the page behind is not
  // part of the task.
  //
  // The pad still does not scroll ITSELF away under a stray drag: the root's
  // `onPointerDown` preventDefault (below) keeps the host input focused and eats
  // the gesture on the sheet, so a touch that starts on a key is not a page scroll.

  // ── NO focus trap either, and for a harder reason than the scroll lock ────────
  //
  // Wave 3 put `useFocusTrap` on every overlay in this package. This one is the
  // exception, and it is not an oversight to be tidied up later: a trap here would
  // DELETE THE COMPONENT IT WAS PROTECTING. Both hosts render the pad with
  // `showNumpad = isMobile && !disabled && focused`, where `focused` is the host
  // input's own focus state. Moving focus into the pad blurs that input, the host
  // sets `focused` false, and the pad unmounts — on mount, before a single key can be
  // pressed. The blur also COMMITS, so the trap would evaluate a half-typed
  // expression on the way out.
  //
  // That is the contract, not an accident of it. This sheet exists because a PWA
  // cannot swap the system keyboard for its own: the host keeps real focus, caret and
  // selection while `inputMode="none"` suppresses the OS keys, and the root's
  // `onPointerDown` preventDefault below is there for the same reason. The pad is
  // `role="group"`, not a dialog. A keyboard does not trap focus; it is what you type
  // WITH.
  //
  // What was genuinely missing is a way OUT that is not a tap. A layer on the kit's
  // Escape stack and not a handler on the sheet, because the sheet never has the focus
  // a keydown would bubble from — the host does, and the host is not this component.
  // Escape does what the Done key does rather than cancelling, because committing on
  // blur is the host's contract and a cancel would have to be the host's to offer.
  //
  // Inside a `Modal` the pad opened over the dialog, so the stack hands the first
  // Escape to the pad and the next to the dialog (Wave 2, DUP-1). It used to be the
  // other way round, written down here as the limit: the dialog's own handler stopped
  // the key before a document listener saw it, and the press closed the dialog.
  //
  // All three (no lock, no trap, the Escape layer) are the shared frame's `modal={false}`
  // (BottomSheet, 0.66, whose modal kind is AttachButton's chooser). So are the two things
  // a keyboard does that the pad did not (0.66.3, use-numpad-room.ts): it takes its room
  // from the screen, so the field and the dialog holding it stay above the keys (keksdose
  // live #541), and it is put away — Done — when the app goes to the background, so
  // Android has no focused field to raise its own keyboard over it on return (live #544).

  const result = evaluateExpression(value);
  const preview = result !== null && formatResult(result) !== value.trim() ? `= ${formatResult(result)}` : "";

  // With a "," mark the host keeps the typist's own text (AmountInput, keksdose G1):
  // the key inserts the comma it shows, and the host, not this pad, decides which mark
  // is the decimal one — sanitizing here would fold a grouping "." into a decimal.
  // Given its `field`, the host reads the text whatever the mark: folding here would turn
  // the grouping "," of a pasted "1,234.5" into the decimal point.
  const [edit, setEdit] = useState<PadEdit | null>(null);
  // The new text moves the caret to the field's end; put it back at the edit before the
  // paint. An edit is a new object per key, so this runs once a key, a dropped one too.
  useLayoutEffect(() => {
    const input = field?.current;
    if (!edit || !input) return;
    const at = caretAfter(edit, input.value, decimalMark);
    input.setSelectionRange(at, at);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per edit, never for a new mark or ref
  }, [edit]);
  /** Replaces `value` from `from` to `to`, and leaves the caret after the new characters. */
  const editAt = (from: number, to: number, ch: string) => {
    const text = value.slice(0, from) + ch + value.slice(to);
    setEdit({ text, caret: from + ch.length });
    onChange(text);
  };

  const insert = (key: string) => {
    const ch = key === "." ? decimalMark : key;
    const at = selectionIn(field?.current, value);
    if (at) editAt(at.start, at.end, ch);
    else onChange(decimalMark === "," ? value + ch : sanitizeLive(value + ch));
  };
  const backspace = () => {
    const at = selectionIn(field?.current, value);
    if (!at) onChange(value.slice(0, -1));
    else if (at.start !== at.end) editAt(at.start, at.end, "");
    else if (at.start > 0) editAt(at.start - 1, at.start, "");
  };
  const clearAll = () => onChange("");
  const equals = () => {
    if (result !== null) (onResult ?? onChange)(formatResult(result));
  };

  return (
    // The frame is a kit layer and the bottom layer a docked tour card stays clear of
    // (0.50, docs/tours-harmonization.md §11.6), portalled and padded for the home
    // indicator.
    <BottomSheet
      modal={false}
      onClose={onDone}
      role="group"
      aria-label={text.panel}
      // Keep the host input focused when tapping the pad: preventDefault on
      // pointerdown blocks the focus/blur, while the buttons' click still fires.
      onPointerDown={(e) => e.preventDefault()}
      className="px-2 pt-2 shadow-[0_-4px_24px_rgba(0,0,0,0.12)]"
    >
      {/* Header display: which field + the running expression and live result, so
          the value stays visible even when the sheet covers the field. */}
      <div className="flex items-end justify-between gap-3 px-2 pb-2">
        {label != null && <span className="truncate pb-1 text-xs font-medium text-money-neutral">{label}</span>}
        {/* At the logical end, opposite the label; the figures themselves stay
            left-to-right and right-aligned, like the desktop calculator's. */}
        <div className="ms-auto min-w-0">
          <div dir="ltr" className="truncate text-right font-mono text-lg leading-tight text-primary">
            {value || "0"}
          </div>
          <div dir="ltr" className="h-4 text-right font-mono text-xs text-money-neutral">
            {preview}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {PAD_KEYS.map((key, i) =>
          key.kind === "back" ? (
            <button
              key="back"
              type="button"
              aria-label={text.backspace}
              onClick={backspace}
              className={cn(PAD_BTN, PAD_ACCENT)}
            >
              <Delete className="size-5" />
            </button>
          ) : (
            <button
              key={`${key.ins}-${i}`}
              type="button"
              aria-label={key.name ? text[key.name] : key.label}
              onClick={() => insert(key.ins)}
              className={cn(PAD_BTN, key.accent ? PAD_ACCENT : PAD_DIGIT)}
            >
              {key.kind === "ins" && key.name === "decimal" ? decimalMark : key.label}
            </button>
          ),
        )}
      </div>

      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        <button type="button" aria-label={text.clear} onClick={clearAll} className={cn(PAD_BTN, PAD_ACCENT)}>
          C
        </button>
        <button type="button" aria-label={text.equals} onClick={equals} className={cn(PAD_BTN, PAD_ACCENT)}>
          =
        </button>
        <button
          type="button"
          onClick={onDone}
          // The one key whose own fill is --brand, so it rings in the colour that fill
          // was chosen to be legible against instead (tailwind-merge keeps the later
          // ring colour). A --brand ring here would be present in the DOM and invisible
          // on screen, which is the defect this change exists to fix.
          className={cn(
            PAD_BTN,
            "col-span-2 bg-brand text-brand-contrast focus-visible:ring-brand-contrast active:bg-brand-hover",
          )}
        >
          {text.done}
        </button>
      </div>
    </BottomSheet>
  );
}
