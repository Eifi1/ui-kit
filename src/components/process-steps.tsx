import { Check, Clock } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { cn } from "../lib/cn";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { DEFAULT_PROCESS_STEPS_LABELS } from "./process-steps-labels";

export { DEFAULT_PROCESS_STEPS_LABELS };

/**
 * Where a process stands at one step.
 *
 * - `done`: the step is behind it.
 * - `active`: it is at this step now (`aria-current="step"`).
 * - `warning`: the step is open, and something is wrong (a receipt nobody fetched).
 * - `halted`: the process stopped here and goes no further on its own (quarantine).
 * - `skipped`: the process never got here, and will not unless someone restarts it.
 * - `pending`: still to come.
 */
export type ProcessStepState = "done" | "active" | "warning" | "halted" | "skipped" | "pending";

export interface ProcessStep {
  key: string;
  /** The step's name ("Uploaded"). Plain text: it is read out with the step's state, and
   *  the dots' summary names it. */
  label: string;
  state: ProcessStepState;
  /** When it happened, formatted by the app ("13.12. 01:56:40"). `variant="full"` only. */
  time?: ReactNode;
  /** A short note under it ("939 KB, checksum matches"); it may wrap. `variant="full"` only. */
  detail?: ReactNode;
}

export interface ProcessStepsLabels {
  /** Each state in words, read out after the step's name: a state is never told by its
   *  colour alone. */
  states: Record<ProcessStepState, string>;
  /** The dots' summary, first: "7 of 9 done". */
  summary: (done: number, total: number) => string;
  /** One step and its state: "Receipt collected: open with a problem". The dots' summary
   *  adds one for each step that is `active`, `warning` or `halted`. */
  stepState: (step: string, state: string) => string;
  /** Between the summary's parts: ", " (Chinese "，"). */
  separator: string;
}

export interface ProcessStepsProps {
  steps: ProcessStep[];
  /**
   * `full` (default), for a detail page: each step's mark, name, time and note, the marks
   * joined by a line. `dots`, for a table cell: a 10px dot a step and no text, and for a
   * screen reader one sentence ("7 of 9 done, Receipt collected: open with a problem").
   * Put the words a sighted reader needs beside the dots yourself ("Receipt not
   * collected").
   */
  variant?: "full" | "dots";
  /**
   * `full` only. `auto` (default): side by side while each step gets 6rem of the row,
   * else one under the other — measured, so a phone, a narrow column and Large text all
   * stack the steps instead of scrolling them or cutting their names. Nine steps stand
   * side by side from 864px at Normal, 1080px at Large.
   */
  orientation?: "auto" | "horizontal" | "vertical";
  /** Names the list ("Path of R1-T001_0001.dat"). */
  "aria-label"?: string;
  className?: string;
  labels?: LabelOverride<ProcessStepsLabels>;
}

/**
 * The narrowest a step may get side by side, in rem: room for a long one-word name, whole.
 * "Vereinheitlicht" in the step's 14px medium is 90px at Normal and 113px at Large (5.6rem);
 * nine columns at 6rem less their share of the gaps are 90.7px and 113.3px. Until 0.74.1 this
 * was 7.5rem, a guess, which stacked nine steps in a 1340px laptop's card beside the sidebar.
 */
const MIN_STEP_REM = 6;

/** A step the process got to: the line INTO it is solid. */
function reached(state: ProcessStepState): boolean {
  return state === "done" || state === "active" || state === "halted";
}

/**
 * The path of a process through fixed steps, only shown — a file from measured to
 * deleted, an order from placed to delivered. Unlike `WizardStepper`, which knows a
 * current step only, each step has a state of its own (one can be done while an earlier
 * one waits), and may carry a time and a note.
 *
 * The line between two steps is solid up to the last step the process reached (`done`,
 * `active`, `halted`) and dashed after it, `warning` included: an open step with a
 * problem has not been reached. Each state has its own shape as well as its colour: a
 * filled circle (done, active), a ring (warning), a square (halted), a dotted ring
 * (skipped), a dashed ring (pending).
 */
