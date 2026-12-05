import { useRef, useState, type PointerEvent } from "react";
import "katex/dist/katex.min.css";
import {
  RestartButton,
  RunPauseButton,
  SliderField,
  holdTouch,
  svgPoint,
  useFrameLoop,
  useKitFormat,
} from "@eifi1/ui-kit";
import { Equation, Tex, texNumber } from "@eifi1/ui-kit/math";
import { Example, Note, OutTable, Row, StateLine, code } from "../lib/section";

/**
 * EXPLAINERS — what a page that teaches with a drawing needs: formulas set properly, an
 * animation with its play buttons, and a drawing the reader drags in.
 *
 * The formulas come from `@eifi1/ui-kit/math`, the one entry that needs KaTeX, and this file
 * loads KaTeX's stylesheet as an app's formula pages do. The animation specimen starts
 * paused, so the page's render tests see no frame loop running; an app's starts by itself
 * unless the reader asked for reduced motion.
 */

/* ── Formulas ─────────────────────────────────────────────────────────────── */

export function FormulasDemo() {
  const { locale } = useKitFormat();
  const [stiffness, setStiffness] = useState(1250);
  const mass = 2.5;
  const omega = Math.sqrt(stiffness / mass);
  return (
    <>
      <Example
        label="Tex — a formula inline or on a line of its own"
        hint="KaTeX, HTML and MathML, so a screen reader reads the formula; a display formula wider than its column scrolls inside itself"
      >
        <p className="text-sm text-primary">
          A mass on a spring swings at <Tex tex="\omega_0 = \sqrt{k/m}" />, whatever its amplitude.
        </p>
        <Tex block tex="x(t) = \hat{x}\,e^{-\zeta\omega_0 t}\cos\!\left(\omega_0\sqrt{1-\zeta^2}\,t + \varphi\right)" />
        <Tex
          block
          tex="G(s) = \frac{b_m s^m + b_{m-1} s^{m-1} + \dots + b_1 s + b_0}{a_n s^n + a_{n-1} s^{n-1} + \dots + a_1 s + a_0}\,e^{-sT_t},\qquad m \le n"
        />
        <Note>
          The stylesheet is the app&apos;s to load, beside the pages that draw formulas:{" "}
          {code('import "katex/dist/katex.min.css"')}. Without it every formula is drawn twice, unstyled, and a
          development build says so on the console. A formula KaTeX cannot parse is drawn as its source in the error
          colour: <Tex tex="\frac{1}{" />.
        </Note>
      </Example>

      <Example
        label="texNumber — a number written into a formula"
        hint="the reader's separators inside \text{}, the sign outside it in math mode, where TeX draws its own minus"
      >
        <SliderField
          label="Stiffness k"
          unit="N/m"
          digits={0}
          value={stiffness}
          min={100}
          max={5000}
          step={50}
          onChange={setStiffness}
        />
        <Tex
          block
          tex={`\\omega_0 = \\sqrt{\\frac{${texNumber(stiffness, { digits: 0, locale })}\\,\\text{N/m}}{${texNumber(mass, { digits: 1, locale })}\\,\\text{kg}}} = ${texNumber(omega, { digits: 2, locale })}\\,\\text{s}^{-1}`}
        />
        <OutTable
          rows={[
            ['texNumber(-3.25, { digits: 2, locale: "en" })', texNumber(-3.25, { digits: 2, locale: "en" })],
            ['texNumber(-0.004, { digits: 2, locale: "en" })', texNumber(-0.004, { digits: 2, locale: "en" })],
            ['texNumber(12345.6, { digits: 1, locale: "de-CH" })', texNumber(12345.6, { digits: 1, locale: "de-CH" })],
            ['texNumber(12345.6, { digits: 1, locale: "fr" })', texNumber(12345.6, { digits: 1, locale: "fr" })],
            ["texNumber(0.000123456, { significant: 3 })", texNumber(0.000123456, { significant: 3, locale: "en" })],
          ]}
        />
        <Note>
          A value that rounds to zero carries no sign. French and Hungarian group digits with a no-break space, which
          KaTeX does not know in text mode: they become TeX&apos;s thin space and its tie.
        </Note>
      </Example>

      <Example
        label="Equation — the formula, what it says, and every symbol"
        hint="the legend is a description list under one name, so a screen reader can skip it whole"
      >
        <Equation
          tex="\omega_0 = \sqrt{\frac{k}{m}}"
          reads="The stiffer the spring and the lighter the mass, the faster it swings."
          symbols={[
            { tex: "\\omega_0", meaning: "natural angular frequency", unit: "1/s" },
            { tex: "k", meaning: "spring stiffness", unit: "N/m" },
            { tex: "m", meaning: "mass", unit: "kg" },
          ]}
        />
      </Example>
    </>
  );
}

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
          <RunPauseButton running={running} started={time > 0} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </Row>
        <svg viewBox="0 0 200 100" role="img" aria-label="A pendulum" className="mt-3 h-40 w-full max-w-md">
          <line x1={100} y1={10} x2={x} y2={y} className="stroke-strong" strokeWidth={1.5} />
          <circle cx={100} cy={10} r={2} className="fill-secondary" />
          <circle cx={x} cy={y} r={8} fill="currentColor" className="text-brand" />
        </svg>
        <StateLine label="t">{time.toFixed(2)} s</StateLine>
        <Note>
          {code("useFrameLoop(running, (dt, now) => …)")} calls back once a frame while {code("running")}. Restart sets
          the state back and, given {code("onRunningChange={setRunning}")}, runs it from there, from pause too. An
          animation that starts by itself starts paused for a reader who asked for reduced motion:{" "}
          {code("useState(() => !prefersReducedMotion())")}. With {code("started={t > 0}")} the button offers Start
          until the animation has run; Run, which reads as going on, only once there is something to go on with.
        </Note>
      </Example>

      <Example label="The play buttons, icon only" hint="beside a drawing: the words are the name and the tooltip">
        <Row>
          <RunPauseButton iconOnly running={running} started={time > 0} onRunningChange={setRunning} />
          <RestartButton iconOnly onClick={restart} onRunningChange={setRunning} />
          <RestartButton onClick={restart} labels={{ restart: "Let go again" }} />
        </Row>
        <Note>
          A page whose restart is something else as well names it through {code("labels")}: the last button. It leaves
          out {code("onRunningChange")}, so the pendulum waits at its start until the reader runs it.
        </Note>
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
