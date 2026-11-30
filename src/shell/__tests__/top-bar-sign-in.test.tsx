import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TopBar } from "../top-bar";
import { TopBarActions } from "../top-bar-actions";
import { TopBarSignIn } from "../top-bar-sign-in";
import { stubResizeObserver, type ResizeObserverStub } from "../../test/viewport";

/**
 * TopBarSignIn (0.66.3): the signed-out "Sign in" keeps its words where they fit and is
 * the sign-in icon, named by them, where they do not. Kurvenschmiede in Hungarian at
 * 360 px and Extra large: a text "Bejelentkezés" reached 385 px and every page scrolled
 * sideways.
 *
 * jsdom lays nothing out, so the bar is stubbed as numbers: its inner width, the brand's
 * content, the other actions, and the two widths the sign-in can have. The real bar is
 * in a browser (scratchpad probe, 0.66.3).
 */

const TEXT = 150; // the words, as the hidden copy measures them
const ICON = 34; // the icon button
let bar = 360;
let brand = 24;
let others = 160; // search, theme, language and their gaps

function widthOf(el: HTMLElement): number {
  const signIn = el.closest<HTMLElement>("[data-top-bar-sign-in]");
  if (signIn && el.parentElement?.hasAttribute("aria-hidden")) return TEXT;
  if (el.hasAttribute("data-top-bar-sign-in")) return el.dataset.topBarSignIn === "text" ? TEXT : ICON;
  if (el.getAttribute("data-top-bar-part") === "actions") {
    const own = el.querySelector<HTMLElement>("[data-top-bar-sign-in]");
    return others + (own ? widthOf(own) : 0);
  }
  return 0;
}

let ro: ResizeObserverStub;
beforeEach(() => {
  ro = stubResizeObserver();
  bar = 360;
  brand = 24;
  others = 160;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = widthOf(this);
    return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 32, width, height: 32, toJSON: () => ({}) };
  });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.hasAttribute("data-top-bar") ? bar : 0;
  });
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.getAttribute("data-top-bar-part") === "brand" ? brand : 0;
  });
});
afterEach(() => {
  ro.restore();
  vi.restoreAllMocks();
  document.documentElement.style.fontSize = "";
});

function Bar({ label = "Bejelentkezés", nav }: { label?: string; nav?: boolean }) {
  return (
    <MemoryRouter>
      <TopBar
        brand={<span>K</span>}
        nav={nav ? <span>pages</span> : undefined}
        actions={
          <TopBarActions
            search={<button type="button">Search</button>}
            signIn={<TopBarSignIn href="/login" label={label} />}
          />
        }
      />
    </MemoryRouter>
  );
}

const signIn = () => screen.getByRole("link", { name: "Bejelentkezés" });
const shown = () => document.querySelector<HTMLElement>("[data-top-bar-sign-in]")!.dataset.topBarSignIn;
const relayout = () => act(() => ro.resize(document.querySelector("[data-top-bar]")!, { width: bar, height: 48 }));

describe("TopBarSignIn", () => {
  it("shows its words where they fit", () => {
    // 360 − brand 24 − others 160 = 176 of room for a 150 px button.
    render(<Bar />);
    expect(shown()).toBe("text");
    expect(signIn()).toHaveTextContent("Bejelentkezés");
    expect(signIn()).toHaveAttribute("href", "/login");
    expect(signIn()).not.toHaveAttribute("aria-label");
  });

  it("is the icon, named by its words, where they do not (Kurvenschmiede, hu at 360 px Extra large)", () => {
    others = 220; // 360 − 24 − 220 = 116 < 150
    render(<Bar />);
    expect(shown()).toBe("icon");
    // Still the same link, and still called what it says.
    expect(signIn()).toHaveAttribute("href", "/login");
    expect(signIn()).toHaveAttribute("aria-label", "Bejelentkezés");
    expect(signIn()).not.toHaveTextContent("Bejelentkezés");
    // The person in a circle (0.66.4, Marcel: the commonly known sign for an account),
    // not 0.66.3's arrow into a door.
    expect(signIn().querySelector("svg")).toHaveClass("lucide-circle-user-round");
  });

  it("follows the bar's width both ways, and holds where it lands", () => {
    render(<Bar />);
    expect(shown()).toBe("text");
    bar = 320; // 320 − 24 − 160 = 136
    relayout();
    expect(shown()).toBe("icon");
    // The icon frees room the decision does not count: still the icon, no flip back.
    relayout();
    expect(shown()).toBe("icon");
    bar = 400;
    relayout();
    expect(shown()).toBe("text");
    relayout();
    expect(shown()).toBe("text");
  });

  it("counts a nav at its folded size: the pages fold before the way in loses its words", () => {
    document.documentElement.style.fontSize = "16px";
    // 360 − 24 − 160 − 36 (2.25rem) = 140 < 150
    render(<Bar nav />);
    expect(shown()).toBe("icon");
    bar = 380; // 160 of room
    relayout();
    expect(shown()).toBe("text");
  });

  it("keeps its words outside a TopBar, where there is no bar to measure", () => {
    others = 1000;
    render(
      <MemoryRouter>
        <TopBarSignIn href="/login" label="Bejelentkezés" />
      </MemoryRouter>,
    );
    expect(shown()).toBe("text");
  });

  it("is a button without href, and both forms call onClick", () => {
    const onClick = vi.fn();
    others = 220;
    render(<TopBar brand={<span>K</span>} actions={<TopBarSignIn label="Bejelentkezés" onClick={onClick} />} />);
    const button = screen.getByRole("button", { name: "Bejelentkezés" });
    act(() => button.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("measures nothing it shows: the copy is hidden from everyone", () => {
    render(<Bar />);
    const copy = document.querySelector("[data-top-bar-sign-in] > [aria-hidden]")!;
    expect(copy).toHaveClass("invisible", "overflow-hidden", "absolute");
    expect(screen.getAllByText("Bejelentkezés")).toHaveLength(2);
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
