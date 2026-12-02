import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COMPLETE_NAME_LABELS } from "../../auth/complete-name-dialog-labels";
import { toast } from "../../components/toast";
import { fakeFetch, fakeHttp, tokens } from "../../test/fake-axios";
import { drainTasks } from "../../test/tasks";
import type { Answer, Cfg } from "../../test/fake-axios";
import { createContrastStore } from "../../theme/contrast";
import { createTextSizeStore } from "../../theme/text-size";
import { AccountCompleteNamePrompt } from "../account-name-prompt";
import {
  useAccountAppearancePicks,
  useAccountLanguageSave,
  useAccountLocale,
  useAccountZoneReport,
} from "../account-shell";
import type { AccountMe } from "../accounts-api";
import { AccountsProvider } from "../accounts-context";
import { createAccountsClient } from "../accounts-client";

/**
 * The account wired into the shell (0.68, kit round B): the name question, the device's zone,
 * the account's language and its appearance on the client's session — Kurvenschmiede's
 * `complete-name-gate.test.tsx` and `device-zone-report.test.tsx`, keksdose's prompt and
 * account-language wiring, held once.
 */

const LABELS = DEFAULT_COMPLETE_NAME_LABELS;
const LATER = "app.name-later";

/** A server-kit access token: its payload carries the server session (`sid`). */
function jwt(claims: Record<string, unknown>): string {
  const part = (value: unknown) =>
    btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${part({ alg: "HS256", typ: "JWT" })}.${part(claims)}.sig`;
}

const account = (fields: Partial<AccountMe> & { id: number }): AccountMe => ({
  email: `user-${fields.id}@example.com`,
  first_name: "Chassis Engineer",
  last_name: "",
  locale: "de-CH",
  role: "MEMBER",
  is_active: true,
  email_verified: true,
  created_at: "2026-10-07T00:00:00Z",
  name_incomplete: true,
  device_timezone: null,
  ...fields,
});

const clients: Array<{ detach(): void }> = [];

/** A client on a fake server that answers `/auth/me` from `server.me` and a profile save by
 *  merging the patch into it. */
function setup(me: AccountMe | null, routes: Record<string, (config: Cfg) => Answer> = {}) {
  const server = { me };
  const requests: Cfg[] = [];
  const http = fakeHttp((config) => {
    requests.push(config);
    const route = `${config.method} ${config.url}`;
    if (routes[route]) return routes[route](config);
    if (route === "get /auth/me") return { status: 200, data: server.me };
    if (route === "patch /auth/me") {
      server.me = { ...server.me!, ...(config.data as object) };
      if ("first_name" in (config.data as object)) server.me.name_incomplete = false;
      return { status: 200, data: server.me };
    }
    return { status: 204 };
  });
  const client = createAccountsClient<AccountMe>({
    http,
    storagePrefix: "app.",
    publicPaths: ["/"],
    fetch: fakeFetch(() => ({ status: 401 })),
    navigate: vi.fn(),
  });
  clients.push(client);
  if (me) client.storeSession(tokens(jwt({ sub: String(me.id), sid: "s1" }), "r1", me));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AccountsProvider client={client}>{children}</AccountsProvider>
    </QueryClientProvider>
  );
  const patches = () => requests.filter((r) => r.method === "patch").map((r) => r.data);
  return { client, server, wrapper, patches, requests };
}

/** This device's zone, as the browser answers it. */
function deviceIn(zone: string) {
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    ...new Intl.DateTimeFormat().resolvedOptions(),
    timeZone: zone,
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  for (const client of clients.splice(0)) client.detach();
  vi.restoreAllMocks();
});

describe("AccountCompleteNamePrompt", () => {
  it("asks an account whose name is incomplete, with what it holds, and saves the two parts", async () => {
    const user = userEvent.setup();
    const { wrapper, patches, client } = setup(account({ id: 1 }));
    render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    const first = await screen.findByLabelText(LABELS.firstName);
    expect(first).toHaveValue("Chassis Engineer");
    await user.clear(first);
    await user.type(first, "Chassis");
    await user.type(screen.getByLabelText(LABELS.lastName), "Engineer");
    await user.click(screen.getByRole("button", { name: LABELS.save }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(patches()).toEqual([{ first_name: "Chassis", last_name: "Engineer" }]);
    expect(client.useSession.getState().user?.name_incomplete).toBe(false);
  });

  it("holds Later until the next sign-in: a reload and a renewal are none, another account is asked", async () => {
    const user = userEvent.setup();
    const ada = account({ id: 1 });
    const { wrapper, client, server, requests } = setup(ada);
    const asked = () => requests.filter((r) => r.url === "/auth/me").length;
    const first = render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    await user.click(await screen.findByRole("button", { name: LABELS.later }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    first.unmount();

    // A reload, and a renewal: the same server session under a fresh token.
    act(() => client.storeSession(tokens(jwt({ sub: "1", sid: "s1", n: 2 }), "r2", ada)));
    const before = asked();
    const again = render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    await waitFor(() => expect(asked()).toBeGreaterThan(before));
    expect(screen.queryByRole("dialog")).toBeNull();
    again.unmount();

    // A sign-in: a new server session.
    act(() => client.storeSession(tokens(jwt({ sub: "1", sid: "s2" }), "r3", ada)));
    const signedIn = render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    expect(await screen.findByRole("dialog", { name: LABELS.title })).toBeInTheDocument();
    signedIn.unmount();

    // Another account in the same server session's place is asked, whatever Ada said.
    sessionStorage.setItem(LATER, JSON.stringify({ account: 1, session: "s3" }));
    server.me = account({ id: 2 });
    act(() => client.storeSession(tokens(jwt({ sub: "2", sid: "s3" }), "r4", server.me!)));
    render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    expect(await screen.findByRole("dialog", { name: LABELS.title })).toBeInTheDocument();
  });

  it("tells a sign-in from a renewal by the account alone for a token with no session, and forgets Later signed out", async () => {
    const user = userEvent.setup();
    const ada = account({ id: 1 });
    const { wrapper, client, server } = setup(null);
    server.me = ada;
    act(() => client.storeSession(tokens("opaque-1", "r1", ada)));
    render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    await user.click(await screen.findByRole("button", { name: LABELS.later }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    act(() => client.storeSession(tokens("opaque-2", "r2", ada)));
    expect(screen.queryByRole("dialog")).toBeNull();

    await act(() => client.signOut());
    expect(sessionStorage.getItem(LATER)).toBeNull();
    act(() => client.storeSession(tokens("opaque-3", "r3", ada)));
    expect(await screen.findByRole("dialog", { name: LABELS.title })).toBeInTheDocument();
  });

  it("never asks a demo, an account whose name is complete, or nobody", async () => {
    const demo = setup(account({ id: 3, is_demo: true }));
    const done = setup(account({ id: 4, last_name: "Engineer", name_incomplete: false }));
    const nobody = setup(null);
    for (const { wrapper } of [demo, done, nobody])
      render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    await waitFor(() => expect(demo.requests.some((r) => r.url === "/auth/me")).toBe(true));
    await drainTasks();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks a session kept from before the flag once the server has answered", async () => {
    const stored = account({ id: 5 });
    delete stored.name_incomplete;
    const { wrapper, server } = setup(stored);
    server.me = account({ id: 5 });
    render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    expect(await screen.findByRole("dialog", { name: LABELS.title })).toBeInTheDocument();
  });

  it("keeps the names and says why when the save fails", async () => {
    const user = userEvent.setup();
    const { wrapper } = setup(account({ id: 6, last_name: "Engineer" }), {
      "patch /auth/me": () => ({ status: 503 }),
    });
    render(<AccountCompleteNamePrompt storageKey={LATER} />, { wrapper });
    await user.click(await screen.findByRole("button", { name: LABELS.save }));
    expect(await screen.findByRole("alert")).not.toHaveTextContent(LABELS.failed);
    expect(screen.getByLabelText(LABELS.lastName)).toHaveValue("Engineer");
  });
});

describe("useAccountZoneReport", () => {
  it("reports a zone the account has not stored, and the session keeps the answer", async () => {
    deviceIn("Asia/Tokyo");
    const { wrapper, patches, client } = setup(account({ id: 41, device_timezone: null }));
    renderHook(() => useAccountZoneReport(), { wrapper });
    await waitFor(() => expect(patches()).toEqual([{ device_timezone: "Asia/Tokyo" }]));
    await waitFor(() => expect(client.useSession.getState().user?.device_timezone).toBe("Asia/Tokyo"));
  });

  it("sends nothing for a demo, signed out, or for the zone already stored", async () => {
    deviceIn("Europe/Zurich");
    const cases = [
      setup(account({ id: 42, is_demo: true })),
      setup(null),
      setup(account({ id: 43, device_timezone: "Europe/Zurich" })),
    ];
    for (const { wrapper } of cases) renderHook(() => useAccountZoneReport(), { wrapper });
    await drainTasks();
    expect(cases.flatMap(({ patches }) => patches())).toEqual([]);
  });
});

describe("the account's language", () => {
  it("useAccountLocale is the server's answer, never the stored copy", async () => {
    const { wrapper, server } = setup(account({ id: 7, locale: "de-CH" }));
    server.me = account({ id: 7, locale: "fr" });
    const { result } = renderHook(() => useAccountLocale(), { wrapper });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe("fr"));
  });

  it("useAccountLocale is undefined signed out", () => {
    const { wrapper } = setup(null);
    const { result } = renderHook(() => useAccountLocale(), { wrapper });
    expect(result.current).toBeUndefined();
  });

  it("useAccountLanguageSave hands a pick the account, the demo flag and the save", async () => {
    const { wrapper, patches, client } = setup(account({ id: 8, locale: "de-CH" }));
    const { result, rerender } = renderHook(() => useAccountLanguageSave(), { wrapper });
    expect(result.current).toMatchObject({ account: "de-CH", isDemo: false });
    const before = result.current;
    rerender();
    expect(result.current).toBe(before);
    await act(() => result.current.save("it"));
    expect(patches()).toEqual([{ locale: "it" }]);
    expect(client.useSession.getState().user?.locale).toBe("it");

    act(() => client.useSession.setState({ token: null, user: null }));
    expect(result.current.account).toBeUndefined();
    act(() => client.useSession.setState({ token: "d", user: account({ id: 9, is_demo: true }) }));
    expect(result.current.isDemo).toBe(true);
  });
});

describe("useAccountAppearancePicks", () => {
  let n = 0;
  const stores = () => ({
    textSize: createTextSizeStore(`shell-text-${++n}`).useTextSizeStore,
    contrast: createContrastStore(`shell-contrast-${n}`).useContrastStore,
  });

  it("puts the account's values in force, and writes a pick to the device and the account", async () => {
    const { wrapper, patches } = setup(account({ id: 10, text_size: "large", contrast: null }));
    const both = stores();
    const { result } = renderHook(() => useAccountAppearancePicks(both), { wrapper });
    expect(result.current).toMatchObject({ textSize: "large", contrast: "system" });
    expect(result.current.sources).toEqual({ textSize: "account", contrast: "default" });
    await act(() => result.current.pickContrast("more"));
    expect(both.contrast.getState().contrast).toBe("more");
    expect(patches()).toEqual([{ contrast: "more" }]);
    expect(result.current.sources.contrast).toBe("device");
  });

  it("says a failed save with the kit's toast and never rejects; the device keeps the pick", async () => {
    const error = vi.spyOn(toast, "error").mockImplementation(() => 1);
    const { wrapper } = setup(account({ id: 11 }), { "patch /auth/me": () => ({ status: 503 }) });
    const both = stores();
    const { result } = renderHook(() => useAccountAppearancePicks(both), { wrapper });
    await act(() => result.current.pickTextSize("xlarge"));
    expect(both.textSize.getState().size).toBe("xlarge");
    expect(error).toHaveBeenCalledWith("Couldn't save this to your account. It still applies on this device.");

    const onSaveFailed = vi.fn();
    const own = renderHook(() => useAccountAppearancePicks(both, { onSaveFailed }), { wrapper });
    await act(() => own.result.current.pickContrast("standard"));
    expect(onSaveFailed).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("keeps a demo's pick on the device", async () => {
    const { wrapper, patches } = setup(account({ id: 12, is_demo: true }));
    const both = stores();
    const { result } = renderHook(() => useAccountAppearancePicks(both), { wrapper });
    await act(() => result.current.pickTextSize("large"));
    expect(both.textSize.getState().size).toBe("large");
    expect(patches()).toEqual([]);
  });
});
