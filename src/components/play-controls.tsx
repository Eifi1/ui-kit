import { Pause, Play, RotateCcw } from "lucide-react";

import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { Button } from "./button";
import { IconButton } from "./icon-button";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "./play-controls-labels";

/**
 * The buttons of an animation's play card (0.68): Run/Pause and Restart. Staunlabor's
 * `play-controls.tsx`, on 44 of its exhibits, with Kurvenschmiede's icon-only form (its chain
 * animation and its steering sweep) as `iconOnly`.
 *
 * Staunlabor's exhibits each wrote these with words of their own, and the copies drifted: the
 * same Pause was "Anhalten" on most pages and "Pause" on two. One control per job, one wording
 * per control, in the kit's catalogues. Pair them with {@link useFrameLoop}.
 */

/** The words of `RunPauseButton` and `RestartButton` — the `playControls` namespace. */
export interface PlayControlsLabels {
  /** Run/Pause before the animation has run (`started={false}`): a press starts it — "Start",
   *  where {@link run} would read as going on with something already under way (0.68.1). */
  start: string;
  /** Run/Pause while paused: a press runs the animation on. */
  run: string;
  /** Run/Pause while running: a press holds it still. */
  pause: string;
  /** Restart: the animation from its start. A page whose restart is something else as well
   *  (redraws, recharges) says so here, per button. */
  restart: string;
}

export { DEFAULT_PLAY_CONTROLS_LABELS };

export interface RunPauseButtonProps {
  /** Whether the animation runs now: the button then offers Pause, else Run. */
  running: boolean;
  /** The state a press asks for, `!running` — pass the setter (`onRunningChange={setRunning}`). */
  onRunningChange: (running: boolean) => void;
  /**
   * Whether the animation has left its start. `false` while it waits for its first press — an
   * animation that starts paused, as every one does under reduced motion — and the button then
   * offers `start` ("Start") rather than `run`, which reads as going on ("Weiter"). Pass what
   * the animation knows: `started={t > 0}`, so a restart while paused offers Start again.
   * Default `true`: Run, as before 0.68.1.
   */
  started?: boolean;
  disabled?: boolean;
  /** The glyph alone in a square button, its words the name and the tooltip — for a play
   *  button beside a drawing rather than in a card's header (Kurvenschmiede's). */
  iconOnly?: boolean;
  className?: string;
  labels?: LabelOverride<PlayControlsLabels>;
}

/**
 * One button whose glyph and words say what a press does next: Start before the first run (with
 * `started={false}`), Run while paused, Pause while running. One button, not a pair, so the
 * control stays where the reader's pointer is.
 */
export function RunPauseButton({
  running,
  onRunningChange,
  started = true,
  disabled = false,
  iconOnly = false,
  className,
  labels: overrides,
}: RunPauseButtonProps) {
  const labels = useKitLabels("playControls", DEFAULT_PLAY_CONTROLS_LABELS, overrides);
  const name = running ? labels.pause : started ? labels.run : labels.start;
  const Glyph = running ? Pause : Play;
  const toggle = () => onRunningChange(!running);
  if (iconOnly) {
    return (
      <IconButton size="sm" label={name} disabled={disabled} onClick={toggle} className={className}>
        <Glyph aria-hidden />
      </IconButton>
    );
  }
  return (
    <Button variant="secondary" size="sm" disabled={disabled} onClick={toggle} className={className}>
      <Glyph className="size-4" aria-hidden />
      {name}
    </Button>
  );
}

export interface RestartButtonProps {
  /** Back to the start: the caller resets its state. */
  onClick: () => void;
  /**
   * Run from the start: after `onClick`, a press asks for running — pass Run/Pause's setter
   * (`onRunningChange={setRunning}`), and a restart from pause plays instead of showing the
   * first frame (Staunlabor, 2026-12: "Neu starten" always starts). Left out, the clock stays
   * as it is: for a page whose restart is something else, named through `labels` (it lifts
   * the weight again, refills the funnel), and the reader then starts it.
   */
  onRunningChange?: (running: boolean) => void;
  disabled?: boolean;
  /** As {@link RunPauseButtonProps.iconOnly}. */
  iconOnly?: boolean;
  className?: string;
  labels?: LabelOverride<PlayControlsLabels>;
}

/** The animation from its start, running: with `onRunningChange` a press resets and runs it,
 *  from pause too. Without it, Run/Pause stays as it is: a running animation runs on from
 *  the start, a paused one shows its first frame. */
export function RestartButton({
  onClick,
  onRunningChange,
  disabled = false,
  iconOnly = false,
  className,
  labels: overrides,
}: RestartButtonProps) {
  const labels = useKitLabels("playControls", DEFAULT_PLAY_CONTROLS_LABELS, overrides);
  const restart = () => {
    onClick();
    onRunningChange?.(true);
  };
  if (iconOnly) {
    return (
      <IconButton size="sm" label={labels.restart} disabled={disabled} onClick={restart} className={className}>
        <RotateCcw aria-hidden />
      </IconButton>
    );
  }
  return (
    <Button variant="secondary" size="sm" disabled={disabled} onClick={restart} className={className}>
      <RotateCcw className="size-4" aria-hidden />
      {labels.restart}
    </Button>
  );
}
