import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "../button";
import { IconButton } from "../icon-button";
import { buttonClasses } from "../button-look";
import type { ButtonVariant } from "../button-look";

/**
 * keksdose's 0.8.0 asks of the two buttons (B14, B15): a compact text button, and an
 * icon button that can be a toggle, be sky, and stay still under the pointer when it
 * is disabled.
 */

const VARIANTS = [
  "default",
  "accent",
  "secondary",
  "ghost",
  "danger",
  "link",
] as const satisfies readonly ButtonVariant[];

describe("Button size", () => {
  it("md is the default and the pre-0.8.0 geometry", () => {
    render(<Button>Save</Button>);
    const cls = screen.getByRole("button").className;
    for (const c of ["px-control-x", "py-control-y", "text-sm", "gap-2"]) expect(cls.split(" ")).toContain(c);
  });

  it("sm is keksdose's px-2 py-1 text-xs, with no md geometry left over", () => {
    render(
      <Button variant="secondary" size="sm">
        Export
      </Button>,
    );
    const cls = screen.getByRole("button").className.split(" ");
    for (const c of ["px-2", "py-1", "text-xs"]) expect(cls).toContain(c);
    for (const c of ["px-3", "py-2", "text-sm"]) expect(cls).not.toContain(c);
  });

  it("buttonClasses matches <Button> for every variant at both sizes", () => {
    for (const variant of VARIANTS) {
      for (const size of ["sm", "md"] as const) {
        const { unmount } = render(
          <Button variant={variant} size={size}>
            x
          </Button>,
        );
        expect(screen.getByRole("button").className).toBe(buttonClasses(variant, { size }));
        unmount();
      }
    }
  });

  it("buttonClasses keeps its string second argument", () => {
    expect(buttonClasses("secondary", "w-full")).toBe(buttonClasses("secondary", { className: "w-full" }));
    expect(buttonClasses("secondary", "w-full").split(" ")).toContain("w-full");
    expect(buttonClasses("secondary")).toBe(buttonClasses("secondary", { size: "md" }));
  });

  it("a caller's className still wins over the size", () => {
    render(
      <Button size="sm" className="py-0.5">
        x
      </Button>,
    );
    const cls = screen.getByRole("button").className.split(" ");
    expect(cls).toContain("py-0.5");
    expect(cls).not.toContain("py-1");
  });

  it("link keeps p-0 at either size", () => {
    const cls = buttonClasses("link", { size: "sm" }).split(" ");
    expect(cls).toContain("p-0");
    expect(cls).not.toContain("px-2");
    expect(cls).not.toContain("py-1");
  });
});

