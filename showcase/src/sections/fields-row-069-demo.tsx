import { useState } from "react";
import { BesideField, Checkbox, DatePicker, Input, Select } from "@eifi1/ui-kit";
import { Example, Note } from "../lib/section";

/**
 * 0.69 — fields in a row a neighbour makes taller. A field without a hint keeps its own
 * height (FIELD_BOX), so its chevron stays on its middle; and BesideField sets a checkbox
 * level with the labelled fields beside it.
 */
export function FieldsRow069Demo() {
  const [level, setLevel] = useState("kind");
  const [quality, setQuality] = useState("all");
  const [from, setFrom] = useState("2026-12-01");
  const [back, setBack] = useState(true);
  return (
    <Example
      label="Fields in a row a neighbour makes taller"
      hint="the chevron of a field without a hint stays on its middle; BesideField sets a checkbox level with the fields"
    >
      <div className="space-y-6">
        {/* A grid row stretches its items: "Quality" is taller by its hint line. */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="kind">Kind</option>
            <option value="group">Group</option>
          </Select>
          <Select
            label="Quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            hint="Demeter counts as organic."
          >
            <option value="all">All</option>
            <option value="organic">Organic</option>
          </Select>
          <DatePicker label="From" value={from} onChange={setFrom} locale="en-GB" />
        </div>
        {/* `items-end`: the frames and the checkbox's box share a bottom edge. */}
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <Input label="Ramp list above (%)" defaultValue="80" inputMode="decimal" />
          <Input label="Repeats" defaultValue="3" inputMode="numeric" />
          <BesideField>
            <Checkbox label="Back to the start at the end" checked={back} onChange={(e) => setBack(e.target.checked)} />
          </BesideField>
        </div>
      </div>
      <div className="mt-3">
        <Note>
          A field with no hint, error or counter is not wrapped, so its own box is what the row lays out, and a grid or
          flex row stretches it to the tallest neighbour. Its chevron, clear × or calculator centre on that box: before
          0.69 the chevron of “Level” sat under its select&apos;s middle at Normal. Every field&apos;s box now has a
          height of its own (<code className="font-mono">FIELD_BOX</code>, for a control of your own) and stands at the
          top of the row, as a wrapped field does. <code className="font-mono">BesideField</code> is a field&apos;s
          frame tall at every text size with its content centred: in a row with{" "}
          <code className="font-mono">items-end</code> the checkbox stays on the frames&apos; middle whether the labels
          stand in the frames or above them. A field with a hint or message under it does not belong in such a row; the
          bottom edge would be its text.
        </Note>
      </div>
    </Example>
  );
}
