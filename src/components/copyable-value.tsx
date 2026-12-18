import { useLayoutEffect, useRef } from "react";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "../lib/cn";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { CopyButton, type CopyButtonLabels } from "./copy-button";
import { DEFAULT_COPY_BUTTON_LABELS } from "./copy-button-labels";
import type { IconButtonTone } from "./icon-button";

/** Where a {@link CopyableValue} stands, and so its type and its button. */
export type CopyableValueSize = "xs" | "sm" | "inline";

/** What a {@link CopyableValue} does with a value wider than its room. */
export type CopyableValueOverflow = "wrap" | "end" | "middle";

export interface CopyableValueProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** What the button copies — and what is shown, unless `children` shows it otherwise. */
  value: string;
  /**
   * What is shown in place of `value`, when the two differ: a secret in groups of four, a
   * path for the URL that is copied, a link. `"middle"` cuts a string child; any other
   * child is cut at its end.
   */
  children?: ReactNode;
  /**
   * A value wider than its room:
   * - `"wrap"` (default): whole, a word too long for the line broken where the line ends —
   *   a key, a link, an email. `break-words`, not `break-all`: a table sizes a column to its
   *   cells' narrowest width, which `break-all` makes one character, and squeezed the value
   *   into a column of letters; this one keeps a word's width there.
   * - `"end"`: one line, its end cut with an ellipsis — a path.
   * - `"middle"`: one line, its start and its last `endChars` characters, the ellipsis
   *   between — a checksum or an ID, "fe5b201f8a7c…a3c9", as wide as the room allows.
   *
   * Cut, nothing is lost: the whole text is the value's tooltip (its `title`, while it is
   * cut), what assistive tech reads, and what a selection copies — the ellipsis is drawn,
   * not written — and the button copies `value`. That is why a cut value is allowed at
   * Large, where text otherwise wraps (`data-truncate-ok`, text size §4: a value one tap
   * away). So cut a MACHINE value only; a name or an email wraps.
   */
  overflow?: CopyableValueOverflow;
  /** `"middle"`: how many characters stay after the ellipsis. Default 6. */
  endChars?: number;
  /** Monospace, in a `<code>` (default `true`): a checksum, a key, an ID, a link. `false`
   *  for a value in the text's own face, in a `<span>`. A monospace value runs left to
   *  right in a right-to-left page too. */
  mono?: boolean;
  /**
   * Where it stands. The value and the button sit on one line, centred on each other.
   * - `"xs"` (default): 12px type and a 28px button — a table row, a banner, a compact list.
   * - `"sm"`: 14px type and the same button — a description list's value, a settings line.
   * - `"inline"`: the surrounding text's type and a 24px button that does not push its
   *   line apart — in running text, for a short value (an ID); a long one is set solid
   *   there (`leading-none`) and belongs on a line of its own, at `"sm"`.
   *
   * A wrapped value's button stands on its FIRST line, not the middle of the lines. From
   * Large up, where the button wears its words, it goes under the value when the two do not
   * fit side by side (a cut value keeps ten characters beside it first).
   *
   * In a table row, centre the row: `<TableRow valign="middle">` (a DataTable column:
   * `className: "align-middle"`, on the columns beside it too). The value is centred on the
   * 28px button, so in a body cell's default `top` it stands 6px under its neighbours' first
   * line. It does not pull the button up out of its box to sit at the top itself: in a
   * compact list the buttons of two lines would then overlap.
   */
  size?: CopyableValueSize;
  /** What the value IS, for the button's name: `"SHA-256"` names it "Copy SHA-256" ("SHA-256
   *  kopieren"), through `copyButton.copyNamed`. Without it the button is "Copy", which a
   *  row of several copy buttons cannot tell apart. */
  name?: string;
  /** The button's whole name, when `name` cannot say it ("Copy the sign-in link"). Wins
   *  over `name`. */
  copyLabel?: string;
  /** See {@link CopyButton}'s `stopPropagation`: for a value in a clickable row. */
  stopPropagation?: boolean;
  /** The button's tone; see {@link CopyButton}'s `tone`. */
  tone?: IconButtonTone;
  /** Called with the real outcome once a copy settles. */
  onCopied?: (ok: boolean) => void;
  labels?: LabelOverride<CopyButtonLabels>;
  /** The outer `<span>`. */
  ref?: Ref<HTMLSpanElement>;
}

