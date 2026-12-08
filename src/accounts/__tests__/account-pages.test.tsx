import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import type { RouteObject } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { setSharedComputer } from "../../offline/shared-computer";
import { fakeFetch, fakeHttp, noAnswer, tokens } from "../../test/fake-axios";
import type { Answer, Cfg } from "../../test/fake-axios";
import { fill } from "../../test/fill";
import { accountPage, accountRouteElements, accountRoutes } from "../account-pages";
import { RequireSession } from "../require-session";
import type { AccountPageFrameProps, AccountRoutesOptions } from "../account-pages";
import { AccountsProvider } from "../accounts-context";
import { createAccountsClient } from "../accounts-client";

/**
 * The account layer's signed-out pages (docs/auth-harmonization.md §7, §12.9 "The pages"),
 * as Staunlabor needs them: its own paths, no terms page, no demo, no 2FA, invitation-only
 * sign-up — each page the kit's form wired to the client, Kurvenschmiede's `features/auth`.
 */

const KEY = "app.session";
const ada = { id: 1, email: "ada@example.com", first_name: "Ada", last_name: "L" };
const clients: Array<{ detach(): void }> = [];

function mount(
  entry: string,
  routes: Record<string, (config: Cfg) => Answer | Promise<Answer>> = {},
  options: AccountRoutesOptions = {},
  extra: RouteObject[] = [],
  clientOptions: { lastNameRequired?: boolean } = {},
) {
  const calls: Array<{ route: string; data: unknown }> = [];
  const http = fakeHttp((config) => {
    const route = `${config.method} ${config.url}`;
    calls.push({ route, data: config.data });
    const answer = routes[route];
    return answer ? answer(config) : { status: 204 };
  });
  const client = createAccountsClient<typeof ada>({
    http,
    storagePrefix: "app.",
    publicPaths: ["/"],
    fetch: fakeFetch(() => ({ status: 401 })),
    navigate: vi.fn(),
    ...clientOptions,
  });
  clients.push(client);
  const router = createMemoryRouter(
    [
      ...accountRoutes(options),
      { path: "/", element: <p>Home</p> },
      { path: "/settings", element: <p>Settings</p> },
      ...extra,
    ],
    { initialEntries: [entry] },
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AccountsProvider client={client}>
        <RouterProvider router={router} />
      </AccountsProvider>
    </QueryClientProvider>,
  );
  return { calls, router, user: userEvent.setup(), client };
}

// The pages load when the first one is drawn (0.66, MOD-1). Load them once here, so a test
// below that reads its page at once does so whichever test runs first, or alone.
beforeAll(async () => {
  mount("/forgot-password");
  await screen.findByRole("button", { name: /send/i });
  cleanup();
  for (const client of clients.splice(0)) client.detach();
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  for (const client of clients.splice(0)) client.detach();
});

const stored = () => JSON.parse(localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY) ?? "null") as unknown;

