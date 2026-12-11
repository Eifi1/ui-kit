import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { Calculator as CalculatorIcon, Delete } from "lucide-react";
import { Popover } from "./popover";
import { cn } from "../lib/cn";
import { FIELD_TOUCH_TEXT } from "./field-base";
import { FOCUS_RING } from "./focus-ring";
import { evaluateExpression, formatResult, isBareAmount, splitLeadingSign } from "../lib/calc";
import { DEFAULT_CALCULATOR_LABELS, useKitLabels, type CalculatorLabels } from "../i18n/kit-labels";

/** Screen-reader names for the calculator panel's own controls — any part of the
 *  kit's `calculator` namespace. Once three optional keys of its own; widened, not
 *  replaced, so every object that type-checked before still does. */
export type CalculatorButtonLabels = Partial<CalculatorLabels>;

export interface CalculatorButtonProps {
  /** Current field text — seeds the keypad so the user can keep calculating
   * from what's already entered. */
  value: string;
  /**
   * Called with the evaluated result whenever the running expression resolves
   * to a number, so the host field tracks the keypad live.
   *
   * `expression` is the TEXT that result came out of — `"-42+50"` for an 8 — and
   * is omitted when there was no calculation (a cleared pad). A host that keeps
   * the sign of its figure OUTSIDE the text (see `AmountInput`'s `negative` /
   * `onNegativeChange`, where a direction toggle owns it) cannot otherwise tell
   * that 8 from a freshly typed one: the first is a sum that came out positive
   * and has to take the direction with it, the second is a magnitude that must
   * leave the direction alone. Hosts whose text carries its own sign can take
   * the one argument and ignore this.
   */
  onChange: (value: string, expression?: string) => void;
  /**
   * Called ONCE per calculator session, with the result the host should keep: on "="
   * (the key, or Enter in the display), and when the panel closes — Escape, a press
   * outside, the trigger — on a result `onChange` reported after the last commit. Never
   * per keystroke: `onChange` is the live channel, this is the one to save on.
   *
   * Not called when the button goes away with its panel open (a lock or `disabled`
   * arriving, the field unmounting): those say the value must not move, and the result
   * stays where `onChange` put it.
   *
   * Refactor audit 2026-10-30, INP-1: the pad had no commit point of its own, and the
   * two field engines guessed in opposite directions. NumberInput never committed a
   * result, so Kurvenschmiede's dialogs saved the number from before the calculation;
   * AmountInput committed every keystroke that resolved, so "100+50" saved 105 on its way
   * to 150, and keksdose's threshold field, `disabled` while it saves, lost its pad to the
   * first of them.
   */
  onCommit?: (value: string) => void;
  className?: string;
  /** The trigger's accessible name; wins over `calculator.open` from the provider. */
  "aria-label"?: string;
  /** Screen-reader names for the panel's own controls. `aria-label` above already
   *  covers the trigger; these three were hardcoded English inside the popover,
   *  which a translating host had no way to reach. */
  labels?: CalculatorButtonLabels;
}

/** Keypad layout (4 columns). The final C/= row is rendered separately. `name` is
 *  the key of the {@link CalculatorLabels} entry that names a non-digit key; a digit
 *  is named by its own glyph. */
type Key = { kind: "ins"; label: string; ins: string; accent?: boolean; name?: KeyName } | { kind: "back" };

type KeyName = "plus" | "minus" | "times" | "divide" | "decimal";

const KEYS: Key[] = [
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
  { kind: "ins", label: "−", ins: "−", accent: true, name: "minus" },
  { kind: "ins", label: "0", ins: "0" },
  { kind: "ins", label: ".", ins: ".", name: "decimal" },
  { kind: "back" },
  { kind: "ins", label: "+", ins: "+", accent: true, name: "plus" },
];

