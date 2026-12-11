# A corporate design in the kit

How an app gives the kit a company's look: what it reaches, where, and what it does not.
Since ui-kit 0.73 and server-kit 0.39. Everything here is the app's to set; an app that
sets nothing looks exactly as it did in 0.72.

**The designer.** The showcase's page "Corporate design" sets every lever below in the
browser and shows it at once on a sample app made of the kit's components, on its sign-in
page and on its mail, in light and dark, at More contrast and at the three text sizes. It
measures the palette, the focus colour and the mail button, and hands the design over as
the three files this guide describes: `palette-store.ts`, the stylesheet's rule and
`mail_brand.py`. Nothing leaves the browser: the logo and a font file are read there, and
a link to a design carries neither.

| Lever | Where | Reach |
|---|---|---|
| Colours | A palette preset (`createFixedPalette`, `derivePalette`) | the brand, the surfaces, lines, text and money colours, light, dark and More contrast; the status colours stay the kit's |
| Typeface | The app's `@font-face` and Tailwind's `--font-sans` | all text |
| Logo | `TopBar brand`, `TopBarBrand logo`, `AuthLayout logo` | the shell and the sign-in pages |
| Corners | `--radius-control`, `--radius-popover`, `--radius-surface` | every corner but pills and focus frames |
| Shadows | `--shadow-raised` … `--shadow-panel` | every shadow |
| Controls | `--spacing-control-x/-y`, `--font-weight-button`, `--button-case`, `--button-tracking` | a button's and a field's height, a button's type |
| Small capitals | `--caps-case`, `--tracking-caps`, `--tracking-caps-wide` | labels, table heads, badges, menu headings |
| Focus | `--focus-ink` | the focus frame |
| Icons | lucide-react's `LucideProvider` | the stroke of every icon, the kit's too |
| Mail | server-kit's `MailBrand` | every mail, the kit's own too |

## Colours

A preset is the company's colours, solved for contrast: `derivePalette({ anchors, mode })`
builds a light and a dark `TokenSet` from them, and `createFixedPalette` paints the preset:

```ts
// palette-store.ts
import { createFixedPalette, DEFAULT_PRESET, derivePalette } from "@eifi1/ui-kit";
import type { PaletteAnchors, PalettePreset, ThemeMode, TokenSet } from "@eifi1/ui-kit";
import { useTheme } from "./theme-store";

const anchors: PaletteAnchors = { brand: "#0b4f8a" };

function corporateSet(mode: ThemeMode): TokenSet {
  const { tokens } = derivePalette({ anchors, mode, surfaceTint: 0 });
  // The deriver leaves the chart series empty on purpose: keep the kit's, which are
  // tuned for colour-blind readers, unless the design names its own.
  return { ...tokens, chart: DEFAULT_PRESET[mode].chart };
}

export const corporate: PalettePreset = {
  id: "corporate",
  name: "Corporate",
  blurb: "The company's colours",
  light: corporateSet("light"),
  dark: corporateSet("dark"),
};
export const { applyPalette, useApplyPalette, useChartHex } = createFixedPalette(useTheme, { preset: corporate });
```

The brand is the one anchor the palette store paints. Around it the deriver solves the
page, the card, the well, the lines, the three text colours and the money colours, and a
brand colour too light or too dark for text on the page is moved in lightness until it
reads; keep the exact value for the logo and large areas. The status colours (danger,
warning, info, success) stay the kit's: they are solved for both themes and for More
contrast, and a corporate design does not move what danger means. The deriver takes those
as anchors too, and its `semantic` result shows where they would land, but
`createFixedPalette` paints a `TokenSet` and nothing else. Each result's `warnings` says, in words, what the deriver had to give up, and
its `audit` holds every contrast pair at both levels (`passes`, `failures`; `auditPalette`
measures a hand-made set the same way): an app's test that expects `audit.passes` keeps a
later change of the colours honest. `surfaceTint` (0 to 1) sets how warm the page is: 0 is
neutral grey, for a sober design.

Chart series in the company's hues: `deriveChartRamp(brand, mode, surfaces)` spaces nine
hues from the brand, and its report (`collisions`, `lowContrast`, `passes`) says which
series a colour-blind reader cannot tell apart; `auditChartRamp` measures a ramp the design
names itself. Take its `colors` for `chart` only when it passes. The showcase's Palette page
does all of it live, for one brand colour.

## Typeface

The kit names no typeface. The app serves its own and names it first:

```css
@font-face { font-family: "Corporate Sans"; src: url("/fonts/corporate-sans.woff2") format("woff2"); font-display: swap; }
@theme { --font-sans: "Corporate Sans", ui-sans-serif, system-ui, sans-serif; }
```

The sizes stay the kit's: Large and Extra large scale them.

