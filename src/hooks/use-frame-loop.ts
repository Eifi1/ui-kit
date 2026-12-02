import { useEffect, useEffectEvent } from "react";

/**
 * The longest step one frame may take, in seconds. A tab that was hidden for a minute, or a
 * frame the browser dropped, must not throw a simulation a minute forward, or its integrator
 * off its step, in one go: 50 ms is three frames at 60 Hz.
 */
const MAX_FRAME_STEP_S = 0.05;

/**
 * An animation's frame loop (0.68): `onFrame(dt, now)` once a frame while `running`, with `dt`
 * the seconds since the last frame in [0, 0.05] and `now` the frame's timestamp in
 * milliseconds (`requestAnimationFrame`'s, on `performance.now()`'s clock), for an animation
 * that keeps times of its own.
 *
 * Staunlabor's, where 44 exhibits run on it; it replaced thirty-odd hand-written loops that
 * had drifted, some without the zero guard below, so they could step a simulation's time
 * backwards. Kurvenschmiede's chain animation writes the same loop by hand.
 *
 * The latest `onFrame` is the one called (`useEffectEvent`), so a new closure — a new speed,
 * a new build from the server — does not restart the loop; it restarts only when `running`
 * turns on again, and its first `dt` then counts from that moment, not from the pause.
 *
 * Who decides `running` is the caller, and an animation that starts by itself starts paused
 * for a reader who asked for reduced motion: `useState(() => !prefersReducedMotion())`,
 * with a {@link RunPauseButton} to start it.
 */
export function useFrameLoop(running: boolean, onFrame: (dt: number, now: number) => void): void {
  const frame = useEffectEvent(onFrame);
  useEffect(() => {
    if (!running) return;
    let handle = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // A frame's timestamp can lie a little before the effect started (it is the frame's
      // start, not the callback's): never a step back in time.
      const dt = Math.max(0, Math.min(MAX_FRAME_STEP_S, (now - last) / 1000));
      last = now;
      frame(dt, now);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [running]);
}
