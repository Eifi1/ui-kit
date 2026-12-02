import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fakeFetch, fakeHttp, tokens } from "../../test/fake-axios";
import type { Answer, Cfg } from "../../test/fake-axios";
import { useTourProgress } from "../../tour/use-tour-progress";
import { accountLegalApi } from "../account-legal-api";
import { useAdminLegalChanges, useLegalChanges, useLegalChangeSend } from "../account-legal-hooks";
import { accountNotificationsApi } from "../account-notifications-api";
import { useNotificationSettings, useUnsubscribe, useUpdateNotificationSettings } from "../account-notifications-hooks";
import { useDemoStart } from "../account-demo";
import { useLandingSession } from "../account-session";
import { accountTourProgress, useAccountTourProgress } from "../account-tours";
import { AccountsProvider, accountQueryKeys } from "../accounts-context";
import { createAccountsClient } from "../accounts-client";

/**
 * Round B's smaller parts (0.68): the notification settings and the unsubscribe, the legal
 * changes and their send, the demo's start, the tours on the account, and the landing's
 * session — each the three apps' copies made one, on the account client's `http`.
 */

type User = { id: number; email: string; is_demo?: boolean } | null;

function setup(user: User, server: (config: Cfg) => Answer = () => ({ status: 200, data: {} })) {
  if (user) localStorage.setItem("app.session", JSON.stringify({ token: "a1", refreshToken: "r1", user }));
  const requests: Cfg[] = [];
  const client = createAccountsClient({
    http: fakeHttp((config) => {
      requests.push(config);
      return server(config);
    }),
    storagePrefix: "app.",
    publicPaths: ["/"],
    fetch: fakeFetch(() => ({ status: 401 })),
    navigate: vi.fn(),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const where = { path: "" };
  function Where() {
    where.path = useLocation().pathname;
    return null;
  }
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AccountsProvider client={client}>
        <MemoryRouter initialEntries={["/demo"]}>
          <Routes>
            <Route path="*" element={children} />
          </Routes>
          <Where />
        </MemoryRouter>
      </AccountsProvider>
    </QueryClientProvider>
  );
  const sent = () => requests.map((r) => `${r.method} ${r.url}`);
  return { wrapper, queryClient, client, requests, sent, where };
}

const ada = { id: 1, email: "ada@example.com" };
const demo = { id: 5, email: "demo-5@demo.invalid", is_demo: true };

describe("useLandingSession: who looks at a public page", () => {
  it("is none, a demo or an account, from the client's session, and follows it", () => {
    const { wrapper, client } = setup(null);
    const { result } = renderHook(() => useLandingSession(), { wrapper });
    expect(result.current).toBe("none");
    act(() => client.useSession.setState({ token: "d1", user: demo as never }));
    expect(result.current).toBe("demo");
    act(() => client.useSession.setState({ token: "a1", user: ada as never }));
    expect(result.current).toBe("user");
    client.detach();
  });
});

describe("the notification settings", () => {
  const settings = { types: { feedback_answered: { app: null, push: null, email: true } } };

  it("types the four routes, the token encoded and the answer passed on", async () => {
    const requests: Cfg[] = [];
    const routes = accountNotificationsApi(
      fakeHttp((config) => {
        requests.push(config);
        return { status: 200, data: config.method === "post" ? { stopped: "these" } : settings };
      }),
    );
    await routes.settings();
    await routes.update({ types: { feedback_answered: { email: false } } });
    await expect(routes.unsubscribe("v1.a/b.c")).resolves.toEqual({ stopped: "these" });
    await routes.unsubscribeAll("v1.ab.c");
    expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      "get /notifications/settings",
      "patch /notifications/settings",
      "post /notifications/unsubscribe/v1.a%2Fb.c",
      "post /notifications/unsubscribe/v1.ab.c/all",
    ]);
    expect(requests[1].data).toEqual({ types: { feedback_answered: { email: false } } });
  });

  it("reads them for an account, and puts a change's whole answer into the cache", async () => {
    const changed = { types: { feedback_answered: { app: null, push: null, email: false } } };
    const { wrapper, client } = setup(ada, (config) => ({
      status: 200,
      data: config.method === "patch" ? changed : settings,
    }));
    const { result } = renderHook(
      () => ({ read: useNotificationSettings(), update: useUpdateNotificationSettings() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.read.data).toEqual(settings));
    await act(() => result.current.update.mutateAsync({ types: { feedback_answered: { email: false } } }));
    await waitFor(() => expect(result.current.read.data).toEqual(changed));
    client.detach();
  });

  it("asks nothing for a demo, signed out, or where the app's rule says no", async () => {
    for (const [user, enabled] of [
      [demo, true],
      [null, true],
      [ada, false],
    ] as const) {
      const { wrapper, client, sent } = setup(user);
      renderHook(() => useNotificationSettings({ enabled }), { wrapper });
      await act(async () => {});
      expect(sent()).toEqual([]);
      client.detach();
      localStorage.clear();
    }
  });

  it("hands UnsubscribePanel its two doors, signed out too", async () => {
    const { wrapper, client, sent } = setup(null, () => ({ status: 200, data: { stopped: "all" } }));
    const { result } = renderHook(() => useUnsubscribe(), { wrapper });
    await result.current.onStop("v1.ab.c");
    await result.current.onStopAll("v1.ab.c");
    expect(sent()).toEqual(["post /notifications/unsubscribe/v1.ab.c", "post /notifications/unsubscribe/v1.ab.c/all"]);
    client.detach();
  });
});

