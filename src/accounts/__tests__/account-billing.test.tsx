import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fakeFetch, fakeHttp } from "../../test/fake-axios";
import type { Answer, Cfg } from "../../test/fake-axios";
import { checkoutFingerprint, noteCheckoutStarted } from "../../billing/checkout-processing";
import { accountBillingApi } from "../account-billing-api";
import {
  useAdminPlanChange,
  useAdminPlans,
  useBillingActions,
  useBillingCheckoutReturn,
  useBillingOverview,
  useBillingPlans,
  useBillingPortal,
  useBillingSwitch,
} from "../account-billing-hooks";
import { AccountsProvider, accountQueryKeys } from "../accounts-context";
import { createAccountsClient } from "../accounts-client";

/**
 * Billing's routes and hooks (0.68, kit round B) on server-kit 0.34's billing layer 2 —
 * keksdose's, Kurvenschmiede's and kastlan's `use-billing.ts`, `checkout-return.ts` and the
 * mutations of their subscription pages, made one.
 */

const overview = {
  plan: "standard",
  status: "active",
  source: "provider",
  in_good_standing: true,
  trial_ends_at: null,
  comped_until: null,
  current_period_end: "2027-01-01T00:00:00Z",
  cancel_at_period_end: false,
  limits: { units: 150 },
  usage: { units: 3 },
  currency: "CHF",
  at_provider: true,
  paid: { plan: "standard", interval: "month", currency: "CHF" },
  switching: true,
};

function api(answer: (config: Cfg) => Answer = () => ({ status: 200, data: { url: "https://pay.example/x" } })) {
  const requests: Cfg[] = [];
  const http = fakeHttp((config) => {
    requests.push(config);
    return answer(config);
  });
  return { requests, sent: () => requests.map((r) => `${r.method} ${r.url}`), http };
}

describe("accountBillingApi: the payer's and the operator's routes", () => {
  it("sends the checkout's three fields and nothing else, and the switch's two", async () => {
    const { http, requests, sent } = api();
    const routes = accountBillingApi(http);
    const choice = { plan: "plus", interval: "year", currency: "EUR", extra: 1 } as never;
    await routes.checkout(choice);
    await routes.previewSwitch({ plan: "plus", interval: "year", currency: "EUR" } as never);
    await routes.switchPlan({ plan: "plus", interval: "month" });
    expect(sent()).toEqual(["post /billing/checkout", "post /billing/plan/preview", "post /billing/plan"]);
    expect(requests.map((r) => r.data)).toEqual([
      { plan: "plus", interval: "year", currency: "EUR" },
      { plan: "plus", interval: "year" },
      { plan: "plus", interval: "month" },
    ]);
  });

  it("names the portal's target, the overview's when none is given, and cancels and resumes with no body", async () => {
    const { http, requests, sent } = api(() => ({ status: 204 }));
    const routes = accountBillingApi(http);
    await routes.portal();
    await routes.portal("cancel");
    await expect(routes.cancel()).resolves.toBeUndefined();
    await expect(routes.resume()).resolves.toBeUndefined();
    expect(sent()).toEqual([
      "post /billing/portal",
      "post /billing/portal",
      "post /billing/cancel",
      "post /billing/resume",
    ]);
    expect(requests.map((r) => r.data)).toEqual([{ target: "overview" }, { target: "cancel" }, undefined, undefined]);
  });

  it("reads the status, the overview and the plans", async () => {
    const { http, sent } = api(() => ({ status: 200, data: {} }));
    const routes = accountBillingApi(http);
    await routes.status();
    await routes.overview();
    await routes.plans();
    expect(sent()).toEqual(["get /billing/status", "get /billing/overview", "get /billing/plans"]);
  });

  it("puts the operator's routes where the app mounted them: keksdose's defaults, kastlan's platform", async () => {
    const { http, requests, sent } = api(() => ({ status: 200, data: [] }));
    await accountBillingApi(http).admin.plans();
    await accountBillingApi(http).admin.changePlan(7, { plan: "plus", acknowledged: true });
    const platform = accountBillingApi(http, { admin: "/platform", planPath: (id) => `/companies/${id}/plan` });
    await platform.admin.plans();
    await platform.admin.changePlan(3, { plan: "free", comped_until: "2027-01-31T22:59:59Z", acknowledged: true });
    expect(sent()).toEqual([
      "get /admin/plans",
      "post /admin/users/7/plan",
      "get /platform/plans",
      "post /platform/companies/3/plan",
    ]);
    expect(requests[3].data).toEqual({ plan: "free", comped_until: "2027-01-31T22:59:59Z", acknowledged: true });
  });
});

