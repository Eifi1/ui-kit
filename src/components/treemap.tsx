// A tile chart ("treemap"): one rectangle per node, its AREA the node's share of what
// is drawn. Lifted out of keksdose's reports, where five cards drew it (spending by
// group and by category, net worth by account and by type, allocation, payees, food
// groups) — every domain word is gone and every string it could print is a prop.
//
// It uses the kit's own chart shell (`ChartContainer`, `ChartTooltipContent`) and the
// kit's own ink rule (`textOn`), so it re-skins with the palette like every other
// chart. The one thing it cannot take from a CSS var is the tile colour: the label ink
// is MEASURED against the fill, and a `var(--chart-3)` string measures as nothing — see
// `useChartTokenHex` below for how the concrete hex is found instead.
//
// Since 0.52 a node can hold `children`: a group, drawn as a labelled frame round its
// tiles (keksdose dev #642, shops by chain). Where every node is drawn is the map's own
// layout (treemap-layout.ts), not recharts': see "Groups: a frame round their tiles".
// Since 0.55 it draws them itself too, and recharts' `<Treemap>` is gone from it: see
// "The picture".
import {
  cloneElement,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentProps, ComponentPropsWithoutRef, KeyboardEvent, ReactElement, ReactNode } from "react";
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "./chart";
import { CHART_ROLES, PALETTE_HEX, PALETTE_SIZE, lerpHex, textOn } from "../theme/chart-palette";
import { resolveChartColor, useChartEdge, useEdgesInForce, type ChartEdges } from "./chart-edge";
import { parseHex } from "../theme/color";
import { dirOf, rovingTarget, type Direction } from "../lib/direction";
import { returnFocus } from "../lib/focus-left";
import { useDismissLayer } from "../hooks/use-dismiss";
import { shareFormat } from "../lib/share-format";
import { cn } from "../lib/cn";
import { useTextSize } from "../theme/text-size";
import { chartHeightProps, type ChartHeight } from "./chart-height";
import { formatWithMinus } from "../lib/minus";
import { prefersReducedMotion } from "../lib/reduced-motion";
import { useKitLabels, useKitLocale, type LabelOverride } from "../i18n/kit-labels";
import { DEFAULT_TREEMAP_LABELS, type TreemapLabels } from "./treemap-labels";
import { groupBody, layoutTreemap, type Placed } from "./treemap-layout";

/**
 * One tile.
 *
 * `value`, not keksdose's `total`: a treemap's areas are not always money (keksdose
 * already sizes one by transaction COUNT), and `value` is the word every other chart
 * in recharts uses for the number a mark is sized by. Migrating is a rename at the
 * mapping step — `{ id, name, value: row.total }`.
 */
export interface TreemapNode {
  /** Stable key, handed back by {@link TreemapProps.onNodeClick} and
   *  {@link TreemapProps.nodeNote}. Names can collide; ids must not among a group's own
   *  nodes (or the top's). A group and a tile inside it may share one — chain 12 and shop
   *  12 from two tables — and `onNodeClick`'s `groups` tells them apart (0.52). */
  id: string;
  name: string;
  /** The tile's area. A node whose value is not a positive finite number is NOT
   *  drawn — an area cannot be negative, and a squarified layout handed a negative size
   *  draws nonsense rather than refusing it. Saying so is the caller's job: a group that
   *  vanishes silently between two views of the same data is a bug report.
   *
   *  A GROUP's own `value` is not read: its area is its drawn children's together. Pass
   *  that sum — the field stays required so that every reader of a `TreemapNode[]` keeps
   *  a `number`. */
  value: number;
  /** Overrides the by-index palette colour for this tile — e.g. to paint every child
   *  in its parent group's colour, so the groups stay legible in one picture. A
   *  concrete `#rrggbb` or a bare `var(--chart-N)` keeps the label ink measured — so
   *  does `CHART_ROLES.other` (`var(--chart-muted)`), the colour for a "rest" bucket,
   *  which should not wrap round to a hue the reader matches to a real node;
   *  anything else (another var, a `color-mix()`) gets `currentColor` ink, because
   *  there is nothing to measure — set `labelColor` then.
   *
   *  On a group, the colour of every tile inside it that sets none (0.52): keksdose's
   *  "hue = chain" is a `fill` per chain. A group left without one takes the ramp by its
   *  index, as a tile does, and hands that down; its frame is drawn in the page's own
   *  colours whatever it is. */
  fill?: string;
  /** The label's ink, for a `fill` the kit cannot measure (a `var()` or `color-mix()`):
   *  keksdose's recency plot fills with `color-mix(in srgb, var(--chart-1) N%,
   *  transparent)`, where `currentColor` put dark page text on full-strength indigo
   *  (~1.5:1). Wins over the measured ink when given. A tile that takes its group's
   *  `fill` takes the group's `labelColor` with it; one with a `fill` of its own, or one
   *  that `shade` turns into another colour, is measured again. */
  labelColor?: string;
  /**
   * The tile's colour strength, 0–1 (0.52): its `fill` mixed into the card's colour
   * (`--bg-surface`) as a concrete hex, `1` the full hue. For a second, ordered quantity
   * on top of the hue — keksdose's recency steps (1, 0.78, 0.55) over the chain's hue —
   * without a `color-mix()`: the result is measured like any hex, so the label ink stays
   * automatic and no `labelColor` is needed. keksdose found a tile under ~0.55 stops
   * reading as its hue and passes for the muted "other" (#642).
   *
   * Only a fill the kit can measure is shaded (a hex, a bare `var(--chart-N)` or another
   * bare token), and only on a page that declares `--bg-surface` as a hex; anything else
   * keeps its full hue. On a group, the default for its tiles, as `fill` is.
   */
  shade?: number;
  /**
   * Makes this node a GROUP (0.52, keksdose dev #642: "Is there already a distinction
   * between shop and chain?"): a labelled frame, its name in a band along the top, its
   * tiles laid out inside it by the map's own layout, each at its share of the whole
   * picture (see "Groups: a frame round their tiles"). Groups nest. A group with nothing
   * drawable inside is not drawn; an empty array is a tile.
   *
   * The frame is in the page's colours (the well, `--bg-surface-2`, under
   * `--text-primary`, at least 7.4:1 in every preset and contrast), and under More
   * contrast it is outlined in `--chart-ink` as a pale tile is. Its band is drawn only
   * where the group has the room for it — see `TreemapCell`.
   */
  children?: readonly TreemapNode[];
}

/**
 * Everything a `<div>` takes reaches the chart's root (`ChartContainer`), so a test id
 * or a `data-tour` anchor can find it. `children` is the chart's own.
 *
 * The root is a `role="figure"` (0.52, refactor audit 2026-10-30, DSP-5): name it with
 * `aria-label` ("Spending by category"), and say what it shows with {@link
 * TreemapProps.description}.
 */
