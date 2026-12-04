import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BesideField, FIELD_FRAME_HEIGHT } from "../beside-field";
import { Checkbox } from "../checkbox";

/**
 * BesideField (0.69): a control level with the labelled fields beside it in an `items-end`
 * row. jsdom has no layout, so this pins the contract — a frame-tall floor at both text
 * sizes, the content centred — and the showcase sweep measures it.
 */
describe("BesideField", () => {
  it("is a frame-tall box at Normal and from Large on, its content centred", () => {
    render(
      <BesideField data-testid="box">
        <Checkbox label="Back to the start at the end" checked={false} onChange={() => {}} />
      </BesideField>,
    );
    const box = screen.getByTestId("box");
    expect(box).toHaveClass("flex", "items-center", "min-h-[calc(2.5rem+2px)]", "large:min-h-[calc(2.25rem+2px)]");
    expect(box).toContainElement(screen.getByRole("checkbox"));
  });

  it("takes a caller's classes and props, the floor kept", () => {
    render(<BesideField data-testid="box" className="sm:col-span-2" id="b" />);
    const box = screen.getByTestId("box");
    expect(box).toHaveClass("sm:col-span-2", "min-h-[calc(2.5rem+2px)]");
    expect(box).toHaveAttribute("id", "b");
  });

  it("states the floor once, for a caller's own box", () => {
    expect(FIELD_FRAME_HEIGHT).toBe("min-h-[calc(2.5rem+2px)] large:min-h-[calc(2.25rem+2px)]");
  });
});
