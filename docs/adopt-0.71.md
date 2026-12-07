# Adopting `@eifi1/ui-kit` 0.71 and `eifi1-server-kit` 0.36

ui-kit 0.71 and server-kit 0.36 carry keksdose's round "Simple / Enhanced + onboarding" (Marcel, 2026-12-06: all
four parts into the kits): a sign-up with one password field, an optional last name per app, how much of an app
shows (a feature level and opt-in areas on the account), and a getting-started checklist. Every part is opt-in: an
app that changes nothing looks and behaves as on 0.70 and 0.35.1.

## Must change (breaking)

Nothing is removed or renamed.

**Must change:** only an app that builds its own full `UiKitLabels` (or an `AppLanguages` by hand whose
`kitLabels(code)` returns one) adds the two new namespaces, `featureLevel` and `onboarding` (below); and an app that
writes an `AccountsClient` by hand (a test double in place of `createAccountsClient`) adds `lastNameRequired: true`.
None of the four apps does either; the catalogues the kit ships have the namespaces.

## New

### One password field at sign-up (keksdose)

`RegisterForm confirmPassword={false}` leaves "Repeat password" out; the password field's reveal toggle is the check.
Default `true`. Weigh it: a password mistyped at sign-up is found at the next sign-in and costs a reset mail — and,
under an app's end-to-end encryption, what was stored under the old one. `accountRoutes({ confirmPassword: false })`
for the kit's sign-up page.

`languageField={null}` already drew no language field (pinned by a test now): with `locale` bound to the header's
language switch, the form sends that language.

### An optional last name, per app (keksdose)

Both sides say the same, or the form and the server disagree:

- **server-kit:** `AuthDeps(last_name_required=False)`. The sign-up and `PATCH /auth/me` take `last_name: ""`
  (the bodies are derived with the knob set, as `offered_locales`); `name_incomplete` asks only for a first name, so
  the name prompt does not come back after every sign-in. The ANSWER models must say the same themselves — the app's
  `me_model` (and the `user` of its own `token_model`), and `UserAdminDeps.row_model` — with `last_name_required:
  ClassVar[bool] = False` in its subclass; the router refuses a disagreeing one when it is built, and refuses any
  `False` while `AuthDeps` keeps `True`.
- **Feedback, on its own knob:** `FeedbackDeps(last_name_required=False)` makes the name others see on a report
  (`first_name_of`) the first name alone when the last is empty; it defaults to `True`, where an empty last name
  shows no name. Keep it `True` while the app has accounts migrated from one display name (keksdose's migration 0114
  moved the old `display_name` whole into `first_name`): with `False`, others would see that whole old name. Settle
  those accounts first (keksdose has `legacy_display_name`), or leave the feedback knob alone. With
  `AuthDeps(last_name_required=False)` those accounts are no longer asked to complete their name; an app that wants
  them asked overrides `name_incomplete` in its `UserResponse` subclass.
