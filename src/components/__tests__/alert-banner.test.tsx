import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AlertBanner, alertFrameClass, toneFrameClass } from "../alert-banner";

describe("AlertBanner 0.10.0", () => {
  it("has a success tone with its own frame, ink and a check glyph", () => {
    const { container } = render(<AlertBanner tone="success">Import finished</AlertBanner>);
    const box = container.firstElementChild!;
    expect(box.className).toContain("bg-success-soft");
    expect(box).toHaveClass("text-success");
    expect(toneFrameClass("success")).toContain("border-success");
    expect(alertFrameClass("success")).toContain("p-[calc(0.75rem-1px)]");
    expect(box.querySelector("svg")!.getAttribute("class")).toContain("lucide-circle-check");
  });

  it("size=sm is 12px type with a 14px glyph, inline and boxed", () => {
    const { container } = render(
      <>
        <AlertBanner tone="warning" variant="inline" size="sm" data-testid="inline">
          Rate missing
        </AlertBanner>
        <AlertBanner tone="warning" size="sm" data-testid="box">
          Rate missing
        </AlertBanner>
      </>,
    );
    for (const id of ["inline", "box"]) {
      const el = screen.getByTestId(id);
      expect(el.className).toContain("text-xs");
      expect(el.className).not.toContain("text-sm");
      expect(el.querySelector("svg")!.getAttribute("class")).toContain("size-3.5");
    }
    expect(screen.getByTestId("box").className).toContain("py-[calc(0.375rem-1px)]");
    expect(alertFrameClass("neutral", "sm")).toContain("py-1.5");
    expect(container.querySelectorAll("[role=status]")).toHaveLength(1);
  });

  it("variant=strip is edge to edge with only a bottom border and a trailing action", () => {
    const onUpdate = vi.fn();
    render(
      <AlertBanner
        tone="warning"
        variant="strip"
        data-testid="strip"
        action={<button onClick={onUpdate}>Update payment method</button>}
      >
        Trial ends in 3 days
      </AlertBanner>,
    );
    const strip = screen.getByTestId("strip");
    expect(strip.className).toContain("rounded-none");
    expect(strip.className).toContain("border-0");
    expect(strip.className).toContain("border-b");
    expect(strip.className).not.toContain("border-2");
    expect(strip.className).not.toContain("rounded-box");
    expect(strip.className).toContain("items-center");
    expect(strip).not.toHaveAttribute("role");
    const action = screen.getByRole("button", { name: "Update payment method" });
    // The action comes after the message, at the end of the row.
    expect(strip.lastElementChild!.contains(action)).toBe(true);
    fireEvent.click(action);
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it("gives a strip's message a real basis, so a crowded row wraps the action instead of crushing the text", () => {
    render(
      <AlertBanner
        tone="warning"
        variant="strip"
        data-testid="strip"
        action={<button>Update</button>}
        onDismiss={() => {}}
      >
        Your trial ends in 3 days.
      </AlertBanner>,
    );
    const strip = screen.getByTestId("strip");
    expect(strip).toHaveClass("flex-wrap");
    const message = screen.getByText("Your trial ends in 3 days.");
    // `flex-1` is a zero basis, which never makes a wrapping row wrap.
    expect(message).toHaveClass("flex-[1_1_12rem]");
    expect(message).not.toHaveClass("flex-1");
  });

  it("gives a whole-row strip's button the basis, not the text inside it", () => {
    render(
      <AlertBanner tone="info" variant="strip" onClick={() => {}} action={<button>Exit</button>}>
        Tour mode
      </AlertBanner>,
    );
    const row = screen.getByRole("button", { name: /Tour mode/ });
    expect(row).toHaveClass("flex-[1_1_12rem]");
    expect(screen.getByText("Tour mode")).toHaveClass("flex-1");
  });

  it("puts the action beside a whole-row button rather than inside it", () => {
    const onRow = vi.fn();
    const onAction = vi.fn();
    render(
      <AlertBanner tone="info" onClick={onRow} action={<button onClick={onAction}>Exit</button>}>
        Tour mode
      </AlertBanner>,
    );
    const row = screen.getByRole("button", { name: /Tour mode/ });
    const action = screen.getByRole("button", { name: "Exit" });
    expect(row.contains(action)).toBe(false);
    fireEvent.click(action);
    expect(onAction).toHaveBeenCalledOnce();
    expect(onRow).not.toHaveBeenCalled();
  });

  it("elevated is an opaque surface with the tone's wash layered on top, and a shadow", () => {
    render(
      <>
        <AlertBanner tone="warning" elevated data-testid="warn">
          Waking the server
        </AlertBanner>
        <AlertBanner tone="neutral" elevated data-testid="neutral">
          Still loading
        </AlertBanner>
      </>,
    );
    const warn = screen.getByTestId("warn").className;
    expect(screen.getByTestId("warn")).toHaveClass("bg-surface");
    // The translucent wash is no longer the background COLOUR (tailwind-merge dropped
    // it), only an image over the opaque surface.
    expect(screen.getByTestId("warn")).not.toHaveClass("bg-warning-soft");
    expect(warn).toContain("bg-[image:linear-gradient(var(--warning-bg),var(--warning-bg))]");
    expect(warn).toContain("shadow-overlay");
    expect(screen.getByTestId("warn")).toHaveClass("border-warning");
    expect(screen.getByTestId("neutral")).toHaveClass("bg-surface");
  });

  it("leaves existing callers untouched", () => {
    const { container } = render(<AlertBanner tone="danger">Failed</AlertBanner>);
    const box = container.firstElementChild!;
    expect(box.className).toContain("text-sm");
    expect(box.className).toContain("rounded-box");
    expect(box.className).toContain("p-[calc(0.75rem-1px)]");
    expect(box.className).not.toContain("shadow-overlay");
    expect(alertFrameClass("danger")).toBe(`rounded-box p-[calc(0.75rem-1px)] ${toneFrameClass("danger")}`);
  });
});

describe("AlertBanner 0.11.0 inline (keksdose)", () => {
  it("block lays an inline banner out as a full row with the glyph on the first line", () => {
    render(
      <AlertBanner tone="warning" variant="inline" size="sm" block data-testid="b">
        A hint long enough to wrap onto a second line under the total
      </AlertBanner>,
    );
    const el = screen.getByTestId("b");
    expect(el.className).toMatch(/(^| )flex( |$)/);
    expect(el.className).not.toContain("inline-flex");
    expect(el.className).toContain("items-start");
    expect(el.className).not.toContain("items-center");
    expect(el.querySelector("svg")!.getAttribute("class")).toContain("mt-px");
    // The message's box (a `<div>` since 0.51) takes the rest of the row.
    expect(el.querySelector("div")!.className).toContain("flex-1");
    // Still frameless and still live.
    expect(el.className).not.toContain("border");
    expect(el).toHaveAttribute("role", "status");
  });

  it("without block, inline stays the centred inline-flex line", () => {
    render(
      <AlertBanner tone="warning" variant="inline" data-testid="i">
        Radius below the minimum
      </AlertBanner>,
    );
    const el = screen.getByTestId("i");
    expect(el.className).toContain("inline-flex");
    expect(el.className).toContain("items-center");
    expect(el.querySelector("svg")!.getAttribute("class")).not.toContain("mt-");
  });

  it("live={false} opts out of the live region; a passed role still wins", () => {
    render(
      <>
        <AlertBanner tone="danger" variant="inline" live={false} data-testid="static">
          Unresolved rows block the import
        </AlertBanner>
        <AlertBanner tone="danger" variant="inline" live={false} role="note" data-testid="note">
          Note
        </AlertBanner>
      </>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("static")).not.toHaveAttribute("role");
    expect(screen.getByTestId("note")).toHaveAttribute("role", "note");
  });
});

describe("AlertBanner box with an action on a phone (kastlan 53)", () => {
  it("wraps below sm, the action last on a line of its own; a box without one does not", () => {
    const { rerender } = render(
      <AlertBanner tone="warning" action={<button type="button">Resend</button>} onDismiss={() => {}}>
        Please confirm your email address.
      </AlertBanner>,
    );
    const action = screen.getByRole("button", { name: "Resend" }).parentElement!;
    expect(action.className).toContain("max-sm:order-last");
    expect(action.className).toContain("max-sm:basis-full");
    expect(action.parentElement!.className).toContain("max-sm:flex-wrap");
    rerender(<AlertBanner tone="warning">Plain.</AlertBanner>);
    expect(screen.getByText("Plain.").parentElement!.className).not.toContain("max-sm:flex-wrap");
  });
});

describe("AlertBanner data-tone (0.34, refactor audit 2026-10, TST-9)", () => {
  it("carries its tone on the frame in every shape: plain, a whole-row link, and split", () => {
    render(
      <>
        <AlertBanner tone="warning" data-testid="plain">
          Check the dates
        </AlertBanner>
        <AlertBanner tone="info" href="#more">
          Read more
        </AlertBanner>
        <AlertBanner tone="success" onClick={() => {}} onDismiss={() => {}} data-testid="split">
          Saved
        </AlertBanner>
        <AlertBanner>Danger by default</AlertBanner>
      </>,
    );
    expect(screen.getByTestId("plain")).toHaveAttribute("data-tone", "warning");
    expect(screen.getByRole("link", { name: "Read more" })).toHaveAttribute("data-tone", "info");
    // Split: the frame is the wrapper, and the row button inside it carries none.
    expect(screen.getByTestId("split")).toHaveAttribute("data-tone", "success");
    expect(screen.getByRole("button", { name: "Saved" })).not.toHaveAttribute("data-tone");
    expect(screen.getByText("Danger by default").closest("[data-tone]")).toHaveAttribute("data-tone", "danger");
  });
});

describe("AlertBanner: the message's box holds block content (0.51)", () => {
  // keksdose's agree-again notice: an intro line, a list and a Disclosure. Inside the
  // `<span>` the message box used to be, they were block elements in phrasing content.
  const spanBetween = (from: Element, root: Element) => {
    for (let el = from.parentElement; el && el !== root; el = el.parentElement) {
      if (el.tagName === "SPAN") return true;
    }
    return false;
  };

  it.each([
    ["box", {}],
    ["strip", { variant: "strip" as const }],
    ["clamped box", { clampMobile: true }],
    ["box with a flowing action", { action: <button type="button">Agree</button>, actionPlacement: "flow" as const }],
  ])("a list in a %s has no <span> above it", (_name, props) => {
    const { container } = render(
      <AlertBanner tone="info" {...props}>
        <p>What changed:</p>
        <ul>
          <li>Exact quantities</li>
        </ul>
      </AlertBanner>,
    );
    const root = container.firstElementChild!;
    expect(spanBetween(container.querySelector("ul")!, root)).toBe(false);
  });

  it("a whole-row banner keeps a <span>: its link takes phrasing content only", () => {
    render(
      <AlertBanner tone="info" href="/budget">
        3 categories need money
      </AlertBanner>,
    );
    const link = screen.getByRole("link");
    expect(link.querySelector("div")).toBeNull();
  });
});
