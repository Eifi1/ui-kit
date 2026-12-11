import { useState } from "react";
import type { CSSProperties } from "react";
import { Bell, Plus } from "lucide-react";
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Chip,
  IconButton,
  Input,
  SectionLabel,
  ToggleGroup,
} from "@eifi1/ui-kit";
import { Example, Note } from "../lib/section";

/**
 * A corporate design over real components (0.73, docs/corporate-design.md): the same
 * specimens under the kit's defaults and two sample designs. The variables are set on the
 * frame below, not on <html>, so the rest of the showcase stays as it is. On a subtree
 * the derived corners (box, panel, sheet) are set too: on <html> they follow
 * `--radius-surface` by themselves.
 */

type DesignId = "kit" | "square" | "soft";

const DESIGNS: Record<DesignId, { label: string; vars: Record<string, string> }> = {
  kit: { label: "Kit default", vars: {} },
  square: {
    label: "Square and flat",
    vars: {
      "--radius-control": "0",
      "--radius-popover": "0",
      "--radius-surface": "2px",
      "--radius-box": "2px",
      "--radius-panel": "3px",
      "--radius-sheet": "4px",
      "--shadow-raised": "none",
      "--spacing-control-y": "0.625rem",
      "--font-weight-button": "600",
      "--button-case": "uppercase",
      "--button-tracking": "0.06em",
      "--caps-case": "none",
      "--tracking-caps": "normal",
      "--tracking-caps-wide": "normal",
      "--focus-ink": "#b45309",
    },
  },
  soft: {
    label: "Soft",
    vars: {
      "--radius-control": "9999px",
      "--radius-popover": "0.75rem",
      "--radius-surface": "1rem",
      "--radius-box": "0.75rem",
      "--radius-panel": "1.5rem",
      "--radius-sheet": "2rem",
      "--shadow-raised": "0 2px 8px 0 rgb(0 0 0 / 0.08)",
      "--spacing-control-x": "1rem",
    },
  },
};

function cssFor(vars: Record<string, string>): string {
  const lines = Object.entries(vars)
    .filter(([name]) => !["--radius-box", "--radius-panel", "--radius-sheet"].includes(name))
    .map(([name, value]) => `  ${name}: ${value};`);
  return lines.length ? `:root {\n${lines.join("\n")}\n}` : "/* nothing: the kit's own look */";
}

export function CorporateDesignDemo() {
  const [design, setDesign] = useState<DesignId>("square");
  const { vars } = DESIGNS[design];
  return (
    <Example
      label="A corporate design over the components"
      hint="corners, shadows, a control's padding, a button's type, small capitals and the focus colour"
    >
      <ToggleGroup
        aria-label="Design"
        value={design}
        onChange={(next) => setDesign(next as DesignId)}
        options={(Object.keys(DESIGNS) as DesignId[]).map((id) => ({ value: id, label: DESIGNS[id].label }))}
      />
      <div style={vars as CSSProperties} className="mt-4 space-y-4" data-testid="cd-frame">
        <div className="flex flex-wrap items-end gap-3">
          <Button variant="accent">
            <Plus aria-hidden /> New invoice
          </Button>
          <Button>Save draft</Button>
          <Button variant="ghost">Cancel</Button>
          <IconButton label="Notifications">
            <Bell aria-hidden />
          </IconButton>
          <div className="w-56">
            <Input label="Customer" defaultValue="Muster AG" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="success">Paid</Chip>
          <Chip tone="warning" shape="square">
            Overdue
          </Chip>
          <SectionLabel as="span" size="sm">
            Due this week
          </SectionLabel>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>March</CardTitle>
            <CardDescription>Four invoices, one of them overdue.</CardDescription>
          </CardHeader>
          <CardContent>
            <AlertBanner tone="info">Reminders go out on Monday.</AlertBanner>
          </CardContent>
        </Card>
      </div>
      <pre className="mt-4 overflow-x-auto rounded-box bg-surface-2 p-3 font-mono text-xs text-secondary">
        {cssFor(vars)}
      </pre>
      <div className="mt-3">
        <Note>
          Every default is what the kit drew before, so an app that sets nothing looks as it did. Tab to a button to see
          the focus colour. Menus and tooltips open in a layer outside this frame, so their corners follow the page, not
          the sample; an app sets the variables on <code className="font-mono">:root</code>, where they reach
          everything.
        </Note>
      </div>
    </Example>
  );
}
