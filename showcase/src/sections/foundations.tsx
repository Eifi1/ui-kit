import { useEffect, useRef, useState } from "react";
import {
  AlertBanner,
  Button,
  CHART_COLORS,
  CHART_ROLES,
  CVD_ORDER,
  DEFAULT_PRESET,
  HEATMAP_HEX,
  Input,
  PALETTE_HEX,
  PAUL_TOL_PRESET,
  Select,
  applyPersistedTheme,
  applyTokenSet,
  createFixedPalette,
  chartEdge,
  lerpHex,
  paletteFor,
  textOn,
} from "@eifi1/ui-kit";
import type { HeatStops, PalettePreset, TokenSet } from "@eifi1/ui-kit";
// The preset list and its lookup are the kit's module, not its surface: 0.73 removed their
// exports (refactor audit 2026-12-08, API-4).
import { DERIVED_PRESETS, PALETTES, presetById } from "../../../src/theme/palette-presets";
import { ConstList, Example, Note, OutTable, Row, Swatch } from "../lib/section";
import { THEME_KEY, useActiveTokenSet, usePalette, useTheme } from "../stores";

/**
 * An app's palette, as each app builds it: one preset, nothing kept. Bound to the
 * showcase's theme store; creating it and reading its hooks paints nothing, so the top
 * bar's preset switcher (the showcase's own) still owns <html>.
 */
const {
  useActiveTokenSet: useAppTokenSet,
  useChartHex: useAppChartHex,
  useHeatStops: useAppHeatStops,
} = createFixedPalette(useTheme);

/**
 * Foundations & tokens.
 *
 * Every colour below is read from the LIVE store (`useActiveTokenSet`), never from
 * the imported `DEFAULT_PRESET`. That is the whole point of the section: a swatch
 * built from the constant would keep its colour when the palette menu changes, and
 * would therefore prove nothing. Where a specimen IS driven by a frozen constant
 * (`PALETTE_HEX`, `HEATMAP_HEX`) it says so, because standing still is the finding.
 */

/**
 * The scalar colour fields of a `TokenSet`, in declaration order.
 *
 * Derived, not hand-listed. `palette-presets.ts` deleted an exported 24-name
 * `TOKEN_VARS` array for precisely this reason — a second copy of the token names
 * with nothing comparing the two drifts in silence, so a token added to the
 * interface simply never appears here. `chart` (an array) and `heat` (an object)
 * fall out of the filter and get examples of their own.
 */
function scalarTokens(t: TokenSet): Array<[string, string]> {
  return (Object.entries(t) as Array<[string, unknown]>).filter((e): e is [string, string] => typeof e[1] === "string");
}

/**
 * `bgSurface2` → `--bg-surface-2`, mirroring what `applyTokenSet` writes onto
 * <html>. This IS a second copy of that mapping, which the note above warns about —
 * it is display-only and deliberately cheap, and the `paletteFor` example further
 * down is the live check: those swatches are painted by the custom properties
 * themselves, so if the write never happened they come out blank.
 */
function cssVar(field: string): string {
  return `--${field.replace(/([A-Z])|(\d+)/g, "-$1$2").toLowerCase()}`;
}

/** The six heat stops, typed against the interface so a renamed stop is a compile
 *  error here rather than a quietly missing swatch. */
const HEAT_STOPS = [
  "neutral",
  "under",
  "over",
  "seqLow",
  "seqHigh",
  "empty",
] as const satisfies readonly (keyof HeatStops)[];

/** A colour result inside an `OutTable` cell: the returned string, plus the colour
 *  it names, because "#62653c" tells a reader nothing on its own. */
function Hex({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className="inline-block size-3.5 rounded-sm border border-subtle"
        style={{ background: value }}
      />
      {value}
    </span>
  );
}

/** `textOn` shown doing its job: the returned colour used as the label colour on
 *  the very fill it was asked about. */
function TextOn({ fill }: { fill: string }) {
  const out = textOn(fill);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="rounded px-1.5 py-0.5 text-caption font-semibold" style={{ background: fill, color: out }}>
        −12.50
      </span>
      {out}
    </span>
  );
}

