import { designVariables, fontStack, mailBrand, type Design, type LogoFile } from "./design";

/**
 * The three files a design becomes, as the app pastes them (docs/corporate-design.md):
 * the palette store, the stylesheet's rule and server-kit's `MailBrand`. Each is the guide's
 * recipe with the design's values in it, and designer.test.ts holds them to it.
 */

const ts = (value: string) => JSON.stringify(value);
/** A Python string literal: JSON's escapes are Python's. */
const py = (value: string) => JSON.stringify(value);

/** `palette-store.ts`: the company's colours, painted by `createFixedPalette`. */
export function paletteStoreTs(design: Design): string {
  const brandRamp = design.chart === "brand";
  const imports = ["createFixedPalette", "DEFAULT_PRESET", ...(brandRamp ? ["deriveChartRamp"] : []), "derivePalette"];
  const body = brandRamp
    ? [
        `  const { tokens } = derivePalette({ anchors, mode, surfaceTint: ${design.surfaceTint} });`,
        "  // The chart series in the brand's hues, where a colour-blind reader can still tell them",
        "  // apart; the kit's where they cannot.",
        "  const ramp = deriveChartRamp(anchors.brand, mode, [tokens.bgPage, tokens.bgSurface, tokens.bgSurface2]);",
        "  return { ...tokens, chart: ramp.passes ? ramp.colors : DEFAULT_PRESET[mode].chart };",
      ]
    : [
        `  const { tokens } = derivePalette({ anchors, mode, surfaceTint: ${design.surfaceTint} });`,
        "  // The deriver leaves the chart series empty on purpose: keep the kit's, which are",
        "  // tuned for colour-blind readers.",
        "  return { ...tokens, chart: DEFAULT_PRESET[mode].chart };",
      ];
  return [
    "// palette-store.ts",
    `import { ${imports.join(", ")} } from "@eifi1/ui-kit";`,
    'import type { PaletteAnchors, PalettePreset, ThemeMode, TokenSet } from "@eifi1/ui-kit";',
    'import { useTheme } from "./theme-store";',
    "",
    `const anchors: PaletteAnchors = { brand: ${ts(design.brand)} };`,
    "",
    "function corporateSet(mode: ThemeMode): TokenSet {",
    ...body,
    "}",
    "",
    "export const corporate: PalettePreset = {",
    '  id: "corporate",',
    `  name: ${ts(design.name)},`,
    `  blurb: ${ts(`${design.name}'s colours`)},`,
    '  light: corporateSet("light"),',
    '  dark: corporateSet("dark"),',
    "};",
    "export const { applyPalette, useApplyPalette, useChartHex } = createFixedPalette(useTheme, { preset: corporate });",
    "",
  ].join("\n");
}

/** The file name a typeface is served under: its family in lower case, hyphenated. */
export function fontFileName(family: string): string {
  return `${family.trim().toLowerCase().replace(/\s+/g, "-")}.woff2`;
}

/** The app's stylesheet: what goes after `@import "@eifi1/ui-kit/tokens.css";`. */
export function appCss(design: Design): string {
  const vars = designVariables(design);
  const { "--font-sans": font, ...rest } = vars;
  const parts: string[] = [];
  if (design.fontFamily) {
    parts.push(
      [
        "/* Served by the app: the kit names no typeface. */",
        "@font-face {",
        `  font-family: ${ts(design.fontFamily)};`,
        `  src: url(${ts(`/fonts/${fontFileName(design.fontFamily)}`)}) format("woff2");`,
        "  font-display: swap;",
        "}",
      ].join("\n"),
    );
  }
  if (font) parts.push(`@theme {\n  --font-sans: ${fontStack(design)};\n}`);
  const lines = Object.entries(rest).map(([name, value]) => `  ${name}: ${value};`);
  if (lines.length) parts.push(`:root {\n${lines.join("\n")}\n}`);
  if (!parts.length) return "/* Nothing to add: this is the kit's own look. */\n";
  return `/* After @import "@eifi1/ui-kit/tokens.css"; in the app's stylesheet. */\n\n${parts.join("\n\n")}\n`;
}

/** `mail_brand.py`: server-kit's `MailBrand`, set once at startup. */
export function mailBrandPy(design: Design, logo: LogoFile | null): string {
  const logoUrl = `${design.appUrl}/mail-logo.png`;
  const brand = mailBrand(design, logo, logoUrl);
  const lines = [
    "# mail_brand.py: every mail as the company's card (server-kit's MailBrand).",
    "from eifi1_server_kit.mail import MailBrand, MailLink, MailLogo, use_mail_brand",
    "",
    "MAIL_BRAND = MailBrand(",
    `    name=${py(brand.name)},`,
    `    colour=${py(brand.colour)},  # the palette's --brand in light`,
    `    on_colour=${py(brand.on_colour)},  # and its --brand-contrast`,
  ];
  if (brand.logo) {
    lines.push(
      `    # A PNG at twice this size, served by the app over https.`,
      `    logo=MailLogo(${py(brand.logo.url)}, ${brand.logo.width}, ${brand.logo.height}),`,
    );
  }
  lines.push(`    font=${py(brand.font)},`, `    button_radius=${brand.button_radius},`);
  if (brand.address.length) lines.push(`    address=[${brand.address.map(py).join(", ")}],`);
  const langs = Object.entries(brand.links);
  if (langs.length) {
    lines.push("    links={");
    for (const [lang, row] of langs) {
      lines.push(`        ${py(lang)}: [${row.map((l) => `MailLink(${py(l.label)}, ${py(l.url)})`).join(", ")}],`);
    }
    lines.push("    },");
  }
  lines.push(")", "", "use_mail_brand(MAIL_BRAND)  # once, at startup", "");
  return lines.join("\n");
}