describe("IconButton pressed", () => {
  it("is not a toggle unless asked", () => {
    render(<IconButton aria-label="Share budget">x</IconButton>);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("pressed=true is aria-pressed with the brand glyph on the quiet brand fill", () => {
    render(
      <IconButton pressed tone="muted" aria-label="Share budget">
        x
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Share budget", pressed: true });
    const cls = button.className;
    expect(button).toHaveClass("text-brand");
    expect(button).toHaveClass("bg-brand-soft");
    // The tone's grey is gone, not merely out-ordered.
    expect(cls).not.toContain("text-placeholder");
  });

  it("pressed=false is still a toggle, with the resting look", () => {
    render(
      <IconButton pressed={false} aria-label="Share budget">
        x
      </IconButton>,
    );
    const button = screen.getByRole("button", { pressed: false });
    expect(button).not.toHaveClass("bg-brand-soft");
  });

  it("a caller's own aria-pressed is kept when pressed is left out", () => {
    render(
      <IconButton aria-pressed="mixed" aria-label="Select all">
        x
      </IconButton>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "mixed");
  });
});

describe("IconButton tone=info", () => {
  it("is sky at rest, with the info hover and ring", () => {
    render(
      <IconButton tone="info" aria-label="Reconcile">
        x
      </IconButton>,
    );
    const cls = screen.getByRole("button").className;
    expect(screen.getByRole("button")).toHaveClass("text-info");
    expect(cls).toContain("hover:bg-info-soft");
    expect(cls).toContain("focus-visible:ring-[var(--info)]");
  });
});

// Refactor audit 2026-10-30, DSP-6: `--info-border` and `--success-border` rang at
// 1.2–1.4:1 on the light grounds (1.8–2.0:1 in dark), and `custom` mixed its colour to
// 40 %. The ring is each tone's own text colour now — ≥ 4.5:1, re-solved under More
// contrast — as warning's has been since 0.33 (k27).
describe("IconButton tone focus rings", () => {
  const ring = (tone: "info" | "success" | "custom", quiet: boolean) => {
    const { unmount } = render(<IconButton tone={tone} quiet={quiet} aria-label="Sync" />);
    const cls = screen.getByRole("button").className;
    unmount();
    return cls.split(/\s+/).filter((c) => c.startsWith("focus-visible:ring-"));
  };

  it("rings info and success in the tone's own colour, quiet or toned", () => {
    for (const quiet of [false, true]) {
      expect(ring("info", quiet)).toContain("focus-visible:ring-[var(--info)]");
      expect(ring("success", quiet)).toContain("focus-visible:ring-[var(--success)]");
      expect(ring("info", quiet).join(" ")).not.toMatch(/-border\)/);
      expect(ring("success", quiet).join(" ")).not.toMatch(/-border\)/);
    }
  });

  it("rings custom in its colour at full strength, not mixed to 40 %", () => {
    for (const quiet of [false, true]) {
      expect(ring("custom", quiet)).toContain("focus-visible:ring-[var(--icon-button-tone,var(--text-primary))]");
      expect(ring("custom", quiet).join(" ")).not.toContain("color-mix");
    }
  });
});

describe("IconButton disabled", () => {
  it("pins every variant's resting fill under disabled:hover", () => {
    const rest: Record<(typeof VARIANTS)[number], string> = {
      default: "disabled:hover:bg-surface-2",
      accent: "disabled:hover:bg-brand",
      secondary: "disabled:hover:bg-transparent",
      ghost: "disabled:hover:bg-transparent",
      danger: "disabled:hover:bg-danger",
      link: "disabled:hover:bg-transparent",
    };
    for (const variant of VARIANTS) {
      const { unmount } = render(
        <IconButton variant={variant} disabled aria-label="x">
          x
        </IconButton>,
      );
      expect(screen.getByRole("button").className).toContain(rest[variant]);
      unmount();
    }
    render(
      <IconButton variant="overlay" disabled aria-label="Rotate">
        x
      </IconButton>,
    );
    expect(screen.getByRole("button").className).toContain(
      "disabled:hover:bg-[color-mix(in_srgb,var(--bg-inverse)_60%,transparent)]",
    );
  });

  it("keeps a hover-changing tone's glyph at rest, and a pressed one's fill", () => {
    const { unmount } = render(
      <IconButton tone="danger" disabled aria-label="Delete">
        x
      </IconButton>,
    );
    expect(screen.getByRole("button").className).toContain("disabled:hover:text-placeholder");
    unmount();
    render(
      <IconButton pressed disabled aria-label="Share">
        x
      </IconButton>,
    );
    const cls = screen.getByRole("button").className;
    expect(screen.getByRole("button")).toHaveClass("disabled:hover:bg-brand-soft");
    // tailwind-merge dropped the ghost reset the pressed one replaces.
    expect(cls).not.toContain("disabled:hover:bg-transparent");
  });

  it("leaves the plain hover classes alone, so a caller's hover override still wins", () => {
    render(
      <IconButton className="hover:bg-hover" aria-label="x">
        x
      </IconButton>,
    );
    const cls = screen.getByRole("button").className;
    expect(cls).toContain("hover:bg-hover");
    // The ghost's own hover, the translucent ink since 0.33 (B′), is gone.
    expect(cls).not.toContain("hover:bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)]");
  });
});
