import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";

import {
  configureMockApi,
  catalogueKeyGaps,
  cataloguePlaceholderMismatches,
  catalogueTextEntries,
  dottedCatalogueKeys,
  informalAddress,
  mockApi,
  MockResponse,
  stubJsdomGaps,
  watchActWarnings,
} from "../index";
import { settled } from "../react";

/** The test helpers every app wrote for itself (0.67, kit round A, A16). */

describe("watchActWarnings", () => {
  it("collects React's act() warning by component and throws naming it; other errors pass", () => {
    const printed = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const watch = watchActWarnings();
    try {
      console.error("Warning: An update to %s inside a test was not wrapped in act(...).", "GearPage");
      console.error("something else");
      expect(() => watch.assertNone()).toThrow(/React updated GearPage outside act\(\)/);
      // Emptied by the throw.
      expect(() => watch.assertNone()).not.toThrow();
      console.error("Warning: An update to %s inside a test was not wrapped in act(...).", "A");
      expect(watch.take()).toEqual(["A"]);
      // Still printed.
      expect(printed).toHaveBeenCalledTimes(3);
    } finally {
      watch.restore();
      printed.mockRestore();
    }
  });
});

describe("stubJsdomGaps", () => {
  it("stubs scrolling, the canvas, object URLs, and undoes them", () => {
    const before = URL.createObjectURL;
    const undo = stubJsdomGaps();
    try {
      expect(() => document.createElement("div").scrollIntoView()).not.toThrow();
      expect(document.createElement("canvas").getContext("2d")).toBeNull();
      expect(URL.createObjectURL(new Blob(["x"]))).toBe("blob:test/1");
      expect(URL.createObjectURL(new Blob(["y"]))).toBe("blob:test/2");
      expect(typeof globalThis.ResizeObserver).toBe("function");
    } finally {
      undo();
    }
    expect(URL.createObjectURL).toBe(before);
  });
});

describe("mockApi", () => {
  const client = () => ({
    get: async (..._args: unknown[]) => "real",
    post: async (..._args: unknown[]) => "real",
    put: async (..._args: unknown[]) => "real",
    patch: async (..._args: unknown[]) => "real",
    delete: async (..._args: unknown[]) => "real",
  });

  it("answers exactly, then by the longest prefix that ends at a segment — never /things/1 for /things/12", async () => {
    const api = client();
    const mock = mockApi(api, { "GET /things": [1, 2], "GET /things/1": { id: 1 } });
    await expect(api.get("/things")).resolves.toEqual({ data: [1, 2], headers: {}, status: 200 });
    await expect(api.get("/things/1/parts")).resolves.toMatchObject({ data: { id: 1 } });
    await expect(api.get("/things/12")).resolves.toMatchObject({ data: [1, 2] });
    await expect(api.get("/things?page=2")).resolves.toMatchObject({ data: [1, 2] });
    await expect(api.get("/thingsx")).rejects.toThrow("No mock for GET /thingsx");
    await expect(api.post("/things")).rejects.toThrow("No mock for POST /things");
    expect(mock.calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "GET /things",
      "GET /things/1/parts",
      "GET /things/12",
      "GET /things?page=2",
      "GET /thingsx",
      "POST /things",
    ]);
    mock.restore();
    await expect(api.get("/things")).resolves.toBe("real");
  });

  it("stubs request(config) where the client has one — the kit's accounts client sends through it (0.67.1)", async () => {
    const api = { ...client(), request: async (..._args: unknown[]) => "real" };
    const mock = mockApi(api, {
      "GET /me": { id: 7 },
      "POST /auth/login": ({ body }: { body?: unknown }) => ({ got: body }),
    });
    await expect(api.request({ url: "/me" })).resolves.toMatchObject({ data: { id: 7 } });
    await expect(api.request({ method: "post", url: "/auth/login", data: { a: 1 } })).resolves.toMatchObject({
      data: { got: { a: 1 } },
    });
    await expect(api.request({ method: "delete", url: "/me" })).rejects.toThrow("No mock for DELETE /me");
    expect(mock.calls).toEqual([
      { method: "GET", url: "/me" },
      { method: "POST", url: "/auth/login", body: { a: 1 } },
      { method: "DELETE", url: "/me" },
    ]);
    mock.restore();
    await expect(api.request({ url: "/me" })).resolves.toBe("real");
    // A client without request() gets none.
    const plain = client();
    mockApi(plain, {});
    expect("request" in plain).toBe(false);
  });

  it("rejects with an Error, answers headers through MockResponse, and a function from the request", async () => {
    const api = client();
    const failure = new Error("boom");
    mockApi(api, {
      "GET /fails": failure,
      "GET /file": new MockResponse("bytes", { "content-type": "text/plain" }),
      "POST /echo": ({ body }: { body?: unknown }) => ({ got: body }),
    });
    await expect(api.get("/fails")).rejects.toBe(failure);
    await expect(api.get("/file")).resolves.toMatchObject({ data: "bytes", headers: { "content-type": "text/plain" } });
    await expect(api.post("/echo", { a: 1 })).resolves.toMatchObject({ data: { got: { a: 1 } } });
  });

  it("goes through the runner's spyOn when given, so the runner restores it", async () => {
    const api = client();
    mockApi(api, { "GET /a": "mocked" }, { spyOn: vi.spyOn });
    await expect(api.get("/a")).resolves.toMatchObject({ data: "mocked" });
    vi.restoreAllMocks();
    await expect(api.get("/a")).resolves.toBe("real");
  });

  it("takes the setup's spyOn as every call's default, once (0.68.1, Staunlabor)", async () => {
    try {
      configureMockApi({ spyOn: vi.spyOn });
      const api = client();
      mockApi(api, { "GET /a": "mocked" });
      await expect(api.get("/a")).resolves.toMatchObject({ data: "mocked" });
      vi.restoreAllMocks();
      await expect(api.get("/a")).resolves.toBe("real");
      // A call's own options still win: here, stubbed directly and put back by restore().
      const own = mockApi(api, { "GET /a": "direct" }, { spyOn: undefined });
      vi.restoreAllMocks();
      await expect(api.get("/a")).resolves.toMatchObject({ data: "direct" });
      own.restore();
      await expect(api.get("/a")).resolves.toBe("real");
    } finally {
      configureMockApi({});
    }
    // Back to the module's default: stubbed directly.
    const api = client();
    const mock = mockApi(api, { "GET /a": "mocked" });
    vi.restoreAllMocks();
    await expect(api.get("/a")).resolves.toMatchObject({ data: "mocked" });
    mock.restore();
  });
});

