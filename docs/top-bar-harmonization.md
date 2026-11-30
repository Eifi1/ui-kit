# The top bar — harmonisation plan

**Settled 2026-10-17** (Marcel, in the ui-kit session: "As proposed", after the three app reviews in
audits/round-043/topbar-reviews.md; §6). It
ships in the same release as billing §16 and the admin area: **ui-kit 0.42, server-kit
0.14**.

Marcel, in the ui-kit session, 2026-10-17:
- "The top bar lacks harmonization. The ordering Search, light/dark mode, feedback and
  tours shall be there in that order. The language select shall come inside the user menu
  like in keksdose. The tour icons are not harmonized, take the one from keksdose. The plan
  and role switcher shall both be there for all apps in local dev mode."
- "Since kastlan is also supposed to be local first there shall be a similar sync
  indication like in the keksdose top bar. All of the above also applies for
  kurvenschmiede."
- His answers to the open points (§2) are quoted there.

The inventories, with file:line, are in audits/round-043/topbar-{keksdose,kastlan,
kurvenschmiede}.md. **kk** = keksdose, **ka** = kastlan, **KS** = Kurvenschmiede.

## Status

The body says what the build does. The three reviews (§6) are folded into the sections
they amend (ui-kit 0.52, refactor audit 2026-10-30 DOC-3), and the table names them; §6
is now an index whose items keep the numbers the code cites.

| § | Section | Shipped in | Amended by |
|---|---|---|---|
| 1 | Where each one stands | — (a snapshot, 2026-10-17) | |
| 2.1 | The order | ui-kit 0.42 | |
| 2.2 | Theme in the bar | ui-kit 0.42 | §6.4 |
| 2.3 | The language select in the account menu | ui-kit 0.42 | §6.5 |
| 2.4 | Tours: keksdose's trigger | ui-kit 0.42 | §6.7 |
| 2.5 | Search | ui-kit 0.42 (the apps) | §6.8, §6.11 |
| 2.6 | Sync | ui-kit 0.42 | §6.9, §6.10; the `storage: "none"` preset (adopt-0.42, local-first §1.4); §2.6.1 (ui-kit 0.55: `HeldChangesBanner`) |
| 2.7 | Dev switchers, role and plan | ui-kit 0.42, server-kit 0.14 | §6.1–§6.3; §2.7.1 (ui-kit 0.51: one `DevMenu`; 0.51.4: a column per group); ui-kit 0.52 (`DevSwitchers` removed) |
| 3 | What the kits add | ui-kit 0.42, server-kit 0.14 | §6.6, §6.7, §6.9 |
| 4 | Per app | — | §6.5–§6.7, §6.10, §6.11 |
| 5 | Questions for the reviews | — | answered in §6 |
| 6 | The reviews and what they change | — | an index: each item points to its § |
| 7 | What shipped (ui-kit 0.42) | ui-kit 0.42 | |

## 1. Where each one stands (2026-10-17)

| | keksdose | kastlan | Kurvenschmiede |
|---|---|---|---|
| **Bar, start → end** | brand + env badge · Search · Sync · dev role · dev plan · Tours · Feedback · account | brand · company · Search · Theme · Language · Feedback · Assistant (off) · Tours · Platform · dev role · account | brand · Language · Theme · Feedback · account |
| **Theme** | none in the bar (Settings → Appearance since `87ea0489`) | `ThemeToggle` | `ThemeToggle` |
| **Language** | inside the account menu, a `Disclosure` sub-list with flags | `LanguageMenu` in the bar | `LanguageMenu` in the bar, also signed out on the public pages (F100) |
| **Tours** | `TopBarActionMenu`, lucide `Compass`, a link to `/tours` and a hover list | `TopBarActionMenu`, `LifeBuoy` | none |
| **Search** | `GlobalSearch` | `GlobalSearch` (the trigger hidden on a phone) | none |
| **Sync** | `SyncStatusIndicator`, 7 states, always shown | a floating pill (bottom-start) for the handover copy, hidden while idle | none; online only, no content on the device by design |
| **Dev switchers** | role + plan (kit `RoleSwitcher`), screen only | role, server too (`POST /auth/switch-role`) | none |

