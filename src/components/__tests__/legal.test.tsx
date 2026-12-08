import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";
import { DEFAULT_LEGAL_LABELS, LegalFooter, LegalLayout, LegalLinks, LegalSection } from "../legal";

/**
 * The legal pages' shell (H10): keksdose's and kastlan's two copies, once. What has to
 * hold: one h1, a notice that is a note and not an alert, sections that keep the
 * translation's line breaks, and links that mark the page you are on.
 */

const LINKS = [
  { href: "/impressum", label: "Imprint" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms" },
];

describe("LegalLayout", () => {
  it("renders the back link, one h1, the notice as a note, the sections and the links", () => {
    render(
      <LegalLayout
        title="Privacy Policy"
        back={<a href="/">Back</a>}
        notice="Closed beta — not yet reviewed by a lawyer."
        links={LINKS}
        currentHref="/privacy"
      >
        <LegalSection heading="Controller" body={"Keksdose\nExample Street 1"} />
        <LegalSection heading="Data">Some data.</LegalSection>
      </LegalLayout>,
    );
    expect(screen.getByRole("link", { name: "Back" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Privacy Policy");
    expect(screen.getByRole("note")).toHaveTextContent("not yet reviewed by a lawyer");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Controller", "Data"]);
    const nav = screen.getByRole("navigation", { name: "Legal" });
    expect(within(nav).getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Imprint" })).not.toHaveAttribute("aria-current");
  });

  it("leaves out what is not given: no notice, no links", () => {
    render(
      <LegalLayout title="Terms">
        <LegalSection heading="Scope" body="…" />
      </LegalLayout>,
    );
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});

describe("LegalSection", () => {
  it("keeps the translation's line breaks and takes an id for links to it", () => {
    const { container } = render(<LegalSection id="retention" heading="Retention" body={"Line one\nLine two"} />);
    expect(container.querySelector("section")).toHaveAttribute("id", "retention");
    expect(screen.getByText(/Line one/).className).toContain("whitespace-pre-line");
  });

  it("lands a link to it clear of the top bar and of AppShell's page row stuck under it (0.62)", () => {
    // 5rem: the 3rem TopBar and air. With `mobileSubNavPlacement="top"` the row of a
    // group's pages sticks under the bar too, and AppShell publishes its height; 0px
    // without the row, and outside an AppShell.
    const { container } = render(<LegalSection id="retention" heading="Retention" body="…" />);
    expect(container.querySelector("section")).toHaveClass("scroll-mt-[calc(5rem+var(--app-subnav-h,0px))]");
  });

  it("outside a LegalPage: no number, no id from its key, and a {ref:…} left as written", () => {
    const { container } = render(<LegalSection key="data" heading="Data" body="See section {ref:retention}." />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/^Data$/);
    expect(container.querySelector("section")).not.toHaveAttribute("id");
    expect(screen.getByText("See section {ref:retention}.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("LegalLinks", () => {
  it("calls onLinkClick on a click on any link, so a menu can close", () => {
    const onLinkClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(<LegalLinks nav={false} onLinkClick={onLinkClick} />);
    fireEvent.click(screen.getByRole("link", { name: "Terms" }));
    fireEvent.click(screen.getByRole("link", { name: "Imprint" }));
    expect(onLinkClick).toHaveBeenCalledTimes(2);
  });

  it("renders bare links for AuthLayout's own footer nav", () => {
    render(<LegalLinks links={LINKS} currentHref="/terms" nav={false} />);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps its spaced row and className without the nav (0.27.1, Kurvenschmiede's menu)", () => {
    const { container } = render(
      <ul>
        <li>
          <LegalLinks links={LINKS} nav={false} className="justify-center" />
        </li>
      </ul>,
    );
    const row = container.querySelector("li > div");
    expect(row).not.toBeNull();
    expect(row!.className).toMatch(/flex/);
    expect(row!.className).toMatch(/gap-x-4/);
    expect(row!.className).toContain("justify-center");
    expect(row!.querySelectorAll("a")).toHaveLength(LINKS.length);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("defaults to the three routes with the kit's short labels, in the contract's order (0.28)", () => {
    render(<LegalLinks currentHref="/privacy" />);
    const nav = screen.getByRole("navigation", { name: "Legal" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Imprint", "/impressum"],
      ["Privacy Policy", "/privacy"],
      ["Terms", "/terms"],
    ]);
    expect(within(nav).getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("aria-current", "page");
  });

  it("separates the links with aria-hidden dots, with and without the nav (§3.3)", () => {
    const { unmount } = render(<LegalLinks links={LINKS} />);
    const dots = (root: Element) => [...root.querySelectorAll("span")].filter((s) => s.textContent === "·");
    const nav = screen.getByRole("navigation");
    expect(dots(nav)).toHaveLength(LINKS.length - 1);
    for (const dot of dots(nav)) expect(dot).toHaveAttribute("aria-hidden", "true");
    // Between the links, never before the first or after the last.
    expect([...nav.children].map((c) => c.tagName)).toEqual(["A", "SPAN", "A", "SPAN", "A"]);
    unmount();
    const { container } = render(<LegalLinks nav={false} />);
    expect(dots(container)).toHaveLength(2);
    expect(container.querySelector("nav")).toBeNull();
  });

  it("names its nav from UiKitProvider", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <LegalLinks links={LINKS} />
      </UiKitProvider>,
    );
    expect(screen.getByRole("navigation", { name: "Rechtliches" })).toBeInTheDocument();
  });

  // Refactor audit 2026-12-08, I18N-3: the row reads its own keys of `legal` only, with the
  // merge order unchanged — English, then the provider, then its own `labels`.
  it("takes its own labels over the provider's, and English for a link neither names", () => {
    // An app's own German, written before the optional Security link (0.51.4).
    const german = {
      legal: { navLabel: "Rechtliches", links: { impressum: "Impressum", privacy: "Datenschutz", terms: "AGB" } },
    };
    render(
      <UiKitProvider labels={german}>
        <LegalLinks labels={{ links: { terms: "X" } }} securityHref="/security" />
      </UiKitProvider>,
    );
    const nav = screen.getByRole("navigation", { name: "Rechtliches" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual(["Impressum", "Datenschutz", "X", "Security"]);
  });
});

describe("LegalFooter", () => {
  it("is a <div> with landmark={false}, for a host that is a footer already (AuthLayout)", () => {
    const { container } = render(
      <footer>
        <LegalFooter landmark={false} />
      </footer>,
    );
    expect(container.querySelectorAll("footer")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Imprint" })).toBeInTheDocument();
  });

  it("is keksdose's SiteFooter: a centred nav of the three links, the tagline under it", () => {
    render(<LegalFooter currentHref="/terms">Self-hosted household budgeting.</LegalFooter>);
    const footer = screen.getByRole("contentinfo");
    const nav = within(footer).getByRole("navigation", { name: DEFAULT_LEGAL_LABELS.navLabel });
    expect(nav.className).toContain("justify-center");
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(within(nav).getByRole("link", { name: "Terms" })).toHaveAttribute("aria-current", "page");
    expect(footer).toHaveTextContent("Self-hosted household budgeting.");
    // The tagline is under the links, not in the nav.
    expect(nav).not.toHaveTextContent("Self-hosted");
  });

  it("speaks the provider's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <LegalFooter />
      </UiKitProvider>,
    );
    expect(screen.getByRole("navigation", { name: "Rechtliches" })).toBeInTheDocument();
  });

  it("0.51.4: goes on with Security and Accessibility where the app names their routes", () => {
    const row = () =>
      within(screen.getByRole("navigation"))
        .getAllByRole("link")
        .map((a) => [a.textContent, a.getAttribute("href")]);
    const { rerender } = render(
      <LegalFooter securityHref="/security" accessibilityHref="/accessibility" currentHref="/security" />,
    );
    expect(row()).toEqual([
      ["Imprint", "/impressum"],
      ["Privacy Policy", "/privacy"],
      ["Terms", "/terms"],
      ["Security", "/security"],
      ["Accessibility", "/accessibility"],
    ]);
    expect(screen.getByRole("link", { name: "Security" })).toHaveAttribute("aria-current", "page");
    // One of the two: only that one.
    rerender(<LegalFooter accessibilityHref="/accessibility" />);
    expect(row().map(([label]) => label)).toEqual(["Imprint", "Privacy Policy", "Terms", "Accessibility"]);
    // In the provider's words; after an app's own links too.
    rerender(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <LegalLinks links={LINKS} securityHref="/security" accessibilityHref="/accessibility" />
      </UiKitProvider>,
    );
    expect(row().slice(-2)).toEqual([
      ["Sicherheit", "/security"],
      ["Barrierefreiheit", "/accessibility"],
    ]);
  });

  it("0.55: the app's other public pages in a row of their own, named apart from the legal one", () => {
    const SITE = [
      { href: "/changelog", label: "Changelog" },
      { href: "/status", label: "Status" },
    ];
    const { rerender } = render(<LegalFooter siteLinks={SITE} currentHref="/changelog" />);
    const site = screen.getByRole("navigation", { name: "More pages" });
    const legal = screen.getByRole("navigation", { name: "Legal" });
    expect(
      within(site)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual(["Changelog", "Status"]);
    expect(within(legal).getAllByRole("link")).toHaveLength(3);
    // Not one of the legal links, and above them.
    expect(within(legal).queryByRole("link", { name: "Changelog" })).toBeNull();
    expect(site.compareDocumentPosition(legal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(site).getByRole("link", { name: "Changelog" })).toHaveAttribute("aria-current", "page");
    // The separators are the legal row's, hidden.
    expect(site.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);

    rerender(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <LegalFooter siteLinks={SITE} />
      </UiKitProvider>,
    );
    expect(screen.getByRole("navigation", { name: "Weitere Seiten" })).toBeInTheDocument();
    // A landing word, not a legal one: no legal wording moves with it.
    rerender(
      <UiKitProvider labels={{ landing: { siteNavLabel: "Resources" } }}>
        <LegalFooter siteLinks={SITE} />
      </UiKitProvider>,
    );
    expect(screen.getByRole("navigation", { name: "Resources" })).toBeInTheDocument();

    // None given, or none in the list: no row, one nav as before.
    rerender(<LegalFooter siteLinks={[]} />);
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
  });
});
