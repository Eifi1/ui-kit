import { StrictMode, useEffect } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router";
import { createMemoryStorage } from "../../lib/safe-storage";
import { forgetRememberedSearchParams, useRememberedSearchParams } from "../use-remembered-search-params";

/**
 * keksdose's page revisiting (feedback #4), lifted in 0.68 with its regression tests: a
 * cleared view stays cleared (#423/#425), a restore survives StrictMode and a redirect that
 * wins the race, and a deep link with only an excluded param keeps the saved view.
 */

const KEY = "app.pageParams.transactions";
const saved = () => window.localStorage.getItem(KEY);

function Probe({ exclude, storage }: { exclude?: string[]; storage?: Storage }) {
  useRememberedSearchParams(KEY, { exclude, storage });
  const [, setParams] = useSearchParams();
  const location = useLocation();
  return (
    <div>
      <span data-testid="search">{location.search}</span>
      <button onClick={() => setParams(new URLSearchParams({ q: "rent" }))}>search</button>
      <button onClick={() => setParams(new URLSearchParams({ q: "rent", row: "42" }))}>open row</button>
      <button onClick={() => setParams(new URLSearchParams())}>clear</button>
    </div>
  );
}

function RedirectOnMount({ to }: { to: string }) {
  const navigate = useNavigate();
  // Mounted after <Probe/>, so its effect runs after the restore and wins the race — the
  // ordering a redirect guard produces.
  useEffect(() => {
    navigate(to, { replace: true });
  }, [navigate, to]);
  return null;
}

function renderPage({
  entry = "/transactions",
  strict = false,
  exclude,
  storage,
}: { entry?: string; strict?: boolean; exclude?: string[]; storage?: Storage } = {}) {
  const tree = (
    <MemoryRouter initialEntries={[entry]}>
      <Probe exclude={exclude} storage={storage} />
    </MemoryRouter>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

const search = () => screen.getByTestId("search").textContent;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("useRememberedSearchParams", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("keeps the page clear after every filter is cleared and the page is visited again", () => {
    const first = renderPage();
    click("search");
    expect(search()).toBe("?q=rent");
    expect(saved()).toBe("q=rent");

    click("clear");
    expect(search()).toBe("");
    expect(saved()).toBeNull();

    first.unmount();
    renderPage();
    expect(search()).toBe("");
  });

  it("restores the saved params on a param-less visit and does not wipe them", () => {
    window.localStorage.setItem(KEY, "q=rent");
    const view = renderPage();
    expect(search()).toBe("?q=rent");
    expect(saved()).toBe("q=rent");

    view.unmount();
    renderPage();
    expect(search()).toBe("?q=rent");
    expect(saved()).toBe("q=rent");
  });

  it("survives StrictMode's double-invoked effects while restoring", () => {
    window.localStorage.setItem(KEY, "q=rent");
    renderPage({ strict: true });
    expect(search()).toBe("?q=rent");
    expect(saved()).toBe("q=rent");
  });

  it("keeps the saved view when the page is navigated away before the restore lands", () => {
    window.localStorage.setItem(KEY, "q=rent");
    render(
      <MemoryRouter initialEntries={["/transactions"]}>
        <Routes>
          <Route
            path="/transactions"
            element={
              <>
                <Probe />
                <RedirectOnMount to="/budget" />
              </>
            }
          />
          <Route path="/budget" element={<span data-testid="search">budget</span>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(search()).toBe("budget");
    expect(saved()).toBe("q=rent");
  });

  it("leaves params the person arrived with alone, and remembers them", () => {
    window.localStorage.setItem(KEY, "q=rent");
    renderPage({ entry: "/transactions?type=income" });
    expect(search()).toBe("?type=income");
    expect(saved()).toBe("type=income");
  });

  it("keeps the saved view when the page is deep-linked with only an excluded param", () => {
    window.localStorage.setItem(KEY, "q=rent");
    renderPage({ entry: "/transactions?row=42", exclude: ["row"] });
    expect(search()).toBe("?row=42");
    expect(saved()).toBe("q=rent");
  });

  it("never saves or restores an excluded param", () => {
    const first = renderPage({ exclude: ["row"] });
    click("open row");
    expect(saved()).toBe("q=rent");
    first.unmount();

    // A view saved before `row` was excluded: the row does not come back with it.
    window.localStorage.setItem(KEY, "q=rent&row=42");
    renderPage({ exclude: ["row"] });
    expect(search()).toBe("?q=rent");
  });

  it("keeps the view in the Storage handed over, never in localStorage", () => {
    const memory = createMemoryStorage();
    const first = renderPage({ storage: memory });
    click("search");
    expect(memory.getItem(KEY)).toBe("q=rent");
    expect(saved()).toBeNull();
    first.unmount();
    renderPage({ storage: memory });
    expect(search()).toBe("?q=rent");
  });
});

describe("forgetRememberedSearchParams", () => {
  it("forgets every key under the prefix and nothing else", () => {
    localStorage.setItem("app.pageParams.a", "q=1");
    localStorage.setItem("app.pageParams.b", "q=2");
    localStorage.setItem("app.theme", "dark");
    forgetRememberedSearchParams("app.pageParams.");
    expect(localStorage.getItem("app.pageParams.a")).toBeNull();
    expect(localStorage.getItem("app.pageParams.b")).toBeNull();
    expect(localStorage.getItem("app.theme")).toBe("dark");
  });

  it("forgets in the Storage handed over", () => {
    const memory = createMemoryStorage();
    memory.setItem("app.pageParams.a", "q=1");
    memory.setItem("other", "x");
    forgetRememberedSearchParams("app.pageParams.", memory);
    expect(memory.getItem("app.pageParams.a")).toBeNull();
    expect(memory.getItem("other")).toBe("x");
  });
});
