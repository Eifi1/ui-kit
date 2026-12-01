// The English words of ./query-state, in a module with no component code (as
// ./error-boundary-labels): the English catalogue imports them without the component.

import type { QueryStateLabels } from "./query-state";

/** 0.67: `QueryState` and `CardPending` in English — the feedback page's words for the same
 *  two cards (`feedbackPublic.offlineHint`, `loadFailed`) and the error boundary's
 *  (`offlineTitle`, `retry`), so a read with nothing to draw says the same everywhere. */
export const DEFAULT_QUERY_STATE_LABELS: QueryStateLabels = {
  offlineTitle: "You’re offline",
  offlineHint: "This needs a connection. It loads as soon as you’re back online.",
  failed: "That didn’t load.",
  retry: "Try again",
};
