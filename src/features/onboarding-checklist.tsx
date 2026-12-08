import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { Check, X } from "lucide-react";

import { Button } from "../components/button";
import { Card } from "../components/card";
import { IconButton } from "../components/icon-button";
import { useKitLabels, type KitLinkComponent, type LabelOverride } from "../i18n/kit-labels";
import { cn } from "../lib/cn";
import { registerDeviceSetting } from "../lib/device-settings";
import { readStored, removeStored, writeStored } from "../lib/safe-storage";
import { DEFAULT_ONBOARDING_CHECKLIST_LABELS, type OnboardingChecklistLabels } from "./onboarding-checklist-labels";

export type { OnboardingChecklistLabels };
export { DEFAULT_ONBOARDING_CHECKLIST_LABELS };

/** One step of an {@link OnboardingChecklist}. */
export interface OnboardingStep {
  /** Stable, for React's key. */
  id: string;
  title: ReactNode;
  /** One line on what the step is for. */
  description?: ReactNode;
  /** Whether it is done — from the app's data, never ticked by hand: an account exists, a
   *  first transaction, money assigned. */
  done: boolean;
  /** What doing it is: a path in the app (a router link), or a function (open a dialog).
   *  Left out, the step has no button. A done step shows none either way. */
  action?: string | (() => void);
  /** The action's words. Default `start` ("Start"). */
  actionLabel?: ReactNode;
}

export interface OnboardingChecklistProps {
  /** The steps, in the order to take them. */
  steps: readonly OnboardingStep[];
  /** The heading. Default `title` ("Getting started"). */
  title?: ReactNode;
  /** A line under the heading. */
  description?: ReactNode;
  /**
   * Where "Hide" is kept on this device (`"1"`): a key the app lists on its privacy page,
   * and "Reset this device's settings" removes it and shows the card again. Per account and
   * device: put the account's id in it (`keksdose.onboarding.42`). `null` keeps it for the
   * page's life. Since 0.72 it is written when "Hide" is pressed and at no other time: a
   * card nobody hid leaves nothing on the device.
   */
  dismissStorageKey: string | null;
  /**
   * 0.72: the `Storage` `dismissStorageKey` keeps "Hide" in, under the same key: read on
   * mount, written when "Hide" is pressed, removed by "Reset this device's settings".
   * Default `localStorage`.
   *
   * For a shared-computer session, the page's memory (`createMemoryStorage()`, or the
   * app's own: keksdose's `accountStorage()`), as `DataTable`'s `storage` keeps a view:
   * "Hide" then lasts as long as the page and leaves nothing on the device (keksdose's
   * audit, 2026-12-08; it passed `dismissStorageKey={null}` until then). Hand the same one
   * on every render: it is read once, on mount.
   */
  storage?: Storage;
  /** Hidden by "Hide": for the app's own note of it. */
  onDismiss?: () => void;
  /** Gone once every step is done. Default `true`; `false` keeps it, every step ticked. */
  hideWhenDone?: boolean;
  /** Under the steps: the app's optional next things (import from a bank, share a budget,
   *  turn on two-factor). */
  extras?: ReactNode;
  /** The heading's level. Default `"h2"`. */
  headingAs?: "h2" | "h3" | "h4";
  /** The router link for a step's path. Default: the provider's `linkComponent`. */
  renderLink?: KitLinkComponent;
  labels?: LabelOverride<OnboardingChecklistLabels>;
  id?: string;
  className?: string;
}

/**
 * "Getting started" (0.71, keksdose): the first things to do in an app, each ticked by the
 * app's own data as it happens, the next one with its button, and how far along. Gone once
 * every step is done, or once the reader puts it away ("Hide", kept on this device under
 * `dismissStorageKey`, or since 0.72 in the `storage` handed over).
 *
 * The steps tick themselves: `done` is the app's answer from its data (an account exists, a
 * transaction exists), never a box the reader ticks, so the list cannot say something is
 * done that is not. The first open step is the next one: its button is the card's primary
 * action, the later ones' are quiet.
 *
 * ```tsx
 * <OnboardingChecklist
 *   dismissStorageKey={`keksdose.onboarding.${me.id}`}
 *   steps={[
 *     { id: "account", title: t("onboarding.account"), done: accounts.length > 0, action: "/accounts/new" },
 *     { id: "transaction", title: t("onboarding.transaction"), done: hasTransactions, action: openEditor },
 *     { id: "assign", title: t("onboarding.assign"), done: assigned, action: "/budget" },
 *   ]}
 *   extras={<ImportLinks />}
 * />
 * ```
 */
