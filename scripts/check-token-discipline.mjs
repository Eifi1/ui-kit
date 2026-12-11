#!/usr/bin/env node
/**
 * A ratchet on hardcoded colour utilities in `src/`.
 *
 * The audit counted 815 Tailwind palette-scale colour utilities against 85 token
 * references — an 11:1 ratio — and that is the whole reason a consumer could not
 * re-skin this kit without forking it. `--text-muted` and `--text-secondary` were
 * added specifically to replace `text-slate-500` and had ZERO component usages,
 * while `text-slate-500` had 68.
 *
 * Fixing that once is not enough: without a gate the next component reaches for
 * `bg-slate-800` and nothing objects. So this counts what is left and fails if the
 * number goes UP. When you legitimately remove some, lower BUDGET in the same
 * commit — that is what makes it a ratchet rather than a ceiling.
 *
 * A SECOND RATCHET since 0.33 (docs/colour-roles-harmonization.md §2.5, §7.4): the role
 * utilities. `tokens.css` names every role for its own property (`text-muted`,
 * `bg-surface-2`, `border-subtle` …). 0.33 left the kit's ~1,750 `text-[var(--text-muted)]`-style
 * classes under a falling count; 0.34 moved them all (round 0.34 Q1, a codemod), so the
 * count is zero and stays there. A `[var(--…)]` class is still right where no role
 * utility of the same token and property exists (the chart colours,
 * `bg-[var(--border)]` as a divider …) — this counts only the ones that have one. Since
 * DOC-7 (refactor audit 2026-10) that includes the money colours, a ring in
 * `--brand-contrast`, the ring offsets (`ring-offset-surface`) and the focus frame's
 * width (`ring-[length:var(--focus-ring-width)]` → `ring-focus`).
 *
 * Since 0.35 (round 0.35 R5, Kurvenschmiede's Q6) the apps hold their own markup to the
 * same rule with `@eifi1/ui-kit/eslint`, and both read one definition:
 * src/eslint/role-utilities.ts (the matcher, and the parser of the `@theme inline` block)
 * and its table, role-utilities.generated.ts. This imports them from source — Node strips
 * their types — and fails while the table is stale.
 *
 * Run: `npm run check:tokens`
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { findRoleClasses, roleUtilitiesFromCss } from "../src/eslint/role-utilities.ts";
import { ROLE_UTILITIES } from "../src/eslint/role-utilities.generated.ts";

/**
 * Lower this whenever the real count drops. Never raise it.
 *
 * 815 -> 2 -> 1. The survivor is deliberate and carries a comment saying so:
 *   - account-settings.tsx  `bg-white` behind a QR code, which a camera needs at
 *     maximum contrast regardless of theme.
 * The other, swipeable-row.tsx's `text-white` on a caller-supplied fill, went with
 * SwipeAction's deprecated `className` / `armedClassName` in 0.35 (round 0.35 R1).
 * If you get this to zero, delete the budget and assert on zero instead.
 */
const BUDGET = Number(process.env.TOKEN_BUDGET ?? "1");

/**
 * The second ratchet: `[var(--role)]` classes where a role utility exists. Never raise
 * it. Started in 0.33 at the day's count, 1,580 (2026-10-09), after the swipes, Chip
 * solid, the badge, the keypads and B′ had moved to the utilities; 1,576 once the rest of
 * the round had landed (ButtonGroupLink's and ActionCard's brand as text among it). 0 since
 * 0.34: the codemod of round 0.34 Q1 moved the remaining 1,578 to the utilities — three
 * above the budget, which 0.34's HelpPopover commit had added.
 */
const ROLE_BUDGET = Number(process.env.ROLE_CLASS_BUDGET ?? "0");

const ROOT = resolve(import.meta.dirname, "..");
const SRC = join(ROOT, "src");

