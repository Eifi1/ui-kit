// The English words of ./use-leave-guard, in a module with no hook code (as
// ../components/query-state-labels): the English catalogue imports them without the hook.

import type { LeaveGuardLabels } from "./use-leave-guard";

/** 0.68: `useLeaveGuard`'s question in English (keksdose's `discard_confirm`, without the
 *  thing being edited, which only the app can name). */
export const DEFAULT_LEAVE_GUARD_LABELS: LeaveGuardLabels = {
  confirm: "Discard your unsaved changes?",
};