## 2. Decisions (Marcel)

### 2.1 The order, in every app

(Marcel: "Status at the end"):

brand (kk's env badge in it) · kastlan's company switcher · **Search** · **Theme** ·
**Feedback** · **Tours** (kastlan's Assistant beside it, while on) · **Sync** ·
dev role · dev plan · kastlan's platform button · **account menu**.

The bar is the same on a phone; an item the app has no part for is left out, never a
gap.

### 2.2 Theme in the bar

In every app: keksdose gets the kit's `ThemeToggle` back.
Settings → Appearance keeps the three-way choice (light, dark, system).
- **The toggle writes the app's theme preference** through its `onChange`, never a key
  of its own (kk K-4). From "system", a tap goes to the opposite of what is shown;
  Settings keeps "system".

### 2.3 The language select is inside the account menu when signed in

As keksdose has it:
a sub-list, one row per offered language with its flag, the active one checked. It is
first after the app's context rows (keksdose's budgets).
- **One account-menu order** (kk Q1, ka Q1): the app's context rows (keksdose's budgets)
  · Language · the account's own pages (Notifications, Settings) · the role tools
  (Administration, Translations) · What's new · toggles (keksdose's presentation mode) ·
  divider · Log out; the `LegalLinks` footer.
- **Signed out, the language button stays in the bar** (the public pages, sign-in,
  sign-up, the landing), because there is no account menu there (KS F100).
