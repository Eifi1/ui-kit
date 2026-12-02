// The English words of ./use-undo-journal, in a module with no hook code (as
// ../components/query-state-labels): the English catalogue imports them without the hook.

import type { UndoJournalLabels } from "./use-undo-journal";

/** 0.68: the undo journal's failure toasts in English (keksdose's `transactions.undo_error`
 *  and `redo_error`). */
export const DEFAULT_UNDO_JOURNAL_LABELS: UndoJournalLabels = {
  undoFailed: "Couldn’t undo that — nothing was changed back.",
  redoFailed: "Couldn’t redo that.",
};
