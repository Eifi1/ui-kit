import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bell, FileText, Home, LogOut, Plus, Settings, Users } from "lucide-react";
import {
  AlertBanner,
  applyContrast,
  applyTextSize,
  applyTokenSet,
  AuthLayout,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Chip,
  IconButton,
  Input,
  Modal,
  PageHeader,
  SectionLabel,
  Select,
  SeriesChart,
  SignInForm,
  StatTile,
  StatTileGrid,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
  Toaster,
  TopBar,
  TopBarActionMenu,
  TopBarBrand,
  TopBarNav,
  toast,
  type SignInAnswer,
} from "@eifi1/ui-kit";
import { DESIGN_VARIABLES, designPalette, designVariables, type LogoFile } from "./design";
import { isToFrame, type FrameState } from "./protocol";

/**
 * The designer's preview: a small app made of the kit's own components, under the design
 * the page sends (designer.tsx). It runs in a frame of its own, the showcase loaded with
 * `?design-frame`, so the design reaches `<html>` the way an app sets it — the palette
 * through `applyTokenSet`, the levers as variables on the root — and menus, dialogs and
 * toasts open in the frame's own document, under the same design.
 */

/** Paint a state on this document's root: the theme, the contrast, the text size, the palette and the levers. */
export function paintDesign(state: FrameState, root: HTMLElement = document.documentElement): void {
  root.classList.toggle("dark", state.mode === "dark");
  root.style.colorScheme = state.mode;
  applyContrast(state.contrast);
  applyTextSize(state.textSize);
  applyTokenSet(root, designPalette(state.design, state.mode).tokens, state.contrast === "more");
  const vars = designVariables(state.design);
  for (const name of DESIGN_VARIABLES) {
    if (name in vars) root.style.setProperty(name, vars[name]);
    else root.style.removeProperty(name);
  }
}