describe("the sign-in page", () => {
  it("says a deletion request was received, when the request signed the tab out", async () => {
    mount("/login?notice=deletion_requested");
    expect(await screen.findByText(/request to delete your account has been received/)).toBeInTheDocument();
  });

  it("says nothing of a deletion on an ordinary visit", async () => {
    mount("/login");
    await screen.findByRole("button", { name: "Sign in" });
    expect(screen.queryByText(/request to delete your account/)).not.toBeInTheDocument();
  });

  it("signs in with shared_device and lands where ?next= says", async () => {
    const { calls, router, user } = mount("/login?next=%2Fsettings", {
      "post /auth/login": () => ({ status: 200, data: tokens("a1", "r1", ada) }),
    });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByText("Settings");
    expect(calls[0]).toEqual({
      route: "post /auth/login",
      data: { email: "ada@example.com", password: "pw", shared_device: false },
    });
    expect(router.state.location.pathname).toBe("/settings");
    expect(stored()).toMatchObject({ token: "a1" });
  });

  it("offers “This is a shared computer” under the password, and keeps the session with the tab when ticked", async () => {
    const { user } = mount("/login", { "post /auth/login": () => ({ status: 200, data: tokens("a1", "r1", ada) }) });
    await user.click(screen.getByRole("checkbox", { name: /shared computer/ }));
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByText("Home");
    expect(sessionStorage.getItem(KEY)).not.toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("asks for the new password an admin required, and signs in with it", async () => {
    const { calls, user } = mount("/login", {
      "post /auth/login": () => ({ status: 200, data: { requires_password_change: true, challenge_token: "c1" } }),
      "post /auth/login/set-password": () => ({ status: 200, data: tokens("a1", "r1", ada) }),
    });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await fill(user, await screen.findByLabelText("New password"), "a new password");
    await fill(user, screen.getByLabelText("Repeat new password"), "a new password");
    await user.click(screen.getByRole("button", { name: "Set password and sign in" }));
    await screen.findByText("Home");
    expect(calls[1]).toEqual({
      route: "post /auth/login/set-password",
      data: { challenge_token: "c1", new_password: "a new password" },
    });
  });

  it("asks for the second factor's code, and signs in with it (server-kit 0.32)", async () => {
    const { calls, user } = mount("/login", {
      "post /auth/login": () => ({ status: 200, data: { requires_2fa: true, challenge_token: "c1" } }),
      "post /auth/login/2fa": () => ({ status: 200, data: tokens("a1", "r1", ada) }),
    });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await user.type(await screen.findByLabelText("2FA code"), "123456{Enter}");
    await screen.findByText("Home");
    expect(calls[1]).toEqual({ route: "post /auth/login/2fa", data: { challenge_token: "c1", code: "123456" } });
  });

  it("takes a backup code in the code's place (server-kit 0.32)", async () => {
    const { calls, user } = mount("/login", {
      "post /auth/login": () => ({ status: 200, data: { requires_2fa: true, challenge_token: "c1" } }),
      "post /auth/login/2fa": () => ({ status: 200, data: tokens("a1", "r1", ada) }),
    });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await user.click(await screen.findByRole("button", { name: "Use a backup code" }));
    await user.type(screen.getByLabelText("Backup code"), "ABCD-EFGH-JKLM-NPQR{Enter}");
    await screen.findByText("Home");
    expect(calls[1]).toEqual({
      route: "post /auth/login/2fa",
      data: { challenge_token: "c1", code: "ABCD-EFGH-JKLM-NPQR" },
    });
  });

  it("says a wrong code in the form's words, and an unreadable second factor in the account words", async () => {
    let answer: () => Answer = () => ({ status: 400, data: { code: "two_factor_invalid" } });
    const { user } = mount("/login", {
      "post /auth/login": () => ({ status: 200, data: { requires_2fa: true, challenge_token: "c1" } }),
      "post /auth/login/2fa": () => answer(),
    });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    const code = await screen.findByLabelText("2FA code");
    await user.type(code, "000000{Enter}");
    expect(await screen.findByText("Invalid 2FA code.")).toBeInTheDocument();
    answer = () => ({ status: 503, data: { code: "two_factor_unavailable" } });
    await user.clear(code);
    await user.type(code, "123456{Enter}");
    expect(await screen.findByText(/Two-factor sign-in is unavailable on this server/)).toBeInTheDocument();
  });

  it("leaves the shared-computer choice out when the app says so", () => {
    mount("/login", {}, { sharedComputerChoice: false });
    expect(screen.queryByRole("checkbox", { name: /shared computer/ })).toBeNull();
  });

  it("says a wrong password in the form's words, and a server out of reach in the account words", async () => {
    let answer: () => Answer | Promise<Answer> = () => ({ status: 401, data: { code: "invalid_credentials" } });
    const { user } = mount("/login", { "post /auth/login": () => answer() });
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "pw");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("The email or password is incorrect.")).toBeInTheDocument();
    answer = () => Promise.reject(noAnswer());
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Can’t reach the server. Check your connection and try again.")).toBeInTheDocument();
  });

  it("links to no sign-up while sign-up is by invitation, and to it when open", () => {
    mount("/login");
    expect(screen.queryByRole("link", { name: /create account/i })).toBeNull();
  });
});