describe("the legal changes", () => {
  const row = {
    key: "terms:2027-01-15",
    page: "terms",
    announced: "2026-12-01",
    effective: "2027-01-15",
    mail_by: "2026-12-16",
    href: null,
    send: "open",
    recipients: 450,
    mailed: 0,
  };

  it("types the public list and the admin's two routes", async () => {
    const requests: Cfg[] = [];
    const routes = accountLegalApi(
      fakeHttp((config) => {
        requests.push(config);
        return { status: 200, data: [] };
      }),
    );
    await routes.changes();
    await routes.admin.standing();
    await routes.admin.send("terms:2027-01-15");
    expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      "get /legal/changes",
      "get /admin/legal-changes",
      "post /admin/legal-changes/send",
    ]);
    expect(requests[2].data).toEqual({ key: "terms:2027-01-15" });
  });

  it("reads the public list without a session, unless the app says not to", async () => {
    const { wrapper, client, sent } = setup(null, () => ({ status: 200, data: [] }));
    const { result } = renderHook(() => useLegalChanges(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(sent()).toEqual(["get /legal/changes"]);
    client.detach();
    const off = setup(null);
    renderHook(() => useLegalChanges({ enabled: false }), { wrapper: off.wrapper });
    await act(async () => {});
    expect(off.sent()).toEqual([]);
    off.client.detach();
  });

  it("sends batch after batch until the server stops for another reason, the row's counts moving with each", async () => {
    let batch = 0;
    const counts: number[] = [];
    const { wrapper, client, queryClient, sent } = setup(ada, (config) => {
      if (config.method === "get") return { status: 200, data: [row] };
      batch += 1;
      const mailed = Math.min(batch * 200, 450);
      return {
        status: 200,
        data: {
          key: row.key,
          sent: 200,
          skipped: 0,
          failed: 0,
          complete: mailed === 450,
          stopped: mailed === 450 ? "done" : "batch",
          recipients: 450,
          mailed,
        },
      };
    });
    const { result } = renderHook(() => ({ list: useAdminLegalChanges(), send: useLegalChangeSend() }), { wrapper });
    await waitFor(() => expect(result.current.list.data).toEqual([row]));
    const unwatch = queryClient.getQueryCache().subscribe(() => {
      const rows = queryClient.getQueryData<(typeof row)[]>(accountQueryKeys.adminLegalChanges);
      const mailed = rows?.[0]?.mailed;
      if (mailed !== undefined && counts.at(-1) !== mailed) counts.push(mailed);
    });
    const last = await act(() => result.current.send.mutateAsync(row.key));
    unwatch();
    expect(last).toMatchObject({ stopped: "done", mailed: 450 });
    expect(batch).toBe(3);
    expect(counts.slice(0, 3)).toEqual([200, 400, 450]);
    // Done, the list is read again: the server's counts, not the batches' sum.
    await waitFor(() => expect(sent().filter((line) => line === "get /admin/legal-changes")).toHaveLength(2));
    client.detach();
  });
});