## Corners

Every corner says what it is for. Three are set; three follow `--radius-surface`.

| Role | Default (was) | Used by |
|---|---|---|
| `--radius-control` | 0.375rem (`rounded-md`) | buttons, fields, toggles, tabs, nav items, square chips |
| `--radius-popover` | 0.375rem (`rounded-md`) | menus, popovers, tooltips, suggestion lists |
| `--radius-surface` | 0.5rem (`rounded-lg`) | cards, panels, dialogs, tiles |
| `--radius-box` | surface × 0.75 (`rounded-md`) | a box in a page: an alert, a framed table, a dropzone |
| `--radius-panel` | surface × 1.5 (`rounded-xl`) | the command palette, the floating panel |
| `--radius-sheet` | surface × 2 (`rounded-2xl`) | a bottom sheet's top, the bulk action bar |

Pills, avatars, switches and progress bars stay round (`rounded-full`); a focus frame's
small corner (`rounded-sm`) stays too. The utilities are `rounded-control`,
`rounded-s-control`, `md:rounded-surface` and so on; `cn` merges them like the steps.

## Shadows

| Role | Default (was) | Used by |
|---|---|---|
| `--shadow-raised` | `shadow-sm` | cards, fields, a switch's knob |
| `--shadow-float` | `shadow-md` | buttons over a photo or a map |
| `--shadow-overlay` | `shadow-lg` | menus, popovers, sheets, the nav drawer |
| `--shadow-dialog` | `shadow-xl` | a full-screen dialog, the tour, a chart's tooltip |
| `--shadow-panel` | `shadow-2xl` | the command palette, the floating panel |

A flat design sets all five to `none`.

## Controls

`--spacing-control-x` and `--spacing-control-y` (0.75rem and 0.5rem) are a medium
button's and a text field's padding, so the two keep one height. `--font-weight-button`
(500) is a button's weight. `--button-case` and `--button-tracking` are a boxed button's
case and letter spacing; unset, a button inherits both. A text-link button keeps its
sentence's case. At Large and Extra large every control still reaches 48 px.

## Small capitals

Labels, table heads, badges and menu headings are set in capitals with a little tracking
(`caps tracking-caps`, a badge `tracking-caps-wide`). A design without capitals sets
`--caps-case: none` and both trackings to `normal`. A screen reader reads the words as
written either way.

## Focus

`--focus-ink` is the colour of the focus frame and a field's focus line: the brand unless
the design names its own. It must stand 3:1 against the page and the card it sits on
(WCAG 2.4.13); `auditPalette` does not measure it. A frame on a filled brand control stays
`--brand-contrast`, and a toned one (danger, info, success) its tone.

## Icons

The kit draws lucide-react icons, which the app installs (a peer dependency), so one
provider reaches the kit's icons and the app's: `<LucideProvider strokeWidth={1.5}>` for a
finer line. A component that sets its own stroke keeps it. The kit cannot swap in another
icon set.

## Mail

server-kit 0.39's `MailBrand` lays every mail out as the company's card: the logo (an https
PNG), a rule and a button in the brand colour, the typeface stack, the button's corners,
and a footer with the address and the imprint and privacy links per language. Set it once
at startup with `use_mail_brand(brand)`; it reaches the kit's own mails (sign-in links, the
admin's test mail, the legal notices) as well as the app's. Pass the palette's `--brand`
and `--brand-contrast`, so the button's label already reads; under 4.5:1 is refused.

## All at once

The app's stylesheet, after the kit's tokens:

```css
@import "tailwindcss";
@import "@eifi1/ui-kit/tokens.css";

@theme {
  --font-sans: "Corporate Sans", ui-sans-serif, system-ui, sans-serif;
}

:root {
  --radius-control: 0;          /* square buttons and fields */
  --radius-popover: 2px;
  --radius-surface: 4px;        /* boxes 3px, panels 6px, sheets 8px */
  --shadow-raised: none;        /* flat cards */
  --spacing-control-y: 0.625rem;/* taller controls */
  --font-weight-button: 600;
  --button-case: uppercase;
  --button-tracking: 0.04em;
  --caps-case: none;            /* no capitals in labels */
  --tracking-caps: normal;
  --tracking-caps-wide: normal;
}
```

Keep the rule after the import. The corners, padding, weight and tracking are Tailwind
theme values, which an unlayered rule beats wherever it stands; the shadows and
`--focus-ink` are declared plainly in the kit's stylesheet, so only a later rule replaces
them.

## What a design cannot reach

- A component's own layout: its spacing inside, its sizes, what it shows.
- Another icon set.
- A per-tenant design in one app: one design per app. `applyTokenSet` paints any palette,
  but corners and the rest are one stylesheet.
