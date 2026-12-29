import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ProcessSteps,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  ToggleGroup,
  type ProcessStep,
  type ProcessStepState,
} from "@eifi1/ui-kit";
import { Example, Note } from "../lib/section";

/**
 * 0.74: `ProcessSteps` — a measurement file's path from the rig to its local deletion, as an
 * app that collects test-rig data shows it: on the file's page in full, in the file list as
 * dots. The data is made up; the nine steps are the app's.
 */

const NAMES = [
  "Measured",
  "Uploaded",
  "Booked",
  "Recognised",
  "Unified",
  "Computed",
  "Released",
  "Receipt collected",
  "Deleted locally",
] as const;

/** Released, its receipt not fetched: seven done, a warning, one to come. */
const RELEASED: ProcessStep[] = [
  { key: "measured", label: NAMES[0], state: "done", time: "4.3.2026 09:00", detail: "Rig 1, load cycle 1" },
  { key: "uploaded", label: NAMES[1], state: "done", time: "13.12. 01:56:40", detail: "939 KB, checksum matches" },
  { key: "booked", label: NAMES[2], state: "done", time: "01:56:41", detail: "Version 1, receipt ready" },
  { key: "recognised", label: NAMES[3], state: "done", time: "01:57:00", detail: "Rig control format" },
  { key: "unified", label: NAMES[4], state: "done", time: "01:57:00", detail: "5 signals, 1000 per s" },
  { key: "computed", label: NAMES[5], state: "done", time: "01:57:01", detail: "40 cycles, method 1.0.0" },
  { key: "released", label: NAMES[6], state: "done", time: "01:57:55", detail: "Method 1.0.0, by the lead" },
  { key: "receipt", label: NAMES[7], state: "warning", time: "open", detail: "Rig 1 silent since 13.12." },
  { key: "deleted", label: NAMES[8], state: "pending", time: "later", detail: "14 days after the receipt" },
];

/** Held at recognition (quarantine): the steps after it never reached; the receipt is
 *  still due, since the file itself is safe. */
const HELD: ProcessStep[] = [
  { key: "measured", label: NAMES[0], state: "done", time: "time unknown", detail: "Rig 4, another program" },
  { key: "uploaded", label: NAMES[1], state: "done", time: "13.12. 01:56:46", detail: "16 KB, checksum matches" },
  { key: "booked", label: NAMES[2], state: "done", time: "01:56:46", detail: "Version 1, receipt ready" },
  { key: "recognised", label: NAMES[3], state: "halted", time: "01:57:51", detail: "No rule matches (groups: Log)" },
  { key: "unified", label: NAMES[4], state: "skipped", detail: "not reached" },
  { key: "computed", label: NAMES[5], state: "skipped", detail: "not reached" },
  { key: "released", label: NAMES[6], state: "skipped", detail: "not reached" },
  { key: "receipt", label: NAMES[7], state: "warning", time: "open", detail: "Rig 4 silent since 13.12." },
  { key: "deleted", label: NAMES[8], state: "pending", time: "later", detail: "14 days after the receipt" },
];

const dots = (...states: ProcessStepState[]): ProcessStep[] =>
  states.map((state, i) => ({ key: NAMES[i]!, label: NAMES[i]!, state }));

const ROWS: { file: string; rig: string; steps: ProcessStep[]; note: string; trouble: boolean }[] = [
  {
    file: "R1-T001_0001.dat",
    rig: "Rig 1",
    steps: dots("done", "done", "done", "done", "done", "done", "done", "warning", "pending"),
    note: "Receipt not collected",
    trouble: true,
  },
  {
    file: "R1-T001_0006.dat",
    rig: "Rig 1",
    steps: dots("done", "done", "done", "active", "pending", "pending", "pending", "pending", "pending"),
    note: "Being recognised",
    trouble: false,
  },
  {
    file: "R2-T001_0001.dat",
    rig: "Rig 2",
    steps: dots("done", "done", "done", "done", "done", "done", "done", "done", "done"),
    note: "Done",
    trouble: false,
  },
  {
    file: "log_0001.dat",
    rig: "Rig 4",
    steps: dots("done", "done", "done", "halted", "skipped", "skipped", "skipped", "warning", "pending"),
    note: "Held at recognition",
    trouble: true,
  },
];

type Orientation = "auto" | "horizontal" | "vertical";

export function ProcessStepsDemo() {
  const [orientation, setOrientation] = useState<Orientation>("auto");
  return (
    <>
      <Example
        label="ProcessSteps — a file's path, each step with a state of its own"
        hint="done, in progress, open with a problem, halted, not reached, still to come: each its own shape, and read out in words; the line is solid up to the last step reached"
      >
        <ToggleGroup<Orientation>
          aria-label="Orientation"
          value={orientation}
          onChange={setOrientation}
          options={[
            { value: "auto", label: "auto" },
            { value: "horizontal", label: "horizontal" },
            { value: "vertical", label: "vertical" },
          ]}
          className="mb-4"
        />
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle as="h4">Path of the file</CardTitle>
              <CardDescription>Upload to release in 1 min 15 s. Only the way back to the rig is open.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProcessSteps steps={RELEASED} orientation={orientation} aria-label="Path of R1-T001_0001.dat" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h4">Held: log_0001.dat</CardTitle>
              <CardDescription>Stopped at recognition. The way back runs all the same.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProcessSteps steps={HELD} orientation={orientation} aria-label="Path of log_0001.dat" />
            </CardContent>
          </Card>
        </div>
        <Note>
          {
            '`orientation="auto"` (the default) puts the steps side by side while every column holds the longest word of any name or time whole, and at least 4rem for its mark; one under the other below that. Measured in the page\'s font, so a phone, a narrow column and Large text stack long names instead of scrolling them or cutting a word, and a few short names stay side by side on a phone. Narrow the window to see it.'
          }
        </Note>
      </Example>

      <Example
        label="ProcessSteps in a narrow column"
        hint="the same nine steps in a 20rem side column: stacked by themselves"
      >
        <div className="max-w-xs rounded-lg border border-subtle bg-surface p-4">
          <ProcessSteps steps={HELD} aria-label="Path of log_0001.dat, side column" />
        </div>
      </Example>

      <Example
        label='ProcessSteps align="center" — a few short names, centred under their marks'
        hint="Resize the window: on a phone too narrow for the names the steps stack, their words beside the marks."
      >
        <ProcessSteps
          align="center"
          steps={[
            { key: "uploaded", label: "Uploaded", state: "done" },
            { key: "read", label: "Read", state: "active" },
            { key: "checked", label: "Checked", state: "pending" },
          ]}
          aria-label="Path of the receipt"
        />
      </Example>

      <Example
        label='ProcessSteps variant="dots" — in a table cell'
        hint="a dot a step and no text; a screen reader hears one sentence, such as “7 of 9 done, Receipt collected: open with a problem”"
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>File</TableHeaderCell>
              <TableHeaderCell>Rig</TableHeaderCell>
              <TableHeaderCell>Path</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row.file} valign="middle">
                <TableCell>{row.file}</TableCell>
                <TableCell>{row.rig}</TableCell>
                <TableCell>
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <ProcessSteps steps={row.steps} variant="dots" />
                    <span className={row.trouble ? "text-warning" : undefined}>{row.note}</span>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Note>
          {
            "The dots say nothing to a sighted reader on their own: put the words beside them, as here. The sentence for the screen reader is the kit's (`processSteps.summary`, `stepState`), in the app's language."
          }
        </Note>
      </Example>
    </>
  );
}