// The kit's one focus frame (text-size §5). Until 0.34 the keys rang in `ring-strong` on
// `focus:`, so a pointer click left a grey ring on the key it pressed (DOC-7).
const KEY_BASE = `flex h-9 items-center justify-center rounded-control text-sm font-medium transition-colors ${FOCUS_RING}`;
// Two key families, two fills: digits sit on the inset surface and darken on
// hover, operators sit a step down on `--bg-active` and lift toward that surface —
// the same split `NumberPadSheet` uses for this keypad on a phone. The tokens
// flip with the theme, so neither needs a `dark:` twin.
//
// 0.33 (docs/colour-roles-harmonization.md §12.2, §12.9): the digits hover onto
// `--bg-active`, 1.11–1.18:1 from the key — `--bg-hover` is mixed against the card and
// sat only 1.04:1 from the well, which in light is the page. The operators rest on
// `--bg-active` rather than `--border`: More contrast steps the border until it is a
// 3:1 LINE, and as a fill under the label that left 2.2–2.7:1.
const KEY_DIGIT = "bg-surface-2 text-primary hover:bg-active";
const KEY_ACCENT = "bg-active text-secondary hover:bg-surface-2";

function seed(initial: string): string {
  const t = initial.trim();
  return t === "-" ? "" : t;
}

function CalculatorPanel({
  initial,
  onChange,
  onEquals,
  labels,
}: {
  initial: string;
  onChange: (value: string, expression?: string) => void;
  /** "=" was pressed on a result: the session's commit point. */
  onEquals: () => void;
  labels: CalculatorLabels;
}) {
  const [expr, setExpr] = useState(() => seed(initial));
  const inputRef = useRef<HTMLInputElement>(null);
  // What the pad SHOWS. Normally the expression it holds — but when the host owns
  // the sign of the figure, the magnitude it hands back is not the whole number:
  // type 50 into a pad opened on an outflow and the host answers "-50". Derived
  // rather than stored, so there is no echo to guard against and a host that
  // ignores `onChange` entirely (a static `value`) still sees its own keystrokes:
  // the pad only defers when the host's text is character-for-character its own
  // last number with a minus in front.
  const host = splitLeadingSign(initial.trim());
  const text = host.sign === "-" && isBareAmount(expr) && host.rest === expr.trim() ? initial.trim() : expr;
  const result = evaluateExpression(text);

  // Focus the display on open so the user can type or hit Enter immediately.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Update the host field whenever the expression resolves to a number; an
  // incomplete expression (e.g. "12+") simply leaves the field untouched. The
  // expression rides along with the result — see `onChange` above.
  const apply = (next: string) => {
    setExpr(next);
    const n = evaluateExpression(next);
    if (n !== null) onChange(formatResult(n), next);
  };

  const clearAll = () => {
    setExpr("");
    onChange("");
  };

  const equals = () => {
    if (result === null) return;
    const out = formatResult(result);
    setExpr(out);
    onChange(out, text);
    onEquals();
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        aria-label={labels.calculation}
        value={text}
        inputMode="decimal"
        onChange={(e) => apply(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            equals();
          }
        }}
        // Arithmetic reads left to right in every script, and a calculator display
        // is right-aligned in every script too — so both stay physical, pinned
        // with `dir="ltr"` rather than mirrored in a right-to-left form.
        dir="ltr"
        className={cn(
          "block w-full rounded-control border border-subtle bg-surface px-2 py-1.5 text-right font-mono text-sm text-primary focus:border-strong focus:ring-strong",
          FIELD_TOUCH_TEXT,
        )}
      />
      <div dir="ltr" className="h-4 pr-1 text-right font-mono text-xs text-placeholder">
        {result !== null && formatResult(result) !== text.trim() ? `= ${formatResult(result)}` : ""}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {KEYS.map((key, i) =>
          key.kind === "back" ? (
            <button
              key="back"
              type="button"
              aria-label={labels.backspace}
              onClick={() => apply(text.slice(0, -1))}
              className={cn(KEY_BASE, KEY_ACCENT)}
            >
              <Delete className="size-4" />
            </button>
          ) : (
            <button
              key={`${key.ins}-${i}`}
              type="button"
              aria-label={key.name ? labels[key.name] : undefined}
              onClick={() => apply(text + key.ins)}
              className={cn(KEY_BASE, key.accent ? KEY_ACCENT : KEY_DIGIT)}
            >
              {key.label}
            </button>
          ),
        )}
        <button
          type="button"
          // "C" is a convention, not a name: read aloud it is the letter.
          aria-label={labels.clear}
          onClick={clearAll}
          className={cn(KEY_BASE, "col-span-2", KEY_ACCENT)}
        >
          C
        </button>
        <button
          type="button"
          aria-label={labels.equals}
          onClick={equals}
          className={cn(
            KEY_BASE,
            // The one chip that inverts against the page. There is no hover token for
            // an inverted fill, so the hover is the chip mixed back toward the
            // surface — a step quieter in either theme, and still a colour, so
            // KEY_BASE's `transition-colors` carries it.
            "col-span-2 bg-inverse text-inverse hover:bg-[color-mix(in_oklab,var(--bg-inverse)_88%,var(--bg-surface))]",
          )}
        >
          =
        </button>
      </div>
    </div>
  );
}