- **Where the choice is kept** (Marcel: "Can it as fallback be stored in the local
  storage of the browser if not persisted to database?"): yes, that's how it works
  already (settings §6.2). A pick is stored in the browser under `<app>-lang`, signed
  in or not. Signed in, it is also saved to the account (`PATCH /auth/me {locale}`).
  A signed-out visitor's pick stays in the browser, and it carries over at sign-in:
  the device's own choice wins over the account's. A demo never writes the account.

### 2.4 Tours: keksdose's trigger

Lucide `Compass`. The kit's `TourMenu` is a
`TopBarActionMenu` that is also a link to the app's tours page, with a NEW dot. Its
list: "This page", up to three "New", a divider, and "All tours…". kastlan swaps
`LifeBuoy`.
- KS has no tours yet: KS adds the kit's tour engine and a first tour, "Your first
  curve" on `/curves`, and the trigger comes with it (KS 2). Without a tours page the
  trigger has no `href`: it is a button over the list.

### 2.5 Search

In every app (the kit's `GlobalSearch`, ⌘K). In KS it finds pages,
settings sections and admin sections; content stays out, because it is sealed. Search
filters by role (KS 3): admin sections for admins only, public pages when signed out,
and never content. The trigger shows on a phone too (keksdose's choice; kastlan drops
`hideTriggerOnPhone`, ka F5).

### 2.6 Sync, "Show what's real"

(Marcel):
- **The kit's `SyncStatusIndicator`** takes over keksdose's state table and ranking:
  blocked, waiting for a plan, offline, error, syncing, pending, synced (and since ui-kit
  0.55 waiting for another tab, after offline: §2.6.2). It is a status that is also a
  "sync now" button, with a ✓ badge when synced and a spin while syncing.
- It is fed by a small contract, `SyncStatus {phase, online, pending, blocked?,
  waitingForPlan?, lastSyncedAt?, waitingForTab?}`, plus `onSync`. It has `hideWhenIdle`, and optional
  `scope` words. `onSync` is optional: without it the indicator is a status, not a
  button (KS 4).
- **keksdose:** unchanged in behaviour, now on the kit part.
- **kastlan:** the handover copy's state, from its sync controller and the legacy
  photo outbox. It uses `hideWhenIdle`, so it shows only while offline, syncing or with
  changes waiting, held or refused. The short labels are "Offline", "Syncing…", "3
  waiting", and "handovers" goes in the tooltip, because only they work offline
  ("Handovers on this device: 3 changes waiting to sync"; "Offline: handovers keep
  working on this device; everything else needs a connection") (ka F7, Q4). The
  floating pill (`offline-indicator.tsx`) goes; `HandoverSyncBanner` stays above the
  handover pages for the refusals. A "last synced at" needs kastlan to store a time
  after a good round (`sync.ts:122`).
- **Kurvenschmiede:** offline and saving only, from the online state and
  `useIsMutating`, with `hideWhenIdle`. There is no pending count, since KS keeps
  nothing on the device.
- Making more of kastlan, or any of KS, work offline is a round of its own, later.

#### 2.6.1 Addendum (ui-kit 0.55): `HeldChangesBanner`, the action the `blocked` state has no room for

The indicator ranks `blocked` first: changes kept on this device that cannot be sent from where
the user is now. Waiting cannot help them, so the user has to act, and the indicator is one
control in the top bar with no room for an action. Two apps built the same banner by hand for it:
- **keksdose** (app/held-changes-banner.tsx): after a budget switch the queue waits for the
  budget it was made in. A warning strip in the shell offers "Switch back" (when the account can
  still open that budget) and "Discard…", which asks first with the count, then discards and
  syncs.
- **kastlan** (handover-sync-banner.tsx:57-68): the changes the server refused, a danger box with
  their reasons and a Discard that asked nothing.

**The shape.** `HeldChangesBanner` (`@eifi1/ui-kit/shell` and the barrel) is an `AlertBanner` in
the warning tone. Nothing is lost until the user says so, and the indicator already draws the
danger.
- **Props:** `count` (0 renders nothing), `onDiscard`, and optionally `message`, `extra`,
  `onSwitchBack`, `formatError`, `variant`, `labels`, `className` and `data-*`.
  - `message` is the app's sentence (keksdose names the budget). Without it the kit says how
    many, that they stay on this device, and that they can be discarded. It names no way back.
  - `extra` goes under the sentence, for kastlan's refusal reasons.
  - `onSwitchBack` gives "Switch back", which comes first, so the destructive action is never
    the only button. Without it, Discard is the one way out.
  - `variant`: `"box"` (default) for above a page. On a phone its actions take a line of their
    own (`actionPlacement="own-line"`). `"strip"` is for the shell. On a phone it is one line
    with "More" (`clampMobile`), except while an error or `extra` shows.
- **Discard** asks first in `useConfirm`'s danger tone, so focus starts on Cancel. It names the
  count (`heldChanges.confirmTitle`) and says what follows (`confirmBody`: they cannot be
  recovered, and the device then syncs with what the server has). On yes, the banner awaits
  `onDiscard()`: the button is busy and Switch back is disabled, one action at a time. A
  rejection leaves the banner in place and shows the error under the sentence (`formatError`,
  else `heldChanges.failed`) as an inline live region. The banner goes when the app's count
  reaches 0. A refused `onSwitchBack` shows its error the same way. The banner is not behind
  the write lock, because the held changes are not the page's.
- **The app keeps the logic:** what counts as held, the discard itself and the sync after it
  (keksdose `discardWaitingChanges`, kastlan `discardRejected` then `onSync`), and the way back.
- **The words** are a new namespace, `heldChanges`: `message(count)`, `switchBack`, `discard`,
  `confirmTitle(count)`, `confirmBody(count)`, `confirmAction` and `failed`. They are keksdose's
  reviewed words without its budgets, in all seven catalogues, and the three count labels have
  samples in `KIT_LABEL_SAMPLES`. Cancel is `confirmDialog.cancel`.

#### 2.6.2 Addendum (ui-kit 0.55): "Waiting for another tab"

Held back from 0.53. Since 0.52 the kit's sync engine runs a round under a Web Lock per
database (local-first §2.3, FLW-1), so the tabs on one device copy take turns, and a round
asked for while another tab's runs waits for it. The user saw nothing of the wait: a tap on
"Sync now" spun for as long as the other tab's round took (minutes, with kastlan's photos),
and the sign-out dialog's "Sync now" with it.
- **The engine** says it: `SyncEngineState.waitingForTab` is true from the moment a round
  finds the lock taken until its turn comes (or `stop()` / `forget()` takes it out of the
  queue). The phase stays as it was meanwhile; `syncing` comes once the round runs, and the
  engine never says both. Without Web Locks (plain http) no round waits, so it is never
  said.
- **The contract:** `SyncStatus.waitingForTab?: boolean`, filled by `useSyncStatus(engine)`.
  An app that spreads the hook's status (kastlan's `use-sync-status.ts`) carries it without
  a change.
- **The indicator:** an eighth state, `waitingForTab`, ranked after offline (the round would
  end offline anyway) and before error, syncing and the rest: it is the start of a round,
  which replaces an error as `syncing` does once it runs, and a tap's own round shows it
  while it waits its turn. An hourglass in the info tone, without the spin; disabled with
  `onSync`, keeping its colour, since a tap would only queue one more round behind it. The
  words are `topBarParts.sync.waitingForTab` ("Waiting for another tab to finish syncing")
  and `waitingForTabShort` ("Waiting for tab", beside it with `showLabel`), in all seven
  catalogues. `storage="none"` ignores it: there is no device copy to wait for.

### 2.7 Dev switchers, role and plan, "Server too"

(Marcel): in every app, in local dev
only, both switchers change what the server enforces, so the app behaves as that role
and plan.
- **The kit's switchers**: role and plan, behind the amber flask icon. They render only
  when the app says it is local dev (`import.meta.env.DEV`). 0.42 shipped them as
  `DevSwitchers`, two flasks; **since ui-kit 0.51 they are one menu, `DevMenu`**
  (§2.7.1), and `DevSwitchers` is removed in 0.52.
- **server-kit's dev-only route** `POST /dev/switch {role?, plan?}`, otherwise `404`,
  never mounted in a deployment.
- **The gate, a safety rule** (kk K-1, ka F3, KS 5). All three apps default to
  "development" or have a hosted dev deployment, so an environment name is never the
  gate. server-kit's gate is a predicate that needs **both**:
  - an explicit setting that is off by default and set only in the local `.env`
    (`<APP>_DEV_SWITCH_ENABLED`);
  - the app's own proof of a local run (KS: the local-database / shipped-keys test,
    `feedback_loop.py:266`; kastlan: a loopback database host and no `K_SERVICE`;
    keksdose: a local database and no Cloud SQL socket). Never `environment !=
    "production"` (the build reviews, kastlan B3).

  The app refuses to start when the flag is set in production. The route is mounted only
  when the predicate holds; otherwise it is absent (404).
