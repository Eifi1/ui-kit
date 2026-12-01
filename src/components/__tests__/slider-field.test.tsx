import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { SliderField } from "../slider-field";

describe("SliderField (0.67, A19)", () => {
  it("drags and types one value; the typed number is named by the label and commits once", () => {
    const onChange = vi.fn();
    render(
      <SliderField
        label="Gain"
        unit="dB"
        value={12}
        min={0}
        max={40}
        step={1}
        digits={1}
        onChange={onChange}
        locale="en"
      />,
    );
    const slider = screen.getByRole("slider", { name: "Gain" });
    expect(slider).toHaveAttribute("aria-valuetext", "12 dB");
    fireEvent.change(slider, { target: { value: "20" } });
    expect(onChange).toHaveBeenLastCalledWith(20);
    const typed = screen.getByRole("textbox", { name: "Gain" });
    fireEvent.change(typed, { target: { value: "12.5" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.blur(typed);
    expect(onChange).toHaveBeenLastCalledWith(12.5);
  });

  it("keeps a typed value outside the track: the range is a suggestion", () => {
    const onChange = vi.fn();
    render(<SliderField label="Kp" value={1} min={0.1} max={100} scale="log" onChange={onChange} locale="en" />);
    const typed = screen.getByRole("textbox", { name: "Kp" });
    fireEvent.change(typed, { target: { value: "500" } });
    fireEvent.blur(typed);
    expect(onChange).toHaveBeenLastCalledWith(500);
  });
});
