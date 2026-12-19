import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
// The kit's jsdom has no ReadableStream global; Node's is the one its Response reads.
import { ReadableStream } from "node:stream/web";
import { drainTasks } from "../../test/tasks";
import { connectEventStream, SseParser, type EventStreamState, type StreamEvent } from "../event-stream";

/**
 * Server-sent events behind a bearer token (0.74): the parser by the WHATWG rules, and the
 * connection's states, reconnects and stops against a fake server written into by the test.
 * Lifted with an app's tests, plus what review found: a half event across a reconnect, no
 * state after close, a 204, a 200 that is not a stream, the network coming back.
 */

describe("SseParser", () => {
  it("reads events split across chunks and line endings", () => {
    const parser = new SseParser();
    const events = [
      ...parser.push("event: ready\r\ndata: {}\r"),
      ...parser.push('\nretry: 3000\r\n\r\n: ping\n\nevent: change\ndata: {"table"'),
      ...parser.push(':"file"}\n\n'),
    ];
    expect(events.map(({ event, data }) => ({ event, data }))).toEqual([
      { event: "ready", data: "{}" },
      { event: "change", data: '{"table":"file"}' },
    ]);
    expect(parser.retry).toBe(3000);
  });

  it("joins data lines, defaults the type and keeps the last id", () => {
    const parser = new SseParser();
    expect(parser.push("id: 7\ndata: one\ndata:two\n\n")).toEqual([
      { event: "message", data: "one\ntwo", lastEventId: "7" },
    ]);
    expect(parser.lastEventId).toBe("7");
  });

  it("drops an event without data, as a browser does", () => {
    expect(new SseParser().push("event: empty\n\n")).toEqual([]);
  });

  it("ignores an id with a NUL and a retry that is not a number", () => {
    const parser = new SseParser();
    parser.push("id: 1\n\nid: a\0b\nretry: soon\ndata: x\n\n");
    expect(parser.lastEventId).toBe("1");
    expect(parser.retry).toBeUndefined();
  });

  it("reset() drops a half event and keeps the id and the retry", () => {
    const parser = new SseParser();
    parser.push("id: 9\nretry: 500\ndata: done\n\nevent: change\ndata: half");
    parser.reset();
    expect(parser.push("data: whole\n\n")).toEqual([{ event: "message", data: "whole", lastEventId: "9" }]);
    expect(parser.retry).toBe(500);
  });
});

