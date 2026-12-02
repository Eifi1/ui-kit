import type { PlanChange, PlanChangeOutcome } from "../admin/plan-change";
import type { BillingOverview, PlanSwitchPreview, PlanSwitchRequest, PortalTarget } from "../billing/billing-overview";
import type { BillingStanding } from "../billing/billing-standing";
import type { PlanChoice } from "../billing/plan-card";
import type { PlanPrices } from "../billing/plan-price";
import type { AccountsHttp, AccountsRequest } from "./accounts-client";

/**
 * The routes of server-kit 0.34's billing layer 2 (`eifi1_server_kit.billing.router`:
 * `billing_router` and `billing_admin_router`), typed once on the account client's `http` —
 * its bearer and refresh in place (0.68, kit round B).
 *
 * keksdose (`shared/api/endpoints.ts` `billingApi`), Kurvenschmiede (`billingApi`,
 * `adminApi.plans` / `changePlan`) and kastlan (`features/billing/api.ts`, nine calls) each
 * wrote the same calls to routes server-kit now owns; this is the one copy. Its own module,
 * not `client.api`, as the feedback's and the teams' are: billing loads where it is drawn,
 * not with every sign-in, and `createAccountsClient` stays inside its ceiling.
 *
 * The shapes are the kit's billing parts' own (`BillingOverview`, `PlanSwitchPreview`,
 * `PlanChoice`, `PlanChangeOutcome`), which server-kit's schemas were written to; money is
 * integer minor units and an ISO currency, never a float.
 */

/** `GET /billing/status` (`BillingStatus`, or `BillingStatusWithStanding` for a router built
 *  with a `standing` dependency — kastlan's). The one billing route that answers while
 *  billing is off, and to a demo. */
export interface AccountBillingStatus {
  billing_enabled: boolean;
  /** kastlan's: the payer's standing for every member's write lock and banners; `null`
   *  while off, for a demo and without a row. Absent where the router has no `standing`. */
  standing?: BillingStanding | null;
}

/** One plan of `GET /billing/plans` (`PlanOut`, or `PayerPlanOut` with `current`): its
 *  code, its gross prices nested currency → interval → minor units (`BillingPlan.prices`
 *  takes them as they are), its limits (`null` unlimited) and the catalogue's order. The
 *  name and the feature lines are the app's words, never the server's. */
export interface AccountBillingPlan {
  code: string;
  prices: PlanPrices;
  limits: Record<string, number | null>;
  sort: number;
  /** kastlan's (`mark_current_plan`): this is the payer's plan. */
  current?: boolean;
}

/** One plan of `GET /admin/plans` (`AdminPlan`): what the operator's plan picker and the
 *  roster's plan filter are built from — every plan of the catalogue, no prices. */
export interface AccountAdminPlan {
  code: string;
  limits: Record<string, number | null>;
  sort: number;
}

/** `POST /admin/users/{id}/plan`'s body (`PlanChangeRequest`): `PlanChangeConfirm`'s
 *  `PlanChange` and its acknowledgement — the plan change's level is `acknowledge`. */
export interface AccountPlanGrant extends PlanChange {
  acknowledged: boolean;
}

/** A hosted page of the provider (`CheckoutAnswer`): the checkout, or the portal. */
export interface AccountProviderPage {
  url: string;
}

/**
 * Where an app mounted the operator's routes (`billing_admin_router(deps, prefix=…)`,
 * `plan_path`). The defaults are keksdose's and Kurvenschmiede's; kastlan mounts
 * `prefix="/platform"` and `plan_path="/companies/{company_id}/plan"`, so it passes
 * `{ admin: "/platform", planPath: (id) => \`/companies/${id}/plan\` }`.
 */
export interface AccountBillingPaths {
  /** The operator's router's prefix. Default `"/admin"`. */
  admin?: string;
  /** The plan change under it, for a target's id. Default `/users/{id}/plan`. */
  planPath?: (targetId: number | string) => string;
}

