import {
  contrast,
  DEFAULT_PRESET,
  deriveChartRamp,
  derivePalette,
  parseHex,
  toHex,
  type ChartRampReport,
  type ContrastCheck,
  type DerivedPalette,
  type ThemeMode,
  type TokenSet,
} from "@eifi1/ui-kit";
import type { ApiMailBrand } from "../server-kit/api";

/**
 * A corporate design as the designer holds it (docs/corporate-design.md): every lever an app
 * has, in one plain object that a link can carry, and the three files it becomes — the
 * palette store, the stylesheet's variables and server-kit's `MailBrand`.
 *
 * The logo and a typeface file are not in it: they are files, they stay in the browser
 * (designer.tsx), and a link carries the rest.
 */

export type ShadowSet = "kit" | "flat" | "soft";
export type ChartSource = "kit" | "brand";
export type FontFallback = "system" | "arial" | "georgia";

export interface Design {
  /** The company or product: the top bar, the sign-in page, the mail's `alt` and heading. */
  name: string;
  /** The brand colour, `#rrggbb`. */
  brand: string;
  /** How warm the page is, 0 (neutral grey) to 1: `derivePalette`'s `surfaceTint`. */
  surfaceTint: number;
  /** The chart series: the kit's, tuned for colour-blind readers, or the brand's hues. */
  chart: ChartSource;
  /** A typeface's family name, first in the stack; "" for none. */
  fontFamily: string;
  /** What follows it, and the stack alone without one. */
  fontFallback: FontFallback;
  /** Corners in CSS pixels; `PILL` makes a control round. */
  radiusControl: number;
  radiusPopover: number;
  radiusSurface: number;
  shadows: ShadowSet;
  /** A medium button's and a field's padding, in CSS pixels at Normal text size. */
  controlX: number;
  controlY: number;
  buttonWeight: number;
  buttonUppercase: boolean;
  /** A button's letter spacing, in em. */
  buttonTracking: number;
  /** Labels, table heads and badges in capitals. */
  caps: boolean;
  /** The focus frame's colour, `#rrggbb`; null is the brand. */
  focusInk: string | null;
  /** The mail's footer and logo (server-kit's `MailBrand`). */
  mailAddress: string[];
  imprintUrl: string;
  privacyUrl: string;
  /** Where the app serves its files, for the mail logo's https URL. */
  appUrl: string;
  /** The logo's height in a mail, in CSS pixels. */
  mailLogoHeight: number;
}

/** A control's corner when it is a pill: Tailwind's `rounded-full`. */
export const PILL = 9999;

export const BUTTON_WEIGHTS: readonly number[] = [400, 500, 600, 700];

export const KIT_DESIGN: Design = {
  name: "Example",
  brand: DEFAULT_PRESET.light.brand.toLowerCase(),
  surfaceTint: 0.55,
  chart: "kit",
  fontFamily: "",
  fontFallback: "system",
  radiusControl: 6,
  radiusPopover: 6,
  radiusSurface: 8,
  shadows: "kit",
  controlX: 12,
  controlY: 8,
  buttonWeight: 500,
  buttonUppercase: false,
  buttonTracking: 0,
  caps: true,
  focusInk: null,
  mailAddress: [],
  imprintUrl: "",
  privacyUrl: "",
  appUrl: "https://app.example.com",
  mailLogoHeight: 40,
};

/** The fields a look sets — the starting points leave the colours, the name and the mail alone. */
type Look = Pick<
  Design,
  | "radiusControl"
  | "radiusPopover"
  | "radiusSurface"
  | "shadows"
  | "controlX"
  | "controlY"
  | "buttonWeight"
  | "buttonUppercase"
  | "buttonTracking"
  | "caps"
>;

