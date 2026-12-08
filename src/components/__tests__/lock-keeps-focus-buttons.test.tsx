import type { ReactElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Save } from "lucide-react";
import { Button } from "../button";
import { IconButton } from "../icon-button";
import { Chip } from "../chip";
import { Checkbox } from "../checkbox";
import { Switch } from "../switch";
import { ListItem } from "../list";
import { ToggleGroup } from "../toggle-group";
import { SwatchPicker } from "../swatch-picker";
import { DangerConfirm } from "../danger-confirm";
import { InlineEditField } from "../inline-edit-field";
import { FeedbackStatusTransitions } from "../../feedback/feedback-inbox";
import { WriteLockProvider } from "../write-lock";
import type { DisabledReasonDisplay } from "../field-parts";

/**
 * A button whose `disabledReason` arrives or lifts while it holds the focus (0.66 browser
 * probe, 2026-11-23): Button, IconButton and Chip draw the control bare while unlocked and
 * in LockedReason's frame while locked, so the flip remounts it, and real Chromium dropped
 * the focus to <body> on the showcase's "Lock saving" switch. The focus goes to the new
 * control, both ways.
 */

const noop = () => {};

const BUTTONS: Record<string, (reason: string | undefined, display: DisabledReasonDisplay) => ReactElement> = {
  Button: (reason, display) => (
    <Button onClick={noop} disabledReason={reason} disabledReasonDisplay={display}>
      Save
    </Button>
  ),
  IconButton: (reason, display) => (
    <IconButton label="Save" onClick={noop} disabledReason={reason} disabledReasonDisplay={display}>
      <Save />
    </IconButton>
  ),
  Chip: (reason, display) => (
    <Chip onClick={noop} disabledReason={reason} disabledReasonDisplay={display}>
      Save
    </Chip>
  ),
};

describe.each(["tooltip", "line"] as const)("a disabledReason flipping under a focused button (%s)", (display) => {
  it.each(Object.keys(BUTTONS))("%s keeps the focus", (name) => {
    const at = BUTTONS[name];
    const { rerender } = render(at(undefined, display));
    act(() => screen.getByRole("button", { name: "Save" }).focus());
    rerender(at("Saving is locked", display));
    const locked = screen.getByRole("button", { name: "Save" });
    expect(document.activeElement, "focus is not on <body> once locked").toBe(locked);
    rerender(at(undefined, display));
    expect(document.activeElement, "focus is not on <body> once unlocked").toBe(
      screen.getByRole("button", { name: "Save" }),
    );
  });
});

/**
 * The same flip in the kit's other lockable controls (refactor audit 2026-12-08, FLD-1):
 * Checkbox, Switch and ListItem drew the control bare while unlocked and in LockedReason's
 * frame while locked, ToggleGroup and SwatchPicker their segments in a Tooltip only while
 * locked, so a lock arriving or lifting remounted the focused control and dropped the focus
 * to <body> — keksdose's shopping-list and shop rows under DoneListLock when another
 * member's Done arrives by sync, the kit's notification switches when billing's lock flips,
 * KS's segment editor under the setpoint lock. INP-4 (0.66) had fixed it for the fields and
 * the buttons only.
 */
const CONTROLS: Record<
  string,
  {
    ui: (props: { reason?: string; commit?: true; display: DisabledReasonDisplay }) => ReactElement;
    role: string;
    name: string;
    /** The reason describes the GROUP, not each of its controls (SwatchPicker). */
    describesGroup?: boolean;
  }