export function Foundations() {
  const tokens = useActiveTokenSet();
  const mode = useTheme((s) => s.mode);
  const activeId = usePalette((s) => s.id);

  // Controlled, like everything else on this page — an accent colour you cannot
  // toggle demonstrates nothing about the checked state it applies to.
  const [reconciled, setReconciled] = useState(true);
  const [override, setOverride] = useState(true);
  const [tone, setTone] = useState<"income" | "expense">("income");

  const heat = tokens.heat;
  const heatHex = HEATMAP_HEX[mode];

  return (
    <>
      <Example label="The active TokenSet" hint={`live — preset "${activeId}", ${mode} mode`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {scalarTokens(tokens).map(([field, value]) => (
            <Swatch key={field} name={`${field} · ${cssVar(field)}`} value={value} />
          ))}
        </div>
      </Example>

      <Note>
        <code className="font-mono">applyTokenSet</code> writes these fourteen onto{" "}
        <code className="font-mono">&lt;html&gt;</code> as inline custom properties (camelCase → kebab), plus{" "}
        <code className="font-mono">--chart-1…9</code> from the <code className="font-mono">chart</code> array —
        Imprint&rsquo;s eight repeated, so <code className="font-mono">--chart-9</code> is slot 1 again. The{" "}
        <code className="font-mono">heat</code> stops get no custom property at all — CSS variables cannot be
        interpolated, so the heatmaps read them from JS via <code className="font-mono">useHeatStops()</code>. The{" "}
        <code className="font-mono">:root</code> / <code className="font-mono">.dark</code> blocks in{" "}
        <code className="font-mono">tokens.css</code> mirror the default preset and are live CSS (Tailwind 4 keeps
        them): in an app with a palette layer the inline write beats them, and in one without they are what paints. A
        test holds the mirror to <code className="font-mono">DEFAULT_PRESET</code>. The semantic layer — every fill and
        its foreground, the lines, the well — is on the Colour roles page.
      </Note>

      <Example
        label="chart — the categorical hues"
        hint={`the array field of the same TokenSet — ${tokens.chart.length} here, the same hues in light and dark`}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {tokens.chart.map((hex, i) => (
            <Swatch key={i} name={`chart[${i}] · --chart-${i + 1}`} value={hex} />
          ))}
        </div>
      </Example>

      <Example label="heat — heatmap interpolation stops" hint="JS-only: no CSS custom property is written for these">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HEAT_STOPS.map((k) => (
            <Swatch key={k} name={`heat.${k}`} value={heat[k]} />
          ))}
        </div>
      </Example>

      <Note>
        <code className="font-mono">heat.empty</code> is an <code className="font-mono">rgba()</code> string, not a hex
        — it is the fill for a cell with no data, and being translucent is the point. It is also the reason{" "}
        <code className="font-mono">textOn</code> has a fallback at all; see the helper table below.
      </Note>

      <Example label="paletteFor(i)" hint="returns a CSS var, so these chips are painted by the live custom property">
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Swatch key={i} name={`paletteFor(${i})`} value={paletteFor(i)} />
          ))}
        </div>
      </Example>

      <Note>
        These nine are the same colours as the <code className="font-mono">chart</code> grid above, reached the other
        way round — that grid is hex out of the store, this one is whatever <code className="font-mono">--chart-N</code>{" "}
        currently resolves to in the browser. If the two ever disagree, <code className="font-mono">applyTokenSet</code>{" "}
        has not run. (In jsdom nothing applies them, so in the render test these chips are simply blank.) The index
        wraps at eight (anyplot&rsquo;s pool) — <code className="font-mono">paletteFor(8)</code> is{" "}
        <code className="font-mono">var(--chart-1)</code> — so a ninth series reuses the first one&rsquo;s colour, and
        the first series is always the green. It wraps backwards too: <code className="font-mono">paletteFor(-1)</code>{" "}
        is <code className="font-mono">var(--chart-8)</code>, and a <code className="font-mono">NaN</code> index takes
        the first colour rather than naming a token that does not exist.{" "}
        <code className="font-mono">{'paletteFor(i, { order: "cvd" })'}</code> walks anyplot&rsquo;s
        colour-vision-optimal order instead, <code className="font-mono">[{CVD_ORDER.join(", ")}]</code>.
      </Note>

      <Example label="CHART_COLORS" hint="semantic money roles, as theme-aware CSS vars">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(CHART_COLORS).map(([role, value]) => (
            <Swatch key={role} name={`CHART_COLORS.${role}`} value={value} />
          ))}
        </div>
      </Example>

      <Note>
        <code className="font-mono">activity</code> and <code className="font-mono">expense</code> are the same token (
        <code className="font-mono">--money-expense</code>), and <code className="font-mono">assigned</code> is the
        brand accent rather than a money colour — so a chart that plots activity against expense must separate them by
        something other than colour. <code className="font-mono">total</code> is not money: a generic total line takes
        the chart ink.
      </Note>

      <Example
        label="CHART_ROLES · chartEdge"
        hint="what is not a series, and which hues get a 1px ink edge on this page's ground"
      >
        <ChartRoles />
      </Example>

      <Example label="PALETTE_HEX" hint={`the frozen ${mode} mirror — does NOT follow the palette menu`}>
        <div className="grid gap-3 sm:grid-cols-3">
          {PALETTE_HEX[mode].map((hex, i) => (
            <Swatch key={i} name={`PALETTE_HEX.${mode}[${i}]`} value={hex} />
          ))}
        </div>
      </Example>

      <Example label="HEATMAP_HEX" hint={`the frozen ${mode} mirror of the heat stops`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HEAT_STOPS.map((k) => (
            <Swatch key={k} name={`HEATMAP_HEX.${mode}.${k}`} value={heatHex[k]} />
          ))}
        </div>
      </Example>

      <Note>
        Both of these are module constants in <code className="font-mono">theme/chart-palette.ts</code>, written before
        the palette layer existed. Select <em>Paul Tol muted</em> in the top bar: the{" "}
        <code className="font-mono">chart</code> grid moves and <code className="font-mono">PALETTE_HEX</code> does not.
        They mirror the default (Imprint) — anyplot&rsquo;s eight hues, its green → blue sequential scale and its red ↔
        paper ↔ blue diverging one — and a test keeps them equal to <code className="font-mono">DEFAULT_PRESET</code>.
        Prefer <code className="font-mono">useHeatStops()</code> / <code className="font-mono">useChartHex()</code> in
        app code and treat these two as the pre-palette fallback.
      </Note>

      <Example label="lerpHex + textOn" hint="live calls against the active heat stops">
        <OutTable
          rows={[
            [
              `lerpHex(heat.seqLow, heat.seqHigh, 0)  // ${heat.seqLow} → ${heat.seqHigh}`,
              <Hex value={lerpHex(heat.seqLow, heat.seqHigh, 0)} />,
            ],
            ["lerpHex(heat.seqLow, heat.seqHigh, 0.5)", <Hex value={lerpHex(heat.seqLow, heat.seqHigh, 0.5)} />],
            ["lerpHex(heat.seqLow, heat.seqHigh, 1)", <Hex value={lerpHex(heat.seqLow, heat.seqHigh, 1)} />],
            // t is clamped, not wrapped — an out-of-range domain value lands on the
            // endpoint instead of producing a colour outside the scale.
            ["lerpHex(heat.seqLow, heat.seqHigh, 2.5)", <Hex value={lerpHex(heat.seqLow, heat.seqHigh, 2.5)} />],
            ['lerpHex("#fff", "#000", 0.5)', <Hex value={lerpHex("#fff", "#000", 0.5)} />],
            // An unparseable stop degrades to mid-grey rather than the literal
            // "#nannannan" this used to emit.
            [
              `lerpHex(heat.empty, heat.over, 0.5)  // ${heat.empty}`,
              <Hex value={lerpHex(heat.empty, heat.over, 0.5)} />,
            ],
            ["textOn(heat.under)", <TextOn fill={heat.under} />],
            ["textOn(heat.over)", <TextOn fill={heat.over} />],
            ["textOn(heat.seqLow)", <TextOn fill={heat.seqLow} />],
            // The case the fallback exists for: `empty` is rgba(), so textOn cannot
            // read it and answers "currentColor" — inherit. The label above is
            // therefore painted in the table's own text colour, which is legible on
            // both themes; a constant would be wrong on one of them.
            ["textOn(heat.empty)", <TextOn fill={heat.empty} />],
          ]}
        />
      </Example>

      <Note>
        <code className="font-mono">textOn</code> returns <code className="font-mono">&quot;currentColor&quot;</code>{" "}
        for anything it cannot parse, and that is a real case rather than defensive padding: the variance heatmap paints
        a figure on an <code className="font-mono">empty</code> cell whenever a category has zero assigned and positive
        activity (a refund). The earlier version computed <code className="font-mono">NaN &gt; 0.6 === false</code> and
        returned the near-white label colour, on a near-white cell.
      </Note>

      <Example
        label="Semantic utility classes"
        hint="from tokens.css, plain classes and theme utilities — present only if the consumer imports it"
      >
        <div className="space-y-3">
          <Row className="gap-x-5 text-sm font-medium">
            <span className="text-money-pos">+1,240.00</span>
            <span className="text-money-neg">−380.00</span>
            <span className="text-money-net">860.00</span>
            <span className="text-money-pos-muted">+1,240.00</span>
            <span className="text-money-neg-muted">−380.00</span>
            <span className="text-brand">Brand text</span>
          </Row>
          {/* 0.33: each fill under ITS foreground (docs/colour-roles-harmonization.md §5.1).
              These wrote `--brand-contrast` on the money fills, 3.3:1 in the derived dark
              presets; the money pairs are white in light and the page colour in dark. */}
          <Row>
            <span className="bg-brand rounded px-2 py-1 text-xs font-medium text-brand-contrast">
              bg-brand · text-brand-contrast
            </span>
            <span className="bg-money-pos rounded px-2 py-1 text-xs font-medium text-money-income-contrast">
              .bg-money-pos · text-money-income-contrast
            </span>
            <span className="bg-money-neg rounded px-2 py-1 text-xs font-medium text-money-expense-contrast">
              .bg-money-neg · text-money-expense-contrast
            </span>
            <span className="bg-money-neutral rounded px-2 py-1 text-xs font-medium text-money-neutral-contrast">
              bg-money-neutral · text-money-neutral-contrast
            </span>
            <span className="border-brand rounded border-2 px-2 py-1 text-xs font-medium text-primary">
              border-brand
            </span>
          </Row>
        </div>
      </Example>

      <Note>
        The two <code className="font-mono">-muted</code> variants are the same colour at{" "}
        <code className="font-mono">opacity: 0.72</code>, not a second token — so they dim whatever is behind them too,
        and are for a figure that is genuinely secondary rather than for disabled text. Six money classes —{" "}
        <code className="font-mono">.text-money-pos</code> and <code className="font-mono">-neg</code>, their two{" "}
        <code className="font-mono">-muted</code> variants, <code className="font-mono">.bg-money-pos</code> and{" "}
        <code className="font-mono">-neg</code> — are plain CSS, written unlayered on purpose, so they beat
        Tailwind&rsquo;s layered colour utilities and need no <code className="font-mono">dark:</code> variant — and
        take none. They are also NOT generated by Tailwind: they exist because the stylesheet is imported, so an app
        that misses <code className="font-mono">@import &quot;@eifi1/ui-kit/tokens.css&quot;</code> gets unstyled text
        with no error. They are aliases: the money colours are theme utilities,{" "}
        <code className="font-mono">text-money-income</code>, <code className="font-mono">-expense</code>,{" "}
        <code className="font-mono">-net</code> and <code className="font-mono">-neutral</code> and the same four as{" "}
        <code className="font-mono">bg-</code>, layered and with variants, so{" "}
        <code className="font-mono">hover:bg-money-expense</code> works where a site kept the{" "}
        <code className="font-mono">[var(--money-…)]</code> form for it. <code className="font-mono">text-brand</code>,{" "}
        <code className="font-mono">bg-brand</code> and <code className="font-mono">border-brand</code> are theme
        utilities too (the Colour roles page has the whole set). A label on a fill takes that fill&rsquo;s own{" "}
        <code className="font-mono">-contrast</code>. <code className="font-mono">bg-money-neutral</code> means
        &ldquo;no money has moved&rdquo; — scheduled or future-dated rows — and is deliberately neither brand nor
        money-pos, both of which read as settled.
      </Note>

      <Example label="Form-control accent" hint="a base-layer rule in tokens.css, not a utility">
        <div className="space-y-3 text-sm text-primary">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={reconciled} onChange={(e) => setReconciled(e.target.checked)} />
            <span>
              Reconciled — inherits <code className="font-mono">accent-color: var(--brand)</code>
            </span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-[var(--money-expense)]"
              checked={override}
              onChange={(e) => setOverride(e.target.checked)}
            />
            <span>
              Overridden with <code className="font-mono">accent-[var(--money-expense)]</code>
            </span>
          </label>
          <Row className="gap-x-5">
            {(["income", "expense"] as const).map((t) => (
              <label key={t} className="flex items-center gap-2">
                <input type="radio" name="foundations-tone" checked={tone === t} onChange={() => setTone(t)} />
                {t}
              </label>
            ))}
          </Row>
        </div>
      </Example>

      <Note>
        The accent rule sits inside <code className="font-mono">@layer base</code> precisely so the second checkbox can
        win. Unlayered it beat every <code className="font-mono">accent-*</code> utility regardless of specificity,
        which silently overrode deliberate choices like a destructive checkbox.
      </Note>

      <Example label="Animation utilities" hint="also shipped by tokens.css">
        <div className="space-y-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div className="animate-indeterminate h-full w-1/3 rounded-full bg-brand" />
          </div>
          {/* The five overlay/drill classes are listed rather than rendered: four of
              them animate an element out of view or assume a mount transition, so a
              specimen of them is an empty box. The overlays section operates them. */}
          <ConstList
            items={[
              [".animate-indeterminate", "indeterminate-sweep 1.4s ease-in-out infinite — the bar above"],
              [".animate-overlay", "overlay-fade-in 0.18s ease-out — backdrop enter"],
              [".animate-sheet", "sheet-rise-in 0.22s cubic-bezier(0.32, 0.72, 0, 1) — bottom sheet enter"],
              [".animate-overlay-out", "overlay-fade-out 0.18s ease-in forwards — backdrop exit"],
              [".animate-sheet-out", "sheet-lower-out 0.22s cubic-bezier(1, 0, 0.68, 0.28) forwards — sheet exit"],
              [".animate-drill", "drill-in 0.25s ease-out — chart drilldown remount"],
            ]}
          />
        </div>
      </Example>

      <Note>
        Both exit classes carry <code className="font-mono">forwards</code> because the element is unmounted by a timer
        (<code className="font-mono">OVERLAY_EXIT_MS</code>): without a retained end state the last painted frame is the
        panel back at full opacity. Under <code className="font-mono">prefers-reduced-motion</code> the sheet stops
        travelling and the overlay fade collapses to 0.01ms; the exit pair is not listed there because{" "}
        <code className="font-mono">useCloseTransition</code> reads the same query and closes immediately, so those
        classes are never applied.
      </Note>

      <Example
        label="The presets"
        hint={`the ${PALETTES.length} presets the kit ships, the default first — the top bar's switcher, the showcase's own, offers them all; an app paints one, DEFAULT_PRESET or its own`}
      >
        <div className="space-y-4">
          {PALETTES.map((p) => (
            <div key={p.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-sm font-medium text-primary">{p.name}</span>
                <code className="font-mono text-xs text-muted">id: {p.id}</code>
                {p.id === activeId && (
                  <span className="rounded bg-brand px-1.5 py-0.5 text-micro font-semibold uppercase tracking-wide text-brand-contrast">
                    active
                  </span>
                )}
              </div>
              <p className="text-xs text-secondary">{p.blurb}</p>
              {/* The ramps side by side: Paul Tol muted is the default preset (Imprint)
                  with ONLY the categorical hues and heat stops swapped; the derived
                  presets come out of `derivePalette` and keep the default's ramp. */}
              <Row className="gap-1.5">
                {p[mode].chart.map((hex, i) => (
                  <span
                    key={i}
                    title={hex}
                    className="size-6 rounded border border-subtle"
                    style={{ background: hex }}
                  />
                ))}
              </Row>
            </div>
          ))}
        </div>
      </Example>

      <Example
        label="Every preset, scoped to one card"
        hint="applyTokenSet on a <div> instead of <html> — the card below is repainted, the page is not"
      >
        <PresetPreview />
      </Example>

      <Example
        label="createThemeStore · createFixedPalette"
        hint="an app's theme store and its one palette — the theme is this page's own, driven from here"
      >
        <StoreApi />
      </Example>
    </>
  );
}

