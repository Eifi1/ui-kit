// The English words of ./process-steps, in a module with no component code (as
// ./play-controls-labels): the English catalogue imports them without the component.

import type { ProcessStepsLabels } from "./process-steps";

/** 0.74: `ProcessSteps` in English — each state in words, and the dots' summary. */
export const DEFAULT_PROCESS_STEPS_LABELS: ProcessStepsLabels = {
  states: {
    done: "done",
    active: "in progress",
    warning: "open with a problem",
    halted: "halted",
    skipped: "not reached",
    pending: "not yet",
  },
  summary: (done, total) => `${done} of ${total} done`,
  stepState: (step, state) => `${step}: ${state}`,
  separator: ", ",
};
