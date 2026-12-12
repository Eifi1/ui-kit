# Local-first — harmonisation plan

**§1 (round 0.45) settled 2026-10-19** (Marcel, after the App B and App A reviews in
audits/round-046/reviews.md; §1.8–§1.9). Phases 1 and 2 are built for ui-kit 0.45 / server-kit 0.15;
phases 3 and 4 follow in round 0.46. **§2 (round 0.46) settled 2026-10-19** (Marcel, "As reviewed", after the
App B and App A reviews in audits/round-047/reviews.md; §2.9): the sync engine (P3) and all five offline
scopes (P4), for ui-kit 0.46 / server-kit 0.16.

## Status

The body says what the build does; each round's reviews are folded into its sections
(§1.9 and §2.9 say where each answer went), and the table names the later amendments.

| § | Section | Shipped in | Amended by |
|---|---|---|---|
| 1 | App B local-first like App A; App C stays online-only; what the kits lift | **SETTLED (round 0.45)**: P1+P2 in ui-kit 0.45 / server-kit 0.15 | §1.8–§1.9 (the reviews); ui-kit 0.46 (App B K1–K4, §1.6); ui-kit 0.52 (`clear()` reaches every tab, §1.6, D15); ui-kit 0.61, 0.62 (D6: the shared computer's session in page memory, its short life, the idle sign-out, no push; §1.6) |
| 2 | The sync engine in ui-kit (App B the user); `SyncScope`/`EntityRule` in server-kit; App B's meetings, meters, maintenance and contacts scopes | **SETTLED (round 0.46)**: P3+P4 in ui-kit 0.46 / server-kit 0.16 | §2.9 (the reviews); ui-kit 0.52 (D15, §2.3: one engine per database across tabs) |

## 1. App B becomes local-first — SETTLED (round 0.45)

**Settled 2026-10-19** (Marcel, after the App B and App A reviews in
audits/round-046/reviews.md; §1.9 records where each answer went, and the reviews' corrections
are folded into §1.2, §1.3 and §1.5–§1.7). **Phases 1 and 2** (§1.7: the persisted offline cache
with its scrub list, and the shared sync protocol) are built for **ui-kit 0.45 / server-kit 0.15**.
Phases 3 and 4 are §2, built for ui-kit 0.46 / server-kit 0.16. Drafted at App A `feat/feedback-loop-80-424-434` deaf428d, App B
`feat/kit-0.44` 6c2a0c4, App C `main` b54c16e, ui-kit `feat/0.45.0`, server-kit `feat/0.15.0`; the
reviews' corrections re-checked at the same App A and App B commits.

Marcel, 2026-10-19:
- "App B becomes local-first like App A."
- "App C stays online-only (its sync indicator shows only its honest states: offline, saving)."
- "App A is canon for local-first."

It follows top-bar §2.6, which says: "Making more of App B, or any of App C, work offline is a
round of its own, later". The inputs are the round-043 top-bar audits of App B and
App C (§7 of each).

**A correction to the brief.** App A does **not** replay its writes with versions or
`If-Match`.
- Nothing in App A or App B sends or checks `If-Match`, an ETag, a 412 or a 428 (grep over both repos).
- Both apps' `/sync` decide concurrency **whole row, last write wins**, with tombstones for deletes.
- `If-Match` with a `version` per row is **App C's** online contract (App C's
  migration that puts a version on every shared row). App C stays online-only, so
  nothing here builds on it.

### 1.1 Where each one stands

| | App A | App B | App C |
|---|---|---|---|
| **Offline reads** | everything: the persisted query cache, plus the Dexie mirror of 11 entities | handovers only: a Dexie copy per account and company; every other page is online, with an in-memory query cache | none, by design |
| **Offline writes** | everything synced: outbox → `POST /sync` | handover scope only (protocols, rooms, defects, photo captions, meter readings) | none |
| **Concurrency** | upserts: whole-row LWW on `updated_at` (client-stamped when queued, server-now on REST); deletes tombstone **unconditionally** | whole-row LWW, **the last to arrive** wins (no `updated_at` on the wire; the server stamps it) | `version` + `If-Match`, 409/428, online |
| **Sync protocol** | `knowledge` per household, paged pull, `refusals: true` | `knowledge` database-wide, scope `"handover"`, `SyncRefusal` | — |
| **Indicator** | `SyncStatusIndicator`, always shown, 7 states | the floating pill + `HandoverSyncBanner` (top-bar §6.10: into the bar, `hideWhenIdle`, words for handovers) | `SyncStatusIndicator storage="none" hideWhenIdle` |
| **Service worker** | a custom service worker, `registerType: "prompt"`, push, share target | Workbox `autoUpdate`, shell only | none |
| **At rest on the device** | plaintext (decided); E2EE on the wire for 3 entities | plaintext | session and conveniences only |

### 1.2 App A's mechanism, as it is (canon)

**Persisted query cache** (the query client)
- It persists TanStack Query through `createAsyncStoragePersister` on `idb-keyval`, under the key
  `"<app>-query-cache"` with `throttleTime` 1000.
- `maxAge` is 24 h (`PERSIST_MAX_AGE`), and `gcTime` matches it. The `buster` is the app
  version, so a deploy drops the cache.
- `networkMode: "offlineFirst"` applies to queries and mutations.
  - App A uses no `onlineManager` or `resumePausedMutations`.
  - **A TanStack mutation is not the outbox.**
- Everything persists except a deny-list:
  - roots: reports, scan blobs, admin, translations, dev switch;
  - the key `accounts.fxContext`;
  - any key whose second segment is `"admin"`.
- Only plain JSON is persisted (`isCacheSafe`). The guard runs on write
  (`shouldDehydrateQuery`) and again on restore (`sanitizePersistedCache`). The options are
  mounted with `PersistQueryClientProvider`.
- The key is the same for every user. `clearPersistedQueryCache()` runs on every `auth.clear()`.
- Reads go through `readLocalFirst`.
  - It tries the server first and falls back to the mirror only on a network error (`isOfflineError`).
  - It waits 300 ms on a cold start.
  - A sealed household always reads locally.

**Mirror and outbox**
- One Dexie database, `"<app>-mirror"`. It holds the 11 `SYNC_ENTITIES`,
  `outbox "++seq, entity, id"`, `meta` and `fx_rates`. Its schema versions run v1–v6.
- An outbox row is `{seq, entity, id, op: "upsert"|"delete", data: whole row, ts}`. It
  carries no patches, versions or idempotency keys: the client's UUID is final and makes a re-push
  harmless. There are no temporary ids.
- The writes:
  - `writeLocalFirst` tries REST first and queues only on a network error.
    A sealed household always queues.
  - The other writers are `createLocalFirst`, `writeManyLocalFirst` and `mergeRow`.
  - `enqueueChange`/`enqueueUpserts`/`enqueueChanges` apply a change
    to the mirror and the outbox in one transaction.
  - `refuseIfLocked` stops a phantom save while the budget is locked.
- The round (the sync client):
  - It drains the outbox in `seq` order. A held earlier write holds every later write for the
    same row.
  - It deletes only the pushed `seq`s, inside the pull's transaction.
  - The cursor `last_knowledge` moves only after a complete paged pull, with a rewind
    guard.
  - Only one round runs at a time.
- The worker runs a round on mount, on `online` and every 30 s, plus
  `kickSync()` after each write. It has no backoff.
- A queued write is stamped `new Date().toISOString()` (in about 15
  places). `stampAfter()`, which keeps it 1 ms past the previous value, is used
  only by re-seal and the payee restate.
- **Most online writes carry the server's clock** (review correction). `writeLocalFirst` tries REST
  first, and REST, import and job writes are stamped server-now by the
  `before_flush` hook unless `updated_at` was set. A row pushed
  with no `updated_at` also falls back to server-now. So "the client's stamp"
  holds for queued (offline or sealed) upserts only.

**Conflicts and refusals**
- The server merges **upserts** whole-row LWW and keeps its copy only when strictly newer.
  A losing write comes back as the server's row in the same
  round. A tombstone is stamped `utcnow()` and moves `updated_at` forward so an older
  upsert cannot revive it.
- **Deletes are not LWW** (review correction). A pushed `delete` tombstones a live row
  unconditionally, with no `updated_at` comparison, so an older offline
  delete beats a newer edit.
- Two devices that create the same unique tuple get the rows merged. The duplicate gets a tombstone,
  and references are remapped in the push (`_UNIQUE_KEYS`, `_apply_remaps`).
- **There is no conflict dialog and no merge UI.**
- **Per-row server rejections** exist beside the refusals: coercion drops, category scope, revival
  rules and the trade reversal echo a repair row; a push onto
  another tenant's id is dropped silently.
- With `refusals: true`, the server answers `refused: SyncRefusal`,
  **one** refusal for the **whole** push:
  - `billing_read_only` holds the queue for a plan (meta `held_for_plan`) and shows it as
    `waitingForPlan`.
  - `releaseHeldChanges()` sends the held queue after payment.
  - `discardWaitingChanges()` drops it and rewinds the cursor.
  - `read_only`/`demo_read_only` keep the changes and show "refused". Any other code counts as
    blocked, and stays blocked: a new code in `refused` would block App A's queue.
- A legacy 409 `tenant_key_missing` counts the whole queue as blocked. Any other HTTP
  answer is `error`, and no answer at all is `offline`.
- **Sign-out with work queued.** When `pending + blocked > 0`, a dialog offers "sync now", "log out
  anyway" and, only while `waitingForPlan > 0`, "discard waiting changes" (the
  account menu). "Log out anyway" **destroys** the queued writes
  (below), which is why the dialog exists.

**The indicator**
- It reads zustand `useSyncStatus`, whose fields are `phase`, `online`, `pendingWrites`,
  `blockedWrites`, `waitingForPlan`, `sealed` and `lastSyncedAt`.
  - `lastSyncedAt` lives in memory only, so it is lost on a reload.
  - `runSync` writes the store, as do the worker's `online`/`offline`
    listeners.
- On screen it is the kit's `SyncStatusIndicator`, with
  `onSync` = a round plus `invalidateQueries()`.

**Service worker** (the Vite config and the custom service worker)
- It uses `injectManifest` and `registerType: "prompt"`. The precache has a 4 MiB limit and leaves
  out pdf.js.
- The service worker handles:
  - `precacheAndRoute` and a navigation fallback;
  - the share target;
  - `clientsClaim`, with `skipWaiting` only on `SKIP_WAITING`;
  - `push` and `notificationclick`.
- It caches no API calls.
- The update shows as a toast with "Reload".

**Privacy**
- The mirror, the outbox and the persisted cache are **plaintext at rest**. This is decided in its
  record-crypto module: encryption happens at the wire, because writes have one choke
  point and reads have many.
- Three entities are E2EE on `/sync`. Unlocked keys sit in `"<app>-keys"`
  with a 12 h TTL, bound to the user.