// Palette-scale colour utilities, with any variant prefix (dark:, hover:, md:, …): the
// NEUTRALS a component reaches for instead of a surface/text token, and the COLOURS it
// reaches for instead of --brand / --danger / --warning / --info / --money-* / the
// --chart-N ramp.
//
// The families are read from the Tailwind the kit builds with (`--color-<family>-50` in
// tailwindcss/theme.css), not kept by hand: the hand list stopped at slate…stone and
// missed the four palettes 4.3 added, so `text-mauve-500`, `bg-olive-100` and
// `border-mist-300` passed (refactor audit 2026-10-30, DOC-1, PROVEN). The next palette
// counts on the day Tailwind ships it.
//
// `neutral` is the one family that needs its shade (0.33, §7.3): `bg-neutral` and
// `text-neutral-contrast` are the kit's own role utilities now, and Tailwind's
// `neutral` palette is only ever used with a number.
const THEME = readFileSync(createRequire(import.meta.url).resolve("tailwindcss/theme.css", { paths: [ROOT] }), "utf8");
const FAMILIES = [...new Set([...THEME.matchAll(/--color-([a-z]+)-50\s*:/g)].map((m) => m[1]))];
if (FAMILIES.length < 22 || !FAMILIES.includes("slate") || !FAMILIES.includes("red")) {
  console.error(
    `✖ tailwindcss/theme.css names ${FAMILIES.length} colour families (${FAMILIES.join(", ")}): its parser broke`,
  );
  process.exit(1);
}
const PALETTE = ["white", "black", "neutral-\\d{2,3}", ...FAMILIES.filter((f) => f !== "neutral")].join("|");
// The side borders (`border-t-slate-200`) and the ring offsets (`ring-offset-white`)
// were missed too (DOC-1).
const PROP =
  "bg|text|border(?:-[xytrblse])?|ring-offset|ring|fill|stroke|placeholder|divide|outline|decoration|from|to|via|accent|caret|shadow";
const HARDCODED = new RegExp(
  `\\b(?:[a-z][a-z0-9-]*:)*(?:${PROP})-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d{1,3})?\\b`,
  "g",
);

/**
 * An arbitrary value that IS a colour, not a token's: `bg-[#64748b]`, `[color:#fff]`,
 * `text-[rgb(…)]`, `shadow-[0_1px_rgb(…)]`, `bg-[color-mix(in_oklab,#fff_10%,…)]`, and
 * `hsl(`, `oklch(`, `oklab(`, `lab(`, `lch(`, `hwb(`, `color(`. A `var()` or a
 * `color-mix()` of tokens is not one (DOC-1: hex and `rgb()` values passed). Counted with
 * the palette classes, under the same budget.
 */
const ARBITRARY_COLOUR =
  /(?<=^|[\s"'`:])(?:[a-z][a-z0-9-]*:)*(?:[a-z][a-z0-9-]*-)?\[(?:[a-z-]+:)?[^\]\s"'`]*?(?:#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])|(?<![a-zA-Z0-9-])(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\()[^\]\s"'`]*\]/g;

/**
 * Strip comments before counting.
 *
 * Several of these colours are only NAMED in prose — tour.tsx explains that a previous
 * treatment was `ring-2 ring-white/80` over a scrim, which is documentation of a
 * decision, not a hardcoded colour. Counting it would make the budget unpayable and
 * would punish the comments this package is unusually good at.
 */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

// Allowed: a scrim is not a surface, and `text-white` on a coloured fill is the
// fill's contrast colour, which has its own token only where the fill is known.
const ALLOWED = [
  // A scrim is not a surface: a backdrop is deliberately absolute black/white at an
  // alpha, and tinting it with the page would make it disappear on a dark theme.
  /^bg-black\/\d+$/,
  /^bg-white\/\d+$/,
  // A hairline drawn OVER an arbitrary colour (a palette swatch), where a token would
  // be invisible against half the swatches it has to outline.
  /^ring-black\/\d+$/,
  /^ring-white\/\d+$/,
  // tokens.css sets `accent-color: var(--brand)` in @layer base, and its comment records
  // that an explicit `accent-*` utility is MEANT to win over it (feedback #264).
  /^accent-/,
  // A mask reads only alpha: `#000` in a mask gradient is "opaque", not a colour (DOC-1;
  // textarea's label strip).
  /^\[mask(?:-image)?:/,
  // A shadow in black at an alpha is the scrim's decision for an edge (DOC-1; the popover
  // hairlines and the numpad sheet): `shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`, nothing else
  // coloured in it.
  /^shadow-\[(?:[0-9a-z._%-]|rgba?\(0[,_ ]+0[,_ ]+0[,_ /]+[0-9.]+%?\))*\]$/,
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) {
      if (entry === "__tests__") continue; // tests may assert on literal classes
      out.push(...walk(p));
    } else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) {
      out.push(p);
    }
  }
  return out;
}

