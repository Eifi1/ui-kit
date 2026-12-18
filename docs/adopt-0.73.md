# Adopting `@eifi1/ui-kit` 0.73 (and `eifi1-server-kit` 0.39)

ui-kit 0.73 is two things in one release (Marcel, 2026-12-11: "Altlasten und das hier in einem"): the removal
of what 0.72 deprecated, and a corporate design's levers — corners, shadows, a control's padding, a button's
type, small capitals and the focus colour as variables an app sets, and server-kit 0.39's branded mail. The
guide is [corporate-design.md](corporate-design.md). An app that sets none of the new variables looks exactly
as it did on 0.72: every default is the Tailwind step the components drew before, held by a test against
Tailwind's own theme.

## Must change (breaking)

**What 0.72 deprecated is gone**, as `adopt-0.72.md` announced. Searched on 2026-12-11 in App A,
App C, Staunlabor and App B, every local branch and `origin`: none imports one.

- The entries `@eifi1/ui-kit/data-table` and `@eifi1/ui-kit/search` (`data-table` and `search` in the
  `exports` map): import the same names from `@eifi1/ui-kit`.
- Off the barrel: `describe` (a colour's OKLCH, under vitest's name), `DERIVED_PRESETS`, `PALETTES` and
  `presetById`. One palette per app: `DEFAULT_PRESET`, or your own preset through `createFixedPalette`.

**Withdrawn: the deprecation of the deriver.** `derivePalette`, `auditPalette`, `deriveChartRamp`,
`auditChartRamp` and their types (`AnchorRole`, `PaletteAnchors`, `DeriveOptions`, `SemanticTokens`,
`ContrastCheck`, `ContrastReport`, `DerivedPalette`, `ChartRampReport`) stay public, untagged: a corporate
design's colours come through them ([corporate-design.md](corporate-design.md#colours)).

**A test that reads a kit component's class names** may name the old ones. The components now spell each
corner, shadow, capital and focus colour by its role:

| Was | Now |
|---|---|
| `rounded-md` (a control, a menu), `rounded-lg` (a card), `rounded-md` / `rounded-xl` / `rounded-2xl` (a box, a panel, a sheet) | `rounded-control`, `rounded-popover`, `rounded-surface`, `rounded-box`, `rounded-panel`, `rounded-sheet` |
| `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl` | `shadow-raised`, `shadow-float`, `shadow-overlay`, `shadow-dialog`, `shadow-panel` |
| `uppercase tracking-wide`, `uppercase tracking-wider` | `caps tracking-caps`, `caps tracking-caps-wide` |
| `focus:ring-brand`, `focus-visible:outline-brand`, `focus:border-brand` | `focus:ring-focus-ink`, `focus-visible:outline-focus-ink`, `focus:border-focus-ink` |
| a field's and a medium button's `px-3 py-2`, a button's `font-medium` | `px-control-x py-control-y`, `font-button` |

A selector counts too: `closest(".uppercase")`, `closest("div.rounded-lg")` and
`[class*='rounded-lg']` find nothing on 0.73. Found in the apps on 2026-12-11, and on 2026-12-12 with the
selectors (the first search took only the matchers):

- **App A**'s date-field format test expects
  `focus:ring-brand` on DateField's parts: it becomes `focus:ring-focus-ink`.
- **App A**'s support-panel filters test holds that a
  filter chip is not in capitals by `not.toMatch(/uppercase/)`. It stays green, but a chip with `caps` would
  pass it too: match `/\b(uppercase|caps)\b/`.
