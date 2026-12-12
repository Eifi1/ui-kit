# The admin area — harmonisation plan

**Settled 2026-10-17** (Marcel, in the ui-kit session, after the three app reviews; §6, §7).
Planned as round 0.43; built in the same release as billing §16: **ui-kit 0.42, server-kit 0.14**.
**§9 (round 0.45) settled 2026-10-19** (Marcel: "As reviewed", after the three app reviews in
audits/round-046/reviews.md; §9.7), for ui-kit 0.45 / server-kit 0.15.

Led from ui-kit at Marcel's request, 2026-10-17: "Not only a billing harmonization but also
an admin view harmonization. The admins generally (I guess) want to see similar admin
things that do not differ that much across apps. At least a similar template shall be
used." It takes over settings §12 (the role chip as the way in, superseded) and amends
settings §5 (the admin page, same shell). It builds on user-admin (the roster, the
actions, invitations, the audit log), feedback (the inbox) and billing (the operator's
grant).

**A** = App A, **B** = App B, **C** = App C. The inventories, with file:line, are in
audits/round-043/, one per app; the reviews of settings §12 are in
audits/round-043/way-in-reviews.md.

## Status

The body says what the build does. The three reviews (§6) and Marcel's settle (§7) are
folded into the sections they amend (ui-kit 0.52, refactor audit 2026-10-30 DOC-3), and
the table names them; §6 is now an index whose items keep the numbers the code cites.

