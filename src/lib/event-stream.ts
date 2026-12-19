/**
 * Server-sent events with an Authorization header (0.74).
 *
 * The browser's `EventSource` cannot send a header, so a stream behind a bearer token is
 * read with `fetch` and parsed here, by the WHATWG rules for `text/event-stream`. Lifted
 * from an app that moved from asking every 10 seconds to being told; nothing in it knows
 * that app.
 *
 * What the server should do: send an event on every (re)connect (`event: ready`), since
 * what happened while the client was away was not sent to it; ping with a comment line
 * (`: ping`) every ~15 s, which keeps proxies from closing a quiet stream and this side's
 * watchdog from calling it dead; honour `Last-Event-ID` if it can resend. Answer
 * `Content-Type: text/event-stream` (anything else is retried as a failure), 401 or 403 to
 * stop the stream for a signed-out user (`onUnauthorized`), 204 to stop it for good.
 */

export type EventStreamState = "connecting" | "live" | "disconnected";

export interface StreamEvent {
  /** The `event:` field; `"message"` when the server sent none. */
  event: string;
  data: string;
  /** The last `id:` seen on this stream so far, if any. */
  lastEventId?: string;
}

/** Incremental parser for `text/event-stream`: feed it text as it arrives. */
export class SseParser {
  /** The last `id:` the server sent; sent back as `Last-Event-ID` on a reconnect. */
  lastEventId: string | undefined;
  /** The server's `retry:` in ms, once it sent one. */
  retry: number | undefined;
  private rest = "";
  private eventType = "";
  private dataLines: string[] = [];

  push(text: string): StreamEvent[] {
    const events: StreamEvent[] = [];
    this.rest += text;
    // A line ends at \r\n, \n or \r. A trailing \r may be the first half of a \r\n: keep it.
    const lines = this.rest.split(/\r\n|\n|\r(?!$)/);
    this.rest = lines.pop() ?? "";
    for (const line of lines) {
      if (line === "") {
        if (this.dataLines.length > 0) {
          events.push({
            event: this.eventType || "message",
            data: this.dataLines.join("\n"),
            lastEventId: this.lastEventId,
          });
        }
        this.eventType = "";
        this.dataLines = [];
        continue;
      }
      if (line.startsWith(":")) continue; // a comment: the server's keep-alive
      const colon = line.indexOf(":");
      const field = colon === -1 ? line : line.slice(0, colon);
      let value = colon === -1 ? "" : line.slice(colon + 1);
      if (value.startsWith(" ")) value = value.slice(1);
      if (field === "event") this.eventType = value;
      else if (field === "data") this.dataLines.push(value);
      else if (field === "id" && !value.includes("\0")) this.lastEventId = value;
      else if (field === "retry" && /^\d+$/.test(value)) this.retry = Number(value);
    }
    return events;
  }

  /**
   * Drop an event half received when its connection ended. The spec discards it; carried
   * over, its lines would join the next stream's first event. `lastEventId` and `retry`
   * stay: they are what the reconnect needs.
   */
  reset(): void {
    this.rest = "";
    this.eventType = "";
    this.dataLines = [];
  }
}

export interface EventStreamOptions {
  /** Read at every (re)connect, so a renewed token is picked up. */
  headers?: () => Record<string, string>;
  onEvent: (event: StreamEvent) => void;
  /** The server said 401 or 403: the stream gives up instead of reconnecting forever. */
  onUnauthorized?: (status: number) => void;
  /** The first wait after a failure, unless the server sent `retry:`; it doubles up to
   *  `maxDelayMs`, each wait between half and all of it. Default 1 s. */
  baseDelayMs?: number;
  /** Default 30 s. */
  maxDelayMs?: number;
  /** No byte for this long counts as a dead connection. Default 45 s: three of the
   *  server's 15 s pings. */
  idleTimeoutMs?: number;
  /** Close while the page is hidden, reconnect when it shows again. Default `true`. */
  pauseWhenHidden?: boolean;
  /** For a test or a demo. Keep it the same function between renders (`useEventStream`
   *  reconnects when it changes). */
  fetch?: typeof fetch;
}

/** Keeps a stream open until the returned function is called, reconnecting after every
 *  failure, and reports its state. `useEventStream` is this for a component. */
