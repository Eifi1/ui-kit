import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Link, MemoryRouter, Route, Routes, UNSAFE_LocationContext, useLocation, useNavigate } from "react-router";
import {
  Button,
  Input,
  Modal,
  Tabs,
  ToggleGroup,
  forgetRememberedSearchParams,
  readStored,
  useDialogParam,
  useLeaveGuard,
  useRememberedSearchParams,
  useSearchParamState,
  useTabParam,
} from "@eifi1/ui-kit";
import { Example, NO_ROUTER, Note, OutTable, Row, code } from "../lib/section";

/**
 * URL STATE — 0.12.0's search-param hooks: one param as React state
 * (`useSearchParamState`), the active tab (`useTabParam`), a dialog's open state
 * (`useDialogParam`) and the Modal that takes that as a prop (`urlParam`).
 *
 * Every param here has its own key (`view`, `zoom`, `tab`, `edit`, `dialog`), so the
 * demos share the page's query string without stepping on each other — which is the
 * contract of the hooks: every OTHER param is left as it is.
 */

/** The router's query, which under the HashRouter lives after the `#`. */
function QueryReadout({ extra = [] }: { extra?: Array<[string, React.ReactNode]> }) {
  const { search } = useLocation();
  return <OutTable rows={[["location.search", search || "— (clean URL)"], ...extra]} />;
}

export function UrlStateDemo() {
  return (
    <>
      <SearchParamStateDemo />
      <TabParamDemo />
      <EditDialogDemo />
      <SharedDialogParamDemo />
      <RememberedParamsDemo />
      <LeaveGuardDemo />
    </>
  );
}

/* ── useSearchParamState ─────────────────────────────────────────────────── */

type View = "list" | "grid" | "map";
const VIEWS: readonly View[] = ["list", "grid", "map"];

function SearchParamStateDemo() {
  // `replace`: a view toggle is not a step anyone wants Back to walk through.
  const [view, setView] = useSearchParamState<View>("view", "list", {
    parse: (raw) => ((VIEWS as readonly string[]).includes(raw) ? (raw as View) : undefined),
    replace: true,
  });
  // Push (the default): each zoom step is a history entry, so Back undoes it.
  const [zoom, setZoom] = useSearchParamState<number>("zoom", 100, {
    parse: (raw) => {
      const n = Number(raw);
      return Number.isFinite(n) && n >= 50 && n <= 200 ? n : undefined;
    },
  });
  return (
    <Example
      label="useSearchParamState — one param as state"
      hint="the default is the clean URL; an unparseable value reads as the default"
    >
      <div className="space-y-3">
        <div className="max-w-xs">
          <ToggleGroup<View>
            aria-label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: "List" },
              { value: "grid", label: "Grid" },
              { value: "map", label: "Map" },
            ]}
          />
        </div>
        <Row>
          <Button variant="secondary" size="sm" disabled={zoom <= 50} onClick={() => setZoom((z) => z - 25)}>
            Zoom out
          </Button>
          <span className="font-mono text-xs tabular-nums text-secondary">{zoom}%</span>
          <Button variant="secondary" size="sm" disabled={zoom >= 200} onClick={() => setZoom((z) => z + 25)}>
            Zoom in
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setZoom(100)}>
            Reset
          </Button>
        </Row>
        <QueryReadout extra={[["view · zoom", `${view} · ${zoom}`]]} />
        <Note>
          {code('useSearchParamState("view", "list", { parse, replace: true })')} rewrites the entry;{" "}
          {code('useSearchParamState("zoom", 100, { parse })')} pushes one per step, so the browser&apos;s Back steps
          the zoom back down. Pick <em>List</em> or reset to 100% and the param leaves the URL — the default is always
          the clean address. Edit the hash by hand to {code("?zoom=banana")} and it reads as 100.
        </Note>
      </div>
    </Example>
  );
}

/* ── useTabParam ─────────────────────────────────────────────────────────── */

type Tab = "overview" | "payments" | "documents";
const TABS: readonly Tab[] = ["overview", "payments", "documents"];

const PANEL_TEXT: Record<Tab, string> = {
  overview: "Flat 3B · 2 rooms · let since March 2024.",
  payments: "Rent €1,240 · paid on the 1st · no arrears.",
  documents: "Lease.pdf · Handover protocol.pdf · Meter photos (4).",
};