export function ProcessSteps({
  steps,
  variant = "full",
  orientation = "auto",
  "aria-label": ariaLabel,
  className,
  labels: overrides,
}: ProcessStepsProps) {
  const labels = useKitLabels("processSteps", DEFAULT_PROCESS_STEPS_LABELS, overrides);
  if (variant === "dots") return <ProcessStepDots steps={steps} labels={labels} className={className} />;
  return (
    <FullSteps steps={steps} orientation={orientation} ariaLabel={ariaLabel} labels={labels} className={className} />
  );
}

/** The dots' sentence: "7 of 9 done, Recognised: halted, Receipt collected: open with a
 *  problem". */
function processStepsSummary(steps: ProcessStep[], labels: ProcessStepsLabels): string {
  const done = steps.filter((s) => s.state === "done").length;
  const notes = steps
    .filter((s) => s.state === "active" || s.state === "warning" || s.state === "halted")
    .map((s) => labels.stepState(s.label, labels.states[s.state]));
  return [labels.summary(done, steps.length), ...notes].join(labels.separator);
}

function ProcessStepDots({
  steps,
  labels,
  className,
}: {
  steps: ProcessStep[];
  labels: ProcessStepsLabels;
  className?: string;
}) {
  return (
    <span
      data-slot="process-steps"
      data-variant="dots"
      className={cn("inline-flex max-w-full align-middle", className)}
    >
      <span className="sr-only">{processStepsSummary(steps, labels)}</span>
      {/* `flex-wrap`: in a cell narrower than the row of dots (a phone, Large text) they go on
          in a second row, as words would, rather than push the table past its box. */}
      <span aria-hidden="true" className="inline-flex flex-wrap items-center gap-1">
        {steps.map((step) => (
          <span key={step.key} data-state={step.state} className={cn("size-2.5 shrink-0", DOT[step.state])} />
        ))}
      </span>
    </span>
  );
}

const DOT: Record<ProcessStepState, string> = {
  done: "rounded-full bg-success",
  active: "rounded-full bg-brand ring-3 ring-brand/25",
  warning: "rounded-full border-2 border-warning-strong bg-warning-soft",
  halted: "rounded-[2px] bg-warning",
  skipped: "rounded-full border-2 border-dotted border-strong",
  pending: "rounded-full border-2 border-strong",
};

