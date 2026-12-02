import { useRef, useState, type PointerEvent } from "react";
import { RestartButton, RunPauseButton, SliderField, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Example, Note, Row, StateLine, code } from "../lib/section";

/**
 * EXPLAINERS — what a page that teaches with a drawing needs: an animation with its play
 * buttons, and a drawing the reader drags in.
 *
 * The animation specimen starts paused, so the page's render tests see no frame loop
 * running; an app's starts by itself unless the reader asked for reduced motion.
 */

/* ── The frame loop and its buttons ───────────────────────────────────────── */

const GRAVITY = 9.81;
const LENGTH_M = 1;
const START = { angle: 1.1, speed: 0 };

export function FrameLoopDemo() {
  const [running, setRunning] = useState(false);
  const [swing, setSwing] = useState(START);
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => {
    setTime((t) => t + dt);
    // Semi-implicit Euler: the speed first, then the angle from the new speed — stable for a
    // pendulum at a frame's step, where the explicit order gains energy each swing.
    setSwing(({ angle, speed }) => {
      const next = speed - (GRAVITY / LENGTH_M) * Math.sin(angle) * dt;
      return { angle: angle + next * dt, speed: next };
    });
  });
  const restart = () => {
    setSwing(START);
    setTime(0);
  };
  const x = 100 + 70 * Math.sin(swing.angle);
  const y = 10 + 70 * Math.cos(swing.angle);
  return (
    <>
      <Example
        label="useFrameLoop with Run/Pause and Restart"
        hint="dt in seconds, never more than 50 ms at once nor below zero; the latest callback, without restarting the loop"
      >
        <Row>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} />
        </Row>
        <svg viewBox="0 0 200 100" role="img" aria-label="A pendulum" className="mt-3 h-40 w-full max-w-md">
          <line x1={100} y1={10} x2={x} y2={y} className="stroke-strong" strokeWidth={1.5} />
          <circle cx={100} cy={10} r={2} className="fill-secondary" />
          <circle cx={x} cy={y} r={8} fill="currentColor" className="text-brand" />
        </svg>
        <StateLine label="t">{time.toFixed(2)} s</StateLine>
        <Note>
          {code("useFrameLoop(running, (dt, now) => …)")} calls back once a frame while {code("running")}. Restart sets
          the state back and leaves the clock as it is. An animation that starts by itself starts paused for a reader
          who asked for reduced motion: {code("useState(() => !prefersReducedMotion())")}.
        </Note>
      </Example>

      <Example label="The play buttons, icon only" hint="beside a drawing: the words are the name and the tooltip">
        <Row>
          <RunPauseButton iconOnly running={running} onRunningChange={setRunning} />
          <RestartButton iconOnly onClick={restart} />
          <RestartButton onClick={restart} labels={{ restart: "Let go again" }} />
        </Row>
        <Note>A page whose restart is something else as well names it through {code("labels")}: the last button.</Note>
      </Example>
    </>
  );
}

/* ── A pointer on a drawing ───────────────────────────────────────────────── */

const VIEW = { width: 200, height: 100 };

export function SvgPointerDemo() {
  const svg = useRef<SVGSVGElement>(null);
  const [held, setHeld] = useState(false);
  const [point, setPoint] = useState({ x: 140, y: 40 });
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!held || !svg.current) return;
    const p = svgPoint(svg.current, event.clientX, event.clientY);
    if (p) setPoint({ x: clamp(p[0], VIEW.width), y: clamp(p[1], VIEW.height) });
  };
  return (
    <Example
      label="svgPoint and holdTouch — a handle in a drawing"
      hint="the pointer in the drawing's own units, letterboxing included; on a phone a swipe off the handle still scrolls the page"
    >
      <svg
        ref={svg}
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        role="img"
        aria-label="A point to drag"
        className="h-48 w-full rounded-md bg-surface-2 select-none"
        onPointerMove={move}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        <line x1={0} y1={point.y} x2={VIEW.width} y2={point.y} className="stroke-subtle" />
        <line x1={point.x} y1={0} x2={point.x} y2={VIEW.height} className="stroke-subtle" />
        <circle
          ref={holdTouch}
          cx={point.x}
          cy={point.y}
          r={9}
          fill="currentColor"
          className="cursor-grab text-brand"
          onPointerDown={(event) => {
            event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
            setHeld(true);
          }}
        />
      </svg>
      <div className="mt-3 grid max-w-md gap-3 sm:grid-cols-2">
        <SliderField
          label="x"
          digits={0}
          value={point.x}
          min={0}
          max={VIEW.width}
          onChange={(x) => setPoint((p) => ({ ...p, x }))}
        />
        <SliderField
          label="y"
          digits={0}
          value={point.y}
          min={0}
          max={VIEW.height}
          onChange={(y) => setPoint((p) => ({ ...p, y }))}
        />
      </div>
      <Note>
        The drawing keeps its aspect inside a box of another shape, so its units are not the box&apos;s:{" "}
        {code("svgPoint(svg, clientX, clientY)")} reads the screen matrix, and lays the view box over the box where
        there is none (a test). {code("ref={holdTouch}")} on the handle stops its own touches from scrolling; the
        sliders are the way in from the keyboard.
      </Note>
    </Example>
  );
}