> = {
  // keksdose's row box: bare, named by `aria-label`.
  "Checkbox (bare)": {
    ui: ({ reason, commit, display }) => (
      <Checkbox
        aria-label="Milk"
        checked={false}
        onCheckedChange={noop}
        disabledReason={reason}
        commit={commit}
        disabledReasonDisplay={display}
      />
    ),
    role: "checkbox",
    name: "Milk",
  },
  "Checkbox (labelled)": {
    ui: ({ reason, commit, display }) => (
      <Checkbox
        label="Milk"
        checked={false}
        onCheckedChange={noop}
        disabledReason={reason}
        commit={commit}
        disabledReasonDisplay={display}
      />
    ),
    role: "checkbox",
    name: "Milk",
  },
  "Switch (bare)": {
    ui: ({ reason, commit, display }) => (
      <Switch
        aria-label="Input group"
        checked={false}
        onCheckedChange={noop}
        disabledReason={reason}
        commit={commit}
        disabledReasonDisplay={display}
      />
    ),
    role: "switch",
    name: "Input group",
  },
  "Switch (labelled)": {
    ui: ({ reason, commit, display }) => (
      <Switch
        label="Input group"
        checked={false}
        onCheckedChange={noop}
        disabledReason={reason}
        commit={commit}
        disabledReasonDisplay={display}
      />
    ),
    role: "switch",
    name: "Input group",
  },
  "ListItem (button row)": {
    ui: ({ reason, commit, display }) => (
      <ul>
        <ListItem title="Rent" onClick={noop} disabledReason={reason} commit={commit} disabledReasonDisplay={display} />
      </ul>
    ),
    role: "button",
    name: "Rent",
  },
  "ListItem (checkable row)": {
    ui: ({ reason, commit, display }) => (
      <ul>
        <ListItem
          title="Milk"
          checked={false}
          onCheckedChange={noop}
          disabledReason={reason}
          commit={commit}
          disabledReasonDisplay={display}
        />
      </ul>
    ),
    role: "checkbox",
    name: "Milk",
  },
  ToggleGroup: {
    ui: ({ reason, commit, display }) => (
      <ToggleGroup
        aria-label="Mode"
        value="a"
        onChange={noop}
        disabledReason={reason}
        commit={commit}
        disabledReasonDisplay={display}
        options={[
          { value: "a", label: "Rate" },
          { value: "b", label: "Time" },
        ]}
      />
    ),
    role: "radio",
    name: "Rate",
  },
  // No `disabledReasonDisplay`: the picker's reason is always the bubble.
  SwatchPicker: {
    ui: ({ reason, commit }) => (
      <SwatchPicker
        aria-label="Colour"
        value="red"
        onChange={noop}
        disabledReason={reason}
        commit={commit}
        options={[
          { value: "red", label: "Red", color: "#f00" },
          { value: "blue", label: "Blue", color: "#00f" },
        ]}
      />
    ),
    role: "radio",
    name: "Red",
    describesGroup: true,
  },
  // The arm button of a tile with a lock of its own (`lockedReason`): drawn bare while
  // unlocked and in the reason's portalled bubble while locked, as the five above were.
  // No `disabledReasonDisplay`: the reason is always the line under the tile.
  "DangerConfirm (arm)": {
    ui: ({ reason, commit }) => (
      <DangerConfirm onConfirm={noop} armLabel="Delete all" lockedReason={reason} commit={commit} />
    ),
    role: "button",
    name: "Delete all",
  },
  // The value's button: in the "Edit …" bubble while it opens an editor, in the reason's
  // while it is locked (keksdose's budget cells under the sealed budget's lock).
  InlineEditField: {
    ui: ({ reason, commit }) => (
      <InlineEditField label="Budget name" value="Groceries" onCommit={noop} disabledReason={reason} commit={commit} />
    ),
    role: "button",
    name: "Groceries",
  },
  // A status the row could move to: bare as a pill, in its name's bubble on the icon row,
  // in the reason's while refused. The current status is natively disabled throughout.
  "FeedbackStatusTransitions (icon)": {
    ui: ({ reason, commit }) => (
      <FeedbackStatusTransitions
        status="OPEN"
        statuses={["OPEN", "DONE"]}
        canEdit
        onPick={noop}
        variant="icon"
        disabledReason={reason}
        commit={commit}
      />
    ),
    role: "button",
    name: "Done",
  },
  "FeedbackStatusTransitions (pill)": {
    ui: ({ reason, commit }) => (
      <FeedbackStatusTransitions
        status="OPEN"
        statuses={["OPEN", "DONE"]}
        canEdit
        onPick={noop}
        variant="pill"
        disabledReason={reason}
        commit={commit}
      />
    ),
    role: "button",
    name: "Done",
  },
};

describe.each(["tooltip", "line"] as const)("a disabledReason flipping under a focused control (%s)", (display) => {
  it.each(Object.keys(CONTROLS))("%s keeps the focus", (key) => {
    const { ui, role, name } = CONTROLS[key];
    const { rerender } = render(ui({ display }));
    act(() => screen.getByRole(role, { name }).focus());
    rerender(ui({ reason: "The list is done", display }));
    expect(document.activeElement, "focus is not on <body> once locked").toBe(screen.getByRole(role, { name }));
    rerender(ui({ display }));
    expect(document.activeElement, "focus is not on <body> once unlocked").toBe(screen.getByRole(role, { name }));
  });
});