const KIT_LOOK: Look = {
  radiusControl: KIT_DESIGN.radiusControl,
  radiusPopover: KIT_DESIGN.radiusPopover,
  radiusSurface: KIT_DESIGN.radiusSurface,
  shadows: KIT_DESIGN.shadows,
  controlX: KIT_DESIGN.controlX,
  controlY: KIT_DESIGN.controlY,
  buttonWeight: KIT_DESIGN.buttonWeight,
  buttonUppercase: KIT_DESIGN.buttonUppercase,
  buttonTracking: KIT_DESIGN.buttonTracking,
  caps: KIT_DESIGN.caps,
};

export const LOOKS = {
  kit: { label: "Kit default", look: KIT_LOOK },
  square: {
    label: "Square and flat",
    look: {
      radiusControl: 0,
      radiusPopover: 0,
      radiusSurface: 2,
      shadows: "flat",
      controlX: 12,
      controlY: 10,
      buttonWeight: 600,
      buttonUppercase: true,
      buttonTracking: 0.06,
      caps: false,
    },
  },
  soft: {
    label: "Soft",
    look: {
      radiusControl: PILL,
      radiusPopover: 12,
      radiusSurface: 16,
      shadows: "soft",
      controlX: 16,
      controlY: 8,
      buttonWeight: 500,
      buttonUppercase: false,
      buttonTracking: 0,
      caps: true,
    },
  },
} as const satisfies Record<string, { label: string; look: Look }>;

export type LookId = keyof typeof LOOKS;

export function withLook(design: Design, id: LookId): Design {
  return { ...design, ...LOOKS[id].look };
}

/** Which look a design wears, or null once a lever has moved off all of them. */
export function lookOf(design: Design): LookId | null {
  for (const id of Object.keys(LOOKS) as LookId[]) {
    const look: Look = LOOKS[id].look;
    if ((Object.keys(look) as (keyof Look)[]).every((key) => design[key] === look[key])) return id;
  }
  return null;
}

/* ── Reading a design from a link or storage ─────────────────────────────── */

