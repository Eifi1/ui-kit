# Adopting `@eifi1/ui-kit` 0.74

## 0.74.0

A new part, asked for by an app that shows the path of a measurement file from the rig to its local deletion:
`ProcessSteps`, the steps of a process, only shown, each with a state of its own. Nothing is removed or renamed.
Legal wording: none.

**Must change:** nothing — unless an app writes a whole `UiKitLabels` catalogue of its own (not one of the seven
the kit ships): `processSteps` is a new namespace (`states`, `summary`, `stepState`, `separator`), and tsc names
it. A partial `labels` override needs nothing.

New (opt-in):

- **`ProcessSteps`**: `steps` of `{ key, label, state, time?, detail? }`. `state` is one of `done`, `active`
  (`aria-current="step"`), `warning` (open, with a problem: a receipt nobody fetched), `halted` (the process
  stopped here: quarantine), `skipped` (never reached) and `pending` (still to come). One step can be done while
  an earlier one waits, which `WizardStepper` — a current step and nothing else — cannot show.
  - Each state has its own shape as well as its colour: a filled circle (done ✓, active), a ring (warning !), a
    square (halted !), a dotted ring (skipped), a dashed ring with a clock (pending). The colours are the role
    tokens `success`, `brand`, `warning` and the strong border, light and dark.
  - The line between two marks is solid up to the last step reached (`done`, `active`, `halted`) and dashed
    after it; a `warning` step has not been reached.
  - `time` and `detail` are the app's, formatted (`"13.12. 01:56:40"`, `"939 KB, checksum matches"`); the
    detail may wrap.
  - It is an `<ol>` (name it: `aria-label="Path of R1-T001_0001.dat"`), and each step is read as "Uploaded:
    done" from the kit's catalogue (`processSteps.states`, `stepState`), in the app's language.
  - `orientation`: `"auto"` (default) puts the steps side by side while each gets 7.5rem of the list's width,
    and one under the other below that — measured, so a phone, a narrow column and Large text stack them
    instead of scrolling them or cutting their names. Nine steps stand side by side from 1080 px at Normal.
    `"horizontal"` and `"vertical"` fix it.
  - `variant="dots"`, for a table cell: a 10px dot a step, the same shapes, no text; they wrap to a second row
    in a cell narrower than the row of dots. A screen reader hears one sentence, "7 of 9 done, Receipt
    collected: open with a problem" (`processSteps.summary`, then a `stepState` for each step that is active,
    has a warning or halted). Put the words a sighted reader needs beside the dots yourself ("Receipt not
    collected"), and centre the row (`<TableRow valign="middle">`).

```tsx
<ProcessSteps
  aria-label={`Path of ${file.name}`}
  steps={[
    { key: "uploaded", label: "Uploaded", state: "done", time: "13.12. 01:56:40", detail: "939 KB, checksum matches" },
    { key: "recognised", label: "Recognised", state: "halted", time: "01:57:51", detail: "No rule matches" },
    { key: "unified", label: "Unified", state: "skipped" },
    { key: "receipt", label: "Receipt collected", state: "warning", time: "open" },
    { key: "deleted", label: "Deleted locally", state: "pending", time: "later" },
  ]}
/>
```

The showcase has it on the Feedback & progress page: the full steps with an orientation switch, held at a step,
in a narrow column, and as dots in a table.
