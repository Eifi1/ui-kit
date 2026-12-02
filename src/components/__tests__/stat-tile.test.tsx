import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { StatTile, StatTileGrid } from "../stat-tile";
import { UiKitProvider } from "../../i18n/kit-labels";
import type { KitLinkComponent } from "../../i18n/kit-labels";

describe("StatTile", () => {
  it("formats a number value with Intl in the given locale and currency", () => {
    render(<StatTile label="Revenue" value={1234.5} currency="EUR" locale="de-DE" />);
    expect(screen.getByText(/1\.234,50\s€/)).toBeInTheDocument();
  });

  it("formats in the provider's locale, and compactly on request", () => {
    render(
      <UiKitProvider locale="en-US">
        <StatTile label="Users" value={12400} compact />
      </UiKitProvider>,
    );
    expect(screen.getByText("12K")).toBeInTheDocument();
  });

  it("renders a pre-formatted value as given, with a unit beside it", () => {
    render(<StatTile label="Lag" value="12.5" unit="ms" />);
    expect(screen.getByText("12.5")).toBeInTheDocument();
    expect(screen.getByText("ms")).toBeInTheDocument();
  });

  it("says 'No data' for a missing value rather than drawing a zero", () => {
    render(<StatTile label="Size" value={null} />);
    expect(screen.getByText("No data")).toHaveClass("sr-only");
    expect(screen.queryByText("0")).toBeNull();
  });

  it("states a delta with an arrow AND words, unjudged by default", () => {
    const { container } = render(<StatTile label="Users" value={40} delta={{ value: 5, label: "vs last week" }} />);
    expect(screen.getByText("Up 5")).toHaveClass("sr-only");
    expect(screen.getByText("vs last week")).toBeInTheDocument();
    expect(container.querySelector("svg[aria-hidden]")).not.toBeNull();
    expect(screen.getByText("Up 5").parentElement!).toHaveClass("text-muted");
  });

  it("judges by goodDirection: a falling cost is good news", () => {
    render(<StatTile label="Cost" value={80} delta={-20} goodDirection="down" />);
    const spoken = screen.getByText("Down 20 (better)");
    expect(spoken.parentElement!).toHaveClass("text-success");
  });

  it("calls a rise bad when down is good", () => {
    render(<StatTile label="Errors" value={3} delta={2} goodDirection="down" />);
    expect(screen.getByText("Up 2 (worse)").parentElement!).toHaveClass("text-danger");
  });

  it("shows the figure at zero, like Delta (kastlan 48)", () => {
    render(<StatTile label="Rate" value="4%" delta={{ value: 0, unit: "percent" }} locale="en-US" />);
    expect(screen.getByText("0%")).toHaveAttribute("aria-hidden");
  });

  it("reads a percent delta as a ratio", () => {
    render(<StatTile label="Rate" value="4%" delta={{ value: -0.125, unit: "percent" }} locale="en-US" />);
    expect(screen.getByText("Down 12.5%")).toBeInTheDocument();
  });

  it("takes delta words from the provider", () => {
    render(
      <UiKitProvider labels={{ statTile: { increase: (a) => `Plus ${a}` } }}>
        <StatTile label="X" value={1} delta={1} />
      </UiKitProvider>,
    );
    expect(screen.getByText("Plus 1")).toBeInTheDocument();
  });

  it("tones a signed value by its sign, and each sub-value by its own", () => {
    render(
      <StatTile
        label="Net"
        value={-50}
        tone="signed"
        subValues={[
          { label: "AUG", value: 120 },
          { label: "JUL", value: -30 },
        ]}
      />,
    );
    expect(screen.getByText("\u221250")).toHaveClass("text-money-expense");
    expect(screen.getByText("120")).toHaveClass("text-money-income");
    expect(screen.getByText("\u221230")).toHaveClass("text-money-expense");
    expect(screen.getByText("AUG").tagName).toBe("DT");
  });

  it("tags every figure data-private when sensitive", () => {
    const { container } = render(
      <StatTile
        label="Balance"
        value={10}
        delta={2}
        subValues={[{ label: "AUG", value: 8 }]}
        trend={[1, 2]}
        sensitive
      />,
    );
    // Value, delta, the one sub-value and the sparkline.
    expect(container.querySelectorAll("[data-private]")).toHaveLength(4);
    expect(container.querySelector("svg[role=img]")).toHaveAttribute("data-private");
  });

  it("tags nothing by default", () => {
    const { container } = render(<StatTile label="Rate" value={10} delta={2} />);
    expect(container.querySelector("[data-private]")).toBeNull();
  });

  it("leaves the description and footer readable under sensitive alone", () => {
    render(<StatTile label="Reserve" value={10} description="Last 12 months" footer="On track" sensitive />);
    expect(screen.getByText("Last 12 months").closest("[data-private]")).toBeNull();
    expect(screen.getByText("On track").closest("[data-private]")).toBeNull();
  });

  // keksdose audit follow-up, 2026-11-01: the tax reserve tile names its taxable base
  // in the description and its shortfall in the footer, and tagged both by hand.
  it("tags the description and the footer data-private on their own switches", () => {
    const { rerender } = render(
      <StatTile
        label="Reserve"
        value={10}
        description="Applied to €42,000"
        footer="Set aside €1,200 more"
        descriptionSensitive
      />,
    );
    expect(screen.getByText("Applied to €42,000").closest("[data-private]")).not.toBeNull();
    expect(screen.getByText("Set aside €1,200 more").closest("[data-private]")).toBeNull();
    // Not the headline: that is `sensitive`'s.
    expect(screen.getByText("10")).not.toHaveAttribute("data-private");

    rerender(
      <StatTile
        label="Reserve"
        value={10}
        description="Applied to €42,000"
        footer="Set aside €1,200 more"
        footerSensitive
      />,
    );
    expect(screen.getByText("Applied to €42,000").closest("[data-private]")).toBeNull();
    expect(screen.getByText("Set aside €1,200 more").closest("[data-private]")).not.toBeNull();
  });

  it("names the trend sparkline after the tile and speaks in its format", () => {
    render(<StatTile label="Spend" value={40} currency="USD" locale="en-US" trend={[10, 40]} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Spend: Rising from $10.00 to $40.00");
  });

  it("shows a hint behind a '?' button", () => {
    render(<StatTile label="Share" value="50%" hint="Matched over placeable spend" />);
    expect(screen.getByRole("button", { name: "Matched over placeable spend" })).toBeInTheDocument();
  });

  it("is busy and withholds the figures while loading", () => {
    const { container } = render(<StatTile label="Users" value={3} delta={1} trend={[1, 2]} loading />);
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading…")).toHaveClass("sr-only");
    expect(screen.queryByText("3")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("becomes a stretched link named by its label and described by its value", () => {
    render(<StatTile label="Invoices" value={12} href="/invoices" />);
    const link = screen.getByRole("link", { name: "Invoices" });
    expect(link).toHaveAttribute("href", "/invoices");
    expect(link).toHaveAccessibleDescription("12");
    expect(link.className).toContain("after:absolute");
  });

  it("hands the link to a router through renderLink", () => {
    const renderLink = vi.fn(({ href, children, ...rest }) => (
      <a data-router="" href={`#${href}`} {...rest}>
        {children}
      </a>
    ));
    render(<StatTile label="Leases" value={3} href="/leases" renderLink={renderLink} />);
    expect(screen.getByRole("link", { name: "Leases" })).toHaveAttribute("data-router");
  });

  it("becomes a button on onClick", () => {
    const onClick = vi.fn();
    render(<StatTile label="Units" value={9} onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Units" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("keeps its hint reachable above the stretched link", () => {
    render(<StatTile label="Units" value={9} href="/u" hint="Rentable units" />);
    expect(screen.getByRole("button", { name: "Rentable units" }).className).toContain("z-10");
  });

  it("keeps every sr-only node in a positioned ancestor", () => {
    const { container } = render(<StatTile label="X" value={null} delta={1} />);
    for (const el of container.querySelectorAll(".sr-only")) {
      let node = el.parentElement;
      let positioned = false;
      while (node && node !== container) {
        if (/(^|\s)(relative|absolute|fixed|sticky)(\s|$)/.test(node.className)) positioned = true;
        node = node.parentElement;
      }
      expect(positioned).toBe(true);
    }
  });
});

describe("StatTileGrid", () => {
  it("fits columns to its own width, not the viewport", () => {
    const { container } = render(
      <StatTileGrid minTileWidth="12rem">
        <StatTile label="A" value={1} />
      </StatTileGrid>,
    );
    expect((container.firstElementChild as HTMLElement).style.gridTemplateColumns).toBe(
      "repeat(auto-fit, minmax(min(100%, 12rem), 1fr))",
    );
  });
});

describe("StatTile 0.8.0 (keksdose B22)", () => {
  it("a sub-value with tone none stays untinted on a toned tile", () => {
    render(
      <StatTile
        label="Income"
        value={100}
        tone="income"
        subValues={[
          { label: "AUG", value: 90 },
          { label: "Count", value: "12", tone: "none" },
        ]}
      />,
    );
    const tinted = screen.getByText("90");
    expect(tinted).toHaveClass("text-money-income");
    const plain = screen.getByText("12");
    expect(plain.className).not.toMatch(/text-\[var/);
    expect(plain.className).not.toContain("opacity-75");
  });

  it("draws the projection directly under the headline, before the delta, description and sub-values", () => {
    render(
      <StatTile
        label="Spend"
        value={420}
        format={(n) => `€${n}`}
        valueLabel="SEP"
        delta={5}
        description="To date"
        projection={{ label: "Projected", value: 1850 }}
        subValues={[{ label: "AUG", value: 900 }]}
      />,
    );
    const projected = screen.getByText("€1850");
    const headline = screen.getByText("€420");
    const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(after(headline, projected)).toBe(true);
    expect(after(projected, screen.getByText("To date"))).toBe(true);
    expect(after(projected, screen.getByText("€900"))).toBe(true);
    expect(after(projected, screen.getByText("Up €5"))).toBe(true);
    // A labelled term/definition pair, spaced tight to the headline.
    expect(screen.getByText("Projected").tagName).toBe("DT");
    expect(projected.closest("dl")?.className).toContain("mt-0.5");
  });

  it("takes several projections, in order, all tight under the headline (0.51, keksdose #633)", () => {
    render(
      <StatTile
        label="Net worth"
        value={10_000}
        format={(n) => `€${n}`}
        delta={5}
        projection={[
          { label: "Committed 31 Oct", value: 9_400, tone: "expense" },
          { label: "Projected 31 Oct", value: 9_900 },
        ]}
        subValues={[{ label: "SEP", value: 8_800 }]}
      />,
    );
    const committed = screen.getByText("€9400");
    const projected = screen.getByText("€9900");
    const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(after(screen.getByText("€10000"), committed)).toBe(true);
    expect(after(committed, projected)).toBe(true);
    expect(after(projected, screen.getByText("Up €5"))).toBe(true);
    expect(after(projected, screen.getByText("€8800"))).toBe(true);
    // One list under the headline, the history in a list of its own further down.
    const list = committed.closest("dl")!;
    expect(projected.closest("dl")).toBe(list);
    expect(list.className).toContain("mt-0.5");
    expect(screen.getByText("€8800").closest("dl")).not.toBe(list);
    // Each row keeps its own tone.
    expect(committed).toHaveClass("text-money-expense");
    expect(projected).not.toHaveClass("text-money-expense");
  });

  it("a projection reads as the headline's: a step smaller, and the past months a gap below (#548)", () => {
    const { container, rerender } = render(
      <StatTile
        label="Outflow"
        valueLabel="DEC"
        value={2892}
        projection={[
          { label: "Fixed", value: 1200 },
          { label: "Projected", value: 3100 },
        ]}
        subValues={[
          { label: "NOV", value: 2700 },
          { label: "OCT", value: 2500 },
        ]}
      />,
    );
    const projection = container.querySelector('[data-slot="stat-tile-projection"]')!;
    for (const row of projection.children) {
      expect(row).toHaveClass("text-caption");
      expect(row).not.toHaveClass("text-xs");
    }
    const past = container.querySelector('[data-slot="stat-tile-figures"]')!;
    expect(past).toHaveClass("mt-3");
    expect(past.firstElementChild).toHaveClass("text-xs");
    // Without a projection the past months sit where they always did.
    rerender(<StatTile label="Outflow" value={2892} subValues={[{ label: "NOV", value: 2700 }]} />);
    expect(container.querySelector('[data-slot="stat-tile-figures"]')).toHaveClass("mt-1.5");
  });

  it("an empty projection list draws nothing", () => {
    const { container } = render(<StatTile label="Spend" value={1} projection={[]} />);
    expect(container.querySelector("dl")).toBeNull();
  });

  it("withholds the projection while loading", () => {
    render(<StatTile label="Spend" value={1} loading projection={{ label: "Projected", value: 9 }} />);
    expect(screen.queryByText("Projected")).toBeNull();
  });

  it("names the trend sparkline from a non-string label's text", () => {
    render(
      <StatTile
        label={
          <span title="Monthly active users">
            <span>Active users</span>
          </span>
        }
        value={3}
        trend={[1, 3]}
      />,
    );
    expect(screen.getByRole("img", { name: /^Active users/ })).toBeInTheDocument();
  });

  it("takes name over the label's text, for a label with none", () => {
    render(<StatTile label={<svg aria-hidden />} name="Errors" value={3} trend={[1, 3]} />);
    expect(screen.getByRole("img", { name: /^Errors/ })).toBeInTheDocument();
  });

  it("truncateLabel with a string label is the tooltip keksdose wrapped by hand", () => {
    render(<StatTile label="Aktive Abonnements (30 Tage)" value={3} truncateLabel trend={[1, 3]} />);
    const label = screen.getByText("Aktive Abonnements (30 Tage)");
    expect(label.className).toContain("truncate");
    // The full string is still the sparkline's name.
    expect(screen.getByRole("img", { name: /^Aktive Abonnements \(30 Tage\)/ })).toBeInTheDocument();
  });
});

const routerLink: KitLinkComponent = ({ href, children, ...p }) => (
  <a {...p} href={href} data-router="">
    {children}
  </a>
);

describe("StatTile — the provider's router link", () => {
  it("draws the stretched link with linkComponent, keeping its description; its own renderLink wins", () => {
    const { unmount } = render(
      <UiKitProvider linkComponent={routerLink}>
        <StatTile label="Units" value={12} href="/units" />
      </UiKitProvider>,
    );
    const link = screen.getByRole("link", { name: "Units" });
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("href", "/units");
    expect(link).toHaveAttribute("aria-describedby");
    unmount();
    render(
      <UiKitProvider linkComponent={routerLink}>
        <StatTile
          label="Units"
          value={12}
          href="/units"
          renderLink={(p) => (
            <a {...p} data-own="">
              {p.children}
            </a>
          )}
        />
      </UiKitProvider>,
    );
    expect(screen.getByRole("link", { name: "Units" })).toHaveAttribute("data-own");
    expect(screen.getByRole("link", { name: "Units" })).not.toHaveAttribute("data-router");
  });
});

describe("StatTile history rows", () => {
  it("keeps a row's figure on its label's line: the label wraps between its words", () => {
    render(
      <StatTile
        label="Net"
        value={-182.4}
        subValues={[
          { label: "AUG (signed)", value: 310 },
          { label: "JUL", value: -45 },
        ]}
      />,
    );
    const label = screen.getByText("AUG (signed)");
    const row = label.parentElement!;
    // The label breaks between its words and never below its longest word (a flex
    // item's own min-content floor, so no `min-w-0`); only a word that cannot share
    // the line with the figure sends the figure down, still end-aligned.
    expect(row).toHaveClass("flex-wrap");
    expect(label).not.toHaveClass("min-w-0");
    expect(row.querySelector("dd")).toHaveClass("shrink-0", "whitespace-nowrap", "ms-auto");
  });

  it("never breaks a label mid-word — 'PROJECT|ED' in a 160px KPI tile at 360px (0.49)", () => {
    render(<StatTile label="Spent" value={420} projection={{ label: "Projected", value: 1850.75 }} />);
    const label = screen.getByText("Projected");
    // `anywhere` let the browser cut a word at any letter to keep the figure beside it.
    expect(label.className).not.toMatch(/overflow-wrap:anywhere/);
    expect(label).toHaveClass("[overflow-wrap:break-word]", "max-w-full");
    expect(label.parentElement).toHaveClass("flex-wrap");
  });
});
