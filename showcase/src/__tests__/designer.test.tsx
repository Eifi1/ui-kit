import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { contrast, DEFAULT_PRESET, deriveChartRamp, derivePalette } from "@eifi1/ui-kit";
import {
  DESIGN_VARIABLES,
  KIT_DESIGN,
  LOOKS,
  PILL,
  decodeDesign,
  designChecks,
  designPalette,
  designVariables,
  encodeDesign,
  lookOf,
  mailBrand,
  normaliseDesign,
  withLook,
  type Design,
} from "../designer/design";
import { appCss, mailBrandPy, paletteStoreTs } from "../designer/exports";
import DesignFrame, { paintDesign } from "../designer/frame";
import type { FrameState } from "../designer/protocol";

/**
 * The designer (sections/designer.tsx, designer/): a design is a plain object, it becomes the
 * three files docs/corporate-design.md describes, and the preview frame paints it on its
 * root the way an app does.
 */

const DOC = readFileSync(join(process.cwd(), "docs/corporate-design.md"), "utf8");

const design = (patch: Partial<Design>): Design => normaliseDesign({ ...KIT_DESIGN, ...patch });

describe("a design", () => {
  it("is the kit's look until a lever moves: no variable, nothing to paste", () => {
    expect(designVariables(KIT_DESIGN)).toEqual({});
    expect(appCss(KIT_DESIGN)).toMatch(/Nothing to add/);
    expect(lookOf(KIT_DESIGN)).toBe("kit");
  });

  it("keeps what is valid from any value, and takes the kit's for the rest", () => {
    expect(normaliseDesign(null)).toEqual(KIT_DESIGN);
    expect(normaliseDesign("x")).toEqual(KIT_DESIGN);
    const d = normaliseDesign({
      brand: "red",
      radiusControl: 99,
      radiusSurface: -4,
      buttonWeight: 550,
      fontFamily: "Evil</style>",
      imprintUrl: "javascript:alert(1)",
      appUrl: "http://insecure.example.com",
      focusInk: "#ABCDEF",
    });
    expect(d.brand).toBe(KIT_DESIGN.brand);
    expect(d.radiusControl).toBe(24);
    expect(d.radiusSurface).toBe(0);
    expect(d.buttonWeight).toBe(KIT_DESIGN.buttonWeight);
    expect(d.fontFamily).toBe("");
    expect(d.imprintUrl).toBe("");
    expect(d.appUrl).toBe(KIT_DESIGN.appUrl);
    // A focus colour is taken as the picker writes it, lower case; an upper-case one is not a design's.
    expect(d.focusInk).toBeNull();
    expect(normaliseDesign({ radiusControl: PILL }).radiusControl).toBe(PILL);
  });

  it("travels in a link and comes back the same, any script in its name", () => {
    const d = design({
      name: "Zürich & Söhne 株式会社",
      brand: "#0b4f8a",
      caps: false,
      mailAddress: ["Musterstrasse 1"],
    });
    const encoded = encodeDesign(d);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeDesign(encoded)).toEqual(d);
    expect(decodeDesign("not a design")).toBeNull();
  });

  it("starts from a look without touching the colours, the name or the mail", () => {
    const mine = design({ name: "Muster AG", brand: "#0b4f8a", imprintUrl: "https://www.example.com/imprint" });
    const square = withLook(mine, "square");
    expect(lookOf(square)).toBe("square");
    expect(square).toMatchObject({
      name: "Muster AG",
      brand: "#0b4f8a",
      imprintUrl: "https://www.example.com/imprint",
    });
    expect(lookOf({ ...square, radiusSurface: 9 })).toBeNull();
  });
});

describe("every lever of docs/corporate-design.md", () => {
  /** The guide's variables, but the three corners that follow `--radius-surface` and the palette's own. */
  const FOLLOWERS = new Set(["--radius-box", "--radius-panel", "--radius-sheet", "--brand", "--brand-contrast"]);
  const documented = new Set(
    [...DOC.matchAll(/--[a-z][a-z-]*[a-z]/g)].map((m) => m[0]).filter((n) => !FOLLOWERS.has(n)),
  );

  it("is a variable the designer writes, and the designer writes no other", () => {
    expect([...documented].sort()).toEqual([...DESIGN_VARIABLES].sort());
  });

  it("is reached by some design", () => {
    const reached = new Set(
      [
        withLook(KIT_DESIGN, "square"),
        withLook(KIT_DESIGN, "soft"),
        design({ fontFamily: "Corporate Sans", focusInk: "#b45309" }),
      ].flatMap((d) => Object.keys(designVariables(d))),
    );
    expect([...reached].sort()).toEqual([...DESIGN_VARIABLES].sort());
  });
});

