# Page layout — harmonisation plan

Marcel, 2026-10-16, relayed by App A: "I want to have it harmonized across the apps" —
the list page whose table fills the window (DataTable `fillHeight`). App B fills every
list page, App C one, App A one and only from `md`. This contract says which
pages fill, how the shell lets them, and what each app changes.

Drafted from a read-only survey on 2026-10-16 (App A `6473cef0`, App B `4997d49`, App C `228cfe1`,
all on ui-kit 0.39.1; ui-kit `75aadd2` plus round 0.40's uncommitted DataTable change).

## Status

| § | Section | Shipped in | Amended by |
|---|---|---|---|
| 1 | The list page fills the window | **§1 settled 2026-10-16 (round 0.40)**, built for ui-kit 0.40 | |
| 2 | The wait for a page | ui-kit 0.55 (the apps' "later" list, closed on Marcel's rule: a part goes into the kit once a second app is likely to need it) | |

## 1. The list page fills the window (settled 2026-10-16, round 0.40)

**Settled 2026-10-16 (Marcel, in the ui-kit session):** "As recommended", with a minimum
body height under the fill (§1.3, App A's review); every review correction is folded
in (§1.7). Built for **ui-kit 0.40** (no server-kit part).

### 1.1 Where each one stands

**The kit.** `<main>` is the scroller from `md` up (`src/shell/app-shell.tsx:537-545`:
`flex-1 … md:min-h-0 md:overflow-y-auto`); below `md` the document scrolls. DataTable's
default cap is `maxBodyHeight = calc(100dvh - 12rem)` (`src/components/data-table.tsx:258-287`):
the body scrolls inside a page that scrolls too, the two scrollbars of round 0.34 C14.
`fillHeight` (`:240-257`) makes the table a flex column that takes its parent's room
(`:1388`), the body the only scroller under a pinned header (`:1592-1609`). The wiring
above it is each app's own; the prop's note names App B's classes (`:276-282`).
**Round 0.40:** below `md`, the card list scrolls itself only while its
parent bounds it — measured, `scrollHeight > clientHeight` (`:1213-1235`, `:1481-1482`);
under AppShell's phone layout it stays in the page's flow and the page scrolls. So
`fillHeight` is safe at every width, and `fillHeight={useBreakpoint("md")}` is no longer
needed.

**App B** — every list page fills. The shell's content column becomes a flex column of the
main area's height when a child page asks: its app layout's
`md:has-[>[data-fill-height]]:flex …:h-full …:flex-col` (with a comment). 20 page roots
carry `data-fill-height className="md:flex md:min-h-0 md:flex-1 md:flex-col"` and pass
`fillHeight`: its resource list page (the CRUD scaffold behind 4 pages:
contacts, insurance, meters and
mortgages) and 19 named pages (§1.4). Not filled: 2 list pages
(handovers and platform sign-up invitations) and 7 embedded
tables.

**App C** — one page fills: its feedback page,
`cn(PAGE_SHELL, "md:h-full md:min-h-0")`, with `fillHeight`. No shell wiring:
`<Outlet />` is `<main>`'s child through the kit ErrorBoundary, which renders no element
(in its app layout; kit `error-boundary.tsx:544`), and App C's own `ProtectedRoute`
renders none either (a fragment; confirmed at `228cfe1`). The
sessions / curves list (its sessions page) keeps the cap;
`/steering/curves` renders it inside `SteeringLayout` (its root
`flex w-full flex-col`, the area strip, `<Outlet />`, `VisitorLegalFooter`,
null when signed in).

**App A** — one page fills, from `md` only: its feedback page,
`md:flex md:flex-col md:h-full md:min-h-0`, `fillHeight={fillsPage}` with
`fillsPage = useBreakpoint("md")` (the workaround for live #420 that 0.40 makes
unnecessary). No shell wiring (in its app layout). Accounts, payees and
transactions keep the cap.

**A defect in all three (read from the code, not tried):** the fill uses `h-full`
(100 % of `<main>`), but the shell's banners are `<main>`'s children too, above the page:
App B's four banners — DemoBanner, TourBanner, BillingBanners, VerifyEmailBanner
(in its app layout, beside the shell column; App B has no what's-new banner) — App C's demo, verify, deletion and billing strips (in its app layout), App A's
guest-key banner and what's-new notice (in its app layout). With one showing,
the page is the banner's height taller than `<main>`, and `<main>` scrolls by that much:
the two scrollbars again, small. A flex column on `<main>` itself (§1.3) ends it.

### 1.2 The rule

A page **fills** when all four hold; otherwise it keeps the cap. The rule covers pages
with a **DataTable** only: a list an app draws itself (App A's budget, receipts and
statements) scrolls with the page as it does today and is not "harmonised" into a fill.

1. **It is a route of its own** — not a tab, a detail page's section, a settings or admin
   section, a dialog or a sheet.
2. **It has one DataTable**, and that table is the page's point (the list the page is
   named for).
3. **Nothing of the page's own content follows the table.** Dialogs, sheets, toasts and
   floating bars do not count; a detail pane, a chart, a second card do.
4. **What sits above it is a header:** the title and its actions, a toolbar or search,
   filter chips, a notice or banner, an inline create form, at most one row of stat tiles
   or one summary card.

The test an app applies page by page: *"If the table were twice as long, would I want
only its rows to scroll, with everything above it held still?"* Yes for a list page; no
when anything below the table would then be out of reach.

**The phone (below `md`): never a fill.** The page scrolls as one, the card list in its
flow; the header scrolls away. This is what 0.40's DataTable does on its own under
AppShell, so a page passes `fillHeight` unconditionally and does nothing per width.

**Keeps the cap:** reports and their tables (App A's price book, aggregated tables), detail
pages and their tabs (App B's estate detail), pages whose table is followed by their own
content (App C's gear topic pages and the assembly: routes since feedback #139, but the
DetailCard and the comparison follow the table — rule 3, not rule 1), settings and admin
sections (the user lists: SettingsLayout owns that page; App B's platform user list too, its
card shared with the admin page), dialogs.
A short table last on such a page may use `maxBodyHeight="none"` (the prop's note).

**Empty and loading:** a page that shows a LoadingState or an EmptyState in place of the
table does not fill then; §1.3's wiring keys off the table, so that is automatic.

### 1.3 The kit owns the wiring

The wiring moves into the kit; the apps keep only the page's own padding.

1. **DataTable** marks itself: under `fillHeight` its root carries `data-fill-height=""`
   (`data-table.tsx:1391`), at every width.
2. **AppShell's `<main>`** becomes a flex column from `md` up while it holds a filling
   table: `md:has-[[data-fill-height]]:flex md:has-[[data-fill-height]]:flex-col
   md:[&&>*]:shrink-0` (`app-shell.tsx:548`). The banners then take
   their own height (`shrink-0`, so a banner of a fixed height or `overflow-hidden` keeps
   it too), the page the rest; `<main>` no longer overflows by a banner's height. The
   descendant `has-` (not `has-[>…]`) finds the table under any wrapper, a fixed row such
   as App B's Breadcrumbs above it included. No prop: a page asks by passing `fillHeight`, as
   App B's pages ask today.
3. **`FillHeight`**, a new wrapper in `src/shell/fill-height.tsx`, exported from
   `@eifi1/ui-kit/shell` and the main barrel:

   ```tsx
   export const FILL_HEIGHT_CLASS =
     "md:has-[[data-fill-height]]:flex md:has-[[data-fill-height]]:flex-1 " +
     "md:has-[[data-fill-height]]:flex-col";
   export type FillHeightProps = ComponentPropsWithRef<"div">;
   /** A wrapper between AppShell's <main> and a `fillHeight` DataTable: from md, a
    *  flex column that takes the rest of its parent — only while such a table is
    *  inside. Below md, and around anything else, a plain div. */
   export function FillHeight({ className, ...props }: FillHeightProps);
   ```

   Every element between `<main>` and the table is a `FillHeight` (the page's root, and
   any wrapper on the way: App A's `id` holder, App B's shell column, App C's SteeringLayout).
   `FILL_HEIGHT_CLASS` is for a wrapper that is another component or needs other classes
   merged. Conditional on the table being inside, so a shell column can carry it for
   every route. Because `<main>` is then a flex column, a `FillHeight` that centres itself
   (`mx-auto max-w-…`) needs `w-full`, or it shrinks to its content's width.
4. **The floor (Marcel's decision, App A's review):** from `md` the table's body never
   shrinks below **12rem** (`min-h-48`, about 4–5 rows); on a window too short for the
   page's header, that body and the pager, `<main>` scrolls again instead of leaving a
   1–2-row slit (App A's accounts or transactions with the create form open on a 13" laptop
   at 125 %, ~650 px). Built as the body's flex basis (`grow basis-48`,
   `data-table.tsx:1622`; the root `md:min-h-auto`, `:1400`) with no `min-h-0` between it
   and `<main>` from `md` up: a flex item's automatic minimum is then its content's,
   which counts the body at 12rem, so the floor carries up to `<main>`. Hence
   `FILL_HEIGHT_CLASS` has no `min-h-0` either (one would push the page's bottom padding
   out of view); an element of an app's own between `<main>` and the table must not add
   one. Below `md` the table keeps `min-h-0` — the phone half (§1.1) is unchanged.
5. DataTable's `fillHeight` and `maxBodyHeight` notes (`data-table.tsx:237-293`) point here
   instead of naming App B's classes; a showcase example (DataTable page, "The list page
   fills the window"): a list page in an embedded AppShell, a banner and a short window
   on switches, the body the only scroller.

**What the apps delete:** App B's `md:has-[>[data-fill-height]]:…` column
(→ `FILL_HEIGHT_CLASS`) and its comment, its 20 `data-fill-height
className="md:flex md:min-h-0 md:flex-1 md:flex-col"` roots (→ `<FillHeight>`); App C's `"md:h-full md:min-h-0"`; App A's
`md:flex md:flex-col md:h-full md:min-h-0` and `fillsPage`.

Not chosen: an AppShell prop (`fillContent`) set per route — the app would mirror the
route table in the shell; a `ListPage` page component with a header slot — the three
apps' headers, paddings and toolbars differ, and the wrapper is all they share.

### 1.4 Per app: the checklist

Marcel reviews each page after the adoption: on a wide window the header holds still and
only the rows scroll (with a banner showing, too); on a short window (below about the
header plus five rows) `<main>` scrolls; on a phone the page scrolls as one.

**App B** (25 fill — 23 rewired, 2 new; 9 cap, unchanged)

- [ ] the app layout's shell column: `md:has-[>[data-fill-height]]:…` → `cn("p-4 md:p-6", FILL_HEIGHT_CLASS)`; delete its comment. Breadcrumbs above the page stay a fixed row (the descendant `has-` sees the table under them).
- [ ] the resource list page's root → `<FillHeight>`, `fillHeight` stays; covers:
  - [ ] contacts
  - [ ] insurance
  - [ ] meters
  - [ ] mortgages
- [ ] Fill today, root → `<FillHeight>` (keep `space-y-6` where it is), `fillHeight` stays:
  - [ ] account ledger (stat tiles above)
  - [ ] journal entries
  - [ ] trial balance
  - [ ] budgets
  - [ ] deposits
  - [ ] documents
  - [ ] feedback
  - [ ] dunning
  - [ ] invoices (four stat tiles above)
  - [ ] payments
  - [ ] maintenance
  - [ ] owner meetings
  - [ ] owners
  - [ ] platform companies
  - [ ] buildings
  - [ ] estates
  - [ ] units
  - [ ] service charges
  - [ ] leases
- [ ] New fill:
  - [ ] handovers: root → `<FillHeight>`, `fillHeight` on its table.
  - [ ] platform sign-up invitations: root (`space-y-6`) → `<FillHeight>`, `fillHeight` on its table (the invite form above is a header).
- Cap, no change: the estate detail page, the unit leases tab,
  the service charges' costs and distribution tabs,
  the settlement table, the sent emails section,
  the users panel (on the admin page, and
  on the platform users page: a card shared with the admin page, where
  InvitationsCard follows it — capped for 0.40 although §1.2 would pass it; later a
  `fillHeight` prop on App B's UsersPanel, in App B).

**App C** (3 fill — 1 rewired, 2 new routes; 5 cap)

- [ ] feedback page → `<FillHeight className={PAGE_SHELL}>`, drop `"md:h-full md:min-h-0"` (the header keeps `shrink-0`); `fillHeight` stays.
- [ ] sessions and curves page → `<FillHeight className={PAGE_SHELL}>`, `fillHeight` on its table; its PageHeader and the PlanLimitNotice above the table (`mb-4`) get `shrink-0`. One component, two routes (`/curves` and `/steering/curves`): check both.
- [ ] `/steering/curves`: the `SteeringLayout` root → `<FillHeight className="flex w-full flex-col">` (or merge `FILL_HEIGHT_CLASS`), the area strip gets `shrink-0`; the `<Outlet />` is the sessions page above, and `VisitorLegalFooter` renders null when signed in.
- [ ] `ProtectedRoute` renders a fragment, no element between `<main>` and the page: nothing to do (confirmed at `228cfe1`).
- Cap, no change: the gear topic pages and the assembly — routes since feedback #139,
  capped by
  rule 3, the DetailCard and the comparison following the table
  (in the transmissions tab): the assemblies tab,
  the transmissions, hystereses and kinematics tabs; the admin
  users panel (a SettingsSection).

**App A** (4 fill — 1 rewired, 3 new; 6 cap)

- [ ] feedback page → `<FillHeight className="py-4 md:p-6">`; delete `fillsPage` and its comment, `fillHeight` plain.
- [ ] accounts page → `<FillHeight className="py-4 md:p-6">`; the `id` wrapper → `<FillHeight id={accountListId}>`; `fillHeight` on its table.
- [ ] payees page → `<FillHeight className="py-4 md:p-6">`; `fillHeight` on its table.
- [ ] transactions page → `<FillHeight className="py-4 md:p-6">`; the desktop wrapper `hidden md:block` → `cn("hidden", FILL_HEIGHT_CLASS)`; `fillHeight` on its table. The phone list is `MobileTransactionList`, unchanged. The fill stays while the inline create form is open above (no layout jump; the floor keeps five rows). Check: after a create or an edit, `useRowReveal` (the nearest scroller) scrolls the table's body to the row, not `<main>`.
- Not DataTable pages, untouched: budget, receipts, statements (lists of App A's own; they scroll with the page).
- Cap, no change: the admin users panel (on the admin page); in reports
  the price book table, the price pool panel,
  the aggregated table, the price history tab; the invoice lines
  table.

### 1.5 What ui-kit 0.40 ships

Size **S**: `FillHeight` + `FILL_HEIGHT_CLASS` (`src/shell/fill-height.tsx`, both barrels);
`data-fill-height` on DataTable's root under `fillHeight`; the three `has-` classes on
AppShell's `<main>`; the 12rem floor under the body from `md`; the props' notes; a
showcase example; tests (`src/shell/__tests__/fill-height.test.tsx`: the marker present
only under `fillHeight`; `<main>`'s classes; no `min-h-0` between the body and the root
from `md`; `FillHeight` merges `className` and forwards `ref`). The phone half is already
built (§1.1) and unchanged. Nothing breaks on the bump: App B's shell column still works
inside a flex `<main>` (with today's banner overflow) until it switches. One change an
app can see: a `fillHeight` table in a bounded pane shorter than its header, 12rem and
its pager now runs past the pane instead of shrinking to a slit (none in the three apps
at the survey's commits; the showcase's own pane grew to 24rem).

### 1.6 Per-app steps

1. Bump to `^0.40.0`.
2. Work §1.4's list: the shell column (App B only), each page root, each inner wrapper, each
   `fillHeight`.
3. Grep: no `data-fill-height` and no `md:h-full` page root left in the app; App A: no
   `useBreakpoint("md")` feeding `fillHeight`.
4. Look at each page as §1.4 says, once with a banner showing (a demo session shows one in
   every app; App C's worst case is the stacked strips) and once on a
   short window; App C also `/steering/curves` (the area strip holds still above the table).

### 1.7 Reviews and decisions

The draft (ui-kit `75aadd2` with round 0.40's DataTable change) was reviewed on 2026-10-16
by App C (at `228cfe1`), App A (at `6473cef0`) and App B (at `4997d49`); no
app has a page on the wrong side of the rule. Marcel settled it the same day in the ui-kit
session ("As recommended"), deciding the one open point against the draft's
recommendation. Where each point went:
- **Marcel:** a minimum body height under the fill — App A's `min-h-48`, about 4–5
  rows — past which `<main>` scrolls again (the draft recommended none) → §1.3 item 4,
  §1.4, §1.5.
- **App C:** agrees. "The gear tabs" → the gear topic pages and the assembly,
  routes since #139, capped by rule 3 → §1.2, §1.4; `SteeringLayout` becomes a
  `FillHeight`, its strip `shrink-0` → §1.3 item 3, §1.4, §1.6.4; PageHeader and
  PlanLimitNotice `shrink-0` → §1.4; `ProtectedRoute` renders no element (confirmed) →
  §1.1, §1.4; no floor wanted, the stacked strips the worst case → decided by Marcel,
  looked at in §1.6.4.
- **App A:** the rule covers DataTable pages only, the custom lists untouched → §1.2,
  §1.4; the row reveal lands in the table body → §1.4; the fill stays while the create
  form is open → §1.4; the floor → Marcel's decision above.
- **App B:** agrees, counts right; both new fills and the platform user list capped
  (later a UsersPanel prop, in App B) → §1.2, §1.4; the resource list page's cite
  → §1.1, §1.4; four banners in App B, not six (no what's-new banner) → §1.1; the
  descendant `has-` works with Breadcrumbs as a fixed row → §1.3 item 2, §1.4; drop the
  app layout's comment at adoption → §1.3, §1.4; no floor wanted (invoices
  with four tiles the tightest) → decided by Marcel.

## 2. The wait for a page (ui-kit 0.55)

Every page of the three apps is its own chunk, so a page can be on its way while the shell
is not. Where the wait was drawn, as of 0.54:

- **App A** had its boundary ABOVE the shell (its routes' `RouteFallback`) until
  2026-10-27: every app load, and the first visit to each page, was one centred spinner
  where the whole app would be. It moved it inside (its page skeleton's
  `PageSuspense`, around the `Outlet` in its app layout), with an outline of the page the
  path names, drawn after 150 ms.
- **App B** puts one per route inside the `Outlet` (its lazy page wrapper, a `LoadingState`).
- **App C** the same (its routes' `Page`, a `LoadingState`), with `ProtectedRoute`
  outside it so a visitor without a session never asks for the chunk.

**AppShell's `pageFallback`** is that boundary in the kit, in one place: given, the shell
wraps `children` in `<Suspense fallback={pageFallback}>` inside `<main>`, so the top bar,
the sidebar and the bottom bar stay while the content area waits. Left out, nothing changes.

- The fallback is the app's. It renders under the router, so it can read the path and
  draw that page's outline, and it decides whether to hold back for a frame (App A's 150 ms).
- Everything in `children` waits together. A banner above the `Outlet` (App A's billing,
  guest-key, held-changes and what's-new banners) waits with the page; a boundary of the
  app's own inside `children` still catches first. An app whose banners must not wait keeps
  its boundary around the `Outlet` and passes no `pageFallback`.
- A per-route boundary (App B, App C) can stay or go: inside the shell's, it catches first.
  App C's public pages outside the shell keep theirs either way.


**`PageHeaderSkeleton`** is the header's half of such an outline, at `PageHeader`'s own
metrics: the trail, eyebrow, title and description lines each their type's line box, the
actions a `md` Button's box (48px from Large up, full width on a phone at Large for
`stacked`), laid out by the header's own row and gap classes (`page-header-layout.ts`).
App A drew it by hand (`h-7` for its `compact` title, `h-9` for the actions); with this it is
`<PageHeaderSkeleton size="compact" mobileLayout="inline" />` over its `TableSkeleton`. It
announces nothing unless given a `label`: the `TableSkeleton` under it says "Loading…" once.