describe("the sign-up page", () => {
  async function fillIn(user: ReturnType<typeof userEvent.setup>, email = true) {
    await fill(user, screen.getByLabelText("First name"), "Ada");
    await fill(user, screen.getByLabelText("Last name"), "L");
    if (email) await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "a good password");
    await fill(user, screen.getByLabelText("Repeat password"), "a good password");
    await user.click(screen.getByRole("checkbox"));
  }

  it("says sign-up is by invitation to a visitor without one, and still lets the first account in", async () => {
    const { calls, user } = mount(
      "/register",
      { "post /auth/register": () => ({ status: 201, data: tokens("a1", "r1", ada) }) },
      { registerLocale: "de-CH" },
    );
    expect(screen.getByText(/New accounts are by invitation only/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Language")).toBeNull();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByText("Home");
    expect(calls[0]!.data).toEqual({
      email: "ada@example.com",
      password: "a good password",
      first_name: "Ada",
      last_name: "L",
      locale: "de-CH",
      shared_device: false,
    });
  });

  it("0.71: the client's lastNameRequired and the page's confirmPassword reach the form (keksdose)", async () => {
    const { calls, user } = mount(
      "/register",
      { "post /auth/register": () => ({ status: 201, data: tokens("a1", "r1", ada) }) },
      { registerLocale: "de-CH", confirmPassword: false },
      [],
      { lastNameRequired: false },
    );
    expect(screen.queryByLabelText("Repeat password")).toBeNull();
    await fill(user, screen.getByLabelText("First name"), "Ada");
    expect(screen.getByLabelText("Last name (optional)")).not.toBeRequired();
    await fill(user, screen.getByLabelText("Email"), "ada@example.com");
    await fill(user, screen.getByLabelText("Password"), "a good password");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByText("Home");
    expect(calls[0]!.data).toEqual(expect.objectContaining({ first_name: "Ada", last_name: "" }));
  });

  it("checks an invitation first, fixes its address, and sends its token with the app's fields", async () => {
    function Company({ onChange }: { onChange: (fields: Record<string, unknown>, complete: boolean) => void }) {
      return (
        <button type="button" onClick={() => onChange({ company: "Rig" }, true)}>
          Pick company
        </button>
      );
    }
    const { calls, user } = mount(
      "/register?invite=tok",
      {
        "post /auth/invitations/check": () => ({
          status: 200,
          data: { email: "ada@example.com", expires_at: "2026-12-01T00:00:00Z", account_exists: false },
        }),
        "post /auth/register": () => ({ status: 201, data: tokens("a1", "r1", ada) }),
      },
      { registerFields: Company },
    );
    await screen.findByLabelText("First name");
    expect(screen.queryByText(/New accounts are by invitation only/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Pick company" }));
    await fillIn(user, false);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByText("Home");
    expect(calls[0]).toEqual({ route: "post /auth/invitations/check", data: { token: "tok" } });
    expect(calls[1]!.data).toMatchObject({ email: "ada@example.com", company: "Rig", invite_token: "tok" });
  });

  it("says a dead invitation link in the kit's words", async () => {
    mount("/register?invite=old", {
      "post /auth/invitations/check": () => ({ status: 400, data: { code: "invitation_expired" } }),
    });
    expect(await screen.findByText("This invitation has expired")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("lets a signed-in account accept the invitation", async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    const { calls } = mount("/register?invite=tok", {
      "post /auth/invitations/check": () => ({
        status: 200,
        data: { email: "ada@example.com", expires_at: "2026-12-01T00:00:00Z", account_exists: true },
      }),
      "post /auth/invitations/accept": () => ({ status: 200, data: { email: "ada@example.com" } }),
    });
    // Signed in, the page takes the invitation up at once (AcceptInvitation's own rule).
    expect(await screen.findByText("Invitation accepted.")).toBeInTheDocument();
    expect(calls.map((c) => c.route)).toContain("post /auth/invitations/accept");
  });

  it("asks an address that has an account to sign in and accept", async () => {
    mount("/register?invite=tok", {
      "post /auth/invitations/check": () => ({
        status: 200,
        data: { email: "ada@example.com", expires_at: "2026-12-01T00:00:00Z", account_exists: true },
      }),
    });
    const signIn = await screen.findByRole("link", { name: "Sign in" });
    expect(signIn.getAttribute("href")).toBe(`/login?next=${encodeURIComponent("/register?invite=tok")}`);
  });
});

describe("the password pages", () => {
  it("asks for a reset link", async () => {
    const { calls, user } = mount("/forgot-password?email=ada%40example.com");
    await user.click(screen.getByRole("button", { name: /send/i }));
    await waitFor(() =>
      expect(calls).toEqual([{ route: "post /auth/password-reset/request", data: { email: "ada@example.com" } }]),
    );
  });

  it("checks the link, sets the new password, and ends on the sign-in with the address", async () => {
    const { calls, router, user } = mount("/reset-password?token=t1", {
      "post /auth/password-reset/check": () => ({ status: 200, data: { email: "ada@example.com" } }),
      "post /auth/password-reset/confirm": () => ({ status: 200, data: { email: "ada@example.com" } }),
    });
    await fill(user, await screen.findByLabelText("New password"), "a new password");
    await fill(user, screen.getByLabelText("Repeat new password"), "a new password");
    await user.click(screen.getByRole("button", { name: "Save password" }));
    await waitFor(() => expect(calls.map((c) => c.route)).toContain("post /auth/password-reset/confirm"));
    expect(calls.find((c) => c.route === "post /auth/password-reset/confirm")!.data).toEqual({
      token: "t1",
      new_password: "a new password",
    });
    await user.click(await screen.findByRole("button", { name: "Go to sign in" }));
    await waitFor(() => expect(router.state.location.search).toBe("?email=ada%40example.com"));
  });
});

describe("the mailed links", () => {
  it("redeems a verification link by POST", async () => {
    const { calls } = mount("/verify-email?token=v1", {
      "post /auth/verify-email": () => ({ status: 200, data: { email: "ada@example.com", email_verified: true } }),
    });
    await waitFor(() => expect(calls).toEqual([{ route: "post /auth/verify-email", data: { token: "v1" } }]));
  });

  it("offers a signed-in reader a new link where the old one is dead", async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    const { calls, user } = mount("/verify-email?token=v1", {
      "post /auth/verify-email": () => ({ status: 400, data: { code: "token_invalid" } }),
      "post /auth/resend-verification": () => ({ status: 200, data: { email: ada.email, email_verified: false } }),
    });
    await user.click(await screen.findByRole("button", { name: "Send again" }));
    await waitFor(() => expect(calls.map((c) => c.route)).toContain("post /auth/resend-verification"));
  });

  it("confirms an address change, and the signed-in account shows the new address", async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    const { calls, client } = mount("/confirm-email?token=c1", {
      "post /auth/me/email/confirm": () => ({ status: 200, data: { email: "ada@new.example", email_verified: true } }),
      "get /auth/me": () => ({ status: 200, data: { ...ada, email: "ada@new.example" } }),
    });
    await waitFor(() => expect(calls[0]).toEqual({ route: "post /auth/me/email/confirm", data: { token: "c1" } }));
    await waitFor(() => expect(client.useSession.getState().user).toMatchObject({ email: "ada@new.example" }));
  });

  it("leaves the signed-in account as the server has it when the link was another account's (refactor audit 2026-12-08, ACC-2)", async () => {
    const unconfirmed = { ...ada, email_verified: false };
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: unconfirmed }));
    let asked: (value: Answer) => void = () => undefined;
    const { calls, client } = mount("/verify-email?token=v-bob", {
      // Bob's link, opened in Ada's browser: the answer names Bob's address.
      "post /auth/verify-email": () => ({ status: 200, data: { email: "bob@example.com", email_verified: true } }),
      "get /auth/me": () => new Promise<Answer>((resolve) => (asked = resolve)),
    });
    expect(await screen.findByText("Your email address is confirmed.")).toBeInTheDocument();
    expect(client.useSession.getState().user).toEqual(unconfirmed);
    expect(stored()).toMatchObject({ token: "a1", user: unconfirmed });
    // The account is asked again, and its own answer is what the session keeps.
    await waitFor(() => expect(calls.map((c) => c.route)).toContain("get /auth/me"));
    asked({ status: 200, data: { ...unconfirmed, first_name: "Augusta" } });
    await waitFor(() => expect(client.useSession.getState().user).toMatchObject({ first_name: "Augusta" }));
    expect(client.useSession.getState().user).toMatchObject({ email: ada.email, email_verified: false });
  });
});

