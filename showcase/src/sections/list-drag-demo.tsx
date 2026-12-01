import { useState } from "react";
import type { DragEvent } from "react";
import { GripVertical, Trash2, User } from "lucide-react";
import { Button, DropLine, List, ListItem, RowActions, useReorder } from "@eifi1/ui-kit";
import { Example, Note, OutTable } from "../lib/section";

/**
 * Rows in an order the app keeps: `useReorder`'s Move up / Move down and Alt+arrows, its
 * `drag` on ListItems and on rows of your own with `DropLine`, and ListItem
 * `targetProps` and `bordered`. `targetProps` hands extra attributes and
 * handlers to the row's main target — here HTML5 drag-and-drop on the WHOLE row, which a
 * grip inside a button cannot start in Firefox — and `bordered` gives unselected rows a
 * visible border, for rows laid out as a wrapping strip.
 */

const INITIAL = ["Warm-up", "Intervals 4 × 4 min", "Tempo", "Cool-down", "Stretching"];

function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const PLAN = ["Warm-up", "Drills", "Intervals 4 × 4 min", "Tempo", "Cool-down", "Stretching"];

function ReorderRows() {
  const [steps, setSteps] = useState(PLAN);
  const [log, setLog] = useState("—");
  const [drag, setDrag] = useState(true);
  const reorder = useReorder({
    items: steps,
    rowKey: (step) => step,
    onReorder: (from, to) => {
      setSteps((list) => moved(list, from, to));
      setLog(`onReorder(${from}, ${to})`);
    },
    drag,
  });
  return (
    <Example
      label="useReorder — Move up, Move down, Alt+arrows and drag"
      hint="focus a row and press Alt+↑ or Alt+↓, use its arrows, or drag it with a mouse; the focus stays on what moved"
    >
      <label className="mb-3 flex items-center gap-2 text-sm text-secondary">
        <input type="checkbox" checked={drag} onChange={(e) => setDrag(e.target.checked)} />
        <code className="font-mono">drag</code>
      </label>
      <List aria-label="Session plan" separator="divider" className="max-w-md">
        {steps.map((step, index) => {
          const row = reorder.row(index);
          return (
            <ListItem
              key={step}
              {...row.props}
              leading={
                drag ? <GripVertical className="size-4 shrink-0 cursor-grab text-placeholder" aria-hidden /> : undefined
              }
              title={step}
              subtitle={`Step ${index + 1} of ${steps.length}`}
              onClick={() => setLog(`opened “${step}”`)}
              actions={
                <RowActions
                  name={step}
                  actions={[
                    ...row.actions,
                    {
                      key: "remove",
                      label: "Remove",
                      icon: Trash2,
                      tone: "danger",
                      confirm: false,
                      onSelect: () => setSteps((list) => list.filter((s) => s !== step)),
                    },
                  ]}
                />
              }
            />
          );
        })}
      </List>
      {reorder.element}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setSteps(PLAN)}>
          Reset
        </Button>
      </div>
      <OutTable
        rows={[
          ["order", steps.join(" → ")],
          ["last call", log],
        ]}
      />
      <div className="mt-3">
        <Note>
          The app owns the order: <code className="font-mono">useReorder</code> calls{" "}
          <code className="font-mono">onReorder(from, to)</code> and waits for <code className="font-mono">items</code>{" "}
          to show the row in its new place — at once here, when the answer comes for an app that saves first. Then it
          announces &ldquo;Moved to position 3 of 6&rdquo; and, if the move lost the focus (the arrow that took the row
          to an end is mounted anew with its reason), gives it back to that arrow, the row or the &ldquo;⋯&rdquo;. Each
          row gets <code className="font-mono">row.actions</code>, two RowActions entries to put before its own, and{" "}
          <code className="font-mono">row.props</code>, Alt+ArrowUp / Alt+ArrowDown on its target, named in{" "}
          <code className="font-mono">aria-keyshortcuts</code>. At an end the arrow stays, focusable, and says why
          (&ldquo;Already at the top&rdquo;). Pass <code className="font-mono">commit</code> when a move saves: a write
          lock refuses both arrows and the keys with its reason.
        </Note>
        <Note>
          <code className="font-mono">drag</code> adds a mouse&apos;s way beside them, not instead: a touch browser
          fires no drag events, and a keyboard has nothing to drag. <code className="font-mono">row.props</code> then
          makes the row&apos;s target the drag source and the drop zone; the half of a row under the pointer says above
          or below, one line shows where the row would land, and the dragged row fades. A drop that would leave the row
          where it is draws no line. The drop is a <code className="font-mono">move(from, to)</code>, announced and
          followed as an arrow&apos;s move is — and under a write lock no row can be picked up.
        </Note>
      </div>
    </Example>
  );
}

const RAMPS = ["Accelerate to 30 km/h", "Hold 2 min", "Brake to 10 km/h", "Stop"];

