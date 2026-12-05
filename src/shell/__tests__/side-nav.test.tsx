import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { Atom, Dices, FlaskConical, Lightbulb, Magnet, Shapes } from "lucide-react";
import { SideNav } from "../side-nav";
import { NavDrawer, NavDrawerButton } from "../nav-drawer";
import { navTargetMatches } from "../nav-match";
import type { AppShellNavItem, AppShellSidebarFooterItem } from "../app-shell";
import { setViewportWidth, stubViewportWidth } from "../../testing/viewport";
import { applyTextSize } from "../../theme/text-size";

/**
 * 0.70 (Staunlabor): the sidebar on its own, the drawer for the widths below it, and the
 * highlight that tells `/exhibits` from `/exhibits?topic=light`.
 */

const NAV: AppShellNavItem[] = [
  {
    to: "/exhibits",
    label: "Exhibits",
    icon: FlaskConical,
    count: 42,
    isActive: ({ pathname, search }) => pathname === "/exhibits" && !search.has("topic"),
  },
  {
    to: "/topics",
    label: "Topics",
    icon: Shapes,
    items: [
      { to: "/exhibits?topic=light", label: "Light", icon: Lightbulb, count: 12 },
      { to: "/exhibits?topic=magnets", label: "Magnets", icon: Magnet, count: 7 },
    ],
  },
  { to: "/atoms", label: "Atoms", icon: Atom },
];

const FOOTER: AppShellSidebarFooterItem[] = [{ key: "random", to: "/random", icon: Dices, label: "Random exhibit" }];

function Where() {
  const { pathname, search } = useLocation();
  return <output data-testid="where">{pathname + search}</output>;
}

function renderSideNav(at: string, props: Partial<Parameters<typeof SideNav>[0]> = {}) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <SideNav nav={NAV} subNav="inline" footerItems={FOOTER} collapseStorageKey={null} {...props} />
      <Where />
    </MemoryRouter>,
  );
}

const current = () => document.querySelectorAll('[aria-current="page"]');

describe("navTargetMatches", () => {
  const at = (pathname: string, search = "") => ({ pathname, search: new URLSearchParams(search) });

  it("matches the path alone when `to` has no query, as before", () => {
    expect(navTargetMatches({ to: "/exhibits" }, at("/exhibits"))).toBe(true);
    expect(navTargetMatches({ to: "/exhibits" }, at("/exhibits", "?topic=light"))).toBe(true);
    expect(navTargetMatches({ to: "/exhibits" }, at("/exhibits/7"))).toBe(false);
    expect(navTargetMatches({ to: "/exhibits", end: false }, at("/exhibits/7"))).toBe(true);
  });

  it("with a query, wants every parameter it names and ignores the others", () => {
    const light = { to: "/exhibits?topic=light" };
    expect(navTargetMatches(light, at("/exhibits", "?topic=light"))).toBe(true);
    expect(navTargetMatches(light, at("/exhibits", "?sort=new&topic=light"))).toBe(true);
    expect(navTargetMatches(light, at("/exhibits", "?topic=magnets"))).toBe(false);
    expect(navTargetMatches(light, at("/exhibits"))).toBe(false);
    expect(navTargetMatches(light, at("/topics", "?topic=light"))).toBe(false);
    // The hash plays no part.
    expect(navTargetMatches({ to: "/exhibits?topic=light#top" }, at("/exhibits", "?topic=light"))).toBe(true);
  });

  it("asks `isActive` alone where there is one", () => {
    const all = { to: "/exhibits", isActive: NAV[0].isActive };
    expect(navTargetMatches(all, at("/exhibits"))).toBe(true);
    expect(navTargetMatches(all, at("/exhibits", "?topic=light"))).toBe(false);
  });
});