export interface TreemapProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  data: readonly TreemapNode[];
  /**
   * Formats a node's value in the tooltip. Handed the node's SHARE of what is drawn
   * (0–1) as a second argument, because a tile is read for how big it is relative to
   * the rest, and "€412.30" alone makes the reader estimate that ratio off the areas.
   * The share is `undefined` when the drawn total is not positive.
   *
   * A tile's and a group's accessible name (`labels.tile`, `labels.group`, 0.52) says the
   * value too, asked of the formatter as the tooltip asks it, share and all, and its text
   * is used; markup is said as the bare number. The name says the share itself, so a
   * formatter that writes it into its text has it said twice — say so with
   * {@link TreemapProps.shareInValue}.
   *
   * Default: the bare number through `Intl.NumberFormat` in the provider's locale (0.52,
   * DOC-10: before, the runtime's). A host with a currency passes this — the kit knows
   * none.
   */
  valueFormatter?: (value: number, share: number | undefined) => ReactNode;
  /**
   * The `valueFormatter`'s text already says the share ("CHF 412.30 · 12%"), so a tile's
   * and a group's accessible name leave their own " (12%)" out (0.53, keksdose after 0.52):
   * the map hands `labels.tile` and `labels.group` the share as `""`, and every catalogue's
   * template drops it there, in its own typography. Before, the only way out was to replace
   * both templates, and with them the kit's seven catalogues. The tooltip is the same either
   * way: it prints what the formatter prints. A formatter whose value is markup is said as
   * the bare number, so its share is then not said at all.
   *
   * Default `false`: the name says the share.
   */
  shareInValue?: boolean;
  /**
   * What the map SHOWS, in a sentence — "Rent is three fifths of the month." — the
   * figure's accessible description (0.52, DSP-5). Not drawn; a caption the eye should
   * read too belongs in the page.
   */
  description?: string;
  /** Per-map strings over `<UiKitProvider labels={{ treemap }}>`. */
  labels?: LabelOverride<TreemapLabels>;
  /** Chart height: a CSS length (`"20rem"`, `"min(20rem, 50dvh)"`), a Tailwind class,
   *  or px. Default `"20rem"` — 320 px at Normal, growing with the text size like the
   *  labels in the tiles (0.32, docs/text-size-harmonization.md §10.10). */
  height?: ChartHeight;
  /**
   * A tile was activated — by click, or by Enter/Space on a focused tile. Setting this
   * makes every tile a `role="button"`.
   *
   * Either way every tile is reachable (0.52, DSP-5): ONE tab stop for the map, the
   * arrows (←/→ along the reading direction, ↓/↑), Home and End between tiles in the
   * order given, each named "name: value (share)" (`labels.tile`) — a `role="img"` to read
   * when nothing listens, as PieChart's slices. Before, a map nobody clicked was nothing
   * to a screen reader, and a clickable tile said its name alone, one tab stop each.
   *
   * In a map with groups (`TreemapNode.children`, 0.52) the walk is the data's own order,
   * depth first: a group's frame, then its tiles, then the next group. A frame is named
   * by `labels.group` ("Interspar, group: €1,240 (40%)"), a tile inside one by
   * `labels.inGroup` round its own name ("Rankweil: €412 (12%), in Interspar"). Only
   * tiles reach this callback (a frame reaches `onGroupClick`); a tile inside a group is
   * handed a third argument, the ids of its groups, outermost first. Optional in the type,
   * so a forwarder calling this with two arguments still type-checks — and absent for a
   * tile at the top, so a flat map calls it exactly as before.
   */
  onNodeClick?: (id: string, name: string, groups?: readonly string[]) => void;
  /**
   * A group's frame was activated — by click on its band or margin, or by Enter/Space on
   * the focused frame (0.52). Setting this makes every frame a `role="button"`; without it
   * a frame is a `role="img"`, still a stop of the map's keyboard so its total is heard.
   * `groups` as for {@link TreemapProps.onNodeClick}: the groups round this one, passed
   * only for a group inside another.
   */
  onGroupClick?: (id: string, name: string, groups?: readonly string[]) => void;
  /**
   * The node names are the user's own data (payees, not categories): the tile labels
   * and the whole tooltip bubble get `data-private`, the same attribute the kit's
   * `Tooltip redact` and `ChartTooltipContent`'s value cell carry, so the host's one
   * privacy rule reaches them. Off by default — a category name is a label of the app.
   *
   * Every tile is tagged as a whole too, clickable or not (0.52): its accessible name
   * (`labels.tile`) says the name and the value, in an attribute a host's redaction
   * reaches only through the tag.
   *
   * - `true`: every node — the tiles, and a group's frame (its `<g>` and its band's name)
   *   and tooltip bubble too.
   * - `"tiles"` (0.53, keksdose after 0.52): the tiles as `true` tags them, and no group —
   *   for groups that are public names over private ones, as chains (Migros, Coop) over
   *   the shops a user paid. Its frame's band, its frame and its bubble's name are
   *   untagged, and so is the frame's accessible name (`labels.group`), which says the
   *   group's TOTAL: use it only where the groups' names and totals are not the private
   *   part. The bubble's value cell is tagged whatever this says, as in every chart.
   *   A tile's name still says its group's (`labels.inGroup`), under the tile's tag.
   */
  redactNames?: boolean | "tiles";
  /**
   * A second, smaller line under a tile's label — one extra figure per node that the
   * name cannot carry (a year-on-year `+12%`, `new`). Return `undefined` for a node
   * with nothing to add. Never tagged `data-private`: a ratio reveals no amount.
   *
   * ON THE TILE rather than in the tooltip, for two reasons. The tooltip identifies a
   * node by name or by raw value, so a per-node note would be keyed on an amount (two
   * nodes of equal size would swap notes). And a tooltip is a pointer affordance: a
   * phone never hovers, so a figure that only exists on hover does not exist there.
   *
   * Asked for tiles only: a group's band holds its name and nothing else.
   */
  nodeNote?: (id: string) => string | undefined;
  /**
   * Draw each tile's value on the tile, as a second, smaller line under its name (0.64,
   * keksdose live #517): the `valueFormatter`'s text, the one the tooltip prints ("CHF 412.30
   * · 12.0%"), or the bare number without one. A phone never hovers and a tap on a tile
   * drills in, so an amount only in the tooltip was never seen there.
   *
   * Tagged `data-private`, as the tooltip's value cell is, whatever `redactNames` says. Drawn
   * only where the tile has the room for it WHOLE: an amount is dropped rather than
   * ellipsised, since a clipped "CHF 41…" says a wrong figure; a tile too small keeps its
   * name. A value the formatter gives as markup is not drawn (an SVG text holds none). With
   * {@link TreemapProps.nodeNote} the note goes on a third line where the tile has it, and
   * the value keeps the second. A group's band keeps its name alone.
   *
   * Default `false`.
   */
  showValues?: boolean;
  /**
   * Draw at most this many tiles (the first N drawable nodes, in the order given —
   * sort first). Unbounded by default. A tile under ~44x20px has no room for a label,
   * and a map made of unlabelled rectangles answers nothing; around 24 is where the
   * smallest tile of a skewed series reaches that floor on a phone-width card. The
   * caller owns the "N more not shown" line, since it knows how many it passed.
   *
   * With groups, the tiles are counted across them in the order given, depth first; a
   * group left with none is not drawn, and a group's frame is not a tile.
   */
  maxTiles?: number;
  /**
   * The categorical ramp tiles take by index, as concrete hex. Default: the page's
   * live `--chart-1…8` tokens (see `useChartTokenHex`), cycled after eight like
   * `paletteFor` (0.49). Pass one when the host
   * already holds the active palette — e.g. `createFixedPalette`'s `useChartHex()` —
   * so a caller colouring a legend beside the map is guaranteed the same list.
   */
  colors?: readonly string[];
  /**
   * How tiles are parted (0.51.6, keksdose dev #642, Marcel: "The borders do not look
   * nice when changing from tile to tile. Can this be uniform black?" — and then, on the
   * contrast rule that would go with it: follow the contrast setting).
   *
   * - `"auto"` (default): `"uniform"` at Standard contrast, `"contrast"` while More
   *   contrast is in force (`<html data-contrast="more">`: the reader chose it, or chose
   *   System on a device that asks for more). Followed live.
   * - `"uniform"`: one 2px gutter in the page's ground colour (`--bg-page`, near-black
   *   in the dark theme) round every tile, and nothing else. Tiles always abut, so the
   *   gutter parts them; each tile is named by its label.
   * - `"contrast"`: the 0.49 rule. The gutter is the card's colour (`--bg-surface`),
   *   and a tile whose hue is under 3:1 against the card gets a 1px ink edge inside it
   *   (WCAG 1.4.11, `useChartEdge`). In the dark theme that ink is light, so some tiles
   *   carry a white outline and their neighbours none — the unevenness #642 saw, and
   *   the price of the edge for a reader who asked for it.
   */
  edges?: TreemapEdges;
}

/** {@link TreemapProps.edges}. The switch itself is chart-edge's `useEdgesInForce`,
 *  which SeriesChart's bars and areas follow too since 0.52 (DSP-18). */
export type TreemapEdges = ChartEdges;