function RowsOfYourOwn() {
  const [ramps, setRamps] = useState(RAMPS);
  const reorder = useReorder({
    items: ramps,
    rowKey: (ramp) => ramp,
    onReorder: (from, to) => setRamps((list) => moved(list, from, to)),
    drag: true,
  });
  return (
    <Example
      label="useReorder — drag on a row of your own, with DropLine"
      hint="pick a ramp up by its grip and drop it above or below another"
    >
      <div className="max-w-md rounded-md border border-subtle">
        {ramps.map((ramp, index) => {
          const drag = reorder.row(index).drag!;
          return (
            <div
              key={ramp}
              className={`relative flex items-center gap-2 border-b border-subtle px-2 py-2 last:border-b-0 ${drag.dragging ? "opacity-40" : ""}`}
              {...drag.zoneProps}
            >
              {drag.dropLine && <DropLine at={drag.dropLine} />}
              <span {...drag.handleProps} className="flex cursor-grab items-center text-placeholder">
                <GripVertical className="size-4" aria-hidden />
              </span>
              <span className="text-sm">{ramp}</span>
            </div>
          );
        })}
      </div>
      {reorder.element}
      <OutTable rows={[["order", ramps.join(" → ")]]} />
      <div className="mt-3">
        <Note>
          A row that is not a <code className="font-mono">ListItem</code> takes{" "}
          <code className="font-mono">row.drag</code>
          &apos;s pieces where they belong: <code className="font-mono">handleProps</code> on the grip that picks it up,{" "}
          <code className="font-mono">zoneProps</code> on its box, and <code className="font-mono">DropLine</code> in
          that box (<code className="font-mono">relative</code>) at <code className="font-mono">drag.dropLine</code>. A
          real list gives such rows the arrows too (<code className="font-mono">row.actions</code>): this one shows the
          drag alone.
        </Note>
      </div>
    </Example>
  );
}

function DraggableRows() {
  const [segments, setSegments] = useState(INITIAL);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [selected, setSelected] = useState("Tempo");
  const [log, setLog] = useState("—");
  return (
    <Example
      label="ListItem — targetProps: the whole row is the drag source"
      hint="drag a row onto another to reorder; a click still selects"
    >
      <List aria-label="Session segments" className="max-w-sm">
        {segments.map((s, i) => (
          <ListItem
            key={s}
            title={s}
            subtitle={`Segment ${i + 1}`}
            leading={<GripVertical className="size-4 text-muted" aria-hidden />}
            selected={s === selected}
            onClick={() => setSelected(s)}
            className={over === i && dragging !== null && dragging !== i ? "ring-2 ring-brand rounded-md" : undefined}
            targetProps={{
              draggable: true,
              // A role here is IGNORED: the row keeps its own (a button).
              role: "listitem",
              "aria-roledescription": "draggable segment",
              onDragStart: (e: DragEvent<HTMLElement>) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(i));
                setDragging(i);
              },
              onDragOver: (e: DragEvent<HTMLElement>) => {
                e.preventDefault();
                setOver(i);
              },
              onDragLeave: () => setOver((o) => (o === i ? null : o)),
              onDrop: (e: DragEvent<HTMLElement>) => {
                e.preventDefault();
                const from = Number(e.dataTransfer.getData("text/plain"));
                if (!Number.isNaN(from) && from !== i) {
                  setSegments((list) => moved(list, from, i));
                  setLog(`moved “${segments[from]}” to position ${i + 1}`);
                }
                setOver(null);
                setDragging(null);
              },
              onDragEnd: () => {
                setOver(null);
                setDragging(null);
              },
            }}
          />
        ))}
      </List>
      <OutTable
        rows={[
          ["order", segments.join(" → ")],
          ["selected (onClick)", selected],
          ["last drop", log],
        ]}
      />
      <div className="mt-3">
        <Note>
          <code className="font-mono">targetProps</code> are spread on the row&apos;s main target — the 44px button —{" "}
          <em>first</em>, so the row&apos;s own role, name, state and click handling always win. Here they carry{" "}
          <code className="font-mono">draggable</code>, <code className="font-mono">onDragStart</code>,{" "}
          <code className="font-mono">onDragOver</code>, <code className="font-mono">onDrop</code> and{" "}
          <code className="font-mono">onDragEnd</code>, and an <code className="font-mono">aria-roledescription</code>.
          They also pass <code className="font-mono">role: &quot;listitem&quot;</code>, which is dropped: inspect a row
          and it is still a <code className="font-mono">button</code> — a role from outside would silently turn the row
          into something else. To reorder by drag, take <code className="font-mono">useReorder</code>&apos;s{" "}
          <code className="font-mono">drag</code> (above) rather than these handlers: it does the arithmetic, the line,
          the announcement, and keeps the arrows for a keyboard and a thumb.
        </Note>
      </div>
    </Example>
  );
}

const PROFILES = ["Road bike", "Gravel", "Commuter", "Tandem", "Kids' trailer", "Winter tyres"];

function BorderedStrip() {
  const [active, setActive] = useState("Gravel");
  const [bordered, setBordered] = useState(true);
  return (
    <Example label="ListItem — bordered, in a wrapping strip" hint="rows laid out side by side, each a visible box">
      <label className="mb-3 flex items-center gap-2 text-sm text-secondary">
        <input type="checkbox" checked={bordered} onChange={(e) => setBordered(e.target.checked)} />
        <code className="font-mono">bordered</code>
      </label>
      <List aria-label="Profiles" density="compact" separator="none" className="flex-row flex-wrap gap-2">
        {PROFILES.map((p) => (
          <ListItem
            key={p}
            title={p}
            icon={User}
            density="compact"
            bordered={bordered}
            selected={p === active}
            onClick={() => setActive(p)}
            className="w-auto"
          />
        ))}
      </List>
      <OutTable rows={[["selected", active]]} />
      <div className="mt-3">
        <Note>
          The <code className="font-mono">List</code> is laid out as{" "}
          <code className="font-mono">flex-row flex-wrap</code> through its <code className="font-mono">className</code>
          , so the rows wrap at phone width. <code className="font-mono">bordered</code> draws{" "}
          <code className="font-mono">--border</code> round each unselected row instead of a transparent border — untick
          it and the strip reads as loose words. The selected row keeps its brand border either way.
        </Note>
      </div>
    </Example>
  );
}

export function ListDragDemo() {
  return (
    <>
      <ReorderRows />
      <RowsOfYourOwn />
      <DraggableRows />
      <BorderedStrip />
    </>
  );
}