describe("SideNav", () => {
  it("on a topic: the topic is the page, its group is open, the plain list is not current", () => {
    renderSideNav("/exhibits?topic=light");
    const light = screen.getByRole("link", { name: /Light/ });
    expect(light).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Exhibits/ })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Topics: pages" })).toHaveAttribute("aria-expanded", "true");
  });

  it("on the plain list, the list is the page; on /topics, the group's own page", () => {
    const { unmount } = renderSideNav("/exhibits");
    expect(screen.getByRole("link", { name: /Exhibits/ })).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
    unmount();
    renderSideNav("/topics");
    expect(screen.getByRole("link", { name: "Topics" })).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
  });

  it("follows a link to a topic: the highlight moves with the query", () => {
    renderSideNav("/exhibits?topic=light");
    fireEvent.click(screen.getByRole("link", { name: /Magnets/ }));
    expect(screen.getByTestId("where")).toHaveTextContent("/exhibits?topic=magnets");
    expect(screen.getByRole("link", { name: /Magnets/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Exhibits/ })).not.toHaveAttribute("aria-current");
  });

  it("draws a count after the label, the entry's and a page's", () => {
    renderSideNav("/exhibits?topic=light");
    const exhibits = screen.getByRole("link", { name: /Exhibits/ });
    expect(exhibits.querySelector("[data-nav-count]")).toHaveTextContent("42");
    expect(exhibits).toHaveAccessibleName("Exhibits 42");
    expect(screen.getByRole("link", { name: "Light 12" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Atoms" }).querySelector("[data-nav-count]")).toBeNull();
  });

  it("shows from `from` up and sticks under the header's height, which may be a var()", () => {
    renderSideNav("/atoms", { from: "lg", stickyTop: "var(--site-header-h, 3.5rem)" });
    const aside = document.querySelector("aside[data-side-nav]") as HTMLElement;
    expect(aside.className).toContain("hidden");
    expect(aside.className).toContain("lg:flex");
    expect(aside.className).toContain("lg:sticky");
    expect(aside.className).not.toContain("md:flex");
    expect(aside.style.getPropertyValue("--side-nav-top")).toBe("var(--site-header-h, 3.5rem)");
  });

  it("`stickyTop={false}` stretches to its row instead of sticking", () => {
    renderSideNav("/atoms", { stickyTop: false });
    const aside = document.querySelector("aside[data-side-nav]") as HTMLElement;
    expect(aside.className).toContain("md:self-stretch");
    expect(aside.className).not.toContain("md:sticky");
    expect(aside.style.getPropertyValue("--side-nav-top")).toBe("");
  });

  it("keeps the collapsed state under the app's key, and puts the count in the icon's name", () => {
    window.localStorage.removeItem("site.sidebar");
    renderSideNav("/atoms", { collapseStorageKey: "site.sidebar" });
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(window.localStorage.getItem("site.sidebar")).toBe("1");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
    // Icon-only: the label is gone from the link; the tooltip carries it, count included.
    const exhibits = document.querySelector('a[href="/exhibits"]') as HTMLElement;
    expect(exhibits.querySelector("[data-nav-count]")).toBeNull();
    // Named by its label, count included: a glyph alone said "link" and nothing more.
    expect(exhibits).toHaveAccessibleName("Exhibits (42)");
    expect(document.querySelector('a[href="/atoms"]')).toHaveAccessibleName("Atoms");
    expect(document.querySelector('a[href="/topics"]')).toHaveAccessibleName("Topics");
    fireEvent.focus(exhibits);
    expect(screen.getAllByText("Exhibits (42)").length).toBeGreaterThan(0);
    window.localStorage.removeItem("site.sidebar");
  });

  it("collapsed, the current entry keeps aria-current, `isActive` or not", () => {
    window.localStorage.setItem("site.sidebar", "1");
    const { unmount } = renderSideNav("/exhibits", { collapseStorageKey: "site.sidebar" });
    expect(document.querySelector('a[href="/exhibits"]')).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
    unmount();
    renderSideNav("/atoms", { collapseStorageKey: "site.sidebar" });
    expect(document.querySelector('a[href="/atoms"]')).toHaveAttribute("aria-current", "page");
    window.localStorage.removeItem("site.sidebar");
  });

  it("carries the footer entries", () => {
    renderSideNav("/atoms");
    expect(screen.getByRole("link", { name: "Random exhibit" })).toHaveAttribute("href", "/random");
  });
});

function DrawerHarness({ at = "/atoms", from }: { at?: string; from?: "md" | "lg" }) {
  return (
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="*" element={<DrawerPage from={from} />} />
      </Routes>
    </MemoryRouter>
  );
}

function DrawerPage({ from }: { from?: "md" | "lg" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <NavDrawerButton from={from} open={open} aria-controls="site-nav" onClick={() => setOpen(true)} />
      <NavDrawer id="site-nav" from={from} open={open} onClose={() => setOpen(false)} nav={NAV} footerItems={FOOTER}>
        <button type="button">Dark mode</button>
      </NavDrawer>
      <Where />
    </>
  );
}

describe("NavDrawer", () => {
  let undo = () => {};
  afterEach(() => undo());

  it("opens from its button as a named modal dialog, with the entries and the app's own content", () => {
    render(<DrawerHarness at="/exhibits?topic=light" />);
    const button = screen.getByRole("button", { name: "Open navigation" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("id", "site-nav");
    expect(button).toHaveAttribute("aria-expanded", "true");
    // Every group's pages listed, no toggle; the current page marked.
    expect(within(dialog).getByRole("link", { name: /Light/ })).toHaveAttribute("aria-current", "page");
    expect(within(dialog).queryByRole("button", { name: "Topics: pages" })).toBeNull();
    expect(within(dialog).getByRole("link", { name: "Random exhibit" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Dark mode" })).toBeInTheDocument();
  });

  it("closes when one of its links is followed, and the page changes", () => {
    render(<DrawerHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    // Off the group its pages are listed all the same: one tap to a topic.
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: /Magnets/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("where")).toHaveTextContent("/exhibits?topic=magnets");
  });

  it('`groups="accordion"` folds the groups the reader is not in behind their toggle', () => {
    function Accordion() {
      return (
        <MemoryRouter initialEntries={["/atoms"]}>
          <NavDrawer open onClose={() => {}} nav={NAV} groups="accordion" />
        </MemoryRouter>
      );
    }
    render(<Accordion />);
    const dialog = screen.getByRole("dialog");
    const toggle = within(dialog).getByRole("button", { name: "Topics: pages" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(dialog).queryByRole("link", { name: /Magnets/ })).toBeNull();
    fireEvent.click(toggle);
    expect(within(dialog).getByRole("link", { name: /Magnets/ })).toBeInTheDocument();
  });

  it("closes on a footer link too", () => {
    render(<DrawerHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Random exhibit" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("where")).toHaveTextContent("/random");
  });

  it("Escape and the ✕ put it away", async () => {
    render(<DrawerHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await screen.findByRole("button", { name: "Open navigation", expanded: false });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    await screen.findByRole("button", { name: "Open navigation", expanded: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes itself once the window reaches `from`, where the sidebar takes over", () => {
    undo = stubViewportWidth(800);
    render(<DrawerHarness from="lg" />);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    act(() => setViewportWidth(1280));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps its ✕ a glyph at Extra large, so the heading keeps the row", () => {
    act(() => applyTextSize("xlarge"));
    try {
      render(<DrawerHarness />);
      fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
      const close = within(screen.getByRole("dialog")).getByRole("button", { name: "Close navigation" });
      // Drawn as its words at Large, the label would be the button's text.
      expect(close).not.toHaveTextContent("Close navigation");
    } finally {
      act(() => applyTextSize("normal"));
      document.documentElement.removeAttribute("data-text-size");
    }
  });

  it("the button hides from `from` up", () => {
    render(<DrawerHarness from="lg" />);
    const button = screen.getByRole("button", { name: "Open navigation" });
    const outer = button.closest(".lg\\:hidden");
    expect(outer).not.toBeNull();
  });
});

describe("AppShell with the 0.70 entries", () => {
  it("marks a topic in the phone's page row by its query, not the plain list", async () => {
    const { AppShell } = await import("../app-shell");
    render(
      <MemoryRouter initialEntries={["/exhibits?topic=light"]}>
        <AppShell nav={NAV} topBar={<div>bar</div>} subNav="inline">
          <div>content</div>
        </AppShell>
      </MemoryRouter>,
    );
    const row = document.querySelector('[data-slot="app-shell-subnav"]') as HTMLElement;
    expect(within(row).getByRole("link", { name: "Light" })).toHaveAttribute("aria-current", "page");
    expect(within(row).getByRole("link", { name: "Magnets" })).not.toHaveAttribute("aria-current");
    // The phone bar's "Exhibits" cell is not current; the sidebar marks the topic alone.
    const bar = document.querySelectorAll('[data-tour="nav"]')[1] as HTMLElement;
    expect(within(bar).getByRole("link", { name: "Exhibits" })).not.toHaveAttribute("aria-current");
    const sidebar = document.querySelector("aside[data-side-nav]") as HTMLElement;
    expect(sidebar.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });
});
