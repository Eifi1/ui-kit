import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router";

import type { BillingOverview, PlanSwitchRequest, PortalTarget } from "../billing/billing-overview";
import type { BillingStanding } from "../billing/billing-standing";
import { noteCheckoutStarted, useCheckoutProcessing } from "../billing/checkout-processing";
import {
  CHECKOUT_RETURN_PARAM,
  CHECKOUT_RETURN_VALUE,
  isCheckoutReturn,
  withoutCheckoutReturn,
} from "../billing/checkout-return";
import type { PlanChoice } from "../billing/plan-card";
import { openProviderPage } from "../billing/provider-page";
import { accountBillingApi } from "./account-billing-api";
import type { AccountBillingApi, AccountBillingPaths, AccountPlanGrant } from "./account-billing-api";
import { useLandingSession } from "./account-session";
import { accountQueryKeys, useAccountsClient } from "./accounts-context";

/**
 * Billing's TanStack Query hooks (0.68, kit round B) on server-kit 0.34's billing layer 2,
 * under the `["billing"]` root the three apps already used ({@link accountQueryKeys}).
 *
 * keksdose's `features/billing/use-billing.ts` and `checkout-return.ts`, Kurvenschmiede's
 * `features/billing/use-billing.ts`, `checkout-return.ts` and the mutations in
 * `subscription-settings.tsx`, and kastlan's `features/billing/hooks/use-billing.ts`, made
 * one. Where they differed, the choice and why:
 *
 * - **Who asks the status.** keksdose asked for any user and called billing off for a
 *   demo; Kurvenschmiede and kastlan asked for a demo too. A demo owns nothing, pays
 *   nothing and is refused every other billing route, so the kit does not ask for one and
 *   billing is off for it — keksdose's rule, one request fewer.
 * - **How long the status holds.** keksdose and Kurvenschmiede 10 minutes, kastlan 5:
 *   kastlan's answer carries the payer's standing, which a payment moves. 5, which costs a
 *   switch that changes with a deploy nothing.
 * - **A failed or offline first answer.** keksdose: no retry, and a paused (offline) answer
 *   reads as "off". Kurvenschmiede: TanStack's retries, and "maybe on" while the answer is
 *   on its way or paused. Kurvenschmiede's: a link into the Subscription group that opens
 *   before the answer (offline, or a cold start's retries) keeps its place rather than being
 *   sent to another group, and a transient failure does not hide a payment-failed banner.
 * - **Who reads the overview.** Kurvenschmiede only a payer (`MEMBER` or `ADMIN`, not a
 *   reviewer, whom its server refuses with a 404); kastlan only a company admin, in the
 *   admin's section; keksdose everybody. The kit cannot know an app's roles: every hook
 *   takes `enabled`, the app's payer rule.
 * - **How long the overview and the plans hold.** 60 s for the overview (Kurvenschmiede,
 *   kastlan; keksdose 0); 10 minutes for the plans (keksdose; kastlan 5): a catalogue
 *   changes with a deploy, and a landing reads them again.
 * - **The in-app cancel** (kastlan only): `waiting` polls the overview every 3 s while
 *   `useCancelRequest` waits for the provider's webhook.
 */

/** The app's own rule on top of the kit's (signed in, billing on, not a demo): its payer. */
export interface BillingQueryOptions {
  /** `false` reads nothing — Kurvenschmiede's `isPayer(user)`, kastlan's staff or company
   *  admin. Default `true`. */
  enabled?: boolean;
}

/** The status as the shell reads it: whether billing is on for this session. */
export interface BillingSwitch {
  /** Billing exists on this instance and this session is an account's, not a demo's.
   *  `false` until the server says so, and while the answer failed. */
  enabled: boolean;
  /** The first answer is still to come — in flight, retried, or paused offline. A link into
   *  the Subscription group waits for it instead of being sent elsewhere. */
  pending: boolean;
  /** kastlan's standing (`BillingStatusWithStanding`), for the write lock and the banners;
   *  `null` while billing is off, for a demo, without a row, or from a router without it. */
  standing: BillingStanding | null;
}

/** Where the departure to a checkout is noted (`noteCheckoutStarted`) and read back on the
 *  way back (`useCheckoutProcessing`): {@link useBillingActions} and
 *  {@link useBillingCheckoutReturn} take the same. */
export interface BillingCheckoutOptions {
  /** The browser entry — an app whose privacy page lists its keys passes its own
   *  (Kurvenschmiede's `STORAGE.billingCheckout`, keksdose's `keksdose-billing-checkout`).
   *  Default the kit's `eifi1-billing-checkout`. */
  storageKey?: string;
  /** Whose departure it is: default the session's account; kastlan's company id. `null`
   *  notes nothing. */
  payer?: string | number | null;
}

/** The billing routes on the provider's client, one per client and paths. */
function useBillingApi(paths?: AccountBillingPaths): AccountBillingApi {
  const client = useAccountsClient();
  const admin = paths?.admin;
  const planPath = paths?.planPath;
  return useMemo(() => accountBillingApi(client.http, { admin, planPath }), [client, admin, planPath]);
}

