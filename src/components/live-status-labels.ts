// The English words of ./live-status, in a module with no component code (as
// ./play-controls-labels): the English catalogue imports them without the component.

import type { LiveStatusLabels } from "./live-status";

/** 0.74: `LiveStatus` in English — the state of a live stream (`useEventStream`). */
export const DEFAULT_LIVE_STATUS_LABELS: LiveStatusLabels = {
  live: "Live",
  connecting: "Connecting…",
  disconnected: "Not live",
};