export function connectEventStream(
  url: string,
  options: EventStreamOptions,
  onState: (state: EventStreamState) => void,
): () => void {
  const {
    baseDelayMs = 1000,
    maxDelayMs = 30_000,
    idleTimeoutMs = 45_000,
    pauseWhenHidden = true,
    fetch: fetchFn = globalThis.fetch.bind(globalThis),
  } = options;
  const parser = new SseParser();
  let closed = false;
  let current: AbortController | undefined;
  let wake: (() => void) | undefined;
  let state: EventStreamState | undefined;

  // Nothing after close: the closed stream's last "disconnected" would otherwise land after the
  // next stream's "connecting" — a new url, or StrictMode's second mount — and show "Not live"
  // until that one is live. Whoever closes knows it is closed.
  const report = (next: EventStreamState) => {
    if (!closed && next !== state) onState((state = next));
  };
  const hasDocument = typeof document !== "undefined";
  const hidden = () => pauseWhenHidden && hasDocument && document.hidden;
  /** Waits `ms`, or until woken: by close, the page showing again, the network back. */
  const pause = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        wake = undefined;
        resolve();
      }
      wake = done;
    });
  const onVisibility = () => {
    if (hidden()) current?.abort();
    else wake?.();
  };
  const onOnline = () => wake?.();
  if (pauseWhenHidden && hasDocument) document.addEventListener("visibilitychange", onVisibility);
  if (typeof window !== "undefined") window.addEventListener("online", onOnline);

  async function readOnce(): Promise<"retry" | "stop"> {
    const controller = (current = new AbortController());
    const headers: Record<string, string> = { Accept: "text/event-stream", ...options.headers?.() };
    if (parser.lastEventId !== undefined) headers["Last-Event-ID"] = parser.lastEventId;
    parser.reset();
    const response = await fetchFn(url, { headers, signal: controller.signal, cache: "no-store" });
    const discard = () => void response.body?.cancel().catch(() => {});
    // Closed while the request was out: a fetch that answers anyway (one that ignores its
    // signal) delivers nothing.
    if (closed) {
      discard();
      return "stop";
    }
    if (response.status === 401 || response.status === 403) {
      discard();
      options.onUnauthorized?.(response.status);
      return "stop";
    }
    // 204: the server's way to say "do not reconnect" (the spec's, which EventSource keeps).
    if (response.status === 204) return "stop";
    // A 200 that is not a stream — an app's index.html from a fallback route, JSON from a
    // wrong one behind a proxy — is a failure, retried with the backoff, not "live" until
    // the watchdog gives up on its bytes.
    const type = response.headers.get("Content-Type") ?? "";
    if (!response.ok || !response.body || !/^text\/event-stream\b/i.test(type.trim())) {
      discard();
      return "retry";
    }
    report("live");
    // A TextDecoder in stream mode, not `TextDecoderStream`: the same UTF-8 across chunk
    // borders (a character split between two reads is kept for the next), and no newer API.
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let watchdog = setTimeout(() => controller.abort(), idleTimeoutMs);
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (closed) return "stop";
        if (done) return "retry";
        clearTimeout(watchdog);
        watchdog = setTimeout(() => controller.abort(), idleTimeoutMs);
        for (const event of parser.push(decoder.decode(value, { stream: true }))) {
          if (closed) return "stop";
          options.onEvent(event);
        }
      }
    } finally {
      clearTimeout(watchdog);
    }
  }

  void (async () => {
    let failures = 0;
    while (!closed) {
      if (hidden()) {
        report("disconnected");
        await pause(2_147_483_647); // until visible again, or closed
        continue;
      }
      report("connecting");
      let outcome: "retry" | "stop" = "retry";
      const startedAt = Date.now();
      try {
        outcome = await readOnce();
      } catch {
        // aborted, the network gone, the stream broken: all mean reconnect
      }
      if (closed || outcome === "stop") break;
      report("disconnected");
      if (hidden()) continue;
      // A stream that stayed up a while was healthy: count failures afresh.
      if (Date.now() - startedAt > idleTimeoutMs) failures = 0;
      const delay = Math.min(maxDelayMs, (parser.retry ?? baseDelayMs) * 2 ** failures);
      failures += 1;
      await pause(delay * (0.5 + Math.random() / 2));
    }
    report("disconnected");
  })();

  return () => {
    closed = true;
    current?.abort();
    wake?.();
    if (pauseWhenHidden && hasDocument) document.removeEventListener("visibilitychange", onVisibility);
    if (typeof window !== "undefined") window.removeEventListener("online", onOnline);
  };
}