/**
 * The trigger, and the place a session ends. The render in which `open` turns false is
 * the panel closing, however it closed — Escape, a press outside, this button — and
 * that is when a result the pad left unsettled is committed. A component of its own
 * because `open` lives in Popover and reaches only the trigger.
 *
 * Not the panel's unmount: the panel also goes when a lock or `disabled` takes the
 * calculator away, and nothing may commit then. Those unmount this button with it, so no
 * render ever sees `open` turn false.
 */
function CalculatorTrigger({
  open,
  onToggle,
  onClosed,
  buttonRef,
  label,
  className,
}: {
  open: boolean;
  onToggle: () => void;
  onClosed: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
  label: string;
  className?: string;
}) {
  const closed = useEffectEvent(onClosed);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) closed();
    wasOpen.current = open;
  }, [open]);
  return (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={-1}
      onClick={onToggle}
      aria-label={label}
      aria-expanded={open}
      className={cn(
        "flex items-center justify-center text-placeholder transition-colors hover:text-secondary",
        className,
      )}
    >
      <CalculatorIcon className="size-4" />
    </button>
  );
}

/**
 * A calculator icon that opens a small keypad popover anchored to its host
 * field. Designed as a trailing-edge adornment: render it inside the field's
 * `relative` wrapper, positioned absolutely. The keypad seeds from the current
 * field value and writes evaluated results straight back through `onChange`, and
 * commits the session once through `onCommit`.
 */
export function CalculatorButton({
  value,
  onChange,
  onCommit,
  className,
  "aria-label": ariaLabel,
  labels: labelsProp,
}: CalculatorButtonProps) {
  // prop > provider > English, with the name prop folded in as the `open` key it has
  // always been.
  const fromProps = useMemo(
    () => (ariaLabel === undefined ? labelsProp : { ...labelsProp, open: ariaLabel }),
    [ariaLabel, labelsProp],
  );
  const labels = useKitLabels("calculator", DEFAULT_CALCULATOR_LABELS, fromProps);
  // The last result `onChange` reported that no commit has covered yet — what closing
  // the panel commits. Written by the pad's handlers and read when it closes; never
  // rendered, so a ref.
  const unsettled = useRef<string | null>(null);
  const change = (next: string, expression?: string) => {
    unsettled.current = next;
    onChange(next, expression);
  };
  const settle = () => {
    const next = unsettled.current;
    unsettled.current = null;
    if (next !== null) onCommit?.(next);
  };
  return (
    <Popover
      width="14rem"
      labels={{ panel: labels.panel }}
      trigger={({ open, toggle, ref }) => (
        <CalculatorTrigger
          open={open}
          onToggle={toggle}
          onClosed={settle}
          buttonRef={ref}
          label={labels.open}
          className={className}
        />
      )}
    >
      {() => <CalculatorPanel initial={value} onChange={change} onEquals={settle} labels={labels} />}
    </Popover>
  );
}
