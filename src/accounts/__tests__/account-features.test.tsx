import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defineFeatureCatalog } from "../../features/feature-catalog";
import { useFeature, useFeatureSettings } from "../../features/feature-provider";
import { fakeFetch, fakeHttp } from "../../test/fake-axios";
import type { Cfg } from "../../test/fake-axios";
import { AccountFeatureProvider } from "../account-features";
import { AccountsProvider } from "../accounts-context";
import { createAccountsClient } from "../accounts-client";

/** 0.71 (keksdose): the feature level and areas on the client's session, written with
 *  `PATCH /auth/me` (server-kit 0.36's `feature_level`, `feature_areas`). */

const FEATURES = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping"],
  defaultLevel: "simple",
  features: { "nav.rules": { level: "enhanced" }, "nav.prices": { level: "simple", area: "shopping" } },
});

const ada = { id: 1, email: "ada@example.com", feature_level: "enhanced", feature_areas: [] as string[] };

const clients: Array<{ detach: () => void }> = [];
afterEach(() => {
  clients.splice(0).forEach((client) => client.detach());
  localStorage.clear();
});

function mount(user: typeof ada | null) {
  if (user) localStorage.setItem("app.session", JSON.stringify({ token: "a1", refreshToken: "r1", user }));
  const requests: Cfg[] = [];
  const client = createAccountsClient({
    http: fakeHttp((config) => {
      requests.push(config);
      const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
      return { status: 200, data: { ...ada, ...body } };
    }),
    storagePrefix: "app.",
    publicPaths: ["/"],
    fetch: fakeFetch(() => ({ status: 401 })),
    navigate: vi.fn(),
  });
  clients.push(client);
  function Probe() {
    const rules = useFeature("nav.rules");
    const { level, setArea } = useFeatureSettings();
    return (
      <>
        <p data-testid="probe">{`${level}:${rules ? "rules" : "-"}:${useFeature("nav.prices") ? "prices" : "-"}`}</p>
        <button type="button" onClick={() => void setArea("shopping", true)}>
          shopping on
        </button>
      </>
    );
  }
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AccountsProvider client={client}>
        <AccountFeatureProvider catalog={FEATURES}>
          <Probe />
        </AccountFeatureProvider>
      </AccountsProvider>
    </QueryClientProvider>,
  );
  return { client, requests };
}

describe("AccountFeatureProvider (0.71)", () => {
  it("reads the signed-in account's level and areas", () => {
    mount(ada);
    expect(screen.getByTestId("probe")).toHaveTextContent("enhanced:rules:-");
  });

  it("writes a choice with PATCH /auth/me and puts the answer in the session", async () => {
    const user = userEvent.setup();
    const { client, requests } = mount(ada);
    await user.click(screen.getByRole("button", { name: "shopping on" }));
    expect(screen.getByTestId("probe")).toHaveTextContent("enhanced:rules:prices");
    await waitFor(() => expect(requests.map((r) => `${r.method} ${r.url}`)).toContain("patch /auth/me"));
    const sent = requests.find((r) => r.method === "patch")!;
    expect(typeof sent.data === "string" ? JSON.parse(sent.data) : sent.data).toEqual({ feature_areas: ["shopping"] });
    await waitFor(() => expect(client.useSession.getState().user).toMatchObject({ feature_areas: ["shopping"] }));
  });

  it("signed out: the defaults, and a choice holds for the page without a request", async () => {
    const user = userEvent.setup();
    const { requests } = mount(null);
    expect(screen.getByTestId("probe")).toHaveTextContent("simple:-:-");
    await user.click(screen.getByRole("button", { name: "shopping on" }));
    expect(screen.getByTestId("probe")).toHaveTextContent("simple:-:prices");
    expect(requests.filter((r) => r.method === "patch")).toEqual([]);
  });
});