function TabParamDemo() {
  const [tab, setTab] = useTabParam<Tab>("overview", { tabs: TABS });
  const panelId = useId();
  return (
    <Example label="useTabParam — the open tab in ?tab" hint="replaces the entry; an unknown tab reads as the default">
      <Tabs<Tab>
        aria-label="Unit sections"
        active={tab}
        onChange={setTab}
        panelId={panelId}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "payments", label: "Payments" },
          { id: "documents", label: "Documents" },
        ]}
      />
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${panelId}-tab`}
        tabIndex={-1}
        className="mt-3 rounded-md border border-subtle p-3 text-sm text-secondary"
      >
        {PANEL_TEXT[tab]}
      </div>
      <div className="mt-3 space-y-2">
        <QueryReadout />
        <Note>
          Pick a tab and reload: the page opens on it. {code("tabs")} validates the param, so a link to{" "}
          {code("?tab=invoices")} — a tab since renamed — opens on Overview rather than on a blank panel. Switching tabs
          replaces the entry: Back leaves the page, it does not walk the tabs.
        </Note>
      </div>
    </Example>
  );
}

/* ── useDialogParam + Modal urlParam ─────────────────────────────────────── */

function EditDialogDemo() {
  const [open, setOpen] = useDialogParam("edit");
  const [name, setName] = useState("Flat 3B");
  const [draft, setDraft] = useState(name);
  const [closes, setCloses] = useState(0);
  const headingId = useId();
  const { pathname } = useLocation();
  return (
    <Example
      label="Modal urlParam — an edit dialog that survives reload"
      hint={
        <>
          {code('urlParam="edit"')} · opened with {code('useDialogParam("edit")')}
        </>
      }
    >
      <Row>
        <Button
          variant="accent"
          onClick={() => {
            setDraft(name);
            setOpen(true);
          }}
        >
          Edit “{name}”
        </Button>
        <Link to={`${pathname}?edit=1`} className="text-sm text-brand underline underline-offset-2">
          A plain link to ?edit=1
        </Link>
        <span className="font-mono text-xs text-secondary">
          open={String(open)} · onClose ran {closes}×
        </span>
      </Row>
      <Modal urlParam="edit" labelledBy={headingId} className="space-y-3" onClose={() => setCloses((n) => n + 1)}>
        <h4 id={headingId} className="text-sm font-semibold text-primary">
          Rename the unit
        </h4>
        <Input label="Name" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Row className="justify-end">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={() => {
              setName(draft.trim() || name);
              setOpen(false);
            }}
          >
            Save
          </Button>
        </Row>
      </Modal>
      <div className="mt-3 space-y-2">
        <QueryReadout />
        <Note>
          Open it and reload — it is still open, because {code("?edit=1")} is the only state it has ({code("open")} is
          ignored under {code("urlParam")}). Press the browser&apos;s Back: the dialog closes by leaving the entry its
          opener pushed, and Forward opens it again. Escape, the backdrop or Cancel go <em>back</em> over that entry
          rather than adding a second one, so closing leaves the history as it was.
        </Note>
        <Note>
          The plain link (or a reload, or a shared link) arrives with the dialog already open: there is no entry of ours
          to go back over, so its close removes the param in place, and Back from there leaves the page as it should.
        </Note>
      </div>
    </Example>
  );
}

function SharedDialogParamDemo() {
  const [inviteOpen, setInviteOpen] = useDialogParam({ key: "dialog", value: "invite" });
  const [archiveOpen, setArchiveOpen] = useDialogParam({ key: "dialog", value: "archive" });
  const inviteId = useId();
  const archiveId = useId();
  return (
    <Example
      label="useDialogParam — several dialogs on one param"
      hint={code('{ key: "dialog", value: "invite" | "archive" }')}
    >
      <Row>
        <Button variant="secondary" onClick={() => setInviteOpen(true)}>
          Invite a tenant
        </Button>
        <Button variant="secondary" tone="danger" onClick={() => setArchiveOpen(true)}>
          Archive the unit
        </Button>
        <span className="font-mono text-xs text-secondary">
          invite={String(inviteOpen)} · archive={String(archiveOpen)}
        </span>
      </Row>
      <Modal
        urlParam={{ key: "dialog", value: "invite" }}
        labelledBy={inviteId}
        className="space-y-3"
        onClose={() => {}}
      >
        <h4 id={inviteId} className="text-sm font-semibold text-primary">
          Invite a tenant
        </h4>
        <Input label="Email" type="email" placeholder="name@example.com" />
        <Row className="justify-end">
          <Button variant="accent" onClick={() => setInviteOpen(false)}>
            Send invite
          </Button>
        </Row>
      </Modal>
      <Modal
        urlParam={{ key: "dialog", value: "archive" }}
        labelledBy={archiveId}
        role="alertdialog"
        className="space-y-3"
        onClose={() => {}}
      >
        <h4 id={archiveId} className="text-sm font-semibold text-primary">
          Archive Flat 3B?
        </h4>
        <p className="text-sm text-secondary">It leaves every list but keeps its history.</p>
        <Row className="justify-end">
          <Button variant="secondary" onClick={() => setArchiveOpen(false)}>
            Keep
          </Button>
          <Button variant="accent" tone="danger" onClick={() => setArchiveOpen(false)}>
            Archive
          </Button>
        </Row>
      </Modal>
      <div className="mt-3 space-y-2">
        <QueryReadout />
        <Note>
          A page with several dialogs spends one param on all of them — {code("?dialog=invite")} or{" "}
          {code("?dialog=archive")}, never both — which is also a readable deep link to each. The setters work without a
          Modal too: anything that opens and closes can hold its state here.
        </Note>
      </div>
    </Example>
  );
}

/* ── useRememberedSearchParams ───────────────────────────────────────────── */

/** The demo's keys: one per page, under one prefix, so the button below forgets them all. */
const REMEMBERED_PREFIX = "uikit-showcase.pageParams.";
const REMEMBERED_KEY = `${REMEMBERED_PREFIX}register`;

type Kind = "all" | "income" | "expense";
const KINDS: readonly Kind[] = ["all", "income", "expense"];

/** `localStorage`, handed to the hook as its `storage` so the readout hears each write: the
 *  hook saves in an effect, after the render that would otherwise have printed the value. */
const rememberedListeners = new Set<() => void>();
const told = <T,>(write: () => T): T => {
  const result = write();
  rememberedListeners.forEach((listener) => listener());
  return result;
};
const REMEMBERED_STORAGE: Storage = {
  get length() {
    return window.localStorage.length;
  },
  key: (index) => window.localStorage.key(index),
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => told(() => window.localStorage.setItem(key, value)),
  removeItem: (key) => told(() => window.localStorage.removeItem(key)),
  clear: () => told(() => window.localStorage.clear()),
};
const subscribeRemembered = (listener: () => void) => {
  rememberedListeners.add(listener);
  return () => void rememberedListeners.delete(listener);
};

/** A page of its own inside the specimen's MemoryRouter: its filters are in the URL. */
function RegisterPage() {
  useRememberedSearchParams(REMEMBERED_KEY, { exclude: ["row"], storage: REMEMBERED_STORAGE });
  const [kind, setKind] = useSearchParamState<Kind>("kind", "all", {
    parse: (raw) => ((KINDS as readonly string[]).includes(raw) ? (raw as Kind) : undefined),
    replace: true,
  });
  const [q, setQ] = useSearchParamState("q", "", { replace: true });
  const [row, setRow] = useSearchParamState<string | null>("row", null);
  return (
    <div className="space-y-3">
      <Row>
        <ToggleGroup<Kind>
          aria-label="kind"
          value={kind}
          onChange={setKind}
          options={KINDS.map((value) => ({ value, label: value }))}
        />
        <Input aria-label="Search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button variant="secondary" onClick={() => setRow(row ? null : "42")}>
          {row ? "Close row 42" : "Open row 42"}
        </Button>
      </Row>
      <RememberedReadout />
    </div>
  );
}

function OtherPage() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-secondary">
        Another page. Coming back by a bare link restores the register&apos;s view.
      </p>
      <RememberedReadout />
    </div>
  );
}

function RememberedReadout() {
  const { pathname, search } = useLocation();
  const stored = useSyncExternalStore(subscribeRemembered, () => readStored(REMEMBERED_KEY, REMEMBERED_STORAGE));
  return (
    <OutTable
      rows={[
        ["location", `${pathname}${search}`],
        [`readStored("${REMEMBERED_KEY}")`, stored ?? "null"],
      ]}
    />
  );
}

function RememberedNav() {
  const navigate = useNavigate();
  return (
    <Row className="mb-3">
      <Button variant="ghost" onClick={() => navigate("/register")}>
        Register (bare URL)
      </Button>
      <Button variant="ghost" onClick={() => navigate("/other")}>
        Another page
      </Button>
      <Button
        variant="ghost"
        tone="danger"
        onClick={() => {
          forgetRememberedSearchParams(REMEMBERED_PREFIX, REMEMBERED_STORAGE);
          navigate("/other");
        }}
      >
        Sign out (forget the views)
      </Button>
    </Row>
  );
}

function RememberedParamsDemo() {
  return (
    <Example
      label="useRememberedSearchParams — a page looks the way it was left"
      hint="set a filter, go to another page, come back by a bare link"
    >
      {/* A router of its own inside the showcase's (the other sandboxes' way): the page's
          own address stays as it is. */}
      <UNSAFE_LocationContext.Provider value={NO_ROUTER}>
        <MemoryRouter initialEntries={["/register"]}>
          <RememberedNav />
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/other" element={<OtherPage />} />
          </Routes>
        </MemoryRouter>
      </UNSAFE_LocationContext.Provider>
      <Note>
        {code("useRememberedSearchParams(key, { exclude })")} keeps the page&apos;s params under its own key and puts
        them back on a visit that brings none — a replace, so Back never lands on the bare URL. A visit that brings its
        own params (a deep link, a link that sets a filter) wins. Clearing every filter forgets the view, so the next
        visit shows everything. {code("exclude")} names the params that are actions, not view: an open row is never
        saved or restored, and a deep link with only {code("?row=42")} keeps the saved view.{" "}
        {code("forgetRememberedSearchParams(prefix)")} forgets them all on sign-out; a {code("storage")} of the
        app&apos;s (a page-memory one on a shared computer) keeps them out of {code("localStorage")}. This specimen runs
        its own router, so the page&apos;s address above is untouched.
      </Note>
    </Example>
  );
}

/* ── useLeaveGuard ───────────────────────────────────────────────────────── */

function LeaveGuardDemo() {
  // The open editor is a param, as a register's row is: `?row=7` pushed, so Back closes it.
  const [row, setRow] = useSearchParamState<string | null>("row", null);
  const [saved, setSaved] = useState("Rent, March");
  const [draft, setDraft] = useState(saved);
  const dirty = row !== null && draft !== saved;
  // The event-time flag, written where the edit happens and cleared at once on a discard —
  // the guard's listeners read it before the re-render has run.
  const dirtyRef = useRef(false);
  useLeaveGuard({
    active: row !== null,
    dirty,
    dirtyRef,
    param: "row",
    openKey: row,
    onLeave: () => {
      dirtyRef.current = false;
      setDraft(saved);
    },
    onStay: () => setRow(row),
  });
  return (
    <Example
      label="useLeaveGuard — Back asks before unsaved edits are thrown away"
      hint="open the row, change the memo, then press the browser's Back (or reload)"
    >
      <Row>
        {row === null ? (
          <Button variant="secondary" onClick={() => setRow("7")}>
            Open row 7
          </Button>
        ) : (
          <>
            <Input
              aria-label="Memo"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                dirtyRef.current = e.target.value !== saved;
              }}
            />
            <Button
              variant="accent"
              onClick={() => {
                dirtyRef.current = false;
                setSaved(draft);
                setRow(null);
              }}
            >
              Save
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                dirtyRef.current = false;
                setDraft(saved);
                setRow(null);
              }}
            >
              Cancel
            </Button>
          </>
        )}
      </Row>
      <div className="mt-3 space-y-2">
        <QueryReadout extra={[["dirty", String(dirty)]]} />
        <Note>
          While the row is open and dirty, {code("useLeaveGuard")} keeps one throwaway entry of the same address on top
          of it, so the first Back — the browser&apos;s button, the keyboard, a phone&apos;s gesture, a mouse&apos;s
          side button — stays on the page and asks. Keep editing puts the row back ({code("onStay")}); discard clears
          the edits ({code("onLeave")}) and goes on back. A reload or a closed tab gets the browser&apos;s own
          &ldquo;Leave site?&rdquo;. An edit made inside an open dialog or sheet waits for that overlay&apos;s own Back.{" "}
          {code("useUnsavedGuard(dirty)")} is the reload half alone, {code("useDirtyReport")} an inline editor&apos;s
          report to the page that guards it, and {code("warnBeforeUnload(when)")} the same outside React. The question
          is the browser&apos;s {code("confirm")}: the Back has happened by then, and keeping the row open needs the
          answer at once.
        </Note>
      </div>
    </Example>
  );
}
