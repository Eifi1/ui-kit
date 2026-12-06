// The English words of ./onboarding-checklist, in a module with no component code: the
// English catalogue (src/i18n/defaults.ts) imports them without the component, so `en` loads
// as one chunk like the other languages (0.34, KS U8).

/** Every string {@link OnboardingChecklist} renders of its own — the `onboarding` namespace
 *  of `<UiKitProvider labels>`, overridable per instance through `labels`. The steps' words
 *  are the app's. */
export interface OnboardingChecklistLabels {
  /** The card's heading when the app gives no `title`. */
  title: string;
  /** How far along, under the heading: "2 of 3 done". */
  progress: (done: number, total: number) => string;
  /** A step's action when the step gives no `actionLabel`. */
  start: string;
  /** Said after a finished step's title, for a screen reader: the tick alone is a picture. */
  doneStep: string;
  /** Said after an open step's title, for a screen reader. */
  openStep: string;
  /** The button that puts the card away on this device. */
  dismiss: string;
}

export const DEFAULT_ONBOARDING_CHECKLIST_LABELS: OnboardingChecklistLabels = {
  title: "Getting started",
  progress: (done, total) => `${done} of ${total} done`,
  start: "Start",
  doneStep: "done",
  openStep: "to do",
  dismiss: "Hide",
};