/**
 * The two inks and the edge rule, measured live: every hue of the active ramp against
 * this page's card and page grounds, read off <html> as they resolve now.
 */
function ChartRoles() {
  const tokens = useActiveTokenSet();
  const grounds = [tokens.bgSurface, tokens.bgPage];
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(CHART_ROLES).map(([role, value]) => (
          <Swatch key={role} name={`CHART_ROLES.${role}`} value={value} />
        ))}
      </div>
      <OutTable
        rows={tokens.chart.map((hex, i) => [
          `chartEdge(chart[${i}], [bgSurface, bgPage])  // ${hex}`,
          <span className="inline-flex items-center gap-2">
            <svg width="28" height="16" aria-hidden="true">
              <rect
                x="0.5"
                y="0.5"
                width="27"
                height="15"
                rx="2"
                fill={hex}
                stroke={chartEdge(hex, grounds) ?? "none"}
              />
            </svg>
            {chartEdge(hex, grounds) ?? "undefined — clears 3:1"}
          </span>,
        ])}
      />
    </div>
  );
}

/** Where a preset comes from, for the table under the preview. */
function sourceOf(p: PalettePreset): string {
  if (p === DEFAULT_PRESET) return "DEFAULT_PRESET";
  if (p === PAUL_TOL_PRESET) return "PAUL_TOL_PRESET";
  return "DERIVED_PRESETS";
}