- **App A**'s spending-tab test (three lookups) finds a chart's
  card (the kit's `Card` under `ChartCard`) by `closest("div[class*='rounded-lg']")`, and
  its tours-page test (four lookups) finds a tour's card
  (`TourCatalogue`'s `Card`) by `closest("div.rounded-lg")`. Both fail on 0.73: the card is
  `rounded-surface`. Finding the card by its role or its text instead keeps the test off the next rename.
- **App C**'s widget test holds that StatTile's label `ω₀` is not in
  capitals by `closest(".uppercase")` being null. It stays green, but a label in `caps` would pass it too:
  `closest(".uppercase, .caps")`.

Staunlabor and App B read none of these. An app's own `className` on a kit component still wins: `cn`
merges `rounded-none` over `rounded-control` as it did over `rounded-md`.

## New (opt-in)

- **A corporate design** ([corporate-design.md](corporate-design.md)), all in the app's stylesheet after the
  kit's import: `--radius-control`, `--radius-popover`, `--radius-surface` (box, panel and sheet follow it);
  `--shadow-raised` … `--shadow-panel`; `--spacing-control-x/-y`; `--font-weight-button`, `--button-case`,
  `--button-tracking`; `--caps-case`, `--tracking-caps`, `--tracking-caps-wide`; `--focus-ink` (the brand
  unless set; keep it 3:1 against the page and the card). The colours: `derivePalette` from the company's
  brand, painted by `createFixedPalette`; the status colours stay the kit's.
- **The designer**: the showcase's page "Corporate design" sets all of it in the browser and shows it at once on
  a sample app, its sign-in page and its mail, in both themes, at More contrast and at every text size; it
  measures the palette, the focus colour and the mail button, and hands over `palette-store.ts`, the stylesheet's
  rule and `mail_brand.py`. The logo and a font file stay in the browser.
- **The utilities** for an app's own parts that should follow the design: `rounded-control`,
  `rounded-surface`, `shadow-raised`, `caps tracking-caps`, `button-case`, `ring-focus-ink` and the rest of
  the table above.
- **server-kit 0.39 `MailBrand`**: every mail laid out as the company's card (logo as an https PNG, the brand
  colour's rule and button, the typeface stack, the button's corners, a footer with the address and the
  imprint and privacy links per language). Set once at startup with `use_mail_brand(brand)`; it reaches the
  kit's own mails too. A brand whose button label stands under 4.5:1 on its colour is refused where it is built
  (`ValueError`, naming the ratio).
  Without one, every mail is byte for byte what 0.38 sent. Its API export carries each sample mail's words and
  samples under a brand, from which the designer lays out a mail; the showcase holds its copy of the layout to them.

## Checks

`check:tokens` has a third ratchet, at 0: no component in `src/` spells a corner, shadow or capital by its
Tailwind step. It is the kit's own guard; an app's code is not held to it.

## 0.73.1

An empty tab's frame holds its label again, a grouped Select can name the chosen option's group when closed, and
a value with its copy button is one part. All three were asked for by an app. Nothing is removed or renamed.
Legal wording: none.

**Must change:** nothing — unless an app writes a whole `UiKitLabels` catalogue of its own (not one of the seven
the kit ships): `copyButton` has a new key, `copyNamed: (name) => string` ("Copy SHA-256", "SHA-256 kopieren"), and
tsc names it. A partial `labels` override needs nothing.

Fixed (no change needed):

- **`Tabs` with `empty: true`**: the dashed frame stood 2 px wider than its label instead of 14, and the label ran
  5 px past its right edge — open or not, at every size. The frame's cap now adds back the room its margins take.

New (opt-in):

- **`Select` `groupInValue`**: the closed field reads "Speed · Mean in mm/s" for the option "Mean in mm/s" under
  `<optgroup label="Speed">`. The open list is the browser's own and stays as it is. The words are the app's
  `label`s, joined by " · ". Works through `RhfSelect`, which passes its props on. Assistive tech still reads the
  option alone; under forced colours the field shows the option alone.
- **`CopyableValue`**: a value and the `CopyButton` that copies it, on one line. `overflow`: `"wrap"` (default,
  whole), `"end"` or `"middle"` ("fe5b201f8a7c…a3c9", as wide as the room; `endChars`, default 6) — a cut value
  is its own tooltip and is copied whole; cut only a machine value, never a name or an email. `mono` (default
  `true`), `size` `"xs"` (default: a table row, a banner) / `"sm"` (a description list) / `"inline"` (running
  text), `name="SHA-256"` names the button "Copy SHA-256", `copyLabel` names it whole, `stopPropagation` for a
  clickable row. A value and a copy button an app sets side by side by hand can become one.

Behaviour change an app's tests may see — the kit's own value-and-copy pairs are `CopyableValue`s now:

- **The invitation link banners** (the admin's invitations panel, a team's hand-on banner) and **the account
  admin's mail-link banner**: the button is 28 px (two of them were 32 px), and the link breaks where the line
  ends rather than at any character. The team banner's button is named "Copy invitation link" (it was "Copy"),
  as the invitations panel's already was; a test that finds it by `{ name: "Copy" }` there finds that name now.
- **The feedback table's one-shot page** (a URL column without a link): unchanged name "Copy URL" and
  `data-feedback-page-unlinked`; the path's ellipsis is now allowed at Large (the size sweep's
  `data-truncate-ok`: the URL is one tap away).

