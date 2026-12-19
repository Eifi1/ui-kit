import { useMemo, useState } from "react";
import { Button, LiveStatus, useEventStream } from "@eifi1/ui-kit";
import { Example, Note, READOUT } from "../lib/section";

/**
 * 0.74: `useEventStream` and `LiveStatus` — server-sent events behind a bearer token, against a
 * server simulated in the page: its `fetch` answers with a stream the buttons write into.
 */

type Line = { at: string; text: string };

const now = () => new Date().toLocaleTimeString();

/** A fake server: one stream per fetch, a `ready` on every connect, a ping every 15 s. */
function createDemoServer(log: (text: string) => void) {
  let current: { write: (text: string) => void; end: () => void } | null = null;
  let signedIn = true;
  let lastId = 0;
  const fetch: typeof globalThis.fetch = async (_input, init) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    log(
      `connect, Authorization: ${headers.Authorization ?? "none"}` +
        (headers["Last-Event-ID"] ? `, Last-Event-ID: ${headers["Last-Event-ID"]}` : ""),
    );
    // "Connecting…" is seen; an abort meanwhile (StrictMode's second mount) ends the request,
    // as a real fetch's would.
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 500);
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("aborted", "AbortError"));
      });
    });
    if (!signedIn) return new Response(null, { status: 401 });
    const encoder = new TextEncoder();
    let ping: ReturnType<typeof setInterval> | undefined;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const write = (text: string) => {
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            // closed already
          }
        };
        const end = () => {
          clearInterval(ping);
          try {
            controller.close();
          } catch {
            // closed already
          }
        };
        current = { write, end };
        write("event: ready\ndata: {}\n\n");
        ping = setInterval(() => write(": ping\n\n"), 15_000);
        init?.signal?.addEventListener("abort", () => {
          clearInterval(ping);
          if (current?.end === end) current = null;
        });
      },
      cancel() {
        clearInterval(ping);
      },
    });
    return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
  };
  return {
    fetch,
    send: (table: string) => current?.write(`id: ${++lastId}\nevent: change\ndata: {"table":"${table}"}\n\n`),
    drop: () => {
      current?.end();
      current = null;
    },
    signOut: () => {
      signedIn = false;
      current?.end();
      current = null;
    },
    signIn: () => {
      signedIn = true;
    },
  };
}

export function LiveUpdatesDemo() {
  const [lines, setLines] = useState<Line[]>([]);
  const [session, setSession] = useState(1);
  const [signedOut, setSignedOut] = useState(false);
  const log = (text: string) => setLines((all) => [{ at: now(), text }, ...all].slice(0, 8));
  // One server for the page's life: `useEventStream` reconnects when its `fetch` changes.
  const server = useMemo(() => createDemoServer(log), []);
  const state = useEventStream(signedOut ? null : `/api/changes?session=${session}`, {
    fetch: server.fetch,
    headers: () => ({ Authorization: `Bearer token-${session}` }),
    onEvent: (event) => log(`event "${event.event}": ${event.data}`),
    onUnauthorized: (status) => {
      log(`${status}: signed out, the stream stops`);
      setSignedOut(true);
    },
  });

  return (
    <Example
      label="useEventStream and LiveStatus — live updates over server-sent events"
      hint="fetch with a bearer token, not EventSource; reconnects with Last-Event-ID and a growing wait; stops on 401, 403 and 204"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <LiveStatus state={state} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => server.send("file")} disabled={state !== "live"}>
            Send a change
          </Button>
          <Button size="sm" variant="secondary" onClick={server.drop} disabled={state !== "live"}>
            Drop the connection
          </Button>
          {signedOut ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                server.signIn();
                setSignedOut(false);
                setSession((n) => n + 1);
              }}
            >
              Sign in again
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={server.signOut}>
              Expire the session (401)
            </Button>
          )}
        </div>
      </div>
      <ol className={`mt-3 space-y-0.5 ${READOUT}`} aria-label="What the server and the page said">
        {lines.map((line, i) => (
          <li key={`${line.at}-${i}`}>
            {line.at} {line.text}
          </li>
        ))}
      </ol>
      <Note>
        {
          "The server answers `text/event-stream`, sends an event on every connect (`ready`: what happened while the page was away was not sent to it), pings every 15 s and may resend after `Last-Event-ID`. On each event the page refetches what it shows (`invalidateQueries`), batched. Hiding the tab closes the stream; showing it, or the network coming back, reconnects at once."
        }
      </Note>
    </Example>
  );
}