- **What the role switch writes** (kk K-2, ka F1, KS Q2). In all three apps the server
  reads the role from the database on every request, so the switch **writes the role in
  the local database**: keksdose `users.role`, kastlan the acting company's
  `user_role_assignments` and then `issue_session`, KS `users.role` (it skips
  `set_role`'s self and last-admin refusals; its refusal of CUSTOMER for an account that
  owns work went with the role, migration 0060). The route needs only a signed-in user, so
  a lesser role can switch back, and the menu offers "Back to {original role}", which the
  kit keeps in session storage. A switch never writes the admin action log, nor tags
  itself `dev_switch` there (kk K-3).
- **The plan switch** goes through the operator's grant, permanent (keksdose `set_plan`,
  kastlan `BillingService.set_plan(…, comped_until=None)`, KS `change_plan` on the
  caller's own row). While billing is off nothing is enforced, so the plan group says
  "Billing is off locally: plans change nothing" and stays usable (ka F2, KS Q2).
- Then the client re-reads `/auth/me` and the overview.
- keksdose's screen-only switchers become server-backed. kastlan's real
  `/auth/switch-role` (a held role, a feature) stays as it is.

#### 2.7.1 Addendum (ui-kit 0.51): one flask, `DevMenu`, and the app's own dev sections

Agreed with keksdose and put in round 0.51 by Marcel. An app has more dev controls than a
role and a plan (keksdose: its budget role, a "today" override, resets), and 0.42's two
flasks had no place for them. So the kit's part is now the MENU, and the app's dev rows go
in it.

