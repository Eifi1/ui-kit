import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Tabs } from "../tabs";

/**
 * An `empty` tab's dashed frame holds its label whole (0.73.1). The frame reaches into the
 * tab's padding with `-mx-1.5` and gives the room back with `px-1.5`; its span also carried
 * the horizontal strip's `max-w-full`. The tab sizes to the frame's MARGIN box (label + 2 px),
 * and `max-w-full` held the frame's border box to that width: in Chromium at 1340 px the frame
 * stood 2 px wider than its label instead of 14, and the label ran 5 px past its right edge,
 * on the open tab as on the others.
 *
 * jsdom lays nothing out, so this pins the cap: 100 % plus the 0.75rem the margins take back.
 * The size sweep measures it in Chromium (SPILLED, `data-frame`), on the showcase's empty tabs.
 */

const frameOf = (name: string) => {
  const frame = screen.getByText(name).closest("[data-frame]");
  if (!(frame instanceof HTMLElement)) throw new Error(`no frame round ${name}`);
  return frame;
};

describe("Tabs — an empty tab's frame", () => {
  it("caps the frame at the tab's width plus the margins it reaches out by, open or not", () => {
    render(
      <Tabs
        tabs={[
          { id: "a", label: "Kennwerte", empty: true },
          { id: "b", label: "Zeitreihe", empty: true },
          { id: "c", label: "Filled" },
        ]}
        active="a"
        onChange={vi.fn()}
      />,
    );
    for (const name of ["Kennwerte", "Zeitreihe"]) {
      const frame = frameOf(name);
      expect(frame.getAttribute("data-frame")).toBe("tab-empty");
      expect(frame.className).toContain("-mx-1.5");
      expect(frame.className).toContain("px-1.5");
      expect(frame.className).toContain("max-w-[calc(100%+0.75rem)]");
      // The strip's own cap would hold the border box to the margin box's width again.
      expect(frame.className.split(/\s+/)).not.toContain("max-w-full");
    }
  });

  it("leaves a filled tab with the strip's cap and no frame", () => {
    render(<Tabs tabs={[{ id: "c", label: "Filled" }]} active="c" onChange={vi.fn()} />);
    const span = screen.getByText("Filled");
    expect(span.closest("[data-frame]")).toBeNull();
    expect(span.className.split(/\s+/)).toContain("max-w-full");
  });

  it("frames an empty side-nav row the same way", () => {
    render(
      <Tabs
        orientation="vertical"
        tabs={[{ id: "a", label: "Kollektiv", empty: true }]}
        active="a"
        onChange={vi.fn()}
      />,
    );
    expect(frameOf("Kollektiv").className).toContain("max-w-[calc(100%+0.75rem)]");
  });
});