// ── The categorical ramp, as concrete hex ──────────────────────────────────
//
// The label ink is measured against the tile's fill, so the fill has to be a colour
// and not a reference to one. keksdose read it from its palette STORE, which is an
// app object the kit cannot import. What the kit does own is the token layer: whether
// a palette arrives through `applyTokenSet` (inline properties on <html>) or through
// tokens.css (`:root` / `.dark`), the resolved `--chart-N` on <html> is the colour
// every other chart on the page is being painted with. So that is what is read, and
// re-read whenever <html>'s class or style changes — which is exactly when a theme
// toggle or a palette switch lands.

const CHART_TOKENS = PALETTE_SIZE;

/** The resolved ramp, and after a `|` the card's colour, joined into ONE string so
 *  `useSyncExternalStore` compares a primitive: a fresh array per read would never be
 *  `Object.is`-equal to the last and would re-render forever. */
function readChartTokens(): string {
  const root = document.documentElement;
  const fallback = root.classList.contains("dark") ? PALETTE_HEX.dark : PALETTE_HEX.light;
  const style = getComputedStyle(root);
  const ramp = Array.from({ length: CHART_TOKENS }, (_, i) => {
    const v = style.getPropertyValue(`--chart-${i + 1}`).trim();
    // An unresolved token (a host that never loaded tokens.css, a test DOM) falls
    // back to the built-in ramp for the current theme rather than to no colour.
    return parseHex(v) ? v : fallback[i];
  }).join(",");
  // The card, which `TreemapNode.shade` mixes a hue into (0.52). No fallback: a page that
  // declares no `--bg-surface` hex leaves nothing to mix into, and the tile keeps its hue.
  const card = style.getPropertyValue("--bg-surface").trim();
  return `${ramp}|${parseHex(card) ? card : ""}`;
}

function subscribeChartTokens(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style", "data-theme"],
  });
  return () => observer.disconnect();
}

const SERVER_TOKENS = `${PALETTE_HEX.light.join(",")}|`;

interface ChartTokens {
  ramp: readonly string[];
  /** `--bg-surface` as hex, or null when the page declares none. */
  card: string | null;
}

function useChartTokenHex(): ChartTokens {
  const joined = useSyncExternalStore(subscribeChartTokens, readChartTokens, () => SERVER_TOKENS);
  // One object per reading, not per render: the map's nodes are memoised on it.
  return useMemo(() => {
    const [ramp = "", card = ""] = joined.split("|");
    return { ramp: ramp.split(","), card: card || null };
  }, [joined]);
}

const CHART_TOKEN_REF = /^var\(\s*--chart-(\d+)\s*\)$/;

/**
 * The hex a tile fill measures as: the fill itself when it is hex, the live token when
 * it is a bare `var(--chart-N)` (what `paletteFor` returns), otherwise null. Without
 * the token case a hand-built recharts map coloured with the kit's own `paletteFor`
 * got `currentColor` ink — dark page text on dark indigo in the light theme.
 */
function measurableFill(fill: string, tokens: readonly string[]): string | null {
  if (parseHex(fill)) return fill;
  const m = CHART_TOKEN_REF.exec(fill.trim());
  const hex = m ? tokens[Number(m[1]) - 1] : undefined;
  if (hex && parseHex(hex)) return hex;
  // Any other bare token the page declares — `var(--chart-muted)` for a rest bucket,
  // `var(--chart-9)`, a money colour — read off <html> as it resolves.
  if (typeof document === "undefined") return null;
  return resolveChartColor(fill, getComputedStyle(document.documentElement));
}

// ── What a tile reads from its map ───────────────────────────────────────
//
// 0.52 (refactor audit 2026-10-30, DSP-22): every tile resolved the token ramp, the ink
// edge and the edge rule itself — three stores, each with a MutationObserver on <html>, so
// 72 on keksdose's 24-tile maps, and up to 29 custom properties re-read on every render of
// every tile. `Treemap` resolves them once and hands them to every tile it draws; a
// TreemapCell drawn in a caller's own recharts `<Treemap>` has no map above it and
// resolves its own.

interface TileContext {
  tokens: readonly string[];
  edgeFor: (fill: string | undefined) => string | undefined;
  edges: "uniform" | "contrast";
  /** The map's keyboard (DSP-5): absent for a standalone cell. */
  keys?: TileKeys;
  /** The pointer is on the node at `path`: what the map's tooltip says, standing where the
   *  node is drawn. Absent for a standalone cell, whose tooltip is its recharts map's. */
  hover?: (path: string) => void;
  /** The tile's value as text, under `showValues` (0.64): absent otherwise, and for a cell
   *  drawn on its own. */
  value?: (path: string) => string | undefined;
}

/**
 * Keyed by a node's PATH (`MapNode.path`), not its id: a group and a tile may share an id
 * — chain 12 and shop 12 come from two tables — and keyed by id the map had two tab stops,
 * the frame said the tile's name and the arrows stuck (0.52 code review of treemap.tsx,
 * finding 3).
 */
interface TileKeys {
  /** A tile's or a group's accessible name (`labels.tile`, `labels.group`). */
  name: (path: string) => string | undefined;
  onFocus: (path: string) => void;
  /** A node's element as it mounts (and `null` as it goes): the map sets its `tabindex` and
   *  gives it back the focus its previous element held (see the map's keyboard). */
  register: (path: string, element: SVGGElement | null) => void;
  /** Moves focus for an arrow, Home or End pressed on node `path`; `false` for any other key. */
  move: (path: string, event: KeyboardEvent<SVGGElement>) => boolean;
}

// ── Groups: a frame round their tiles ─────────────────────────────────────
//
// 0.52 (keksdose dev #642). A group is a frame with its name in a band along the top, its
// tiles inside it. recharts lays nested data out edge to edge, with no room for a band, so
// the map lays it out ITSELF (treemap-layout.ts): squarified as recharts does it, each
// group given its frame's area on top of its tiles' — so a tile's area stays its share of
// the picture in any group (0.52 code review of treemap.tsx, finding 1) — and computed up
// front from the drawn nodes and the chart's size. Before, a group's cell made the room
// during render and left it in a module cache for its children's cells, which held only
// while recharts rendered a group before its children (finding 8).
//
// ── The picture ───────────────────────────────────────────────────────────
//
// 0.55 (held back from 0.53's code review): the map draws its nodes itself, an `<svg>` of
// its own tiles in the order its keyboard walks them (`TreemapPlot`), with its own bubble
// beside it (`TreemapTooltip`). Up to 0.54 recharts' `<Treemap>` still rendered each node's
// cell and the tooltip, and the map worked round it at every turn: recharts laid the nodes
// out again for nothing, keyed each by where IT had put it (so new data remounted the tile
// holding the focus), anchored its bubble at the rectangle IT had laid out (so the map
// stood it again), and brought its chart store along — about 240 kB of recharts, minified,
// on a page whose one chart is a map. What stays is the shell every chart is drawn in,
// `ChartContainer`.

// ── Tile ──────────────────────────────────────────────────────────────────

/** The name's size in px at Normal; a tile draws it × the text size's scale (§10.10), and
 *  every distance below that is measured in lines grows with it. */
const LABEL_FONT_SIZE = 12;
/** The optional second line, a step down from the name so the tile reads name-first. */
const NOTE_FONT_SIZE = 11;

/**
 * Fit a label to its tile: the text itself when it fits, an ellipsised head when it
 * does not, `null` when not even three characters would. Without this a long name ran
 * on across its neighbours and collided with THEIR labels. 0.58em is the average
 * advance of a UI sans at this weight; it only needs to be close, since the tile keeps
 * 6px of padding either side. The full name stays in the tooltip.
 */
export function fitLabel(name: string, boxWidth: number, fontSize: number): string | null {
  const max = Math.floor((boxWidth - 12) / (fontSize * 0.58));
  if (max < 3) return null;
  return name.length <= max ? name : `${name.slice(0, max - 1).trimEnd()}…`;
}

/** A tile's text, painted over a halo in its tile's colour (see `TreemapCell`). */
const haloOf = (halo: string) => ({
  stroke: halo,
  strokeWidth: 2.5,
  strokeLinejoin: "round" as const,
  paintOrder: "stroke",
});

