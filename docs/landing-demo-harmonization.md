# The public landing page and the demo — harmonisation plan

Led from ui-kit at Marcel's request (2026-10-07). It shipped in ui-kit **0.31** and
server-kit **0.5**, together with the settings round (`docs/settings-harmonization.md`).

It is built from a read-only audit of the three apps (2026-10-07; kept outside the repo),
App C's and App B's proposals, and App B's demo backend (local,
`feat/demo-backend`).
App A is the reference for the landing page and the demo. App B's backend settles
the gate's order and the read-only recipe.

It amends the legal round (`docs/legal-harmonization.md`) on robots and the sitemap
(§4.3), and builds on the sign-in round (`docs/auth-harmonization.md`): `is_demo`,
`name_incomplete` never for a demo, the nullable `refresh_token`.

## Status

The body says what the build does as of ui-kit 0.34.0 and server-kit 0.8.0; the reviews
and later rounds that amended a section are folded into it, and the table names them. The
snapshot of the three apps, the per-repo to-dos, the order and the reviews' list as
written are in [archive/landing-demo-history.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/landing-demo-history.md).

| § | Section | Shipped in | Amended by |
|---|---|---|---|
| 1 | Where each one stands | — (archived) | |
| 2 | Decisions | — | §10.5, §10.10 |
| 3 | Routes | ui-kit 0.31.0 | §10.10, §10.12; 0.31.1 (`RootEntry` waits for the session) |
| 4 | The landing page | ui-kit 0.31.0 | §10.8, §10.10; 0.31.1 (`demoHref={null}`) |
| 5 | The demo | ui-kit 0.31.0, server-kit 0.5.0 | §10.1–§10.3, §10.7; 0.31.1 (the signed-out steps, §5.5); round 0.34 (auth §11: the session refresh ends a demo) |
| 6 | The backend | server-kit 0.5.0 | §10.4–§10.6, §10.11 |
| 7 | What the kits add, what stays app-side | ui-kit 0.31.0, server-kit 0.5.0 | §10.9 |
| 8 | Per repo | — (archived) | |
| 9 | Order | — (archived) | |
| 10 | Settled after the reviews | — | index; folded items point to their § |

## 1. Where each one stands

Moved to [archive/landing-demo-history.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/landing-demo-history.md): the three
apps' landing pages, SEO and demos before the 0.31 round, and what the kits had then.

## 2. Decisions (Marcel, 2026-10-07)

1. **Every app gets a public landing page at `/`**, App A's way.
   - App B gets one (it had none).
   - App C's `/` becomes the landing, and its dashboard moves (§3.1).
2. **"Request access" is a mail to `support@<domain>`**, answered with an invitation.
   There is no request form or table. All three apps are invitation-only, so this is the
   primary call to action everywhere.
3. **Two demo models:**
   - **R, read-only shared:** App A and App B. One pre-filled shared dataset that a
     throwaway demo user can look at but not change.
   - **S, read plus own sandbox:** App C. The demo user reads system-owned worked
     examples and may create or copy work of its own, which is deleted with the demo
     account.
4. **A demo user who is later invited starts fresh.** Nothing carries over from the demo.
5. **The countdown runs to the demo account's end: 24 hours.** The demo session
   therefore lives as long as the account (§5.3), not 60 minutes.

Settled by the kit in the draft, and kept by the reviews:

6. **A disabled demo answers 404** (`demo_disabled`), as App B has it: it is "not
   there", not "forbidden". **The switch is off by default** in server-kit; App A sets
   it on in its environment.
7. **A new demo may start after one ends**, within the per-IP limit.
8. **Seeding never runs on the request path.** A deploy step or a one-off job fills the
   demo data. Until it has run, the mint answers 503 `demo_not_ready`.
9. **A demo user can't add a way in or out:** passkeys, API tokens, 2FA, E2EE
   enrolment, email or password change, deletion and the account export are all refused
   (§6.4). The app's own data exports stay allowed.