- **ui-kit:** `lastNameRequired={false}` on `RegisterForm`, `CompleteNameDialog` and `ProfileSetting` — the field
  reads "Last name (optional)", may be left empty or cleared, and Save waits for the first name alone ("Enter a first
  name."). With the kit's account client, `createAccountsClient({ lastNameRequired: false })` carries it to the
  sign-up page, `AccountProfileSection` and `AccountCompleteNamePrompt`.

New optional label keys: `register.lastNameOptional`, `completeName.lastNameOptional`,
`accountSettings.profile.lastNameOptional` and `.firstNameRequired`, in every catalogue.

### The feature level and opt-in areas (keksdose's "Funktionsumfang")

How much of an app shows: a closed catalogue of its features, each needing a **level** (ordered, `simple` before
`enhanced`) and, for an opt-in part of the app, an **area** (keksdose's shopping, assets, tax). An area that is on
shows at every level; its features' levels still decide how deep. **What holds data never disappears**: `usedWhen`
turns a feature on whatever the settings say.

```ts
export const FEATURES = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping", "assets", "tax"],
  defaultLevel: "simple",
  features: {
    "nav.rules": { level: "enhanced" },
    "nav.prices": { level: "simple", area: "shopping" },
    "reports.tab.investments": { level: "enhanced", area: "assets" },
  },
});
export const useAppFeature: (id: FeatureIdOf<typeof FEATURES>, usedWhen?: boolean) => boolean = useFeature;
```

An entry may carry the app's own fields (keksdose's `screen`, `labelKey`): `{ level: "enhanced", screen: "rules" }`
is accepted written inline too, and the fields keep their types on the result (`FeatureEntryOf<typeof FEATURES>`).

- `<FeatureProvider catalog level={me.feature_level} areas={me.feature_areas} onChange={(patch) => updateMe(patch)}>`:
  `null` is "never chosen", read as the catalogue's defaults for a new account. A choice is in force at once, written
  with `onChange` (`PATCH /auth/me {feature_level}` or `{feature_areas}`) and taken back if the write fails; the
  account moving (the answer, another tab) wins over it. `AccountFeatureProvider` (`/accounts`) does this on the kit's
  account client. An app whose demo may not write its account keeps the demo's choice in a store of the page and
  hands the provider that store's `level`, `areas` and `onChange` (keksdose: a demo starts Enhanced with every area).
  **Signed out** there is no one whose choice it is: the provider reads `level` and `areas` left out (or `null`) as
  the catalogue's defaults, as for a new account, and so does `AccountFeatureProvider` signed out. An app that shows
  everything signed out (public pages, tests without a user) passes its top level and every area itself, as keksdose
  does.
- `useFeature(id, usedWhen?)`, `<FeatureGate id usedWhen fallback>`: whether a feature shows. Without a provider
  everything shows. An id the catalogue does not list throws in development.
- `useFeatureSettings()`: `{ level, areas, setLevel, setAreas, setArea, pending, catalog }` — for a hidden page's
  "Turn on" button. It throws without a provider (as `FeatureLevelSetting` does, which reads it), where `useFeature`
  shows everything: **the app's test wrapper renders its provider**, or a test with a plain `render()` of such a
  component fails. `useOptionalFeatureSettings()` is the same read without the throw, `null` without a provider: for
  a part that also renders on its own (keksdose's tour launcher).
- `FeatureLevelSetting`: the "Feature set" card, a card per level and one per area to tick, with the app's words
  (`levels`, `areas`); its `children` go inside the card under the choices (keksdose's "What Simple leaves out",
  built from the catalogue). New namespace `featureLevel`.
- Pure: `featureOn`, `resolveFeatureSettings`, `levelReaches`. Their module imports nothing (no React, no client):
  a lazily loaded chunk (keksdose's tour registry) takes the answer as data, `featureShown = (id) =>
  featureOn(FEATURES, id, { level, areas })` computed where `useFeatureSettings()` is read, rather than importing a
  hook module that drags the app's API graph into the chunk (keksdose, 2026-12-06).

**server-kit 0.36:** the `FeatureColumns` mixin on the user model (`eifi1_server_kit.auth.sql`; `feature_level`
String(16), `feature_areas` JSON, both nullable — the app's migration adds them, and may set existing accounts
explicitly, as keksdose sets its accounts to `enhanced` with all three areas), and
`AuthDeps(feature_levels=("simple", "enhanced"), feature_areas=("shopping", "assets", "tax"))`: `/auth/me` answers
both (`null` on an app without the columns), `PATCH /auth/me` takes them and refuses an unknown level or area, a
duplicate area or `null` with a 422; the areas are stored in the app's order. An app without the knobs refuses both
fields. A demo account may write them (its language, appearance and zone stay unwritten): a demo that could not
would never see Enhanced. The user roster (`AdminUserRowBase`) answers the two fields too, `null` where unset.

### `OnboardingChecklist` (keksdose)

"Getting started": the first steps, each `done` from the app's data (never a box ticked by hand), the next open one
as the call to action — a path (a router link) or a function — "2 of 3 done", and the app's optional next things in
`extras`. Gone once every step is done (`hideWhenDone`), or once "Hide" is pressed: kept on this device under
`dismissStorageKey` (put the account's id in it for one card per account and device; list the key on the privacy
page), back after "Reset this device's settings". New namespace `onboarding`.

## Fixed (no change needed)

- The sidebar's flyout is reachable by keyboard (Kurvenschmiede's 0.70 shots; in every release before): a group's
  pages sat in a panel portalled to the end of the page, so Tab never reached them, and the entry said
  `aria-haspopup="menu"` with no key going in. Now the menu-button pattern: on the entry, ArrowDown or the arrow
  towards the panel (Right; Left right to left) opens it on its first page; ArrowUp/ArrowDown, Home/End move;
  Escape or the arrow back returns to the entry; Tab goes on to the next entry. Enter on the entry still opens the
  group's own page, and the entry says `aria-expanded`.

## Per app

- **keksdose:** `confirmPassword={false}` and `languageField={null}` on its `RegisterForm`;
  `lastNameRequired={false}` there, on `CompleteNameDialog` and `ProfileSetting`, with
  `AuthDeps(last_name_required=False)` and `last_name_required = False` on its `UserResponse` subclass (and its
  roster row); `FeedbackDeps(last_name_required=False)` too (Marcel, 2026-12-06: the accounts of migration 0114 are a handful, nearly all his, so they need no settling first); its `shared/features/feature-catalog.ts` as a `defineFeatureCatalog`, its
  `useFeature` / `useFeatureSettings` / `FeatureGate` the kit's, the device store's level moved to the account
  (`FeatureColumns`, a migration setting existing accounts to `enhanced` and all three areas,
  `AuthDeps(feature_levels=…, feature_areas=…)`); its `setup-checklist.tsx` on `OnboardingChecklist`.
- **Kurvenschmiede, Staunlabor, kastlan:** nothing to change.