For the kit's own work: the size sweep has a fourth check, **SPILLED** — a `data-frame` box whose content runs
past it (the empty tab's frame) — gated with the others, and every check now waits for the page's lazy section
before it measures (under four renderers at once, one variant of four had been measured before the section was
there). `vite` is 8.3.8 in the lock (GHSA-p4f5-76q4-ffq7, the dev server; vite is not in the package).

## 0.73.2

`CopyableValue`'s middle cut sits flush: "fe5b201f34…031186", not "fe5b201f34… 031186". A series chart can
draw a planned part: hatched, and read with the bar it stands on, and a y axis can take the width its labels
need (`width: "auto"`). Its readout row cuts no name any more, a native `Select` ends a cut value in "…", and
a `Card`'s header and content stand apart instead of touching. Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing in most apps. Two cases tsc names:

- An app that writes a whole `UiKitLabels` catalogue of its own (not one of the seven the kit ships):
  `seriesChart` has a new key, `stackPart: (total, part) => string` ("Inflow: 1,200, of which planned: 300"). A
  partial `labels` override needs nothing.
- Code that READS a `SeriesChartAxis.width` (or a `LogAxisOptions.width`) as a number — hands `axis.width` to
  `axisBandWidth`, adds it up — now sees `number | "auto"`. Narrow it, or keep the number in a constant of the
  app's own. `facingAxes` still returns numbers.

**Check:** two things look different with no change in the app.

- A `SeriesChart` with a readout row (`tooltip.placement` `"above"`, `"below"`, or `"auto"` on a phone) now
  keeps its plot at least 10rem high. Where the row needs more of the chart's `height` than leaves that, the
  chart's block grows past `height` instead of flattening the plot — once, from the first render, so nothing
  moves on a tap. A chart in a box of fixed height may want a larger `height` on a phone.
- **`Card` parts stand apart.** They stood 0px apart: a description sat on a table's head, a tab strip 4px over
  a field's label, a footer's buttons on the last field. In a default card (no `padding`) CardHeader and
  CardContent now keep `pb-6` under them, 24px, as far as the card's edge — and a card that is only a header
  gets its bottom edge. In a padded card (`padding`, `inset`, `outline`) a header or content that another PART
  follows keeps the padding below it, 16px at `md`, 12 at `sm`; the card's other children stay with its own
  `space-y-*`, so most padded cards do not change. A gap the app wrote by hand: a `pb-*` or `p-*` on
  CardHeader still wins, nothing to do. A `pt-*` / `mt-*` on a CardContent or CardFooter after another part, or
  an `mb-*` on CardHeader, now adds to the kit's gap: drop it (the showcase dropped nine).

Fixed (no change needed):

- **`CopyableValue` `overflow="middle"`** (monospace): the ellipsis is drawn after the last whole character that
  fits, and the rest of the start's box stayed empty, so the end stood up to a character apart from it (5.5 px
  in a 160 px cell). The start is now rounded down to whole characters (`round()`); the leftover goes after the
  end, before the button. A browser without `round()` keeps the gap. A value in the text's own face
  (`mono={false}`) keeps it too: its characters differ in width. In a table row, centre the row
  (`<TableRow valign="middle">`, in a DataTable every column's `className: "align-middle"`): the value is
  centred on its 28px button, and in a body cell's default `top` it stood 6px under its neighbours. Its doc
  says so now.
- **The `SeriesChart` readout row** cut every name to a few letters wherever the figures were long: its columns
  were 9rem to 12rem whatever stood in them, and on a 390px phone "Inflow, booked" next to "CHF 12'408.00" kept
  about 40px ("Inflo…"), on a desktop about 50. The columns are now as wide as the widest cell needs, measured,
  and as many as the row holds — two on that phone, one at Large or with longer names. Each value keeps the
  width of the widest figure in the data (each series' and each stack's lowest and highest, formatted), from the
  idle row on, so the row is the same height whatever is pointed at. A cell wider than the whole row wraps its
  name; none is cut. For a chart of the app's own, `ChartTooltipContent`'s readout takes the same width as
  `valueChars`.
- **A native `Select`** whose chosen value is wider than the field ended it mid-letter at the padding, with no
  sign that it was cut ("Deutsch (Schw"). It now ends in "…" (Chromium, Firefox). The field is no wider: give a
  long value the room in the app's own layout.

New (opt-in), for a bar split into a booked and a planned part (an app's cash-flow bars, the rows dated after
today):

- **`SeriesChartSeries.pattern: "hatched"`** (a bar or an area): diagonal stripes in the series' colour over a
  faint tint, outlined in it (under More contrast, in the edge's shade). The stripes tell the part apart in grey
  and in print, where a paler `fillOpacity` of the same hue does not. `seriesLegendEntries` passes it on
  (`LegendEntry.pattern`), so `ToggleLegend` and `LegendedSeriesChart`'s legend hatch the swatch; so do
  `ChartLegendContent` and the tooltip, from `ChartSeriesConfig.pattern`. The type is `ChartFillPattern`.
- **`SeriesChartProps.stackLabels`** names stacks by their `stack` id, and **`SeriesChartSeries.layerLabel`** a
  layer inside one ("booked", "planned"; default its `label`). A named stack reads as one figure: the tooltip
  shows its total, then its layers under it, indented; a keyboard stop on a layer says "Inflow: 1,200, of which
  planned: 300" (`seriesChart.stackPart`). Up to now a stacked layer showed only its own value, which under a bar
  as tall as the sum read too low. An unnamed stack is listed as before. A stack stays together wherever the
  series list its layers, and the readout (`tooltip.placement`) keeps it as one cell: the total, the layers
  under it.
- **`SeriesChartSeries.tooltipOmitsEmpty`**: the series is left out of the floating tooltip where it has no
  value, instead of a "planned —" row under every bar that has no planned part. The readout keeps the cell.
- Under them, for a chart of the app's own: `ChartTooltipContent` takes `stacks` (`ChartTooltipStack[]`) and
  `omitEmpty` (series keys).

A planned layer is a series of its own in the same `stack`, with the same `color`:

```tsx
<LegendedSeriesChart
  series={[
    { key: "in", label: "Inflow", layerLabel: "booked", type: "bar", stack: "in", color: INCOME },
    { key: "inPlanned", label: "Inflow, planned", layerLabel: "planned", type: "bar", stack: "in",
      color: INCOME, pattern: "hatched", tooltipOmitsEmpty: true },
  ]}
  stackLabels={{ in: "Inflow" }}
  …
/>
```

New (opt-in), for an axis whose labels' length depends on the locale or the data:

- **`SeriesChartAxis.width: "auto"`** measures the labels of the ticks the axis draws — written by its
  `format`, in the chart's own type and at the text size in force — and gives the band what they need: the
  widest label, recharts' 8 px to the plot and 4 px of air, at most 128 px at Normal (× the text size). An app
  that estimates glyph widths to size a money axis (German compact notation writes "CHF 20'000" where English
  says "CHF 20K") can pass `"auto"` instead. While the chart is zoomed a band only grows, so a wheel step does
  not move the plot; it fits again once the zoom is reset. The axis budget weighs the measured band: on a 360px
  phone two five-figure Swiss money axes leave the plot under 160px, and the right-hand one goes, its values
  still in the tooltip. Without layout (jsdom) a label's length stands in, 7px a character — a test that reads
  the band gets that. `oneAxis(format, title, "auto")` and `logAxis({ width: "auto", … })` take it too; a log
  axis measures its decade labels ("10⁻⁶", "0.01").
