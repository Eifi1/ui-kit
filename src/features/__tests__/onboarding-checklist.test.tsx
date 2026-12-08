import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OnboardingChecklist, type OnboardingChecklistProps, type OnboardingStep } from "../onboarding-checklist";
import { deviceSettings, resetDeviceSettings } from "../../lib/device-settings";
import { createMemoryStorage } from "../../lib/safe-storage";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

/** 0.71 (keksdose's setup checklist): the steps tick themselves from the app's data. */

afterEach(() => localStorage.clear());

const steps = (done: [boolean, boolean, boolean], open = vi.fn()): OnboardingStep[] => [
  {
    id: "account",
    title: "Create an account",
    description: "Where your money is.",
    done: done[0],
    action: "/accounts/new",
  },
  { id: "transaction", title: "Add a transaction", done: done[1], action: open, actionLabel: "Add one" },
  { id: "assign", title: "Assign money", done: done[2], action: "/budget" },
];

function mount(props: Partial<OnboardingChecklistProps> & { steps: OnboardingStep[] }) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<OnboardingChecklist dismissStorageKey="app.onboarding.1" {...props} />} />
        <Route path="/accounts/new" element={<p>New account page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const card = () => screen.getByRole("region", { name: "Getting started" });

describe("OnboardingChecklist", () => {
  it("says how far along, ticks what is done, and makes the next step the call to action", () => {
    mount({ steps: steps([true, false, false]) });
    expect(within(card()).getByText("1 of 3 done")).toBeInTheDocument();
    const items = within(card()).getAllByRole("listitem");
    expect(items.map((item) => item.getAttribute("data-step-state"))).toEqual(["done", "next", "open"]);
    expect(items[0]).toHaveTextContent("Create an account, done");
    // A done step has no button, and its description is gone.
    expect(within(items[0]!).queryByRole("link")).toBeNull();
    expect(screen.queryByText("Where your money is.")).toBeNull();
    expect(items[1]).toHaveTextContent("Add a transaction, to do");
    expect(within(items[1]!).getByRole("button", { name: "Add one" })).toBeInTheDocument();
    expect(within(items[2]!).getByRole("link", { name: "Start" })).toHaveAttribute("href", "/budget");
  });

  it("a path is a router link, a function is a button", async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    // The app's router link — as the provider's `linkComponent` would be.
    mount({
      steps: steps([false, false, false], open),
      renderLink: ({ href, ...rest }) => <Link to={href} {...rest} />,
    });
    await user.click(screen.getByRole("button", { name: "Add one" }));
    expect(open).toHaveBeenCalledTimes(1);
    await user.click(screen.getAllByRole("link", { name: "Start" })[0]!);
    // The first "Start" is the account step's: the router followed it.
    expect(await screen.findByText("New account page")).toBeInTheDocument();
  });

  it("is gone once every step is done, unless hideWhenDone is false", () => {
    const { unmount } = mount({ steps: steps([true, true, true]) });
    expect(screen.queryByRole("region")).toBeNull();
    unmount();
    mount({ steps: steps([true, true, true]), hideWhenDone: false });
    expect(within(card()).getByText("3 of 3 done")).toBeInTheDocument();
  });

  it("Hide puts it away on this device, and Reset this device's settings brings it back", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { unmount } = mount({ steps: steps([false, false, false]), onDismiss });
    expect(deviceSettings().some((setting) => setting.key === "app.onboarding.1")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.queryByRole("region")).toBeNull();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("app.onboarding.1")).toBe("1");
    unmount();

    mount({ steps: steps([false, false, false]) });
    expect(screen.queryByRole("region")).toBeNull();
    act(() => {
      resetDeviceSettings();
    });
    expect(card()).toBeInTheDocument();
    // 0.72 (keksdose's audit, 2026-12-08): the key goes, rather than "0" taking its place.
    expect(localStorage.getItem("app.onboarding.1")).toBeNull();
  });

  it("writes nothing until Hide is pressed (0.72)", async () => {
    const user = userEvent.setup();
    const { rerender } = mount({ steps: steps([false, false, false]) });
    // A card nobody hid leaves no trace on the device: not on mount, not on a new render.
    expect(localStorage.length).toBe(0);
    rerender(
      <MemoryRouter>
        <OnboardingChecklist dismissStorageKey="app.onboarding.1" steps={steps([true, false, false])} />
      </MemoryRouter>,
    );
    expect(localStorage.length).toBe(0);
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(localStorage.getItem("app.onboarding.1")).toBe("1");
    expect(localStorage.length).toBe(1);
  });

  it("keeps Hide in the storage it is handed, never the device's (0.72)", async () => {
    const user = userEvent.setup();
    // keksdose's shared-computer session: its `accountStorage()` is the page's memory.
    const page = createMemoryStorage();
    // The device's own "1" under the same key is another storage's: it does not hide the card.
    localStorage.setItem("app.onboarding.1", "1");
    const { unmount } = mount({ steps: steps([false, false, false]), storage: page });
    expect(card()).toBeInTheDocument();
    localStorage.clear();
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.queryByRole("region")).toBeNull();
    expect(page.getItem("app.onboarding.1")).toBe("1");
    expect(localStorage.length).toBe(0);
    unmount();

    mount({ steps: steps([false, false, false]), storage: page });
    expect(screen.queryByRole("region")).toBeNull();
    act(() => {
      resetDeviceSettings();
    });
    expect(card()).toBeInTheDocument();
    expect(page.getItem("app.onboarding.1")).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it("without a storage key, Hide holds for the page's life and joins no reset", async () => {
    const user = userEvent.setup();
    mount({ steps: steps([false, false, false]), dismissStorageKey: null });
    expect(deviceSettings().some((setting) => setting.key === "app.onboarding.1")).toBe(false);
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.queryByRole("region")).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it("takes the app's title, description, extras and heading level; no steps, no card", () => {
    const { unmount } = mount({
      steps: steps([false, false, false]),
      title: "Set up your budget",
      description: "Three things and you are ready.",
      extras: <a href="/import">Import from your bank</a>,
      headingAs: "h3",
    });
    expect(screen.getByRole("heading", { level: 3, name: "Set up your budget" })).toBeInTheDocument();
    expect(screen.getByText("Three things and you are ready.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Import from your bank" })).toBeInTheDocument();
    unmount();
    mount({ steps: [] });
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("speaks the provider's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH} locale="de-CH">
        <MemoryRouter>
          <OnboardingChecklist dismissStorageKey={null} steps={steps([true, false, false])} />
        </MemoryRouter>
      </UiKitProvider>,
    );
    const region = screen.getByRole("region", { name: "Erste Schritte" });
    expect(within(region).getByText("1 von 3 erledigt")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Ausblenden" })).toBeInTheDocument();
    expect(within(region).getAllByRole("link", { name: "Los" })).toHaveLength(1);
  });
});