/** The billing routes, as {@link accountBillingApi} answers them. */
export interface AccountBillingApi {
  /** `GET /billing/status`. */
  status(): Promise<AccountBillingStatus>;
  /** `GET /billing/overview`: the payer's own subscription, never anybody else's. */
  overview(): Promise<BillingOverview>;
  /** `GET /billing/plans`: the plans on sale, cheapest first. */
  plans(): Promise<AccountBillingPlan[]>;
  /** `POST /billing/checkout {plan, interval, currency}`: the provider's checkout. 409
   *  `billing_already_subscribed` while a provider subscription runs (a pick is then
   *  {@link switchPlan}'s). The way back is configuration, never a field. */
  checkout(choice: PlanChoice): Promise<AccountProviderPage>;
  /** `POST /billing/plan/preview {plan, interval}`: what a switch would charge or credit
   *  now and next; nothing changes. 409 `billing_not_subscribed` offers the checkout. */
  previewSwitch(to: PlanSwitchRequest): Promise<PlanSwitchPreview>;
  /** `POST /billing/plan {plan, interval}`: the switch, immediate and prorated. The row
   *  follows through the provider's webhook; the page polls, as after a checkout. */
  switchPlan(to: PlanSwitchRequest): Promise<PlanSwitchPreview>;
  /** `POST /billing/portal {target}`: a fresh link to the provider's portal, never stored.
   *  409 `billing_not_at_provider` before the payer reached the provider. */
  portal(target?: PortalTarget): Promise<AccountProviderPage>;
  /** `POST /billing/cancel` (204), kastlan's in-app cancel at the period's end. */
  cancel(): Promise<void>;
  /** `POST /billing/resume` (204): keep the subscription, undoing a cancel. */
  resume(): Promise<void>;
  /** The operator's (`billing_admin_router`), whatever the billing switch says. */
  admin: {
    /** `GET /admin/plans`: every plan an operator can grant, retired ones included. */
    plans(): Promise<AccountAdminPlan[]>;
    /** `POST /admin/users/{id}/plan`: a plan or a grant, acknowledged. The answer is the
     *  SERVER's before and after — `usePlanChangeResult` turns it into the toasts. */
    changePlan(targetId: number | string, grant: AccountPlanGrant): Promise<PlanChangeOutcome>;
  };
}

/** The billing routes on the account client's instance: `accountBillingApi(client.http)`.
 *  The paths are the routers' defaults, `/billing` and `/admin`, under the instance's base. */
export function accountBillingApi(http: AccountsHttp, paths: AccountBillingPaths = {}): AccountBillingApi {
  const call = async <R>(method: AccountsRequest["method"], url: string, data?: unknown): Promise<R> =>
    (await http.request({ method, url, data })).data as R;
  const admin = paths.admin ?? "/admin";
  const planPath = paths.planPath ?? ((id) => `/users/${encodeURIComponent(String(id))}/plan`);
  return {
    status: () => call("get", "/billing/status"),
    overview: () => call("get", "/billing/overview"),
    plans: () => call("get", "/billing/plans"),
    // Only the three fields: the route refuses any other (`extra="forbid"`), and a
    // `PlanPicker` choice may carry more one day.
    checkout: ({ plan, interval, currency }) => call("post", "/billing/checkout", { plan, interval, currency }),
    previewSwitch: ({ plan, interval }) => call("post", "/billing/plan/preview", { plan, interval }),
    switchPlan: ({ plan, interval }) => call("post", "/billing/plan", { plan, interval }),
    // keksdose sent no body for the overview; the route reads none as `overview` too, so
    // the target is always named and the request says what it asks for.
    portal: (target = "overview") => call("post", "/billing/portal", { target }),
    cancel: async () => {
      await call("post", "/billing/cancel");
    },
    resume: async () => {
      await call("post", "/billing/resume");
    },
    admin: {
      plans: () => call("get", `${admin}/plans`),
      changePlan: (target, grant) => call("post", `${admin}${planPath(target)}`, grant),
    },
  };
}