function Logo({ logo, name }: { logo: LogoFile | null; name: string }) {
  if (logo) return <img src={logo.url} alt="" className="h-6 w-auto max-w-32 object-contain" />;
  return (
    <span
      aria-hidden
      className="grid size-6 place-items-center rounded-control bg-brand text-xs font-semibold text-brand-contrast"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

const INVOICES = [
  { id: "2041", customer: "Muster AG", due: "12 Mar", amount: "1,240.00", status: "paid" },
  { id: "2042", customer: "Example Ltd", due: "18 Mar", amount: "860.50", status: "overdue" },
  { id: "2043", customer: "Sample & Co", due: "24 Mar", amount: "2,115.00", status: "draft" },
] as const;

const STATUS = {
  paid: { tone: "success", label: "Paid" },
  overdue: { tone: "warning", label: "Overdue" },
  draft: { tone: "neutral", label: "Draft" },
} as const;

const MONTHS = [
  { month: "Jan", paid: 8.2, open: 2.1, overdue: 0.6 },
  { month: "Feb", paid: 9.4, open: 1.8, overdue: 0.9 },
  { month: "Mar", paid: 7.1, open: 3.2, overdue: 1.4 },
  { month: "Apr", paid: 10.3, open: 2.4, overdue: 0.4 },
];

type Tab = "all" | "open" | "paid";

function AppScreen({ state }: { state: FrameState }) {
  const { design, logo } = state;
  const [tab, setTab] = useState<Tab>("all");
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const panelId = useId();
  return (
    <div className="min-h-screen bg-page text-primary">
      <TopBar
        brand={<TopBarBrand logo={<Logo logo={logo} name={design.name} />} name={design.name} to="/" />}
        nav={
          <TopBarNav
            items={[
              { href: "/", label: "Overview", icon: Home },
              { href: "/invoices", label: "Invoices", icon: FileText },
              { href: "/customers", label: "Customers", icon: Users },
            ]}
            isActive={(href) => href === "/invoices"}
          />
        }
        actions={
          <>
            <IconButton label="Notifications" onClick={() => toast.info("No new notifications")}>
              <Bell aria-hidden />
            </IconButton>
            <TopBarActionMenu
              icon={<Settings className="size-5" aria-hidden />}
              aria-label="Account menu"
              header={{ title: "Ada Example", subtitle: "ada@example.com" }}
              entries={[
                {
                  kind: "link",
                  key: "settings",
                  to: "/settings",
                  icon: <Settings className="size-4" aria-hidden />,
                  label: "Settings",
                },
                {
                  kind: "link",
                  key: "sign-out",
                  to: "/sign-out",
                  icon: <LogOut className="size-4" aria-hidden />,
                  label: "Sign out",
                },
              ]}
            />
          </>
        }
      />
      <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
        <PageHeader
          title="Invoices"
          description="What your customers owe, and what came in."
          actions={
            <Button variant="accent" onClick={() => setOpen(true)}>
              <Plus aria-hidden /> New invoice
            </Button>
          }
        />
        <StatTileGrid>
          <StatTile label="Paid this month" value={7100} currency="EUR" tone="income" />
          <StatTile label="Open" value={3200} currency="EUR" />
          <StatTile label="Overdue" value={1400} currency="EUR" tone="expense" />
        </StatTileGrid>
        <AlertBanner tone="info">Reminders for overdue invoices go out on Monday.</AlertBanner>
        <Card>
          <CardHeader>
            <CardTitle>March</CardTitle>
            <CardDescription>Three invoices, one of them overdue.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Tabs<Tab>
              aria-label="Invoices"
              active={tab}
              onChange={setTab}
              panelId={panelId}
              tabs={[
                { id: "all", label: "All" },
                { id: "open", label: "Open" },
                { id: "paid", label: "Paid" },
              ]}
            />
            <div id={panelId} role="tabpanel">
              <Table aria-label="Invoices in March">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Invoice</TableHeaderCell>
                    <TableHeaderCell>Customer</TableHeaderCell>
                    <TableHeaderCell>Due</TableHeaderCell>
                    <TableHeaderCell align="end">Amount</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {INVOICES.filter(
                    (row) => tab === "all" || (tab === "paid" ? row.status === "paid" : row.status !== "paid"),
                  ).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.id}</TableCell>
                      <TableCell>{row.customer}</TableCell>
                      <TableCell>{row.due}</TableCell>
                      <TableCell numeric>{row.amount}</TableCell>
                      <TableCell>
                        <Chip tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Chip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Per month</CardTitle>
              <CardDescription>In thousands of euros.</CardDescription>
            </CardHeader>
            <CardContent>
              <SeriesChart
                rows={MONTHS}
                x={{ type: "category", key: "month" }}
                series={[
                  { key: "paid", label: "Paid", type: "bar" },
                  { key: "open", label: "Open", type: "bar" },
                  { key: "overdue", label: "Overdue", type: "bar" },
                ]}
                height={200}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <SectionLabel as="h3" size="sm">
                Reminders
              </SectionLabel>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input label="Sender name" defaultValue={design.name} />
              <Select label="Remind after">
                <option>7 days</option>
                <option>14 days</option>
                <option>30 days</option>
              </Select>
              <Switch label="Send reminders" defaultChecked />
              <Checkbox label="Copy me on every reminder" />
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="ghost">Cancel</Button>
                <Button onClick={() => toast.success("Settings saved")}>Save</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Modal open={open} labelledBy={titleId} className="space-y-3" onClose={() => setOpen(false)}>
        <h2 id={titleId} className="text-base font-semibold text-primary">
          New invoice
        </h2>
        <Input label="Customer" defaultValue="Muster AG" />
        <Input label="Amount" defaultValue="480.00" inputMode="decimal" />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={() => {
              setOpen(false);
              toast.success("Invoice created");
            }}
          >
            Create
          </Button>
        </div>
      </Modal>
      <Toaster />
    </div>
  );
}

/** A sign-in that never signs in: the preview has no account to reach. */
const neverSignsIn = (): Promise<SignInAnswer> =>
  new Promise((_resolve, reject) => setTimeout(() => reject(new Error("This is a preview.")), 600));

function SignInScreen({ state }: { state: FrameState }) {
  const { design, logo } = state;
  return (
    <AuthLayout
      logo={
        logo ? (
          <img src={logo.url} alt="" className="h-10 w-auto max-w-48 object-contain" />
        ) : (
          <Logo logo={null} name={design.name} />
        )
      }
      logoTile={!logo}
      title="Sign in"
      description={design.name}
    >
      <SignInForm onSubmit={neverSignsIn} onSetPassword={neverSignsIn} forgotHref="#/" registerHref="#/" />
    </AuthLayout>
  );
}

/** A typeface file the page sent, as a `FontFace` in this document. */
function useFont(family: string, data: ArrayBuffer | null) {
  const face = useRef<FontFace | null>(null);
  useEffect(() => {
    if (face.current) document.fonts.delete(face.current);
    face.current = null;
    if (!family || !data || typeof FontFace === "undefined") return;
    const next = new FontFace(family, data);
    face.current = next;
    next.load().then(
      () => document.fonts.add(next),
      () => undefined,
    );
  }, [family, data]);
}

export default function DesignFrame() {
  const [state, setState] = useState<FrameState | null>(null);
  const [font, setFont] = useState<{ family: string; data: ArrayBuffer | null }>({ family: "", data: null });
  useFont(font.family, font.data);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (!isToFrame(event.data)) return;
      if (event.data.type === "design-state") setState(event.data.state);
      else setFont({ family: event.data.family, data: event.data.data });
    }
    window.addEventListener("message", onMessage);
    // The page sends the design when it hears this, so a frame that loads late or reloads
    // (a new width) is painted at once.
    window.parent.postMessage({ type: "design-frame-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useLayoutEffect(() => {
    if (state) paintDesign(state);
  }, [state]);

  const screen = useMemo(() => {
    if (!state) return null;
    return state.screen === "sign-in" ? <SignInScreen state={state} /> : <AppScreen state={state} />;
  }, [state]);
  return screen;
}