/** The session's account id, the default payer. */
function useAccountId(): string | number | null {
  return useAccountsClient().useSession((state) => state.user?.id ?? null);
}

/**
 * `GET /billing/status`, read as the shell needs it: on or off for this session, whether the
 * first answer is still to come, and kastlan's standing. Billing is OFF by default and off in
 * production; while it is, this is the one billing request a session makes, and every other
 * hook here reads nothing — the app is exactly what it was before billing existed.
 */
export function useBillingSwitch(options: BillingQueryOptions = {}): BillingSwitch {
  const api = useBillingApi();
  const account = useLandingSession() === "user";
  const status = useQuery({
    queryKey: accountQueryKeys.billingStatus,
    queryFn: () => api.status(),
    enabled: account && options.enabled !== false,
    staleTime: 5 * 60_000,
  });
  const enabled = account && status.data?.billing_enabled === true;
  return {
    enabled,
    // `fetchStatus` is "idle" for a query that is not asked (no account, `enabled: false`) or
    // has given up; "fetching" and "paused" both still wait for the first answer.
    pending: account && status.isPending && status.fetchStatus !== "idle",
    standing: enabled ? (status.data?.standing ?? null) : null,
  };
}

/**
 * `GET /billing/overview`: the payer's own subscription — plan, status, standing, dates,
 * limits, usage, currency, the provider's state. Never anybody else's: a guest in someone
 * else's item reads that item's `locked` instead. Asked only while billing is on and the
 * app's `enabled` holds.
 *
 * `waiting` (kastlan's in-app cancel): read again every 3 s — `useCancelRequest`'s `waiting`,
 * bounded there. Back from a checkout, {@link useBillingCheckoutReturn} polls it instead.
 */
export function useBillingOverview(options: BillingQueryOptions & { waiting?: boolean } = {}) {
  const api = useBillingApi();
  const { enabled } = useBillingSwitch(options);
  return useQuery({
    queryKey: accountQueryKeys.billingOverview,
    queryFn: () => api.overview(),
    enabled: enabled && options.enabled !== false,
    staleTime: 60_000,
    refetchInterval: options.waiting ? 3_000 : false,
  });
}

/** `GET /billing/plans`: the plans on sale with their gross prices, cheapest first — the
 *  app maps each `code` to its own words for `PlanPicker`. */
export function useBillingPlans(options: BillingQueryOptions = {}) {
  const api = useBillingApi();
  const { enabled } = useBillingSwitch(options);
  return useQuery({
    queryKey: accountQueryKeys.billingPlans,
    queryFn: () => api.plans(),
    enabled: enabled && options.enabled !== false,
    staleTime: 10 * 60_000,
  });
}

/**
 * The payer's doors, each a mutation; refusals are the caller's, for `billingRefusalText`:
 *
 * - `checkout(choice)`: `POST /billing/checkout`. On its answer the departure is noted
 *   (what the overview said, under `storageKey`) BEFORE the caller's promise resolves and
 *   goes to the page — `checkout.mutateAsync(choice).then(({ url }) =>
 *   location.assign(payPageUrl(url, language)), onError)`, never `mutate`'s per-call
 *   callbacks, which a second call drops (refactor audit 2026-11-22, FLW-1; 2026-12-08,
 *   ACC-6). The checkout stays in this tab: the page waits for the payer's return. keksdose
 *   and Kurvenschmiede noted it by hand, each with its key.
 * - `previewSwitch(to)`: `POST /billing/plan/preview`, for `PlanSwitchConfirm`; nothing
 *   changes. A 409 `billing_not_subscribed` is the checkout's turn.
 * - `switchPlan(to)`: `POST /billing/plan`, the departure noted first; on its answer the
 *   page's address gets the way back's marker (`?checkout=done`), so
 *   {@link useBillingCheckoutReturn} waits for the provider's webhook as after a checkout —
 *   both apps' sequence, in one place.
 * - `cancel()` and `resume()`: kastlan's in-app cancel and its undo (204); the overview is
 *   read again, and `useCancelRequest` shows what was asked until the row follows.
 *
 * Needs a router above it (the marker is written through `useSearchParams`).
 */
export function useBillingActions(options: BillingCheckoutOptions = {}) {
  const api = useBillingApi();
  const queryClient = useQueryClient();
  const account = useAccountId();
  const payer = options.payer === undefined ? account : options.payer;
  const [, setParams] = useSearchParams();
  const note = () => {
    if (payer === null) return;
    const overview = queryClient.getQueryData<BillingOverview>(accountQueryKeys.billingOverview);
    noteCheckoutStarted(payer, overview, { storageKey: options.storageKey });
  };
  const reread = () => queryClient.invalidateQueries({ queryKey: accountQueryKeys.billingOverview });
  return {
    checkout: useMutation({ mutationFn: (choice: PlanChoice) => api.checkout(choice), onSuccess: note }),
    previewSwitch: useMutation({ mutationFn: (to: PlanSwitchRequest) => api.previewSwitch(to) }),
    switchPlan: useMutation({
      mutationFn: (to: PlanSwitchRequest) => {
        // Before the request, as both apps did: the provider may move the row before the
        // answer is back, and the fingerprint must be the one from before the switch.
        note();
        return api.switchPlan(to);
      },
      onSuccess: () =>
        setParams((params) => {
          params.set(CHECKOUT_RETURN_PARAM, CHECKOUT_RETURN_VALUE);
          return params;
        }),
    }),
    cancel: useMutation({ mutationFn: () => api.cancel(), onSuccess: reread }),
    resume: useMutation({ mutationFn: () => api.resume(), onSuccess: reread }),
  };
}