/** The hardcoded colours in `code` (comments already stripped): palette classes and
 *  arbitrary colour values, less the allowed ones. Exported for its test
 *  (src/eslint/__tests__/token-discipline.test.ts). */
export function hardcodedColours(code) {
  return [...(code.match(HARDCODED) ?? []), ...(code.match(ARBITRARY_COLOUR) ?? [])].filter(
    // Match the allowlist against the BARE utility: `dark:ring-white/10` is the same
    // decision as `ring-white/10` and should not need its own entry.
    (h) => !ALLOWED.some((re) => re.test(h.replace(/^(?:[a-z][a-z0-9-]*:)+/, ""))),
  );
}

/* ── The shape-role ratchet (0.73, docs/corporate-design.md) ──────────────────────────
 *
 * A corner, a shadow or small capitals in the kit say what they are FOR — `rounded-control`,
 * `shadow-overlay`, `caps` — so an app's corporate design reaches them through one
 * variable each. A Tailwind step (`rounded-md`, `shadow-lg`, `uppercase`) would be a
 * corner no design can reach. `rounded-sm`, `rounded-full`, `rounded-none` and
 * `shadow-none` stay: a focus frame's small corner, a pill, a switch, no corner at all.
 * The count is zero and stays there. */
const RAW_SHAPE = new RegExp(
  "(?<=^|[\\s\"'`:(\\[{])" +
    "(?:rounded(?:-(?:s|e|t|b|l|r|ss|se|es|ee|tl|tr|bl|br|x|y))?-(?:md|lg|xl|2xl|3xl)|shadow-(?:xs|sm|md|lg|xl|2xl)|uppercase)" +
    "(?=$|[\\s\"'`)\\],}])",
  "gm",
);

/** The Tailwind steps a corner, a shadow or a capital is spelt with instead of its role. */
export function rawShapeClasses(code) {
  return code.match(RAW_SHAPE) ?? [];
}