/** A band's name: the page's text on the well, 8.2:1 at the least in every preset, 7.4:1
 *  under More contrast (measured 0.52) — no halo, nothing to stand out from; `none`
 *  against the inherited chart stroke. */
const BAND_INK = { fill: "var(--text-primary)", stroke: "none" };

/** What recharts hands a `content` element for each node, plus the three options the
 *  chart forwards. Everything optional because recharts clones the element it was
 *  given and fills the geometry in — the element as written carries only the options. */
export interface TreemapCellProps {
  depth?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  fill?: string;
  /** See {@link TreemapNode.labelColor}; recharts hands each node's fields to its cell. */
  labelColor?: string;
  id?: string;
  /** Called with `groups` as its third argument when the cell has any; see
   *  {@link TreemapProps.onNodeClick}. */
  onNodeClick?: (id: string, name: string, groups?: readonly string[]) => void;
  /** A group's cell's click; see {@link TreemapProps.onGroupClick}. */
  onGroupClick?: (id: string, name: string, groups?: readonly string[]) => void;
  /** The ids of the groups round the node, outermost first. `Treemap` gives it every tile
   *  it draws; a cell drawn in a caller's own map has it if the data does. */
  groups?: readonly string[];
  /** The node's place in the tree, which `Treemap` gives every tile it draws: its key in
   *  the map's keyboard, where an id may repeat between a group and a tile. */
  path?: string;
  /** Filled in by recharts for a GROUP: the nodes laid out inside it. A cell with
   *  children draws a frame, not a tile (0.52). */
  children?: readonly object[] | null;
  /** See {@link TreemapProps.redactNames}: `"tiles"` tags a cell with no `children`, and
   *  leaves a group's frame and band untagged (0.53). */
  redactNames?: boolean | "tiles";
  nodeNote?: (id: string) => string | undefined;
  /** The page's reading direction, which `Treemap` reads off its own root. In `rtl`
   *  the label stands in the tile's top RIGHT corner and is shaped right-to-left, so a
   *  clipped name ends in its ellipsis on the reading end. Default `ltr`. */
  dir?: Direction;
  /** See {@link TreemapProps.edges}. Default `auto`. Read by a cell drawn on its own; a
   *  `Treemap` hands its tiles its own `edges`. */
  edges?: TreemapEdges;
}

/**
 * One tile, for a caller drawing its own recharts `<Treemap>`: the `content` that gives it
 * the map's label rules. `Treemap` itself draws the same tile (0.55, "The picture").
 *
 * recharts' default cell inherits the chart-level `stroke`, an SVG presentation
 * attribute that lands on the `<svg>` root and cascades into the label — so the glyphs
 * were painted with a 1px outline ON TOP of themselves, which reads as blur. This cell
 * draws its own label with a halo in the TILE colour painted BEHIND the fill
 * (`paint-order: stroke`), which defeats any inherited stroke and keeps the text solid
 * where it overlaps a lighter or darker part of its own tile.
 *
 * Drawn on its own it is a stop only as a button (`onNodeClick`), named by `name`; a
 * `Treemap`'s tile is one stop of the map's keyboard, named with its value and share
 * (0.52).
 *
 * A node with `children` is a GROUP (0.52): the cell draws a frame in the well's colour
 * (`--bg-surface-2`), with the group's name in a band along its top where the group has
 * the room (61px at Normal, treemap-layout's `BODY_SHARE`). In a caller's own nested
 * recharts `<Treemap>` the group's tiles are drawn where recharts lays them, over the
 * frame — only `Treemap` makes the room, laying them out in the frame's body.
 */
export function TreemapCell(props: TreemapCellProps) {
  // A cell with no `Treemap` above it resolves what the map would have handed it.
  const tokens = useChartTokenHex().ramp;
  const edgeFor = useChartEdge();
  const edges = useEdgesInForce(props.edges ?? "auto");
  const map = useMemo(() => ({ tokens, edgeFor, edges }), [tokens, edgeFor, edges]);
  return <Tile {...props} map={map} />;
}