describe("the catalogue checks", () => {
  const en = {
    common: { save: "Save", items_one: "{{count}} item", items_other: "{{count}} items" },
    hello: "Hello {{name}}, see <1>the guide</1>",
  };

  it("lists every string by its dotted key", () => {
    expect(catalogueTextEntries(en)).toEqual([
      ["common.save", "Save"],
      ["common.items_one", "{{count}} item"],
      ["common.items_other", "{{count}} items"],
      ["hello", "Hello {{name}}, see <1>the guide</1>"],
    ]);
  });

  it("finds missing and orphaned keys, plural forms by their base", () => {
    const zh = { common: { items_other: "{{count}} 项", old: "旧" }, hello: "你好 {{name}}，<1>指南</1>" };
    expect(catalogueKeyGaps(en, zh)).toEqual({ missing: ["common.save"], orphans: ["common.old"] });
  });

  it("finds keys spelled with the separator", () => {
    expect(dottedCatalogueKeys({ columns: { name: "x" }, "columns.units": "y", a: { "b.c": "z" } })).toEqual([
      "columns.units",
      "a.b.c",
    ]);
  });

  it("finds a dropped or renamed placeholder; a singular may say its one", () => {
    const de = {
      common: { save: "Speichern", items_one: "Ein Eintrag", items_other: "{{count}} Einträge", items_few: "{{n}}" },
      hello: "Hallo {{name}}, siehe die Anleitung",
    };
    expect(cataloguePlaceholderMismatches(en, de)).toEqual([
      { key: "common.items_few", text: "{{n}}", reference: "{{count}} items" },
      { key: "hello", text: "Hallo {{name}}, siehe die Anleitung", reference: "Hello {{name}}, see <1>the guide</1>" },
    ]);
  });

  it("finds an informal address in German and Italian only, by whole words", () => {
    const de = { a: "Prüfen Sie Ihre Eingabe.", b: "Hast du das gesehen?", c: "Dirigent", d: "Dein Konto" };
    expect(informalAddress(de, "de-CH")).toEqual([
      ["b", "Hast du das gesehen?"],
      ["d", "Dein Konto"],
    ]);
    expect(informalAddress({ a: "Puoi riprovare." }, "it")).toEqual([["a", "Puoi riprovare."]]);
    expect(informalAddress({ a: "Tu es là." }, "fr")).toEqual([]);
  });
});

describe("settled (/testing/react)", () => {
  afterEach(() => vi.useRealTimers());

  function Chain() {
    const [step, setStep] = useState(0);
    useEffect(() => {
      if (step < 3) setTimeout(() => setStep((s) => s + 1), 0);
    }, [step]);
    return <p>step {step}</p>;
  }

  it("waits until the DOM has been still, inside act()", async () => {
    render(<Chain />);
    expect(screen.getByText("step 0")).toBeInTheDocument();
    await settled();
    expect(screen.getByText("step 3")).toBeInTheDocument();
  });
});