- Sign-out locks the keys, clears the persisted cache and wipes
  the mirror **and the outbox, on purpose** (its comment: "The OUTBOX goes too, and that is a
  decision").
  - A 401 keeps the mirror and the outbox (`wipeMirror: false`), but still clears the persisted cache
    and locks the keys.
  - Signing in as another user wipes everything first (`mirror_user_id`, `forgetPreviousAccount`).
  - **A budget switch wipes the mirror and the outbox** (`onActiveBudgetChanged` →
    `clearMirrorForBudgetSwitch`). It waits out a round in flight
    but does not push the queue first. App A treats the loss of queued, held or blocked writes on a
    switch as its own defect and fixes it in place (push first, or hold the switch while anything is
    queued). **The kit does not copy it.**
  - The stale-round guard has two layers: `bumpSessionEpoch()` within a tab
    and `MIRROR_GENERATION` across tabs (`mirrorMoved`),
    so a round in flight cannot write into a wiped mirror.
  - The tenant comes from the server's active budget, not from the request.
  - The persister keeps paused mutations on restore.
  - The SW caches no `/api`, but answers `/local-api/*` from an open window.
- **One database for every user**, and no "shared computer" switch.

**Server**
- `POST /sync` is in the sync router. `_refusal` builds the refusals,
  and without `refusals` the legacy 409/403/402 apply.
- The schemas:
  - `SyncChange`;
  - `SyncPageCursor`;
  - `SyncRequest`;
  - `SyncResponse`.
- The counter is `households.knowledge` per tenant.
- `SyncMixin` carries `knowledge` and a client-owned `updated_at`.
- A `before_flush` hook stamps `knowledge` under `FOR UPDATE`.
  Beside it are `tombstone`, `bulk_tombstone` and a tombstone filter.
- The paged pull is `pull_changes_page` with 2000 rows a page. The round
  itself is `run_sync`.

**Already shared.**
- ui-kit: `SyncStatusIndicator` (src/shell/sync-status-indicator.tsx) and `isTransientRefreshFailure`.
- server-kit: `SyncRefusal` (billing/schemas.py:622).

**Sizes.**
- The client's offline code is 6885 lines. Of that, the sync client is 1642, record crypto 619, the database 370 and
  the writers 238; the rest is entity readers and engines. Its crypto code adds 2162 lines.
- The server's sync code is 2526 lines, of which the sync service is 1986.

### 1.3 What App B has today

**Handover copy**
- It is one Dexie database per account and company, `<app>-handover-<user>-<company>`.
  Its comment gives the reasoning: "on a shared tablet nobody reads or sends another account's
  protocols, and signing out loses nothing: the queue waits for its owner".
- Its tables are `rows "[entity+id]"`, `outbox "++seq, [entity+id], status"`, `photos` and `meta`.
- An outbox row carries `status: pending|sending|rejected|waiting` and `reason`. Edits to
  one row merge into its last pending upsert.
- The round sends `POST /sync {scope: "handover", last_knowledge, changes}`.
  - `applyAnswer` lays the unsent changes back over the pulled rows. The cursor is
    `meta.lastKnowledge`.
  - A 422 `"Change <id>: …"` refuses **the whole request** (review correction): `SyncRefusedError`
    aborts the round. The client marks only the named
    change `rejected` and puts the rest back to `pending`, so they go in the next round:
    one round per bad change.
  - The client sends **no `updated_at`**: `SyncChange` has no such field,
    and nothing in the client sets one.
  - The copy **keeps signatures on the device**: `signature_tenant`/`signature_inspector` are fields
    of the synced protocol. Signing at move-out without
    a connection is the point of the copy.
  - A 402 or a `refused` answer marks the changes `waiting`.
  - Photos upload after their parents get a pk.
- The controller polls every 30 s, runs on `online`, and runs 800 ms after a
  change. Only one round runs at a time, and practice tours pause it. It is
  mounted in the app layout.
- The legacy `"<app>-offline"` photo outbox (its sync manager) is only
  drained now. Nothing adds to it (the only `photos.add` is the handover copy's).

**Elsewhere**
- The query client is in memory, with `staleTime` 30 s and `retry` 1. Its MutationCache sends a 402
  to the billing dialog.
- The PWA is Workbox `autoUpdate`, with the shell and locales precached and `/api` on the deny-list.

**Server sync**
- `POST /sync` is staff-only. Within the route:
  - the scope's roles are checked;
  - a demo may pull but not push;
  - the company is pinned;
  - a lapsed company's changes come back as a `SyncRefusal` while the pull still runs.
- Scopes (the sync scopes module) hold **only `HANDOVER`** (in `SCOPES`), with the
  roles `MANAGER_WRITE`.
  - It reads 16 entities.
  - Its write rules are per entity, with fixed parents and fields (`EntityRule`).
  - A finalised protocol is refused.
- The engine (the sync service):
  - Its registry is **derived from the ORM**: every `SyncMixin` model syncs, with foreign keys
    translated through `sync_uuid`.
  - It has `collect_delta` and `apply_incoming`.
  - `updated_at` is not a sync field (`_SKIP_COLUMNS`), and `TimestampMixin.updated_at` has
    `onupdate=func.now()`, so **the last to arrive wins**.
- The counter is one database-wide `knowledge_counter` row. It is
  stamped in `before_flush`.
- `SyncMixin` is already on **51 model classes** (the draft's 52
  counted `class SyncMixin` itself),
  invoices, payments, leases, units, contacts, documents, journal entries and meters among them.
  Making them syncable costs no schema work.

**Versions and ETags.** There are none. 409 is used only for business conflicts:
- a second rent invoice for a month;
- a unit's second active lease;
- an account number that exists.

**Companies and roles**
- RLS policy `tenant_isolation` on `app.current_company`, `FORCE`d.
  The `after_begin` hook sets it, and makes a demo's transaction `READ ONLY`.
- The company comes from the JWT and is checked against membership.
- Switching companies (`POST /auth/switch-company`) **mints new
  tokens**. The client clears the query cache, and the
  handover database changes by name.
- The roles are ADMIN, MANAGER, ACCOUNTANT and TENANT, held per company.
  Its roles module groups them.

**Numbers, PDFs, QR bills, plans**
- Invoice numbers are `INV-YYYY-NNNNN`.
  - The next number is `MAX+1` per year under RLS, which makes it per company.
    It is unique on `(invoice_number, company_id)`.
  - The docstring wrongly says "global UNIQUE", and two creates at once can race.
  - **A number must come from the server, and without gaps.**
- PDFs are made on the server: LaTeX through `pdflatex`.
  - QR bills use segno and reportlab.
  - The routes are `/invoices/{id}/qr-bill`, `/pdf` and `/send`.
- Plan limits on units, seats and storage answer 402 `plan_limit`. A
  lapsed company gets 402 `billing_read_only`.

**Sign-out**
- `forgetHandoverCopy` clears `rows` and `meta`. **The outbox and the photos stay for their owner.**
- The tokens, the remembered language, the appearance and the last page are cleared, and so is the
  query cache.
- Nothing on the device is encrypted. The refresh token is in localStorage.
- The server encrypts bank details, signatures and files at rest.

**Sizes.**
- The client's handover offline code is about 1020 lines (repo 422, sync 244, sync controller 113, db 97). Its
  shared offline code is about 375.
- The server's sync code is about 940 lines (scopes 401, service 373, infrastructure 99, router 63).
- App B has 33 feature folders and 42 routers.

### 1.4 App C stays online-only (confirmed)

**The online-only preset exists and App C uses it.**
- ui-kit 0.42 shipped `SyncStatusIndicator storage="none"` (src/shell/sync-status-indicator.tsx:101-108,
  :161-166; [docs/archive/adopt/adopt-0.42.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/adopt/adopt-0.42.md):109).
  - It drops `pending`, `blocked`, `waitingForPlan` and (0.55) `waitingForTab`.
  - Offline reads "Offline — changes can't be saved until you reconnect".
  - A round reads "Saving…".
- App C's `AppSyncStatus` (in its top bar) passes `storage="none"
  hideWhenIdle` with no `onSync`, fed `{ phase: useIsMutating() ? "syncing" : "idle", online:
  navigator.onLine, pending: 0 }`.
- So it shows only offline and saving. (`error` cannot occur, because App C never sets that phase.)

**Nothing to build for App C.**
- App C keeps no content on the device: no persister, no outbox, no service worker
  (its round-043 top-bar audit, §7).
- Its `If-Match` versions stay its online concurrency.

**A doc fix only.** Top-bar §2.6/§6.9 describe App C's two states; top-bar §7's `SyncStatusIndicator`
props now name `storage` (`"device"` | `"none"`, the online-only preset). App C left no answer in the
reviews; re-checked at App C b54c16e (its top bar: `storage="none" hideWhenIdle`, no
`onSync`), nothing in §1 asks anything of App C.

### 1.5 Decisions (settled)

**D1 One sync protocol, App A's; per-change rejections as a new field.**

Both apps already speak the same protocol: a `knowledge` cursor, `SyncMixin`, whole-row LWW for
upserts, tombstones and `SyncRefusal`. They differ in the details.

- App A's shapes become the shared ones: `SyncChange`, `SyncRequest` (`last_knowledge`, `changes`,
  `refusals`, `paged`/`page_cursor`), `SyncResponse` (`server_knowledge`, `changes`, `refused`,
  `page_cursor`) and `SyncPageCursor` (entity, knowledge, id). App B's `scope` is an optional field
  (App A has one scope). The models are open to subclassing, so App A keeps its extras (`fx_*`,
  `valuation_*`, `tenant_sealed`, `tenant_can_seal`) and App B its `pk`.
- **`refused` stays as it is**: one `SyncRefusal | None` for the whole push (`billing_read_only`,
  `read_only`, `demo_read_only`, …). App A's client reads it that way and blocks for good on an unknown
  code, so no per-change code goes into it.
- **Per-change refusals are a NEW field**: `rejections: list[SyncRejection]`, one
  `SyncRejection {change_id, code, detail}` per change (App B's outbox keeps a `reason` per row;
  one `detail` for many ids would not fit). Codes: `rejected` (a scope rule: a fixed
  field, a finalised protocol, an entity not writable in the scope) and `plan_limit` (App B's photos
  over the plan, today's 402 `planRefusal`). It defaults to `[]`, so App A's client
  is untouched; App A may later move its silent drops and repair echoes onto it.
- App B sends `refusals: true` and reads `rejections`. A scope-rule violation no longer aborts the
  round (`SyncRefusedError`): the other changes apply, each bad one comes back
  with its own `detail`, and the one-round-per-bad-change loop goes.
- **The old `/sync` shape stays accepted for one release** (D8 keeps old bundles alive longer): a
  request without `refusals` or `updated_at` gets App B's 422 and server-now as today. The release
  after 0.45's adoption removes it.

**D2 Merge rule: the latest edit time wins; deletes tombstone unconditionally.**

Under App B's rule an edit made offline in the morning and synced at night overwrites an office edit made
at noon; "last to arrive" is wrong as soon as a second scope exists.

- **Upserts:** whole-row LWW on the device's edit time. `SyncChange.updated_at` (optional, an
  instant with a zone) is a **wire change** for App B, which sends none today (§1.3). The server keeps
  its copy only when strictly newer and echoes the loser in the same round.
- **A future stamp is clamped** to the server's now (tablets' clocks drift; tours §10.2.3 clamps
  the same way).
- **The device clock's skew is corrected** (amendment, round 0.46, Marcel 2026-10-19; server-kit
  0.16.0). The clamp caught a FAST clock only past the server's now; a SLOW clock's edits counted as
  older than they were, so a colleague's earlier edit that arrived first silently replaced a later
  one (App B's handover tablets). Every push now carries `SyncRequest.client_now`, the device's clock
  when it SENDS the push (an instant with a zone, spelt as `updated_at`), and the server shifts
  every change's stamp of that push by `server_now - client_now` before LWW and the clamp
  (`clock_skew`, once per push; `merge_lww(…, skew=)`, `clamp_stamp(…, skew=)`). Slow and fast
  clocks are both corrected, on the assumption that the device's clock did not change between the
  edit and the push. Skew within 2 s is latency and ignored (`CLOCK_SKEW_TOLERANCE`); the
  correction is capped at 24 h either way (`MAX_CLOCK_SKEW`: a clock off by more likely changed in
  between, and the clamp still applies). **The client's duty:** send `client_now` on every
  `/sync` push, read fresh for each request, retries included. A push without it is corrected not
  at all (0.15.0's clamp alone). The server's stored `updated_at` is already corrected and is
  never shifted. Handover tablets should still set their time automatically (network time): the
  correction cannot see a clock that was changed between the edit and the push.
- **An older client** that sends no `updated_at` falls back to server-now, today's App B rule, for one
  release (D1).
- **Deletes tombstone unconditionally** (App A's correction): no
  comparison, the tombstone is stamped server-now and moves `updated_at` forward, so an older upsert
  cannot revive it. An older offline delete beats a newer edit; that is accepted.
- App B's client stamps `updated_at` on each local edit, including an edit merged into the pending
  upsert, so the latest keystroke's time wins. App B's server sets `updated_at`
  explicitly on every synced write, or `onupdate=func.now()` stamps server time again.
- App A changes nothing: its queued upserts carry the client stamp, and its REST, import and job writes
  stay server-now. The kit never requires a client stamp on every write.
- **No conflict dialog** (App A has none). The server's per-scope rules refuse what must not be
  overwritten: App B's `EntityRule` fixed fields, and a finalised protocol. A
  signed protocol is never overwritten by either rule.
- The cost in App B is **S–M**: nothing in its sync tests or
  its handover sync API tests asserts `updated_at`; `applyAnswer` already lets a
  losing echo replace the row.

**D3 No `If-Match` on the outbox.**

A queued write carries the whole row and the edit time, not a version. App B's online REST writes stay as
they are (no ETags). App C's version contract stays App C's.

**D4 App B's offline scope.**

- **Reads offline (P1, 0.45): everything a staff role has opened**, through the persisted query
  cache (App A's policy). That gives estates, buildings, units, leases (who, since when, the rent),
  tenants and contacts, meters, maintenance, documents (the list, not the files), the invoice and
  payment lists, and the dashboard. The cache holds only what the role was allowed to fetch.
  - Denied keys: admin, platform, billing, translations, the assistant, report bodies, bank
    accounts.
  - **A scrub list, not a dropped root** (App B's correction): IBANs sit inside payloads that are
    wanted offline. Before a query is persisted the fields `iban`
    (`ContactDetailResponse.bank_accounts[]`),
    `qr_iban` (the property schemas), `default_qr_iban` and `signature_*`
    (the protocol's online detail) are removed. A page restored
    offline shows such a field as "Needs a connection".
- **Writes offline:** `handover` as today. `maintenance` (tickets, unit defects, notes), `meters`
  (readings outside a protocol) and `contacts` (phone, e-mail, notes) come in P4, each a `SyncScope`
  over models that are already `SyncMixin`. **Owner meetings** (votes and minutes in the meeting
  room, already `SyncMixin`) are a **P4 candidate**, for
  Marcel to decide in that round.
- **Online only**, where the button says "Needs a connection" and nothing is queued (agreed by App B,
  lease edits included):
  - anything that **numbers or moves money**: invoices (the gapless per-company number), payments,
    QR bills, dunning, journal entries, deposits, service-charge statements, rent increases,
    mortgages, bank accounts (IBAN);
  - anything that **makes a PDF or sends mail**: invoice, lease and dunning PDFs, `/send`;
  - **lease** create, end and change (the one-active-lease 409; deposits;
    the lease is signed and numbered in the office);
  - **units** create (the `plan_limit` 402);
  - users, roles, invitations, company settings, billing, the platform console, translation review
    and feedback;
  - **switching company**, which mints tokens on the server. Offline, the switcher says "Needs a
    connection" and the app stays on the current company's copy.
- **Issued PDFs are not cached offline** (decided by default: no review asked for them).

**D5 Device stores: per account and company in App B; App A keeps its single mirror.**

- **App B:** the Dexie database and the persisted query cache key carry
  `<app>-<kind>-<user>-<company>`, as the handover copy already does. The company switch
  changes the persister's key: no wipe and no cross-company leak, and the persisted part needs no
  `queryClient.clear()`.
- **App A keeps its single mirror and `mirror_user_id`.** Per-household databases would not cure the
  switch loss (the server pins the tenant to the active budget, so household A's outbox drains only
  in A); a guest's mirror is the host's household, so they would multiply copies on shared devices;
  the sealing-gate hold and `MIRROR_GENERATION` are built around one database; and moving an outbox
  between databases is the riskiest migration App A could ship. Revisit only with a tenant field on
  `/sync`. App A does take **the per-account persisted-cache key** (one dropped cache).
- The **knowledge counter** stays App B's **database-wide row** (Q5). Under RLS the pull filters by
  company anyway; a per-company counter would cost a migration and a full re-pull on every device.
  Accepted leak: a jumping cursor shows other companies' write volume. The kit's counter is a port
  (§1.6): App A counts per household.

**D6 Sign-out and the shared computer: per app.**

- **App B:** sign-out clears the persisted query cache and the mirror rows; the outbox and photos
  **stay for their owner**. The kit's `SignOutPendingDialog` shows only on an
  **explicit** sign-out (App B's top bar and sessions card), never in the session-ended hook,
  which can't ask anyone. Its words say the changes stay on this device for
  their owner. Signing in as someone else does not touch another account's outbox (it lives in that
  account's own database); persisted caches older than `maxAge` are removed at sign-in.
- **App A keeps its warn-and-wipe:** "Log out anyway" destroys the queue, and the
  persisted cache is always cleared. App A's copy must **not** say "your changes
  stay on this device".
- **"This is a shared computer"** (App B, P1): a choice at sign-in that **persists nothing**: the query
  persistence is not mounted and the cache lives in memory only, as today. The handover copy is
  App B's field tool on tablets and keeps its own rule (rows go at sign-out, the outbox waits for its
  owner).
- **The tour `:pending` record** (tours §10.2.4, `<storageKey>:pending`) is not the app's outbox: it
  stays out of any "N waiting" count and out of the sign-out guard, in App A and in App B, on purpose
  (losing a tour mark is acceptable). `signOutTourProgress` keeps it for its owner.
- **Where a shared session lives: two paths** (ui-kit 0.61, revised in 0.62; Marcel
  2026-11-12 and 2026-11-13). Unticked, nothing changes. Ticked:
  - **Default: the tab's storage plus the server's short life.** The tokens and the profile in
    `sessionStorage`, so a reload keeps the session (Marcel: a sign-out on every reload "wäre
    nicht gut", App C). Chrome and Firefox bring a closed tab back WITH its
    sessionStorage (Ctrl+Shift+T, "Continue where you left off"; App A's test in Chromium
    156), so a reopened tab can still hold the session until the server's limit ends it.
  - **Stricter: page memory.** The tokens, the profile, anything the session unlocks
    (App A's private-mode keys) and the person's traces in the page's memory only
    (`createMemoryStorage()`; App A's shared-session module,
    eba87635). A reopened tab holds nothing; a reload lands on the sign-in. App A's choice.
  - Either way the sync copy lives in memory (`createSyncDb`'s `indexedDB`), and the tab's
    storage may hold markers that are not the person's data (the kit's choice,
    `storage: "session"`; an app's page-mode marker).
  - **Defence in depth** (ui-kit 0.62, server-kit 0.27; Marcel 2026-11-12 and 2026-11-13):
    - the sign-in sends `shared_device: true` and the server gives that session a short life
      (`SessionPolicy`: 15 minutes idle, 4 hours at most, and a 5-minute access token, so a busy
      person renews about every 5 minutes while an abandoned tab's session ends 10 to 15
      minutes after its last request; auth §5.1, §6.2);
    - every sign-out, shared or not, drops this device's push, then ends the session on the
      server (`DELETE /auth/sessions/current`), then drops the tokens (auth §6.3);
    - `useSharedComputerIdleSignOut` signs an abandoned tab out after 15 minutes without
      input: the server ends the session, not what the open tab shows;
    - push is not offered while the box is ticked (`PushDeviceSetting`), since a subscription
      belongs to the browser, not to the tab or the sign-in.
- **What the person leaves in the kit's parts goes in page memory too** (ui-kit 0.62,
  App A's shared-computer session): the tables' saved views (`<UiKitProvider
  tableStorage>`, or a table's `storage`) and the crash reporter's buffer
  (`createCrashReporter`'s `storage`), in a `createMemoryStorage()` the app makes once per
  page. Not `sessionStorage`: Chrome brings a closed tab back with it (Chromium 156,
  2026-11-12). The device's own views and buffer stay as they were for its own session.

**D7 Plaintext at rest, with a scrub list (App A's decision).**

- Follow App A's record-crypto decision: plaintext on the device, encryption at the wire where an app has it.
- The **query cache** never persists the scrub list: `iban`, `qr_iban`, `default_qr_iban`,
  `signature_*` (D4), and never files.
- **Signatures in App B's handover copy stay, by design**: signing at move-out without a connection is
  the point of the copy, and they leave the device once synced. The scrub applies to the query
  cache, not to the sync store.
- The 24 h `maxAge`, the wipe on sign-out, and the shared-computer choice.
- App B's server-side encryption at rest is unchanged.

**D8 Service worker: the update prompt (App A), not autoUpdate.**

- App B moves to `registerType: "prompt"` with the kit's `PwaUpdatePrompt`. `autoUpdate` with
  `clientsClaim` can reload in the middle of a drawn signature or a tour.
- **The prompt waits while a handover is open or a tour runs** (`hold`), as the sync controller
  already pauses for tours. It never shows mid-handover or mid-tour.
- App B keeps Workbox `generateSW` (it has no push yet; notifications decision 9). No API caching in
  either app.
- Because old bundles live longer, every `/sync` shape change keeps the previous shape for one
  release (D1, D2).

**D9 The indicator (P3).**

- Once App B syncs more than handovers, its indicator drops the handover `scope` words (top-bar §6.10)
  and `hideWhenIdle`, and is always shown as in App A.
- Both apps store `lastSyncedAt` in `meta` after a good round, so it survives a reload (a small
  change in App A; App B has none).
- The legacy `"<app>-offline"` photo outbox is only drained (App B's sync manager); P3
  deletes it after one release of draining.

### 1.6 What each kit ships

**server-kit 0.15 `eifi1_server_kit.sync`** (P2; layer 1 + a small layer 2). Size **M**.
- `schemas`: `SyncChange` (+ optional `updated_at`), `SyncPageCursor`, `SyncRequest` (`scope`
  optional), `SyncResponse` (`refused` unchanged, `rejections` new), `SyncRejection`. `SyncRefusal`
  moves here and stays re-exported from `billing`. All open to subclassing.
- `mixin`: the `SyncMixin` columns (`knowledge`, `deleted_at`, a client-owned `updated_at`; the key
  column is the app's: App A `id`, App B `sync_uuid`), App A's `before_flush` loop (it
  stamps server-now only when `updated_at` was not set), `tombstone`, `bulk_tombstone`,
  `bulk_restamp` and the `INCLUDE_TOMBSTONED` filter.
- **The counter is a port**: `KnowledgeCounter.bump(session, tenant_id) -> int`, synchronous, called
  inside `before_flush` under `no_autoflush` with a row lock, plus `tenant_of(obj)`. App B
  ignores the tenant (one row).
- `merge`: `merge_lww(existing_updated, incoming_updated, *, now) -> bool` (strictly newer keeps the
  server's, a future stamp clamped, none → now) and `merge_delete`, which always tombstones (D2).
  **0.16.0** (amendment, round 0.46): `SyncRequest.client_now`, `clock_skew(client_now, *, now)`,
  `correct_stamp(stamp, *, skew)`, `CLOCK_SKEW_TOLERANCE` (2 s), `MAX_CLOCK_SKEW` (24 h), and an
  optional `skew=` on `merge_lww` and `clamp_stamp` (default none: 0.15.0's behaviour).
- `paging`: the (entity, knowledge, id) page cursor (App A's LP-3 fix).
- **Stays in the apps:** App A's household tenancy and FORCE RLS, E2EE and re-seal, key custody, billing
  refusals (`_refusal`), `_UNIQUE_KEYS`/remaps, revival rules, transfer cascades and trades, fx and
  valuations, the budget switch; App B's ORM-derived registry and `sync_uuid` foreign keys, the photo
  upload, finalising, and `SyncScope`/`EntityRule` (they move to the kit with P4's second scope, if a
  second app wants them).

**ui-kit 0.45 `@eifi1/ui-kit/offline`** (P1; a new subpath, with `@tanstack/react-query`,
`@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister` and `idb-keyval`
as optional peers). Size **S–M**.
- `createQueryPersistence({ app, user, company?, shouldPersistKey, denyRoots?, scrubFields?,
  onUnsafe?, buster, maxAge })` → `{ key, persistOptions, clear(queryClient), removeStale() }`:
  - `shouldPersistKey(key)` beside `denyRoots` (App A denies one whole key, `accounts.fxContext`, and
    any key whose second segment is `"admin"`);
  - the scrub list applied before a query is persisted (`DEFAULT_SCRUB_FIELDS`: `iban`, `qr_iban`,
    `default_qr_iban`, `signature_*`), recursively;
  - `isCacheSafe` with a pluggable warn hook (`onUnsafe`), the guard on write
    (`shouldDehydrateQuery`) and the restore-side sanitizer that keeps paused mutations;
  - the per-account key (D5); `clear()` = `queryClient.clear()` plus `removeClient`,
    and since ui-kit 0.52 a `clear` posted on the `BroadcastChannel`
    `eifi1-query-cache:<key>` (a persistence listens while armed, from its restore to its
    `leave`/`clear`), on which every other tab retires that key and deletes it once more
    after any save of its own under way, so no other tab writes its in-memory cache back
    under the key just deleted; `leave()` posts nothing (D15; refactor audit 2026-10-30
    FLW-1);
    `removeStale()` drops other keys of the app older than `maxAge` (App B, at sign-in).
- `SignOutPendingDialog({ open, queued, waitingForPlan, onSyncNow, onSignOutAnyway,
  onDiscardWaiting?, keepsChanges, extra?, labels? })`: `queued` = pending + blocked; `onSyncNow`
  is async, closes and re-evaluates without signing out; "Discard waiting changes" only with
  `onDiscardWaiting` and `waitingForPlan > 0`; `keepsChanges` picks the words (App B: they stay for
  you; App A: they will be lost); `extra` is room for the billing kit's `waitingChanges` line. Seven
  languages.
- `PwaUpdatePrompt({ needRefresh, onReload, onDismiss?, hold?, labels? })`: App A's toast with
  "Reload"; while `hold` it waits (D8). Seven languages.
- `SharedComputerChoice` (a labelled checkbox for the sign-in form) with
  `isSharedComputer()`/`setSharedComputer(on, {storage?})`. The choice is a marker in the tab:
  `sessionStorage` by default, `localStorage` (`storage: "local"`, cleared with
  `setSharedComputer(false)` at every end of the session) for an app whose refresh token still
  outlives the tab. The session it governs lives in page memory (D6). Seven languages.
- **0.62 (D6's defence in depth):** `useSharedComputerIdleSignOut({ onSignOut, idleMinutes = 15,
  enabled = isSharedComputer(), warn = true })`: after `idleMinutes` without input (a press, a
  key, a touch, a wheel, a moving pointer, the tab shown again) it calls the app's sign-out; a
  minute before, a toast offers "Stay signed in". One timer, counted on the wall clock, so a tab
  whose timers slept signs out when it is shown again past the limit; input counts per tab.
  Mounted in the signed-in shell. `PushDeviceSetting` refuses "Turn on" while the box is ticked
  (`sharedComputer`, default `isSharedComputer()`), and `dropPushSubscription(unregister)` lets
  this device's push go at every sign-out without ever rejecting. Seven languages.
- **0.46, from the 0.45 adoptions (App B K1–K4):**
  - `createQueryPersistence({ …, persistMutations? })`: default `true` (App A: paused mutations wait
    in TanStack's queue across a reload). `false` writes no mutation and drops any an older build
    wrote on restore — for an app whose offline writes go through its own outbox (App B's Dexie
    outbox), instead of overriding `persistOptions.dehydrateOptions` by hand. **0.66:** default
    `false` (refactor audit 2026-11-22, FLW-3); a mutation with `meta: { persist: false }` (the
    accounts' credential hooks) or a password field (now in `DEFAULT_SCRUB_FIELDS`) is never written.
  - `removeStaleQueryCopies(app, maxAge, { storage?, keep? })`: `removeStale` without a
    persistence, for the sign-in page. A session that ends with no user known (App B: the refresh
    token refused at boot) cannot name its key for `clear`; the sign-in page sweeps that copy
    once it is older than `maxAge`, instead of waiting for someone's next sign-in.
    `persistence.removeStale()` is this with `keep` = its own key.
  - `createServiceWorkerUpdates(registerSW)` → `{ start, needRefresh, subscribe, reload, dismiss }`
    and `useServiceWorkerUpdate(updates)` → `PwaUpdatePrompt`'s `{ needRefresh, onReload,
    onDismiss }` (D8). The app passes `registerSW` from `virtual:pwa-register` and calls `start()`
    once in `main.tsx`, before the router: an app whose prompt sits in the signed-in shell
    (`useRegisterSW` registers when that component mounts) would otherwise register only after
    sign-in, and a first visit's sign-in page would have no offline shell (App B's
    service-worker update module, now the kit's).
  - The write lock's `"offline"` kind (main barrel): `OFFLINE_LOCK`, `COMMIT_EXCEPT_OFFLINE` and
    `useOfflineWriteLock(offline, labels?)` → a `combineWriteLocks` source with
    `writeLock.offline` ("Needs a connection.", seven languages). The online-only actions above
    are commits under it; a control that writes to the device's copy takes
    `commit={COMMIT_EXCEPT_OFFLINE}`. The app reads the connection itself.
- **P3, later:** `createSyncEngine`, `useSyncWorker`, `useSyncStatus()`, `readLocalFirst`/
  `isOfflineError`, and leaf utilities both apps can share (`stampAfter`, the generation guard).
  App A does not adopt the engine ("not for App A unless proven", P4).
- **Stays in the apps:** entity tables and indexes, local engines, crypto, and App A's custom service worker (push,
  share target).

### 1.7 Per app, and the phases

| Phase | ui-kit / server-kit | App A | App B | App C |
|---|---|---|---|---|
| **P1 offline reads (0.45)** | ui-kit `createQueryPersistence`, `SignOutPendingDialog`, `PwaUpdatePrompt`, `SharedComputerChoice` (S–M) | moves its policy onto the kit helper, per-account key, dialog with `keepsChanges={false}` (S) | persisted cache + scrub list; "Needs a connection" on online-only actions; shared-computer choice; prompt SW (M) | none |
| **P2 protocol (0.45)** | server-kit `sync` (M) | imports the schemas, mixin, counter port and merge (S–M) | D1 shapes, `rejections`, D2 edit time (wire), `refusals: true`; old shape kept one release (M) | none |
| P2 amendment (0.46) | server-kit 0.16.0: `client_now`, the clock-skew correction (S) | optional: its queued upserts carry device stamps too; sends `client_now` once its merge uses the kit's (S) | sends `client_now` on every `/sync` push; passes the skew to `merge_lww` / `clamp_stamp` (S) | none |
| P3 engine (0.46, §2) | ui-kit `/sync`: `createSyncEngine`, `useSyncWorker` (L) | — | the handover copy onto the kit engine; `lastSyncedAt`; the indicator always shown; legacy outbox drained one more release (D17) (M) | none |
| P4 more scopes (0.46, §2) | server-kit `sync.scopes`: `SyncScope`/`EntityRule` (M) | not for App A unless proven | `meetings`, `meters`, `maintenance`, `contacts` (L) | none |

App A also fixes its budget-switch outbox loss in place (§1.2), outside the kit.

### 1.8 Marcel's answers (2026-10-19)

1. **D2:** yes, the latest edit time wins, sent by the device (a wire change); older clients fall
   back to server-now for one release; future stamps clamped; deletes tombstone unconditionally.
2. **D4:** offline writes: handover now; maintenance, meters, contacts in P4; owner meetings a P4
   candidate. Lease and tenant edits stay online (a tenant's phone/e-mail is `contacts`).
3. **D4:** issued PDFs are not cached (decided by default).
4. **D6:** yes, a "shared computer" choice at sign-in that persists nothing. Sign-out stays per app.
5. **Counter:** App B keeps its database-wide row.
6. **D7:** plaintext like App A, with the scrub list; signatures in the handover copy stay.
7. **App A and the engine:** P1 and P2 only; no `createSyncEngine`, no per-household databases.
8. **Scope of 0.45:** phases 1 and 2; later phases in following rounds.

### 1.9 Where each review answer went

| Review | Point | Where |
|---|---|---|
| App B 1 | 51 classes; no `updated_at` on the wire; the 422 refuses the whole request; signatures in the copy | §1.3, D2, D7 |
| App B 2 | offline pages; owner meetings; lease edits online; scrub fields, not roots | D4 |
| App B 3 | the cost of D2; clamp; old clients | D2 |
| App B 4 | per-change reasons as a list; `plan_limit` | D1 (`rejections`) |
| App B 5 | per-company key; outbox kept; dialog on explicit sign-out only; shared computer; `signature_*` | D5, D6, D7 |
| App B 6 | the prompt; old `/sync` shape one release; wait during handover/tour | D8, D1 |
| App B 7 | database-wide counter | D5 |
| App B 8 | the legacy outbox retired after draining | D9 |
| App A 1 | deletes unconditional; server clock online; `stampAfter`; sign-out wipes the outbox; the budget switch; per-row rejections; smaller points | §1.2, D2, D6 |
| App A 2 | the helper's and the dialog's props | §1.6 |
| App A 3 | single mirror + `mirror_user_id` | D5 |
| App A 4 | what moves; the counter port; `merge_lww` with unconditional deletes | §1.6, D2 |
| App A 5 | P1+P2 only; the engine not for App A | §1.6, §1.7 |
| App A D1 | `refused` unchanged, a new field | D1 |
| App C | no answer; online-only re-checked at b54c16e | §1.4 |
| tours §10.2.4 | the `:pending` record outside "N waiting" and the sign-out guard | D6 |

## 2. The sync engine and more offline scopes — SETTLED (round 0.46)

**Settled 2026-10-19** (Marcel, "As reviewed", after the App B and App A reviews in
audits/round-047/reviews.md "Local-first §2"; §2.9 records Marcel's answers and where each review
point went, and the reviews' corrections are folded into §2.1–§2.7, re-checked at App B
`feat/kit-0.45` 26a2eaa and App A `feat/feedback-loop-80-424-434` 2cb460c1). **P3 and all five P4
scopes** are built for **ui-kit 0.46 / server-kit 0.16**.

As drafted: Marcel, 2026-10-19 (audits/round-047/brief-047.md "Scope
extension"; postponed.md D1, D2): "Local-first P3 (the shared sync engine in ui-kit, App B the
user; App A won't adopt) and P4 (more offline scopes: `SyncScope`/`EntityRule` into
server-kit; owner meetings (votes, minutes) IN) go into 0.46." It builds on §1 as settled: D1–D9,
P1/P2 as shipped in ui-kit 0.45 `/offline` (+ the 0.46 additions, §1.6) and server-kit `sync`
0.15 + 0.16.0's clock-skew correction (D2 amendment). Drafted at App B `feat/kit-0.45` 26a2eaa
(its 0.45 adoption, not pushed), App A as in §1, ui-kit `feat/0.46.0` d9b8779, server-kit
`fix/0.15.1` a264f7f (0.16.0, not tagged).

Nothing here changes the `/sync` wire except new `scope` values in App B and App B opting into
`paged` (both already in the kit's shapes, §1.6). App A and App C change nothing.

### 2.1 Where App B stands (what the engine replaces)

**The client** (the handover copy, about 1020 lines; the shared offline code about 375)
- **Store:** one Dexie database per account and company, `<app>-handover-<user>-<company>`:
  `rows [entity+id]` (a row is `{entity, id, pk, data}`), `outbox
  ++seq, [entity+id], status` (status `pending|sending|rejected|waiting` + `reason`),
  `photos` and `meta`. The outbox has **no scope** field: one scope exists.
- **Writes:** `write()` puts the row and queues it in one transaction. A new
  edit merges into the row's last `pending` upsert (not into one `sending`); deleting a row that
  never reached the server just forgets its queue. Each change is stamped
  `new Date().toISOString()`: **not** `stampAfter`, so a clock stepping back can stamp
  a merged edit earlier than the one it replaces.
- **The round**: `takeQueue` resets a stale `sending`, takes `pending` + `waiting`
  in `seq` order and marks them `sending`. `pushAndPull` posts `{scope: "handover",
  last_knowledge, changes, refusals: true}`. It sends **no `client_now`** yet (the
  0.46 adoption adds it, [docs/archive/adopt/adopt-0.46.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/adopt/adopt-0.46.md):126) and **no `paged`**. `applyAnswer` in one
  transaction: deletes the applied `seq`s, marks `refused.change_ids` `waiting` and each
  `rejections[]` entry `rejected` with its `detail`, puts the pulled rows, lays the unsent changes
  back over them, and writes `meta.lastKnowledge`. The 422 parser and its 20-attempt loop
  serve a server that no longer answers that way (App B's server reads `refusals`).
- **Errors:** no answer or a transient refresh 401 = offline; a 402 with a plan code =
  every change `waiting`; anything else throws, and the controller shows
  `failed`. No backoff: the next try is the 30 s poll.
- **Photos** are a second step: uploaded once their room (and defect) has a `pk`, `PUT
  /handover-photos/by-uuid/{id}`, then a second push/pull if any went up.
- **The controller** is a module singleton: a round on target change, every
  30 s, on `online`, 800 ms after a change (`requestSync`); one at a time, a request
  during a round runs once more; paused while a practice tour runs
  (`deviceSyncPaused`).
- **No generation guard.** `run()` captures `target` and finishes its round after the target
  changes; `forgetHandoverCopy` clears `rows` and `meta` at sign-out, so a round
  in flight at sign-out can write the pulled rows and `lastKnowledge` back into the cleared copy.
  App A guards this with `bumpSessionEpoch` + `MIRROR_GENERATION` (§1.2). The engine fixes it.
  (Confirmed by App B's review: the company's data then stays on the device until the next
  sign-out; no other account reads it, the database being per account and company.)
- **The shared computer does not stop the copy.** Only the query cache checks
  `isSharedComputer()`; the handover copy and its
  queue run on a computer marked shared too. D15 changes that.
- **Status:** the app's sync-status hook adds the handover outbox and photos
  (`useLive` counts) to the legacy photo queue's (`syncManager`)
  into the kit's `SyncStatus`; `lastSyncedAt` is not kept (D9). The legacy queue is only
  drained since v0.12.0 (ac5f542, tagged 2026-10-08), and **prod runs v0.11.0** (the last Deploy,
  run 37601185934, about 2026-10-07): a v0.11.0 device may still hold photos in `<app>-offline`
  (D17). The top bar shows it with
  `hideWhenIdle` and the handover `scope` words.
- **Sign-out** asks through the kit's dialog with `keepsChanges` (its
  sign-out guard).
- **Reads:** `useLive` wraps Dexie `liveQuery`. The handover pages read the
  copy only; every other page reads the server through the persisted query cache (P1).

**The server** (about 940 lines)
- `SyncScope {name, roles, readable, writable: {entity: EntityRule}}` and `EntityRule {model,
  create, update, deletable, fixed_parents, fixed_fields}`;
  one scope, `HANDOVER`, roles `MANAGER_WRITE`.
- `sort_changes` turns each `SyncRefusedError` of `check_changes` into a
  `SyncRejection`, and refuses a change whose parent was refused. `check_changes` mixes the
  generic checks (writable, deletable, the create/update schema, references in the company, fixed
  parents and fields) with handover's own (a finalised protocol, a reading in the protocol's unit,
  a signature before finalising). `after_apply` runs what finalising runs online.
- The pull is `collect_delta(session, last_knowledge, scope.readable)`:
  **every changed row at once, unpaged**, every column
  but `_SKIP_COLUMNS`.
- **Finding: the handover copy holds an estate's QR-IBAN in plaintext.** `estates` is readable in
  `HANDOVER`, and `Estate.qr_iban` (an
  `EncryptedText`, decrypted on load) is a plain column to the registry, so every estate's QR-IBAN
  is pulled into the device's Dexie copy. D7 keeps the scrub list out of the query cache only;
  nothing withholds a field from `/sync`. (Confirmed by App B's review through the ORM registry:
  `_specs()["estates"].fields` holds `qr_iban` with the account holder and address.) The two
  other IBAN columns do not reach the copy
  (`bank_accounts` is not readable in the scope; `management_companies` is not `SyncMixin`).
  §2.4 D14 closes it.

### 2.2 Decisions (settled)

**D10 The engine is App B's handover client, generalised; App A's SERVER rules and wire
shapes are canon, its client policies stay its own.** (Narrowed at the settle, App A's review.)
- App B's client is the starting point: it already speaks the D1 shapes, keeps a reason per row,
  keeps `waiting` changes and lays unsent changes over a pull. From App A it takes what has no
  conflict: the server rules (§1.2: deletes unconditional, `merge_lww` with the server copy kept
  only when strictly newer, a pushed stamp clamped to the server's now, REST server-stamped), the
  wire shapes (`paged`, `page_cursor`, `refusals: true`, D1), the generation guard, `stampAfter`,
  the paged pull with its cursor moved only at the end, `isOfflineError`.
- **App A's client policies are not the engine's and are not options of it**; App A keeps them in its
  own client, and the engine's are App B's:

  | Policy | App A (its client) | the engine (App B's) |
  |---|---|---|
  | a new write to a queued row | append-only, every write its own `db.outbox.add` | merged into the row's last `pending` upsert; a never-synced row's delete forgets its queue |
  | a stuck change | an earlier held write holds the row's tail | per change (`waiting`/`blocked`/`rejected`), later changes to the row go out |
  | `refused` | one refusal for the whole push, nothing applied, the whole queue kept; no per-change status | per change, by code (`holdCodes`) |
  | billing hold | `HELD_FOR_PLAN`: nothing sent, rounds only pull, until `releaseHeldChanges` or `discardWaitingChanges` | `waiting`, re-sent each round |
  | other refusal codes | `read_only`/`demo_read_only` kept, phase error, not counted blocked; any other code counted blocked and re-sent on the next kick or 30 s tick; no `retryBlocked()` | `blocked`, kept, sent on `retryBlocked()` |
  | after a write | `kickSync()` at once | `requestSync()`, 800 ms debounce |
  | sign-out | warn and wipe the outbox | `forget({keepQueue: true})`, a deliberate exception (D15, D6) |
  | errors | no backoff (30 s worker plus `kickSync`) | capped backoff (D13, additive) |
  | `lastSyncedAt` | in memory only (zustand `markSynced`) | in `meta` (D9) |
- **Rec (settled):** the engine owns a **generic store** (`rows`, `outbox`, `meta`; the app adds its
  own tables, such as App B's `photos`), not App A's per-entity tables. App A does not adopt (§1.8 7).
- **Keep the wire additive** (App A's review): App A's own `SyncRequest`
  has no `scope` or `client_now` and ignores extra fields; its `SyncResponse` keeps `refused` and
  `rejected`. §2 adds `scope` values, the optional `client_now` and the server-only `withheld`,
  renames nothing and makes nothing required. If App A ever takes server-kit's response model,
  `rejected` stays.

**D11 One request per scope, a cursor per scope, all in one round.** (Q1; App B agreed.)
- A round sends one `POST /sync` per scope the person's role holds, in a fixed order, each with
  its own `last_knowledge` (`meta` key `lastKnowledge:<scope>`; App B's existing `lastKnowledge`
  becomes handover's). An outbox row carries the scope it was written in.
- **The order (App B's): handover, meetings, meters, maintenance, contacts**: the two where the
  connection is worst first, contacts (the least urgent writes) last.
- **The caller names the scope.** `write(scope, …)` never infers it from the entity: a meter
  reading's scope comes from its row (`handover_protocol_uuid` set: `handover`; null: `meters`). A
  reading moved into or out of a protocol is a delete in one scope and a create **with a new id**
  in the other, never an update across them: reusing the id makes the create find the tombstone
  (`find` includes tombstones), validate as an update, and the fixed `handover_protocol_uuid`
  refuses it (App B build review 2, S8).
- Why not one request with several scopes: that is a wire change (`scope: str`, D8's one-release
  rule) and needs a per-change scope on the server anyway, because one entity can have different
  rules per scope (`meter_readings`).
- Cost: up to five requests a round. A scope with nothing queued and nothing new answers with an
  empty pull; the counter is database-wide (D5), so rows another scope already pulled are pulled
  again (an idempotent `put`).
- A scope the role gained starts at cursor 0 (one full pull). A scope the role lost answers 403:
  its queued changes become `rejected` with "Not allowed to sync <scope>", and the scope leaves the
  round. `scopes()` is read per round, since roles are per company.
- Keep App B's one database and its name; Dexie v2 adds the `scope` index to `outbox` and sets
  `scope = "handover"` on every existing row. No outbox moves between databases (App A's warning, D5).

**D12 Paging: App B's server pages its pull now; the engine follows the cursor.** (Q2.)
- Contacts, maintenance and meetings make a first pull far bigger than handovers. App B's
  `collect_delta` takes server-kit's `paging` helpers (`page_of`, the (entity, knowledge, id)
  cursor with `window_end`), 2000 rows a page as App A.
- The engine sends `paged: true` (opt-in per app); the push goes with the first page only; each
  page is applied in its own transaction; the cursor is written **only with the last page**; an
  interrupted walk restarts from the old cursor (re-applying a page is harmless). Unsent changes are
  laid back over every page. (App A does the same: the cursor moves only at the end of the walk.)

**D13 Retries: a capped backoff on errors; offline waits for the connection.** (An engine policy,
App B's; App A has none and keeps none, D10.)
- `offline` (no answer, or `isTransientRefreshFailure`): no retry timer; the next round is the
  `online` event or the poll (`navigator.onLine` can lie).
- `error` (5xx, an unknown 4xx, a thrown step): the next attempt at 5 s, 15 s, 60 s, then every
  5 min; reset by a good round, `online`, or "Sync now". The queue is never dropped on an error.
- **A `rejected` change is never retried**: only `discardRejected` or a new edit to the row moves it.
- **`client_now` is read fresh for every request**, retries and every page and scope included
  (D2 amendment).

**D14 Per-scope fields the server never sends (the sync store's scrub list).** (Q3: now, in 0.46.)
- `SyncScope.withheld: frozenset[str]` of `"<entity>.<field>"`: the pull leaves them out of `data`,
  and a push that names one is rejected (`<field> cannot be written in the <scope> scope`).
- App B: **`estates.qr_iban` withheld in every scope, in 0.46** (§2.1 finding). `bank_accounts` stays
  unreadable in every scope (its `iban` is the registry's only other plaintext-sensitive field;
  App B's review). `handover_protocols.signature_*` stays in `handover` by design (D7) and is withheld
  in every other scope that reads protocols (none).
- The device copy stays plaintext at rest (D7); D14 decides what reaches it.

**D15 Sign-out, company switch and the shared computer, through the engine.**
- `engine.forget({ keepQueue })` bumps the generation, then clears `rows` and `meta` (and the
  `outbox` and app tables unless `keepQueue`); the same transaction writes a new `epoch` into
  `meta` (0.52), its one entry afterwards.
- **The generation guards every step**, not only the push/pull: a round's apply transaction and
  every `SyncStep` (App B's photo upload too) check it before they write, and drop their result when
  it changed. A photo upload in flight at sign-out does not mark its row uploaded.
- **One engine per database.** App B's database is per account AND company: a company switch builds
  a new engine on the new database and stops the old one (`useSyncWorker(engine)` keyed on it).
- **Across tabs too** (ui-kit 0.52; refactor audit 2026-10-30 FLW-1). Each tab runs its own
  engine on the same database, so "one engine" and "the generation guards every step" held
  within one tab only: two tabs sent one queue twice, a failed send laid another tab's
  in-flight changes back (and an edit merged into them was lost), and a sign-out in one tab
  left the other tab's poll writing the whole scope back into the wiped copy. App A's
  mechanism has its cross-tab layer (`MIRROR_GENERATION`, §1.2); the engine now has its own:
  - **a Web Lock per database round** (`navigator.locks`, `eifi1-sync:<database>`, a queued
    request): one tab's round runs at a time, first come first served; a round asked for
    meanwhile waits its turn (one per engine; a request meanwhile runs once after it, App B's
    rule), so `syncNow()` runs its own round after the other tab's and answers its result;
    `stop()` and `forget()` take a waiting round out of the queue; `paused()` and the
    connection are read when the lock is granted. Since ui-kit 0.55 (held back from 0.53) the
    wait shows: a round first asks for the lock without waiting (`ifAvailable`), and one that
    finds it taken sets `waitingForTab` in the state until its turn comes, which the indicator
    shows as "Waiting for another tab" (top-bar §2.6.2). A closed tab's lock is released, so a `sending` it left is
    truly orphaned when the next round takes it back. Without Web Locks (outside a secure
    context: plain http) two tabs' rounds may overlap as before; the epoch and the channel
    below still hold;
  - **a persisted epoch**: `forget()` writes a new one into `meta` in the transaction that
    clears the tables, and posts it on the BroadcastChannel `eifi1-sync:<database>`. An
    engine reads the epoch when it starts; a round reads it at its start, when it takes each
    scope's queue, and in the transaction that keeps an answer (apply, a 402/403 refusal),
    and drops its answer when it moved. An engine that finds it
    moved by another tab's `forget()`, or hears that `forget()` on the channel (a started
    engine: a step's `isCurrent()` turns false at once, the request in flight is aborted),
    stops and runs no round until its own `forget()`: the session it ran for has ended.
    Its own `forget()` is decided by the epoch its clear leaves in `meta`: another tab's
    `forget()` heard while that clear runs and committed before it stops nothing (App B's
    cascade); one committed after ends the engine too. A step's own writes rely on
    `isCurrent()`, false once the message lands. Either end of a session leaves the state
    idle: no error, no retry, `lastSyncedAt` null;
  - **a round's deadline** (ui-kit 0.52, `roundTimeoutMs`, default 10 minutes, counted from
    when the round holds the lock): past it the round is cut. Its requests and steps are
    aborted, the generation moves so their late answers and writes are dropped, and they lay
    nothing back (the next round takes their `sending` changes back). The round ends `error`
    with a `TimeoutError`, not `offline`, so the backoff starts and the lock passes to the
    next tab even when the app ignores the abort. The apps' own request timeouts come first
    (App B: POST /sync and the photo upload); `0` or `Infinity` turns it off;
  - **the query copy's `clear()` reaches every tab** through a `BroadcastChannel` (§1.6).

  App side: App B ends the session in every tab when its refresh token is removed (a
  `storage` listener), or another tab stays signed in.
- App B: `keepQueue: true` (D6: the queue and photos wait for their owner); the dialog keeps
  `keepsChanges`. This is a deliberate difference from App A, which warns and wipes on purpose,
  pushes the queue before a budget switch and asks before
  discarding (`pushBeforeBudgetSwitch`; `useBudgetSwitchGuard`),
  and keeps the mirror and outbox on a definitive 401. App A does not adopt.
- **On a computer marked shared the engine does not start** (App B's review, settled): no copy, no
  queue. `useSyncWorker` gets `null`, and the controls that would queue are locked "Needs a
  connection" like every other online-only action. The copy-only pages (handover, the meeting
  recording page, D16) are not offered there: field work is done on a device that is never marked
  shared. The handover copy loses the run it has on shared computers today (§2.1).

**D16 How P4 pages read and write: online pages stay online, the copy offline; one id for a
create.**
- **Maintenance, meters, contacts** keep their online pages and REST writes while online. Offline,
  reads fall back to the copy (`readLocalFirst(online, offline)`, as in App A)
  and writes queue (`writeLocalFirst(rest, queue)`: REST first, the outbox only on an
  `isOfflineError`). Online writes stay server-stamped (D2). Only the order matches App A's
  `writeLocalFirst`: App A's takes `{online, entity, id, op, data, buildOffline, optimistic}`,
  waits on the sealing `gate()` first and queues a sealed
  budget even online (`mustNotUseRest`); the kit's is the plain two-callback form.
- **Creates: the device mints one id.** Before a create, the page mints the `sync_uuid` once and
  both paths send it: the REST create and the queued change. So a REST create that times out after
  the server applied it, then queued, is not created twice. App B's REST create schemas in the P4
  scopes take an optional `sync_uuid` (none does today: the maintenance, meter and
  owner-meeting schemas) and are **idempotent on it** as `/sync` is: a create whose `sync_uuid` already
  names a row of the company answers that row (no second row, no 409). App A mints its create ids the
  same way (its comment: "Creates mint the id with randomUUID() before calling"). Updates are
  safe as drafted.
- **The owner meeting's recording page** is new (§2.5) and reads and writes the copy only, as the
  handover pages do: it is used where the connection is worst.
- The write lock: a control that queues takes `commit={COMMIT_EXCEPT_OFFLINE}` (§1.6); everything
  else stays "Needs a connection".
- **Check each queued write also has its REST twin, or make the page copy-only** (amended
  2026-10-20, App B's 0.46 adoption N6). `writeLocalFirst(rest, queue)` needs an online
  write for every change the scope queues. App B's work-order costs (§2.5 "costs offline") had
  only `/work-orders/{id}/status` online, so App B added `PATCH /work-orders/{id}`
  (`WorkOrderProgressUpdate`); schedules had no route at all, so their page reads and writes the
  copy only (as the handover and recording pages do). A page starts from a server id (`/meters/7`):
  its copy row is `rowByPk(db, entity, pk)` (ui-kit 0.46.1, by the opt-in `SYNC_DB_PK_INDEX`).

**D17 The indicator (D9, now); the legacy photo queue is kept in 0.46.** App B shows the kit's
`SyncStatusIndicator` always, without `hideWhenIdle` and without the handover `scope` words, fed by
the engine's `useSyncStatus`. **The legacy `"<app>-offline"` photo queue and its `syncManager`
drain stay in 0.46** (Q4, changed at the settle): prod runs v0.11.0 and has never run a release
that only drains it (§2.1). The status adds its count as today. Its removal waits for the release
after the first deployed one that drains.

### 2.3 The engine: `@eifi1/ui-kit/sync` (ui-kit 0.46)

**A new subpath `/sync`, settled** (rather than `dexie` as an optional peer of `/offline`). `dexie`
(^4; App B has ^4.4.6) becomes an optional peer imported **only** by `/sync`
(`createSyncDb`, `createSyncEngine`, the hooks), so `/offline` (the query cache, the dialogs,
`SharedComputerChoice`) stays importable by an app without Dexie, and App A's and App C's builds never
resolve it. The leaf utilities that need no Dexie (`stampAfter`, `isOfflineError`,
`readLocalFirst`, `writeLocalFirst`) live in one module (`src/offline/local-first.ts`) that both
`/offline` and `/sync` export, so App A may take them from `/offline` and `/sync` never loads
`/offline`'s TanStack and idb-keyval peers (the build keeps every module its own file).

```ts
// The store: one Dexie database; the engine's tables plus the app's own.
createSyncDb(name: string, opts?: {
  extraStores?: Record<string, string>;            // App B: { photos: "id, roomId, status" }
  upgrades?: { version: number; stores?: Record<string, string>; upgrade?(tx): Promise<void> }[];
}): SyncDb;   // tables rows "[entity+id], entity", outbox "++seq, [entity+id], status, scope", meta "key"

type OutboxStatus = "pending" | "sending" | "waiting" | "blocked" | "rejected";
interface OutboxChange { seq?: number; scope: string; entity: string; id: string;
  op: "upsert" | "delete"; data: Record<string, unknown>; updated_at: string;
  status: OutboxStatus; reason?: string; code?: string }

createSyncEngine(opts: {
  db: SyncDb;
  scopes: () => readonly string[];                 // the scopes this session's role holds, in order
  send: (body: SyncRequestBody, signal: AbortSignal) => Promise<SyncResponseBody>;
  isOffline?: (err: unknown) => boolean;           // default: no response, or isTransientRefreshFailure
  planCode?: (err: unknown) => string | null;      // a whole-request 402 → every change "waiting"
  holdCodes?: readonly string[];                   // App B's policy (D10, not App A's): refused.code kept as
                                                   // "waiting" and re-sent each round; default
                                                   // ["billing_read_only"]; any other code →
                                                   // "blocked", kept, sent on retryBlocked()
  paged?: boolean;                                 // D12
  steps?: SyncStep[];                              // after push/pull (App B: the photo upload)
  paused?: () => boolean;                          // App B: deviceSyncPaused (a practice tour)
  pollMs?: number; soonMs?: number;                // 30_000, 800 (App B's)
  backoffMs?: readonly number[];                   // D13: [5_000, 15_000, 60_000, 300_000]
}): SyncEngine;

interface SyncStep { name: string; run(db: SyncDb, ctx: { signal: AbortSignal; isCurrent(): boolean }): Promise<
  { offline?: boolean; changed?: boolean; counts?: Partial<SyncCounts> }> }
  // changed → one more push/pull in the same round (App B's second pass after photos)
  // isCurrent() → false once forget() bumped the generation, here or (0.52) in another tab: the step writes nothing more (D15)

interface SyncEngine {
  write(scope: string, entity: string, id: string, op: "upsert" | "delete",
        data?: Record<string, unknown>): Promise<void>;   // App B's repo.write, stamped with stampAfter;
                                                          // the caller names the scope (D11)
  start(): void; stop(): void;
  requestSync(): void;                     // soon (debounced)
  syncNow(): Promise<SyncRoundResult>;     // "Sync now"; resets the backoff; its own round, after the one under way (another tab's too)
  retryBlocked(): Promise<void>; discardRejected(scope?: string): Promise<void>;
  rejected(): Promise<OutboxChange[]>;     // reasons for the app's banner
  forget(opts: { keepQueue: boolean }): Promise<void>;   // D15
  getState(): SyncEngineState; subscribe(listener: () => void): () => void;
}
interface SyncEngineState { phase: "idle" | "syncing" | "offline" | "error"; online: boolean;
  counts: SyncCounts; lastSyncedAt: string | null; nextRetryAt: number | null;
  waitingForTab?: boolean }               // 0.55: a round waits for another tab's (the Web Lock)
interface SyncCounts { pending: number; waiting: number; blocked: number; rejected: number }

useSyncWorker(engine: SyncEngine | null): void;           // start/stop with the session (App B's useHandoverSyncLoop);
                                                          // keyed on the engine (one per database, D15);
                                                          // null on a shared computer
useSyncStatus(engine: SyncEngine | null): { status: SyncStatus; onSync: () => Promise<void> };
useSyncQuery<T>(db: SyncDb | null, query: (db: SyncDb) => Promise<T>, deps: unknown[]):
  { data: T | undefined; isLoading: boolean };            // App B's useLive
readLocalFirst<T>(online, offline, onOnline?): Promise<T>; isOfflineError(err): boolean;
writeLocalFirst<T>(rest: () => Promise<T>, queue: () => Promise<T>): Promise<T>;
stampAfter(previous: unknown): string;                    // as in App A's sync client
```

**The round**, per scope in `scopes()` order:
1. Unless `paused()`: take the scope's `pending` + `waiting` (+ `blocked` only on `retryBlocked`) in
   `seq` order, under the round's epoch (D15), mark them `sending` (a `sending` left by a closed tab goes back first: where the
   browser has Web Locks the round holds the database's lock, so no live tab is sending it, D15).
2. Send `{scope, last_knowledge, changes, refusals: true, client_now, paged?, page_cursor?}`;
   `client_now` = `new Date().toISOString()` as the body is built.
3. Apply in one transaction, **if the generation and the persisted epoch are unchanged** (D15):
   delete applied `seq`s;
   `refused.change_ids` → `waiting` (a `holdCodes` code) or `blocked`, with `code`; each
   `rejections[]` → `rejected` with `detail`; put pulled rows (a delete removes); lay the unsent
   changes back; on the last page write `lastKnowledge:<scope>` and `lastSyncedAt`.
4. Follow `page_cursor` with pull-only requests until it is `null` (D12).
Then the `steps` (each checks `isCurrent()` before it writes), then one more pass if a step
`changed`. One round at a time; a request during a round runs once more after it (App B's rule) —
across tabs too: a round waits its turn on the database's Web Lock behind another tab's (0.52).
`scopes()` is read at the start of every round. `write()` keeps App B's merge (into the last
`pending` upsert only; a never-synced row's delete forgets its queue; App B's policy, D10) and stamps
with `stampAfter(previous)`. A `rejected` change is never re-sent (D13).

**Status to the indicator:** `pending` = `pending` + `sending` (+ the steps' pending); `waitingForPlan`
= `waiting`; `blocked` = `blocked` + `rejected`; `phase` and `online` from the engine;
`lastSyncedAt` from `meta`; `waitingForTab` from the engine (0.55: the indicator's eighth state,
after offline). `onSync` = `syncNow`.

**Not in the engine:** E2EE, re-seal, App A's per-entity mirror and engines, App B's photo upload (a
step), the rejection banner's words (the app's; `rejected()` gives the reasons; since ui-kit 0.55
the banner itself and its discard question are `HeldChangesBanner`, top-bar §2.6.1), the
online-only list (the write lock, §1.6). Seven languages: no new words (the indicator and the dialog have them;
0.55 adds the indicator's `waitingForTab` and `waitingForTabShort`, in all seven).

### 2.4 `SyncScope` and `EntityRule` in server-kit (`eifi1_server_kit.sync.scopes`, 0.16.0)

Lifted from App B's sync scopes module, with the App B-specific checks as hooks. Layer 1 + a port.

```python
@dataclass(frozen=True)
class EntityRule:
    model: type
    create: type[BaseModel] | None            # None: not created through sync
    update: type[BaseModel]
    deletable: bool = False
    fixed_parents: tuple[str, ...] = ()       # relation wire keys whose target never moves
    fixed_fields: tuple[str, ...] = ()        # may be re-sent unchanged (a lost answer's re-send)
    guard: Callable[[RuleContext], Awaitable[str | None]] | None = None
        # an app rule: a reason refuses the change (App B: a finalised protocol, a completed meeting,
        # a reading in the protocol's unit)

@dataclass(frozen=True)
class SyncScope:
    name: str
    roles: frozenset[str]                     # the app's role values; the router checks them
    readable: frozenset[str]
    writable: Mapping[str, EntityRule] = field(default_factory=dict)
    withheld: frozenset[str] = frozenset()    # "<entity>.<field>": never pulled, never written (D14)
    after_apply: Callable[[AfterApplyContext], Awaitable[None]] | None = None   # App B: finalise

class ScopeRows(Protocol):                    # the port: how the app finds rows
    async def find(self, entity: str, row_id: str) -> object | None: ...   # tombstones included
    async def parent_id(self, row: object, wire_key: str) -> str | None: ...
    references: Mapping[str, str]             # wire key → entity, for "names no row of this company"

async def sort_changes(scope, changes, rows: ScopeRows) -> SortedChanges   # (allowed, rejections, context)
def withhold(scope, change: dict) -> dict                                  # strips `withheld` from a pulled row
SyncScopeError                                                             # App B's SyncRefusedError, generic
```
- `sort_changes` is App B's minus the handover rules, which move
  into `guard`s. A change pointing at a refused new row of the same push is refused with it ("its
  parent was refused").
- The router stays the app's (App B: billing, demo, roles, the company pin).
- App A does not use it (one scope, its own rules). **Rec:** lift it with one app using it, as
  Marcel's P4 decision says; it is small, and a second app with scopes would start from it.

### 2.5 The P4 scopes (App B)

Each scope is a `SyncScope` over models that are already `SyncMixin` (§1.3); `estates.qr_iban` is
withheld in all of them (D14). The readable sets include what the pages show next to the rows
(units, buildings, the contact's name).

| Scope | Roles (as online) | Readable | Writable (create / update / delete) | Rules, and what stays online |
|---|---|---|---|---|
| `handover` (today) | `MANAGER_WRITE` | as today | as today | unchanged; its checks become `guard`s |
| `meetings` | `MANAGER_WRITE` | `owner_meetings`, `agenda_items`, `meeting_invitations`, `contacts`, `estates` | `agenda_items`: create (`title`, `sort_order`), update `resolution`, `minutes_text`; the vote rows (one per owner per item): create, update; `meeting_invitations`: update attendance only; `owner_meetings`: update `notes`, `status` → `in_progress` only | `meeting_uuid` fixed, a vote's `agenda_item_uuid` and `invitation_uuid` fixed; `votes_for/against/abstain` derived from the vote rows, never written (amendment below); a **completed** meeting's rows refused ("the minutes are approved; reopen it online first"), by the guard (a vote via its item to the meeting) and online (below); completing and reopening online; the invitations' other fields read-only (they send mail) |
| `meters` | `MANAGER_WRITE` | `meters`, `meter_readings`, `units`, `floors`, `buildings`, `estates` | `meter_readings`: create, update, delete, `handover_protocol_uuid` must be null; `meter_uuid` fixed | a reading inside a protocol is `handover`'s (and the reverse, `_check_reading`); a move across is a delete plus a create (D11); meters themselves (create, number, type) online |
| `maintenance` | `MANAGER_WRITE` | `maintenance_requests`, `work_orders`, `maintenance_schedules`, `unit_defects`, `units`, `unit_rooms`, `floors`, `buildings`, `estates`, `contacts` | `maintenance_requests`: create, update (`unit_uuid` fixed); `work_orders`: create (assign), update `status`, `completed_date`, `description`, `cost_estimate`, `actual_cost`; `maintenance_schedules`: update `last_performed`, `task_description`, `interval_months`, `responsible_contact_uuid`; `unit_defects`: create, update `status`, `description` | **costs and schedules offline** (Q6, settled): `after_apply` sets the request's `ASSIGNED` on a work order's create, as `assign_work_order` does online, and recomputes a schedule's `next_due` from `last_performed` + `interval_months` (`calc_next_due`) for every allowed change carrying `last_performed` or `interval_months`, from the stored row (idempotent; `found` is the live, already-applied row, so compare against the kit's before-snapshot or don't compare; App B build review 2, S5); schedules' create and delete online |
| `contacts` | `FINANCE_WRITE` | `contacts`, `contact_roles`, `addresses`, `units`, `estates` | `contacts`: update only `phone`, `mobile`, `email`, `notes` (the scope's `update` schema narrows the online superset `ContactUpdate`) | create, addresses, roles online (duplicates, the tenant's lease); `bank_accounts` never readable |

Rows in the round's order (D11). **Finding (settle check): costs and schedules have no online
writer today.** Online, the assign `POST` takes no cost (`AssignWorkOrderRequest`)
and the status `PATCH` sets only `status`:
nothing writes `cost_estimate` or
`actual_cost`, though the detail page shows them; and `create_schedule` /
`update_schedule` have no route and no frontend page. So in 0.46 the
cost fields and the schedules are written **through the copy** (queue, then sync, as the meeting
page; D16's REST-first seam does not apply), and App B adds a schedules list with "Done" (sets
`last_performed`) to the maintenance pages.

**Owner meetings: votes and minutes**
- **What a vote is.** A vote is three counts and a resolution on the agenda item
  (`votes_for/against/abstain`, `resolution`), not a ballot per owner; the minutes are
  `AgendaItem.minutes_text` and `OwnerMeeting.notes`. Weighted votes
  (`MeetingInvitation.ownership_share`) and attendance are not recorded today.
- **The double majority is recorded per owner** (amended 2026-10-19, Marcel: in App B's 0.46
  adoption, not a later round). A Stockwerkeigentümer resolution often needs both majorities, by
  head and by value quota (ZGB 712m with 647b ff.). App B records attendance on the
  `MeetingInvitation` (which already carries `ownership_share` and `proxy_contact_id`) and one
  vote row per owner per agenda item (SyncMixin, `updated_at` for LWW); the head and quota tallies
  are derived from those rows, on the server and on the device, and the plain counts become
  derived. The meetings scope's writable set gains the vote rows and the invitation's attendance
  (`meeting_uuid` / invitation fixed). App model and scope only: no kit change.
- **A vote's id is deterministic** (App B build review 2, S7): "latest wins" needs ONE row per
  owner per item, but two devices can create the same owner's vote. The id is `uuid5` over the
  agenda item's and the invitation's `sync_uuid`s, minted on the device, so both devices write
  the same row and whole-row LWW decides. (Random ids would give two votes, or a 500 on a unique
  (item, invitation) key.) The vote model is `SyncMixin` with `updated_at`; its references are
  `agenda_item_uuid` and `invitation_uuid`; the completed-meeting guard goes vote → item →
  meeting.
- **Conflicts on a vote: whole-row LWW, no merge (D2).** Each owner's vote on one item is its own
  row (since the 2026-10-19 amendment above), so two devices recording different owners never
  conflict, and the tallies are derived, never stored as a second truth; the latest edit to the
  same owner's vote wins and the other device gets the winner back in the same round. Two
  recorders entering the same owner's vote is the only real conflict. **Rec:** no lock and no dialog: one recorder per meeting by convention, the losing
  device shows the winner. A per-meeting "recorder" claim would be an online lock, which the
  meeting room cannot take.
- **Who may edit minutes offline:** whoever may online, `MANAGER_WRITE` (ADMIN, MANAGER). Owners have no account in App B (TENANT is the only non-staff
  role). An accountant cannot.
- **Approved minutes are final.** Completing sets `status = COMPLETED` and `minutes_approved_at`;
  the scope refuses any change to a completed meeting or its items,
  as a finalised protocol. **Finding (wider than drafted, App B's review):** online, none of
  `add_agenda_item`, `update_agenda_item` and
  `delete_agenda_item` checks a completed meeting, so approved minutes can be added to,
  edited and deleted online. App B refuses all three on a completed meeting (409, "the minutes are
  approved; reopen it first"), and `update_meeting` refuses a change to `notes` there too.
- **Completing is online only.** It approves the minutes (a legal record, ZGB 712m) with the
  server's time; an offline "complete" would stamp the device's clock and could lose to an office
  edit. The button says "Needs a connection". (Q7, settled.)
- **There is no page to record votes and minutes today.** The agenda form has title and
  description only; the agenda tab
  shows the counts and the minutes but nothing writes them; the
  schema accepts them. P4 includes a **recording page**
  ("meeting mode": per item the three counts, the resolution and the minutes as the chair
  announces them), on the copy only (D16), not on a shared computer (D15). This is the largest
  single part of P4 in App B.

### 2.6 Plaintext and scrubbing, per store

| Store | At rest | Never in it |
|---|---|---|
| Persisted query cache (P1) | plaintext, 24 h, per account and company | `DEFAULT_SCRUB_FIELDS` (`iban`, `qr_iban`, `default_qr_iban`, `signature_*`), the deny roots, files, mutations (`persistMutations: false`) |
| Sync copy (engine) | plaintext, per account and company, no `maxAge` (the queue must survive); none on a computer marked shared (D15) | the scope's `withheld` (D14; `estates.qr_iban` in every scope), `bank_accounts` (no scope reads it), everything no scope reads (invoices, payments, journal, leases' money beyond the rent shown on the lease row) |
| Sync copy, by design | `handover_protocols.signature_*` (D7), owner-meeting minutes and counts, contacts' phone/e-mail/notes, maintenance notes and costs | — |
| Photos (App B's own table) | the blob until uploaded | — |

- The copy's `rows` and `meta` go at sign-out; the queue stays (D15). The shared-computer choice
  keeps the query cache in memory, and **the engine does not start there** (D15, settled): no copy,
  no queue, so an office PC never holds contacts, minutes or notes.
- **Q8 (settled):** minutes and notes **may** be stored unencrypted on the device, like App A's data
  and App B's protocols today. They can hold personal data about owners and tenants; nothing more is
  done.

### 2.7 Sizes and the build in 0.46

**Sizes**
- **ui-kit** (`/sync`, plus the leaf utilities in `/offline`): **L**. `createSyncDb`,
  `createSyncEngine` (round, scopes, paging, refusals, rejections, backoff, the generation over
  every step, steps), `useSyncWorker`, `useSyncStatus`, `useSyncQuery`,
  `readLocalFirst`/`isOfflineError`/`writeLocalFirst`, `stampAfter`; a fake transport for tests
  (`sync/testing`). About 900–1200 lines with tests; `dexie` an optional peer of `/sync` only.
- **server-kit** (`sync.scopes`): **M**. `SyncScope`, `EntityRule`, `ScopeRows`, `sort_changes`,
  `withhold`, `SyncScopeError`; tests on an in-memory `ScopeRows`. About 300–400 lines. Additive to
  0.16.0 (not tagged yet).
- **App B**: **L+**. Server: handover onto the kit's scopes (S), `withheld` (XS), paging (S), four
  scopes with their rules and tests (M), the completed-meeting checks online (XS), idempotent
  `sync_uuid` on the P4 REST creates (S). Client: the handover copy onto the engine (M;
  the handover copy's offline test is the parity suite), the P4 page sets on `readLocalFirst`/`writeLocalFirst`
  (M), the meeting recording page (M), maintenance costs and the schedules list on the copy (S–M),
  the indicator (S), the shared-computer stop (XS).
- **App A**: none (it may take `stampAfter`/`isOfflineError` from `/offline`; not asked). **App C**:
  none.

**The build, in order** (each step reviewable alone; nothing ships until the release)
1. **server-kit** `sync.scopes` + `withheld` (M). App B moves `HANDOVER` onto it and withholds
   `estates.qr_iban` (the fix stands on its own, step 1 in App B).
2. **ui-kit** the leaf utilities (`stampAfter`, `isOfflineError`, `readLocalFirst`,
   `writeLocalFirst`) (S), then `/sync`: the store, the engine with its generation guard, and the
   hooks (L).
3. **App B** the handover copy onto the engine: Dexie v2 (`scope` on the outbox), `client_now`,
   paging, `lastSyncedAt`, the indicator always shown, the guarded sign-out, one engine per
   account and company, no engine on a shared computer; the legacy photo queue's drain kept (M).
4. **App B** **all five scopes in 0.46** (Q5, settled), in the round's order: `meetings` with its
   recording page and the online completed-meeting checks, then `meters`, `maintenance` (costs and
   schedules included), `contacts` (L in all).

### 2.8 For the reviews (as asked; answered in §2.9)

**App B**
1. §2.1: is anything wrong about the handover client or the server? Confirm the in-flight round at
   sign-out and the QR-IBAN in the copy.
2. D11: one request per scope in one round, or one request for all scopes (a wire change)? Is the
   scope order handover, meters, contacts, maintenance, meetings right?
3. §2.3: does the engine's API cover the handover client (photos as a `step`, `paused`, the
   banner from `rejected()`)? Anything it must not do?
4. D17: has prod run a build that only drains the legacy `"<app>-offline"` queue for a release, so
   it can go in your 0.46 adoption?
5. D16: are the online pages with `readLocalFirst`/`writeLocalFirst` right for maintenance, meters
   and contacts, or should any read the copy only?
6. §2.5 maintenance: costs and schedules online? Should marking a schedule done (`last_performed`,
   with `next_due` recomputed in `after_apply`) be offline?
7. §2.5 meetings: one recorder by convention, completing online only, invitations read-only, a
   completed meeting refused (and checked online too)? Attendance or weighted votes in this round?
8. §2.5 contacts: update of phone, mobile, e-mail and notes only, for `FINANCE_WRITE`?
9. §2.7: the sizes and the order; which P4 scopes fit 0.46?

**App A**
1. The engine is not for App A (§1.8 7). Do the leaf utilities (`stampAfter`, `isOfflineError`,
   `readLocalFirst`, `writeLocalFirst`) match yours closely enough to share, or should the kit's
   differ (App A's sealed-household branch stays yours)?
2. D13 backoff and D11's per-scope cursors: anything App A's experience says against them?
3. `holdCodes` / `blocked`: the engine keeps an unknown `refused.code` as `blocked` and sends it
   again only on `retryBlocked()`, as your client does. Right? (No:
   App A refuses the push whole, D10.)

**App C:** nothing (online-only, §1.4).

**For Marcel**
- Q1 D11: per-scope requests (no wire change) or one request with all scopes?
- Q2 D12: paging in App B now (recommended), or only when a pull grows?
- Q3 D14: withhold `estates.qr_iban` from `/sync` now, in 0.46 (recommended).
- Q4 D17: retire the legacy photo queue in App B's 0.46 adoption?
- Q5 §2.5: which P4 scopes must land in 0.46; may `meetings` slip a round if steps 1–3 are ready?
- Q6 §2.5: maintenance costs and schedules offline or online?
- Q7 §2.5: completing a meeting (approving the minutes) online only?
- Q8 §2.6: minutes and notes on the device in plaintext, like protocols?

### 2.9 Reviews and settle (2026-10-19)

**Marcel's answers** ("As reviewed")
1. **D10 narrowed:** the engine copies App A's SERVER rules and wire shapes only; App A's client
   policies (merge into the pending upsert, per-change blocked, `holdCodes`, the 800 ms debounce,
   `keepQueue`, backoff) are named as the engine's own (App B's), and App A's five corrections about its
   client are folded in.
2. **Q4/D17:** keep App B's legacy photo-queue drain in 0.46 (prod v0.11.0 never drained it).
3. **D16 creates:** the device mints one `sync_uuid`, sent by the REST and the offline path; the
   REST creates are idempotent on it.
4. **D15:** the engine guards every step (the photo upload too) with the sign-out generation; one
   engine per database (App B: per account and company).
5. **D15/Q8:** on a shared computer the engine does not start.
6. **Owner meetings:** attendance and one vote per owner per item, the head and quota tallies
   derived (ZGB 712m double majority; amended 2026-10-19 into App B's 0.46 adoption); add, update and delete of agenda items and the
   approved minutes are refused online after approval.
7. **Q5:** all five scopes in 0.46: handover, meetings, meters, maintenance, contacts (App B's order).
8. **Q3/D14:** withhold `estates.qr_iban` from `/sync` in 0.46 (`SyncScope.withheld`).
9. **Q6:** maintenance costs and schedules are offline. **Q8:** minutes and notes may be stored
   unencrypted on the device, like App A's data.
10. **Q1:** one request per scope (D11 as drafted). **Q2:** page App B's pull now (D12). **Q7:**
    completing a meeting is online only.

**Where each review point went** (each re-checked at App B 26a2eaa / App A 2cb460c1)

| Review | Point | Where |
|---|---|---|
| App B 1 | in-flight round at sign-out and the QR-IBAN confirmed (the draft's citation stands); the legacy queue drained only since v0.12.0 | §2.1, D17 |
| App B 1 | add/update/delete agenda items unchecked on a completed meeting | §2.5 |
| App B 2 | per scope agreed; the order; `write()` given the scope; a reading's move is delete + create | D11 |
| App B 3 | the generation guards the steps; one engine per database; `scopes()` per round; never retry `rejected` | D13, D15, §2.3 |
| App B 4 | prod on v0.11.0 (Deploy run 37601185934, before v0.12.0): keep the drain | D17 |
| App B 5 | a timed-out REST create duplicated: one device-minted `sync_uuid`, REST idempotent | D16 |
| App B 6 | costs and schedules online, schedule done next round; overruled (Q6): offline in 0.46, and no online writer exists today | §2.5 |
| App B 7 | meetings agreed; the double majority (ZGB 712m) out of this round; the page records announced results | §2.5 |
| App B 8 | contacts agreed; a citation corrected | §2.5 |
| App B 9 | meetings and meters first, the rest may slip; overruled (Q5): all five in 0.46 | §2.7 |
| App B + | no engine on a shared computer | D15, §2.6 |
| App A 1 | `refused` is one batch, no per-change status, billing hold sends nothing, no `retryBlocked()`; a line range corrected | D10 table, §2.8 |
| App A 2 | App A's `lastSyncedAt` is in memory only | D10 table |
| App A 3 | App A's `writeLocalFirst` shape (`gate()`, `mustNotUseRest`); only the order matches | D16 |
| App A 4 | D15: the budget-switch push and guard; a definitive 401 keeps mirror and outbox | D15 |
| App A 5 | App A's outbox append-only; the tail hold | D10 table |
| App A | the six engine defaults vs App A's client: narrow D10 | D10 (settled as narrowed) |
| App A | shared `/sync` shapes: additive only; `rejected` kept | D10 |
| App C | nothing asked (online-only, §1.4) | — |