/**
 * The provider's portal in a NEW tab (billing §17): `open(target)` opens the tab inside the
 * click — call it in the click handler itself, never after an `await`, or the browser blocks
 * it as a pop-up — then `POST /billing/portal` and points the tab there (`openProviderPage`).
 * `opening` is the target on its way, for `SubscriptionActions`' `pending`.
 *
 * `open` never rejects: a refusal closes the tab again and goes to `onError` (the app's
 * toast, `billingRefusalText`). keksdose's `useProviderPortal` and kastlan's `usePortal`,
 * which swallowed the rethrow after their mutation's `onError` had shown it, and
 * Kurvenschmiede's inline `openProviderPage(…).catch(failed)`.
 */
export function useBillingPortal(options: { onError?: (error: unknown) => void } = {}) {
  const api = useBillingApi();
  const { onError } = options;
  const [opening, setOpening] = useState<PortalTarget | null>(null);
  const open = useCallback(
    (target: PortalTarget = "overview"): Promise<void> => {
      setOpening(target);
      return openProviderPage(() => api.portal(target).then((page) => page.url))
        .then(
          () => undefined,
          (error: unknown) => onError?.(error),
        )
        .finally(() => setOpening(null));
    },
    [api, onError],
  );
  return { open, opening };
}

/**
 * "Payment processing" after the way back from a checkout or a plan switch (billing §12.21,
 * §14.4): the kit's `useCheckoutProcessing` wired to the router, the overview and its
 * `refetch` — keksdose's, Kurvenschmiede's and kastlan's `checkout-return.ts`, which were
 * that wiring three times. Mount it where the return lands and where a billing banner
 * shows; every instance shares one store per key, so the first consumes the marker and one
 * timer polls.
 *
 * On landing the status (a new standing lifts the lock) and the plans (kastlan's `current`)
 * are read again — the overview is fresh already — then the app's `onLanded` (keksdose's
 * budgets, whose `locked` may have lifted). The same `storageKey` and `payer` as
 * {@link useBillingActions}. Needs a router above it.
 */
export function useBillingCheckoutReturn(
  options: BillingCheckoutOptions & BillingQueryOptions & { onLanded?: () => void } = {},
) {
  const queryClient = useQueryClient();
  const { enabled: billing } = useBillingSwitch(options);
  const account = useAccountId();
  const payer = options.payer === undefined ? account : options.payer;
  const [params, setParams] = useSearchParams();
  const overview = useBillingOverview({ enabled: options.enabled });
  const { onLanded } = options;
  const { processing, checkAgain } = useCheckoutProcessing({
    // Anybody else's is null: the marker waits in the address rather than polling an
    // overview that would answer 404 (Kurvenschmiede's rule).
    payer: billing && options.enabled !== false ? payer : null,
    returned: isCheckoutReturn(params),
    onConsumed: () => setParams((current) => withoutCheckoutReturn(current), { replace: true }),
    overview: overview.data,
    refetch: overview.refetch,
    onLanded: () => {
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.billingStatus });
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.billingPlans });
      onLanded?.();
    },
    storageKey: options.storageKey,
  });
  return { processing, checkAgain, checking: processing && overview.isFetching };
}

/** `GET /admin/plans`: every plan an operator can grant, whatever the billing switch says.
 *  A catalogue changes with a deploy and nothing else (Kurvenschmiede), so it is read once. */
export function useAdminPlans(options: BillingQueryOptions & { paths?: AccountBillingPaths } = {}) {
  const api = useBillingApi(options.paths);
  const account = useLandingSession() === "user";
  return useQuery({
    queryKey: accountQueryKeys.adminPlans,
    queryFn: () => api.admin.plans(),
    enabled: account && options.enabled !== false,
    staleTime: Infinity,
  });
}

/**
 * An operator's plan or grant, `POST /admin/users/{id}/plan` (`PlanChangeConfirm`'s
 * `onConfirm` with its `acknowledged`). Done or refused, the admin's data (the roster's plan
 * column, the log) and the billing are read again — an operator may change their own plan.
 * The answer is the server's before and after, for `usePlanChangeResult`.
 */
export function useAdminPlanChange(options: { paths?: AccountBillingPaths } = {}) {
  const api = useBillingApi(options.paths);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ targetId, ...grant }: AccountPlanGrant & { targetId: number | string }) =>
      api.admin.changePlan(targetId, grant),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: accountQueryKeys.admin }),
        queryClient.invalidateQueries({ queryKey: accountQueryKeys.billing }),
      ]),
  });
}
