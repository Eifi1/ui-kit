# Adopting `@eifi1/ui-kit` 0.73 (and `eifi1-server-kit` 0.39)

ui-kit 0.73 is two things in one release (Marcel, 2026-12-11: "Altlasten und das hier in einem"): the removal
of what 0.72 deprecated, and a corporate design's levers — corners, shadows, a control's padding, a button's
type, small capitals and the focus colour as variables an app sets, and server-kit 0.39's branded mail. The
guide is [corporate-design.md](corporate-design.md). An app that sets none of the new variables looks exactly
as it did on 0.72: every default is the Tailwind step the components drew before, held by a test against
Tailwind's own theme.

## Must change (breaking)

**What 0.72 deprecated is gone**, as `adopt-0.72.md` announced. Searched on 2026-12-11 in keksdose,
Kurvenschmiede, Staunlabor and kastlan, every local branch and `origin`: none imports one.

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

- **keksdose** `frontend/src/shared/components/__tests__/date-field-format.test.tsx:108` expects
  `focus:ring-brand` on DateField's parts: it becomes `focus:ring-focus-ink`.
- **keksdose** `frontend/src/features/admin/__tests__/support-panel-filters.test.tsx:37–38` holds that a
  filter chip is not in capitals by `not.toMatch(/uppercase/)`. It stays green, but a chip with `caps` would
  pass it too: match `/\b(uppercase|caps)\b/`.
- **keksdose** `frontend/src/features/reports/__tests__/spending-tab.test.tsx:86, 300, 319` finds a chart's
  card (the kit's `Card` under `ChartCard`) by `closest("div[class*='rounded-lg']")`, and
  `frontend/src/features/tour/__tests__/tours-page.test.tsx:336, 338, 356, 474` finds a tour's card
  (`TourCatalogue`'s `Card`) by `closest("div.rounded-lg")`. Both fail on 0.73: the card is
  `rounded-surface`. Finding the card by its role or its text instead keeps the test off the next rename.
- **Kurvenschmiede** `frontend/src/shared/ui/widget.test.tsx:12` holds that StatTile's label `ω₀` is not in
  capitals by `closest(".uppercase")` being null. It stays green, but a label in `caps` would pass it too:
  `closest(".uppercase, .caps")`.

Staunlabor and kastlan read none of these. An app's own `className` on a kit component still wins: `cn`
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
