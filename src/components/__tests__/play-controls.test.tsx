import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";
import { RestartButton, RunPauseButton } from "../play-controls";

describe("RunPauseButton (0.68)", () => {
  it("says what a press does next, and asks for the other state", () => {
    const onRunningChange = vi.fn();
    const { rerender } = render(<RunPauseButton running={false} onRunningChange={onRunningChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Run" }));
    expect(onRunningChange).toHaveBeenLastCalledWith(true);
    rerender(<RunPauseButton running onRunningChange={onRunningChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onRunningChange).toHaveBeenLastCalledWith(false);
  });

  it("offers Start before the first run, Run only after it (0.68.1)", () => {
    const onRunningChange = vi.fn();
    const { rerender } = render(<RunPauseButton running={false} started={false} onRunningChange={onRunningChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(onRunningChange).toHaveBeenLastCalledWith(true);
    rerender(<RunPauseButton running started={false} onRunningChange={onRunningChange} />);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    rerender(<RunPauseButton running={false} started onRunningChange={onRunningChange} />);
    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
  });

  it("icon-only, its words are its name", () => {
    render(<RunPauseButton running iconOnly onRunningChange={() => {}} />);
    const button = screen.getByRole("button", { name: "Pause" });
    expect(button).not.toHaveTextContent("Pause");
  });

  it("speaks the provider's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <RunPauseButton running={false} onRunningChange={() => {}} />
        <RunPauseButton running={false} started={false} iconOnly onRunningChange={() => {}} />
        <RestartButton onClick={() => {}} />
      </UiKitProvider>,
    );
    // Staunlabor's reviewed "Weiter" stays for going on; a first press is "Starten".
    expect(screen.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Starten" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Neu starten" })).toBeInTheDocument();
  });
});

describe("RestartButton (0.68)", () => {
  it("restarts, under the page's own words where its restart is something else as well", () => {
    const onClick = vi.fn();
    render(<RestartButton onClick={onClick} labels={{ restart: "Recharge" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Recharge" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const onClick = vi.fn();
    render(<RestartButton onClick={onClick} disabled iconOnly />);
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