function Tile({
  depth,
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  name,
  fill,
  labelColor,
  id,
  onNodeClick,
  onGroupClick,
  groups,
  path,
  children,
  redactNames,
  nodeNote,
  dir = "ltr",
  map,
  place,
}: TreemapCellProps & { map: TileContext; place?: Placed }) {
  // Before the early return: a hook has to run on every render of the cell.
  const { scale } = useTextSize();
  const { tokens: tokenHex, edgeFor, edges, keys } = map;
  // Depth 0 is recharts' synthetic root, which spans the whole chart; the map draws none.
  if (!depth) return null;
  // In a Treemap, where the map's layout puts the node; on its own, where recharts laid it.
  const box = place?.box ?? { x, y, width, height };
  // Whole pixels: a rect on a half pixel renders its edge across two half-lit
  // columns, and the text baseline inherits that blur.
  const px = Math.round(box.x);
  const py = Math.round(box.y);
  const pw = Math.round(box.width);
  const ph = Math.round(box.height);
  const isGroup = children != null && children.length > 0;
  const group = !isGroup
    ? undefined
    : place?.body
      ? { banded: place.banded ?? false, body: place.body }
      : groupBody({ x: px, y: py, width: pw, height: ph }, scale);
  const tileFill = fill ?? "var(--chart-1)";
  const measured = measurableFill(tileFill, tokenHex);
  const ink = labelColor ?? (measured ? textOn(measured) : "currentColor");
  // `contrast`: a tile in a hue under 3:1 against the card gets a 1px ink edge inside
  // the gutter (WCAG 1.4.11, anyplot's rule); a hue that clears it stays bare.
  // `uniform`: no per-tile edge; every tile is parted by the same gutter.
  // A group's frame is the well, 1.09–1.24:1 from the card in every preset and contrast
  // (measured 0.52): under `contrast` it always takes the edge.
  const edge =
    edges !== "contrast" ? undefined : group ? CHART_ROLES.outline : measured ? edgeFor(measured) : undefined;
  // The halo only on an OPAQUE fill we could measure. A translucent fill (a
  // `color-mix(… transparent)`) composited twice — once as the tile, once as the halo
  // over it — draws a darker ring round every glyph, which read as doubled text on the
  // faded tiles. `none` still overrides the inherited chart `stroke`.
  const halo = measured ? tileFill : "none";
  // Below ~44x20 there is no room for a readable word, so no label at all rather than
  // a one-letter stub bleeding over the tile edge. A group's name only in its band.
  const labelSize = LABEL_FONT_SIZE * scale;
  const noteSize = NOTE_FONT_SIZE * scale;
  const roomForName = group ? group.banded : pw >= 44 * scale && ph >= 20 * scale;
  const label = roomForName ? fitLabel(name ?? "", pw, labelSize) : null;
  // Only under a label that is itself drawn — a stray "+12%" on an unnamed rectangle
  // names nothing — and only where a second baseline fits: the note's baseline sits
  // 29px down and an 11px glyph hangs ~2px below it, so 36 leaves the same ~5px under
  // the note that the label keeps under itself at the 20px floor. Never in a band.
  //
  // The value (0.64, `showValues`) takes that second line before a note, and only WHOLE: a
  // clipped amount says a wrong figure. A note then goes a line lower (43px, so 50 leaves the
  // same ~5px under it).
  const rawValue = !group && path != null && map.value ? map.value(path) : undefined;
  const value =
    label != null && rawValue != null && ph >= 36 * scale && fitLabel(rawValue, pw, noteSize) === rawValue
      ? rawValue
      : null;
  const noteLine = value != null ? 43 : 29;
  const rawNote = !group && id != null && nodeNote ? nodeNote(id) : undefined;
  const note =
    label != null && rawNote != null && ph >= (noteLine + 7) * scale ? fitLabel(rawNote, pw, noteSize) : null;
  // The label's START edge, 6px in from the tile's. The tiles themselves are laid out
  // physically (the plot is not mirrored, see `ChartContainer`) and the chart's SVG is
  // pinned `ltr`, so the direction is set on each <text> explicitly: `start` is then
  // the right end in RTL, and the label grows leftwards from the tile's right edge.
  const textX = dir === "rtl" ? px + pw - 6 : px + 6;
  // A tile's click is `onNodeClick`, a frame's `onGroupClick`. The groups go along only
  // when there are any, so a flat map calls back exactly as it did before 0.52.
  const click = group ? onGroupClick : onNodeClick;
  const activate =
    id != null && click
      ? () => (groups && groups.length > 0 ? click(id, name ?? "", groups) : click(id, name ?? ""))
      : undefined;
  // Inside a Treemap every tile and frame is a stop of the map's one roving tab stop,
  // named with its value and share; a standalone cell is a stop of its own only when it
  // is a button.
  const roving = path != null && keys ? keys : undefined;
  const focusable = roving !== undefined || activate !== undefined;
  // `"tiles"` (0.53, keksdose after 0.52) leaves a group's frame and band untagged: its
  // groups are public chain names, and its blur on `[data-private]` blurred them with the
  // payees. A truthy test on the union would have tagged them still.
  const redact = redactNames === true || (redactNames === "tiles" && !group);
  const onKeyDown = focusable
    ? (e: KeyboardEvent<SVGGElement>) => {
        if (roving?.move(path!, e)) {
          e.preventDefault();
          return;
        }
        if (!activate || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        activate();
      }
    : undefined;
  return (
    <g
      ref={roving ? refFor(roving.register, path!) : undefined}
      onClick={activate}
      onKeyDown={onKeyDown}
      onFocus={roving ? () => roving.onFocus(path!) : undefined}
      onMouseEnter={map.hover && path != null ? () => map.hover!(path) : undefined}
      // A clickable tile is a button to a keyboard and a screen reader too; the
      // drilldown it opens was mouse-only in the app this came from. Under `redactNames`
      // the group carries `data-private` whenever it carries a name, button or not: the
      // name says the node's name and value, and an untagged `aria-label` is read by a
      // session replay or a redaction keyed on `[data-private]` (0.52, code review of
      // feat/0.52.0 — DSP-5 named every tile, and this tagged only the buttons).
      role={activate ? "button" : roving ? "img" : undefined}
      // In a map, -1 as drawn: the map moves its one stop on the elements in place.
      tabIndex={roving ? -1 : activate ? 0 : undefined}
      aria-label={focusable ? (roving?.name(path!) ?? name) : undefined}
      data-private={focusable && redact ? "" : undefined}
      data-group={group ? "" : undefined}
      cursor={activate ? "pointer" : undefined}
      // CSS beats a presentation attribute, so this recolours the rect's own stroke
      // for as long as the tile has keyboard focus.
      className={focusable ? "outline-none [&:focus-visible>rect]:stroke-[var(--focus-ink)]" : undefined}
    >
      {/* The 2px gutter: the page's ground (`uniform`, the same dark line round every
          tile in the dark theme) or the card showing through (`contrast`). Never a white
          grid: on a dark surface white lines glare harder than the tiles. A group's frame
          is the well, the inset surface: the page's own colour in light, a step up from
          it in dark, and never one of the hues its tiles are told apart by. */}
      <rect
        x={px}
        y={py}
        width={pw}
        height={ph}
        fill={group ? "var(--bg-surface-2)" : tileFill}
        stroke={edges === "contrast" ? "var(--bg-surface)" : "var(--bg-page)"}
        strokeWidth={2}
        rx={3}
      />
      {edge && pw > 3 && ph > 3 && (
        <rect
          data-edge=""
          x={px + 1.5}
          y={py + 1.5}
          width={pw - 3}
          height={ph - 3}
          fill="none"
          stroke={edge}
          strokeWidth={1}
          rx={2}
          style={{ pointerEvents: "none" }}
        />
      )}
      {label != null && (
        <text
          // A plain attribute, so the host's `[data-private]` rule reaches an SVG
          // <text> exactly as it reaches a table cell.
          data-private={redact ? "" : undefined}
          x={textX}
          // A band's name centred in its 20px; a tile's where its floor leaves room below.
          y={py + (group ? 14 : 15) * scale}
          direction={dir}
          {...(group ? BAND_INK : { fill: ink, ...haloOf(halo) })}
          fontSize={labelSize}
          fontWeight={600}
          style={{ pointerEvents: "none" }}
        >
          {label}
        </text>
      )}
      {value != null && (
        <text
          // The tooltip's value cell is tagged in every chart; so is its line on the tile.
          data-private=""
          x={textX}
          y={py + 29 * scale}
          direction={dir}
          fill={ink}
          fillOpacity={0.85}
          {...haloOf(halo)}
          fontSize={noteSize}
          fontWeight={500}
          style={{ pointerEvents: "none" }}
        >
          {value}
        </text>
      )}
      {note != null && (
        <text
          x={textX}
          y={py + noteLine * scale}
          direction={dir}
          fill={ink}
          fillOpacity={0.85}
          {...haloOf(halo)}
          fontSize={noteSize}
          fontWeight={500}
          style={{ pointerEvents: "none" }}
        >
          {note}
        </text>
      )}
    </g>
  );
}

// ── Chart ─────────────────────────────────────────────────────────────────

// Nodes carry their own `fill`, and `ChartTooltipContent` falls back to it for the
// swatch, so no series config is needed.
const TREEMAP_CONFIG: ChartConfig = {};

/**
 * The shared tooltip with the whole bubble tagged `data-private`, for names that are
 * the user's own data.
 *
 * The bubble, not just the name: `ChartTooltipContent` prints the name either from
 * `item.name` or from a config `label`, and only the config route could be tagged — but
 * a config entry keyed by a payee name is not a CSS identifier, and `ChartStyle` would
 * (rightly) refuse it. The bubble holds the name and the value, and the value cell is
 * already `data-private`, so tagging the wrapper hides nothing extra.
 *
 * The map's tooltip CLONES the bubble element to hand it `active`/`payload`, as recharts'
 * did, so this has to BE that element — a `<div>` wrapped around `<ChartTooltipContent />`
 * in the JSX would take those props itself and hand the tooltip nothing.
 *
 * `groups: false` is `redactNames="tiles"` (0.53): a group's bubble is left untagged, as its
 * frame is. The payload says which node is hovered — the node itself, with its `children`
 * for a group and none for a tile — so anything else, or no payload, is tagged.
 */
function RedactedTooltipContent({
  groups = true,
  ...props
}: ComponentProps<typeof ChartTooltipContent> & { groups?: boolean }) {
  const children = props.payload?.[0]?.payload?.children;
  const group = Array.isArray(children) && children.length > 0;
  return (
    <div data-private={groups || !group ? true : undefined}>
      <ChartTooltipContent {...props} />
    </div>
  );
}

/** Which node the pointer is on, by path: a store of one string, so that only the tooltip
 *  re-renders when it moves — not the map, nor every tile. `clear` when it leaves the
 *  chart, or on Escape. Its box is read off the layout as drawn now, so new data or a
 *  resize under a still pointer moves the bubble with its node, or takes it away with it. */
interface Anchor {
  read: () => string | null;
  subscribe: (onChange: () => void) => () => void;
  set: (path: string | null) => void;
  clear: () => void;
}

function createAnchor(): Anchor {
  let at: string | null = null;
  const listeners = new Set<() => void>();
  const set = (path: string | null) => {
    if (path === at) return;
    at = path;
    listeners.forEach((onChange) => onChange());
  };
  return {
    read: () => at,
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    set,
    clear: () => set(null),
  };
}

/** The slide recharts gave its bubble between two positions, kept for the kit's own. */
const TOOLTIP_SLIDE = "transform 400ms ease";

/**
 * The map's tooltip (0.55): the bubble for the node the pointer is on, stood at the node AS
 * DRAWN, 10px off its centre towards the chart's middle so it does not run off the side
 * the node is on. `content` is the bubble, cloned with `active` and the node as its
 * `payload`, in the shape recharts handed it: `ChartTooltipContent` reads the name, the
 * value and the node's own `fill` for its swatch.
 *
 * It behaves as recharts' bubble did, through which the map drew it up to 0.54: entering a
 * node shows it, leaving the chart takes it away, Escape dismisses it until the pointer
 * enters another node (WCAG 1.4.13, content on hover), and it slides from node to node
 * unless the reader asked for less motion. Its box keeps recharts' class,
 * `recharts-tooltip-wrapper`: `ChartTooltipContent` re-measures its nudge into the viewport
 * when that box's slide ends, and a host's CSS for a chart's bubble reaches it there too.
 */
function TreemapTooltip({
  content,
  anchor,
  nodes,
  placed,
  width,
  height,
}: {
  content: ReactElement;
  anchor: Anchor;
  nodes: ReadonlyMap<string, MapNode>;
  placed: ReadonlyMap<string, Placed>;
  width: number;
  height: number;
}) {
  const at = useSyncExternalStore(anchor.subscribe, anchor.read, anchor.read);
  const shown = at !== null;
  // A layer on the kit's Escape stack while up, as Tooltip's bubble is (refactor audit
  // 2026-11-22, DUP-10): in a Modal the first Escape closes the bubble and the next one
  // the dialog. A raw document listener closed both with one press. Not an overlay: it
  // annotates the map, as a tooltip does.
  useDismissLayer(shown, () => anchor.clear(), { overlay: false });
  // A node that is gone takes the bubble with it for good: the node coming back with new
  // data is not the pointer coming back to it.
  useEffect(() => {
    if (at !== null && !nodes.has(at)) anchor.clear();
  }, [at, nodes, anchor]);
  const node = at === null ? undefined : nodes.get(at);
  // The box the tile draws: the layout's, on whole pixels already.
  const box = at === null ? undefined : placed.get(at)?.box;
  if (!node || !box) return null;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const left = cx > width / 2;
  const up = cy > height / 2;
  return (
    <div
      className="recharts-tooltip-wrapper"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        pointerEvents: "none",
        transform: `translate(${cx + (left ? -10 : 10)}px, ${cy + (up ? -10 : 10)}px)`,
        // The bubble's corner at that point: towards the middle, whatever its size.
        translate: `${left ? "-100%" : "0"} ${up ? "-100%" : "0"}`,
        transition: prefersReducedMotion() ? undefined : TOOLTIP_SLIDE,
      }}
    >
      {cloneElement(content, {
        active: true,
        payload: [{ dataKey: "size", name: node.name, value: node.size, color: node.fill, payload: node }],
      } as Partial<ComponentProps<typeof ChartTooltipContent>>)}
    </div>
  );
}