function FullSteps({
  steps,
  orientation,
  ariaLabel,
  labels,
  className,
}: {
  steps: ProcessStep[];
  orientation: "auto" | "horizontal" | "vertical";
  ariaLabel?: string;
  labels: ProcessStepsLabels;
  className?: string;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const fits = useFitsSideBySide(listRef, steps.length, orientation === "auto");
  const vertical = orientation === "vertical" || (orientation === "auto" && !fits);
  return (
    <ol
      ref={listRef}
      aria-label={ariaLabel}
      data-slot="process-steps"
      data-variant="full"
      data-orientation={vertical ? "vertical" : "horizontal"}
      className={cn(vertical ? "flex flex-col" : "grid gap-x-1.5", className)}
      style={vertical ? undefined : { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, i) => {
        const next = steps[i + 1];
        const line = next && <Line solid={reached(next.state)} vertical={vertical} />;
        const text = <StepText step={step} labels={labels} />;
        return (
          <li
            key={step.key}
            data-state={step.state}
            aria-current={step.state === "active" ? "step" : undefined}
            className={vertical ? "flex gap-3" : "flex min-w-0 flex-col"}
          >
            {vertical ? (
              <>
                <span aria-hidden="true" className="flex shrink-0 flex-col items-center">
                  <Mark state={step.state} />
                  {line}
                </span>
                <span className={cn("flex min-w-0 flex-col pt-1", next && "pb-4")}>{text}</span>
              </>
            ) : (
              <>
                <span aria-hidden="true" className="flex items-center gap-1.5">
                  <Mark state={step.state} />
                  {line}
                </span>
                <span className="mt-2 flex min-w-0 flex-col">{text}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * A step's words in a column as narrow as 6rem. Each part hyphenates at the page's `lang`
 * ("Fachverant-wortung" in a de-CH app) before `break-words` cuts a word anywhere, which is
 * left for what has no syllables: a key, a path (0.74.2: the detail and the time had only
 * `break-words`, so a long name in a detail broke "Fachverantwortun" / "g").
 */
function StepText({ step, labels }: { step: ProcessStep; labels: ProcessStepsLabels }) {
  const trouble = step.state === "warning" || step.state === "halted";
  return (
    <>
      <span className="sr-only">{labels.stepState(step.label, labels.states[step.state])}</span>
      <span
        aria-hidden="true"
        className={cn("text-sm font-medium break-words hyphens-auto", trouble ? "text-warning" : "text-primary")}
      >
        {step.label}
      </span>
      {step.time != null && step.time !== "" && (
        <span className={cn("text-xs break-words hyphens-auto", trouble ? "text-warning" : "text-secondary")}>
          {step.time}
        </span>
      )}
      {step.detail != null && step.detail !== "" && (
        <span className="text-xs break-words hyphens-auto text-muted">{step.detail}</span>
      )}
    </>
  );
}

// The square's corner is a fixed 4px (2px a dot), not a corporate design's `rounded-*` role:
// a design with round corners would turn the square back into a circle, and halted could
// then be told from done by its colour alone.
const MARK: Record<ProcessStepState, string> = {
  done: "rounded-full bg-success text-success-contrast",
  active: "rounded-full bg-brand text-brand-contrast ring-4 ring-brand/25",
  warning: "rounded-full border-2 border-warning-strong bg-warning-soft text-warning",
  halted: "rounded-[4px] bg-warning text-warning-contrast",
  skipped: "rounded-full border-2 border-dotted border-strong",
  pending: "rounded-full border-2 border-dashed border-strong text-muted",
};

function Mark({ state }: { state: ProcessStepState }) {
  return (
    <span data-mark={state} className={cn("flex size-7 shrink-0 items-center justify-center", MARK[state])}>
      {state === "done" && <Check className="size-4" strokeWidth={3} />}
      {state === "active" && <span className="size-2 rounded-full bg-current" />}
      {(state === "warning" || state === "halted") && <Bang />}
      {state === "pending" && <Clock className="size-4" strokeWidth={2} />}
    </span>
  );
}

/** An exclamation mark drawn like the lucide icons beside it (lucide has none on its own). */
function Bang() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
      <path d="M12 6v8" />
      <path d="M12 18.5v.5" />
    </svg>
  );
}

function Line({ solid, vertical }: { solid: boolean; vertical: boolean }) {
  return (
    <span
      data-line={solid ? "solid" : "dashed"}
      className={cn(
        "flex-1",
        vertical ? "my-1 min-h-3 w-0" : "h-0 min-w-2",
        solid
          ? vertical
            ? "w-0.5 bg-success"
            : "h-0.5 bg-success"
          : vertical
            ? "border-l-2 border-dashed border-strong"
            : "border-t-2 border-dashed border-strong",
      )}
    />
  );
}

/**
 * Whether `count` steps fit side by side in the list's width, MIN_STEP_REM each — read
 * before paint and again whenever the list's box changes. The rem is read from the root, so
 * Large text, which raises it, stacks the steps sooner. With no width to read (a test's DOM,
 * a hidden tab) the steps stay side by side.
 */
function useFitsSideBySide(ref: RefObject<HTMLElement | null>, count: number, measure: boolean): boolean {
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!measure || !el) return;
    const update = () => {
      const width = el.clientWidth;
      if (width === 0) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setFits(width >= count * MIN_STEP_REM * rem);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, count, measure]);
  return fits;
}
