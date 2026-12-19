import type { ComponentPropsWithRef } from "react";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import type { EventStreamState } from "../lib/event-stream";
import { DEFAULT_LIVE_STATUS_LABELS } from "./live-status-labels";
import { StatusDot, type StatusDotSize, type StatusDotTone } from "./status-dot";

export { DEFAULT_LIVE_STATUS_LABELS };

export interface LiveStatusLabels {
  live: string;
  connecting: string;
  disconnected: string;
}

export interface LiveStatusProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** What `useEventStream` returns. */
  state: EventStreamState;
  size?: StatusDotSize;
  labels?: LabelOverride<LiveStatusLabels>;
}

const TONE: Record<EventStreamState, StatusDotTone> = {
  live: "success",
  connecting: "neutral",
  disconnected: "warning",
};

/**
 * Whether a page is live (0.74): a dot and a word — "Live", "Connecting…", "Not live" —
 * for the state `useEventStream` returns, never the colour alone. A `role="status"`, so a
 * screen reader hears the change: on "Not live" what the page shows may be old.
 */
export function LiveStatus({ state, size, labels: overrides, ...rest }: LiveStatusProps) {
  const labels = useKitLabels("liveStatus", DEFAULT_LIVE_STATUS_LABELS, overrides);
  return <StatusDot role="status" data-state={state} tone={TONE[state]} size={size} label={labels[state]} {...rest} />;
}
