# Adopting `@eifi1/ui-kit` 0.67

ui-kit 0.67 is kit round A of the inventory of 2026-11-30 (`vorschlag.md`, Marcel: "Gehe alle an"): the
parts that two or more apps had built for themselves move into the kit, together with server-kit 0.33's
backend half. Rule (Marcel): a part comes into the kit once a second app is likely to need it.

## Behaviour changes (no edit needed)

- **The session is renewed ahead** (A12). `createSessionRefresh` — and so `@eifi1/ui-kit/accounts`' client —
  renews an access token that runs out within a minute BEFORE the request goes out, and the rest of a burst
  waits for that one renewal. keksdose's production showed the cost of renewing only on a 401 (2026-11-30):
  after a pause, the page's whole burst went out with the expired token, 11 of 15 requests answered 401 and
  went again, and a cold server instance took the burst twice. The expiry is the JWT's `exp`, which every
  app's access token carries; `expiresAt` reads another token, `renewAheadMs` sets the margin (`0` turns it
  off). Once per token: a renewal ahead that comes to nothing (offline, a 5xx) leaves the requests to the 401
  path, as before, and a token the server has just issued that already looks due (the device's clock runs
  ahead, a shared device's session is ending) turns it off for the tab. An app test that sends an expired
  JWT and expects the 401, the refresh and the replay now sees the refresh first and no 401; pass
  `renewAheadMs: 0` there, or assert the new order.

## New

- **`routerLink`** (A13) — react-router's `<Link>` as the kit's link, the line all four apps wrote
  themselves: `<UiKitProvider linkComponent={routerLink}>`. Replace your own (`app/router-link.tsx` in
  Kurvenschmiede and Staunlabor, `RouterLink` in keksdose's `shared/i18n/kit-labels.tsx` and kastlan's
  `app/providers.tsx`) with the import, and hand it to your test harness's provider too. Not the provider's
  default: outside a Router, or under a `vi.mock("react-router")` without `Link`, a router link throws.
- **`describeApiFailure(error, labels, options)` and `useDescribeApiFailure()`** (A14) — a failed request to
  the app's own API as one sentence in the reader's language, Kurvenschmiede's `apiErrorMessage` for every
  app (keksdose's `extractApiErrorMessage`, kastlan's `serverDetail`, Staunlabor's `apiErrorMessage`). No
  answer → offline or a timeout; a request the refresh could not get through → offline; a signed-in 401 → the
  session has ended; 429 with the wait; a 5xx → the server's fault with its `error_id` ("(reference e-7f3a)",
  server-kit 0.33's handlers send it); a 422 → its first three field errors, path first, and how many more; a
  `detail` sentence → the server's own words; else by status (403, 404, 409, 413, `rejected`). Coded
  refusals first: billing's ten codes (the hook passes the provider's `billing` words), then your `appCode(code,
  body)`. An error that is no HTTP failure at all is the call site's `fallback`, never its `message` (keksdose's
  rule: "locked" is nothing a reader can act on). Words: the new namespace `apiFailure`, in all seven
  catalogues; offline, timeout, the server's fault, the throttle and the session's end read as `accountFailure`
  says them. The account routes' refusals stay `describeAccountFailure`'s: chain it in `appCode` where one
  call covers both.
  - Kurvenschmiede: `shared/api/client.ts` `apiErrorMessage(error, fallback)` becomes
    `describeApiFailure(error, kitLabels(i18n.language).apiFailure, { billing, appCode, fallback })`, with
    `refusalMessage` as `appCode`; its `error.status.*`, `error.with_id` and `error.and_more` keys can go. One
    difference: a 5xx now says the kit's "Something went wrong on the server…" with the reference, where it
    showed the server's `detail`.
  - keksdose: `extractApiErrorMessage` keeps its `REFUSAL_KEYS` as `appCode`; the rest is the kit's.
  - Staunlabor, kastlan: replace `apiErrorMessage` / `serverDetail` at the toasts.
- **ESLint rule `@eifi1/ui-kit/text-size`, in `configs.recommended`** (A15) — the two text-size rules every
  app copied into `eslint.config.js` in 0.32 (`ARBITRARY_PX_MEDIA`, `PX_FONT_SIZE` and their four
  `no-restricted-syntax` selectors, md5-identical in all four), as one kit rule. Every app is at zero, so the
  bump fails nothing: delete the two constants, their messages and the four selectors (keep the rest of
  your `no-restricted-syntax`). One difference: `recommended` skips tests, as it does for `role-utilities`.