/** On the outer box: the value and the button's line of type share it. */
const VALUE_TYPE: Record<CopyableValueSize, string | undefined> = {
  xs: "text-xs",
  sm: "text-sm",
  // The text's own size: `<code>`'s is `1em` under Tailwind's preflight.
  inline: undefined,
};

const VALUE_FIT: Record<CopyableValueOverflow, string> = {
  // `whitespace-normal`: inside a `nowrap` table cell too. See `overflow`.
  wrap: "break-words whitespace-normal",
  end: "truncate",
  middle: "flex",
};

/** The last `endChars` code points of `text` and what comes before them; all of it in
 *  `head` when there is nothing to keep apart. */
function splitEnd(text: string, endChars: number): { head: string; tail: string } {
  const points = Array.from(text);
  const keep = Math.max(0, Math.floor(endChars));
  if (keep === 0 || points.length <= keep) return { head: text, tail: "" };
  return { head: points.slice(0, -keep).join(""), tail: points.slice(-keep).join("") };
}

/**
 * A value and the button that copies it, on one line (0.73.1). The pair every page with a
 * checksum, a key, an ID or a one-time link writes by hand — the kit did in four places, two
 * with a 32px button and the bare name "Copy" and two with a 28px one named for what it copied,
 * and an app's hand-written one set the button a few pixels off its value's line.
 *
 * ```tsx
 * <CopyableValue value={file.sha256} overflow="middle" name="SHA-256" />
 * <CopyableValue value={link} copyLabel={labels.copyLink} />            // wraps whole
 * <CopyableValue value={url} overflow="end" stopPropagation>{path}</CopyableValue>
 * ```
 *
 * The button is a {@link CopyButton}: it says whether the copy worked, and from Large up
 * its name stands beside the glyph.
 */