| § | Section | Shipped in | Amended by |
|---|---|---|---|
| 1 | Where each one stands | — (a snapshot, 2026-10-17) | |
| 2 | Decisions | ui-kit 0.42, server-kit 0.14 | §6.1–§6.5, §6.7–§6.13; §7 (the member's chip) |
| 3 | What the kits add | ui-kit 0.42, server-kit 0.14 | §6.4, §6.6, §6.8, §6.9, §6.11; ui-kit 0.45 (`AdminWaitingBadge`, §9.3.4) |
| 4 | Per app | — | §6.5, §6.10, §6.12, §6.13 |
| 5 | Questions for the reviews | — | answered in §6 and §7 |
| 6 | The reviews and what they change | — | an index: each item points to its § |
| 7 | Settled (Marcel, 2026-10-17) | — | folded into §2.1 |
| 8 | What shipped (ui-kit 0.42) | ui-kit 0.42 | |
| 9 | The follow-ups (round 0.45) | ui-kit 0.45, server-kit 0.15 | §9.7 (the reviews, folded into §9.1–§9.5); ui-kit 0.46 (`MailTestCard`'s optional `mailBackend`, the feedback tiles' words, a new write route's touch points) |

## 1. Where each one stands (2026-10-17)

All three use the kit's `SettingsLayout` at `/admin/<section>`, with `?focus=` and the
phone drill-down (settings §5). Beyond that, they differ:

| | App A | App B | App C |
|---|---|---|---|
| **Way in** | the role chip in the account-menu header only | a sidebar group "Admin" (behind "More" on a phone), ⌘K over the admin catalogue, the /settings phone footer; no menu row | an "Administration" account-menu row; the chip is plain |
| **Client gate / 403** | `AdminForbidden` page | inline EmptyState "Access denied. (403)" | none: a page of refused panels |
| **Width / search** | 7xl, off | 6xl (default), off | 7xl, off |
| **Sections** | metrics, health, scheduler, users (+ cost per user), activity, access (invitations), messaging (support, assistant, push test, broadcast), system (demo, network) | users (+ invitations), company, billing (while on), activity | users ("Accounts"), teams, invitations, activity |
| **Card idiom** | `Card density="compact"` and `SettingsSection` mixed | `SettingsSection`, but the Users card is a bare `Card` with no title | `SettingsSection`, titles hidden |
| **Start / overview** | metrics (the default) | users | users |
| **Admin tools outside /admin** | /feedback, /translations | /feedback, /translations, /import, /platform/* (superuser) | /feedback, /translations |
| **Waiting work shown** | nothing counts it | feedback tiles on /overview/admin (not links) | a deletion-requests banner app-wide |

What all three admins do most is the **feedback inbox**. In every app it is reached
from the top bar's feedback menu ("Feedback inbox", the kit's `FeedbackMenu`), not from
the admin area. Every inventory asks for a start page that counts what is waiting, and for one
403 page.

## 2. Decisions

### 2.1 The way in (confirmed by Marcel, §7)

1. **Every app has an "Administration" row in the account menu** for an admin (icon
   `ShieldCheck`). It is the way in that everyone finds. App A proposed it, from
   Marcel's "the admin role chip is a bit too hidden"; App C has it already.
2. **The role chip is a shortcut, not the only way in.** In the account menu's header it
   links to the role's main tool: an admin's to `/admin`, a reviewer's to
   `/translations`. A role without a tool has a plain chip. The menu closes on the way.
   The look is App A's (`solid`, `sm`, `square`, `caps`, the role's icon and tone).
   **Every account shows its role there, "always a badge"** (Marcel, §7): plain unless
   the role links to a tool, in the role's tone from the app's `RoleVocabulary`. App C shows
   "Member"; App B shows the highest of the active company's roles, in place of its
   raw role code.
3. **A second tool keeps its own row.** An admin who also reviews translations reaches
   `/translations` through its "Translations" row (App C's §12 review, App B F4). One chip links one
   place.
4. **⌘K finds the admin sections**, where an app has a command palette, from the admin
   catalogue (App B's `settingsSearchEntries(…, {basePath: "/admin"})`). Search is a
   finder, not a menu entry.
5. **App B also has a sidebar entry, in the sidebar's footer**, apart from the work
   pages. Its admins are customers' company admins who manage people routinely, and
   Marcel wants it "visible for other admins". App A and App C have one admin, the
   operator, and no sidebar entry. The entry is AppShell's `sidebarFooterItems`, whose
   link kind takes a `badge` for the waiting count; the app filters it by role. The
   footer is desktop-only, so the account-menu row ships in the same release (App B F1).
   App B's "Admin" nav group and `/overview/admin` go: Administration and Data
   import both move to the sidebar footer, and Data import is in the Tools list too
   (App B Q4).
6. **Platform tools stay their own**: App B's superuser button to `/platform/*` stays
   a top-bar button. It is a different scope, and the company-role chip keeps its
   `/admin` link.

### 2.2 The shell

7. **`SettingsLayout`, width `7xl`, the heading "Administration"**, in every app. The
   roster table needs the width (App A dev#488, App C). Search follows settings §3.4: on from
   eight entries, which today keeps it off in all three.
8. **One 403 page, the kit's `AdminForbidden`**, behind a client-side role gate in every
   app; the server's gate stays the rule. It reads "Only for administrators" / "This is
   where administrators run {app}. Your account cannot open this page." with a button
   back to the app's start. A reviewer gets a link to `/translations` as well. The gate
   is a rendering choice on the same admin check the menu uses, inside the lazy route,
   with no redirect, so a bookmark keeps its address (App B F4, App C 4). App B shows
   `AdminForbidden` on its admin tools (`/admin`, `/import`, `/feedback`); its work pages
   keep the generic 403. The wording never implies that the person can administer
   nothing: an App B superuser who isn't ADMIN in the acting company gets it.
9. **One card idiom:** each card is a `SettingsSection`. A card alone in its section
   hides its title (`titleVisible={false}`, the sidebar names it); a section with several
   shows each title (App B's untitled Users card gets one).

### 2.3 The sections: one order, shared names

10. **The template's order**, the shared sections first and last, each app's own in
    between:

    | # | Section | id | Who has it | Notes |
    |---|---|---|---|---|
    | 1 | **Overview** | `overview` | every app (new) | the default section (§2.4) |
    | 2 | **Users** | `users` | every app | the kit's roster (user-admin §3); App C renames "Accounts" to "Users" |
    | 3 | **Invitations** | `invitations` | every app | the kit's `InvitationsPanel`; App A's `access` and App B's card inside users move here (old paths kept as aliases: App B's `/admin/users?focus=invitations`); the invitations endpoint answers `mail_backend` itself (App B Q1, F8) |
    | 4… | the app's own | — | A metrics, messaging; B company; C teams | in the app's order, each after Invitations or `after` the section it names: App C's Teams sits between Invitations and Activity (App C 7) |
    | … | **Billing** | `billing` | App B (the payer); A and C when an operator view comes | visible while billing is on |
    | … | the app's operations | — | A health, scheduler, system | |
    | last | **Activity** | `activity` | every app | the kit's `AdminActionLog` (settings §5) |

11. **Shared section names in the kit**, in seven languages: Overview, Users, Invitations,
    Billing, Activity, with their icons (`LayoutDashboard`, `Users`, `Mail`, `Receipt`,
    `History`; App C swaps its `Ticket` and `ScrollText` for them, App C 7) and help lines. An
    app's own sections keep their words.
12. **Help lines say what is there now**: App A's `messaging` and `access` lines are
    stale (App A 5.2.4).

### 2.4 The overview: what is waiting

13. **The overview is the admin's start page**: a grid of tiles, each a count and a link
    to where the work is. The shared tiles, each shown only when the app has it:
    - **To triage** (App A K-2, App B F3, App C 8): `OPEN` reports, crash reports included, demo
      accounts never counted, within the company in App B → `/feedback` filtered to
      OPEN. The developer's lanes (READY, REWORK, IN_PROGRESS) are not the admin's.
    - **Deletion requests** → `/admin/users?state=deletion_requested`, only where the
      viewer can act on them (App B F2, App A K-3): App C has it; App A runs its own, and
      App B's `/admin` answers `null` (its platform console counts them, §9.3).
    - **Pending invitations** → `/admin/invitations`.
    - **Users**: the total, and new in the last 7 days → `/admin/users`.

    An app adds its own: App A's "Support waiting" → `/admin/messaging` and "Awaiting
    your verdict" (IN_EVALUATION + NEEDS_LIVE_TEST), App C's "Released for work" (the loop's
    queue, so the overview and the CLI agree). App A's metrics stays its own section
    after the overview, which links to it with at most two tiles; App A's `overview →
    metrics` alias goes, because `overview` is now a section (App A K-1, Q2).
14. **One server answer for it**: `GET /admin/attention` → `{feedback_waiting,
    deletion_requests, invitations_pending, users_total, users_new_7d, extra: {key:
    count}}`, each count `null` where the app has no such thing (App C 8, App B F6):
    - the builder takes every count as an argument, and server-kit's helpers for the
      shared counts stay optional (App C's invitations are its own service);
    - **demo accounts never count**, and a demo session gets `null` counts (App B's
      demo user is a company admin);
    - `extra` holds the app's own tiles: App A's support waiting and jobs failing
      (→ health), App C's released for work and demo accounts live.
15. **The account menu's "Administration" row carries the waiting count** as a badge.
    The rule: only work that waits on this admin, so the counts are each app's (App A K-3,
    Q3; App B Q3; App C Q3): App A To triage, verdicts and support waiting (its server
    counts it already); App B To triage; App C To triage and deletion requests. Never
    invitations or users. App C's deletion-requests banner stays: it is the one with a
    deadline.

### 2.5 Links to the admin tools outside /admin

16. **The feedback inbox, the translations review and an app's task pages stay pages of
    their own** (the inbox is the kit's full-height page, feedback §10). The admin area
    links to the ones the top bar doesn't already reach in one place: a **"Tools" list** at
    the foot of the section sidebar on a desktop and in the phone footer
    (`SettingsLayout`'s `phoneFooter`): Translations, each link with its own visibility
    (App B F7), and the app's task pages (App B: Data import). The feedback inbox keeps
    its way in through the top bar's feedback menu, so it is not listed (App B's
    correction, from Marcel: "The feedback inbox is in the top bar."), and neither is
    App C's Feedback discussion (`/all-feedback`), which the same menu reaches. The
    overview's tiles link to the inbox too.

## 3. What the kits add

### 3.1 ui-kit 0.42

- `AccountRoleChip` and `RoleDefinition.href` (as settings §12.3 drafted).
- `adminMenuEntry({href?, badge?})`: the "Administration" `TopBarMenuEntry` with the
  kit's words, icon and badge, for `TopBarActionMenu`; and `AdminMenuRow`, the same row
  for a menu built from `HoverMenu` children (App C 1).
- `AdminForbidden` (decision 8), with `homeHref`, `appName` and an optional
  `reviewerHref`.
- `ADMIN_SECTIONS`: the shared sections' ids, icons, words and order (decision 11), and
  `adminSections(t, own)`, which builds an app's catalogue in the template's order and
  places an own section at the position it names (decision 10).
- `AdminOverview` and `AttentionTile` (on `StatTile`, a link), fed by
  `AdminAttention` (decision 14).
- `AdminToolLinks` for the sidebar foot and the phone footer, a visibility per link
  (decision 16).
- `SettingsLayout` gains a `sidebarFooter` slot, and AppShell's `sidebarFooterItems` link
  kind a `badge` (decision 5).
- Labels in seven languages.

### 3.2 server-kit

- `AdminAttention` (the schema) and the shared counts (decision 14), as optional helpers.

## 4. Per app

- **App A**: an "Administration" row in the account menu; the overview section first
  (metrics second, its `overview → metrics` alias gone); `access` → `invitations` (alias
  kept); `AdminForbidden` from the kit; one card idiom; stale help lines fixed; Tools
  links; the admin push for a support message opens `/admin/messaging?support=<id>`
  (App A 5.2.3).
- **App B**:
  - the account-menu row and the chip, replacing the raw role code;
  - the sidebar footer entry for Administration and Data import, in place of the
    "Admin" nav group;
  - the /settings phone-footer link goes, since the account menu reaches /admin on a
    phone;
  - width 7xl;
  - the invitations card becomes its own section (`/admin/users?focus=invitations` kept
    as an alias);
  - `AdminForbidden` in place of the inline 403 on its admin tools;
  - `/overview/admin` goes: its feedback tiles move to the overview and become links;
  - the Users card gets its title.
- **App C**:
  - the chip as a link, and "Member" for a member;
  - "Accounts" → "Users", the icons `Mail` and `History`, Teams after Invitations;
  - the overview, with the deletion-requests and "Released for work" tiles;
  - a client gate with `AdminForbidden`;
  - Tools links.

## 5. Questions for the reviews

Answered by the reviews and Marcel (§6, §7); the answers are in §2–§4.

1. **Invitations as its own section** (decision 10): App B, is it fine to move the card
   out of Users?
2. **App A's metrics**: a section after the overview (the draft), or the overview's
   own content?
3. **The waiting count on the menu row** (decision 15): which counts belong in it, in
   your app?
4. **App B's "Admin" nav group**: with Administration in the sidebar footer, should
   Data import stay in a group of one, move into the footer next to it, or live only in
   the Tools list?
5. **The member's chip**: App A shows a plain MEMBER chip, App C shows none. Which?
6. Anything your admin does often that the template leaves no place for.

## 6. The reviews and what they change (2026-10-17)

All three are in audits/round-043/reviews.md (App A at `77e9bdfd`, App B at
feat/kit-0.40, App C at `3a0f2ba`). Every proposal is folded into the section it amends. The
items keep their numbers, which the code cites, and point there.

1. **The feedback count is "To triage"**, and an app adds its own feedback tiles (App A K-2,
   App B F3, App C 8) → §2.4 decision 13.
2. **The deletion-requests tile only where the viewer can act on them** (App B F2, App A K-3) →
   §2.4 decision 13.
3. **The badge's counts are each app's**: only work that waits on this admin (App A K-3, Q3;
   App B Q3; App C Q3) → §2.4 decision 15.
4. **`GET /admin/attention`**: every count an argument, demo accounts never counted,
   `extra` for the app's tiles (App C 8, App B F6) → §2.4 decision 14.
5. **The overview vs App A's metrics** (App A K-1, Q2) → §2.4 decision 13, §4.
6. **`adminMenuEntry` and `AdminMenuRow`** (App C 1) → §3.1.
7. **The client gate** (App B F4, App C 4) → §2.2 decision 8.
8. **`adminSections(t, own)` places an own section where it names** (App C 7) → §2.3
   decision 10, §3.1.
9. **The App B sidebar footer**, `sidebarFooterItems` with a `badge` (App B F1) → §2.1
   decision 5, §3.1.
10. **App B's nav group** goes (App B Q4) → §2.1 decision 5, §4.
11. **The Tools list**: no Feedback inbox link, a visibility per link (App B F7) → §2.5
    decision 16.
12. **Invitations as its own section** (App B Q1, F8) → §2.3 decision 10, §4.
13. **Icons** (App C 7) → §2.3 decision 11; the menu row's `ShieldCheck` → §2.1 decision 1.
14. **Left for later** (Q6): App B's platform console Activity, App C's test mail, a
    superuser badge → taken up in round 0.45, §9.1–§9.3.

## 7. Settled (Marcel, 2026-10-17)

- **The way in, "As proposed"**: an "Administration" row in the account menu in every
  app, with the waiting count as its badge; the role chip a shortcut; App B's sidebar
  footer entry next to Data import → §2.1, §2.4 decision 15.
- **The member's chip, "Always a badge"** → §2.1 decision 2.
- §6's other proposals, which the three reviews agreed on, are folded as §6 lists.

## 8. What shipped (ui-kit 0.42)

From `@eifi1/ui-kit` (the menu row also from `@eifi1/ui-kit/shell`). The words are the new
`adminArea` namespace, in all seven catalogues (`DEFAULT_ADMIN_AREA_LABELS`,
`useAdminAreaLabels`, types `AdminAreaLabels`, `AdminTileLabels`, `AdminSharedSection`).

- **The way in** (§2.1, §6.6, §7):
  - `RoleDefinition.href?`: the role's tool. `AccountRoleChip` (`AccountRoleChipProps`)
    is `RoleChip` with App A's look as defaults (`solid`, `sm`, `square`, `caps`); a
    role with an `href` is a link (`renderLink`, else the provider's link, as `Chip`) that
    calls `onNavigate` (the menu's `close`); any other role is a plain chip. `RoleChip`
    ignores `href`.
  - `adminMenuEntry({ href = "/admin", badge?, labels?, key?, current? })` →
    `TopBarMenuEntry` ("Administration", `ShieldCheck`), and `AdminMenuRow` (`href`,
    `badge`, `onNavigate`, `current`, `labels`) for a `HoverMenu`-children menu, the same
    `MenuItem` link row. The badge is a solid warning count pill, none for `0`/`null`,
    "99+" past 99, read as "Administration, 3 waiting".
  - `adminWaitingCount(attention, keys)`: the badge's sum over the shared counts and
    `extra` keys an app names (§6.3); `null` before an answer.
  - AppShell's `sidebarFooterItems` link kind: `badge?` and `badgeLabel?` (§6.9), a pill
    after the text expanded and a corner count collapsed.
- **The shell** (§2.2, §2.3, §6.8): `ADMIN_SECTIONS` (overview, users, invitations,
  billing, activity with `LayoutDashboard`, `Users`, `Mail`, `Receipt`, `History`) and
  `adminSections(labels, own, { leaveOut?, visible? })` → `SettingsGroup[]` in the
  template's order. An own section (`AdminOwnSection`) goes after Invitations, or `after`
  the section it names (shared or own); a left-out section's followers keep its place. It
  throws for a shared id, a duplicate, an unknown `after` or a circle. Types
  `AdminSectionDefinition`, `AdminSectionsOptions`.
- **The 403 page** (§2.2 decision 8, §6.7): `AdminForbidden` (`appName`, `homeHref`,
  `homeLabel?`, `reviewerHref?`, `headingAs?` default `h1`, `labels?`). It renders, never
  redirects. `EmptyState`'s `headingAs` takes `h1`.
- **The overview** (§2.4, §6.1–§6.5): `AdminAttention` (server-kit's schema, as the API
  sends it), `AttentionTile` (a `StatTile` that is a link, `count` + `href`) and
  `AdminOverview` (`attention`, `hrefs?`, `extraTiles?` of `AdminExtraTile`, `tileProps?`)
  — the shared tiles in order (To triage, Deletion requests, Pending invitations, Users
  with "n new in 7 days"), then the app's, every `null` left out; skeletons while
  `attention` is `undefined`. `DEFAULT_ADMIN_ATTENTION_HREFS` are the §2.4 targets; an
  app passes the inbox's OPEN filter in `hrefs`.
- **The Tools list** (§2.5, §6.11): `AdminToolLinks` (`links` of `AdminToolLink` with
  `visible?`, `variant` `sidebar` | `list`), and `SettingsLayout`'s new `sidebarFooter`
  slot, under the section list in the same sticky column, desktop only.
- The showcase's "User administration" page shows the way in, the area, a tile and the
  403 page.

## 9. The follow-ups (round 0.45) — SETTLED (round 0.45)

**Settled 2026-10-19** (Marcel: "As reviewed", after the three app reviews in
audits/round-046/reviews.md; §9.7 records where each answer went, and the review's
answers and corrections are folded into §9.1–§9.5). Built for **ui-kit 0.45 / server-kit
0.15**. It takes up what §6.14 left for later, App B's company details (App B's inventory
3.2, 5i) and server-kit 0.14's missing count helper (audits/round-042/adopt-lines-server.md:18).
Drafted at App A `feat/feedback-loop-80-424-434` e7480bec, App B `feat/kit-0.44` 6c2a0c4, App C
`main` b54c16e, server-kit 0.14.0; the reviews' corrections re-checked at App A deaf428d, App B
6c2a0c4, App C b54c16e.

| # | Item | Who | ui-kit | server-kit | Apps |
|---|---|---|---|---|---|
| 9.1 | The platform console's Activity, as one `SettingsLayout` | B | XS (two log words) | XS (two actions) | B S–M |
| 9.2 | "Send a test mail to me" | all three | S | S | S each |
| 9.3 | The operator's waiting count | B | XS | none | B S |
| 9.4 | App B's company details (name, address; the logo later) | B | none | none | B S |
| 9.5 | The feedback counts in server-kit | all three | none | S | XS each (C: + a tile) |

### 9.1 The platform console's Activity (App B Q6, §6.14)

**Today.** App B logs the operator's actions with no company (`company_id=None`) and
serves them at `GET /platform/actions?limit=&offset=&target=` (`list_actions(company_id=None)`).
No page reads it: the console's routes are companies, a company, users and sign-ups
(four pages of 648 lines), with no navigation of their own (inventory 5f). The company
admins' log is the kit's `AdminActionLog` with `groupNoun="company"` (its admin-actions
card). Three operator actions on `/platform/*` miss the platform log (App B review 1):
- the **plan changes** are logged with the company's id;
- **`POST /platform/companies/{id}/admins`** logs its `INVITE` with the company's id;
- **`PATCH /platform/companies/{id}`** renames or (de)activates a company and **logs
  nothing at all**. The (de)activation is the larger gap: it locks a whole company out.

App A and App C have no platform scope: their one admin is the operator, and `/admin/activity`
is already the operator's log.

**Settled.**
1. **The console is ONE `SettingsLayout` "Platform"** (width `7xl`, as `/admin`), sections
   **Overview** (§9.3), **Companies**, **Users**, **Sign-ups**, **Activity**;
   `/platform/companies/:id` stays a detail page under Companies. The console's routes become
   the section list as App B's `/admin` has it; each page drops its own header and page
   wrapper, its table and hook code stay (App B review 2: S–M, mostly mechanical).
2. **Activity** is the kit's `AdminActionLog` as it is (`groupNoun="company"`,
   server-paged, `?target=` as the filter), with the `logEntry` mapping of the
   admin-actions card.
3. **Every operator action is stamped `detail.via = "platform"`.** The platform routes
   pass it on what they log: the plan change, the company-admin invite, and the company
   PATCH, which gains its rows: `group_rename` (`{from, to}` as App C's team rename, shared
   with §9.4) and **`group_deactivate` / `group_reactivate`** for `is_active` (new kit
   actions, §9.7). The platform log reads `company_id IS NULL OR detail->>'via' =
   'platform'` (`list_actions(company_id=None)`); the company's log keeps its rows as now,
   so a company admin still sees who changed their plan. "A superuser actor" is not the
   filter: a superuser can also be a plain admin of their own company (App B review 1).

**Split.** server-kit XS: `AdminAction.GROUP_DEACTIVATE` / `GROUP_REACTIVATE`
(`ConfirmationLevel.NONE`, as `GROUP_RENAME`). ui-kit XS: `AdminActionLog` words them for
every `groupNoun` (seven languages). App B S–M: the shell, the Activity section, the
`via` stamp and filter, the PATCH's rows.

**As App B built it (0.45 adoption, K7).** One Activity card serves both logs: its
query hook (`useAdminActions`-style) takes an `enabled` flag, so only the mounted scope's
query runs (without it the company's and the platform's both ran). The console's
catalogue is `adminSections<Own, "invitations" | "billing">(labels, own, { leaveOut:
["invitations", "billing"] })` with the type arguments written out, as `adminSections`
says (inferred, the result's ids keep the left-out sections, adopt-0.43, App A 3).

### 9.2 "Send a test mail to me" (App C inventory 5.7, §6.14)

**Today.** No app can send a test mail. Each reports its transport to the admin page as
`mail_backend` (App A `console`/`resend`; App B adds `smtp`), and the
kit's `InvitationsPanel` shows the console notice (src/admin/invitations-panel.tsx:318);
App C shows its own in its users panel. App A has the push equivalent:
`POST /notifications/test` to the caller's devices, in its messaging section's
`admin-push-test-card`. Each app sends through its **own** `send_email`: App A's wraps
server-kit's `ResendClient` with a `Reply-To`, one retry and a metric; App C's `Mailer` is
server-kit's `ResendClient`/`ConsoleMailer` (mail.py:436-600), sent after the commit
(`email.send_after_commit`); App B has its own transport, plain text from
`(subject, text)`, Resend or SMTP. All three answer only `bool` and never raise, and
**every console path answers `True`** (App A's, App B's and server-kit's
`ConsoleMailer.send`, mail.py:465), so `sent` alone cannot tell "logged" from
"delivered". App B's only workaround is `POST /platform/users/{id}/mail` to one's own
account, which sends a verification or reset mail and logs an admin action.

**Settled.**
1. **`POST /admin/mail/test`** (App B: **`POST /platform/mail/test`**,
   `require_superuser`), no body: one mail **to the signed-in
   admin's own address**, never another, in the admin's language. Answers
   `{sent, mail_backend}`. Refused in a demo; 3 per 10 minutes per account. Not an
   `admin_actions` row (no one is acted on; App A's admin router keeps that log for
   actions on a person).
2. **Through the app's own `send_email`, awaited inline.** The route calls what real mail
   goes through, so the test exercises it, and returns its bool; never the after-commit
   hook (the test writes nothing, and the answer must say whether the mail went; App C
   review 2). Per app:
   - **App A**: `send_email(…, kind="mail_test")`, so the `Reply-To`
     (`reply_to_address()`), the one retry and the refusal on an empty Resend key all
     run; `record_email`'s `kind` docstring gains `mail_test`. The route's own log line
     never names the admin's address (its mail module: the label and the log never carry
     the recipient).
   - **App C**: `await mailer.send(message)` in the request, the one inline mail
     in App C; "mail never raises" (App C's account rules) holds while `Mailer.send` stays
     `bool`.
   - **App B**: `send_email(to, subject, text, kind="mail_test")`; `email_reply_to`
     applies on its own. A two-line adapter takes server-kit's `MailMessage` to
     `(subject, text)` (App B uses no `MailMessage` today).
   - **Every app (0.46, App A N3): a new write route brings two touch points.** Its
     billing/demo stance in the app's every-write-route sweep (A: its billing-gate
     test's `ACCOUNT_ALLOWED`; B: `BILLING_WRITES`/`DEMO_WRITES`; C: its demo test),
     and a reset seam for its process-global limiter
     (`MAIL_TEST_LIMIT`) in the test conftest, or the third test's send is a 429.
3. **server-kit `mail`**: `test_mail_message(locale, *, app_name, backend, sent_at) →
   MailMessage` (subject "Test mail from {app}", a body naming the transport and the time,
   seven languages), `MAIL_TEST_KIND = "mail_test"` for the log line and the metric, and
   the answer's model `MailTestResult {sent: bool, mail_backend: str}`; `MAIL_TEST_LIMIT`
   (3 per 600 s) for the app's limiter. No router factory (as billing's recipes): each
   app's route is a few lines over its own transport, and the recipe says "await the
   send and return its bool".
4. **ui-kit**: `MailTestCard` (a `SettingsSection` with a sentence, the transport as a chip,
   a "Send a test mail to me" button and the result line: "Sent to a…@example.com. Check
   the inbox." / "The console transport only logs mail; nothing was sent." / "Could not
   send. The server log has the provider's answer."), labels in seven languages. **The
   result line reads `mail_backend` first**: with `console` it says "nothing was sent"
   whatever `sent` is. **0.46 (App A N1, App B K6, App C 3): `mailBackend` is
   optional.** Without it the chip shows from the first answer on and keeps the last
   transport an answer named (a later 429 does not hide it), so an app with no cheap
   source for `mail_backend` on its admin page (App A and App B read a one-row roster query for it)
   adds no query only for the chip.
5. **Where.**
   - **App A**: in `messaging`, beside the push test.
   - **App C**: an own section **"System"**, `after: "teams"` in its `useAdminSections`,
     so it lands before Activity and the top bar's search finds it through the same
     catalogue. It will hold more later (the build, the jobs token's last run). The users
     panel's console notice stays where it is: it explains, at the moment of
     inviting, why a link is shown instead of mailed. Not on the overview: its tiles are
     counts that link somewhere.
   - **App B**: in the platform console (§9.1), **for the superuser only**: the
     transport is the installation's (an environment variable), and a company admin can't
     change it.
6. **The limiter** goes beside each app's others: App A's server-kit limiter on the admin
   router, App C's `AuthLimiters`, App B's beside `mail_limiter`. The demo refusal is
   declared in App C's demo test, although a demo never reaches `/admin`.
7. The answer says only sent / not sent; the provider's error stays in the server log
   (no secrets on the page).

**Split.** server-kit S (~60 code, ~80 test lines, seven texts). ui-kit S (card, labels,
showcase). Apps S each (route, card, a test).

### 9.3 The operator's waiting count (App B Q3, §6.14)

**Today.** App B's superuser reaches the console through a top-bar `IconButton` with no
count. A deletion request waits on the operator: the account is deactivated and flagged
(operator mode) and the superuser erases on `/platform/users`. Erasing needs the request
set and the account inactive and deletes the `users` row, so a person with
`deletion_requested_at` is a person not yet erased. A one-person company is flagged with
its person (`ManagementCompany.deletion_requested_at`), always with exactly one person's
request. App B's `/admin/attention` answers `deletion_requests=None`, as §6.2 settled.
Sign-up is invitation-only after the first account; a person with no company creates
one. App A has no superuser and erases on its own (§6.2); App C's one admin already
counts deletion requests in its badge.

**Settled.**
1. **`GET /platform/attention`** → server-kit's `AdminAttention` as it is, on the
   superuser session (`get_superuser_db_session`), so it reads across companies:
   - `deletion_requests`: users with `deletion_requested_at IS NOT NULL` (persons only);
   - `users_total` / `users_new_7d`: `users.created_at`, `is_demo` false (demo users are
     real rows, deleted when stale);
   - `invitations_pending`: the sign-up invitations, `Invitation.company_id IS NULL`, not
     accepted, not revoked, not expired (the predicate of its `/admin/attention` with a
     NULL company);
   - `extra.companies_new_7d`: companies created in the last 7 days, **the demo company
     left out** (`settings.demo_company_slug`).

   It never uses the kit's `count_by_status()` (§9.5): on this bypass session that would
   count every company's feedback.
2. **The badge** on the platform button: **deletion requests only** (§6.3: only work that
   waits on this admin). New sign-ups are a tile on the console's overview: a count that
   no action brings to zero reads as noise.
3. **Persons only.** Flagged one-person companies are not counted apart: each has exactly
   one person with a request, so a second count would double it, and the company's fate is
   decided on that person's row.
4. **ui-kit (XS):** the waiting pill of `AdminMenuRow` (shell/admin-menu.tsx:17-38) exported
   as `AdminWaitingBadge` for `IconButton`'s `badge` slot (components/icon-button.tsx:301),
   and a `waiting` phrase for the button's accessible name ("Platform, 2 waiting").
5. The console's Overview section (§9.1.1) is `AdminOverview` with that answer and the
   platform's hrefs.

**Split.** ui-kit XS (an export, one label). server-kit none. App B S (the endpoint, the
badge, the overview section).

### 9.4 App B's company details (App B's inventory 3.2, 5i)

**Today.** `/admin/company` has two cards, the document language and the QR-bill account.
`PATCH /company/settings` takes the language and the account fields only; the name is in
the answer but **a company admin cannot change it**. It was set at sign-up or by
`POST /auth/companies`, and **the superuser can already rename it**, through
`PATCH /platform/companies/{id}`, **unlogged** (App B review 5). There is no company
address apart from the QR account's and no logo anywhere. Letters take the QR account's
holder and address as the sender block (`default_account_holder or company.name`); the
financial report prints the name. App C renames its teams with a logged `group_rename`;
App B logs none.

**Settled.** **App-only.** A company's name, address and logo are App B's domain (its
letters, its PDFs); App A's budgets and App C's teams have no address or logo. A "Company
details" card first in `/admin/company`, on kit parts already there (`SettingsSection`,
`Form`):
- **name**: editable by an ADMIN, through the same PATCH, **logged as `group_rename`**
  (kit vocabulary, `AdminActionLog` already words it for `company`), **on both paths**:
  this PATCH and the superuser's (§9.1.3, stamped `via: "platform"`). The slug stays.
- **address**: its own fields (street, ZIP, city, country), **apart from the QR
  account's**. On a QR bill the creditor must be the account holder, and with a
  Treuhandkonto that holder is not the Verwaltung, so one address can't serve both. Rule:
  the letterhead and the sender block use the company address, the QR creditor uses the
  account's, and each falls back to the other when empty (today's behaviour for existing
  companies).
- **logo: later**, when letters need it. Where it will show: every LaTeX document with a
  sender block (invoice, dunning, lease, rent increase and service-charge PDFs) and the
  financial report. The plumbing exists (`render_latex_pdf(…, extra_files=…)` ships
  binaries to pdflatex); the templates are the work. Checked then with server-kit's
  `check_upload` and `ensure_decodable_image` (uploads.py:260, :308), shown in the card
  with `FileButton` / `useFilePicker` and `AuthedImage` (the kit has no `FileDropzone`; App B
  ships the logo with its 0.46 adoption, Marcel 2026-10-19).

**Split.** ui-kit none. server-kit none. App B S (name, address, the rename's log rows);
the logo a later round (M).

### 9.5 The feedback counts in server-kit (adopt-lines-server.md:18)

**Today.** Every app counts feedback for `/admin/attention` in its own SQL, by the same
rule (§6.1, §6.4: crash reports in, demo authors out, an erased author's report in):
- A: two queries with an outer join to `users` (`_feedback_count`), OPEN and
  `VERDICT_STATUSES = AWAITING_STATUSES - {OPEN}`. App A's `feedback` table is global,
  not RLS-scoped, and only ADMIN reaches `/admin/attention`;
- B: one `GROUP BY status` in the company's RLS scope, no demo filter: a demo can file
  only crashes (`DEMO_WRITES`), and the demo company's admin gets
  `AdminAttention.for_demo` before any count;
- C: **two** counts, OPEN and `QUEUE_STATUSES`, both with the demo filter
  `_not_by_a_demo()`. App C shows no awaiting-verdict tile.

Each counts a **set** of statuses: OPEN; IN_EVALUATION + NEEDS_LIVE_TEST (A, B);
`QUEUE_STATUSES` (C). The kit's `FeedbackRepository.inbox(status)` takes no viewer; the
scope is the request's session (feedback/ports.py:126-142).

**Settled.** One mapping, not the brief's per-status call, and the Protocol change:
1. **`FeedbackRepository.count_by_status() → Mapping[FeedbackStatus, int]`**: every status's
   count in one `GROUP BY status`, in **the request's scope** (as `inbox`), crash reports
   in, demo authors out, an erased author's report (`user_id IS NULL`) in. No `viewer`, as
   `inbox` has none. The docstring says "the request's scope", not "the company": on a
   superuser/bypass session (App B's `app.bypass_rls`) it counts every company, so
   `/platform/attention` (§9.3) must not use it.
   - App B: the request's session (`get_db_session`) sets `app.current_company`;
     `feedback` has forced RLS and the ORM company filter applies on top, so the count
     sees exactly what `inbox` sees.
   - App A: the whole table, as today.
   - App C: `FeedbackRepository.inbox` already asks nothing about the caller;
     `_not_by_a_demo()` moves into the repository from its attention service.
2. **`feedback_attention(counts) → FeedbackAttention(to_triage, awaiting_verdict,
   released_for_work)`**, from the kit's `OPEN`, **`AWAITING_STATUSES - {OPEN}`** (App A's
   `VERDICT_STATUSES` exactly) and `QUEUE_STATUSES` (feedback/enums.py:81-98), so a status
   the kit adds joins every app's tile. The app passes them to `AdminAttention.of`.
   - A: the two `_feedback_count` calls become one; `released_for_work` is new and read
     by no tile yet.
   - B: drops about 4 lines; keeps its `AWAITING_VERDICT` key, filled from
     `awaiting_verdict`.
   - C: `released_for_work` is exactly today's queue tile. The feedback loop's queue is
     `to_triage ∪ released_for_work` on purpose and keeps its own tuple. **App C adds the
     awaiting-verdict tile** (Marcel): IN_EVALUATION and NEEDS_LIVE_TEST wait on App C's
     one admin (DONE is the admin's, App C's CLAUDE.md, "The feedback loop"), XS.
3. `InMemoryFeedbackRepository` gains it (feedback/testing.py:158).

Adding a method to the Protocol makes each app's repository fail its type check until
it is added: a 0.15 adopt line, about ten lines per app, and the attention services
lose 4–25 lines each.

**Split.** server-kit S (~30 code, ~60 test lines). ui-kit none. Apps XS each (App C's
repository is a class in its feedback service; App A and App B have a repository module),
App C's third tile XS.

**0.46 (App C 1): the two feedback tiles have the kit's words.** An
`AdminOverview` `extraTiles` entry keyed `"awaiting_verdict"` or `"released_for_work"`
(`AdminFeedbackTileKey`) may leave out `label` and `description`: they default to
`adminArea.tiles.awaitingVerdict` / `awaitingVerdictHint` ("Awaiting a verdict" /
"Answered, and waiting for you or the reporter to confirm the fix") and `releasedForWork`
/ `releasedForWorkHint` ("Released for work" / "Ready, rework requested or in progress"),
seven languages. An app's own words still win, and the kit's hint comes only with the
kit's label: an entry that brings its own `label` gets no line under the count unless it
brings its `description` too (App A S5, round 0.46). Any other key still needs its
`label` (the type says so). The counts stay `extra` keys, as server-kit sends them.

### 9.6 For the reviews

Answered in audits/round-046/reviews.md; §9.7 says where each answer went.

- **App B:** §9.1 (a), (b); §9.2 (a): who sends the test mail; §9.3 (a), (b); §9.4 (b),
  (c): the address and the logo, and where the logo shows; §9.5: your repository's scope
  (RLS) holds for a count with no viewer?
- **App A:** §9.2: the card in `messaging` beside the push test, and the route under
  `/admin`; §9.5: your awaiting-verdict set is `AWAITING_STATUSES - {OPEN}`, so the helper
  fits?
- **App C:** §9.2 (b): a "System" section, or elsewhere; §9.5: does `released_for_work`
  from `QUEUE_STATUSES` match the loop's queue (which adds OPEN)?

### 9.7 The reviews (2026-10-19) and Marcel's settle

The draft (ui-kit `870b916`) was reviewed on 2026-10-19 by App B (at `feat/kit-0.44`
6c2a0c4), App A (App A's session, at `feat/feedback-loop-80-424-434`) and App C
(at `main` b54c16e). Marcel settled it the same day in the ui-kit session ("As
reviewed"). Every correction was checked against the app's code before it went in. Where
each point went:
- **Marcel:** the console as one `SettingsLayout` → §9.1.1; operator actions stamped
  `via: "platform"` and the platform log filtered on it → §9.1.3; the test mail through
  each app's own `send_email` → §9.2.2; the badge deletion requests only, persons only,
  the demo company out of `companies_new_7d` → §9.3; the name edit logged, the address
  apart, the logo later → §9.4; one mapping and the Protocol change, App C adds the
  awaiting-verdict tile → §9.5.
- **App B:** `/platform/actions` is the source; the plan rows, the company-admin
  invite and the unlogged company PATCH join it by `via`, not by a superuser actor →
  §9.1 Today, §9.1.3; the (de)activation logged as `group_deactivate` /
  `group_reactivate` (the kit has no group-activation action yet; added here, rather
  than reusing the person's `deactivate`, so the log words it for the company) → §9.1
  Split; the shell S–M → §9.1.1; the superuser only, the transport reports enough, the
  console answers `True`, the `MailMessage` adapter, the limiter beside `mail_limiter`,
  the `/platform/users/{id}/mail` workaround → §9.2; the SMTP send → §9.2
  Today; the counts' predicates, the demo company out → §9.3.1; persons only → §9.3.3;
  "Today" wrong: the superuser renames, unlogged → §9.4 Today, `group_rename` on both
  paths → §9.4; the Treuhandkonto reason and the fallback rule → §9.4; where the logo
  will show → §9.4; the RLS scope holds, the bypass caveat → §9.5.1.
- **App A:** `messaging` beside the push test, `POST /admin/mail/test` → §9.2.5; through
  its own `send_email` (Reply-To, the retry, the empty-key refusal, `record_email` kind
  `mail_test`, no recipient in the log) → §9.2.2; the push card's place corrected → §9.2
  Today; the helper fits with no change in the tiles, the table is global → §9.5; nothing
  wanted from §9.1/§9.3 (a job run by hand stays an operational log line). "Today"
  otherwise right.
- **App C:** "System" with `after: "teams"`, the console notice stays → §9.2.5;
  the test mail awaited inline, not after the commit; the card reads `mail_backend` →
  §9.2.2, §9.2.4; the limiter in `AuthLimiters`, the demo declaration → §9.2.6;
  "Today" wrong: two counts, not three → §9.5 Today; `released_for_work` is today's tile,
  the loop keeps its tuple, `_not_by_a_demo()` moves into the repository → §9.5.
