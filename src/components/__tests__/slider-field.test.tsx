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
    // `digits` fraction digits, as the page's figures write it (0.68.1, Staunlabor).
    expect(slider).toHaveAttribute("aria-valuetext", "12.0 dB");
    fireEvent.change(slider, { target: { value: "20" } });
    expect(onChange).toHaveBeenLastCalledWith(20);
    // The typed box says its unit too: the "dB" behind the digits is drawn, not read.
    const typed = screen.getByRole("textbox", { name: "Gain (dB)" });
    fireEvent.change(typed, { target: { value: "12.5" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.blur(typed);
    expect(onChange).toHaveBeenLastCalledWith(12.5);
  });

  it("speaks exactly `digits` fraction digits; without them, up to two (0.68.1)", () => {
    const { rerender } = render(
      <SliderField label="Gap" unit="mm" value={2} min={0} max={5} digits={1} onChange={() => {}} locale="en" />,
    );
    const spoken = () => screen.getByRole("slider", { name: "Gap" }).getAttribute("aria-valuetext");
    expect(spoken()).toBe("2.0\u202fmm");
    // The typed box keeps NumberField's rule: at most `digits`, trailing zeros trimmed.
    expect(screen.getByRole("textbox", { name: "Gap (mm)" })).toHaveValue("2");
    rerender(<SliderField label="Gap" unit="mm" value={2.345} min={0} max={5} onChange={() => {}} locale="fr" />);
    expect(spoken()).toBe("2,35\u202fmm");
    rerender(<SliderField label="Gap" unit="mm" value={2} min={0} max={5} onChange={() => {}} locale="fr" />);
    expect(spoken()).toBe("2\u202fmm");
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
