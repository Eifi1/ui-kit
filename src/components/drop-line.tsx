import { cn } from "../lib/cn";

/** Where {@link DropLine} is drawn on its row: along the top edge or the bottom edge. */
export type DropLineEdge = "before" | "after";

export interface DropLineProps {
  /** `before`: the top edge, the dragged row lands above this one. `after`: the bottom
   *  edge, below it (the last row's, for a drop at the end). */
  at: DropLineEdge;
  className?: string;
}

/**
 * The line a dragged row would land on (0.67, Kurvenschmiede's segment and ramp lists):
 * {@link useReorder}'s `drag` says where (`row.drag.dropLine`), this draws it. Drawn ON a
 * row, not between two — absolutely positioned rows (a windowed list) have no gap to put
 * anything in — so the row it sits in is `relative`. A `ListItem` draws it itself from
 * `row.props`; this is for a row of your own.
 *
 *     <div className="relative" {...row.drag.zoneProps}>
 *       {row.drag.dropLine && <DropLine at={row.drag.dropLine} />}
 *       …
 *     </div>
 *
 * Hidden from assistive technology: a drag is a mouse's way, and the move it ends in is
 * announced as a button's is ("Moved to position 3 of 7").
 */
export function DropLine({ at, className }: DropLineProps) {
  return (
    <span
      aria-hidden
      data-drop-line={at}
      className={cn(
        "pointer-events-none absolute inset-x-2 z-10 h-0.5 rounded-full bg-brand",
        at === "before" ? "top-0" : "bottom-0",
        className,
      )}
    />
  );
}