/** What `Treemap` draws per node: a tile, or a group with `children`. Every field a tile
 *  reads is here; a field left out of this never reaches the tile (0.8.0 shipped
 *  `labelColor` without it — keksdose). A type, not an interface: the tooltip hands it on
 *  as a `payload`, a `Record<string, unknown>`, whose index signature only an alias meets. */
type MapNode = {
  id: string;
  name: string;
  /** A tile's value; a group's, its drawn tiles' together. The layout and the tooltip read
   *  this field. */
  size: number;
  fill: string;
  labelColor?: string;
  /** The ids of the groups round the node, outermost first. */
  groups: readonly string[];
  /** The node's key in the map's keyboard and names: its id and its groups' (see TileKeys). */
  path: string;
  children?: MapNode[];
};

/** What a group hands down to the tiles inside it that set none of their own. */
interface Paint {
  fill: string;
  labelColor?: string;
  shade?: number;
}

/**
 * `data` as drawn: tiles with a positive value, at most `maxTiles` of them in the order
 * given (depth first), and the groups that still hold any. `shaded` turns a fill and a
 * `shade` into the fill drawn.
 *
 * Coloured by index into `data` AS GIVEN, before anything is dropped: a caller painting a
 * legend or a second map from the same list must land on the same hue for the same row,
 * and filtering first would shift every colour after a gap. Below the top a node takes
 * its group's colour, so a group's tiles share one hue unless they set their own.
 */
function mapNodes(
  data: readonly TreemapNode[],
  ramp: readonly string[],
  maxTiles: number | null | undefined,
  shaded: (fill: string, shade: number | undefined) => string,
): MapNode[] {
  // Whole tiles, as `slice(0, maxTiles ?? undefined)` counted them up to 0.51: 2.5 draws 2,
  // NaN none and null every one (0.52 code review of treemap.tsx, finding 4 — a bare
  // counter drew 3, and every tile; deep review, charts, finding 2 — Math.floor(null) is 0,
  // and a JS caller's or a `number | null` setting's null drew an empty card).
  let left = maxTiles == null ? Infinity : Number.isNaN(maxTiles) ? 0 : Math.floor(maxTiles);
  const walk = (list: readonly TreemapNode[], groups: readonly string[], paint: Paint | undefined): MapNode[] =>
    list.flatMap((d, idx): MapNode[] => {
      const fill = d.fill ?? paint?.fill ?? ramp[idx % ramp.length]!;
      // An inherited fill brings its ink along (a `color-mix()` group needs its
      // `labelColor`); a fill of the tile's own is measured again.
      const labelColor = d.labelColor ?? (d.fill === undefined ? paint?.labelColor : undefined);
      const shade = d.shade ?? paint?.shade;
      if (d.children && d.children.length > 0) {
        const children = walk(d.children, [...groups, d.id], { fill, labelColor, shade });
        if (children.length === 0) return [];
        const size = children.reduce((acc, c) => acc + c.size, 0);
        return [{ id: d.id, name: d.name, size, fill, groups, path: pathOf(groups, d.id), children }];
      }
      if (!(Number.isFinite(d.value) && d.value > 0) || left <= 0) return [];
      left -= 1;
      const drawn = shaded(fill, shade);
      // An ink the GROUP chose was chosen for the group's colour: once `shade` makes the
      // tile another hex, that hex is measured instead (0.52 code review of treemap.tsx,
      // finding 5 — white ink on a tile shaded almost to the card, ~1.3:1). The tile's
      // own `labelColor` still wins: the caller set it for this tile.
      const ink = d.labelColor ?? (drawn === fill ? labelColor : undefined);
      return [
        { id: d.id, name: d.name, size: d.value, fill: drawn, labelColor: ink, groups, path: pathOf(groups, d.id) },
      ];
    });
  return walk(data, [], undefined);
}

/** What every tile of a map is handed alike: the map's options, which a cell drawn in a
 *  caller's own recharts map takes as props. */
type TileOptions = Pick<TreemapCellProps, "onNodeClick" | "onGroupClick" | "redactNames" | "nodeNote" | "dir">;

/** A tile of the map's own picture: memoised, so a render of the map that changes nothing a
 *  tile reads draws no tile again — its layout, fitted labels and note (0.52 code review of
 *  feat/0.52.0; recharts' PureComponent kept that up to 0.54). */
const PlotTile = memo(Tile);

interface PlotProps {
  /** The chart's box in px: see {@link TreemapPlot}. Nothing is drawn at 0. */
  width?: number;
  height?: number;
  nodes: readonly MapNode[];
  /** `nodes` depth first: the order the tiles are drawn and walked in. */
  order: readonly MapNode[];
  options: TileOptions;
  map: TileContext;
  /** The tooltip's bubble, cloned per node by `TreemapTooltip`. */
  bubble: ReactElement;
  anchor: Anchor;
}

/**
 * The map's picture (0.55, see "The picture"): an `<svg>` of the map's own tiles and frames,
 * laid out for the box it is handed, and the bubble over it.
 *
 * The box is the chart's own, which `Treemap` measures on its root (`useBoxSize`) — or the
 * one a container hands its one child, which wins: recharts' `ResponsiveContainer` did so
 * up to recharts 2, and the kit's suites stand one in at 800x300.
 *
 * Drawn in `order`, the keyboard's: a group's frame before the tiles inside it, which paint
 * over it, so the document's order is the walk the arrows take. A node is keyed by its PATH:
 * recharts keyed it by where it had laid it out (`x-y-name`), so new data or a resize
 * remounted the node holding the focus, and its focus fell to <body> unless the map gave it
 * back (0.52 code review of treemap.tsx, finding 7). Now its element stays.
 *
 * The SVG takes no chart-level `stroke`: recharts spread one onto its root, from where it
 * inherited into every label (see TreemapCell). Each tile strokes its own rect. And it is
 * pinned `ltr`, as `ChartContainer` pins recharts' surface: the tiles are laid out
 * physically, and each label sets its own direction.
 */
