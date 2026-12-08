// The one `billing` word the top bar shows, apart from the rest of the namespace:
// `SyncStatusIndicator`, in every app's shell, reads `waitingChanges` alone, and reading the
// whole namespace for it brought all of billing's English into the apps' first load, 5.4 kB
// (refactor audit 2026-12-08, I18N-3). `DEFAULT_BILLING_LABELS` spreads it. Internal: not
// in the barrel.

import type { BillingLabels } from "./billing-labels";

export const DEFAULT_BILLING_WAITING_LABELS: Pick<BillingLabels, "waitingChanges"> = {
  waitingChanges: (count) => (count === 1 ? "1 change waiting for a plan" : `${count} changes waiting for a plan`),
};