10. **"Demo" means the demo session and the shared demo data it shows**, never the
    blur toggle: App A renames that (its old "demo mode") to "Presentation mode".
    App A's "Load demo data" and "Preview demo" for signed-in users keep their
    names.
11. **Landing colours come from the kit's tokens** (`--brand` and so on). App A's
    teal may shift slightly where it was hard-coded.

## 3. Routes

### 3.1 The table

| Path | Who | What |
|---|---|---|
| `/` | no session | the landing (indexed, canonical `/`) |
| `/` | a session (real or demo) | **resume**: the last visited page if it isn't `/`, else the app's home |
| `/welcome` | anyone | always the landing, canonical `/`. The brand link points here when signed in |
| `/demo` | no session, or a demo session | start a demo, or continue the live one (§5.2). noindex, robots Disallow |
| `/demo` | a real session | back into the app (`RedirectIfAuthed`) |
| `/demo/ended` | anyone | the demo's end page (§5.5). noindex |
| `/login`, `/register`, the app's invitation pages | a demo session | **shown**, not redirected (§5.6). A real session is redirected (`RedirectIfAuthed`) |

**The app's home after the move:**
- App A: `/budget` (unchanged).
- App B: `/dashboard` (unchanged).
- **App C:** the dashboard moves from `/` to **`/dashboard`**. Its public tools
  (`/control`, `/steering`) stay public and keep their nav entries. A signed-out
  visitor at `/` sees the landing, which links the public tools from their feature rows
  ("Open — no account needed"), not from the header.

