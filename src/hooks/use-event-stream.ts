import { useEffect, useEffectEvent, useState } from "react";
import {
  connectEventStream,
  type EventStreamOptions,
  type EventStreamState,
  type StreamEvent,
} from "../lib/event-stream";

/**
 * A server-sent event stream, open while `url` is set (0.74): `"connecting"`, `"live"` or
 * `"disconnected"`, for `LiveStatus`. `headers` (a bearer token) is read at every
 * (re)connect; `onEvent`, `onUnauthorized` and `headers` may change between renders
 * without a reconnect. A change of `url` or of a number option reconnects.
 *
 * On every event — and on the server's event after a reconnect — refetch what the page
 * shows (`queryClient.invalidateQueries`), batched over a few hundred ms: the stream says
 * that something changed, the queries read what.
 *
 *     const state = useEventStream("/api/changes", {
 *       headers: () => ({ Authorization: `Bearer ${token()}` }),
 *       onEvent: refetchSoon,
 *       onUnauthorized: signOut,
 *     });
 *     <LiveStatus state={state} />
 */
export function useEventStream(url: string | null, options: EventStreamOptions): EventStreamState {
  const [state, setState] = useState<EventStreamState>(url ? "connecting" : "disconnected");
  const onEvent = useEffectEvent((event: StreamEvent) => options.onEvent(event));
  const onUnauthorized = useEffectEvent((status: number) => options.onUnauthorized?.(status));
  const headers = useEffectEvent(() => options.headers?.() ?? {});
  const { baseDelayMs, maxDelayMs, idleTimeoutMs, pauseWhenHidden, fetch } = options;

  useEffect(() => {
    if (!url) return;
    return connectEventStream(
      url,
      { onEvent, onUnauthorized, headers, baseDelayMs, maxDelayMs, idleTimeoutMs, pauseWhenHidden, fetch },
      setState,
    );
  }, [url, baseDelayMs, maxDelayMs, idleTimeoutMs, pauseWhenHidden, fetch]);

  return url ? state : "disconnected";
}