type User = { id: number; email: string; is_demo?: boolean } | null;

function setup(user: User, server: (config: Cfg) => Answer, path = "/settings/subscription") {
  if (user) localStorage.setItem("app.session", JSON.stringify({ token: "a1", refreshToken: "r1", user }));
  const sent: string[] = [];
  const bodies: unknown[] = [];
  const client = createAccountsClient({
    http: fakeHttp((config) => {
      sent.push(`${config.method} ${config.url}`);
      bodies.push(config.data);
      return server(config);
    }),
    storagePrefix: "app.",
    publicPaths: ["/"],
    fetch: fakeFetch(() => ({ status: 401 })),
    navigate: vi.fn(),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const where = { search: "" };
  function Where() {
    where.search = useLocation().search;
    return null;
  }
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AccountsProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          {children}
          <Where />
        </MemoryRouter>
      </AccountsProvider>
    </QueryClientProvider>
  );
  return { wrapper, queryClient, client, sent, bodies, where };
}

const on = (config: Cfg): Answer => {
  if (config.url === "/billing/status") return { status: 200, data: { billing_enabled: true } };
  if (config.url === "/billing/overview") return { status: 200, data: overview };
  if (config.url === "/billing/plans")
    return { status: 200, data: [{ code: "plus", prices: {}, limits: {}, sort: 1 }] };
  return { status: 200, data: { url: "https://pay.example/checkout" } };
};

const ada = { id: 1, email: "ada@example.com" };

describe("useBillingSwitch: whether billing is on for this session", () => {
  it("is on for an account once the server says so, with kastlan's standing beside it", async () => {
    const standing = { status: "past_due", in_good_standing: true, portal: "buyer_only", buyer_name: "Ada" };
    const { wrapper, client } = setup(ada, () => ({ status: 200, data: { billing_enabled: true, standing } }));
    const { result } = renderHook(() => useBillingSwitch(), { wrapper });
    expect(result.current.pending).toBe(true);
    await waitFor(() => expect(result.current.enabled).toBe(true));
    expect(result.current).toEqual({ enabled: true, pending: false, standing });
    client.detach();
  });

  it("asks nothing for a demo or without a session, and is off for both — keksdose's rule", async () => {
    for (const user of [{ ...ada, is_demo: true }, null]) {
      const { wrapper, client, sent } = setup(user, on);
      const { result } = renderHook(() => useBillingSwitch(), { wrapper });
      expect(result.current).toEqual({ enabled: false, pending: false, standing: null });
      await act(async () => {});
      expect(sent).toEqual([]);
      client.detach();
      localStorage.clear();
    }
  });

  it("reads a failed answer as off, not as still to come", async () => {
    const { wrapper, client } = setup(ada, () => ({ status: 502 }));
    const { result } = renderHook(() => useBillingSwitch(), { wrapper });
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.enabled).toBe(false);
    client.detach();
  });

  it("is still to come while the first answer is paused offline — Kurvenschmiede's, so a link keeps its group", async () => {
    const { wrapper, client, queryClient } = setup(ada, on);
    queryClient.setDefaultOptions({ queries: { retry: false, networkMode: "online" } });
    const offline = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { onlineManager } = await import("@tanstack/react-query");
    onlineManager.setOnline(false);
    try {
      const { result } = renderHook(() => useBillingSwitch(), { wrapper });
      await act(async () => {});
      expect(result.current).toMatchObject({ enabled: false, pending: true });
    } finally {
      onlineManager.setOnline(true);
      offline.mockRestore();
      client.detach();
    }
  });
});

