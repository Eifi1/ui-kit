# Adopting `@eifi1/ui-kit` 0.66

ui-kit 0.66 is two things at once: the round Marcel scoped on 2026-11-16 and 2026-11-20 (AttachButton,
TopBarNav, StatStrip, the DataTable's name, the transfer dialog's "customer" removal, the screenshot that
honours the scroll), and every wave of the refactor audit of 2026-11-22 ("Alles in 0.66"). The audit
found no live defect; most of what it fixed is the keyboard focus falling to `<body>`.

**0.66.1** fixes one regression of 0.66.0; no change needed. FieldSuggestion's Clear on an
`InlineEntityCombobox` (keksdose's category and account pickers) left the old label showing, and the blur
chose it again, so Clear did not clear. Take 0.66.1 rather than 0.66.0 (keksdose's full check found it).

**0.66.2** extends DataTable `headGroups` (keksdose #536, Marcel: "Last 7 days, always"): a path with no
rows is also drawn BETWEEN booked days, when a later path has rows. Paths after the last one with rows are
still not drawn. Nothing changes for a list of head days only.

**0.66.3** makes the phone's number pad (AmountInput, NumberInput) behave like a keyboard, fixes the phone
screenshot, and adds `TopBarSignIn`; only Kurvenschmiede has something to change (its sign-in button).
keksdose live #541: the pad covered the DialogFrame that held the field — field, label and actions. Now the
pad publishes its height as `--kit-numpad-inset` on `<html>` while it is open. `Modal`/`DialogFrame`,
`FullBleedDialog` and the phone `FloatingPanel` sheet end above it, the page gets that much room under its
last row, and the focused field is scrolled into what is left. keksdose live #544: leaving the app with the pad
open and coming back showed the system keyboard over it. Now the pad is put away when the page is hidden: the
field blurs, which commits what was typed (leaving the window already did) and closes the pad, so nothing is
focused on return. A page whose own inner scroller ends under the pad pads that scroller by
`var(--kit-numpad-inset, 0px)` itself (`undeclaredCssVariables` accepts it in that form, as it does
`--app-nav-h`); no app is known to have one. And the in-app screenshot on a phone
shows the screen again when the page is scrolled down (keksdose live #540/#546/#547): it came back blank, the
bottom nav alone, a regression of 0.65.2's scroll fix (the kit's `#root` is one screen high and the page
overflows it; the crop measured `#root` alone). The screenshot is also painted on the page's colour: `#root`
paints no background, so the strips between the cards were transparent in the file. New, for the top bar's
`signIn` slot: **`TopBarSignIn`** (`href` or `onClick`, `label`) shows its words where they fit and the
sign-in icon, named by them, where they do not. Kurvenschmiede in Hungarian at 360 px and Extra large: a text
"Bejelentkezés" reached 385 px and every page scrolled sideways. The room is measured, as TopBarNav's is, so
"Sign in" keeps its words where "Bejelentkezés" cannot.

**From 0.65.1.** Restart the Vite dev server after the bump (`vite --force` if a change still does not show).

**Legal wording: Privacy Policy (fr only).** Two French strings on the privacy page gained a no-break space
before ":" (DOC-5). Move the page's `updated` date in the French text.

## Must change (breaking)

- **`TransferUnavailable` loses `"customer"`, and `TransferOwnershipLabels.customer` is gone** (deprecated in
  0.65). No app passes them (searched in keksdose, Kurvenschmiede and Staunlabor).
- **`AccountsClient` / `createAccountsClient` default the user type to `AccountMe`** (was `AccountUser`,
  API-5(d)), the type `/auth/me` answers with. Type-only. Code that reads the user gains fields; code that
  typed it as `AccountUser` on purpose writes `createAccountsClient<AccountUser>(…)`. Staunlabor
  (`shared/api/accounts.ts`) takes the new default without an edit unless its typecheck says otherwise.
- **`createQueryPersistence`'s `persistMutations` now defaults to `false`** (FLW-3). Pass `true` to keep
  paused writes across a reload. The credential hooks never persist, whatever the setting, and the scrub list
  gains `password`, `current_password`, `new_password`. Kurvenschmiede already passes `false`; Staunlabor
  persists nothing; keksdose does not call `createQueryPersistence` (its own `PersistQueryClientProvider`
  options), so nothing changes there; its mutations never pause (`offlineFirst`, no retry), offline writes go
  through its Dexie outbox, and it sets `shouldDehydrateMutation: () => false` as hardening (checked
  2026-11-22).

## Deprecated (removed in 0.67)

- `SortStrip`'s `onPick` → `onChange`.
- `useAdminActions` → `useAdminActionLog`.
- Never read by any app: `ConsentAgainNotice` (+ props, labels, the `consentAgain` namespace),
  `releaseThisDevicePush` (→ `dropPushSubscription`), `FEEDBACK_SWIPE_ACTIONS`,
  `TRANSLATION_REVIEW_SWIPE_ACTIONS`, and `focusIsLost` / `focusFirst` / `returnFocus` / `FocusReturn` /
  `isQuietFocus` off the barrel.

## New

- **`AttachButton`** — one way in for attachments (Camera · Photos · Files, + Screenshot in feedback): a
  sheet on a phone, a menu at the button on a desktop, the picker directly when one source applies,
  `layout="inline"` tiles for `FileDropzone`'s `renderBody` (`attachDropzoneProps(options)` gives the zone
  the same screening). Words: namespace `attach`.
- **`FeedbackAttachmentField picker="sheet"`** and `sources`, also on `FeedbackDialog`. Opt-in in 0.66; the
  default in 0.67.
- **`TopBarNav`** in TopBar's (and PublicHeader's) new **`nav`** slot: plain page links after the brand, the
  active one (`aria-current`, by path prefix or your `isActive`) in brand colour with an underline; when the
  links do not fit beside the actions, all of them move into a menu. `renderLink` takes NavPills' link props.
  Words: namespace `topBarNav`.
- **`StatStrip`** — a quiet row of three to six `StatTile`s between hairlines.
- **`TopBarSignIn`** (0.66.3) — the signed-out "Sign in" for `TopBarActions`' `signIn` slot: its words where
  they fit, the sign-in icon with the words as its name and tooltip where they do not (measured; a nav folds
  first). `href` (a link through the provider's router link, or `renderLink`) or `onClick`.
- **DataTable `headGroups`** — groups drawn with no rows at the head of the list: the days between the newest
  booked one and today, each day band with its `action` "+" (keksdose live #536); from 0.66.2 also the days
  between booked ones. Paths through `groupBy`'s
  levels (`[period, day]`), from today back to the newest booked day, which has rows and anchors the rest: they go
  before it, inside its period (a new month gets its own band), so an "Upcoming" block above stays above. Unlike a
  level's `keys`, drawn on the second level, under `virtualize` and with `loadMore.hasMore`; not under a column
  filter or `keyFilter` (pass none while your own search is on). Under `virtualize` the band stands alone; pass
  `empty: () => null` for the same everywhere. On a phone, at `mobileGroupBy`'s level.
- **`PageContents variant="bar"`** — the page's sections as one row held under the header at every width
  (Staunlabor's exhibit pages): the current one underlined in brand colour (`aria-current="location"`), the row
  scrolling sideways on a phone with that entry kept in its middle. A click scrolls to the section and focuses
  its heading without a history entry (Back leaves the page; the `href` stays for a new tab). It sticks at
  `top-0`: under a TopBar pass `className="top-14"`; give the targets `PAGE_CONTENTS_BAR_TARGET`
  (`scroll-mt-32`). Rail and disclosure are unchanged.
- **DataTable `aria-label`, `aria-labelledby`, `caption`** (`hideCaption` keeps it for screen readers only) —
  name the table and its phone list.
- **`AccountFeedbackPage onCaptureScreenshot={null}`** hides the capture button.
- **`/offline`, `/sync`: `randomUuid`, `uuid5Sync`** (no `crypto.subtle`, so plain http works).
  **`/dates`: `monthStartOf`, `addMonthsIso`, `monthsBetweenIso`, `weekStartOf`, `daysBetweenIso`,
  `isoWeekNumber`** — ISO-day arithmetic from a given day.
- **`isFeedbackBulkPatch(variables)`** (/feedback) — for the bulk-edit guard below.
- **ESLint rule `@eifi1/ui-kit/pending-not-disabled`** (opt-in): flags a button whose own click turns it
  natively `disabled`.

## Fixed (no change needed)

- The focus stays where the user was: the pressed Save / confirm / reauth / capture button while its request
  runs; FieldSuggestion's Clear; a pick in the typed comboboxes' phone sheet; a DataTable row whose inline
  editor closes itself; a grouped table after an insertion; a zoomed chart's Reset and last Back; a field
  whose lock arrives or lifts.
- Enter: the passkey fields and the tour ignore an IME's confirming Enter; FeedbackDialog, the inbox note and
  the chat send only on the kit's submit chord (not Ctrl+Shift+Enter).
- The signed-out account pages load lazily: −23 kB gzip on a public site's first load, no edit.
- `/accounts`: each mutation reports through its own call (a second "Send reset" no longer swallows the
  first's toast); the wire types are checked against server-kit 0.32.
- A focused Button, IconButton or Chip keeps the focus when its `disabledReason` or write lock arrives or
  lifts, and so does a field locked only by its own `disabledReason` (found in real Chromium).
- A HoverMenu (TopBarNav's menu, the top bar's menus) opened by a tap on a phone stays open: it closed
  ~140 ms after the tap.
- The screenshot crops to the screen's width on a phone whose layout viewport is wider.
- The npm README lost a stale second copy of 426 lines.
- 0.66.3: the phone's number pad no longer covers the field it types into, nor the dialog that holds it
  (keksdose live #541), and no system keyboard comes up over it after the app returns from the background
  (live #544). See the 0.66.3 paragraph at the top.
- 0.66.3: a phone screenshot of a page scrolled down shows the screen, not a blank page with the bottom nav
  (keksdose live #540/#546/#547), and every screenshot is painted on the page's colour, not transparency.
- 0.66.4: `TopBarSignIn` without room shows a person in a circle, not an arrow into a door. No icon is universal
  for "sign in"; a person is what a header's account spot commonly shows, and what the spot shows once signed in.
- 0.66.4: an external `TextLink` draws no space after its ↗ mark, so the punctuation that follows sits close
  ("anyplot.ai ↗." instead of "anyplot.ai ↗ ."; Staunlabor's imprint). The name is unchanged.
- The privacy page's `standardEntries.recentData(1)` says one hour in the singular (en, de, fr, it, es: it
  said "1 hours"). No app passes 1 (Kurvenschmiede passes 24), so no page's text changes and no `updated`
  date moves.

## What an app does

**keksdose:**
- Feedback page's `update` (contract §13.6): `mutationKey: ["feedback", "update"]`; refetch in `onSettled`
  only when `queryClient.isMutating({ mutationKey }) <= 1`; no error toast when `isFeedbackBulkPatch(patch)`.
- `budget-sort-bar.tsx:31`: `onPick` → `onChange`.
- Optional: `attach-receipt-button.tsx` → `<AttachButton multiple maxFiles={MAX_SCAN_PAGES} … />`;
  `invoice-upload.tsx` → `FileDropzone {...attachDropzoneProps(o)}` with `<AttachButton {...o} layout="inline" />`
  in `renderBody`; `support-attachments.tsx` → `picker="sheet" sources={["photos", "files"]}`.
- Optional: `aria-labelledby={headingId}` on DataTable instead of the labelled-section wrappers.
- Optional: drop `shared/lib/uuid.ts`, `shared/ledger/dates.ts`, `register-periods.ts`'s week helpers for the
  kit's.
- Load the kit catalogues lazily (MOD-2: −56 kB gzip on the entry chunk): `loadUiKitLabels` /
  `peekUiKitLabels`, as Kurvenschmiede and Staunlabor do (5 files).
- Tests the kit now holds (FS-7): delete `data-table-sort.test.ts`, `date-picker-step.test.tsx`,
  `swipeable-row.test.tsx`, `calculator.test.tsx`, `mini-calendar.test.tsx`, `modal.test.tsx`,
  `dropdown.test.tsx`, `multi-select.test.tsx` and `number-input.test.tsx` from
  `frontend/src/shared/components/__tests__/`.
- #536 (the last 7 days, always; 0.66.2): `headGroups={unfiltered && !search ? [...lastSevenDays(todayIso),
  ...(olderBooked ? [olderBooked] : [])].map((d) => [periodKeyOf(d, unit, todayIso), d]) : undefined}` on the
  register's DataTable, with the day level's `empty: () => null`. `lastSevenDays` is today and the six days
  before. `olderBooked` is the newest LOADED booked day older than them: it lets the kit draw the days between,
  since the rows reach past them. Without it (not loaded yet), the days after the last booked one in the week
  wait for the next load.
- Persistence: nothing (see "Must change"); `shouldDehydrateMutation: () => false` is in (keksdose FS-13,
  2026-11-23).

**Kurvenschmiede:**
- The same feedback `update` guard as keksdose.
- 0.66.3: `signIn={<TopBarSignIn href="/login" label={t("auth.sign_in")} />}` in `app/top-bar.tsx` instead of
  the `Button` — in hu at 360 px Extra large the bar no longer pushes every page sideways.
- Open from 2026-10-30: `toFixed` prints "." in de/fr (shortcut-dialog.tsx:679, :832, :1009).

**Staunlabor:**
- `TopBar nav={<TopBarNav items={…} renderLink={…} />}` (or PublicHeader `nav`), and `StatStrip` on the
  front page — the stopgap link row goes.
- Feedback pages: install `modern-screenshot`, or pass `onCaptureScreenshot={null}` (the capture button always
  failed without it).
- Optional: `weekly.ts` helpers → `daysBetweenIso` / `addDaysIso` / `weekStartOf`.
- `exhibit-nav.tsx` (feat/exhibit-nav) → `<PageContents variant="bar" items={parts} activeId={useScrollSpy(ids, { line: 0.2 })}
  labels={{ title: t("experiments.frame.parts") }} className="top-14 -mx-3 px-3 md:-mx-6 md:px-6" />`, and
  `PART_TARGET` → `PAGE_CONTENTS_BAR_TARGET`.

**Words to read natively:** es, hu, zh for `attach` (zh "附加" least sure) and `topBarNav` ("Pages", "Menu").