describe("useDemoStart: DemoStart's two props", () => {
  it("starts the demo in the visitor's language, keeps its session as the client's, and opens the home page", async () => {
    const answer = { ...tokens("d1", null, demo), expires_at: "2026-12-02T06:00:00Z" };
    const { wrapper, client, requests, where } = setup(null, () => ({ status: 201, data: answer }));
    const { result } = renderHook(() => useDemoStart({ locale: "de-CH", home: "/dashboard" }), { wrapper });
    const started = await result.current.start();
    expect(`${requests[0].method} ${requests[0].url}`).toBe("post /auth/demo-session");
    expect(requests[0].data).toEqual({ locale: "de-CH" });
    act(() => result.current.onStarted(started));
    expect(client.useSession.getState()).toMatchObject({ token: "d1", user: { id: 5, is_demo: true } });
    await waitFor(() => expect(where.path).toBe("/dashboard"));
    client.detach();
  });

  it("sends an empty body without a language: the server's default", async () => {
    const { wrapper, client, requests } = setup(null, () => ({ status: 201, data: tokens("d1", null, demo) }));
    const { result } = renderHook(() => useDemoStart({ home: "/" }), { wrapper });
    await result.current.start();
    expect(requests[0].data).toEqual({});
    client.detach();
  });
});

describe("accountTourProgress: tours on the account", () => {
  it("keeps one options object per key: the device signed out, a demo's own key, an account's behind its record", () => {
    const tours = accountTourProgress(
      fakeHttp(() => ({ status: 200, data: { completed: {} } })),
      {
        storageKey: "app.tours",
      },
    );
    expect(tours.optionsFor(null)).toEqual({ storageKey: "app.tours" });
    expect(tours.optionsFor(null)).toBe(tours.optionsFor(undefined));
    expect(tours.optionsFor(demo)).toEqual({ storageKey: "app.tours:5" });
    const account = tours.optionsFor(ada);
    expect(account).toEqual({ storageKey: "app.tours:1", account: tours.account });
    expect(tours.optionsFor({ ...ada })).toBe(account);
  });

  it("takes the app's own spelling of an account's key, the device record's older shape and the adoption", () => {
    const migrate = (raw: unknown) => (Array.isArray(raw) ? {} : undefined);
    const tours = accountTourProgress(
      fakeHttp(() => ({ status: 200 })),
      {
        storageKey: "app.tours:visitor",
        accountKey: (id) => `app.tours:${id}`,
        migrate,
        adopt: { storageKey: "app.tours.old", discard: true },
      },
    );
    expect(tours.optionsFor(null)).toEqual({ storageKey: "app.tours:visitor", migrate });
    expect(tours.optionsFor(ada).storageKey).toBe("app.tours:1");
    expect(tours.account.adopt).toEqual({ storageKey: "app.tours.old", discard: true });
  });

  it("loads and saves the record on the account client's instance, and forgets the cache at the session's end", async () => {
    const { wrapper, client, sent, requests } = setup(ada, (config) => ({
      status: 200,
      data: { completed: config.method === "patch" ? { intro: "2026-12-01T10:00:00Z" } : {} },
    }));
    const tours = accountTourProgress(client.http, { storageKey: "app.tours" });
    const { result } = renderHook(() => useTourProgress(useAccountTourProgress(tours)), { wrapper });
    await waitFor(() => expect(sent()).toContain("get /tours/progress"));
    act(() => {
      result.current.complete("intro");
    });
    await waitFor(() => expect(sent()).toContain("patch /tours/progress"));
    expect(requests.find((r) => r.method === "patch")?.data).toMatchObject({
      completed: { intro: expect.any(String) },
    });
    await waitFor(() => expect(result.current.completed.intro).toBeTruthy());
    act(() => tours.forget(ada));
    expect(localStorage.getItem("app.tours:1")).toBeNull();
    expect(result.current.completed).toEqual({});
    client.detach();
  });
});

afterEach(() => localStorage.clear());