describe.each(["tooltip", "line"] as const)(
  "a write lock flipping under a focused `commit` control (%s)",
  (display) => {
    it.each(Object.keys(CONTROLS))("%s keeps the focus", (key) => {
      const { ui, role, name, describesGroup } = CONTROLS[key];
      const at = (locked: boolean) => (
        <WriteLockProvider locked={locked} reason="The list is done">
          {ui({ commit: true, display })}
        </WriteLockProvider>
      );
      const { rerender } = render(at(false));
      act(() => screen.getByRole(role, { name }).focus());
      rerender(at(true));
      const locked = screen.getByRole(role, { name });
      expect(document.activeElement, "focus is not on <body> once locked").toBe(locked);
      expect(describesGroup ? screen.getByRole("radiogroup") : locked).toHaveAccessibleDescription(
        expect.stringContaining("The list is done"),
      );
      rerender(at(false));
      expect(document.activeElement, "focus is not on <body> once unlocked").toBe(screen.getByRole(role, { name }));
    });
  },
);

/**
 * An UNCONTROLLED box through the same flip (refactor audit 2026-12-08, FLD-1): the box
 * drawn anew took its `defaultChecked` back, so a tick the user had set was undone by a
 * lock arriving — the native input's state is not React's to restore. The labelled box in
 * line form never moves (its reason line sits under the words).
 */
const UNCONTROLLED: Record<
  string,
  {
    ui: (props: { reason?: string; commit?: true; display: DisabledReasonDisplay }) => ReactElement;
    role: string;
  }
> = {
  "Checkbox (bare)": {
    ui: ({ reason, commit, display }) => (
      <Checkbox aria-label="Milk" disabledReason={reason} commit={commit} disabledReasonDisplay={display} />
    ),
    role: "checkbox",
  },
  "Checkbox (labelled)": {
    ui: ({ reason, commit, display }) => (
      <Checkbox label="Milk" disabledReason={reason} commit={commit} disabledReasonDisplay={display} />
    ),
    role: "checkbox",
  },
  "Switch (bare)": {
    ui: ({ reason, commit, display }) => (
      <Switch aria-label="Milk" disabledReason={reason} commit={commit} disabledReasonDisplay={display} />
    ),
    role: "switch",
  },
  "Switch (labelled)": {
    ui: ({ reason, commit, display }) => (
      <Switch label="Milk" disabledReason={reason} commit={commit} disabledReasonDisplay={display} />
    ),
    role: "switch",
  },
};

describe.each(["tooltip", "line"] as const)("an uncontrolled box through a lock flip (%s)", (display) => {
  it.each(Object.keys(UNCONTROLLED))("%s keeps its tick through a disabledReason", (key) => {
    const { ui, role } = UNCONTROLLED[key];
    const { rerender } = render(ui({ display }));
    fireEvent.click(screen.getByRole(role, { name: "Milk" }));
    expect(screen.getByRole(role, { name: "Milk" })).toBeChecked();
    rerender(ui({ reason: "The list is done", display }));
    expect(screen.getByRole(role, { name: "Milk" }), "ticked once locked").toBeChecked();
    rerender(ui({ display }));
    expect(screen.getByRole(role, { name: "Milk" }), "ticked once unlocked").toBeChecked();
  });

  it.each(Object.keys(UNCONTROLLED))("%s keeps its tick through a write lock", (key) => {
    const { ui, role } = UNCONTROLLED[key];
    const at = (locked: boolean) => (
      <WriteLockProvider locked={locked} reason="The list is done">
        {ui({ commit: true, display })}
      </WriteLockProvider>
    );
    const { rerender } = render(at(false));
    fireEvent.click(screen.getByRole(role, { name: "Milk" }));
    rerender(at(true));
    expect(screen.getByRole(role, { name: "Milk" }), "ticked once locked").toBeChecked();
    // Locked, a click changes nothing, and the box drawn anew still says so.
    fireEvent.click(screen.getByRole(role, { name: "Milk" }));
    rerender(at(false));
    expect(screen.getByRole(role, { name: "Milk" }), "ticked once unlocked").toBeChecked();
    // And the box answers its next real change.
    fireEvent.click(screen.getByRole(role, { name: "Milk" }));
    expect(screen.getByRole(role, { name: "Milk" })).not.toBeChecked();
  });
});

/**
 * Every module that resolves a lock's reason, and where its flip is pinned (refactor audit
 * 2026-12-08, FLD-1). The class came back because 0.66 fixed only the consumers it knew
 * of; a module that starts resolving a reason fails here until it is placed — in a flip
 * test, or with the reason it needs none.
 */