const HEX = /^#[0-9a-f]{6}$/;
/** server-kit's font stack (`_FONT_STACK`) allows letters, digits, spaces, commas, quotes and hyphens. */
const FAMILY = /^[A-Za-z0-9 -]{0,60}$/;
const URL_OK = /^https?:\/\/[^\s"'<>]+$/;

export function normaliseHex(value: string): string | null {
  const rgb = parseHex(value);
  return rgb ? toHex(rgb).toLowerCase() : null;
}

const num = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;
const text = (value: unknown, max: number, fallback: string) =>
  typeof value === "string" ? value.slice(0, max) : fallback;

/** Any value to a design: what is valid is kept, everything else is the kit's. */
export function normaliseDesign(raw: unknown): Design {
  const r = (raw !== null && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = KIT_DESIGN;
  const brand = typeof r.brand === "string" && HEX.test(r.brand) ? r.brand : d.brand;
  const focusInk = typeof r.focusInk === "string" && HEX.test(r.focusInk) ? r.focusInk : null;
  const family = typeof r.fontFamily === "string" && FAMILY.test(r.fontFamily) ? r.fontFamily.trim() : "";
  const url = (value: unknown) => (typeof value === "string" && URL_OK.test(value) ? value : "");
  return {
    name: text(r.name, 60, d.name).trim() || d.name,
    brand,
    surfaceTint: num(r.surfaceTint, 0, 1, d.surfaceTint),
    chart: oneOf(r.chart, ["kit", "brand"], d.chart),
    fontFamily: family,
    fontFallback: oneOf(r.fontFallback, ["system", "arial", "georgia"], d.fontFallback),
    radiusControl: r.radiusControl === PILL ? PILL : num(r.radiusControl, 0, 24, d.radiusControl),
    radiusPopover: num(r.radiusPopover, 0, 16, d.radiusPopover),
    radiusSurface: num(r.radiusSurface, 0, 24, d.radiusSurface),
    shadows: oneOf(r.shadows, ["kit", "flat", "soft"], d.shadows),
    controlX: num(r.controlX, 8, 20, d.controlX),
    controlY: num(r.controlY, 4, 14, d.controlY),
    buttonWeight: BUTTON_WEIGHTS.includes(r.buttonWeight as number) ? (r.buttonWeight as number) : d.buttonWeight,
    buttonUppercase: typeof r.buttonUppercase === "boolean" ? r.buttonUppercase : d.buttonUppercase,
    buttonTracking: num(r.buttonTracking, 0, 0.12, d.buttonTracking),
    caps: typeof r.caps === "boolean" ? r.caps : d.caps,
    focusInk,
    mailAddress: Array.isArray(r.mailAddress)
      ? r.mailAddress
          .filter((line): line is string => typeof line === "string")
          .map((line) => line.slice(0, 120))
          .slice(0, 6)
      : d.mailAddress,
    imprintUrl: url(r.imprintUrl),
    privacyUrl: url(r.privacyUrl),
    appUrl: typeof r.appUrl === "string" && /^https:\/\/[^\s"'<>/]+$/.test(r.appUrl) ? r.appUrl : d.appUrl,
    mailLogoHeight: num(r.mailLogoHeight, 24, 64, d.mailLogoHeight),
  };
}

/** A design as a link's `d=`: base64url of its JSON. */
export function encodeDesign(design: Design): string {
  const bytes = new TextEncoder().encode(JSON.stringify(design));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A link's `d=` back to a design, or null when it is not one. */
export function decodeDesign(encoded: string): Design | null {
  try {
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return normaliseDesign(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

/* ── Colours ─────────────────────────────────────────────────────────────── */

export interface DesignPalette {
  derived: DerivedPalette;
  ramp: ChartRampReport;
  /** What `createFixedPalette` paints: the derived set with its chart series. */
  tokens: TokenSet;
}

/** The palette store's `corporateSet(mode)`, as the exported file runs it. */
export function designPalette(design: Design, mode: ThemeMode): DesignPalette {
  const derived = derivePalette({ anchors: { brand: design.brand }, mode, surfaceTint: design.surfaceTint });
  const { tokens } = derived;
  const ramp = deriveChartRamp(design.brand, mode, [tokens.bgPage, tokens.bgSurface, tokens.bgSurface2]);
  const chart = design.chart === "brand" && ramp.passes ? ramp.colors : DEFAULT_PRESET[mode].chart;
  return { derived, ramp, tokens: { ...tokens, chart } };
}

/* ── The stylesheet's variables ──────────────────────────────────────────── */

const FALLBACKS: Record<FontFallback, string> = {
  system: "ui-sans-serif, system-ui, sans-serif",
  arial: "Arial, Helvetica, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
};

/** The page's font stack, or null for the kit's. */
export function fontStack(design: Design): string | null {
  if (!design.fontFamily && design.fontFallback === "system") return null;
  const family = design.fontFamily ? `"${design.fontFamily}", ` : "";
  return family + FALLBACKS[design.fontFallback];
}

const SHADOWS: Record<Exclude<ShadowSet, "kit">, Record<string, string>> = {
  flat: {
    "--shadow-raised": "none",
    "--shadow-float": "none",
    "--shadow-overlay": "none",
    "--shadow-dialog": "none",
    "--shadow-panel": "none",
  },
  soft: {
    "--shadow-raised": "0 2px 8px 0 rgb(0 0 0 / 0.08)",
    "--shadow-float": "0 4px 14px 0 rgb(0 0 0 / 0.1)",
    "--shadow-overlay": "0 10px 30px -6px rgb(0 0 0 / 0.16)",
    "--shadow-dialog": "0 20px 40px -10px rgb(0 0 0 / 0.2)",
    "--shadow-panel": "0 28px 60px -12px rgb(0 0 0 / 0.28)",
  },
};

/** Every variable the designer can write: the levers of docs/corporate-design.md. */
export const DESIGN_VARIABLES = [
  "--font-sans",
  "--radius-control",
  "--radius-popover",
  "--radius-surface",
  "--shadow-raised",
  "--shadow-float",
  "--shadow-overlay",
  "--shadow-dialog",
  "--shadow-panel",
  "--spacing-control-x",
  "--spacing-control-y",
  "--font-weight-button",
  "--button-case",
  "--button-tracking",
  "--caps-case",
  "--tracking-caps",
  "--tracking-caps-wide",
  "--focus-ink",
] as const;

/** Pixels as the kit writes a length: rem, so Large and Extra large scale it. */
const rem = (px: number) => (px === 0 ? "0" : `${+(px / 16).toFixed(4)}rem`);

/**
 * The variables a design sets, only those that differ from the kit's: an app that sets
 * nothing looks as the kit does, and its stylesheet holds only its own decisions.
 */
export function designVariables(design: Design): Record<string, string> {
  const k = KIT_DESIGN;
  const vars: Record<string, string> = {};
  const font = fontStack(design);
  if (font) vars["--font-sans"] = font;
  if (design.radiusControl !== k.radiusControl) {
    vars["--radius-control"] = design.radiusControl === PILL ? "9999px" : rem(design.radiusControl);
  }
  if (design.radiusPopover !== k.radiusPopover) vars["--radius-popover"] = rem(design.radiusPopover);
  if (design.radiusSurface !== k.radiusSurface) vars["--radius-surface"] = rem(design.radiusSurface);
  if (design.shadows !== "kit") Object.assign(vars, SHADOWS[design.shadows]);
  if (design.controlX !== k.controlX) vars["--spacing-control-x"] = rem(design.controlX);
  if (design.controlY !== k.controlY) vars["--spacing-control-y"] = rem(design.controlY);
  if (design.buttonWeight !== k.buttonWeight) vars["--font-weight-button"] = String(design.buttonWeight);
  if (design.buttonUppercase) vars["--button-case"] = "uppercase";
  if (design.buttonTracking !== 0) vars["--button-tracking"] = `${design.buttonTracking}em`;
  if (!design.caps) {
    vars["--caps-case"] = "none";
    vars["--tracking-caps"] = "normal";
    vars["--tracking-caps-wide"] = "normal";
  }
  if (design.focusInk) vars["--focus-ink"] = design.focusInk;
  return vars;
}

/* ── The mail ────────────────────────────────────────────────────────────── */

const MAIL_FALLBACK: Record<FontFallback, string> = {
  system: "Arial, Helvetica, sans-serif",
  arial: "Arial, Helvetica, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
};

/** A mail client has only the reader's fonts: the family first, a common one after it. */
export function mailFont(design: Design): string {
  return (design.fontFamily ? `'${design.fontFamily}', ` : "") + MAIL_FALLBACK[design.fontFallback];
}

export interface LogoFile {
  /** A `data:` URL, read in the browser. */
  url: string;
  width: number;
  height: number;
  name: string;
}

/** The logo's size in a mail: `mailLogoHeight` high, at most 536 wide (server-kit's card). */
export function mailLogoSize(
  design: Design,
  logo: Pick<LogoFile, "width" | "height">,
): { width: number; height: number } {
  let height = design.mailLogoHeight;
  let width = Math.round((logo.width * height) / Math.max(1, logo.height));
  if (width > 536) {
    height = Math.max(1, Math.round((height * 536) / width));
    width = 536;
  }
  return { width: Math.max(1, width), height };
}

const LINK_LABELS = {
  de: { imprint: "Impressum", privacy: "Datenschutz" },
  en: { imprint: "Imprint", privacy: "Privacy" },
} as const;

/** The design as server-kit's `MailBrand` fields. `logoUrl` is the preview's own image, or
 *  the URL the app serves it at. */
export function mailBrand(design: Design, logo: LogoFile | null, logoUrl?: string): ApiMailBrand {
  const light = designPalette(design, "light").tokens;
  const links: ApiMailBrand["links"] = {};
  for (const lang of ["de", "en"] as const) {
    const row = [];
    if (design.imprintUrl) row.push({ label: LINK_LABELS[lang].imprint, url: design.imprintUrl });
    if (design.privacyUrl) row.push({ label: LINK_LABELS[lang].privacy, url: design.privacyUrl });
    if (row.length) links[lang] = row;
  }
  return {
    name: design.name,
    colour: normaliseHex(light.brand) ?? design.brand,
    on_colour: normaliseHex(light.brandContrast) ?? "#ffffff",
    logo: logo ? { url: logoUrl ?? logo.url, ...mailLogoSize(design, logo) } : null,
    font: mailFont(design),
    button_radius: Math.min(24, Math.max(0, Math.round(design.radiusControl))),
    address: design.mailAddress.map((line) => line.trim()).filter(Boolean),
    links,
  };
}

/* ── The checks ──────────────────────────────────────────────────────────── */

export interface DesignCheck {
  id: string;
  /** `warn` and `note` are shown but fail nothing: the design still works. */
  status: "pass" | "fail" | "warn" | "note";
  title: string;
  detail: string[];
}

const ratio = (r: number) => `${r.toFixed(2)}:1`;
const describeFailure = (c: ContrastCheck) => `${c.pair}: ${ratio(c.ratio)}, needs ${c.required}:1`;

/** What the designer measures, in both themes: the palette, the focus frame, the mail button, the chart. */
export function designChecks(design: Design): DesignCheck[] {
  const light = designPalette(design, "light");
  const dark = designPalette(design, "dark");
  const checks: DesignCheck[] = [];
  for (const [mode, p] of [
    ["light", light],
    ["dark", dark],
  ] as const) {
    const { audit, warnings } = p.derived;
    checks.push({
      id: `palette-${mode}`,
      status: audit.passes ? "pass" : "fail",
      title: `Every colour pair in ${mode}, at Standard and More contrast`,
      detail: audit.passes ? [`${audit.checks.length} pairs measured`] : audit.failures.map(describeFailure),
    });
    if (warnings.length) {
      checks.push({
        id: `warnings-${mode}`,
        status: "note",
        title: `What the ${mode} palette gave up`,
        detail: warnings,
      });
    }
  }
  const focus: string[] = [];
  let focusOk = true;
  for (const [mode, p] of [
    ["light", light],
    ["dark", dark],
  ] as const) {
    const ink = design.focusInk ?? p.tokens.brand;
    for (const [where, ground] of [
      ["page", p.tokens.bgPage],
      ["card", p.tokens.bgSurface],
    ] as const) {
      const r = contrast(ink, ground);
      if (r < 3) focusOk = false;
      focus.push(`${mode}, on the ${where}: ${ratio(r)}`);
    }
  }
  checks.push({
    id: "focus",
    status: focusOk ? "pass" : "fail",
    title: "The focus frame stands 3:1 against the page and the card",
    detail: focus,
  });
  const mail = mailBrand(design, null);
  const label = contrast(mail.colour, mail.on_colour);
  checks.push({
    id: "mail",
    status: label >= 4.5 ? "pass" : "fail",
    title: "The mail button's label reads on the brand colour (server-kit refuses under 4.5:1)",
    detail: [`${mail.on_colour} on ${mail.colour}: ${ratio(label)}`],
  });
  if (design.chart === "brand") {
    const passes = light.ramp.passes && dark.ramp.passes;
    checks.push({
      id: "chart",
      status: passes ? "pass" : "warn",
      title: passes
        ? "The brand's chart series can be told apart, colour-blind too"
        : "The brand's chart series cannot all be told apart: the kit's are used",
      detail: [light, dark].flatMap((p, i) =>
        p.ramp.passes
          ? []
          : [
              `${i ? "dark" : "light"}: ${p.ramp.collisions.length} pairs too close, ${p.ramp.lowContrast.length} series too faint`,
            ],
      ),
    });
  }
  return checks;
}
