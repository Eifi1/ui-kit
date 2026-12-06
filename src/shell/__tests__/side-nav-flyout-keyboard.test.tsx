import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { Home, Layers, Settings, TextCursorInput } from "lucide-react";
import { describe, expect, it } from "vitest";

import { AppShell } from "../app-shell";

/**
 * 0.71 (Kurvenschmiede's 0.70 shots, in every release before): a sidebar group's pages
 * sit in a flyout portalled to the end of the page, so Tab never reached them — the
 * entry said `aria-haspopup="menu"`, focus opened the panel, and no key went in. The
 * menu-button pattern now: an arrow opens it on its first page, the arrows move, Escape
 * or the arrow back returns to the entry, Tab goes on to the next entry.
 */

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  {
    to: "/forms",
    label: "Forms",
    icon: Layers,
    end: false,
    items: [
      { to: "/fields", label: "Fields", icon: TextCursorInput },
      { to: "/dates", label: "Dates", icon: TextCursorInput },
    ],
  },
  { to: "/settings", label: "Settings", icon: Settings },
];

function mount(dir: "ltr" | "rtl" = "ltr") {
  return render(
    <div dir={dir}>
      <MemoryRouter initialEntries={["/home"]}>
        <AppShell nav={NAV} topBar={<div />} collapseStorageKey={`flyout-keys-${dir}`}>
          <div>content</div>
        </AppShell>
      </MemoryRouter>
    </div>,
  );
}

/** The sidebar's copy of a link — the phone's bottom bar renders the same entries. */
const sidebarLink = (name: string) => screen.getAllByRole("link", { name }).find((a) => a.closest("aside"))!;
const menuItem = (name: string) => screen.getByRole("menuitem", { name });

async function focusForms() {
  const forms = sidebarLink("Forms");
  act(() => forms.focus());
  await waitFor(() => expect(screen.getByRole("menu", { name: "Forms" })).toBeInTheDocument());
  return forms;
}

describe("the sidebar flyout by keyboard (0.71)", () => {
  it("an arrow opens the group's pages on the first, and the arrows move through them", async () => {
    const user = userEvent.setup();
    mount();
    const forms = await focusForms();
    expect(forms).toHaveAttribute("aria-haspopup", "menu");
    expect(forms).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowRight}");
    expect(menuItem("Fields")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(menuItem("Dates")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(menuItem("Fields")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(menuItem("Dates")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(menuItem("Fields")).toHaveFocus();
    await user.keyboard("{End}");
    expect(menuItem("Dates")).toHaveFocus();
  });

  it("Escape, or the arrow back, returns to the entry and closes the panel", async () => {
    const user = userEvent.setup();
    mount();
    const forms = await focusForms();
    await user.keyboard("{ArrowDown}");
    expect(menuItem("Fields")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(forms).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(forms).toHaveAttribute("aria-expanded", "false");

    // Closed, with focus on the entry: ArrowDown opens it again, on its first page.
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(menuItem("Fields")).toHaveFocus());
    await user.keyboard("{ArrowLeft}");
    expect(forms).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });

  it("Tab leaves the panel for the entry after the group; Shift+Tab stops on the entry", async () => {
    const user = userEvent.setup();
    mount();
    const forms = await focusForms();
    await user.keyboard("{ArrowRight}");
    await user.tab();
    expect(sidebarLink("Settings")).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

    await focusForms();
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(menuItem("Dates")).toHaveFocus();
    await user.tab({ shift: true });
    expect(forms).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });

  it("right to left, the arrow towards the panel is ArrowLeft", async () => {
    const user = userEvent.setup();
    mount("rtl");
    const forms = await focusForms();
    await user.keyboard("{ArrowLeft}");
    expect(menuItem("Fields")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(forms).toHaveFocus();
  });
});