const LOCK_CALLERS: Record<string, string> = {
  // The hooks themselves, and the numeric fields' engine (NumberInput and AmountInput
  // draw its lock through LockFrame).
  "components/field-parts.tsx": "defines useLockReason and useRefusal",
  "components/write-lock.tsx": "defines useCommitReason",
  "components/numeric-field.ts": "engine: its fields draw the lock through LockFrame",
  // Pinned above.
  "components/button.tsx": "BUTTONS: Button",
  "components/icon-button.tsx": "BUTTONS: IconButton",
  "components/chip.tsx": "BUTTONS: Chip",
  "components/checkbox.tsx": "CONTROLS: Checkbox (bare), Checkbox (labelled)",
  "components/switch.tsx": "CONTROLS: Switch (bare), Switch (labelled)",
  "components/list.tsx": "CONTROLS: ListItem (button row), ListItem (checkable row)",
  "components/toggle-group.tsx": "CONTROLS: ToggleGroup",
  "components/swatch-picker.tsx": "CONTROLS: SwatchPicker",
  // LockFrame's fields: one frame in every state, pinned in lock-frame-keeps-focus.test.tsx.
  "components/input.tsx": "LockFrame",
  "components/select.tsx": "LockFrame",
  "components/autocomplete.tsx": "LockFrame",
  "components/inline-entity-combobox.tsx":
    "LockFrame (its create row's `createCommit`; the field's lock is the core's)",
  // The typed twins' core (refactor audit 2026-12-08, CBX-6); the twins draw LockFrame.
  "components/combobox-suggestions.tsx": "LockFrame, through Combobox and InlineEntityCombobox",
  // EntityCombobox's and MultiEntityCombobox's field (refactor audit 2026-12-08, CBX-7).
  "components/picker-trigger-field.tsx": "LockFrame",
  "components/multi-select.tsx": "LockFrame",
  "components/country-select.tsx": "LockFrame",
  "components/currency-select.tsx": "LockFrame",
  "components/date-picker.tsx": "LockFrame",
  "components/date-range-picker.tsx": "LockFrame",
  "components/month-picker.tsx": "LockFrame",
  // The reason handed on to a control pinned above.
  "components/attach-button.tsx": "hands it to Button / IconButton",
  "components/camera-button.tsx": "hands it to Button",
  "components/file-button.tsx": "hands it to Button",
  "components/file-dropzone.tsx": "hands it to Button / IconButton",
  "components/checkbox-group.tsx": "hands it to Checkbox",
  "components/row-actions.tsx": "hands it to Button / IconButton",
  "feedback/feedback-attachment.tsx": "hands it to Button / IconButton",
  "feedback/feedback-inbox-bulk.tsx": "a line under the bar; its buttons take `commit` themselves",
  // The class outside FLD-1's five (refactor audit 2026-12-08, "Seen outside my area";
  // the status buttons found by this guard), each pinned above.
  "components/danger-confirm.tsx": "CONTROLS: DangerConfirm (arm)",
  "components/inline-edit-field.tsx": "CONTROLS: InlineEditField",
  "feedback/feedback-inbox.tsx": "CONTROLS: FeedbackStatusTransitions (icon), FeedbackStatusTransitions (pill)",
};

describe("every module that resolves a lock's reason is placed", () => {
  // `import.meta.glob`, as field-invalid's sweep: the package has no `@types/node`, and
  // Vite inlines the sources at build time.
  const SOURCES = Object.entries(
    import.meta.glob<string>("../../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }),
  )
    .filter(([path]) => !path.startsWith("./") && !/__tests__|\.(test|spec)\.tsx?$/.test(path))
    .map(([path, src]) => [path.replace(/^\.\.\/\.\.\//, "").replace(/^\.\.\//, "components/"), src] as const);
  const CALLS = /\b(useLockReason|useRefusal|useCommitReason)\(/;

  it("names each one in LOCK_CALLERS, and no module that no longer does", () => {
    const callers = SOURCES.filter(([, src]) => CALLS.test(src))
      .map(([path]) => path)
      .sort();
    expect(callers).toEqual(Object.keys(LOCK_CALLERS).sort());
  });

  it("pins the controls it says are pinned here", () => {
    for (const where of Object.values(LOCK_CALLERS)) {
      const [table, names] = where.split(": ");
      if (table !== "BUTTONS" && table !== "CONTROLS") continue;
      for (const name of names.split(", "))
        expect(Object.keys(table === "BUTTONS" ? BUTTONS : CONTROLS)).toContain(name);
    }
  });
});