**The shape.** `DevMenu` (`@eifi1/ui-kit/shell` and the barrel) is one `TopBarActionMenu`
behind `RoleSwitcher`'s amber flask.
- **Props:** every one 0.42's `DevSwitchers` took (`enabled`, `roles`, `currentRole`, `onRole`,
  `plans`, `currentPlan`, `onPlan`, `originalRole`, `storageKey`, `billingOff`,
  `roleLabel`, `planLabel`, `labels`), plus two:
  - `sections?: readonly DevMenuSection[]`, where `DevMenuSection` is `{ key: string;
    title: ReactNode; entries: readonly TopBarMenuEntry[] }`. These are the app's groups,
    in the order given, each a `kind: "heading"` group named by its `title`. **There is
    no dev item type.** A select is radio rows (`checked`), a toggle is a
    `checkable: "checkbox"` row, an action is a plain row. A row's key need be unique
    only within its section.
  - `active?: boolean`: an override is on that the developer could forget, such as a
    "today" that is not today or a simulated slow server. The flask then wears a dot
    (`iconBadge`), and its words join the trigger's name ("Dev tools · Role: ADMIN ·
    Plan: free Overrides on"). The app decides what counts.
- **The Account section** is the kit's, and it comes first. It has two groups:
  - The role group ("Dev · role"). Once the role differs from the session's first, it
    ends in "Back to {role}" behind a rule. That role is kept in `sessionStorage` as
    §2.7 says, and read again when `enabled` turns true (0.43).
  - The plan group ("Dev · plan"). With `billingOff` the group's name carries the note
    that plans change nothing (§2.7), so a screen reader hears it on the way into the
    plans. 0.42's trailing note was a row the arrow keys passed over.

  Each group is drawn only with its list and handler. With no role, no plan and no
  section row there is nothing to draw, and nothing renders.
- **The name** says the menu, then the role and the plan: "Dev tools · Role: ADMIN ·
  Plan: free" (`topBarParts.dev.menu`, then `topBar.role` and `dev.plan`). The tooltip
  shows it too. The new words are `dev.menu` and `dev.overridesOn`, in all seven
  catalogues. `dev.switchPlan`, the old plan trigger's name, was deprecated in 0.51 and
  is removed in 0.52.
- **The panel scrolls.** Some 25 dev rows ran off a 390×844 phone: `HoverMenu` clamps a
  panel sideways only, and the panel hangs from the sticky bar, so the page cannot
  scroll it into view. `TopBarActionMenu` has a new opt-in, `scrollable`, which caps the
  panel at `100dvh − 4rem` with `overflow-y-auto`. Every other menu keeps its natural
  height. The arrow keys, Home and End still bring the focused row into view (the roving
  focus is a plain `focus()`).
