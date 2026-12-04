import type { ComponentPropsWithRef } from "react";
import { cn } from "../lib/cn";

/**
 * A labelled field's frame height at every text size, as a floor: 42 px at Normal (the
 * frame with its label strip, `FIELD_FLOATING_PAD` + one line + the border) and from Large
 * on 2.25rem + 2px, the frame without the strip once the label stands above it (§10.17).
 * The same Large floor a labelled ToggleGroup's chrome takes. In rem, so it follows the
 * text size as the fields do.
 */
export const FIELD_FRAME_HEIGHT = "min-h-[calc(2.5rem+2px)] large:min-h-[calc(2.25rem+2px)]";

export type BesideFieldProps = ComponentPropsWithRef<"div">;

/**
 * A box for a control that stands BESIDE labelled fields in a row — a Checkbox, a Switch,
 * a Button — and should be level with their frames rather than with the row: a field's
 * frame tall ({@link FIELD_FRAME_HEIGHT}), its content centred in it.
 *
 * Give the row `items-end`: the fields' frames and this box then share a bottom edge, so
 * the control sits on the frames' middle at every text size, whether a label stands in
 * the frame (Normal) or above it (Large), and however many lines a neighbour's label
 * wraps to. Kurvenschmiede's Dauerlaufprogramm (0.68.2): a checkbox centred on the ROW sat
 * 20 px under the field's middle once the field kept its own height.
 *
 * A box around the control rather than classes on it. A Checkbox whose words wrap — a
 * phone at Extra large — is taller than the frame; the box grows with it, and the
 * checkbox's own row keeps the tick on the first line of its words. `items-center` on the
 * Checkbox itself would put the tick between the lines.
 *
 * Where a field in the row has a hint or a message UNDER its frame, `items-end` lines the
 * box up with that text instead: keep such a field out of the row, or move its hint into
 * the label line (a FieldHint "?").
 */
export function BesideField({ className, ...rest }: BesideFieldProps) {
  return <div {...rest} className={cn("flex items-center", FIELD_FRAME_HEIGHT, className)} />;
}