describe("the files", () => {
  it("palette-store.ts is the guide's recipe with the design's values", () => {
    const d = design({ brand: "#0b4f8a", surfaceTint: 0, name: "Muster AG" });
    const file = paletteStoreTs(d);
    for (const line of [
      'import type { PaletteAnchors, PalettePreset, ThemeMode, TokenSet } from "@eifi1/ui-kit";',
      "const { tokens } = derivePalette({ anchors, mode, surfaceTint: 0 });",
      "return { ...tokens, chart: DEFAULT_PRESET[mode].chart };",
      'light: corporateSet("light"),',
      "export const { applyPalette, useApplyPalette, useChartHex } = createFixedPalette(useTheme, { preset: corporate });",
    ]) {
      expect(DOC, line).toContain(line);
      expect(file, line).toContain(line);
    }
    expect(file).toContain('const anchors: PaletteAnchors = { brand: "#0b4f8a" };');
    expect(file).toContain('name: "Muster AG",');
  });

  it("paints what that file paints: the derived set, the kit's chart or the brand's where it passes", () => {
    for (const mode of ["light", "dark"] as const) {
      const d = design({ brand: "#0b4f8a", surfaceTint: 0.3 });
      const { tokens } = derivePalette({ anchors: { brand: "#0b4f8a" }, mode, surfaceTint: 0.3 });
      expect(designPalette(d, mode).tokens).toEqual({ ...tokens, chart: DEFAULT_PRESET[mode].chart });
      const ramp = deriveChartRamp("#0b4f8a", mode, [tokens.bgPage, tokens.bgSurface, tokens.bgSurface2]);
      expect(designPalette({ ...d, chart: "brand" }, mode).tokens.chart).toEqual(
        ramp.passes ? ramp.colors : DEFAULT_PRESET[mode].chart,
      );
    }
    expect(paletteStoreTs(design({ chart: "brand" }))).toContain(
      "return { ...tokens, chart: ramp.passes ? ramp.colors : DEFAULT_PRESET[mode].chart };",
    );
  });

  it("app.css holds the typeface, the theme's font and only the levers that moved, in rem", () => {
    const css = appCss(design({ fontFamily: "Corporate Sans", radiusControl: 0, controlY: 10, caps: false }));
    expect(css).toContain('font-family: "Corporate Sans";');
    expect(css).toContain('src: url("/fonts/corporate-sans.woff2") format("woff2");');
    expect(css).toContain('@theme {\n  --font-sans: "Corporate Sans", ui-sans-serif, system-ui, sans-serif;\n}');
    expect(css).toContain("  --radius-control: 0;");
    expect(css).toContain("  --spacing-control-y: 0.625rem;");
    expect(css).toContain("  --caps-case: none;");
    expect(css).not.toContain("--radius-surface");
    expect(css).not.toContain("--shadow-");
  });

  it("mail_brand.py is a MailBrand server-kit takes: its colours, font stack, corners and links", () => {
    const d = design({
      name: 'Ada\'s "Garden"',
      brand: "#0b4f8a",
      fontFamily: "Corporate Sans",
      radiusControl: PILL,
      mailAddress: ["Muster AG", "", " Musterstrasse 1 "],
      imprintUrl: "https://www.example.com/impressum",
      privacyUrl: "https://www.example.com/datenschutz",
      appUrl: "https://app.example.com",
    });
    const logo = { url: "data:image/png;base64,AAAA", width: 600, height: 150, name: "logo.png" };
    const brand = mailBrand(d, logo, "https://app.example.com/mail-logo.png");
    const light = designPalette(d, "light").tokens;
    expect(brand.colour).toBe(light.brand.toLowerCase());
    expect(contrast(brand.colour, brand.on_colour)).toBeGreaterThanOrEqual(4.5);
    // server-kit's own rules: a font stack of names and commas, corners 0 to 24, a logo at most 536 wide.
    expect(brand.font).toMatch(/^[A-Za-z0-9 ,'"-]{1,200}$/);
    expect(brand.button_radius).toBe(24);
    expect(brand.logo).toEqual({ url: "https://app.example.com/mail-logo.png", width: 160, height: 40 });
    expect(brand.address).toEqual(["Muster AG", "Musterstrasse 1"]);
    expect(Object.keys(brand.links)).toEqual(["de", "en"]);
    const py = mailBrandPy(d, logo);
    expect(py).toContain('name="Ada\'s \\"Garden\\"",');
    expect(py).toContain('logo=MailLogo("https://app.example.com/mail-logo.png", 160, 40),');
    expect(py).toContain('address=["Muster AG", "Musterstrasse 1"],');
    expect(py).toContain(
      '"de": [MailLink("Impressum", "https://www.example.com/impressum"), MailLink("Datenschutz", "https://www.example.com/datenschutz")],',
    );
    expect(py).toContain("use_mail_brand(MAIL_BRAND)");
    expect(mailBrandPy(KIT_DESIGN, null)).not.toMatch(/logo=|address=|links=/);
  });
});

describe("the checks", () => {
  it("pass for the kit's look, in both themes", () => {
    const failing = designChecks(KIT_DESIGN).filter((c) => c.status === "fail");
    expect(failing).toEqual([]);
    expect(designChecks(KIT_DESIGN).map((c) => c.id)).toEqual(
      expect.arrayContaining(["palette-light", "palette-dark", "focus", "mail"]),
    );
  });

  it("fail a focus colour that vanishes on the page", () => {
    const focus = designChecks(design({ focusInk: "#fefefe" })).find((c) => c.id === "focus")!;
    expect(focus.status).toBe("fail");
    expect(focus.detail.some((line) => line.startsWith("light, on the page"))).toBe(true);
  });
});

describe("the preview frame", () => {
  const state = (patch: Partial<FrameState> = {}): FrameState => ({
    design: withLook(design({ name: "Muster AG", brand: "#0b4f8a" }), "square"),
    logo: null,
    mode: "dark",
    contrast: "more",
    textSize: "large",
    screen: "app",
    ...patch,
  });
  const root = document.documentElement;
  afterEach(() => {
    root.className = "";
    root.removeAttribute("style");
    root.removeAttribute("data-contrast");
    root.removeAttribute("data-text-size");
  });

  it("paints the theme, the contrast, the size, the palette and the levers on the root", () => {
    const s = state();
    paintDesign(s);
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.getAttribute("data-contrast")).toBe("more");
    expect(root.getAttribute("data-text-size")).toBe("large");
    expect(root.style.getPropertyValue("--brand")).toBe(designPalette(s.design, "dark").tokens.brand);
    expect(root.style.getPropertyValue("--radius-control")).toBe("0");
    expect(root.style.getPropertyValue("--shadow-raised")).toBe("none");
    // Back to the kit's look: every lever it had set is gone again.
    paintDesign(state({ design: KIT_DESIGN, mode: "light", contrast: "standard" }));
    expect(root.classList.contains("dark")).toBe(false);
    for (const name of DESIGN_VARIABLES) expect(root.style.getPropertyValue(name), name).toBe("");
  });

  it("draws the sample app from the page's message, and from no one else's", async () => {
    render(
      <MemoryRouter>
        <DesignFrame />
      </MemoryRouter>,
    );
    const send = (data: unknown, origin = window.location.origin) =>
      act(() => {
        window.dispatchEvent(new MessageEvent("message", { data, origin, source: window }));
      });
    await send(
      { type: "design-state", state: state({ design: { ...state().design, name: "Elsewhere" } }) },
      "https://evil.example",
    );
    expect(screen.queryByText("Elsewhere")).toBeNull();
    await send({ type: "design-state", state: state() });
    expect(await screen.findByRole("heading", { name: "Invoices" })).toBeTruthy();
    expect(screen.getAllByText("Muster AG").length).toBeGreaterThan(0);
    await send({ type: "design-state", state: state({ screen: "sign-in" }) });
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeTruthy();
  });
});

describe("the looks", () => {
  it("each sets every lever of a look", () => {
    for (const { look } of Object.values(LOOKS)) {
      expect(Object.keys(look).sort()).toEqual(Object.keys(LOOKS.kit.look).sort());
    }
  });
});