function main() {
  const perFile = [];
  let total = 0;
  for (const file of walk(SRC)) {
    const hits = hardcodedColours(stripComments(readFileSync(file, "utf8")));
    if (hits.length) {
      perFile.push([file.slice(SRC.length + 1), hits.length]);
      total += hits.length;
    }
  }

  perFile.sort((a, b) => b[1] - a[1]);

  /* ── The role-class ratchet (0.33) ────────────────────────────────────────────────── */

  /**
   * Which tokens have a utility, per property, as tokens.css's `@theme inline` block declares
   * them — so a role that gains a utility starts counting the day it does. The table both
   * this and `@eifi1/ui-kit/eslint` read is that block re-rendered; a stale one fails here,
   * before it can let an app's lint miss the new role. `divide-*` and the side borders
   * (`border-t-*`, `border-x-*` …) read `--border-color-*`, as Tailwind does. The money
   * colours are theme names since 0.34 (`text-money-income`, with variants), so
   * `text-[var(--money-income)]` counts like any role. A width typed `length:` —
   * `ring-[length:var(--focus-ring-width)]` — is read against the WIDTH namespaces, where
   * `ring-focus` lives. The matcher (src/eslint/role-utilities.ts) reads `text-[var(--text-muted)]`,
   * `hover:bg-[var(--bg-hover)]`, `border-t-[var(--border)]`, `focus-visible:ring-[var(--brand)]/40`,
   * `ring-offset-[var(--bg-surface)]` and `focus-visible:ring-[length:var(--focus-ring-width)]`,
   * preceded by a start, a space, a quote or a variant's colon.
   */
  const declared = roleUtilitiesFromCss(readFileSync(join(ROOT, "tokens.css"), "utf8"));
  if (!declared) {
    console.error("✖ tokens.css has no @theme inline block — the role utilities are gone, or this parser is");
    process.exit(1);
  }
  if (JSON.stringify(declared) !== JSON.stringify(ROLE_UTILITIES)) {
    console.error(
      "✖ src/eslint/role-utilities.generated.ts is not tokens.css's @theme inline block — run:\n" +
        "    node scripts/gen-role-utilities.mjs\n" +
        "  (this check and @eifi1/ui-kit/eslint both read that table)",
    );
    process.exit(1);
  }

  const rolePerFile = [];
  let roleTotal = 0;
  for (const file of walk(SRC)) {
    const n = findRoleClasses(stripComments(readFileSync(file, "utf8")), ROLE_UTILITIES).length;
    if (n) {
      rolePerFile.push([file.slice(SRC.length + 1), n]);
      roleTotal += n;
    }
  }
  rolePerFile.sort((a, b) => b[1] - a[1]);

  let failed = false;
  if (total > BUDGET) {
    // The per-file tally is the lead for a failure; a passing run is one line.
    for (const [file, n] of perFile) console.error(`  ${String(n).padStart(4)}  ${file}`);
    console.error(`\nhardcoded colour utilities in src/: ${total}  (budget ${BUDGET})`);
    console.error(
      `\n::error::${total - BUDGET} new hardcoded colour utilit${total - BUDGET === 1 ? "y" : "ies"}.\n` +
        `Use a token from tokens.css instead — --text-muted, --bg-hover, --border, --danger, …\n` +
        `If the colour genuinely has no token, add one rather than raising this budget.`,
    );
    failed = true;
  } else {
    console.log(`✓ hardcoded colour utilities in src/: ${total}  (budget ${BUDGET})`);
    if (total < BUDGET) {
      console.log(`  Budget is ${BUDGET - total} above the real count — lower TOKEN_BUDGET to ${total}.`);
    }
  }

  if (roleTotal > ROLE_BUDGET) {
    for (const [file, n] of rolePerFile.slice(0, 30)) console.error(`  ${String(n).padStart(4)}  ${file}`);
    console.error(`\n[var(--role)] classes with a role utility in src/: ${roleTotal}  (budget ${ROLE_BUDGET})`);
    console.error(
      `\n::error::${roleTotal - ROLE_BUDGET} new [var(--role)] class${roleTotal - ROLE_BUDGET === 1 ? "" : "es"}.\n` +
        `Use the role utility instead: text-[var(--text-muted)] → text-muted, bg-[var(--bg-surface-2)] →\n` +
        `bg-surface-2, border-[var(--border)] → border-subtle, bg-[var(--danger-bg)] → bg-danger-soft,\n` +
        `ring-offset-[var(--bg-surface)] → ring-offset-surface, ring-[length:var(--focus-ring-width)] → ring-focus …\n` +
        `(tokens.css, the @theme inline block). Never raise this budget.`,
    );
    failed = true;
  } else {
    console.log(`✓ [var(--role)] classes with a role utility in src/: ${roleTotal}  (budget ${ROLE_BUDGET})`);
    if (roleTotal < ROLE_BUDGET) {
      console.log(
        `  Budget is ${ROLE_BUDGET - roleTotal} above the real count — lower ROLE_CLASS_BUDGET to ${roleTotal}.`,
      );
    }
  }
  const shapePerFile = [];
  for (const file of walk(SRC)) {
    const hits = rawShapeClasses(stripComments(readFileSync(file, "utf8")));
    if (hits.length) shapePerFile.push([file.slice(SRC.length + 1), hits]);
  }
  if (shapePerFile.length) {
    for (const [file, hits] of shapePerFile) console.error(`  ${file}: ${hits.join(" ")}`);
    console.error(
      `\n::error::a Tailwind step where a corporate design's role belongs (docs/corporate-design.md).\n` +
        `Corners: rounded-control (a button, a field), rounded-popover (a menu), rounded-surface (a card,\n` +
        `a dialog), rounded-box (a box in a page), rounded-panel, rounded-sheet. Shadows: shadow-raised,\n` +
        `shadow-float, shadow-overlay, shadow-dialog, shadow-panel. Capitals: caps tracking-caps.`,
    );
    failed = true;
  } else {
    console.log("✓ corners, shadows and capitals in src/ by their role: 0 Tailwind steps");
  }
  if (failed) process.exit(1);
}

// Run as a script; imported (by its test), it only offers hardcodedColours and rawShapeClasses.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
