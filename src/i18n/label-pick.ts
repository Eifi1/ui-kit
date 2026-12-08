import { useKitLabels } from "./kit-labels";
import type { LabelOverride, UiKitLabels } from "./kit-labels";

/**
 * @internal A few keys of one namespace, resolved as {@link useKitLabels} resolves all of
 * them: `defaults`, then the provider, then the component's own `prop`.
 *
 * For a shell part that shows a few words of a namespace it does not own: `LegalLinks`
 * (`legal.navLabel` and `legal.links`) and `SyncStatusIndicator` (`billing.waitingChanges`).
 * Reading the whole namespace takes its whole English default along, and both are in every
 * app's first load: 14.6 kB of the legal pages' and billing's words for three keys (refactor
 * audit 2026-12-08, I18N-3). `defaults` is then the keys' own module
 * (`legal-links-labels.ts`, `billing-waiting-labels.ts`), which the namespace's
 * `DEFAULT_*` spreads; `check:graph` names a shell part that reads a whole namespace again.
 *
 * The merge reads only the keys it is given, so the result is the namespace's for those
 * keys, the provider's words for any others riding along unread. A module of its own, not
 * `kit-labels.tsx`, which the barrel re-exports whole.
 */
export function useKitLabelPick<K extends keyof UiKitLabels, P extends keyof UiKitLabels[K]>(
  ns: K,
  defaults: Pick<UiKitLabels[K], P>,
  prop?: LabelOverride<Pick<UiKitLabels[K], P>>,
): Pick<UiKitLabels[K], P> {
  return useKitLabels(ns, defaults as UiKitLabels[K], prop as LabelOverride<UiKitLabels[K]> | undefined);
}