describe("the overview and the plans", () => {
  it("are read only while billing is on and the app's payer rule holds", async () => {
    const { wrapper, client, sent } = setup(ada, on);
    const { result, rerender } = renderHook(
      ({ payer }: { payer: boolean }) => ({
        overview: useBillingOverview({ enabled: payer }),
        plans: useBillingPlans({ enabled: payer }),
      }),
      { wrapper, initialProps: { payer: false } },
    );
    // Nobody the app's rule excludes asks, the status neither: kastlan's tenant would be
    // refused it (its `viewer` is staff).
    await act(async () => {});
    expect(sent).toEqual([]);
    rerender({ payer: true });
    await waitFor(() => expect(result.current.overview.data?.plan).toBe("standard"));
    await waitFor(() => expect(result.current.plans.data).toHaveLength(1));
    expect(sent[0]).toBe("get /billing/status");
    expect(sent.slice(1).sort()).toEqual(["get /billing/overview", "get /billing/plans"]);
    client.detach();
  });

  it("are never read while billing is off", async () => {
    const { wrapper, client, sent } = setup(ada, () => ({ status: 200, data: { billing_enabled: false } }));
    renderHook(() => ({ overview: useBillingOverview(), plans: useBillingPlans() }), { wrapper });
    await waitFor(() => expect(sent).toEqual(["get /billing/status"]));
    await act(async () => {});
    expect(sent).toEqual(["get /billing/status"]);
    client.detach();
  });

  it("are dropped by AccountsProvider when the account changes, as the notification settings are", () => {
    const { client, queryClient } = setup(ada, on);
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    queryClient.setQueryData(accountQueryKeys.notificationSettings, { types: {} });
    queryClient.setQueryData(accountQueryKeys.legalChanges, []);
    render(
      <QueryClientProvider client={queryClient}>
        <AccountsProvider client={client}>{null}</AccountsProvider>
      </QueryClientProvider>,
    );
    act(() => client.useSession.setState({ user: { id: 2, email: "ben@example.com" } as never }));
    expect(queryClient.getQueryData(accountQueryKeys.billingOverview)).toBeUndefined();
    expect(queryClient.getQueryData(accountQueryKeys.notificationSettings)).toBeUndefined();
    // Public, the same for everybody: kept.
    expect(queryClient.getQueryData(accountQueryKeys.legalChanges)).toEqual([]);
    client.detach();
  });
});

describe("useBillingActions: the payer's doors", () => {
  const key = "app.billing-checkout";

  it("notes the departure with the overview at the time, before the caller goes to the checkout", async () => {
    const { wrapper, client, queryClient } = setup(ada, on);
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    const { result } = renderHook(() => useBillingActions({ storageKey: key }), { wrapper });
    let noted: string | null = null;
    await act(() =>
      result.current.checkout.mutateAsync(
        { plan: "plus", interval: "year", currency: "CHF" },
        { onSuccess: () => (noted = localStorage.getItem(key)) },
      ),
    );
    expect(JSON.parse(noted ?? "null")).toMatchObject({ payer: "1", before: checkoutFingerprint(overview as never) });
    client.detach();
  });

  it("notes a switch before it is sent, then puts the way back's marker on the address", async () => {
    const { wrapper, client, queryClient, where } = setup(ada, (config) => {
      if (config.url === "/billing/plan") {
        // The note is there by the time the request goes out.
        expect(localStorage.getItem(key)).not.toBeNull();
        return { status: 200, data: {} };
      }
      return on(config);
    });
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    const { result } = renderHook(() => useBillingActions({ storageKey: key }), { wrapper });
    await act(() => result.current.switchPlan.mutateAsync({ plan: "plus", interval: "year" }));
    await waitFor(() => expect(where.search).toBe("?checkout=done"));
    client.detach();
  });

  it("notes nothing for a payer of null, and kastlan's company where it is named", async () => {
    const { wrapper, client } = setup(ada, on);
    const { result } = renderHook(
      () => ({ none: useBillingActions({ storageKey: key, payer: null }), firm: useBillingActions({ payer: 9 }) }),
      { wrapper },
    );
    await act(() => result.current.none.checkout.mutateAsync({ plan: "plus", interval: "year", currency: "CHF" }));
    expect(localStorage.getItem(key)).toBeNull();
    await act(() => result.current.firm.checkout.mutateAsync({ plan: "plus", interval: "year", currency: "CHF" }));
    expect(JSON.parse(localStorage.getItem("eifi1-billing-checkout") ?? "null")).toMatchObject({ payer: "9" });
    client.detach();
  });

  it("reads the overview again after kastlan's in-app cancel and its undo", async () => {
    const { wrapper, client, queryClient } = setup(ada, () => ({ status: 204 }));
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    const { result } = renderHook(() => useBillingActions(), { wrapper });
    await act(() => result.current.cancel.mutateAsync());
    expect(queryClient.getQueryState(accountQueryKeys.billingOverview)?.isInvalidated).toBe(true);
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    await act(() => result.current.resume.mutateAsync());
    expect(queryClient.getQueryState(accountQueryKeys.billingOverview)?.isInvalidated).toBe(true);
    client.detach();
  });
});

