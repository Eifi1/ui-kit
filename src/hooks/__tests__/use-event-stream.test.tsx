import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// The kit's jsdom has no ReadableStream global; Node's is the one its Response reads.
import { ReadableStream } from "node:stream/web";
import { useEventStream } from "../use-event-stream";
import { LiveStatus } from "../../components/live-status";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";
import type { EventStreamState } from "../../lib/event-stream";

/**
 * useEventStream and LiveStatus (0.74): the stream's state in a component, through
 * StrictMode's second mount without a "Not live" in between, and its word on the page.
 */

function fakeServer() {
  const writers: ((text: string) => void)[] = [];
  const fetch = vi.fn(async (_url: string, init: RequestInit = {}) => {
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({
      start: (c) => void (controller = c as ReadableStreamDefaultController<Uint8Array>),
    });
    init.signal?.addEventListener("abort", () => controller.error(new DOMException("aborted", "AbortError")));
    writers.push((text) => controller.enqueue(new TextEncoder().encode(text)));
    return new Response(body as unknown as BodyInit, { headers: { "Content-Type": "text/event-stream" } });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, writers, calls: fetch.mock.calls };
}

beforeEach(() => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
});
afterEach(() => {
  vi.restoreAllMocks();
});

function Probe({
  url,
  fetch,
  seen,
  onEvent = () => {},
}: {
  url: string | null;
  fetch: typeof globalThis.fetch;
  seen: EventStreamState[];
  onEvent?: (data: string) => void;
}) {
  const state = useEventStream(url, { fetch, onEvent: (e) => onEvent(e.data) });
  seen.push(state);
  return <LiveStatus state={state} />;
}

describe("useEventStream", () => {
  it("goes live and passes the events on", async () => {
    const server = fakeServer();
    const seen: EventStreamState[] = [];
    const data: string[] = [];
    render(<Probe url="/api/changes" fetch={server.fetch} seen={seen} onEvent={(d) => data.push(d)} />);
    expect(screen.getByRole("status")).toHaveTextContent("Connecting…");
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Live"));
    await act(async () => server.writers[0]!("data: hello\n\n"));
    await vi.waitFor(() => expect(data).toEqual(["hello"]));
  });

  it("is disconnected with no url, and opens nothing", () => {
    const server = fakeServer();
    const seen: EventStreamState[] = [];
    render(<Probe url={null} fetch={server.fetch} seen={seen} />);
    expect(seen.at(-1)).toBe("disconnected");
    expect(server.calls).toHaveLength(0);
  });

  it("shows no 'Not live' between StrictMode's two mounts", async () => {
    const server = fakeServer();
    const seen: EventStreamState[] = [];
    render(
      <StrictMode>
        <Probe url="/api/changes" fetch={server.fetch} seen={seen} />
      </StrictMode>,
    );
    await vi.waitFor(() => expect(seen.at(-1)).toBe("live"));
    expect(seen).not.toContain("disconnected");
  });

  it("calls the latest onEvent without reconnecting", async () => {
    const server = fakeServer();
    const seen: EventStreamState[] = [];
    const got: string[] = [];
    const probe = (tag: string) => (
      <Probe url="/api/changes" fetch={server.fetch} seen={seen} onEvent={(d) => got.push(`${tag}:${d}`)} />
    );
    const { rerender } = render(probe("first"));
    await vi.waitFor(() => expect(seen.at(-1)).toBe("live"));
    rerender(probe("second"));
    await act(async () => server.writers[0]!("data: x\n\n"));
    await vi.waitFor(() => expect(got).toEqual(["second:x"]));
    expect(server.calls).toHaveLength(1);
  });
});

describe("LiveStatus", () => {
  it("says each state in words, beside a dot of its tone", () => {
    const { rerender } = render(<LiveStatus state="live" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Live");
    expect(status.querySelector("[data-tone]")).toHaveAttribute("data-tone", "success");
    rerender(<LiveStatus state="connecting" />);
    expect(screen.getByRole("status")).toHaveTextContent("Connecting…");
    expect(screen.getByRole("status").querySelector("[data-tone]")).toHaveAttribute("data-tone", "neutral");
    rerender(<LiveStatus state="disconnected" />);
    expect(screen.getByRole("status")).toHaveTextContent("Not live");
    expect(screen.getByRole("status").querySelector("[data-tone]")).toHaveAttribute("data-tone", "warning");
  });

  it("speaks the app's language, and passes its className and title on", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <LiveStatus state="connecting" className="text-muted" title="Changes appear at once" />
      </UiKitProvider>,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Verbindet…");
    expect(status.className).toContain("text-muted");
    expect(status).toHaveAttribute("title", "Changes appear at once");
    expect(status).toHaveAttribute("data-state", "connecting");
  });
});