export function CopyableValue({
  value,
  children,
  overflow = "wrap",
  endChars = 6,
  mono = true,
  size = "xs",
  name,
  copyLabel,
  stopPropagation,
  tone,
  onCopied,
  labels,
  className,
  ...rest
}: CopyableValueProps) {
  const words = useKitLabels("copyButton", DEFAULT_COPY_BUTTON_LABELS, labels);
  const shown = children ?? value;
  const middle = overflow === "middle" && typeof shown === "string" ? splitEnd(shown, endChars) : null;
  const fit: CopyableValueOverflow = overflow === "middle" && !middle ? "end" : overflow;
  const cut = fit !== "wrap";
  const valueRef = useRef<HTMLElement | null>(null);
  const cutRef = useRef<HTMLSpanElement | null>(null);
  // The whole text as the tooltip, while the value is cut — read from the DOM, so a child
  // that is not a string is its text too. Nothing to set when it fits: a bubble repeating
  // the words under the pointer is noise.
  useLayoutEffect(() => {
    const box = valueRef.current;
    const measured = middle ? cutRef.current : box;
    if (!cut || !box || !measured) return;
    const update = () => {
      if (measured.scrollWidth > measured.clientWidth) box.setAttribute("title", box.textContent ?? "");
      else box.removeAttribute("title");
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(measured);
    return () => observer.disconnect();
  });
  const Value = mono ? "code" : "span";
  const tailChars = middle ? Array.from(middle.tail).length : 0;
  return (
    <span
      {...rest}
      className={cn(
        "inline-flex max-w-full min-w-0 gap-1",
        // A cut value is one line, and the button is centred on it. A wrapped one may be
        // several: the button's box holds a line of the value's type (the zero-width space
        // below), centred on the button, and the two first lines share a baseline — the
        // button stands on the value's first line, as items-center put it on the middle of
        // all of them.
        cut ? "items-center" : "items-baseline",
        // From Large up the button wears its words (IconButton's rule), as wide as a third of
        // a phone: a long wrapped value beside it was a column of a few letters (a link in 10
        // lines at 390 px), and a cut one with the button pushed the page 63–93 px wide at
        // Extra large (the size sweep). There the button goes under the value when the two do
        // not fit side by side; a cut value keeps ten characters beside it before it does
        // (its basis, below). Not in running text, where the pair moves to the next line whole.
        size !== "inline" && "large:flex-wrap",
        // The type on the box, so that line is the value's.
        VALUE_TYPE[size],
        // In running text: a box no taller than the type, so the line keeps its height (a
        // <code>'s own ascent and descent opened it by a pixel at the sentence's line height).
        size === "inline" && "leading-none",
        className,
      )}
    >
      <Value
        ref={valueRef as Ref<HTMLElement & HTMLSpanElement>}
        dir={mono ? "ltr" : undefined}
        // A value one tap away (its button): cut on purpose, so not a TRUNCATED finding
        // of the size sweep at Large. See `overflow`.
        data-truncate-ok={cut ? "" : undefined}
        // A cut value's basis from Large up: what it keeps beside the button before the button
        // goes under it (`large:flex-wrap` above); it still grows to the room there is.
        className={cn("min-w-0", VALUE_FIT[fit], cut && size !== "inline" && "large:grow large:basis-[10ch]")}
        // Cut in the middle, never narrower than its end and room for the ellipsis: the end is
        // the part that must stay. At 390 px and Large, beside the button's words, the value
        // shrank to 4 px and its end stood outside it, over the button; with one `ch` to
        // spare, the ellipsis did not fit and the cut start read as part of the value ("fa3c9").
        style={tailChars ? { minWidth: `${tailChars + 2}ch` } : undefined}
      >
        {middle ? (
          <>
            <span
              ref={cutRef}
              className="min-w-0 truncate"
              // The start, cut, as wide as whole characters (monospace: one `ch` each). The
              // ellipsis is drawn after the last whole character that fits and the rest of
              // the box stays empty, so at the room's own width the end stood up to a
              // character apart from the ellipsis ("fe5b201f34… 031186" in a 160 px cell).
              // Rounded down, the leftover goes after the end, before the button. The half
              // pixel: at exactly n characters wide, rounding in the browser's fit test lost
              // one and the gap came back, a character wide. A browser without `round()`
              // drops the line and keeps the gap. In the text's own face characters differ
              // in width, and there is no width to round to.
              style={
                mono && tailChars
                  ? { maxWidth: `calc(round(down, calc(100% - ${tailChars}ch), 1ch) + 0.5px)` }
                  : undefined
              }
            >
              {middle.head}
            </span>
            {middle.tail && <span className="shrink-0 whitespace-pre">{middle.tail}</span>}
          </>
        ) : (
          shown
        )}
      </Value>
      <span className="inline-flex shrink-0 items-center">
        {/* In the value's face too: a monospace line sits a pixel apart from a sans one. */}
        {!cut && <span className={mono ? "font-mono" : undefined}>{"\u200b"}</span>}
        <CopyButton
          text={value}
          label={copyLabel ?? (name !== undefined ? words.copyNamed(name) : undefined)}
          labels={labels}
          size={size === "inline" ? "2xs" : "xs"}
          tone={tone}
          stopPropagation={stopPropagation}
          onCopied={onCopied}
          // `-my-1` in running text: the 24px button's box is 16px tall in the line, so it
          // does not open the line out from the lines round it.
          className={cn(size === "inline" && "-my-1")}
        />
      </span>
    </span>
  );
}
