// The English words of ./play-controls, in a module with no component code (as
// ./query-state-labels): the English catalogue imports them without the component.

import type { PlayControlsLabels } from "./play-controls";

/** 0.68: `RunPauseButton` and `RestartButton` in English — Staunlabor's reviewed words for its
 *  exhibits' play cards (`experiments.play.*`). */
export const DEFAULT_PLAY_CONTROLS_LABELS: PlayControlsLabels = {
  run: "Run",
  pause: "Pause",
  restart: "Start again",
};
