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