const TreemapPlot = memo(function TreemapPlot({
  width = 0,
  height = 0,
  nodes,
  order,
  options,
  map,
  bubble,
  anchor,
}: PlotProps) {
  // The band a group's name stands in grows with the text size, and its frame with it.
  const { scale } = useTextSize();
  const placed = useMemo(
    () => (width > 0 && height > 0 ? layoutTreemap(nodes, width, height, scale) : null),
    [nodes, width, height, scale],
  );
  const byPath = useMemo(() => new Map(order.map((node) => [node.path, node])), [order]);
  if (!placed) return null;
  return (
    <div className="relative" style={{ width, height }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block outline-none"
        style={{ direction: "ltr" }}
        // The pointer leaving the chart takes the bubble away, as leaving recharts' wrapper
        // did. The SVG is the whole chart, and the bubble over it takes no pointer.
        onMouseLeave={anchor.clear}
      >
        {order.map((node) => (
          <PlotTile
            key={node.path}
            depth={node.groups.length + 1}
            id={node.id}
            name={node.name}
            fill={node.fill}
            labelColor={node.labelColor}
            groups={node.groups}
            path={node.path}
            // A group's cell is told it is one by its children, as recharts told it.
            children={node.children}
            {...options}
            map={map}
            place={placed.get(node.path)}
          />
        ))}
      </svg>
      <TreemapTooltip content={bubble} anchor={anchor} nodes={byPath} placed={placed} width={width} height={height} />
    </div>
  );
});

/**
 * An element's box in whole px, measured as it mounts and followed (`ResizeObserver`):
 * `null` until then, and where there is no layout to measure (SSR, jsdom) or nothing in it.
 * The size the map is laid out for (see {@link TreemapPlot}).
 */
function useBoxSize(element: HTMLElement | null): { width: number; height: number } | null {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    if (!element) return;
    const take = (width: number, height: number) => {
      const w = Math.round(width);
      const h = Math.round(height);
      setSize((last) =>
        w > 0 && h > 0 ? (last?.width === w && last.height === h ? last : { width: w, height: h }) : null,
      );
    };
    // The layout box, not the bounding one: a chart in a scaled preview is drawn in its own
    // px, which a transform does not change.
    take(element.clientWidth, element.clientHeight);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) take(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return size;
}

/** One ref callback per map and path, the same on every render: a new function each time
 *  makes React detach and attach the element on every render of the tile. A path no longer
 *  drawn is let go as the map lays out its new data (see the map's keyboard). */
const REFS = new WeakMap<TileKeys["register"], Map<string, (element: SVGGElement | null) => void>>();

function refFor(register: TileKeys["register"], path: string) {
  let byPath = REFS.get(register);
  if (!byPath) {
    byPath = new Map();
    REFS.set(register, byPath);
  }
  let ref = byPath.get(path);
  if (!ref) {
    ref = (element) => register(path, element);
    byPath.set(path, ref);
  }
  return ref;
}

/** A node's path: its groups' ids and its own, as JSON so that no id can fake a separator. */
const pathOf = (groups: readonly string[], id: string) => JSON.stringify([...groups, id]);

/** `nodes` in the order the keyboard walks them: each group, then what is inside it. */
function depthFirst(nodes: readonly MapNode[]): MapNode[] {
  return nodes.flatMap((n) => [n, ...(n.children ? depthFirst(n.children) : [])]);
}

/**
 * Tile chart: one rectangle per {@link TreemapNode}, sized by `value`, coloured by
 * index from the chart ramp (or by the node's own `fill`), labelled in whichever of the
 * kit's two inks measures better against it. Hover shows the name and the formatted
 * value; every tile is a keyboard stop named with its value and share (see
 * `onNodeClick`), and `onNodeClick` turns the tiles into buttons.
 *
 * A node with `children` is a group (0.52): a labelled frame with its tiles inside, in
 * its colour unless they set their own — see {@link TreemapNode.children}.
 *
 * Renders nothing when no node has a positive value — an empty box is a hole in the
 * card, and the caller's own sentence is the better answer there.
 *
 * Drawn by the kit (0.55): the layout, the SVG and the tooltip are the map's own, inside the
 * chart shell every chart shares, `ChartContainer` — whose `ResponsiveContainer` is all of
 * `recharts` it still needs.
 */
export function Treemap({
  data,
  valueFormatter,
  height = "20rem",
  onNodeClick,
  onGroupClick,
  redactNames = false,
  shareInValue = false,
  nodeNote,
  showValues = false,
  maxTiles,
  colors,
  edges = "auto",
  description,
  labels: labelsProp,
  style,
  ...rest
}: TreemapProps) {
  // Resolved once for every tile, which is handed them (DSP-22).
  const { ramp: tokenHex, card } = useChartTokenHex();
  const edgeFor = useChartEdge();
  const edgesInForce = useEdgesInForce(edges);
  const labels = useKitLabels("treemap", DEFAULT_TREEMAP_LABELS, labelsProp);
  // The provider's locale (0.52, refactor audit 2026-10-30, DOC-10): this was the one
  // formatter default in the kit that took the runtime's.
  const locale = useKitLocale();
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  // One decimal under 10 %, the rule PieChart says its shares by too (lib/share-format):
  // a tile of 0.4 % named "0%" says it is not there.
  const shareText = useMemo(() => shareFormat(locale), [locale]);
  // Read off the DOM after mount: the `dir` a treemap sits under is an ancestor's
  // attribute, and SVG text anchoring cannot follow it by CSS (see TreemapCell). Again
  // on new data, and when the root mounts: a map that had nothing to draw rendered none.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const takeRoot = useCallback((element: HTMLDivElement | null) => {
    rootRef.current = element;
    setRoot(element);
  }, []);
  const [dir, setDir] = useState<Direction>("ltr");
  useLayoutEffect(() => {
    setDir(dirOf(rootRef.current));
  }, [root, data]);
  // The box the map is laid out for (0.55): the root's own, as recharts measured it.
  const size = useBoxSize(root);
  const ramp = colors && colors.length > 0 ? colors : tokenHex;
  // Memoised: moving the tab stop re-renders the map, and fresh nodes would re-lay it.
  const nodes = useMemo(
    () =>
      mapNodes(data, ramp, maxTiles, (fill, shade) => {
        // `shade` (0.52): the hue mixed into the card as a hex, so it is measured like
        // any other. A fill or a card it cannot read keeps the full hue.
        if (shade === undefined || !Number.isFinite(shade) || shade >= 1 || !card) return fill;
        const hex = measurableFill(fill, tokenHex);
        return hex ? lerpHex(card, hex, shade) : fill;
      }),
    [data, ramp, maxTiles, tokenHex, card],
  );
  // The keyboard walks groups and tiles alike, in the data's order (see `onNodeClick`); the
  // picture is drawn in it too (`TreemapPlot`).
  const order = useMemo(() => depthFirst(nodes), [nodes]);
  // Where the pointer is, for the tooltip to stand at (`TreemapTooltip`).
  const [anchor] = useState(createAnchor);

  // The keyboard (DSP-5): one tab stop for the map, moved between tiles in `order` as
  // PieChart's is between slices. Each tile registers its element here as it mounts,
  // rather than being looked up.
  //
  // The stop is moved on the elements IN PLACE, as PieChart moves its own, and never
  // reaches the tiles' props: kept there, every arrow-key step was a new context and every
  // tile drew again — layout, fitted labels, notes (0.52 code review of treemap.tsx,
  // finding 6). A tile keeps its element across new data and a resize (it is keyed by its
  // path, see TreemapPlot; recharts remounted it, finding 7), but one can still leave
  // holding the focus: its node is gone, or the whole picture is (a box measured 0). The
  // path it held is kept for the commit, and a new element for it takes the focus back as
  // it mounts — or, once the node is gone, the stop does.
  const tiles = useRef(new Map<string, SVGGElement>());
  const orderRef = useRef(order);
  const stopRef = useRef<string | undefined>(undefined);
  const restoreRef = useRef<string | null>(null);
  /** The path holding the stop: the last one focused while it is drawn, else the first. */
  const stopOf = useCallback(() => {
    const drawn = orderRef.current;
    return drawn.some((n) => n.path === stopRef.current) ? stopRef.current : drawn[0]?.path;
  }, []);
  const applyStop = useCallback(() => {
    const at = stopOf();
    tiles.current.forEach((el, path) => el.setAttribute("tabindex", path === at ? "0" : "-1"));
    return at;
  }, [stopOf]);
  const register = useCallback(
    (path: string, element: SVGGElement | null) => {
      if (element) {
        tiles.current.set(path, element);
        element.setAttribute("tabindex", path === stopOf() ? "0" : "-1");
        // The kit's one rule (lib/focus-left `returnFocus`; 0.52 code review 2026-10-31,
        // held to 0.55): the path's new element, in the commit that removed its old one.
        if (restoreRef.current === path) {
          restoreRef.current = null;
          returnFocus({ opener: element });
        }
        return;
      }
      // Detached before it is removed: still the focused element if it held the focus.
      // Kept for this commit only — the node's new element mounts in it, or the effect below
      // hands the focus on. A node that left with no new data (`<Activity mode="hidden">`, a
      // panel 0 wide) took the focus back whenever it was shown again, from wherever the
      // reader was by then (0.52 code review, deep, charts, finding 3).
      if (tiles.current.get(path) === document.activeElement) {
        restoreRef.current = path;
        queueMicrotask(() => {
          if (restoreRef.current === path) restoreRef.current = null;
        });
      }
      tiles.current.delete(path);
    },
    [stopOf],
  );
  const onFocus = useCallback(
    (path: string) => {
      stopRef.current = path;
      applyStop();
    },
    [applyStop],
  );
  // New data: the order the stop is read against, the stop set again on what is drawn now,
  // the focus of a node that is gone handed to the stop — and the ref callbacks of the paths
  // no longer drawn let go: a map that switched data (a month picker over payees) kept one
  // for every node it had ever drawn (0.52 code review, deep, charts, finding 11).
  useLayoutEffect(() => {
    orderRef.current = order;
    const refs = REFS.get(register);
    if (refs) {
      const drawn = new Set(order.map((n) => n.path));
      for (const path of refs.keys()) if (!drawn.has(path)) refs.delete(path);
    }
    const at = applyStop();
    if (restoreRef.current === null) return;
    restoreRef.current = null;
    // The node is gone: the stated fallback, the tile that holds the tab stop now.
    returnFocus({ fallback: [at ? tiles.current.get(at) : null] });
  }, [order, applyStop, register]);
  const move = useCallback((path: string, event: KeyboardEvent<SVGGElement>) => {
    const drawn = orderRef.current;
    const at = drawn.findIndex((n) => n.path === path);
    // The ends hold: a map is a plane, not PieChart's ring. → is the next tile in any page:
    // the tiles are laid out left to right whatever the reading direction (the plot is not
    // mirrored, see `ChartContainer`), and → read off the page walked an RTL page's map
    // backwards, against the picture (0.52 code review, deep, charts, finding 1).
    const to = at < 0 ? undefined : rovingTarget(event.key, "ltr", at, drawn.length, false);
    if (to === undefined) return false;
    const target = drawn[to];
    if (target) tiles.current.get(target.path)?.focus();
    return true;
  }, []);

  // Everything below is memoised over what it reads (0.52, code review of feat/0.52.0). The
  // picture and each tile are memoised components (`TreemapPlot`, `PlotTile`) that draw
  // again when a prop is new: built afresh per render, as these were, a page re-rendering
  // the card or one arrow-key step redrew every tile and ran `labels.tile` and two `Intl`
  // formats per node again — the cost DSP-22 had just taken out of the tiles.
  //
  // The share is of what is DRAWN, so it always reads as "of this picture" — a group's
  // and a tile's inside it alike.
  const total = useMemo(() => nodes.reduce((acc, n) => acc + n.size, 0), [nodes]);
  const format = useCallback(
    (v: number): ReactNode =>
      valueFormatter ? valueFormatter(v, total > 0 ? v / total : undefined) : formatWithMinus(numberFormat, v),
    [valueFormatter, total, numberFormat],
  );
  const names = useMemo(() => {
    // The value as the tooltip says it: the caller's formatter, handed the node's share as
    // it is there, when it gives text; a value it formats as markup is said as a number.
    //
    // It was asked with the share `undefined` — which, with anything drawn, it had never
    // been before 0.52 — so a formatter leaning on the share printed "NaN%" into every name
    // or threw and took the chart down (0.52 code review of treemap.tsx, finding 2). A guard
    // caught both; every named node has its share, so it is handed over instead (deep
    // review, charts, finding 13).
    const valueText = (v: number) => {
      const out = format(v);
      return typeof out === "string" || typeof out === "number" ? String(out) : formatWithMinus(numberFormat, v);
    };
    // A group's name by its path; a node's groups by theirs, its own path's prefixes.
    const groupName = new Map(order.filter((n) => n.children).map((n) => [n.path, n.name]));
    // `""` when the formatter's text says the share already, which every template drops
    // (0.53, `shareInValue`).
    const shareOf = (v: number) => (shareInValue ? "" : shareText(total > 0 ? v / total : 0));
    return new Map(
      order.map((n) => {
        const say = n.children ? labels.group : labels.tile;
        const own = say(n.name, valueText(n.size), shareOf(n.size));
        // The innermost group first: "Rent: …, in Housing, in Fixed costs".
        const named = n.groups
          .map((g, i) => groupName.get(pathOf(n.groups.slice(0, i), g)) ?? g)
          .reduceRight((acc, group) => labels.inGroup(acc, group), own);
        return [n.path, named] as const;
      }),
    );
  }, [order, labels, format, numberFormat, shareText, shareInValue, total]);
  const keys = useMemo<TileKeys>(
    () => ({ name: (path) => names.get(path), onFocus, register, move }),
    [names, onFocus, register, move],
  );
  // The tiles' values as the tooltip prints them (0.64, `showValues`); a value the
  // formatter gives as markup has no text to draw.
  const values = useMemo(() => {
    if (!showValues) return undefined;
    const texts = new Map<string, string>();
    for (const n of order) {
      if (n.children) continue;
      const out = format(n.size);
      if (typeof out === "string" || typeof out === "number") texts.set(n.path, String(out));
    }
    return texts;
  }, [showValues, order, format]);
  const map = useMemo<TileContext>(
    () => ({
      tokens: tokenHex,
      edgeFor,
      edges: edgesInForce,
      keys,
      hover: anchor.set,
      value: values ? (path) => values.get(path) : undefined,
    }),
    [tokenHex, edgeFor, edgesInForce, keys, anchor, values],
  );
  const options = useMemo<TileOptions>(
    () => ({ onNodeClick, onGroupClick, redactNames, nodeNote, dir }),
    [onNodeClick, onGroupClick, redactNames, nodeNote, dir],
  );
  const bubble = useMemo(
    () =>
      redactNames ? (
        <RedactedTooltipContent hideLabel valueFormatter={format} groups={redactNames === true} />
      ) : (
        <ChartTooltipContent hideLabel valueFormatter={format} />
      ),
    [redactNames, format],
  );

  if (nodes.length === 0) return null;
  const box = chartHeightProps(height);
  return (
    <ChartContainer
      role="figure"
      {...rest}
      // Read through `aria-describedby`, after a caller's own ids; `hidden`, inside the
      // figure (0.52 code review, deep, charts, finding 7).
      description={description}
      ref={takeRoot}
      config={TREEMAP_CONFIG}
      className={cn(box.className, rest.className)}
      style={{ ...style, ...box.style }}
    >
      <TreemapPlot
        width={size?.width}
        height={size?.height}
        nodes={nodes}
        order={order}
        options={options}
        map={map}
        bubble={bubble}
        anchor={anchor}
      />
    </ChartContainer>
  );
}