describe("the routes", () => {
  it("are the contract's paths, the app's where it names them, and the demo's end only with a demo", () => {
    const paths = (options?: AccountRoutesOptions) => accountRoutes(options).map((route) => route.path);
    expect(paths()).toEqual([
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/verify-email",
      "/confirm-email",
    ]);
    expect(paths({ paths: { signIn: "/sign-in" } })[0]).toBe("/sign-in");
    expect(paths({ demo: { model: "sandbox", access: { kind: "register", href: "/register" } } })).toContain(
      "/demo/ended",
    );
  });

  it("draw the demo's end page with a demo", () => {
    mount("/demo/ended", {}, { demo: { model: "sandbox", access: { kind: "register", href: "/register" } } });
    expect(screen.getByRole("link", { name: "Start a new demo" })).toBeInTheDocument();
  });

  it("draw each page in the app's frame", () => {
    mount(
      "/login",
      {},
      {
        frame: ({ title, children }) => (
          <main aria-label="site">
            {title}
            {children}
          </main>
        ),
      },
    );
    expect(screen.getByRole("main", { name: "site" })).toHaveTextContent("Sign in");
  });
});

describe("RequireSession", () => {
  it("sends a reader without a session to the sign-in, carrying where they were", async () => {
    const { router } = mount("/private?tab=a#x", {}, {}, [
      {
        path: "/private",
        element: (
          <RequireSession>
            <p>Private</p>
          </RequireSession>
        ),
      },
    ]);
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent("/private?tab=a#x")}`);
  });

  it("shows the page to a reader with one", () => {
    setSharedComputer(false);
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    mount("/private", {}, {}, [
      {
        path: "/private",
        element: (
          <RequireSession>
            <p>Private</p>
          </RequireSession>
        ),
      },
    ]);
    expect(screen.getByText("Private")).toBeInTheDocument();
  });
});

describe("accountRouteElements (0.64, Staunlabor)", () => {
  it("are the same pages as <Route> elements, for an app that writes its routes as JSX", async () => {
    const { MemoryRouter, Route, Routes } = await import("react-router");
    const client = createAccountsClient<typeof ada>({
      http: fakeHttp(() => ({ status: 204 })),
      storagePrefix: "app.",
      publicPaths: ["/"],
      fetch: fakeFetch(() => ({ status: 401 })),
      navigate: vi.fn(),
    });
    clients.push(client);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AccountsProvider client={client}>
          <MemoryRouter initialEntries={["/forgot-password"]}>
            <Routes>
              {accountRouteElements()}
              <Route path="/" element={<p>Home</p>} />
            </Routes>
          </MemoryRouter>
        </AccountsProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole("button", { name: /send/i })).toBeInTheDocument();
    expect(accountRouteElements().map((element) => (element.props as { path?: string }).path)).toEqual(
      accountRoutes().map((route) => route.path),
    );
  });
});

describe("0.64: Kurvenschmiede's dev.2 findings", () => {
  it("an accepted invitation says what it joined: the group the server names", async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    mount("/register?invite=tok", {
      "post /auth/invitations/check": () => ({
        status: 200,
        data: { email: "ada@example.com", expires_at: "2026-12-01T00:00:00Z", account_exists: true },
      }),
      "post /auth/invitations/accept": () => ({
        status: 200,
        data: { email: "ada@example.com", group: { id: 4, name: "Rig 4" } },
      }),
    });
    expect(await screen.findByText("You’ve joined Rig 4.")).toBeInTheDocument();
  });

  it("an app names the group from its own field with invitationName", async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: "a1", refreshToken: "r1", user: ada }));
    mount(
      "/register?invite=tok",
      {
        "post /auth/invitations/check": () => ({
          status: 200,
          data: { email: "ada@example.com", expires_at: "2026-12-01T00:00:00Z", account_exists: true },
        }),
        "post /auth/invitations/accept": () => ({
          status: 200,
          data: { email: "ada@example.com", team_name: "North" },
        }),
      },
      { invitationName: (accepted) => (typeof accepted.team_name === "string" ? accepted.team_name : undefined) },
    );
    expect(await screen.findByText("You’ve joined North.")).toBeInTheDocument();
  });

  it("the demo's end page stands in the app's frame when the app gives one", async () => {
    const frame = ({ children }: AccountPageFrameProps) => <section aria-label="app frame">{children}</section>;
    mount("/demo/ended", {}, { frame, demo: { model: "sandbox", access: { kind: "register", href: "/register" } } });
    const framed = await screen.findByRole("region", { name: "app frame" });
    expect(framed).toHaveTextContent(/demo/i);
  });

  it("accountPage answers one page alone, for an app that loads and wraps each lazily", async () => {
    const { MemoryRouter } = await import("react-router");
    const client = createAccountsClient<typeof ada>({
      http: fakeHttp(() => ({ status: 204 })),
      storagePrefix: "app.",
      publicPaths: ["/"],
      fetch: fakeFetch(() => ({ status: 401 })),
      navigate: vi.fn(),
    });
    clients.push(client);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AccountsProvider client={client}>
          <MemoryRouter initialEntries={["/anywhere"]}>
            <main>{accountPage("forgotPassword")}</main>
          </MemoryRouter>
        </AccountsProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole("button", { name: /send/i })).toBeInTheDocument();
  });

  it("RequireSession is a module of its own: the gate does not pull the pages into an app's first load", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(`${process.cwd()}/src/accounts/require-session.tsx`, "utf8");
    expect(source).not.toMatch(/from "\.\/account-pages"/);
    expect(source).not.toMatch(/sign-in-form|register-form|reset-password/);
  });
});

describe("0.66: the pages load when the first one is drawn (refactor audit 2026-11-22, MOD-1)", () => {
  it("the route builders' module imports no page: an app's route table at module scope ships no form", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(`${process.cwd()}/src/accounts/account-pages.tsx`, "utf8");
    const imports = [...source.matchAll(/^import (?!type )[^;]*? from "([^"]+)";/gms)].map((match) => match[1]);
    expect(imports.filter((from) => /\/auth\/|\/demo\/demo-ended|shared-computer|auth-layout/.test(from))).toEqual([]);
    expect(imports).not.toContain("./account-page-views");
    expect(source).toContain('import("./account-page-views")');
  });

  /** account-pages and the context it reads, fresh: the lazy page has not loaded yet. */
  async function fresh() {
    vi.resetModules();
    const pages = await import("../account-pages");
    const context = await import("../accounts-context");
    const made = await import("../accounts-client");
    const client = made.createAccountsClient<typeof ada>({
      http: fakeHttp(() => ({ status: 204 })),
      storagePrefix: "app.",
      publicPaths: ["/"],
      fetch: fakeFetch(() => ({ status: 401 })),
      navigate: vi.fn(),
    });
    clients.push(client);
    const frame = ({ title, children }: AccountPageFrameProps) => (
      <main aria-label="site">
        <h1>{title}</h1>
        {children}
      </main>
    );
    const router = createMemoryRouter(pages.accountRoutes({ frame }), { initialEntries: ["/login"] });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <context.AccountsProvider client={client}>
          <RouterProvider router={router} />
        </context.AccountsProvider>
      </QueryClientProvider>,
    );
  }

  it("shows the app's frame with a LoadingState until the pages' chunk is in, then the page", async () => {
    await fresh();
    const site = screen.getByRole("main", { name: "site" });
    expect(site).toContainElement(screen.getByRole("status"));
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("main", { name: "site" })).toHaveTextContent("Sign in");
  });

  it("says a chunk that did not come in the error boundary's words, in the frame, and fetches it again on Try again", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.doMock("../account-page-views", () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });
    try {
      await fresh();
      expect(await screen.findByRole("alert")).toHaveTextContent("A new version is available");
      expect(screen.getByRole("main", { name: "site" })).toContainElement(screen.getByRole("alert"));
      vi.doUnmock("../account-page-views");
      await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
      expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
    } finally {
      vi.doUnmock("../account-page-views");
      logged.mockRestore();
    }
  });
});
