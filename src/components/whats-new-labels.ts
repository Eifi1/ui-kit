// The English words of ./whats-new-dialog, in a module with no component code (as
// ./query-state-labels): the English catalogue imports them without the component.

import type { WhatsNewLabels } from "./whats-new-dialog";

/** 0.68: `WhatsNewDialog` in English — keksdose's `changelog.whats_new_*` words. */
export const DEFAULT_WHATS_NEW_LABELS: WhatsNewLabels = {
  title: (version) => `What’s new in v${version}`,
  since: (version) => `Changes since v${version}, the version this device last ran.`,
  latest: "The latest releases.",
  dontShowAgain: "Don’t show this after future updates",
  allReleases: "All releases",
  close: "Close",
};
