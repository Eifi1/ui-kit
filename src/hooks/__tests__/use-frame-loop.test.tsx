import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useFrameLoop } from "../use-frame-loop";

/** The animation frames, run by hand at a given timestamp: what the browser would paint. */
function stubFrames(start: number) {
  const frames = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.spyOn(performance, "now").mockReturnValue(start);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.set((next += 1), cb);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (handle: number) => frames.delete(handle));
  return {
    pending: () => frames.size,
    run: (at: number) =>
      act(() => {
        for (const [handle, cb] of [...frames]) {
          frames.delete(handle);
          cb(at);
        }
      }),
  };
}

function Loop({ running, onFrame }: { running: boolean; onFrame: (dt: number, now: number) => void }) {
  useFrameLoop(running, onFrame);
  return null;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useFrameLoop (0.68)", () => {
  it("steps by the seconds since the last frame, with the frame's timestamp", () => {
    const frames = stubFrames(1000);
    const onFrame = vi.fn();
    render(<Loop running onFrame={onFrame} />);
    frames.run(1016);
    frames.run(1032);
    expect(onFrame.mock.calls).toEqual([
      [0.016, 1016],
      [0.016, 1032],
    ]);
  });

  it("never steps more than 50 ms at once, nor back in time", () => {
    const frames = stubFrames(1000);
    const onFrame = vi.fn();
    render(<Loop running onFrame={onFrame} />);
    // A frame stamped a little before the effect started: a zero step, not a negative one.
    frames.run(990);
    // A tab hidden for a minute: one 50 ms step, not sixty seconds.
    frames.run(61_000);
    expect(onFrame.mock.calls.map(([dt]) => dt)).toEqual([0, 0.05]);
  });

  it("runs only while running, and calls the latest callback without restarting", () => {
    const frames = stubFrames(1000);
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Loop running={false} onFrame={first} />);
    expect(frames.pending()).toBe(0);
    rerender(<Loop running onFrame={first} />);
    frames.run(1010);
    rerender(<Loop running onFrame={second} />);
    // The same loop: its clock went on from the last frame, it was not started again.
    frames.run(1020);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second.mock.calls).toEqual([[0.01, 1020]]);
    rerender(<Loop running={false} onFrame={second} />);
    expect(frames.pending()).toBe(0);
  });

  it("stops its frames when the component goes", () => {
    const frames = stubFrames(1000);
    const { unmount } = render(<Loop running onFrame={() => {}} />);
    expect(frames.pending()).toBe(1);
    unmount();
    expect(frames.pending()).toBe(0);
  });
});