/** A fetch whose responses the test writes into, one stream per call. */
function fakeServer({ status = 200, type = "text/event-stream; charset=utf-8" } = {}) {
  const calls: {
    headers: Record<string, string>;
    write: (text: string) => void;
    end: () => void;
    cancelled: boolean;
  }[] = [];
  const fetch = vi.fn(async (_url: string, init: RequestInit = {}) => {
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const call = {
      headers: init.headers as Record<string, string>,
      write: (text: string) => controller.enqueue(new TextEncoder().encode(text)),
      end: () => controller.close(),
      cancelled: false,
    };
    const body = new ReadableStream<Uint8Array>({
      start: (c) => void (controller = c as ReadableStreamDefaultController<Uint8Array>),
      cancel: () => void (call.cancelled = true),
    });
    init.signal?.addEventListener("abort", () => controller.error(new DOMException("aborted", "AbortError")));
    calls.push(call);
    return new Response(status === 204 ? null : (body as unknown as BodyInit), {
      status,
      headers: { "Content-Type": type },
    });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

const until = (check: () => boolean) => vi.waitFor(() => expect(check()).toBe(true), { timeout: 2000 });

describe("connectEventStream", () => {
  // jsdom calls every document hidden (its visibilityState is "prerender"): the stream would
  // wait for the page to show. A browser tab in front is visible.
  let hidden: MockInstance<() => boolean>;
  beforeEach(() => {
    hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("goes live, passes events on and sends its headers", async () => {
    const server = fakeServer();
    const states: EventStreamState[] = [];
    const events: StreamEvent[] = [];
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, headers: () => ({ Authorization: "Bearer x" }), onEvent: (e) => events.push(e) },
      (s) => states.push(s),
    );
    await until(() => server.calls.length === 1);
    server.calls[0]!.write("event: change\ndata: {}\n\n");
    await until(() => events.length === 1);
    expect(states).toEqual(["connecting", "live"]);
    expect(events[0]!.event).toBe("change");
    expect(server.calls[0]!.headers.Authorization).toBe("Bearer x");
    expect(server.calls[0]!.headers.Accept).toBe("text/event-stream");
    close();
  });

  it("reconnects after the stream ends and says where it stopped", async () => {
    const server = fakeServer();
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, baseDelayMs: 1 },
      () => {},
    );
    await until(() => server.calls.length === 1);
    server.calls[0]!.write("id: 41\ndata: {}\n\n");
    server.calls[0]!.end();
    await until(() => server.calls.length === 2);
    close();
    expect(server.calls[1]!.headers["Last-Event-ID"]).toBe("41");
  });

  it("drops an event the dropped connection left half sent", async () => {
    const server = fakeServer();
    const events: string[] = [];
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: (e) => events.push(e.data), baseDelayMs: 1 },
      () => {},
    );
    await until(() => server.calls.length === 1);
    server.calls[0]!.write("data: half");
    server.calls[0]!.end();
    await until(() => server.calls.length === 2);
    server.calls[1]!.write("data: whole\n\n");
    await until(() => events.length === 1);
    close();
    expect(events).toEqual(["whole"]);
  });

  it("reconnects when nothing arrives, not even a ping", async () => {
    const server = fakeServer();
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, baseDelayMs: 1, idleTimeoutMs: 30 },
      () => {},
    );
    await until(() => server.calls.length >= 2);
    close();
  });

  it("gives up when no longer signed in, and says with what", async () => {
    const server = fakeServer({ status: 401 });
    const onUnauthorized = vi.fn();
    const states: EventStreamState[] = [];
    connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, onUnauthorized, baseDelayMs: 1 },
      (s) => states.push(s),
    );
    await until(() => states.at(-1) === "disconnected");
    await drainTasks(30);
    expect(onUnauthorized).toHaveBeenCalledExactlyOnceWith(401);
    expect(server.calls).toHaveLength(1);
    expect(server.calls[0]!.cancelled).toBe(true);
  });

  it("stops for good on a 204, without calling it a sign-out", async () => {
    const server = fakeServer({ status: 204 });
    const onUnauthorized = vi.fn();
    const states: EventStreamState[] = [];
    connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, onUnauthorized, baseDelayMs: 1 },
      (s) => states.push(s),
    );
    await until(() => states.at(-1) === "disconnected");
    await drainTasks(30);
    expect(server.calls).toHaveLength(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("does not call a 200 that is not a stream live: it retries", async () => {
    const server = fakeServer({ type: "text/html" });
    const states: EventStreamState[] = [];
    const close = connectEventStream("/api/changes", { fetch: server.fetch, onEvent: () => {}, baseDelayMs: 1 }, (s) =>
      states.push(s),
    );
    await until(() => server.calls.length >= 2);
    close();
    expect(states).not.toContain("live");
    expect(server.calls[0]!.cancelled).toBe(true);
  });

  it("retries a server error with the backoff", async () => {
    const server = fakeServer({ status: 503 });
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, baseDelayMs: 1 },
      () => {},
    );
    await until(() => server.calls.length >= 3);
    close();
  });

  it("says nothing more once closed: the next stream's state is the last word", async () => {
    const server = fakeServer();
    const states: string[] = [];
    const closeA = connectEventStream("/a", { fetch: server.fetch, onEvent: () => {} }, (s) => states.push(`a:${s}`));
    await until(() => server.calls.length === 1);
    closeA();
    connectEventStream("/b", { fetch: server.fetch, onEvent: () => {} }, (s) => states.push(`b:${s}`));
    await until(() => server.calls.length === 2);
    await drainTasks(30);
    // Without the guard A's loop ended in "a:disconnected", after B's "connecting".
    expect(states).not.toContain("a:disconnected");
    expect(states.at(-1)).toMatch(/^b:/);
  });

  it("delivers nothing from a response that arrives after close", async () => {
    // A fetch that ignores its signal: the answer comes after the stream was closed.
    let answer!: (response: Response) => void;
    const fetch = vi.fn(() => new Promise<Response>((resolve) => void (answer = resolve)));
    const events: StreamEvent[] = [];
    const close = connectEventStream(
      "/api/changes",
      { fetch: fetch as unknown as typeof globalThis.fetch, onEvent: (e) => events.push(e) },
      () => {},
    );
    await until(() => fetch.mock.calls.length === 1);
    close();
    const body = new ReadableStream<Uint8Array>({
      start: (c) => {
        c.enqueue(new TextEncoder().encode("data: late\n\n"));
        c.close();
      },
    });
    answer(new Response(body as unknown as BodyInit, { headers: { "Content-Type": "text/event-stream" } }));
    await drainTasks(30);
    expect(events).toEqual([]);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("closes while the page is hidden and reconnects when it shows", async () => {
    const server = fakeServer();
    const states: EventStreamState[] = [];
    const close = connectEventStream("/api/changes", { fetch: server.fetch, onEvent: () => {} }, (s) => states.push(s));
    await until(() => states.at(-1) === "live");
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    await until(() => states.at(-1) === "disconnected");
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await until(() => server.calls.length === 2 && states.at(-1) === "live");
    close();
  });

  it("reconnects at once when the network comes back", async () => {
    const server = fakeServer({ status: 503 });
    const close = connectEventStream(
      "/api/changes",
      { fetch: server.fetch, onEvent: () => {}, baseDelayMs: 60_000 },
      () => {},
    );
    await until(() => server.calls.length === 1);
    await drainTasks(30);
    expect(server.calls).toHaveLength(1); // waiting out at least 30 s
    window.dispatchEvent(new Event("online"));
    await until(() => server.calls.length === 2);
    close();
  });
});