/**
 * Any preset in `PALETTES` written onto one element. `applyTokenSet` takes any element,
 * and the custom properties it writes cascade to the kit components inside. (The five
 * `ALTERNATIVE_PRESETS` this once also showed were removed in 0.35: a reference bank that
 * `presetById` never resolved, refactor audit 2026-10, API-6c.)
 */
function PresetPreview() {
  const mode = useTheme((s) => s.mode);
  const [id, setId] = useState(DERIVED_PRESETS[0].id);
  const card = useRef<HTMLDivElement>(null);
  const preset = PALETTES.find((p) => p.id === id) ?? DEFAULT_PRESET;

  // In an effect: the write goes to the DOM, and re-runs when the theme flips.
  useEffect(() => {
    if (card.current) applyTokenSet(card.current, preset[mode]);
  }, [preset, mode]);

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Select label="Preset" value={id} onChange={(e) => setId(e.target.value)}>
          {PALETTES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {sourceOf(p)}
            </option>
          ))}
        </Select>
      </div>
      <div ref={card} className="space-y-3 rounded-lg border border-subtle bg-page p-4 text-primary">
        <p className="text-sm">
          {preset.name} <span className="text-muted">— {preset.blurb}</span>
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-56 max-w-full">
            <Input label="Amount" defaultValue="1,250.00" />
          </div>
          <Button variant="accent">Save</Button>
          <Button variant="secondary">Cancel</Button>
        </div>
        <AlertBanner tone="warning">Semantic colours come from tokens.css, not the preset.</AlertBanner>
        <div className="flex flex-wrap gap-1.5">
          {preset[mode].chart.map((hex, i) => (
            <span
              key={i}
              className="size-5 rounded border border-subtle"
              style={{ background: `var(--chart-${i + 1})` }}
              title={hex}
            />
          ))}
        </div>
      </div>
      <OutTable
        rows={[
          ["DEFAULT_PRESET.id", DEFAULT_PRESET.id],
          ["PAUL_TOL_PRESET.id", PAUL_TOL_PRESET.id],
          ['presetById("imprint").id', presetById("imprint").id],
          ["DERIVED_PRESETS.map(p => p.id)", DERIVED_PRESETS.map((p) => p.id).join(", ")],
          ["PALETTES.map(p => p.id)", PALETTES.map((p) => p.id).join(", ")],
          ['presetById("ink").id', presetById("ink").id],
          [
            'presetById("warm-paper").id',
            <>
              {presetById("warm-paper").id}{" "}
              <span className="font-sans font-normal text-muted">— not in PALETTES, so the default</span>
            </>,
          ],
        ]}
      />
      <Note>
        Only the semantic layer comes from <code className="font-mono">tokens.css</code> (danger, warning, info…), so
        those do not change with the preset here — the same is true of the page itself. The palette store only knows{" "}
        <code className="font-mono">PALETTES</code>: a preset of the app&apos;s own (
        <code className="font-mono">derivePalette</code>) is something it adds to its own list, not an id it can
        persist.
      </Note>
    </div>
  );
}

