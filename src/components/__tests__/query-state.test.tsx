import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { CardPending, isQueryUnready, QueryState, UnreadyCard } from "../query-state";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

const query = (state: Partial<{ isPending: boolean; isPaused: boolean; isError: boolean }>) => ({
  isPending: false,
  isPaused: false,
  isError: false,
  refetch: vi.fn(),
  ...state,
});

describe("QueryState (0.67, A17)", () => {
  it("offline when paused — even while pending — with no button: it loads by itself", () => {
    render(<QueryState query={query({ isPending: true, isPaused: true })} />);
    expect(screen.getByText("You’re offline")).toBeInTheDocument();
    expect(screen.getByText(/loads as soon as you’re back online/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("failed with a Try again that asks again — never the empty state", () => {
    const q = query({ isError: true });
    render(<QueryState query={q} />);
    expect(screen.getByText("That didn’t load.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(q.refetch).toHaveBeenCalledTimes(1);
  });

  it("the spinner while it loads, its words for a screen reader; the children when ready", () => {
    const { rerender } = render(
      <QueryState query={query({ isPending: true })}>
        <p>Rules</p>
      </QueryState>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(screen.queryByText("Rules")).toBeNull();
    rerender(
      <QueryState query={query({})}>
        <p>Rules</p>
      </QueryState>,
    );
    expect(screen.getByText("Rules")).toBeInTheDocument();
  });

  it("isQueryUnready asks the same question", () => {
    expect(isQueryUnready(query({ isPending: true }))).toBe(true);
    expect(isQueryUnready(query({ isPaused: true }))).toBe(true);
    expect(isQueryUnready(query({ isError: true }))).toBe(true);
    expect(isQueryUnready(query({}))).toBe(false);
  });

  it("speaks the provider's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH}>
        <QueryState query={query({ isError: true })} />
      </UiKitProvider>,
    );
    expect(screen.getByText("Das konnte nicht geladen werden.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Erneut versuchen" })).toBeInTheDocument();
  });
});

describe("CardPending", () => {
  it("one line offline, a line and a small Try again on a failure, else a skeleton", () => {
    const q = query({ isError: true });
    const { rerender, container } = render(<CardPending query={q} failed="The pyramid did not load." />);
    expect(screen.getByText("The pyramid did not load.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(q.refetch).toHaveBeenCalledTimes(1);
    rerender(<CardPending query={query({ isPaused: true })} />);
    expect(screen.getByText(/needs a connection/)).toBeInTheDocument();
    rerender(<CardPending query={query({})} />);
    expect(container.querySelector("[data-query-state]")).toBeNull();
  });
});

describe("UnreadyCard", () => {
  it("takes its words and attributes from the caller (the feedback page's)", () => {
    render(<UnreadyCard state="failed" onRetry={() => undefined} labels={{ failed: "Nope." }} data-x="1" />);
    expect(screen.getByText("Nope.").closest("[data-x]")).toHaveAttribute("data-query-state", "failed");
  });
});
