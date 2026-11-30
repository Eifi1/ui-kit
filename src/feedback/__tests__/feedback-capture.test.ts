import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `captureAppScreenshot` (0.27.0, docs/feedback-harmonization.md §5) — keksdose's
 * `capture-screenshot.ts` (live #271). The optional peer is mocked: what is asserted is
 * that the levers that made it fast are actually PASSED (keksdose exported its options
 * for the same reason), how the file is named, and that a missing peer rejects.
 */

const domToBlob = vi.fn<(el: Element, options: Record<string, unknown>) => Promise<Blob>>();
vi.mock("modern-screenshot", () => ({ domToBlob: (el: Element, o: Record<string, unknown>) => domToBlob(el, o) }));

const { captureAppScreenshot } = await import("../feedback-capture");

type Filter = (node: Node) => boolean;
const passed = () =>
  domToBlob.mock.calls[0][1] as { filter: Filter; includeStyleProperties: string[] } & Record<string, unknown>;

beforeEach(() => {
  domToBlob.mockReset();
  document.body.innerHTML = '<div id="root"><p>App</p></div><div id="app"></div>';
});
afterEach(() => {
  document.body.innerHTML = "";
  document.body.style.backgroundColor = "";
});

describe("captureAppScreenshot", () => {
  it("captures #root as WebP at 0.9, without re-embedding fonts, through the style allow-list", async () => {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    const file = await captureAppScreenshot();
    expect(domToBlob).toHaveBeenCalledTimes(1);
    expect(domToBlob.mock.calls[0][0]).toBe(document.getElementById("root"));
    const options = passed();
    expect(options).toMatchObject({ type: "image/webp", quality: 0.9, font: false });
    // Longhands only: a shorthand reads "" whenever its sides disagree.
    expect(options.includeStyleProperties).toContain("font-variant-numeric");
    expect(options.includeStyleProperties).toContain("stroke");
    expect(options.includeStyleProperties).toContain("border-top-width");
    expect(options.includeStyleProperties).not.toContain("border");
    expect(options.includeStyleProperties.length).toBeGreaterThan(100);
    expect(typeof options.filter).toBe("function");
    expect(file).toBeInstanceOf(File);
    expect(file!.name).toBe("screenshot.webp");
    expect(file!.type).toBe("image/webp");
  });

  it("names the file from what the canvas produced: PNG where WebP cannot be encoded", async () => {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/png" }));
    expect((await captureAppScreenshot())!.name).toBe("screenshot.png");
    domToBlob.mockResolvedValue(new Blob(["x"]));
    const untyped = await captureAppScreenshot();
    expect(untyped!.name).toBe("screenshot.png");
    expect(untyped!.type).toBe("image/png");
  });

  it("takes another root, and resolves null when there is none", async () => {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    await captureAppScreenshot({ rootId: "app" });
    expect(domToBlob.mock.calls[0][0]).toBe(document.getElementById("app"));
    domToBlob.mockClear();
    expect(await captureAppScreenshot({ rootId: "nowhere" })).toBeNull();
    expect(domToBlob).not.toHaveBeenCalled();
  });

  it("paints the page's colour behind the picture, not transparency (0.66.3)", async () => {
    // #root paints nothing; the kit paints --bg-page on <body>. Unfilled, every strip
    // between the cards was transparent in the file: black or a checkerboard in a viewer.
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    document.body.style.backgroundColor = "#ede3cf";
    await captureAppScreenshot();
    expect(passed().backgroundColor).toBe("rgb(237, 227, 207)");

    // A root that paints its own wins; a colour at alpha 0 paints nothing.
    domToBlob.mockClear();
    document.getElementById("root")!.style.backgroundColor = "rgb(14, 15, 28)";
    document.getElementById("app")!.style.backgroundColor = "rgba(14, 15, 28, 0)";
    await captureAppScreenshot();
    expect(passed().backgroundColor).toBe("rgb(14, 15, 28)");
    domToBlob.mockClear();
    await captureAppScreenshot({ rootId: "app" });
    expect(passed().backgroundColor).toBe("rgb(237, 227, 207)");

    // Nothing painted anywhere: no fill, as before.
    domToBlob.mockClear();
    document.body.style.backgroundColor = "";
    await captureAppScreenshot({ rootId: "app" });
    expect(passed().backgroundColor).toBeNull();
  });

  it("rethrows a failed capture: what to say about it is the caller's", async () => {
    domToBlob.mockRejectedValue(new Error("tainted canvas"));
    await expect(captureAppScreenshot()).rejects.toThrow("tainted canvas");
  });
});

describe("the form state in the picture (0.60.1, keksdose's 0.60 adoption)", () => {
  /** What modern-screenshot does with the hook: clone the tree, call it on each node after
   *  its children. */
  const cloneThroughHook = (el: Element, hook: (cloned: Node) => void): Element => {
    const clone = el.cloneNode(true) as Element;
    const visit = (node: Node) => {
      node.childNodes.forEach(visit);
      hook(node);
    };
    visit(clone);
    return clone;
  };

  it("shows each select at its chosen option and each box as it is, and leaves the page untagged", async () => {
    document.body.innerHTML = `<div id="root">
      <select id="pick"><option value="">— none —</option><option value="advance">Advance</option></select>
      <input id="box" type="checkbox" /><input id="off" type="checkbox" checked />
      <input id="r1" type="radio" name="g" checked /><input id="r2" type="radio" name="g" />
    </div>`;
    // Set as React sets them: the properties, never the attributes.
    (document.getElementById("pick") as HTMLSelectElement).value = "advance";
    (document.getElementById("box") as HTMLInputElement).checked = true;
    (document.getElementById("off") as HTMLInputElement).checked = false;
    (document.getElementById("r2") as HTMLInputElement).checked = true;
    let clone: Element | null = null;
    domToBlob.mockImplementation(async (el, options) => {
      clone = cloneThroughHook(el, options.onCloneEachNode as (cloned: Node) => void);
      return new Blob(["x"], { type: "image/webp" });
    });
    await captureAppScreenshot();
    const options = clone!.querySelectorAll("option");
    expect(options[0].hasAttribute("selected")).toBe(false);
    expect(options[1].hasAttribute("selected")).toBe(true);
    expect(clone!.querySelector("#box")!.hasAttribute("checked")).toBe(true);
    expect(clone!.querySelector("#off")!.hasAttribute("checked")).toBe(false);
    expect(clone!.querySelector("#r1")!.hasAttribute("checked")).toBe(false);
    expect(clone!.querySelector("#r2")!.hasAttribute("checked")).toBe(true);
    expect(clone!.querySelector("[data-kit-capture-state]")).toBeNull();
    // The page keeps its state and loses its tags.
    expect(document.querySelector("[data-kit-capture-state]")).toBeNull();
    expect((document.getElementById("pick") as HTMLSelectElement).value).toBe("advance");
    expect((document.getElementById("r2") as HTMLInputElement).checked).toBe(true);
  });

  it("takes the tags off when the capture fails", async () => {
    document.body.innerHTML = '<div id="root"><select><option>A</option></select></div>';
    domToBlob.mockRejectedValue(new Error("canvas tainted"));
    await expect(captureAppScreenshot()).rejects.toThrow("canvas tainted");
    expect(document.querySelector("[data-kit-capture-state]")).toBeNull();
  });
});

describe("the capture filter", () => {
  const rect = (r: Partial<DOMRect>) =>
    ({ x: 0, y: 0, width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10, ...r }) as DOMRect;

  async function filter(): Promise<Filter> {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    await captureAppScreenshot();
    return passed().filter;
  }

  it("drops display:none subtrees but keeps <style> and <link>", async () => {
    const keep = await filter();
    const hidden = document.createElement("div");
    hidden.style.display = "none";
    document.body.append(hidden);
    expect(keep(hidden)).toBe(false);
    const style = document.createElement("style");
    document.body.append(style);
    vi.spyOn(style, "getBoundingClientRect").mockReturnValue(rect({ width: 0, height: 0 }));
    expect(keep(style)).toBe(true);
  });

  it("drops a box wholly below or right of the viewport, keeps one that overlaps it and a zero box", async () => {
    const keep = await filter();
    const el = document.createElement("div");
    document.body.append(el);
    const spy = vi.spyOn(el, "getBoundingClientRect");
    spy.mockReturnValue(rect({ top: window.innerHeight + 5, bottom: window.innerHeight + 50 }));
    expect(keep(el)).toBe(false);
    spy.mockReturnValue(rect({ left: window.innerWidth, right: window.innerWidth + 10 }));
    expect(keep(el)).toBe(false);
    spy.mockReturnValue(rect({ top: -40, bottom: 20 }));
    expect(keep(el)).toBe(true);
    // `display: contents` reports 0×0 while its children paint.
    spy.mockReturnValue(rect({ top: -900, bottom: -900, width: 0, height: 0 }));
    expect(keep(el)).toBe(true);
    expect(keep(document.createTextNode("text"))).toBe(true);
  });

  // 0.65.2 (keksdose: scrolled to a warning, the screenshot showed the top of the page with an
  // empty photo frame): dropping what was scrolled past pulled everything after it up.
  it("EMPTIES a box scrolled past above or left — keeps it, drops its content — so what follows keeps its place", async () => {
    const keep = await filter();
    document.body.insertAdjacentHTML(
      "beforeend",
      '<section id="past"><p id="inside">row</p>text</section><section id="left"><p id="l">x</p></section>',
    );
    const past = document.getElementById("past")!;
    vi.spyOn(past, "getBoundingClientRect").mockReturnValue(rect({ top: -400, bottom: -1, height: 399 }));
    expect(keep(past)).toBe(true);
    expect(keep(document.getElementById("inside")!)).toBe(false);
    expect(keep(past.lastChild!)).toBe(false); // its text too
    const left = document.getElementById("left")!;
    vi.spyOn(left, "getBoundingClientRect").mockReturnValue(rect({ left: -400, right: 0, width: 400 }));
    expect(keep(left)).toBe(true);
    expect(keep(document.getElementById("l")!)).toBe(false);
  });

  it("does not empty a box sized by its content: inline, table parts", async () => {
    const keep = await filter();
    for (const display of ["inline", "table-row", "table"]) {
      const el = document.createElement("div");
      el.style.display = display;
      el.innerHTML = "<b>kept</b>";
      document.body.append(el);
      vi.spyOn(el, "getBoundingClientRect").mockReturnValue(rect({ top: -40, bottom: -1 }));
      expect(keep(el)).toBe(true);
      expect(keep(el.firstChild!)).toBe(true);
    }
  });
});

describe("the scroll in the picture (0.65.2)", () => {
  const rect = (r: Partial<DOMRect>) =>
    ({ x: 0, y: 0, width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10, ...r }) as DOMRect;

  async function capture() {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    await captureAppScreenshot();
    return passed() as ReturnType<typeof passed> & {
      features?: Record<string, boolean>;
      width?: number;
      height?: number;
      onCloneNode?: (cloned: Node) => void;
      onCloneEachNode: (cloned: Node) => void;
      onCreateForeignObjectSvg?: (svg: SVGSVGElement) => void;
    };
  }

  it("shifts every scroller's content by its scroll, and draws no scrollbar", async () => {
    const options = await capture();
    expect(options.features).toMatchObject({ restoreScrollPosition: true });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    options.onCreateForeignObjectSvg!(svg);
    expect(svg.querySelector("style")!.textContent).toContain("scrollbar-width:none");
  });

  it("leaves a root inside the viewport as it is", async () => {
    vi.spyOn(document.getElementById("root")!, "getBoundingClientRect").mockReturnValue(
      rect({ width: 400, height: 700, right: 400, bottom: 700 }),
    );
    const options = await capture();
    expect(options.width).toBeUndefined();
    expect(options.onCloneNode).toBeUndefined();
  });

  it("cuts a root scrolled with the document to the part on screen", async () => {
    const root = document.getElementById("root")!;
    root.className = "app";
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue(
      rect({ top: -300, bottom: 1700, height: 2000, width: window.innerWidth, right: window.innerWidth }),
    );
    const options = await capture();
    expect(options.width).toBe(window.innerWidth);
    expect(options.height).toBe(window.innerHeight);
    const clone = root.cloneNode(true) as HTMLElement;
    clone.style.setProperty("height", `${window.innerHeight}px`, "important");
    options.onCloneNode!(clone);
    // A plain frame of the picture's size that clips …
    expect(clone.className).toBe("");
    expect(clone.style.overflow).toBe("hidden");
    expect(clone.style.height).toBe(`${window.innerHeight}px`);
    // … around the page at its full size, moved up by the scroll.
    const page = clone.firstElementChild as HTMLElement;
    expect(clone.children).toHaveLength(1);
    expect(page.className).toBe("app");
    expect(page.id).toBe("");
    expect(page.style.height).toBe("2000px");
    expect(page.style.marginTop).toBe("-300px");
    expect(page.textContent).toBe("App");
  });

  // 0.66.3, keksdose live #540/#546/#547: three reports from receipt pages on a phone came
  // back blank, the bottom nav alone. The kit's own tokens.css pins `html, body, #root` to
  // `height: 100%`, so on a phone #root is ONE SCREEN high and the page overflows it; the
  // crop measured #root's box alone. Scrolled past a screen, that box lay wholly above the
  // viewport, the crop gave up, and the picture was the page's top — every box of which the
  // filter had emptied as scrolled past.
  /** #root as the kit lays it out on a phone: a screen high, the page overflowing it. */
  function screenHighRoot(top: number, pageHeight: number) {
    const root = document.getElementById("root")!;
    const h = window.innerHeight;
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue(
      rect({ top, bottom: top + h, height: h, width: window.innerWidth, right: window.innerWidth }),
    );
    Object.defineProperty(root, "scrollHeight", { configurable: true, value: pageHeight });
    Object.defineProperty(root, "scrollWidth", { configurable: true, value: window.innerWidth });
    return root;
  }

  it("cuts the page that overflows a screen-high #root, scrolled past a whole screen (live #540)", async () => {
    const root = screenHighRoot(-1200, 2400);
    const options = await capture();
    expect(options.width).toBe(window.innerWidth);
    expect(options.height).toBe(window.innerHeight);
    const clone = root.cloneNode(true) as HTMLElement;
    options.onCloneNode!(clone);
    const page = clone.firstElementChild as HTMLElement;
    // #root keeps its own size — what overflows it is drawn as on the page and clipped by
    // the frame — and moves up by the scroll.
    expect(page.style.height).toBe(`${window.innerHeight}px`);
    expect(page.style.marginTop).toBe("-1200px");
  });

  it("draws the whole screen when that #root is scrolled less than a screen", async () => {
    // Its box still reaches into the viewport, but only by innerHeight − 300: the picture
    // was that short, the rest of the screen missing.
    screenHighRoot(-300, 2400);
    const options = await capture();
    expect(options.height).toBe(window.innerHeight);
  });

  it("leaves that #root at the top of the page as it is", async () => {
    screenHighRoot(0, 2400);
    const options = await capture();
    expect(options.onCloneNode).toBeUndefined();
  });

  it("keeps a sticky box where the scroll pushed it, and leaves the page untagged", async () => {
    document.body.innerHTML =
      '<div id="root"><table><thead id="head" style="position: sticky; top: 0px"></thead></table></div>';
    const head = document.getElementById("head")!;
    // Stuck at 48 px; unstuck (position: static for the read) it would sit at -152 px.
    vi.spyOn(head, "getBoundingClientRect").mockImplementation(() =>
      head.style.position === "static" ? rect({ top: -152, bottom: -124 }) : rect({ top: 48, bottom: 76 }),
    );
    let clone: HTMLElement | null = null;
    domToBlob.mockImplementation(async (_el, options) => {
      expect((options.filter as Filter)(head)).toBe(true);
      clone = head.cloneNode(false) as HTMLElement;
      (options.onCloneEachNode as (cloned: Node) => void)(clone);
      return new Blob(["x"], { type: "image/webp" });
    });
    await captureAppScreenshot();
    expect(clone!.style.position).toBe("relative");
    expect(clone!.style.top).toBe("200px");
    expect(clone!.hasAttribute("data-kit-capture-stuck")).toBe(false);
    // The page: its own position back, no tag.
    expect(head.style.position).toBe("sticky");
    expect(head.hasAttribute("data-kit-capture-stuck")).toBe(false);
  });

  it("lets a cloned table size to the rows it has", async () => {
    const options = await capture();
    for (const tag of ["table", "tbody", "tr", "td"]) {
      const el = document.createElement(tag);
      el.style.height = "1160px";
      options.onCloneEachNode(el);
      expect(el.style.height).toBe("");
    }
    const div = document.createElement("div");
    div.style.height = "40px";
    options.onCloneEachNode(div);
    expect(div.style.height).toBe("40px");
  });
});

// Refactor audit 2026-11-22, DUP-9: on a phone `innerWidth` is the LAYOUT viewport, which
// grows when anything sticks out (keksdose run 72, live #381: 430 on a 406 px screen). The
// crop and the filter measured against it kept a strip the reader never saw.
describe("a page wider than the phone's screen (DUP-9)", () => {
  const rect = (r: Partial<DOMRect>) =>
    ({ x: 0, y: 0, width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10, ...r }) as DOMRect;

  beforeEach(() => {
    vi.stubGlobal("innerWidth", 430);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(406);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function capture() {
    domToBlob.mockResolvedValue(new Blob(["x"], { type: "image/webp" }));
    await captureAppScreenshot();
    return passed() as ReturnType<typeof passed> & { width?: number; height?: number };
  }

  it("cuts the picture to the screen's width, not the layout viewport's", async () => {
    vi.spyOn(document.getElementById("root")!, "getBoundingClientRect").mockReturnValue(
      rect({ width: 430, right: 430, height: 700, bottom: 700 }),
    );
    const options = await capture();
    expect(options.width).toBe(406);
    expect(options.height).toBe(700);
  });

  it("drops a box in the strip past the screen's edge", async () => {
    const keep = (await capture()).filter;
    const el = document.createElement("div");
    document.body.append(el);
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue(rect({ left: 410, right: 430, width: 20 }));
    expect(keep(el)).toBe(false);
  });
});

describe("without the optional peer", () => {
  it("rejects, naming the package to install", async () => {
    vi.resetModules();
    vi.doMock("modern-screenshot", () => {
      throw new Error("Cannot find package 'modern-screenshot'");
    });
    const fresh = await import("../feedback-capture");
    await expect(fresh.captureAppScreenshot()).rejects.toThrow(/optional peer `modern-screenshot`/);
    vi.doUnmock("modern-screenshot");
  });
});

describe("no module imports modern-screenshot statically", () => {
  // As optional-peer-imports.test.tsx does for sonner: the barrel re-exports the capture,
  // so a static import would make every app that imports a Button install the peer.
  const SOURCES = import.meta.glob<string>("../../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
  const STATIC = /^\s*import\s[^;]*?["']modern-screenshot["']/m;

  it("finds none, and the sweep can see one", () => {
    const offenders = Object.entries(SOURCES)
      .filter(([path]) => !path.includes("__tests__"))
      .filter(([, src]) => STATIC.test(src))
      .map(([path]) => path.split("/").pop());
    expect(offenders).toEqual([]);
    expect(STATIC.test(`import { domToBlob } from "modern-screenshot";\n`)).toBe(true);
    expect(STATIC.test(`const { domToBlob } = await import("modern-screenshot");\n`)).toBe(false);
    expect(Object.keys(SOURCES).some((path) => path.endsWith("feedback-capture.ts"))).toBe(true);
  });
});
