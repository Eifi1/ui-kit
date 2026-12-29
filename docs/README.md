# docs/

The repository's working documents: the contracts the apps build to, each release's
adoption notes, and the audits and plans behind the kit's refactors. The consumer-facing
reference is the [README](../README.md) at the root (it is the one that ships to npm);
contributing is [CONTRIBUTING.md](../CONTRIBUTING.md).

The private apps the contracts were written with are **App A**, **App B** and **App C**;
Staunlabor is public and keeps its name. This repository is public: a document here names
no private app and no file in one (CONTRIBUTING → Documentation).

## Contracts (`*-harmonization.md`)

One per round that made the three apps look and behave the same: **one contract + kit
parts (+ server-kit parts)**, reviewed by all three apps before it is built. The body is
what apps implement from, so it follows the build: a round's last commit folds its
adoption note's deviations into the sections they amend (CONTRIBUTING → Documentation).
The code cites the contracts by §, so a § is never renumbered. Each contract opens with a
**Status** table (§ → shipped in → amended by). Their snapshots, per-app to-dos and review
logs were kept as `<topic>-history.md` in an archive that left the tree on 2026-12-12; the
git history keeps it, [docs/archive at 525612e4](https://github.com/Eifi1/ui-kit/tree/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive).

| Contract | What it covers | Shipped in | Status |
|---|---|---|---|
| [i18n](i18n-harmonization.md) | The seven languages, the language registry, detection, formatting locales, translation review (rules H1–H10) | ui-kit 0.18–0.20, server-kit 0.1 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; H1 amended by server-services §6 (round 0.37) |
| [feedback](feedback-harmonization.md) | The feedback dialog, menu, inbox, the eight statuses and five categories, the thread | ui-kit 0.27, server-kit 0.1; amended in 0.31 (READY) | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §9 public feedback, votes, comments (round 0.38); §10 rework as an entry, the feedback menu (round 0.40); §11 the `feedback_received` admin alert (round 0.46); §12 files on replies and comments (round 0.47); §4.5 the Undo from the mutation's promise (ui-kit 0.52) |
| [legal](legal-harmonization.md) | Imprint, Privacy Policy and Terms: the page frame, the skeleton, the shared sentences | ui-kit 0.28 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; decisions 10 (0.51.3: the as-of line, the stored version) and 11 (0.51.4: the summary, the footer's optional pages); §4 the browser section's three standard entries, `recentData`, `sharedComputer`, `session` (0.61–0.63, legal wording) |
| [auth](auth-harmonization.md) | Sign-in, sign-up, the account core, the session and its refresh; §12 the kits run the account routes: server-kit's `auth_router` and `@eifi1/ui-kit/accounts` (§12.9), the contract a new app builds from | ui-kit 0.29, server-kit 0.3; §12 ui-kit 0.63–0.65, server-kit 0.29–0.32 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §11 session refresh (0.34); §12 layer 2, `/accounts` (decided 2026-11-13; 0.64: admin, second factor, review, feedback, teams; Staunlabor runs it, App C and App A at the joint deploy) |
| [user-admin](user-admin-harmonization.md) | The user list, admin actions and the audit, invitations, the account's own settings cards | ui-kit 0.30, server-kit 0.4 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §11 groups in the audit (0.34) |
| [settings](settings-harmonization.md) | One settings page and one admin page: layout, catalogue, search, phone pattern | ui-kit 0.31, server-kit 0.5 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §11 reset this device's settings (round 0.36); §12 superseded by admin (round 0.43) |
| [landing-demo](landing-demo-harmonization.md) | The public landing page and the demo | ui-kit 0.31, server-kit 0.5 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0 |
| [text-size](text-size-harmonization.md) | Text size (Normal, Large, Extra large) and More contrast | ui-kit 0.32, server-kit 0.6 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §4 a `help` slot beside `hint` (0.36) |
| [billing](billing-harmonization.md) | Plans, grants, trials, the Paddle client, the checkout page and the way back, the buyer-only portal and the in-app cancel | ui-kit 0.32–0.33, server-kit 0.6–0.7 | Folded (0.35); body as of ui-kit 0.34.0 / server-kit 0.8.0; §15 pay pages for any app, the plan switch (round 0.39); §16 the buyer-only portal, the in-app cancel, the permanent-grant warning (round 0.42; its reviews folded in 0.52); §17 the portal in a new tab (round 0.43); off in production until each app's launch |
| [colour-roles](colour-roles-harmonization.md) | The role utilities, a foreground for every fill, the hover rule, the CSS-variable guard, the chart colours | ui-kit 0.33 | Folded (0.35); body as of ui-kit 0.34.0; §13 the More-contrast light well (round 0.36); §5.9 the chart hues, inks and `edges="auto"` (0.49, 0.51.6, 0.52) |
| [notifications](notifications-harmonization.md) | Notification types and switches, quiet hours, the zone, the digest, push devices, one-click unsubscribe, the inbox and bell | ui-kit 0.36, server-kit 0.9 | Settled 2026-10-13; §9 an admin's hand-over, a failed send's retry (round 0.37); §10 the inbox and bell, a switch per channel and device, the zone on the account (automatic only, 2026-10-20), an opt-in queue (round 0.46); §4.2 folded to 0.47's quiet hours, §10.6 an explicit sign-out releases this device's push (0.52) |
| [server-services](server-services-harmonization.md) | server-kit layer 2: the feedback service behind ports, its router factory, the shared erasure; the translation review | server-kit 0.9 | §1–5 settled 2026-10-13 (round 0.36); §6 the translation review (round 0.37); §4.5 public feedback's stores (round 0.38) |
| [page-layout](page-layout-harmonization.md) | Which list pages fill the window (DataTable `fillHeight`) and which keep the cap; the shell's wiring as `FillHeight`; the per-app checklist | ui-kit 0.40 | §1 settled 2026-10-16 (round 0.40) |
| [admin](admin-harmonization.md) | The admin area: the way in, one shell and section order, the overview and `GET /admin/attention`, the Tools list; the platform console, the test mail, the feedback counts | ui-kit 0.42, server-kit 0.14 | Settled 2026-10-17; its reviews (§6, §7) folded in 0.52; §9 the platform console, the test mail, the operator's waiting count, App B's company details, the feedback counts in server-kit (round 0.45) |
| [top-bar](top-bar-harmonization.md) | One order of the top bar's items, the language in the account menu, App A's tour trigger, the sync indicator, the dev menu | ui-kit 0.42, server-kit 0.14 | Settled 2026-10-17; its reviews (§6) folded in 0.52; §2.7.1 one `DevMenu` with the app's sections (0.51), a column per group (0.51.4); `DevSwitchers` removed (0.52) |
| [tours](tours-harmonization.md) | Guided tours: the catalogue and its groups, NEW and updated tours, the progress record, `onComplete` and `completeTour`, progress on the account, guided form tours | ui-kit 0.43 | Settled 2026-10-17; its reviews (§6, §9.6) folded in 0.52; §9 completion in one place (round 0.44); §10 progress on the account, App C and App B (round 0.45, server-kit 0.15); §11 guided form tours (round 0.50) |
| [local-first](local-first-harmonization.md) | Which data and actions work offline: the persisted query cache, the outbox and `POST /sync`, the merge rule, sign-out on a shared PC; the sync engine (`@eifi1/ui-kit/sync`); App B local-first like App A, App C online-only | ui-kit 0.45–0.46, server-kit 0.15–0.16 | §1 settled 2026-10-19 (round 0.45): the offline cache (`@eifi1/ui-kit/offline`), the sync protocol; §2 settled 2026-10-19 (round 0.46): the sync engine (App B only); D15 one engine per database across tabs (0.52) |

A test, `src/__tests__/contracts.test.ts`, holds the two rules this table rests on: every
contract opens with a Status table and none lets a later section "win over" its body, and
this page lists every contract and every adopt note.

## Guides

How an app does one thing with the kit, end to end.

| Guide | What it covers |
|---|---|
| [corporate-design](corporate-design.md) | A company's look: the colours through `derivePalette`, the typeface, the logo, the corners, shadows, controls, small capitals and focus colour as variables, the icons' stroke, server-kit's `MailBrand`; and what a design cannot reach; the showcase's designer sets all of it and hands over the files (ui-kit 0.73, server-kit 0.39) |

## Adoption notes (`adopt-0.x.md`)

One per minor release: what is new, what every app must change on the bump, and where the
build differs from a contract. What one app must change in its own files goes to that
app's session, not into the note. Once every active consumer has adopted a release, its
note is deleted; the git history keeps it. The notes for 0.5 to 0.61 are in
[docs/archive/adopt at 525612e4](https://github.com/Eifi1/ui-kit/tree/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/adopt).

| Note | Release | What it was | Apps |
|---|---|---|---|
| [adopt-0.76](adopt-0.76.md) | ui-kit 0.76 | the number pad edits at the field's caret (`NumberPadSheet` `field`), `ProcessSteps` `align="center"`, a phone card's label on its value's first line | not released |
| [adopt-0.75](adopt-0.75.md) | ui-kit 0.75 | `@eifi1/ui-kit/code`, a new entry: `CodeBlock` (source code to read: line numbers that stay, Python's colours, Copy, highlighted lines scrolled into view) and `CodeDiff` (two versions in one column, unchanged runs folded); the kit's own Python lexer and line comparison | released in 0.75.0; 0.75.1: `ProcessSteps` side by side by its measured words, the dots in one row |
| [adopt-0.74](adopt-0.74.md) | ui-kit 0.74 | `ProcessSteps`: the path of a process through fixed steps, each with a state of its own (done, active, warning, halted, skipped, pending), a time and a note; side by side or stacked by the room it has, or as dots in a table cell with one sentence for a screen reader. Live updates: `useEventStream` (server-sent events with a bearer token, reconnects, `Last-Event-ID`, stops on 401/403/204), `connectEventStream`, `SseParser`, `LiveStatus` | released in 0.74.0; 0.74.1: nine steps side by side from 864 px, not 1080; 0.74.2: a step's time and detail hyphenate |
| [adopt-0.73](adopt-0.73.md) | ui-kit 0.73, server-kit 0.39 | The 0.72 deprecations removed (`/data-table`, `/search`, `describe`, `DERIVED_PRESETS`, `PALETTES`, `presetById`; the deriver kept public for a corporate design) and a corporate design's levers: corners, shadows, a control's padding, a button's type, small capitals and the focus colour as variables, the components on role utilities, `check:tokens`' third ratchet; server-kit's `MailBrand`; the showcase's designer | released in 0.73.0 with server-kit 0.39.0 |
| [adopt-0.72](adopt-0.72.md) | ui-kit 0.72, server-kit 0.37 | The refactor audit of 2026-12-08 (DataTable split, one failure reading on the account parts, the focus kept through a lock, the typed comboboxes on one core with Marcel's five rules, `check:i18n` and its pre-commit hook, every component's props exported, `@sealed`; deprecations removed in 0.73) and App A's gaps in 0.71's new parts (`OnboardingChecklist storage`, `setChoice`, the provider's queued writes; server-kit's two-deploy rotation, `pending_only`) | released in 0.72.0 with server-kit 0.37.0; dev artifacts 0.72.0-dev.1 / 0.37.0.dev1 with App A; 0.72.1: a suffix unit named for a screen reader, the showcase at server-kit 0.38.0 |
| [adopt-0.71](adopt-0.71.md) | ui-kit 0.71, server-kit 0.36 | App A's "Simple / Enhanced + onboarding": `RegisterForm confirmPassword={false}`; an optional last name per app (`lastNameRequired`, `AuthDeps(last_name_required=False)`); the feature level and opt-in areas on the account (`defineFeatureCatalog`, `FeatureProvider`, `useFeature`, `FeatureGate`, `FeatureLevelSetting`; `FeatureColumns`); `OnboardingChecklist` | released in 0.71.0 with server-kit 0.36.0; App A's gate green on 0.71.0-dev.2 / 0.36.0.dev1 |
| [adopt-0.70](adopt-0.70.md) | ui-kit 0.70 | AppShell's sidebar on its own (`SideNav`) and a drawer below it (`NavDrawer`, `NavDrawerButton`) for a site whose window scrolls (Staunlabor); nav entries with a query in `to`, `isActive` and `count` | released in 0.70.0; adopted by App A (0.4.83), App C (v0.5.5) and Staunlabor (0.1.22) |
| [adopt-0.69](adopt-0.69.md) | ui-kit 0.69 | The gaps App A found adopting 0.68: `FileDropzone browse={false}`, `AttachButton actions` (`open(tile)`), `createAppLanguages`' `optionLabels`; a vitest setup file imports the barrel late (recharts mocks) | in progress on feat/0.69 |
| [adopt-0.68](adopt-0.68.md) | ui-kit 0.68, server-kit 0.34 | Kit round B and the chosen round-C parts of the 2026-11-30 inventory: the explainers (`/math`, frame loop, play buttons, SVG pointer), App A's general parts (CSV, date format, presentation mode, remembered params, leave guard, undo journal, what's new), the i18n bootstrap (`/i18next`), the client hooks for server-kit 0.34's routes, the account wired into the shell (name prompt, zone, language, appearance), `flagSubset`'s `inlineLimit`; 0.67.1's fixes; 0.68.1's fixes from the apps' adoption; 0.68.2's version sync from a hook | in progress on feat/0.68 |
| [adopt-0.67](adopt-0.67.md) | ui-kit 0.67, server-kit 0.33 | Kit round A of the 2026-11-30 inventory: the parts two or more apps built for themselves (session renewed ahead, `routerLink`, `apiErrorMessage`, the text-size lint rules, test helpers, `QueryState`, missing options, `SliderField`, `useSettledQuery`, the Vite helpers); the 0.66 deprecations removed | in progress on feat/0.67-round-a |
| [adopt-0.65](adopt-0.65.md) | ui-kit 0.65 | `TableHeaderCell sort` and `SortStrip`: a static table's sortable header and DataTable's phone sort row for any list (App A's budget page, dev #679) | released in 0.65.0 (0.63–0.65 as one npm release); App A (0.65.0) and Staunlabor (0.65.1) adopted; App C on a local 0.65 branch (its main on 0.61); App B paused on 0.61 |
| [adopt-0.66](adopt-0.66.md) | ui-kit 0.66 | AttachButton, TopBarNav, StatStrip, DataTable naming; every wave of the 2026-11-22 refactor audit (focus kept, Enter rules, lazy account pages, no persisted credentials); breaking: transfer "customer" removed, `persistMutations` defaults to false | in progress on feat/0.66.0 |
| [adopt-0.64](adopt-0.64.md) | ui-kit 0.64, server-kit 0.30–0.31 | The account layer's admin half: `user_admin_router`'s routes on `client.api`, their hooks, and the overview, test mail, log and roster sections (`accountRoster`'s words); 0.30's admin codes in `AccountErrorCode`; the invitations, deletion and passkey sections' follow-ups; the sign-in page's notice after a deletion request; `privatePaths`, `accountRouteElements`, `accountPage`, `useAccountStorageLines`, `useFailureBeside`; `onCode` optional; the review page `AccountTranslationReview`; the feedback pages `AccountFeedbackPage`, `AccountPublicFeedbackPage`, `useAccountFeedbackSubmit`; the opt-in teams `AccountTeamsSection`, `AccountTeamsPage` (`accountTeams`' words) | released in 0.65.0 (0.63–0.65 as one npm release); App A (0.65.0) and Staunlabor (0.65.1) adopted; App C on a local 0.65 branch (its main on 0.61); App B paused on 0.61 |
| [adopt-0.63](adopt-0.63.md) | ui-kit 0.63, server-kit 0.29 | The account layer's frontend half, `@eifi1/ui-kit/accounts`: the session (`createAccountsClient`, `accountStorageEntries`, the privacy page's sign-in line), `client.api`, the TanStack hooks, `accountRoutes`, the settings sections, `describeAccountFailure` and 0.29's fourteen codes; external links that count for the site they name (`referrer`); the imprint's optional `credits` section; `/offline` without `idb-keyval` and the persister; `TranslationReviewPanel`'s `storage`; the transfer dialog's "customer" texts deprecated | released in 0.65.0 (0.63–0.65 as one npm release); App A (0.65.0) and Staunlabor (0.65.1) adopted; App C on a local 0.65 branch (its main on 0.61); App B paused on 0.61 |
| [adopt-0.62](adopt-0.62.md) | ui-kit 0.62, server-kit 0.27 | The shared computer: the session in page memory, a short life on the server, every sign-out revokes, the idle sign-out, no push; tables and the crash buffer in a named `Storage` (`createMemoryStorage`); a `keyFilter` set on the phone; the URL column by what it shows; a trackpad pinch zooms a chart once it is clicked; `--app-subnav-h`; the showcase on server-kit 0.26 | 0.62.0; App A (0.65.0) and Staunlabor (0.65.1) adopted; App C on a local 0.65 branch (its main on 0.61); App B paused on 0.61 |

Before 0.5 the apps moved off the old `@hb/ui` submodule onto the npm package:
[MIGRATING.md at 525612e4](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/MIGRATING.md).

## Audits and plans

Dated, and kept as written; each opens with its own status.

| Document | What it is |
|---|---|
| [refactor-plan-2026-10.md](refactor-plan-2026-10.md) | The 2026-10 refactor plan: Wave 0 and Waves 1–5, all going into 0.34 |
| [refactor-audit-2026-10/](refactor-audit-2026-10/) | Its evidence, one file per area: bugs (`BUG`), duplication (`DUP`), modules (`MOD`), API (`API`), tests (`TST`), docs and styling (`DOC`) |
| [module-audit-2026-09-22.md](module-audit-2026-09-22.md) | The module audit of 2026-09-22: 104 findings, triaged |
| [refactor-plan-2026-08-24.md](refactor-plan-2026-08-24.md) | The first audit the package had (as `@hb/ui`): 14 findings, all executed |