/** A small action button in this page's own tokens. */
const STORE_BUTTON =
  "rounded-md border border-subtle bg-surface-2 px-2 py-1 font-mono text-xs text-primary hover:border-brand";

/**
 * The theme store's hooks, wired to the showcase's real store (`../stores`), and an
 * app's fixed palette bound to it. Every theme button changes the actual page; the
 * palette's hooks answer for the theme in force and ignore the top bar's preset.
 */
function StoreApi() {
  const mode = useTheme((s) => s.mode);
  const preference = useTheme((s) => s.preference);
  const setMode = useTheme((s) => s.setMode);
  const setPreference = useTheme((s) => s.setPreference);
  const toggle = useTheme((s) => s.toggle);
  const switcherId = usePalette((s) => s.id);
  const appTokens = useAppTokenSet();
  const chartHex = useAppChartHex();
  const heat = useAppHeatStops();
  const [boot, setBoot] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <pre className="overflow-x-auto rounded-md border border-subtle bg-surface-2 p-3 font-mono text-xs text-secondary">
        {`// stores.ts — one key per app, so two apps on one origin do not share a theme
export const { useTheme, useApplyTheme } = createThemeStore("myapp-theme");
// One palette, nothing kept; the key of the palette choice the app once offered goes once
export const { applyPalette, useApplyPalette, useActiveTokenSet, useChartHex, useHeatStops } =
  createFixedPalette(useTheme, { legacyStorageKey: "myapp-palette" });

// main.tsx — before createRoot, so the first paint is already right
applyPalette(applyPersistedTheme("myapp-theme"));`}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={STORE_BUTTON} onClick={() => setMode("light")}>
          setMode(&quot;light&quot;)
        </button>
        <button type="button" className={STORE_BUTTON} onClick={() => setMode("dark")}>
          setMode(&quot;dark&quot;)
        </button>
        <button type="button" className={STORE_BUTTON} onClick={() => setPreference("system")}>
          setPreference(&quot;system&quot;)
        </button>
        <button type="button" className={STORE_BUTTON} onClick={toggle}>
          toggle()
        </button>
        <button
          type="button"
          className={STORE_BUTTON}
          onClick={() => {
            // Harmless to call again: it only re-reads storage and re-applies the class.
            setBoot(applyPersistedTheme(THEME_KEY));
          }}
        >
          applyPersistedTheme()
        </button>
      </div>
      <OutTable
        rows={[
          ["useTheme(s => s.preference)", preference],
          ["useTheme(s => s.mode)", mode],
          ["useActiveTokenSet().bgPage", <Hex value={appTokens.bgPage} />],
          ["useChartHex()[0]", <Hex value={chartHex[0]} />],
          ["useChartHex().length", String(chartHex.length)],
          ["useHeatStops().under", <Hex value={heat.under} />],
          ["applyPersistedTheme(key) returned", boot ?? "(not called on this page yet)"],
          ["the top bar's preset (the showcase's own)", switcherId],
        ]}
      />
      <Note>
        <code className="font-mono">setMode</code> and <code className="font-mono">toggle</code> both store an explicit
        preference, which is why neither can hand the user back to &ldquo;system&rdquo; — only{" "}
        <code className="font-mono">setPreference</code> can. <code className="font-mono">useApplyTheme</code> and{" "}
        <code className="font-mono">useApplyPalette</code> are mounted once, in the app root: they write the class and
        the tokens onto <code className="font-mono">&lt;html&gt;</code>.
      </Note>
      <Note>
        <code className="font-mono">createFixedPalette</code> keeps nothing and joins no device reset: there is no
        choice to put back, and a theme reset re-paints it through the mode. It paints only when the app calls{" "}
        <code className="font-mono">applyPalette</code> or mounts <code className="font-mono">useApplyPalette</code>, so
        an app whose tokens come from <code className="font-mono">tokens.css</code> can take just the chart hooks.{" "}
        <code className="font-mono">legacyStorageKey</code> removes the key of the palette choice the app once kept. The
        one here never paints, and its values follow the theme, not the top bar&apos;s preset switcher: that switcher is
        the showcase&apos;s own, for reading the pages under every preset.
      </Note>
    </div>
  );
}
