import { Children, createContext, useContext, useEffect, useId, useState } from "react";
import type {
  ComponentPropsWithoutRef,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { Check, ChevronDown, ExternalLink, Minus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";
import { DropLine, type DropLineEdge } from "./drop-line";
import { hasContent } from "../lib/presence";
import { FOCUS_RING } from "./focus-ring";
import { Spinner } from "./spinner";
import { StatusDot } from "./status-dot";
import { Collapse } from "./disclosure";
import { toneTextClass } from "./signed-amount";
import type { TextTone } from "./signed-amount";
import { useKitLabels, useKitLink } from "../i18n/kit-labels";
import { externalRel, pickLinkRenderer } from "./text-link";
import {
  LockedReason,
  mergeDescribedBy,
  useLockFocusHandover,
  useLockReason,
  type DisabledReasonDisplay,
} from "./field-parts";
import type { CommitScope } from "./write-lock";
import { DEFAULT_LIST_LABELS } from "./list-labels";
import { Button } from "./button";
import { CHECKBOX_BOX_CLASS, CHECKBOX_BOX_ON_CLASS, CHECKBOX_GLYPH_CLASS } from "./checkbox-look";

/* ── Labels ───────────────────────────────────────────────────────────────── */

export interface ListLabels {
  /** Read after an unread row's title — the dot alone says nothing to a screen reader. */
  unread: string;
  /** Read after an external row's title: the row leaves the app in a new tab. */
  opensInNewTab: string;
  /** 0.51.4: the row under a {@link ListProps.limit}ed list that opens the rest, with
   *  the WHOLE list's count — "Show all (12)". Optional, as every key added to a
   *  namespace an app may annotate: left out, the provider's, then English. */
  showAll?: (count: number) => string;
  /** 0.51.4: the same row once the list is open, folding it back. */
  showFewer?: string;
}

// Defined in ./list-labels, which holds no component code (0.34, KS U8).
export { DEFAULT_LIST_LABELS };

/* ── List ─────────────────────────────────────────────────────────────────── */

/**
 * `compact` 36px-ish rows for a dense panel (an inbox in a menu), `default` the ~44px
 * row every site draws with `py-2.5`, `comfortable` for a list that is the page.
 */
export type ListDensity = "compact" | "default" | "comfortable";
/** `divider`: a rule between rows (kastlan's `divide-y` lists); `gap`: a small space
 *  between rows (lenkbank's `space-y-2`, kastlan's `space-y-1`); `none`: flush. */
export type ListSeparator = "divider" | "gap" | "none";

const ListContext = createContext<{ density: ListDensity; separator: ListSeparator }>({
  density: "default",
  separator: "gap",
});

export interface ListProps extends Omit<ComponentPropsWithoutRef<"ul">, "role"> {
  /** `ol` when the order means something (a ranked list, numbered segments). */
  as?: "ul" | "ol";
  /** Every row's density, unless a row says otherwise. Default `default`. */
  density?: ListDensity;
  /** Default `gap`. */
  separator?: ListSeparator;
  /** The `<ul>` (or `<ol>`). A React 19 ref prop since 0.34 (MOD-4, refactor audit
   *  2026-10); it was `forwardRef`. */
  ref?: Ref<HTMLUListElement>;
  /**
   * Show the first `limit` rows, then a "Show all (n)" row that opens the rest and turns
   * into "Show fewer" (0.51.4, keksdose run 89: a long "Placed only roughly" list on its
   * Matching report could only fold as a whole, so it opened as nothing or everything).
   * A list of `limit` rows or fewer draws them all, with no such row. Rows are counted as
   * `Children` counts them: one per `ListItem`, a fragment as one.
   *
   * The row is a button with `aria-expanded`, controlling the list, in the list's last
   * item: a reader hears "list, 6 items" for five rows and the Show all. Until 0.52 that
   * item was `role="none"`, which left the button standing in the list itself — axe 4.13
   * fails `aria-required-children` on it, and a `<ul>` may hold nothing but items (refactor
   * audit 2026-10-30, found building 0.51.7; DataTable's phone list made the same call for
   * its leading row).
   */
  limit?: number;
}

/** The show-all row's inset, in step with each density's row padding (`PAD`). */
const MORE_PAD: Record<ListDensity, string> = {
  compact: "px-2 py-1",
  default: "px-3 py-1.5",
  comfortable: "px-4 py-2",
};

/**
 * The list of {@link ListItem}s.
 *
 * A `<ul>` with an explicit `role="list"`: Safari drops a list's semantics once its
 * bullets are styled away, and "list, 7 items" is exactly what a screen-reader user
 * wants to hear before the first row.
 */
export function List({
  ref,
  as = "ul",
  density = "default",
  separator = "gap",
  limit,
  className,
  children,
  ...rest
}: ListProps) {
  const Tag = as;
  const labels = useKitLabels("list", DEFAULT_LIST_LABELS);
  const [open, setOpen] = useState(false);
  const generatedId = useId();
  const id = rest.id ?? generatedId;
  const rows = limit === undefined ? null : Children.toArray(children);
  const folds = rows !== null && rows.length > Math.max(0, limit!);
  return (
    <ListContext.Provider value={{ density, separator }}>
      <Tag
        {...rest}
        id={folds ? id : rest.id}
        ref={ref as Ref<HTMLUListElement & HTMLOListElement>}
        role="list"
        className={cn(
          "m-0 flex list-none flex-col p-0",
          separator === "gap" && (density === "compact" ? "gap-0.5" : "gap-1"),
          className,
        )}
      >
        {/* The same array folded and open: `Children.toArray` re-keys every row (`.$a`),
            so the raw `children` on one side remounted the first rows at each toggle and
            dropped their state — an opened row, a typed input (audit 2026-10-30 DSP-20). */}
        {folds && !open ? rows.slice(0, Math.max(0, limit!)) : (rows ?? children)}
        {folds && (
          <li className={MORE_PAD[density]}>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen((was) => !was)}
            >
              {open
                ? (labels.showFewer ?? DEFAULT_LIST_LABELS.showFewer)
                : (labels.showAll ?? DEFAULT_LIST_LABELS.showAll!)(rows.length)}
            </Button>
          </li>
        )}
      </Tag>
    </ListContext.Provider>
  );
}

/* ── ListItem ─────────────────────────────────────────────────────────────── */

/** What {@link ListItemProps.renderLink} is handed. Spread it onto your router's link,
 *  mapping `href` to what it calls it — `({ href, ...p }) => <Link to={href} {...p} />`. */
export interface ListItemLinkProps {
  href: string;
  /** The row's target look — keep it, or the row's padding and focus ring go. */
  className: string;
  children: ReactNode;
  ref?: Ref<HTMLAnchorElement>;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onAuxClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  "aria-current"?: "true";
  "aria-busy"?: true;
  id?: string;
  [key: `aria-${string}`]: string | boolean | number | undefined;
  [key: `data-${string}`]: unknown;
}

const PAD: Record<ListDensity, { target: string; actions: string; leadingActions: string; gap: string; body: string }> =
  {
    compact: {
      target: "gap-2 px-2 py-1.5",
      actions: "pe-1.5",
      leadingActions: "ps-1.5",
      gap: "gap-0.5",
      body: "px-2 pb-1.5",
    },
    default: {
      target: "gap-3 px-3 py-2.5",
      actions: "pe-2",
      leadingActions: "ps-2",
      gap: "gap-1",
      body: "px-3 pb-2.5",
    },
    comfortable: {
      target: "gap-3 px-4 py-3",
      actions: "pe-3",
      leadingActions: "ps-3",
      gap: "gap-1",
      body: "px-4 pb-3",
    },
  };

/** {@link ListItemBaseProps.trailingTone}: a {@link TextTone}, or `inherit` — no
 *  colour of the slot's own, so an element's colour (or the row's) stands. */
export type ListItemTrailingTone = TextTone | "inherit";

/** {@link ListItemProps}' `checkedStyle`: how a checked row's title looks. `strike` crosses
 *  it out and mutes it (a shopping list's item in the basket, a done task); `none` leaves it
 *  as it is, so the box alone says it (a choice of options). */
export type ListItemCheckedStyle = "strike" | "none";

// The kit's focus frame (§5), inset so the row's own border and its neighbours do not
// clip it.
const TARGET_RING = cn(FOCUS_RING, "focus-visible:ring-inset");

/**
 * A control in {@link ListItemBaseProps.leadingActions} is a full-size touch target (0.59,
 * keksdose live #497, Marcel 2026-11-10): on a shopping list a tap on the ROW opens the item
 * and the box before it TICKS the item, and a 16 px `Checkbox` there was no target for a thumb.
 * Each button and each kit `Checkbox` box in the slot gets an invisible hit area, an `::after`
 * centred on it: 44 px square (WCAG 2.5.5's size, IconButton `lg`'s), 48 px from Large (the
 * §4 target, `TOUCH_TARGET_LARGE`'s), and never smaller than the control (`min(0px, …)`).
 *
 * Positioned, so it changes neither the row's layout nor the control's look; round a 16 px box
 * it reaches 14 px past it, over the row's start padding and the target's own (16 px at
 * `comfortable`; at `default`'s 12 and `compact`'s 8 its last 2 or 6 px cover the start of the
 * row's icon or title, which a tap there then misses). A button takes a tap on its own
 * `::after`; the box's wrapper hands one on its `::after` to the box (Checkbox's `tapBox`),
 * since an `<input>` draws no pseudo-element of its own.
 *
 * The slot's, by descendant selectors, rather than a ListItem prop that draws a box of its
 * own: every control a caller already puts there gains it, a box keeps all of Checkbox's
 * props (`commit`, `disabledReason`, `indeterminate`, a `ref`) and its name (the caller's
 * `aria-label`, "Done: Bread"), and there is one checkbox API, not two. A DOM selector reaches
 * nothing the slot portals elsewhere (a menu a leading button opens). Not the checkable row
 * (`checked`): there the whole row is the box.
 */
const LEADING_TARGETS = [
  "[&_button]:relative",
  "[&_button]:after:absolute",
  "[&_button]:after:content-['']",
  "[&_button]:after:inset-[min(0px,calc((100%-44px)/2))]",
  "large:[&_button]:after:inset-[min(0px,calc((100%-48px)/2))]",
  "[&_[data-slot=checkbox-box]]:after:absolute",
  "[&_[data-slot=checkbox-box]]:after:content-['']",
  "[&_[data-slot=checkbox-box]]:after:inset-[min(0px,calc((100%-44px)/2))]",
  "large:[&_[data-slot=checkbox-box]]:after:inset-[min(0px,calc((100%-48px)/2))]",
].join(" ");

/**
 * §4 "ListItem: title, subtitle and meta wrap instead of truncating" at Large and Extra
 * large (docs/text-size-harmonization.md). `large:` variants over the Normal look, so
 * a list keeps its one-height rows at Normal and costs no render to switch: a one-line
 * line is `truncate-until-large` (tokens.css, 0.33 §10.17: `truncate`, and at Large a
 * wrap that breaks a word too long for the row — the kit's one name for what this file
 * spelt as `WRAP_AT_LARGE`), a `line-clamp-2` lets go. An ellipsis hides the end of a
 * name, which is the part a reader who needs big type cannot recover by squinting.
 */
const UNCLAMP_AT_LARGE = "large:line-clamp-none";

interface ListItemBaseProps {
  /** The row's name: one line, truncated — unless {@link titleLines} says otherwise. */
  title: ReactNode;
  /**
   * How many lines the title may take. `1` (default) truncates with an ellipsis, which
   * is right for a name the app chose — a unit number, a user, a file — where the
   * cut-off end is still recognisable and every row keeps one height.
   *
   * `2` clamps at two lines; `"all"` shows every line, breaking inside a long word
   * rather than overflowing. For rows whose only name is free text a person typed
   * (kastlan 44): a defect or a note titled by its description, where the first 30
   * characters on a phone say nothing and there is no other field to tell two rows
   * apart. Pair it with `align="start"` so the icon stays by the first line.
   */
  titleLines?: 1 | 2 | "all";
  /** The line under it: one line, truncated — or two, with `subtitleLines={2}`. */
  subtitle?: ReactNode;
  /** `2` for a line that is a body rather than a label (keksdose's notification text). */
  subtitleLines?: 1 | 2;
  /**
   * A small line ABOVE the title, in the caption type: the group a row belongs to, a
   * date heading, a category ("Groceries · weekly"). Part of the target and of its
   * name, read before the title. One line, truncated.
   */
  overline?: ReactNode;
  /** A third line in the caption type: a timestamp, "Updated …" (lenkbank's projects). */
  meta?: ReactNode;
  /**
   * Let {@link meta} wrap: it becomes a wrapping row (`flex-wrap`, a small gap)
   * instead of one truncated line — for a run of chips (keksdose's payee-backfill
   * tags), which otherwise had nowhere to go but the body, outside the target. Still
   * inside the target, so still no controls: chips that only show, not ones that
   * remove themselves.
   */
  metaWrap?: boolean;
  /**
   * Content INSIDE the main target, under the title, subtitle and meta: a progress or
   * budget bar, a sparkline, a strip of figures (keksdose's food-group bars). Unlike
   * {@link children}, which sits outside the target, a click on it is a click on the
   * row, and its hover fill covers it.
   *
   * Because it is inside the button or link it obeys the {@link trailing} rule: shown,
   * never operated — no buttons, links or inputs (invalid HTML in a button, and folded
   * into its name). Its text joins the row's accessible name, so give a bar that only
   * repeats a figure already in the row `aria-hidden`. Rendered in a block `<span>`,
   * full width of the TEXT COLUMN only — the column the title and subtitle are in, not
   * the whole row: it starts after the {@link icon} / {@link leading} and stops where
   * {@link trailing} begins, so a meter under a row with a trailing figure is as wide as
   * the title, not run on under the figure (keksdose's budget rows). For a bar across
   * the full row, put it in {@link children} (outside the target) or leave `trailing`
   * off and show the figure in `meta`. Strictly a button holds phrasing content only; the
   * kit's `ProgressBar` draws `<div>`s, which every browser lays out and reads fine
   * there but an HTML validator flags.
   */
  content?: ReactNode;
  /** A Lucide icon before the text, muted, at 16px. */
  icon?: LucideIcon;
  /** Anything else before the text — an avatar, a file-type badge, a drag handle. */
  leading?: ReactNode;
  /**
   * Inside the main target, at its end: a status chip, a file size, a count. It is part
   * of what the row's click does and part of its accessible name — so never a control.
   * Controls go in {@link actions}.
   */
  trailing?: ReactNode;
  /**
   * The colour of the {@link trailing} slot. Default `muted` — today's look, right for
   * a size or a count in plain text. `inherit` sets none, so an element's own colour
   * (an amount coloured by its sign) stands without a second override; any
   * {@link TextTone} colours a plain-text figure (`"danger"` for an overdue count).
   */
  trailingTone?: ListItemTrailingTone;
  /**
   * Controls BESIDE the main target, never inside it: copy, delete, "Open".
   *
   * A button inside a button (or a link) is invalid HTML, and a screen reader folds the
   * inner one into the outer one's name where it cannot be reached. lenkbank found this
   * three times (profile-bar.tsx:110, projects-page.tsx:61, segment-list.tsx:165) and
   * solved it the same way each time: the row's target and its actions are siblings in
   * one bordered box. That is this slot — and being siblings is also what stops a click
   * on "Copy" from selecting the row.
   */
  actions?: ReactNode;
  /**
   * Controls BEFORE the main target, never inside it: a selection checkbox, a drag
   * handle that is a button. The mirror of {@link actions} at the start edge — a
   * sibling of the target, so checking the box does not activate (or expand) the row
   * and the checkbox keeps its own name. Give the control an `aria-label` naming the
   * row ("Select Groceries"), since it is not inside the row's name. Anything that only
   * shows goes in {@link leading}, inside the target.
   *
   * Each button and each {@link Checkbox} box here is a full-size touch target (0.59): an
   * invisible 44 px hit area round it (48 px from Large) that leaves the row's layout and the
   * control's look as they were — so a row can OPEN on a tap (`onClick`) while the box before
   * it TICKS (keksdose's shopping list: `aria-label` "Done: Bread"). For a row that is only
   * a box, use `checked` instead.
   */
  leadingActions?: ReactNode;
  /**
   * Rich content UNDER the title row and outside its target: photos, per-row buttons,
   * form fields — kastlan's handover room inspector (room-inspector.tsx), the handover
   * detail page and the wizard's defects step (wizard/defects-step.tsx), which draw
   * each room or defect as a `Card variant="inset"` because a row could not hold a
   * photo strip with its own buttons.
   *
   * The same rule as {@link actions}, one row down: the title area stays ONE named
   * target (the button or link, with the title and subtitle as its name), and the body
   * is its sibling, never nested in it — a thumbnail's "Remove" inside the row's button
   * would be invalid HTML and unreachable by a screen reader. The body is a
   * `role="group"` named by the row's title (`aria-labelledby`), so tabbing into the
   * third photo's button of the second room is heard as "Kitchen, group" first rather
   * than as a button floating free of any row. Inside the row's box, so a `selected`
   * border and a `divider` hold both; the hover fill stays on the target alone, since
   * the body is not what a click on the row does.
   */
  children?: ReactNode;
  /** Classes on the {@link children} body. */
  bodyClassName?: string;
  /**
   * The unread mark: a brand dot at the row's end, the title in semibold, and "Unread"
   * read after the title (keksdose notification-inbox.tsx:215). For another status,
   * pass your own mark in {@link status}.
   */
  unread?: boolean;
  /** A mark in the unread dot's place — a `StatusDot` of another tone, a count. */
  status?: ReactNode;
  /**
   * The row is the chosen one — a brand border on the raised surface (lenkbank's
   * profile bar and segment list). `aria-current="true"` on the target: the row is the
   * current one of a set, which is what those lists mean, not a pressed toggle.
   */
  selected?: boolean;
  disabled?: boolean;
  /**
   * Work under way on the row — keksdose's attachment download (support-attachments
   * .tsx:91). A spinner takes the trailing edge, the target is `aria-busy`, and a
   * second click is ignored. The row keeps focus: `aria-disabled`, not `disabled`, so
   * a keyboard user is not dropped back to the top of the page mid-download.
   */
  loading?: boolean;
  /** Overrides the {@link List}'s density for this row. */
  density?: ListDensity;
  /** `start` for rows whose text runs to two or three lines, so the icon sits by the
   *  title rather than the middle of the paragraph. Default `center`. */
  align?: "center" | "start";
  /** Classes on the visible row (the bordered box). */
  className?: string;
  /** Classes on the main target (the button, link or static block). */
  targetClassName?: string;
  /**
   * Extra attributes and handlers for the main target — e.g. HTML5 drag-and-drop
   * (`draggable`, `onDragStart`, `onDragEnd`): lenkbank's segment list drags the WHOLE
   * 44px row, and a grip inside the button cannot start a drag in Firefox. Spread first,
   * so the row's own role, name, state and click handling always win.
   */
  targetProps?: HTMLAttributes<HTMLElement>;
  /**
   * 0.67: the line a dragged row would land on, along this row's top edge (`before`) or
   * bottom edge (`after`) — what {@link useReorder}'s `drag` hands over in `row.props`.
   * `null` or unset draws none.
   */
  dropLine?: DropLineEdge | null;
  /** 0.67: this row is the one being dragged ({@link useReorder}'s `drag`): drawn faded. */
  dragging?: boolean;
  /**
   * A visible border while unselected, instead of the transparent one. For rows laid out
   * as a wrapping strip (lenkbank's profile bar), where borderless rows read as loose
   * text. The selected row's brand border is unchanged.
   */
  bordered?: boolean;
  /** `div` for a single row outside a {@link List}; an `<li>` must sit in a list. */
  as?: "li" | "div";
  /**
   * Wraps the visible row (the bordered box: target, actions and body) in an element
   * of your own, INSIDE the `<li>` — a `<Tooltip>` explaining why the row is disabled,
   * an app's save guard: `renderRow={(row) => <Tooltip label="Locked">{row}</Tooltip>}`.
   *
   * The wrapper otherwise had to go round the whole `ListItem`, which put a `<span>`
   * between the `<ul>` and its `<li>` (invalid; the list stops counting items), so
   * callers wrote `<li><Wrapper><ListItem as="div" /></Wrapper></li>` — and lost the
   * divider and its spacing, which sit on the row's own `<li>`. Here the `<li>` stays
   * the list's child and keeps both. The `<li>` becomes a column and the row takes the
   * full width, so an inline wrapper (the tooltip's `inline-flex` span) still stretches
   * the row across the list.
   *
   * `row` is the row BOX (a `<div>`), not the target: a wrapper that forces a prop onto
   * its child with `cloneElement` — a save guard that injects `disabled` while a form is
   * dirty (keksdose's SaveGuard) — sets it on that div, where it does nothing, and the
   * button inside stays live. Pass `disabled` (or `loading`) to the ListItem yourself,
   * from the same state the guard reads, and let the wrapper only explain it:
   * `<ListItem disabled={dirty} renderRow={(row) => <Tooltip label="Save first">{row}</Tooltip>} />`.
   */
  renderRow?: (row: ReactElement) => ReactNode;
  /** Reaches the main target — the element with the row's name and action. */
  id?: string;
  [key: `aria-${string}`]: string | boolean | number | undefined;
  [key: `data-${string}`]: unknown;
  /** The main target — the row's `<a>`, `<button>` or `<div>`, where `id` goes. A React
   *  19 ref prop since 0.34 (MOD-4, refactor audit 2026-10); it was `forwardRef`. */
  ref?: Ref<HTMLElement>;
}

/**
 * The row is ONE thing to activate, so the types allow one: a button, an in-app link,
 * an external link, a disclosure, a checkbox, or nothing (a static row, like kastlan's
 * passkey and user lists).
 */
export type ListItemProps = ListItemBaseProps &
  (
    | ({
        /** Makes the row a button — select, open, mark read. */
        onClick: (event: MouseEvent<HTMLButtonElement>) => void;
        /**
         * Why the row's click is not available — {@link Button}'s `disabledReason`, for
         * a row whose click WRITES (mark read, assign, toggle a grant). keksdose K3: such
         * rows sat behind a `SaveGuard` that forced a native `disabled`, out of the tab
         * order, so the reason never reached a keyboard; `renderRow` with a Tooltip could
         * explain it but not keep the row reachable.
         *
         * With a reason the row's button is `aria-disabled` instead: still focusable, a
         * click does nothing, the reason is a line under the row at Large and on a touch
         * screen, else in the kit {@link Tooltip} over the row (`disabledReasonDisplay`),
         * and on its `aria-describedby`, and the row wears the disabled look. It wins over
         * `disabled`. The row's `actions` are untouched — each control there is its own.
         */
        disabledReason?: ReactNode;
        /** Where the reason shows — {@link Button}'s `disabledReasonDisplay`. A long list
         *  of locked rows under a banner that already says why can keep it to the
         *  tooltip with `"tooltip"` (DUP-3). */
        disabledReasonDisplay?: DisabledReasonDisplay;
        /**
         * The row's click COMMITS. Under a locked {@link WriteLockProvider} it is locked
         * the `disabledReason` way with the lock's reason (which wins over its own). No
         * provider, or an unlocked one: no effect. Button's `commit`, for keksdose K3.
         */
        commit?: CommitScope;
        href?: never;
        renderLink?: never;
        external?: never;
        referrer?: never;
        onAuxClick?: never;
      } & NotExpandable &
        NotCheckable)
    | ({
        /**
         * Makes the row a link. A real `<a href>`, so a middle click opens it in a
         * background tab (keksdose feedback #451) — which a button calling `navigate`
         * cannot do.
         */
        href: string;
        /** Your router's link for an in-app `href`. Default: the `<UiKitProvider
         *  linkComponent>`, then `<a>`. The API `Chip`, `StatTile` and `MenuItem`
         *  share. Ignored for an `external` row. */
        renderLink?: (props: ListItemLinkProps) => ReactElement;
        /**
         * The link leaves the app: a plain `<a target="_blank" rel="noopener
         * noreferrer">` with an external-link mark, and "opens in a new tab" read
         * after the title. keksdose's inbox rows whose URL is absolute.
         */
        external?: boolean;
        /** 0.63: an `external` row that counts for the site it names — `rel="noopener"`
         *  alone (no `noreferrer`, no `nofollow`); the mark and the new-tab note stay. See
         *  `TextLink`'s `referrer`. Ignored without `external`. */
        referrer?: boolean;
        /** Runs on a click, before the navigation (mark the row read). */
        onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
        /** Runs on a middle click, which fires no `click` — keksdose marks a
         *  notification read here too, so a row opened into a background tab does not
         *  stay unread. */
        onAuxClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
        disabledReason?: never;
        disabledReasonDisplay?: never;
        commit?: never;
      } & NotExpandable &
        NotCheckable)
    | ({
        onClick?: never;
        href?: never;
        renderLink?: never;
        external?: never;
        referrer?: never;
        onAuxClick?: never;
        disabledReason?: never;
        disabledReasonDisplay?: never;
        commit?: never;
      } & NotExpandable &
        NotCheckable)
    | ({
        /**
         * Makes the row a disclosure: the target is a button with `aria-expanded` and a
         * turning chevron at its end, and this opens under the row, outside the target
         * (so it may hold controls), animated by {@link Collapse}. keksdose's collapsible
         * groups — a group row with a select-all checkbox before it
         * ({@link ListItemBaseProps.leadingActions}) and its members inside.
         *
         * The row's ONE action is the toggle, so it takes no `onClick` or `href`. The
         * content is a `role="group"` named by the title, unmounted while shut (as a
         * `Disclosure`'s body is).
         */
        expandedContent: ReactNode;
        /** Controlled open state. Leave it out for the row to keep its own. */
        expanded?: boolean;
        /** The uncontrolled row's first state. Default `false`. */
        defaultExpanded?: boolean;
        /** Runs on every toggle with the new state. */
        onExpandedChange?: (expanded: boolean) => void;
        onClick?: never;
        href?: never;
        renderLink?: never;
        external?: never;
        referrer?: never;
        onAuxClick?: never;
        disabledReason?: never;
        disabledReasonDisplay?: never;
        commit?: never;
      } & NotCheckable)
    | ({
        /**
         * Makes the row a CHECKBOX (0.58, keksdose's shopping list): the WHOLE row is the
         * toggle, and the kit draws the box at its start. A 16 px `Checkbox` in the row is
         * no target for a thumb in a shop aisle, so keksdose's checklist took a tap
         * anywhere on the row by hand (`targetProps.onClick`, minus the box's own).
         *
         * The target is `role="checkbox"` with `aria-checked` (`"mixed"` for a section's
         * row whose items are partly ticked), named by the {@link title} alone (an
         * `aria-label` of yours wins) and described by the overline, subtitle, meta and
         * trailing slot: "Bread, checkbox, not checked, 500 g" rather than one long name.
         * Space toggles it; Enter does not, as on a native checkbox. Controlled, as every
         * kit field value is.
         *
         * The row's ONE action is the box, so it takes no `onClick`, `href` or
         * `expandedContent`: a checkbox inside a button, or a toggle that both ticks and
         * folds, is two controls in one target. A section's items go in {@link children},
         * the body under the row (a `role="group"` named by its title), and its count
         * ("1 of 2") in {@link trailing}. Passed anyway (from untyped code), the box wins
         * and a development build warns once.
         */
        checked: boolean | "mixed";
        /** Called with the new state on a click, a tap or Space: `true` from unchecked and
         *  from `"mixed"`, `false` from checked. */
        onCheckedChange?: (checked: boolean) => void;
        /** How a checked row's title looks. Default `none`; `strike` for a shopping list. */
        checkedStyle?: ListItemCheckedStyle;
        /** Why the box cannot be changed: still focusable, Space and a click do nothing,
         *  the reason as on a button row (see `onClick`'s `disabledReason`). */
        disabledReason?: ReactNode;
        /** Where the reason shows — {@link Button}'s `disabledReasonDisplay`. */
        disabledReasonDisplay?: DisabledReasonDisplay;
        /** Ticking SAVES: locked under a locked {@link WriteLockProvider}, as a button
         *  row's `commit` is — a read-only viewer's or a done list's box. */
        commit?: CommitScope;
        onClick?: never;
        href?: never;
        renderLink?: never;
        external?: never;
        referrer?: never;
        onAuxClick?: never;
      } & NotExpandable)
  );

interface NotExpandable {
  expandedContent?: never;
  expanded?: never;
  defaultExpanded?: never;
  onExpandedChange?: never;
}

interface NotCheckable {
  checked?: never;
  onCheckedChange?: never;
  checkedStyle?: never;
}

/**
 * One row of a {@link List}: leading icon or avatar, title and subtitle (both
 * truncating by default), a trailing slot, and — beside the row, not inside it — its actions.
 *
 * At Large and Extra large (0.32, docs/text-size-harmonization.md §4) nothing in it
 * truncates: the overline, title, subtitle and meta wrap, a two-line clamp lets go, and
 * a trailing slot drops under the text when the two no longer fit side by side. The
 * rows lose their one height there; that is the trade the reader asked for.
 *
 * All three apps draw this row by hand, a dozen times: kastlan's units
 * (building-detail-page.tsx:402), open tickets (group-overview-page.tsx:160), activity
 * feed (activity-feed.tsx:53), company users (platform-company-detail-page.tsx:140)
 * and passkeys (passkeys-card.tsx:75); keksdose's notification inbox and attachment
 * downloads; lenkbank's profiles, projects and segments. The copies differ in the
 * details that are easy to get wrong — which of them truncate, whether the actions
 * are nested in the button, whether a link row is a link at all.
 */
export function ListItem({
  ref,
  title,
  titleLines = 1,
  overline,
  subtitle,
  subtitleLines = 1,
  meta,
  metaWrap = false,
  content,
  icon: Icon,
  leading,
  trailing,
  trailingTone = "muted",
  actions,
  leadingActions,
  unread = false,
  status,
  selected = false,
  disabled = false,
  loading = false,
  density: densityProp,
  align = "center",
  className,
  targetClassName,
  targetProps,
  dropLine = null,
  dragging = false,
  bordered = false,
  as = "li",
  renderRow,
  children,
  bodyClassName,
  href,
  renderLink,
  external = false,
  referrer = false,
  onClick,
  onAuxClick,
  disabledReason,
  disabledReasonDisplay,
  commit,
  expandedContent,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  checked,
  onCheckedChange,
  checkedStyle = "none",
  ...rest
}: ListItemProps) {
  const list = useContext(ListContext);
  const labels = useKitLabels("list", DEFAULT_LIST_LABELS);
  const kitLink = useKitLink();
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const density = densityProp ?? list.density;
  const pad = PAD[density];
  // A checkable row is its own one action (see `checked`): an `onClick`, `href` or
  // `expandedContent` the types refused but untyped code passed is dropped, never nested.
  const checkable = checked !== undefined;
  const misused = checkable && (onClick !== undefined || href !== undefined || expandedContent !== undefined);
  useEffect(() => {
    if (misused) warnCheckableOnce();
  }, [misused]);
  const expandable = expandedContent !== undefined && !checkable;
  const expanded = expandable && (expandedProp ?? ownExpanded);
  const isLink = href !== undefined && !disabled && !checkable;
  const isButton = checkable || (!isLink && (onClick !== undefined || expandable) && href === undefined);
  const interactive = isLink || isButton;
  // A link that leaves the app, even when disabled (its marks still say where it went).
  const outward = external && href !== undefined && !checkable;
  // Only an onClick or a checkable row takes a reason (the types allow no other); the
  // hook runs on every row so the hook order never depends on which kind of row this is.
  const lock = useLockReason(commit, disabledReason);
  const locked = lock.locked && isButton && !expandable;
  // The lock moves the row's button in or out of its reason's frame, which mounts it anew:
  // a row that held the focus hands it to its new self, as Button does (refactor audit
  // 2026-12-08, FLD-1: keksdose's checkable shop rows under DoneListLock). Only the button
  // takes it; a link or a plain row is never locked.
  const ownButtonRef = useLockFocusHandover(locked, ref as Ref<HTMLButtonElement> | undefined);
  const inert = disabled || loading || locked;
  // `hasContent` (refactor audit 2026-10-30, DUP-14): a `""` body opened an empty line.
  const hasBody = hasContent(children);
  // Anything under the row's own line: the box turns into a column, and the target
  // takes its own corners and hover fill (see `children`).
  const stacked = hasBody || expandable;
  const titleId = useId();
  const expandedId = useId();
  // A checkable row's description, part by part: each line that is there (see `checked`).
  const detailsId = useId();
  const detail = (part: string, present: boolean) => (checkable && present ? `${detailsId}-${part}` : undefined);
  const overlineId = detail("overline", overline != null);
  const subtitleId = detail("subtitle", subtitle != null);
  const metaId = detail("meta", meta != null);
  const trailingId = detail("trailing", trailing != null);
  const struck = checkable && checked === true && checkedStyle === "strike";

  const toggle = () => {
    const next = !expanded;
    if (expandedProp === undefined) setOwnExpanded(next);
    onExpandedChange?.(next);
  };
  // "mixed" ticks everything, as a native indeterminate box does on a click.
  const toggleChecked = () => onCheckedChange?.(checked !== true);

  const mark =
    status ??
    (unread ? <StatusDot tone="brand" size="sm" className={align === "start" ? "mt-1.5" : undefined} /> : null);

  const body = (
    <>
      {checkable && (
        // Checkbox's own box, drawn: the row is the checkbox, so the box only shows it.
        <span
          aria-hidden
          data-slot="list-item-check"
          className={cn(
            "flex items-center justify-center",
            CHECKBOX_BOX_CLASS,
            checked !== false && CHECKBOX_BOX_ON_CLASS,
            align === "start" && "mt-0.5",
          )}
        >
          {checked === "mixed" ? (
            <Minus aria-hidden strokeWidth={3} className={CHECKBOX_GLYPH_CLASS} />
          ) : (
            checked && <Check aria-hidden strokeWidth={3} className={CHECKBOX_GLYPH_CLASS} />
          )}
        </span>
      )}
      {Icon && <Icon className={cn("size-4 shrink-0 text-muted", align === "start" && "mt-0.5")} aria-hidden />}
      {leading}
      {/* With a trailing slot, a basis at Large: below it the trailing chip or figure
          wraps under the text (the target wraps, see `target`) rather than squeezing the
          now-wrapping title into a column one word wide (§4, 240 px effective width). */}
      <span className={cn("flex min-w-0 flex-1 flex-col", trailing != null && "large:basis-40")}>
        {overline != null && (
          <span id={overlineId} className="block truncate-until-large text-caption font-medium leading-snug text-muted">
            {overline}
          </span>
        )}
        <span
          // Names the body's and the expanded content's group, and a checkable row;
          // harmless without one.
          id={stacked || checkable ? titleId : undefined}
          className={cn(
            "block text-sm",
            struck ? "text-muted line-through" : "text-primary",
            titleLines === 1
              ? "truncate-until-large"
              : titleLines === 2
                ? cn("line-clamp-2 break-words", UNCLAMP_AT_LARGE)
                : "break-words",
            unread ? "font-semibold" : "font-medium",
          )}
        >
          {title}
          {unread && <span className="sr-only"> ({labels.unread})</span>}
          {outward && <span className="sr-only"> ({labels.opensInNewTab})</span>}
        </span>
        {subtitle != null && (
          <span
            id={subtitleId}
            className={cn(
              "block text-xs text-muted",
              subtitleLines === 2 ? cn("line-clamp-2 break-words", UNCLAMP_AT_LARGE) : "truncate-until-large",
            )}
          >
            {subtitle}
          </span>
        )}
        {meta != null && (
          <span
            id={metaId}
            className={cn(
              "mt-0.5 text-caption leading-snug text-muted",
              metaWrap ? "flex flex-wrap items-center gap-1" : "block truncate-until-large",
            )}
          >
            {meta}
          </span>
        )}
        {content != null && <span className="mt-1.5 block min-w-0">{content}</span>}
      </span>
      {trailing != null && (
        <span
          id={trailingId}
          className={cn(
            "flex shrink-0 items-center gap-2 text-xs large:ms-auto",
            trailingTone !== "inherit" && toneTextClass(trailingTone),
          )}
        >
          {trailing}
        </span>
      )}
      {loading ? (
        <Spinner label={null} className="size-3.5 shrink-0" />
      ) : (
        outward && <ExternalLink className="size-3.5 shrink-0 text-muted rtl:-scale-x-100" aria-hidden />
      )}
      {mark}
      {expandable && (
        // Turned, not swapped — the Disclosure card's convention: down while shut, up
        // while open. A rotation is its own mirror, so RTL needs nothing.
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
            align === "start" && "mt-0.5",
            expanded && "rotate-180",
          )}
        />
      )}
    </>
  );

  const target = cn(
    "flex min-w-0 flex-1 text-start",
    // §4 at Large: the trailing slot drops under the text when both no longer fit.
    trailing != null && "large:flex-wrap",
    align === "start" ? "items-start" : "items-center",
    pad.target,
    // When stacked the target is the top of the box, not all of it, so it takes its
    // own corners and its own hover fill (see `children`).
    stacked ? "rounded-box" : "rounded-[inherit]",
    stacked && interactive && !inert && !selected && "transition-colors hover:bg-hover",
    interactive && TARGET_RING,
    interactive && !inert && "cursor-pointer",
    // A double tap to tick and untick must not select the words (keksdose's checklist).
    checkable && "select-none",
    loading && "cursor-progress",
    locked && !loading && "cursor-not-allowed",
    targetClassName,
  );

  // `role` is the row's own (a button, a link, or nothing on a static block): a
  // targetProps role would silently turn the row into something else.
  const { role: _ignoredRole, ...targetExtras } = targetProps ?? {};

  let main: ReactNode;
  if (isLink) {
    const linkProps: ListItemLinkProps = {
      ...(targetExtras as Partial<ListItemLinkProps>),
      ...rest,
      ref: ref as Ref<HTMLAnchorElement>,
      href,
      className: target,
      "aria-current": selected ? "true" : undefined,
      "aria-busy": loading || undefined,
      onClick: loading ? (e) => e.preventDefault() : (onClick as ListItemLinkProps["onClick"]),
      onAuxClick,
      children: body,
    };
    const { children: linkBody, ...anchorProps } = linkProps;
    const render = external ? undefined : pickLinkRenderer(renderLink, kitLink, href);
    main = render ? (
      <RenderedLink render={render} {...linkProps} />
    ) : (
      <a {...anchorProps} {...(external ? { target: "_blank", rel: externalRel(referrer) } : null)}>
        {linkBody}
      </a>
    );
  } else if (isButton) {
    const ownName = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
    main = (
      <button
        {...(targetExtras as HTMLAttributes<HTMLButtonElement>)}
        {...rest}
        ref={ownButtonRef}
        type="button"
        // A `<button>` may be a checkbox (ARIA in HTML): focusable, `disabled`, and Space
        // clicks it, which is all a checkbox needs from the element.
        role={checkable ? "checkbox" : undefined}
        aria-checked={checkable ? checked : undefined}
        aria-labelledby={checkable && !ownName ? titleId : (rest["aria-labelledby"] as string | undefined)}
        // A disabled row is `disabled`: nothing to do there, and nothing to reach. A
        // loading row is only `aria-disabled` — see `loading` — and so is a locked one:
        // a reason wins over `disabled`, so the row stays reachable to say it.
        disabled={locked ? undefined : disabled}
        aria-disabled={loading || locked || undefined}
        aria-busy={loading || undefined}
        aria-current={selected ? "true" : undefined}
        aria-expanded={expandable ? expanded : undefined}
        aria-controls={expandable ? expandedId : undefined}
        aria-describedby={mergeDescribedBy(
          rest["aria-describedby"] as string | undefined,
          overlineId,
          subtitleId,
          metaId,
          trailingId,
          locked && lock.reasonId,
        )}
        onKeyDown={
          checkable
            ? (e: KeyboardEvent<HTMLButtonElement>) => {
                targetExtras.onKeyDown?.(e);
                // Enter clicks a button but does not tick a checkbox: a native box ignores
                // it (in a form it submits). Space stays the one key, as there.
                if (e.key === "Enter") e.preventDefault();
              }
            : targetExtras.onKeyDown
        }
        onClick={
          loading || locked
            ? undefined
            : checkable
              ? toggleChecked
              : expandable
                ? toggle
                : (onClick as (event: MouseEvent<HTMLButtonElement>) => void)
        }
        className={target}
      >
        {body}
      </button>
    );
    if (locked) {
      // The frame takes the target's place in the row, so it takes its flex sizing too;
      // the button fills it (`items-stretch` in the line's column). The line takes the
      // row's body padding, so its words start where the title's do.
      main = (
        <LockedReason
          lock={lock}
          display={disabledReasonDisplay}
          className="flex min-w-0 flex-1 items-stretch"
          lineClassName={pad.body}
        >
          {main}
        </LockedReason>
      );
    }
  } else {
    main = (
      <div
        {...(targetExtras as HTMLAttributes<HTMLDivElement>)}
        {...rest}
        ref={ref as Ref<HTMLDivElement>}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        className={target}
      >
        {body}
      </div>
    );
  }

  const leadingActionsEl =
    leadingActions != null ? (
      <div
        data-slot="list-item-leading"
        className={cn("flex shrink-0 items-center", pad.gap, pad.leadingActions, LEADING_TARGETS)}
      >
        {leadingActions}
      </div>
    ) : null;
  const actionsEl =
    actions != null ? <div className={cn("flex shrink-0 items-center", pad.gap, pad.actions)}>{actions}</div> : null;

  const row = (
    <div
      className={cn(
        "flex min-w-0 rounded-box border transition-colors",
        stacked ? "flex-col" : "items-center",
        // See `renderRow`: the wrapper may be inline, the row is not.
        renderRow && "w-full",
        selected ? "border-brand bg-surface-2" : bordered ? "border-subtle" : "border-transparent",
        !stacked && interactive && !inert && !selected && "hover:bg-hover",
        (disabled || locked) && "opacity-50",
        dragging && "opacity-40",
        dropLine && "relative",
        className,
      )}
    >
      {dropLine && <DropLine at={dropLine} />}
      {stacked ? (
        <>
          <div className="flex min-w-0 items-center">
            {leadingActionsEl}
            {main}
            {actionsEl}
          </div>
          {expandable && (
            <Collapse open={expanded}>
              <div id={expandedId} role="group" aria-labelledby={titleId} className={cn("min-w-0", pad.body)}>
                {expandedContent}
              </div>
            </Collapse>
          )}
          {hasBody && (
            <div role="group" aria-labelledby={titleId} className={cn("min-w-0", pad.body, bodyClassName)}>
              {children}
            </div>
          )}
        </>
      ) : (
        <>
          {leadingActionsEl}
          {main}
          {actionsEl}
        </>
      )}
    </div>
  );

  const Tag = as;
  return (
    <Tag
      className={cn(
        list.separator === "divider" && "border-b border-subtle last:border-b-0",
        list.separator === "divider" && as === "li" && "py-0.5",
        renderRow && "flex flex-col",
      )}
    >
      {renderRow ? renderRow(row) : row}
    </Tag>
  );
}

/** The kit's dev switch, as `lib/logger.ts` reads it: a development build, never a
 *  production one, and never under vitest. Read per call so a test can switch it on with
 *  `vi.stubEnv`. Optional-chained: `import.meta.env` is a Vite injection. */
function devWarnings(): boolean {
  return Boolean(import.meta.env?.DEV) && !import.meta.env?.VITEST;
}

let warnedCheckable = false;

/** Once per page: a checkable row given a second action (see `checked`). */
function warnCheckableOnce(): void {
  if (warnedCheckable || !devWarnings()) return;
  warnedCheckable = true;
  console.warn(
    "[ui-kit] ListItem: a checkable row (`checked`) is its own one action; its `onClick`, `href` and " +
      "`expandedContent` are ignored. Put a section's rows in `children`, and other controls in `actions`.",
  );
}

function RenderedLink({
  render,
  ...props
}: ListItemLinkProps & { render: (props: ListItemLinkProps) => ReactElement }) {
  return render(props);
}