export function OnboardingChecklist({
  steps,
  title,
  description,
  dismissStorageKey,
  storage,
  onDismiss,
  hideWhenDone = true,
  extras,
  headingAs: Heading = "h2",
  renderLink,
  labels: labelsProp,
  id,
  className,
}: OnboardingChecklistProps) {
  const labels = useKitLabels("onboarding", DEFAULT_ONBOARDING_CHECKLIST_LABELS, labelsProp);
  const headingId = useId();
  // Through the guarded helpers: storage throws where site data is blocked, and this runs
  // during render.
  const [dismissed, setDismissed] = useState(
    () => dismissStorageKey !== null && readStored(dismissStorageKey, storage) === "1",
  );
  // Reset this device's settings (settings §11.4): the card comes back, live, and the key
  // goes. The registry leaves the key to an entry with a `reset`, so it is removed here,
  // not written "0": a card nobody hid leaves nothing on the device (keksdose's audit,
  // 2026-12-08; until 0.72 an effect wrote "0" on every mount).
  useEffect(() => {
    if (dismissStorageKey === null) return;
    return registerDeviceSetting({
      key: dismissStorageKey,
      kind: "view",
      reset: () => {
        removeStored(dismissStorageKey, storage);
        setDismissed(false);
      },
    });
  }, [dismissStorageKey, storage]);

  const done = steps.filter((step) => step.done).length;
  if (dismissed || steps.length === 0 || (hideWhenDone && done === steps.length)) return null;
  const next = steps.find((step) => !step.done);

  return (
    <Card id={id} aria-labelledby={headingId} role="region" className={cn("space-y-3 p-4", className)}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Heading id={headingId} className="text-base font-semibold text-primary">
            {title ?? labels.title}
          </Heading>
          {description !== undefined && description !== null && <p className="text-sm text-muted">{description}</p>}
          <p className="text-xs text-muted tabular-nums">{labels.progress(done, steps.length)}</p>
        </div>
        <IconButton
          size="sm"
          tone="muted"
          label={labels.dismiss}
          onClick={() => {
            // Written here, when the reader hides it, and nowhere else (0.72, see above).
            if (dismissStorageKey !== null) writeStored(dismissStorageKey, "1", storage);
            setDismissed(true);
            onDismiss?.();
          }}
        >
          <X />
        </IconButton>
      </div>
      <ol className="space-y-2">
        {steps.map((step, index) => {
          const isNext = step === next;
          return (
            <li
              key={step.id}
              data-step-state={step.done ? "done" : isNext ? "next" : "open"}
              className="flex items-start gap-3"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                  step.done
                    ? "border-success bg-success text-success-contrast"
                    : isNext
                      ? "border-brand text-brand"
                      : "border-subtle text-muted",
                )}
              >
                {step.done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", step.done ? "text-muted line-through" : "font-medium text-primary")}>
                  {step.title}
                  <span className="sr-only">, {step.done ? labels.doneStep : labels.openStep}</span>
                </p>
                {step.description !== undefined && step.description !== null && !step.done && (
                  <p className="text-xs text-muted">{step.description}</p>
                )}
              </div>
              {!step.done && step.action !== undefined && (
                <StepAction step={step} primary={isNext} fallback={labels.start} renderLink={renderLink} />
              )}
            </li>
          );
        })}
      </ol>
      {extras !== undefined && extras !== null && <div className="border-t border-subtle pt-3">{extras}</div>}
    </Card>
  );
}

function StepAction({
  step,
  primary,
  fallback,
  renderLink,
}: {
  step: OnboardingStep;
  primary: boolean;
  fallback: string;
  renderLink?: KitLinkComponent;
}) {
  // The next step is the card's call to action; the later ones stay quiet.
  const variant = primary ? "accent" : "default";
  const text = step.actionLabel ?? fallback;
  if (typeof step.action === "string") {
    return (
      <Button href={step.action} renderLink={renderLink} size="sm" variant={variant} className="shrink-0">
        {text}
      </Button>
    );
  }
  return (
    <Button type="button" onClick={step.action} size="sm" variant={variant} className="shrink-0">
      {text}
    </Button>
  );
}
