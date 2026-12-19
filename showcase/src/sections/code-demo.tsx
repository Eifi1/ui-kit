import { useState } from "react";
import { CodeBlock, CodeDiff } from "@eifi1/ui-kit/code";
import { Button } from "@eifi1/ui-kit";
import { Example, Note } from "../lib/section";

/**
 * 0.75: `@eifi1/ui-kit/code` — the Python behind a figure, as an app that collects test-rig
 * data shows it: a calculation's source per version, a link to the function that computes a
 * figure, and what changed between two versions. The code is made up.
 */

const V1 = `"""Fatigue figures of one measurement file."""
from dataclasses import dataclass
from math import isfinite

import numpy as np

EXPONENT = 5.0  # slope k of the S-N curve


@dataclass(frozen=True)
class Cycle:
    """One closed hysteresis loop from rainflow counting."""

    amplitude: float  # kN
    mean: float = 0.0
    count: float = 1.0


def damage(cycles: list[Cycle], k: float = EXPONENT, n_ref: float = 2e6) -> float:
    """Palmgren-Miner, elementary: D = sum(n * (S / S_ref) ** k) / N_ref.

    The amplitudes are related to the largest one, so D is relative.
    """
    if not cycles:
        return 0.0
    s_ref = max(c.amplitude for c in cycles)
    total = sum(c.count * (c.amplitude / s_ref) ** k for c in cycles)
    return total / n_ref


def equivalent_amplitude(cycles: list[Cycle], k: float = EXPONENT) -> float:
    """The constant amplitude that does the same damage in as many cycles."""
    n = sum(c.count for c in cycles)
    if n == 0:
        return float("nan")
    value = (sum(c.count * c.amplitude**k for c in cycles) / n) ** (1 / k)
    return round(value, 3) if isfinite(value) else float("nan")


def summary(cycles: list[Cycle]) -> dict[str, float]:
    return {
        "cycles": sum(c.count for c in cycles),
        "damage": damage(cycles),
        "s_eq": equivalent_amplitude(cycles),
        "max": float(np.max([c.amplitude for c in cycles], initial=0.0)),
    }
`;

const V2 = V1.replace(
  `    if not cycles:
        return 0.0
    s_ref = max(c.amplitude for c in cycles)`,
  `    if not cycles:
        return 0.0
    # 1.1.0: related to a fixed reference, so files compare
    s_ref = S_REF`,
)
  .replace(
    `EXPONENT = 5.0  # slope k of the S-N curve`,
    `EXPONENT = 5.0  # slope k of the S-N curve\nS_REF = 10.0  # kN, the rig's nominal amplitude`,
  )
  .replace(
    `    The amplitudes are related to the largest one, so D is relative.\n`,
    `    The amplitudes are related to S_REF.\n`,
  );

/** Where each function stands in V1, as an app would store it beside the source. */
const FUNCTIONS = { damage: [19, 28], equivalent_amplitude: [31, 37] } as const;

export function CodeDemo() {
  const [target, setTarget] = useState<keyof typeof FUNCTIONS>("equivalent_amplitude");
  return (
    <>
      <Example
        label="CodeBlock — a file to read, with a function a link leads to"
        hint="line numbers that stay while a long line scrolls sideways, Python's colours, Copy; the highlighted lines carry a bar as well as a tint, and a screen reader hears which they are"
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {(Object.keys(FUNCTIONS) as (keyof typeof FUNCTIONS)[]).map((name) => (
            <Button
              key={name}
              size="sm"
              variant={target === name ? "default" : "secondary"}
              aria-pressed={target === name}
              onClick={() => setTarget(name)}
            >
              {`How ${name} is computed`}
            </Button>
          ))}
        </div>
        <CodeBlock
          code={V1}
          language="python"
          title="fatigue.py · 1.0.0"
          highlight={FUNCTIONS[target]}
          maxHeight="24rem"
        />
        <Note>
          {
            '`highlight={[31, 37]}` tints the function and scrolls it into view when the block opens and whenever the range changes — here inside `maxHeight`; without it, the page scrolls. The colours are the kit\'s text roles and hues, so they hold their contrast in dark mode and with More contrast. Other languages show in one colour (`language="text"`).'
          }
        </Note>
      </Example>

      <Example
        label="CodeDiff — what changed between two versions"
        hint="one column, as git diff reads: − for a removed line, + for an added one, each with its old and new number; unchanged runs fold away behind a button that says how many lines it holds"
      >
        <CodeDiff before={V1} after={V2} language="python" title="fatigue.py · 1.0.0 → 1.1.0" />
      </Example>

      <Example label="CodeDiff — two equal versions" hint="it says so, the file folded whole">
        <CodeDiff before={V1} after={V1} language="python" title="fatigue.py · 1.0.0 → 1.0.1" />
      </Example>
    </>
  );
}