- **From `md` up, one column per group** (ui-kit 0.51.4; keksdose dev #640, Marcel: "Each
  group gets a column"). `TopBarActionMenu` has a second opt-in, `columns`, which
  `DevMenu` turns on:
  - The heading groups stand side by side, in their order, each column 14rem, the panel
    as wide as its columns and never wider than the glass. A desktop too narrow for all of
    them wraps the columns onto a second row.
  - A group's trailing rows behind a rule stay in its column, so "Back to {role}" stays
    under the roles.
  - The DOM order is the list's, so ↓/↑ walk down a column and on into the next.
  - Below `md`, the one scrolling column as before.
- **`DevSwitchers` was deprecated in 0.51 and is removed in 0.52.** In 0.51 it was a
  `DevMenu` with no sections, with the same props and rows, but one flask where it drew
  two; a `DevMenu` without `sections` is its replacement.

**Dev-only, in the bundle as well as on the screen.** These are rules for the app; the
kit cannot enforce them.
1. **The client renders the menu only with `enabled = import.meta.env.DEV` AND the app's
   probe of the dev route** (`GET /dev/switch`, a 404 while the server's gate is shut).
   The constant keeps the menu off a production build's screen. The probe keeps a dev
   build whose server has the route shut from drawing a flask with nothing behind it.
2. **The app's section DEFINITIONS live in a module imported only behind
   `import.meta.env.DEV`.** `enabled={false}` hides the menu, but it does not remove the
   sections' code (their handlers, their endpoints' paths) from the production bundle.
   The constant does that, because the minifier drops the dead branch and what only it
   uses: a static import used only in an `import.meta.env.DEV && …` slot is enough
   (kastlan's, whose production build carries no dev-switch code), as long as the sections
   are defined in that module. A lazy import makes it a chunk of its own:

   ```tsx
   // top-bar.tsx
   const AppDevMenu = import.meta.env.DEV ? lazy(() => import("./dev-menu")) : null;
   // …
   dev={AppDevMenu && user ? <Suspense fallback={null}><AppDevMenu /></Suspense> : undefined}

   // dev-menu.tsx: only a dev build has this chunk
   export default function AppDevMenu() {
     const probe = useDevSwitchProbe(); // GET /dev/switch
     return <DevMenu enabled={import.meta.env.DEV && probe.isSuccess} /* role, plan… */
       sections={[budgetSection, timeSection, resetsSection]} active={timeOverridden} />;
   }
   ```
3. **Every server-backed dev item goes through a route behind the same gate (§2.7):** an
   explicit local flag AND the app's proof of a local run, otherwise absent (404).
4. **No form fields inside a `role="menu"`.** In a menu the arrow keys, Home and End
   belong to the roving focus and Tab closes it, so a field inside one loses its own
   keys, and a screen reader in a menu does not expect one. A free value, such as a date,
   is a "Custom…" row that opens the app's own dialog.
5. **A "today" override is read at boot, before the first render** (server-kit 0.20's dev
   clock, `DevSwitchAnswer.today`; keksdose's 0.51 review). The menu's own probe sits in
   the lazy chunk of rule 2, so a reload waiting for it works out dates — a month end, a
   "Committed <date>" — on the device clock until it answers. A dev-only hook outside the
   chunk reads the answer first, and the app's own "today" (keksdose's `todayIso()`) takes
   it from there. Since ui-kit 0.55 that "today" is the kit's: the hook and the Time rows
   call `setToday(answer.today)` (`@eifi1/ui-kit/dates`), and the kit's date helpers
   (`todayIso`, `shiftIso`, `startOfMonthIso`, the range presets), its calendars (a
   picker's today, this month) and the app's own reads of `currentDate()` follow it; only
   the date moves. `DevMenu` wears its "Overrides on" dot while a day is set.

## 3. What the kits add

### 3.1 ui-kit 0.42

- `TopBarActions`: draws the items in §2.1's order from named slots (`companySwitcher`,
  `search`, `theme`, `feedback`, `tours`, `assistant`, `sync`, `dev`, `platform`,
  `account`), so the order can't drift, plus two signed-out slots, `language` and
  `signIn`, used when no account is set, as on KS's public pages (KS 1). An app may
  still compose by hand in that order.
- `AccountMenuLanguage`: the account-menu sub-list (§2.3), on `Disclosure` and
  `MenuItem`, with flags. `LanguageMenu` stays the signed-out bar button.
- `TourMenu` (§2.4), with lucide `Compass`; its `href` is optional.
- `SyncStatusIndicator` and the `SyncStatus` type (§2.6), `onSync` optional, labels in
  seven languages.
- `ThemeToggle`'s `onChange(next)` (§2.2).
- `DevSwitchers` (§2.7). Since 0.51 `DevMenu`, one flask with the app's own sections
  (§2.7.1); `DevSwitchers` is removed in 0.52.

### 3.2 server-kit 0.14

- `dev_switch_router` or a recipe, the `DevSwitchRequest` schema, and the
  `local_development` check it is gated by (§2.7).

## 4. Per app

Every app: the account menu in §2.3's order; the dev route behind §2.7's gate.

- **keksdose:**
  - the order: Feedback before Tours, Sync after Tours, and the dev switchers after Sync;
  - `ThemeToggle` back in the bar, writing the app's theme preference;
  - the kit's `AccountMenuLanguage`, `TourMenu`, `SyncStatusIndicator` and `DevSwitchers`;
  - the dev route.
- **kastlan:**
  - the language moves into the account menu (and stays in the bar when signed out);
  - Tours → Compass;
  - the sync pill → the bar indicator, `hideWhenIdle`, "handovers" in the tooltip;
  - the dev plan switcher and the dev route;
  - the order: dev switchers before the platform button;
  - the Search trigger on a phone (`hideTriggerOnPhone` goes).
- **Kurvenschmiede:**
  - Search (by role, never content), "Your first curve" and a `TourMenu` without `href`;
  - the sync indicator (offline and saving);
  - the dev switchers and the dev route;
  - the language in the account menu when signed in, in the bar when signed out
    (`TopBarActions`' signed-out slots);
  - the order: Theme before Feedback.

## 5. Questions for the reviews

Answered by the reviews (§6); the answers are in §2–§4.

1. Where exactly the language sub-list sits in your account menu, and whether your menu's
   rows need a shared order beyond it.
2. kastlan, KS: how the dev role and plan switch is applied on your server (tokens, the
   plan row), and what "local development" is in your settings.
3. KS: which first tour, and what Search should find.
4. kastlan: the sync words: "handovers" in every state, or only in the tooltip?
5. Anything in your bar this order leaves without a place.

## 6. The reviews and what they change (2026-10-17)

All three are in audits/round-043/topbar-reviews.md. Every proposal is folded into the
section it amends. The items keep their numbers, which the code cites, and point there.

### 6.1 The dev switch's gate, a safety rule

(kk K-1, ka F3, KS 5) → §2.7: an explicit local flag AND the app's proof of a local run,
never an environment name; otherwise the route is absent (404).

### 6.2 What the switch writes

(kk K-2, ka F1, KS Q2) → §2.7: the role in the local database; "Back to {original role}"
kept in session storage; never the admin action log.

### 6.3 The plan switch

(ka F2, KS Q2) → §2.7: the operator's grant, permanent; with billing off the plan group
says so and stays usable.

### 6.4 `ThemeToggle` writes the app's theme preference

(kk K-4) → §2.2.

### 6.5 One account-menu order

(kk Q1, ka Q1) → §2.3.

### 6.6 `TopBarActions` has signed-out slots

(KS 1) → §3.1.

### 6.7 `TourMenu` works without a tours page

(KS 2) → §2.4, §3.1.

### 6.8 Search filters by role

(KS 3) → §2.5.

### 6.9 `SyncStatusIndicator`'s `onSync` is optional

(KS 4) → §2.6, §3.1.

### 6.10 kastlan's sync

(ka F7, Q4) → §2.6.

### 6.11 Search on a phone

(ka F5) → §2.5.

## 7. What shipped (ui-kit 0.42)

All in `@eifi1/ui-kit/shell` (and the barrel). The words are a new namespace,
`topBarParts` (`tours`, `sync`, `dev`), in all seven catalogues.

- **`TopBarActions`** (§2.1, §6.6): named slots `companySwitcher`, `search`, `theme`,
  `feedback`, `tours`, `assistant`, `sync`, `dev`, `platform`, `account`, drawn in that
  order as a fragment for `TopBar`'s `actions`. An empty slot draws nothing, so it leaves
  no gap. Without `account` it also draws the signed-out slots `language` and `signIn`,
  at the end. `TOP_BAR_ACTION_ORDER` is the order.
  - **Since 0.66.3, `TopBarSignIn`** for the `signIn` slot: its words where they fit, the
    sign-in icon named by them where they do not. The bar's row neither shrinks nor wraps,
    and Kurvenschmiede's "Bejelentkezés" (hu, 360 px, Extra large) pushed every page
    385 px wide. The room is measured, as `TopBarNav`'s is: the hidden text button against
    what the brand, a folded nav and the other actions leave (`TopBar` marks its parts
    `data-top-bar-part`). A nav folds first. The icon is a person in a circle since 0.66.4
    (Marcel: the commonly known sign; 0.66.3 drew an arrow into a door).
- **`AccountMenuLanguage`** (§2.3): an `<li>` for `TopBarActionMenu`'s `children`. It is a
  `Disclosure variant="menu"` row with the globe, `topBar.language` and the active flag,
  and one checked `MenuItem` per language. Props: `languages` (`{ code, label, flag? }`,
  where the flag is the app's own node, so the kit ships no flag set), `value`,
  `onChange` (`onPick` deprecated 0.52, removed 0.53), and `close` (a pick shuts the menu). Optional: `label`, `defaultOpen`.
- **`TourMenu`** (§2.4, §6.7): lucide `Compass`, on `TopBarActionMenu`.
  - Props: `tours` as data (`{ id, title, route?, isNew?, completed?, icon?, since? }`),
    `onLaunch(id)`, and an optional `href`. Optional: `pathname`, `maxNew` (3), `labels`.
  - With `href`: the trigger is a link plus a hover menu, and the list is "On this page",
    up to three "New tours" (newest first), a rule and "All tours…".
  - Without `href`: the trigger is a button, and the other tours follow the rule.
  - The NEW dot shows while a tour is new and untaken, and it is named for a reader. A row
    has a ✓ (named "Completed") or a NEW chip.
  - The kit's tour engine has no registry (`TourProvider` runs steps and keeps none), so
    the app feeds the list from its own.
- **`SyncStatusIndicator`** and **`SyncStatus`** `{ phase, online, pending, blocked?,
  waitingForPlan?, lastSyncedAt?, waitingForTab? }` (§2.6, §6.9, §6.10):
  - `syncState(status)` holds keksdose's ranking: blocked, waitingForPlan, offline, error,
    syncing, pending, synced; since 0.55 `waitingForTab` comes after offline (§2.6.2). The icons are keksdose's. The tones are the kit's roles:
    danger for blocked, warning for anything waiting, info while syncing, success when in
    sync. There are no raw palette colours.
  - It shows the ✓ badge when in sync, the spin while syncing, and the tooltip suffix
    ("— Tap to sync now", or "— nothing to sync while offline").
  - Props: `onSync` (optional; without it the part is a status, not a button; a returned
    promise keeps the spin), `hideWhenIdle`, `scope` (`{ name, offline? }`, for the tooltip
    words), `showLabel` (the short words "Offline", "Syncing…", "3 waiting"), `labels`
    and `locale`.
  - `storage` (`"device"`, the default, or `"none"`): `"none"` is the online-only preset
    (KS). It ignores `pending`, `blocked`, `waitingForPlan` and `waitingForTab`. Offline then reads "changes
    can't be saved until you reconnect", and a round reads "Saving…" (docs/archive/adopt/adopt-0.42.md:109;
    local-first §1.4).
  - "Waiting for a plan" reuses `billing.waitingChanges`.
- **`DevSwitchers`** (§2.7, §6.2, §6.3): role, then plan, each a `TopBarActionMenu` behind
  `RoleSwitcher`'s amber flask, with checked rows.
  - It renders only when `enabled` is true, and each menu only with its list and handler.
  - Props: `roles`, `currentRole` (not `role`: that is the ARIA role on a JSX element),
    `onRole`, `plans`, `currentPlan`, `onPlan`, `originalRole` and
    `billingOff`. Optional: `storageKey`, `roleLabel`, `planLabel`, `labels`.
  - "Back to {role}": the role from before the session's first switch, kept in
    `sessionStorage` under `DEV_ORIGINAL_ROLE_KEY` (each access in try/catch). An
    `originalRole` from the app wins over it.
  - With `billingOff`, the plan menu shows "Billing is off locally: plans change nothing"
    and stays usable.
  - **Since 0.51 one menu, `DevMenu`** (§2.7.1): the role and the plan are groups of one
    flask, with the app's own sections after them. `DevSwitchers`, a `DevMenu` with no
    sections, was deprecated in 0.51 and is removed in 0.52.
- **`ThemeToggle`** (§6.4): it now has `onChange(next)`, and `next` is always the
  opposite of `mode`, the resolved theme shown. So from "system" a tap goes to the other
  theme. The toggle never had a storage key, and it still has none. `onToggle` is now
  optional and still fires, so callers from 0.41 keep working.