describe("useBillingPortal: the provider's portal in a new tab", () => {
  it("opens the tab inside the call, says which target is on its way, then points the tab there", async () => {
    const { wrapper, client, bodies } = setup(ada, () => ({
      status: 200,
      data: { url: "https://pay.example/portal" },
    }));
    const tab = { opener: {}, closed: false, location: { href: "" }, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as never);
    const { result } = renderHook(() => useBillingPortal(), { wrapper });
    let done!: Promise<void>;
    act(() => {
      done = result.current.open("cancel");
    });
    // Synchronously, in the click: a tab opened after an await is a blocked pop-up.
    expect(open).toHaveBeenCalledTimes(1);
    expect(result.current.opening).toBe("cancel");
    await act(() => done);
    expect(tab.location.href).toBe("https://pay.example/portal");
    expect(result.current.opening).toBeNull();
    expect(bodies).toEqual([{ target: "cancel" }]);
    open.mockRestore();
    client.detach();
  });

  it("never rejects: a refusal closes the tab and goes to onError", async () => {
    const { wrapper, client } = setup(ada, () => ({ status: 409, data: { code: "billing_not_at_provider" } }));
    const tab = { opener: {}, closed: false, location: { href: "" }, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as never);
    const onError = vi.fn();
    const { result } = renderHook(() => useBillingPortal({ onError }), { wrapper });
    await act(() => result.current.open("overview"));
    expect(tab.close).toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.opening).toBeNull();
    open.mockRestore();
    client.detach();
  });
});

describe("useBillingCheckoutReturn: payment processing on the way back", () => {
  it("consumes the marker, polls the overview until it moved, then reads the status and the plans again", async () => {
    const key = "app.billing-checkout";
    let answer = overview;
    const { wrapper, client, queryClient, where } = setup(
      ada,
      (config) => (config.url === "/billing/overview" ? { status: 200, data: answer } : on(config)),
      "/settings/subscription?checkout=done",
    );
    noteCheckoutStarted(1, overview as never, { storageKey: key });
    const onLanded = vi.fn();
    const { result } = renderHook(() => useBillingCheckoutReturn({ storageKey: key, onLanded }), { wrapper });
    await waitFor(() => expect(result.current.processing).toBe(true));
    await waitFor(() => expect(where.search).toBe(""));
    queryClient.setQueryData(accountQueryKeys.billingPlans, []);
    answer = { ...overview, paid: { plan: "plus", interval: "year", currency: "CHF" } };
    act(() => result.current.checkAgain());
    await waitFor(() => expect(result.current.processing).toBe(false));
    expect(onLanded).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryState(accountQueryKeys.billingPlans)?.isInvalidated).toBe(true);
    client.detach();
  });

  it("leaves the marker in the address for anybody the app's payer rule excludes", async () => {
    const { wrapper, client, where } = setup(ada, on, "/settings/subscription?checkout=done");
    const { result } = renderHook(() => useBillingCheckoutReturn({ enabled: false }), { wrapper });
    await act(async () => {});
    expect(result.current.processing).toBe(false);
    expect(where.search).toBe("?checkout=done");
    client.detach();
  });
});

describe("the operator's plans", () => {
  it("reads the catalogue once, and a change, refused too, reads the admin's data and the billing again", async () => {
    const { wrapper, client, queryClient, sent } = setup(ada, (config) =>
      config.method === "get"
        ? { status: 200, data: [{ code: "free", limits: {}, sort: 0 }] }
        : { status: 409, data: { code: "confirmation_required" } },
    );
    const { result } = renderHook(() => ({ plans: useAdminPlans(), change: useAdminPlanChange() }), { wrapper });
    await waitFor(() => expect(result.current.plans.data).toHaveLength(1));
    queryClient.setQueryData(accountQueryKeys.roster({}), { users: [] });
    queryClient.setQueryData(accountQueryKeys.billingOverview, overview);
    await act(() =>
      result.current.change.mutateAsync({ targetId: 7, plan: "plus", acknowledged: false }).catch(() => undefined),
    );
    expect(sent).toContain("post /admin/users/7/plan");
    expect(queryClient.getQueryState(accountQueryKeys.roster({}))?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(accountQueryKeys.billingOverview)?.isInvalidated).toBe(true);
    client.detach();
  });
});

afterEach(() => localStorage.clear());
