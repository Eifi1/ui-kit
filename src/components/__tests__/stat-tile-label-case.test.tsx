import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { StatTile } from "../stat-tile";

describe("StatTile labelCase (0.67, A18)", () => {
  it("sets the labels in spaced capitals by default", () => {
    render(<StatTile label="Revenue" value={12} valueLabel="May" subValues={[{ label: "Plan", value: 10 }]} />);
    expect(screen.getByText("Revenue").closest(".uppercase")).not.toBeNull();
    expect(screen.getByText("May")).toHaveClass("uppercase", "tracking-wide");
    expect(screen.getByText("Plan")).toHaveClass("uppercase");
  });

  it('"as-written" keeps the case of a symbol — ω stays ω, never Ω — on the label, the period and the figures', () => {
    render(
      <StatTile
        label="ω₀"
        value={3.2}
        valueLabel="rad/s"
        subValues={[{ label: "mV", value: 1 }]}
        labelCase="as-written"
        href="/w"
      />,
    );
    for (const text of ["ω₀", "rad/s", "mV"]) {
      expect(screen.getByText(text).closest(".uppercase"), text).toBeNull();
    }
  });
});