While the app is still restoring a session, `RootEntry` takes `session="loading"` and
shows its `loading` (default: the kit's `LoadingState`) instead of guessing (0.31.1).

### 3.2 Resume (App A's `RootEntry` and last-visited page)

- The last visited page is kept on the device (`<app>.lastVisitedPage`). It is written
  on every route change except the excluded paths: `/`, `/welcome`, the auth pages,
  `/demo*`, legal pages (`DEFAULT_LAST_VISITED_EXCLUDES`), the 404, plus the app's own
  through `exclude` (App A `/banks/callback`, `/join`, `/share-target`). The 404 has
  no path of its own: `useLastVisitedPage` runs inside the signed-in layout and never
  sees it.
- The invitation pages are each app's own: App A `/register?invite=<token>` and
  `/join?token=<token>`; App B and App C as built in the sign-in round.
- `?next=` is honoured only for a safe same-origin path (`safeNextPath`).
- The PWA's `start_url` is `/`, so opening the installed app resumes too.

## 4. The landing page

### 4.1 Structure

One page, top to bottom (App A's):

1. **`PublicHeader`**: the brand (logo and name), `LanguageMenu`, `ThemeToggle`, and the
   actions for the visitor's state:

   | State | Actions |
   |---|---|
   | no session | "Sign in" (secondary; hidden below sm), **"Request access"** (primary) |
   | a demo session | "Continue the demo" (secondary), **"Request access"** (primary) |
   | a real session | **"Open app"** (primary) → the resume target |

   The same header serves the auth pages, the legal pages and the 404, as in App A.
2. **`Hero`**: an optional badge ("Beta"), the `h1`, a subtitle, the action pair
   (**"Request access"** and **"Try the demo"**; "Open app" for a session), a trust line,
   and a visual. An app without a demo passes `demoHref={null}`, and "Try the demo" is
   left out (`LandingActions`, so `Hero` and `CtaBand` alike).
3. **`FeatureRows`**: two to four rows, alternating sides. Each has an icon eyebrow, an
   `h2`, a description, up to three bullets, and a visual.
4. **`TrustStrip`**: three or four items (icon, `h3`, one sentence): hosting, security,
   data ownership, sharing.
5. **`CtaBand`**: an `h2`, a subtitle, the same action pair.
6. **`PublicFooter`**: the kit's `LegalFooter` with the app's tagline.

- **Visuals are decorative** (`aria-hidden`): mock UI drawn with kit tokens, never
  screenshots with real data. **Amounts in a mock use the demo data's currency**, so the
  landing matches what "Try the demo" opens (App A: EUR). The JSON-LD's price is the
  product's (App A: CHF), and its `@type` is the app's choice (App A writes
  `WebApplication`).
- **Words:** the kit owns the generic ones (Sign in, Request access, Try the demo, Open
  app, Continue the demo, Beta). The marketing copy is the app's, in every language it
  ships.
- **No cookie banner, no tracking pixel.** Analytics stays as each app has it (§6.6).

### 4.2 "Request access" (§2.2)

- A `mailto:support@<domain>` link with a subject in the visitor's language ("Access to
  <App>") and a short body template ("Name:", "Company:" for App B, "What would you
  use it for:").
- Mail routing to Marcel is live on all three domains (0.30).
- **When an app opens registration later**, the same slot becomes "Get started" →
  `/register`. The kit's `PublicHeader` / `Hero` take `access: {kind: "request", email}`
  or `{kind: "register", href}`.
- **The same `access` reaches the sign-in page**: `SignInForm`'s "Create an account"
  link becomes "Request access" for an invitation-only app.

### 4.3 SEO, robots and the sitemap

- **The landing calls `usePageSeo`** (lifted from App A, same API):
  - `canonicalPath: "/"` on both `/` and `/welcome`;
  - the title, the description, and the JSON-LD (the app writes it, `@type` included,
    §4.1).
  It restores everything on unmount.
- **One URL for all languages** (`/`). The page renders in the visitor's language. There
  are no per-language URLs and no hreflang.
- **`index.html`'s static description and `og:` tags equal the default language's
  strings**, so a crawler that doesn't run scripts sees the same words.
- **The SEO test, in every app** (the kit's `seoCopyProblems`, §7.1):
  - for every shipped language: title ≤ 60 characters, description ≤ 155;
  - the description doesn't open with the title's tagline;
  - the parity with index.html above.
- **noindex** (`useNoIndex` plus `X-Robots-Tag` from Caddy): the auth pages, the legal
  pages, the 404, **`/demo` and `/demo/ended`**.
- **robots.txt (amends the legal contract, legal §3.2):**
  - `Disallow: /demo$` and `Disallow: /demo?`, because rendering `/demo` creates a user.
    Not the plain prefix `/demo`: that would also block `/demo/ended`, whose noindex a
    crawler must be able to fetch (`$` and `?` are RFC 9309 patterns);
  - the token routes (`/verify-email`, `/reset-password`, the invitation links), and
    `/api/`;
  - never the noindex pages: a crawler must fetch them to see the noindex.
- **sitemap.xml** lists only the indexable public pages:
  - App A `/`;
  - App B `/`: its landing made `/` indexable, so it serves a sitemap after all
    (legal §3.2);
  - App C `/`, `/control`, `/steering`.

### 4.4 Other public pages: `PublicPage` (ui-kit 0.51)

(Marcel, 2026-10-26.) A public page that is neither the landing nor a legal page — App A's
regional price snapshot at `/prices`, the next public page in App C — is drawn in
the kit's `PublicPage`: the same frame `LegalPage` has (the app's public header, a column,
the public footer), without the legal parts.
- **Header:** the app's `PublicHeader`, the one the landing shows. **Footer:** `PublicFooter`
  by default, so the three legal links are on the page (legal §3.3).
- **Column:** `max-w-6xl`, the landing's sections' width, so a link from a feature row lands
  on a page whose edges line up; `width="prose"` is the legal pages' reading column.
- **Above the content:** an optional back link, the `h1`, a description and the page's own
  controls (`actions`, beside the title from `sm` up).
- **`seo` is required**, with no default: `{ canonicalPath, title?, description?, jsonLd? }`
  (`usePageSeo`, §4.3) for a page to be found, `"noindex"` for one to keep out (a 404, a link
  sent to someone), `null` only for a preview inside another page. A page to be found also
  goes into the sitemap and its copy into the SEO test (§4.3).
- **A link to it** from the landing goes into a feature row's `description` (App A: the
  "understand" row), not into the trust strip or the footer's legal row, whose links are
  announced as the legal ones.
- **The footer's own row** (ui-kit 0.55): an app's other public pages — a changelog, a
  status page, the docs — go in `siteLinks` on `PublicFooter` / `LegalFooter`, a row above
  the legal links with their look, in a `<nav>` of its own named "More pages"
  (`landing.siteNavLabel`, all seven languages). A `landing` word: no legal wording moves.

## 5. The demo

### 5.1 Starting it

`POST /auth/demo-session {locale?}` → **201** `TokenResponse`, with `refresh_token: null`
and **`expires_at`**. The checks run in this order (App B's):

| # | Check | Answer |
|---|---|---|
| 1 | the switch is off | **404** `demo_disabled` |
| 2 | the per-IP window (5 per hour) | **429** `demo_rate_limited`, `Retry-After` |
| 3 | delete stale demo users (§5.7), **at most the 20 oldest** | — (runs on every start) |
| 4 | the live cap (500), counting only demo users **younger than the maximum age** | **429** `demo_capacity`, no `Retry-After` |
| 5 | the demo data is missing (§2.8) | **503** `demo_not_ready` |
| 6 | mint the user and the session | 201 |

- **The IP is counted from the right**: `client_ip(headers, peer, trusted_hops=N)`
  (server-kit), where N is the number of proxies the app runs behind. Never the
  left-most `X-Forwarded-For`, which the client writes: a random header would bypass the
  per-IP window, and 500 starts would close the demo for a day.
- **The cap counts live users only**, so a user the reap can't delete doesn't hold a
  place for ever.
- **"Ready" means the demo data exists in any version**, not only the current one, so a
  deploy that changes the seed (or App A's monthly restatement) never answers 503
  in between.
- **The user:**
  - email `demo+<32 hex>@demo.<domain>`. The `demo.` subdomain has no MX and no routing
    rule, so nothing can ever reach it;
  - a random password nobody holds;
  - pre-verified, `is_demo = true` (indexed);
  - first name "Demo" (`DEMO_FIRST_NAME`), no last name. **Every app MUST pass `is_demo`
    to `name_incomplete(first, last, is_demo=…)`** (server-kit 0.4), or every demo would
    get the complete-your-name prompt. On `UserResponse` that is an override of
    `name_completion_exempt()` returning `is_demo`;
  - the locale from the body (canonical, §6.2 of the settings contract).
- **Model R:** App A gives a viewer share on the system demo budget; App B makes
  the user an ADMIN of the shared demo company. **Model S:** App C makes a MEMBER with
  viewer grants on the worked examples (§5.4).

### 5.2 The page `/demo` (the kit's `DemoStart`)

- It starts the demo **once**, StrictMode included (App A's ref guard), and shows "Starting
  the demo…". The kit's `ServerWakeNotice` covers a cold start (watch
  `/auth/demo-session`).
- **On 201:** it stores the session and replaces to the app's home.
- **A live demo session:** it continues (to the resume target) instead of starting
  another.
- **Refusals:**
  - `demo_rate_limited`: "Too many demos from this network. Try again in N min." (from
    `Retry-After`);
  - `demo_capacity`: "The demo is full right now. Try again later.";
  - `demo_disabled` and `demo_not_ready`: "The demo isn't available right now.";
  - anything else: the kit's generic error.
  Each one offers "Request access" and "Back to the start page". There is no fallback to
  `/register`: registration is invitation-only.

### 5.3 The session (§2.5)

- **The demo's access token lives until the demo account's end:** `created_at` plus the
  maximum age (24 h). There is no refresh token. `expires_at` in the `TokenResponse`, and
  `demo_expires_at` in `/auth/me`, say when.
  - Not a 60-minute token: one that ended at 60 minutes while the countdown showed 23 h
    left would contradict the banner, and a refresh token would add a second credential
    to a throwaway account.
  - The risk stays small: a demo user can't write (model R) or can only write its own
    throwaway sandbox (model S), and can't add any way in (§6.4).
  - There is no `demo_session_token_minutes` setting.
- **The client keeps the demo session across a reload.** App B holds its access token
  in memory and rehydrates from the refresh token, so a demo would be lost on every
  reload. It stores the demo's access token (and only the demo's) under a key of its
  own (`<app>.demoSession = {access_token, expires_at}`), read when there is no
  refresh token. Its 401 → refresh path skips a demo.
- **The 24-hour token ships only together with the refusals of §6.4**, in the same app
  release. Without them a demo token can create API tokens, register passkeys, enable
  2FA and subscribe to push, and a day-long token makes that worse.
- **The countdown and the end are the client's**, from `expires_at`. It never decodes the
  JWT.

### 5.4 Inside the app

- **`DemoBanner`**, a kit `AlertBanner` strip under the top bar on every page:
  - "Demo · 23 h 12 min left" (minutes only in the last hour; the warning tone in the
    last 10 minutes);
  - one line on the model: R "You're looking at sample data. Changes aren't possible.",
    S "Your own work is deleted when the demo ends.";
  - **"Request access"** (the mailto) and **"Sign in"**.
  It can be collapsed for the session, never hidden for good.
- **Model R:** the kit's `WriteLockProvider locked` with the reason "Not possible in
  the demo." Every control that writes already opts in with `commit`. A refused write
  (`demo_read_only`) shows no toast; the lock already explains it.
- **Model S (App C):**
  - the worked examples are owned by a **system account** and reach the demo user
    through viewer grants (a "Demo" team, App C's choice). They are filled by a deploy step
    or job, never per request;
  - the demo user creates and copies its own work ("Copy to my account" included). It
    owns those rows, which cascade when the user is deleted;
  - sharing, inviting, teams and feedback are refused (§6.4);
  - **the "Demo" team is a system team**: hidden from `/teams` and `/admin/teams`, and
    closed to demo users like every team, since its member list would show every live
    demo. One membership row per demo user (it cascades at the reap) and one viewer
    grant per worked example, made once by the convergence step. "Copy to my account"
    works through it, because it is a read grant;
  - "ready" means: the system account exists and the team holds its grants.
- **App A:** its `PreviewBanner` skips a demo user, who gets `DemoBanner` instead; it
  stays for a **real** user previewing the demo budget. A demo user is **pinned to
  viewer**, whatever `demo_editable` says: an editor's rows block the reap (§5.7).
  `enter_preview` grants demo users viewer, and the admin's "editable" switch skips
  them.

### 5.5 The end

- At `expires_at`, or on **a 401 from an authenticated request while the session is a
  demo**, the client clears the session and replaces to **`/demo/ended`**, never to
  `/login`. **The signed-out sign-in steps are excluded** (0.31.1, App A): a demo may
  open `/login` (§5.6), and a wrong password there answers `401 invalid_credentials`,
  which must not end the demo.
  - With the kit's session refresh (auth §11, ui-kit 0.34) this is built in:
    `createSessionRefresh`'s `isDemo` makes a demo's 401 end the session with no refresh
    tried, `onEnded({ demo: true })` is where the app clears it and replaces to
    `/demo/ended`, and `isSignedOutStep` (`src/lib/session-refresh.ts`) is the list of
    signed-out steps whose 401 never ends anything. A request sent for an older token is
    replayed with the current one instead.
- **`DemoEnded`** (on `AuthLayout`, noindex): "The demo has ended.", one line ("Sample
  data is reset regularly; your own work from the demo is deleted." for model S), and
  three actions: **"Start a new demo"** (`/demo`), **"Request access"**, **"Sign in"**.
- The server deletes the user at the next reap (§5.7). Nothing is kept.

### 5.6 From the demo to an account (§2.4)

- `RedirectIfAuthed` lets a **demo** session through to `/login`, `/register` and the
  invitation page. A real session is still redirected.
- **A successful sign-in or registration replaces the demo session.** The client drops
  the demo token first and doesn't sign it out: the demo user is reaped anyway, and a
  logout POST would cost a request for nothing.
- **Nothing carries over** (§2.4). The demo's sandbox (model S) is not offered for
  import.
- An invitation sent to someone who once used the demo is an ordinary invitation. The
  demo user has no real address, so there is no link to make.

### 5.7 The reap

- **Who:** `is_demo AND created_at < now - max_age` (24 h), the same instant the token
  ends.
- **How:** first delete or detach every row that would block the user's deletion, then
  delete the users. Each app lists its rows:
  - App A: shares and comments. Pinning demo users to viewer (§5.4) keeps the
    list short; the reap test must create every row a demo user still can;
  - App B: sessions and audit rows (a sign-out is logged), feedback and contact links
    set to null;
  - App C: one `DELETE` (the sandbox cascades).
- **When:** on every demo start (§5.1 step 3) in every app, and **also** in a scheduled
  job where the app has a job runner (App A's `demo_cleanup`). App B and
  App C have none (App C's deletion went to `operator` mode on
  2026-10-07), so they reap on start only. Reaping on start keeps the live cap honest when the job is
  late. **A start reaps at most the 20 oldest**; the job, or the next starts, take the
  rest.
- **One reap is one transaction per user** (a savepoint per user inside the start's
  request), so one bad row can't roll back the whole batch and close the demo at the
  cap. It is logged as a count, never per address.
- **A test in every app:** create a demo user, let it do everything the model allows,
  age it past the maximum, reap, and assert the user is gone.

## 6. The backend

### 6.1 Settings (server-kit `DemoSettings`; App A's names)

| Setting | Default |
|---|---|
| `demo_session_enabled` | **false** (§2.6) |
| `demo_user_max_age_hours` | 24: the account's life and the token's (§5.3) |
| `demo_session_max_live` | 500 |
| `demo_session_rate_max` | 5 (0 or less turns the per-IP window off) |
| `demo_session_rate_window_seconds` | 3600 |

plus the app's own (App B `demo_company_slug`). There is no
`demo_session_token_minutes` (§5.3).

### 6.2 The codes

All are answered as `{detail, code}` (auth §5, `install_contract_error_handlers`):

| Code | Status | When |
|---|---|---|
| `demo_disabled` | 404 | the switch is off |
| `demo_rate_limited` | 429 + `Retry-After` | the per-IP window |
| `demo_capacity` | 429 | the live cap |
| `demo_not_ready` | 503 | the demo data isn't there |
| `demo_read_only` | 403 | model R: any write |
| `demo_refused` | 403 | either model: an action a demo never may (§6.4) |

The kit knows them (`DemoErrorCode`, read by `authErrorCode` / `isAuthError`).

### 6.3 Model R: read-only in two layers (App B's recipe)

1. **At the auth dependency:** for a demo user, every method other than GET, HEAD and
   OPTIONS is a 403 `demo_read_only`, except **the app's allow-list**: App B
   `POST /api/v1/auth/logout`; App A `POST /api/v1/assistant/ask` and
   `DELETE /api/v1/assistant/threads/{id}` (the per-demo assistant budget of §6.4; it has
   no logout route). An app that answers a demo's crash report with 202 `stored: false`
   instead of using the kit's crash reporter `suppress` also lists
   `POST /api/v1/feedback/crash` (App A). The entries are the **full request path**,
   prefix included, since that is what `demo_write_allowed(method, path, allow=…)`
   matches. It makes the decision, with an empty default; the app's `get_current_user`
   calls it.
2. **At the database:** the demo's requests run in a read-only transaction (Postgres
   `SET TRANSACTION READ ONLY`, kept for every later transaction of the request by an
   `after_begin` listener). A write hidden in a GET then fails at the database. This is
   a documented recipe, not server-kit code: the kit has no SQLAlchemy.

A test sends every plain GET route as a demo user and expects no 5xx.

App A's RLS and viewer share are its database layer. It adds layer 1, so a write the
role check misses is still refused.

### 6.4 Never for a demo user (both models)

Answered with 403 `demo_refused` (`refuse_demo(user.is_demo, what)`), or silently skipped where
noted. **Layer 1 of §6.3 catches only writes**, so every route below that reads by GET
(the account export, for one) calls `refuse_demo` itself, and the app's demo test sends
each of them.

- **Mail of any kind:** reset, verification, notices (skipped silently: the reset
  answers as usual);
- **Ways in and out:** passkeys, API tokens, 2FA, E2EE enrolment, email or password
  change, account deletion, **the account export** (`GET /auth/me/export`). The app's
  own data exports stay allowed: they are reads of sample data and part of trying the
  product (App C's curve exports, App A's `/export/*`);
- **The account's language:** not refused, but never written. The client keeps a
  demo's pick on the device (settings §6.2);
- **Outside contact:** feedback and its attachments (a crash report answers 202
  `stored: false`), support and chat, push subscriptions;
- **Uploads** of any kind (model S included);
- **Billed AI:** refused, unless the app sets its own per-demo budget (App A's
  assistant, 5 a day, 200 a day across all demos);
- **Expensive reads** (rendering, large exports): a per-demo budget through the kit's
  limiter keyed by user id, or refused. App B renders its PDFs with LaTeX on GET
  (about a second of CPU each) and gives a demo 20 an hour;
- **Roles and money:** the reviewer role, billing, invitations, sharing and teams;
- **Model R:** creating top-level containers (a budget, a company);
- **Admin actions on a demo user** (App A's mail, plan, password change).

### 6.5 Hidden from lists and counts

- Demo users are left out of every user list, the admin roster included. An admin may
  show them with a filter (App A's `include_demo`, with a "Demo" chip).
- They are left out of user, login and product metrics, out of support recipients, and
  out of App C's transfer recipients. The 0.30 admin actions refuse a demo target.
- **The crash reporter suppresses a demo session** (`suppress: isDemoSession`). App B's
  would otherwise get a 403 on every crash POST.

### 6.6 Analytics

Where an app has page analytics (App A's Plausible proxy, on in production), a demo
session sends **no page views**: the client sets Plausible's `plausible_ignore` in
localStorage for the demo's lifetime. The backend sends one "Demo started" event at
the mint. Landing views before the demo count as usual.

## 7. What the kits add, what stays app-side

### 7.1 ui-kit 0.31

**Landing** (main entry; `src/landing/`):
- `PublicHeader({brand, homeHref, session: "none" | "demo" | "user", access, signInHref,
  openAppHref, demoHref, languageMenu, themeToggle, labels})`, built on `TopBar` and
  `TopBarBrand`, with the app's language menu and theme toggle (also in `./shell`);
- `Hero`, `FeatureRows` / `FeatureRow`, `TrustStrip`, `CtaBand`, `PublicFooter`;
- `accessAction(access, labels?)` and `useAccessAction`: the mailto (subject and body in
  the language) or the register link;
- `LandingActions`: the action pair for the session state, used by `Hero` and `CtaBand`;
  `demoHref={null}` leaves the demo out (0.31.1).
- `SignInForm access`: its "Create an account" link becomes "Request access" (§4.2).

**SEO:**
- `usePageSeo({canonicalPath, title?, description?, jsonLd?})`, App A's verbatim;
- `seoCopyProblems({title, description, brand}, {maxTitle: 60, maxDescription: 155})` and
  `metaContent(html, selector)`, for the app's test.

**Routing** (main entry and `./shell`):
- `RootEntry({session, resumePath, landing, home, loading})`, `session` `"loading"` while
  the app restores one (0.31.1);
- `RedirectIfAuthed({session, allowDemo, fallback})`;
- `useLastVisitedPage({key, exclude, enabled})`, `readLastVisitedPage`,
  `clearLastVisitedPage`, `DEFAULT_LAST_VISITED_EXCLUDES`, `safeNextPath`, `NEXT_PARAM`.

**Demo** (`src/demo/`):
- `DemoStart({start, onStarted, access, backHref, labels})`: §5.2;
- `DemoBanner({expiresAt, model: "read-only" | "sandbox", access, signInHref, onEnded})`:
  §5.4, with `useDemoCountdown(expiresAt)` (`demoCountdown` for the pure reading);
- `DemoEnded({restartHref, access, signInHref, model})`: §5.5;
- `DemoErrorCode` (`src/auth/auth-errors.ts`), and `isDemoSession(me)`, which reads
  `is_demo` or `isDemo`.

**Labels:** new `landing` and `demo` namespaces in seven languages, kit words only.

**Showcase:** a **Landing & demo** page (App chrome group): a sample landing
("Ada's Garden Planner", synthetic), the three header states, `DemoStart`'s refusals,
the banner at 23 h / 50 min / 4 min, and `DemoEnded`.

### 7.2 server-kit 0.5

`eifi1_server_kit.demo`:
- `DemoSettings` (§6.1);
- `DemoGate(settings, reap_limit=20).admit(ip, *, reap, count_live, is_ready)`: the order
  of §5.1 around the app's three async callbacks (`reap(cutoff=, limit=)`,
  `count_live(cutoff=)`, `is_ready()`), using a per-IP `Budget(5, 3600)` from the
  settings; it answers a `DemoAdmission(now, cutoff, reaped)` or raises `DemoError` with
  the code, status and `Retry-After`;
- `client_ip(headers, peer, *, trusted_hops)` (§5.1), for the demo window and every
  other per-IP limit. It lives in `eifi1_server_kit.limiter`, beside the limiter;
- `demo_address(domain)`, `is_demo_address(email, domain=None)`, `demo_password()`,
  `DEMO_FIRST_NAME`;
- `demo_expires_at(created_at, settings)` and `stale_cutoff(now, settings)`;
- `demo_write_allowed(method, path, allow=…)` (§6.3) and `refuse_demo(user_is_demo, what)` →
  `DemoError("demo_refused")`;
- `DemoErrorCode`; `DemoError` is answered by `install_contract_error_handlers`.

In `auth`:
- `TokenResponse.expires_at: datetime | None`;
- `UserResponse.demo_expires_at: datetime | None`.

### 7.3 App-side

- The demo data and its seeder, never on a request (§2.8): App A's demo budget (out
  of `enter_preview` **and** out of a signed-in user's `POST /budgets/preview`; its
  `demo_cleanup` job reaps, then converges, and Cloud Build runs it once after each
  deploy), App B's `demo_company`, App C's worked examples in its migrate job after
  `alembic upgrade head`.
- The access mechanics: App A's RLS and shares, App B's company ADMIN and read-only
  transaction, App C's grants and sandbox.
- The refusals at each route (§6.4), the reap's row list, the job wiring.
- The landing copy, the visuals, the JSON-LD, robots, the sitemap, Caddy headers.

## 8. Per repo

Moved to [archive/landing-demo-history.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/landing-demo-history.md): the 0.31
round's per-repo to-dos for the three apps, all adopted.

## 9. Order

Moved to [archive/landing-demo-history.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/landing-demo-history.md): the order the
0.31 round shipped in (the kits first, then each app).

## 10. Settled after the reviews (2026-10-07)

The reviews' items keep their numbers, which the code cites. An item that amended a
section above is folded into it and points there; an item that is a rule of its own
stands here. The reviews' wording is in
[archive/landing-demo-history.md](https://github.com/Eifi1/ui-kit/blob/525612e4baa0daf8dc975dca2ac6a9b90bb804ac/docs/archive/landing-demo-history.md).

1. **24 hours for the account and the token**, only together with the refusals → §5.3.
2. **The gate** (readiness, the live cap, the IP from the right, 20 reaped per start)
   → §5.1, §5.7.
3. **Every app passes `is_demo` to `name_incomplete`** → §5.1.
4. **The allow-list of layer 1 is the app's** → §6.3.
5. **GET routes on the never-list refuse explicitly; app data exports stay allowed;
   expensive reads get a budget** → §6.4.
6. **A demo's language pick stays on the device** → §6.4.
7. **App C's "Demo" team is a hidden system team** → §5.4.
8. **robots: `Disallow: /demo$` and `/demo?`** → §4.3.
9. **The seeder** → §7.3; App A's scheduler time → archive.
10. **Wording** → §2 (decision 10), §3.2, §4.1, §4.2.
11. **Analytics** → §6.6.
12. **The public tools, from the feature rows only** → §3.1.
