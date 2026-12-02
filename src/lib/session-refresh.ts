/**
 * Renewing a session when the access token runs out: the client half of
 * docs/auth-harmonization.md §11 (round 0.34 C7, KS U6), lifted from keksdose's
 * `refreshOnce` (Kurvenschmiede's is the same, line for line) and corrected where the
 * three apps' reviews found it wrong. It ends kastlan's sign-out over a network blip (B3).
 *
 * THE KIT OWNS THE RULE, THE APP OWNS THE CALL (§11.2, decision 1). The kit decides when
 * to refresh, who waits, what a failure means, when the session is over and whether a
 * renewal may still be stored. The app keeps its endpoint, its token storage, its
 * sign-out and where it navigates, and hands them in as {@link SessionRefreshOptions}.
 *
 *  - **One flight per tab** (decision 2): every 401 that arrives while a refresh runs
 *    waits for it, and so does `session.refresh()` (kastlan's boot).
 *  - **Definitive** (decision 3): the device holds no refresh token (`refresh` resolves
 *    `null`), the refresh answers 401 or 403, or the request replayed with the fresh
 *    token gets a 401 again. Only then does the app sign out (`onEnded`), and only while
 *    that session is still the app's.
 *  - **Transient** (decision 4): everything else. The session stays: nothing is signed
 *    out, stored or redirected, and the kit shows nothing. The request rejects with its
 *    OWN 401, marked ({@link isTransientRefreshFailure}), so the app's message can say
 *    "can't reach the server" instead of "not signed in".
 *  - **Retries only where waiting helps** (decision 5, KS 7): no answer, the kit's own
 *    timeout, 408, 429 and 5xx get up to three attempts, 1 s and then 3 s apart, each cut
 *    off after 15 s; none while the browser reports itself offline. Any other answer, and
 *    anything that is not an HTTP error, ends the flight at the first attempt.
 *  - **A stale session is never written back** (§11.7, ka 3, KS 3, KS 4): every request
 *    is stamped with `currentToken()` when it goes out, and every flight notes it when it
 *    starts. A 401 to a request sent with an older token replays it with the app's token
 *    now, without a refresh; a flight whose session changed while it ran stores nothing
 *    and ends nothing. The access token is the session's identity because every change
 *    the apps make replaces it — a refresh, another tab, a company switch, a password
 *    change, a sign-in, a demo start, a sign-out.
 *
 * Framework-free like `server-wake.ts`: {@link attachSessionRefresh} takes the app's
 * axios instance as an ARGUMENT, typed structurally, so the kit never imports axios.
 *
 * Since 0.55, {@link watchSessionElsewhere} beside it: the session ending in ANOTHER tab,
 * or while this page sat in the back/forward cache (kastlan reuse audit 2026-11-02,
 * proposal 6).
 *
 * Since 0.67, **renewing ahead** (kit round A, A12): a request about to go out with a token
 * that runs out within `renewAheadMs` waits for the flight first and goes out with the
 * renewal. keksdose's production showed why (2026-11-30): after a pause the whole burst of
 * a page opening went out with the expired token — 11 of 15 requests answered 401, then
 * went again — which doubled the burst a cold server instance had to take.
 */

import type { AxiosLikeInstance, ServerWakeAxiosConfig } from "./server-wake";
import { httpStatusOf } from "./http-status";

/** What the app's `refresh` resolves: the new access token, plus whatever its `store`
 *  needs (its refresh token, the user). */
export interface SessionRenewal {
  /** The new access token; the waiting requests are replayed with it. */
  token: string;
  /**
   * `false`: store the renewal, but replay nothing — each waiting request rejects with
   * its 401, unmarked. kastlan's refresh can land in another company (§11.5, ka 3): a
   * waiting write, such as the handover's `POST /sync`, must not be replayed into it.
   */
  replay?: false;
}

/** What the app hands {@link createSessionRefresh} (§11.4). */
export interface SessionRefreshOptions<R extends SessionRenewal> {
  /**
   * The app's own `POST /auth/refresh`, on a BARE client — never the instance the kit is
   * attached to, so the refresh cannot re-enter the interceptor. It **writes nothing**:
   * the kit hands the answer to `store`, and only while the session is unchanged.
   *
   * Resolves the answer as a renewal, or `null` when the device holds no refresh token.
   * Throws on failure, and the kit classifies the throw: a 401 or 403 is definitive; no
   * answer (an axios error without a `response`), the kit's own timeout, 408, 429 and
   * 5xx are transient and retried; any other answer, and anything that is not an HTTP
   * error (a bug in this function), is transient and not retried. The status is read
   * from `err.response.status` (axios), `err.status` or `err.statusCode`.
   *
   * `signal` aborts when the attempt runs past `timeoutMs`; pass it to the request.
   */
  refresh: (signal: AbortSignal) => Promise<R | null>;
  /** Writes the renewal: the tokens and the user (a missing refresh token keeps the
   *  stored one). Called only while the session the flight renews is still the app's,
   *  and before the waiting requests are replayed — so it writes the token SYNCHRONOUSLY
   *  where `currentToken` reads it: the replay goes through the app's own request
   *  interceptor again, and is stamped then. A throw is the app's bug: the waiting
   *  requests and `session.refresh()` reject with it. */
  store: (renewal: R) => void;
  /** The access token the app sends NOW, read where its request interceptor reads it;
   *  `null` when there is none. */
  currentToken: () => string | null;
  /** Whether the session is a demo: a demo's 401 ends it, with no refresh tried
   *  (landing-demo §5.5). */
  isDemo: () => boolean;
  /**
   * The session is over: drop the tokens and the user, then navigate — `/demo/ended` for
   * a demo, else the sign-in with the page it came from (auth §5.2). Called once per
   * session, however many requests found out (KS 8), and never by `session.refresh()`.
   */
  onEnded: (ended: { demo: boolean }) => void;
  /** Whether a URL is a signed-out step, whose 401 judges the form and never the
   *  session. Replaces the default list, {@link isSignedOutStep}. Since 0.66 it is also
   *  handed the request's config, whose `baseURL` a relative `url` is sent under (refactor
   *  audit 2026-11-22, FLW-4): a request on the instance with another host's `baseURL` must
   *  answer `true` too, or a refresh runs for its 401 and the replay carries the renewed token
   *  there. */
  isSignedOutStep?: (url: string, config?: { baseURL?: string }) => boolean;
  /** Attempts for a refresh that got no answer, timed out, or got a 408, 429 or 5xx.
   *  Default 3. */
  attempts?: number;
  /** The waits before the second and later attempts; the last one repeats. Default
   *  `[1000, 3000]`. */
  backoffMs?: readonly number[];
  /** Each attempt is cut off after this, and its `signal` aborted. Default 15 000. */
  timeoutMs?: number;
  /**
   * Renew a token this long before it runs out (0.67): a request about to go out with a
   * token that runs out sooner, or has run out, joins the flight first — or starts it — and
   * goes out with the renewal, so the burst after a pause is not answered 401 and sent
   * twice. `0` turns it off. Default 60 000.
   *
   * Once per token: a renewal ahead that comes to nothing (offline, a 5xx, no refresh
   * token) leaves the requests to the 401 path, as before. A token the server has just
   * issued that already looks due — the device's clock runs ahead, or a shared device's
   * session is about to end — turns it off for the tab, so it never renews on every request.
   */
  renewAheadMs?: number;
  /**
   * When a token runs out, in milliseconds since the epoch, or `null` when that cannot be
   * told; a `null` token is never renewed ahead. Default: the JWT's `exp` claim, which all
   * the apps' access tokens carry (server-kit `access_claims`). Read on the device's clock.
   */
  expiresAt?: (token: string) => number | null;
}

/** What `session.refresh()` resolves (§11.4), by `result`:
 *
 * | `result` | When | What the kit has done |
 * |---|---|---|
 * | `"renewed"` | a renewal while the session was unchanged | `store(renewal)` |
 * | `"ended"` | definitive | nothing; `onEnded` only for requests that waited on the same flight |
 * | `"transient"` | transient | nothing |
 * | `"changed"` | the session changed while it ran | nothing; read the app's own state |
 */
export type SessionRefreshOutcome<R extends SessionRenewal = SessionRenewal> =
  { result: "renewed"; renewal: R } | { result: "ended" } | { result: "transient" } | { result: "changed" };

/** The flight {@link createSessionRefresh} makes; {@link attachSessionRefresh} hooks it
 *  to an axios instance. */
export interface SessionRefresh<R extends SessionRenewal = SessionRenewal> {
  /**
   * The same flight, for a caller outside the interceptor — kastlan's boot. Joins a
   * running flight, or starts one. Never calls `onEnded`: the caller decides what an
   * `"ended"` means for it.
   */
  refresh(): Promise<SessionRefreshOutcome<R>>;
}

// ── The signed-out steps ──────────────────────────────────────────────────────

/**
 * Every `/auth/` call made without a session, the union of the three apps' lists
 * (§11.3): signing in (with its `2fa` and `set-password` steps, and a passkey's), up,
 * into a demo, a password reset, the verification link, the invitation check, the email
 * change's confirmation link, and the refresh itself. NOT `resend-verification` (KS 1):
 * in keksdose and Kurvenschmiede it needs a session; in kastlan it never answers 401.
 */
const SIGNED_OUT_STEPS = [
  "login",
  "passkey/login",
  "register",
  "demo-session",
  "password-reset",
  "verify-email",
  "invitations/check",
  "me/email/confirm",
  "refresh",
] as const;

/**
 * Whether a request's URL is a signed-out step — the kit's default list (§11.3), exported
 * for an app's tests and for an app's own `isSignedOutStep` that adds to it.
 *
 * **Whole steps only** (KS 2): the part of the path after its `auth/` segment, without
 * the query string, is the entry itself or starts with the entry and a `/`. So
 * `login/2fa` is `login`'s, but `register` never catches `/auth/passkey/register/begin`
 * (adding a passkey, which needs a session), `invitations/check` never
 * `/auth/invitations/accept`, and `me/email/confirm` never `/auth/me/email`. Relative and
 * absolute URLs alike; a URL with no `auth` segment is no step.
 */
export function isSignedOutStep(url: string): boolean {
  const path = url.replace(/[?#].*$/s, "").replace(/^([a-z][a-z\d+.-]*:)?\/\/[^/]*/i, "");
  const segments = path.split("/");
  const at = segments.indexOf("auth");
  if (at < 0) return false;
  const step = segments.slice(at + 1).join("/");
  return SIGNED_OUT_STEPS.some((entry) => step === entry || step.startsWith(`${entry}/`));
}

// ── The marker ────────────────────────────────────────────────────────────────

/** On the request's own axios error, after a transient failure (decision 8). A
 *  `Symbol.for` key: shared by every copy of the kit in a page, and left out of
 *  `JSON.stringify`, so a log that serialises the error doesn't print it (kk 2). */
const TRANSIENT = Symbol.for("@eifi1/ui-kit:session-refresh.transient");

/**
 * Whether a request was refused because the refresh behind it failed TRANSIENTLY —
 * offline, a timeout, a 5xx — and not because the session is over (decision 8). The
 * error is the request's own 401, `err.response?.status` and every check an app already
 * has keep working; this reads the mark the kit put on it, so the app's message can say
 * "can't reach the server" instead of "not signed in". Read it FIRST: keksdose's sync
 * chip, kastlan's handover sync and Kurvenschmiede's `apiErrorMessage` count it as
 * offline (§11.5).
 *
 * Not the refresh's own error: its config carries the refresh token in its body, into any
 * log or crash report that keeps the error.
 */
export function isTransientRefreshFailure(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as Record<symbol, unknown>)[TRANSIENT] === true;
}

// ── Renewing ahead ────────────────────────────────────────────────────────────

/**
 * A JWT's claims, or `null` for anything that is no JWT. Reads the payload only — the
 * signature is the server's to check.
 *
 * @internal Package-private — not re-exported from the barrel. Apart from
 * {@link jwtExpiresAt} since 0.68: the accounts entry's name prompt reads server-kit's `sid`
 * (the server session a sign-in starts and a renewal keeps) through it.
 */
export function jwtClaims(token: string): Record<string, unknown> | null {
  const payload = token.split(".")[1];
  if (!payload || typeof atob !== "function") return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4)));
    return typeof claims === "object" && claims !== null ? (claims as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * A JWT's `exp`, in milliseconds since the epoch; `null` for anything that is no JWT or
 * carries no numeric `exp`.
 *
 * @internal Package-private — not re-exported from the barrel: the default of
 * {@link SessionRefreshOptions.expiresAt}.
 */
export function jwtExpiresAt(token: string): number | null {
  const exp = jwtClaims(token)?.exp;
  return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : null;
}

// ── The flight ────────────────────────────────────────────────────────────────

/** A flight's result, as the interceptor needs it: `"ended"` keeps the session it ended. */
type Flight<R extends SessionRenewal> =
  | { result: "renewed"; renewal: R }
  | { result: "ended"; token: string | null }
  | { result: "transient" }
  | { result: "changed" };

/** What one attempt came to. */
type Attempt<R> = { renewal: R } | "definitive" | "retry" | "transient";

/** What {@link attachSessionRefresh} needs of a session. Kept off the public interface:
 *  only what {@link createSessionRefresh} made can be attached. */
interface Engine {
  token(): string | null;
  isDemo(): boolean;
  isSignedOutStep(url: string, config?: { baseURL?: string }): boolean;
  join(): Promise<Flight<SessionRenewal>>;
  end(token: string | null, demo: boolean): void;
  /** Before a request goes out: wait for a renewal when its token is due (0.67). */
  ahead(url: string, config: { baseURL?: string }): Promise<void>;
  /** Whether a renewal ahead found this token's session definitively over (0.67). */
  endedAhead(token: string | null): boolean;
}

const engines = new WeakMap<SessionRefresh<SessionRenewal>, Engine>();

/** The kit's own timeout, told apart from anything the app's `refresh` throws. */
const TIMED_OUT = Symbol("timed out");

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** On a refresh's throw that got no answer, where its client cannot say so itself. A
 *  `Symbol.for` key, as {@link TRANSIENT}: every copy of the kit in a page reads the same. */
const UNANSWERED = Symbol.for("@eifi1/ui-kit:session-refresh.unanswered");

/**
 * Mark a refresh's throw as one that got no answer, so the flight retries it as it retries
 * axios's error without a `response` (§11.2 decision 5). For a `refresh` the kit writes on a
 * bare `fetch` (`@eifi1/ui-kit/accounts`, 0.63): `fetch`'s network failure is a TypeError,
 * which {@link classify} reads as a bug in `refresh` — one attempt, no retry — so a phone
 * that lost the network for a second would not have been asked again. Returns the error.
 *
 * @internal Package-private — not re-exported from the barrel. An app's own `refresh` throws
 * its client's errors, which the kit reads as they are.
 */
export function markUnanswered<E extends object>(error: E): E {
  (error as Record<symbol, unknown>)[UNANSWERED] = true;
  return error;
}

/** A refresh's throw, classified (§11.4). The status is read where `isRateLimited` reads
 *  it — `httpStatusOf`, one probe for axios, ofetch and Node errors (DUP-11). */
function classify(error: unknown): "definitive" | "retry" | "transient" {
  if (error === TIMED_OUT) return "retry";
  if (typeof error !== "object" || error === null) return "transient";
  const status = httpStatusOf(error);
  if (status === undefined) {
    // No answer: axios marks its own errors, and one without a response never reached a
    // server (offline, DNS, CORS, its own timeout); the kit marks a bare fetch's
    // (`markUnanswered`). Anything else is a bug in `refresh`.
    const unanswered =
      (error as { isAxiosError?: unknown }).isAxiosError === true ||
      (error as Record<symbol, unknown>)[UNANSWERED] === true;
    return unanswered ? "retry" : "transient";
  }
  if (status === 401 || status === 403) return "definitive";
  if (status === 408 || status === 429 || status >= 500) return "retry";
  return "transient";
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Make the flight: `const session = createSessionRefresh({ refresh, store, currentToken,
 * isDemo, onEnded })`, then {@link attachSessionRefresh}`(api, session)`. One per tab.
 */
export function createSessionRefresh<R extends SessionRenewal>(options: SessionRefreshOptions<R>): SessionRefresh<R> {
  const {
    attempts = 3,
    backoffMs = [1000, 3000],
    timeoutMs = 15_000,
    renewAheadMs = 60_000,
    expiresAt = jwtExpiresAt,
  } = options;
  const signedOutStep = options.isSignedOutStep ?? isSignedOutStep;
  // An empty string is no token: the stamp and the flight compare tokens, and "" against
  // `null` must not read as a change of session.
  const token = () => options.currentToken() || null;

  /** One call of the app's `refresh`, cut off after `timeoutMs` even if it ignores the
   *  signal. */
  const attempt = async (): Promise<Attempt<R>> => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(TIMED_OUT);
        controller.abort();
      }, timeoutMs);
    });
    try {
      // Through `then`, so a `refresh` that throws before it returns a promise is
      // classified like one that rejects.
      const renewal = await Promise.race([Promise.resolve().then(() => options.refresh(controller.signal)), timeout]);
      return renewal ? { renewal } : "definitive";
    } catch (error) {
      return classify(error);
    } finally {
      clearTimeout(timer);
    }
  };

  const run = async (): Promise<Flight<R>> => {
    // The session this flight renews (§11.3 step 5).
    const noted = token();
    const changed = () => token() !== noted;
    let outcome = await attempt();
    for (let made = 1; outcome === "retry"; made += 1) {
      // No further attempt while the browser says it is offline, nor for a session that
      // is no longer the app's: whatever the answer, it would be "changed".
      if (made >= attempts || isOffline() || changed()) break;
      await sleep(backoffMs[made - 1] ?? backoffMs[backoffMs.length - 1] ?? 0);
      if (isOffline() || changed()) break;
      outcome = await attempt();
    }
    // A late answer never writes the old session back over a sign-out, a demo start or a
    // password change, and the old session's refusal never signs anyone out (KS 3).
    if (changed()) return { result: "changed" };
    if (outcome === "definitive") return { result: "ended", token: noted };
    if (outcome === "retry" || outcome === "transient") return { result: "transient" };
    options.store(outcome.renewal);
    // A token the server has just issued that is already due: the device's clock runs
    // ahead, or the session is near its end (a shared device's absolute limit). Renewing
    // ahead would renew on every request from now on.
    if (due(outcome.renewal.token)) aheadOff = true;
    return { result: "renewed", renewal: outcome.renewal };
  };

  /** Renewing ahead is off for this tab: see {@link SessionRefreshOptions.renewAheadMs}. */
  let aheadOff = renewAheadMs <= 0;
  /** The token a renewal ahead was last started for: once per token. */
  let triedAhead: string | null = null;
  /** The token whose renewal ahead was definitively refused: its request's 401 ends the
   *  session without asking the server a second time. */
  let endedAheadFor: string | null = null;
  const due = (value: string) => {
    if (aheadOff) return false;
    const at = expiresAt(value);
    return at !== null && at - Date.now() <= renewAheadMs;
  };

  let flight: Promise<Flight<R>> | null = null;
  const join = () => {
    // Cleared before any waiter resumes (`finally` settles first), so a waiter that
    // needs another flight starts a new one.
    flight ??= run().finally(() => {
      flight = null;
    });
    return flight;
  };

  /** The session `onEnded` was last called for: once per session (KS 8). */
  let ended: { token: string | null } | undefined;

  const session: SessionRefresh<R> = {
    async refresh() {
      const outcome = await join();
      return outcome.result === "ended" ? { result: "ended" } : outcome;
    },
  };
  engines.set(session, {
    token,
    isDemo: () => options.isDemo(),
    isSignedOutStep: signedOutStep,
    join,
    end(endedToken, demo) {
      if (ended && ended.token === endedToken) return;
      ended = { token: endedToken };
      options.onEnded({ demo });
    },
    async ahead(url, config) {
      const now = token();
      if (now === null || options.isDemo() || signedOutStep(url, config) || !due(now)) return;
      // A flight already in the air is joined, whoever started it: the rest of a burst waits
      // for the renewal its first request asked for. A new one, once per token and online.
      if (flight === null) {
        if (now === triedAhead || isOffline()) return;
        triedAhead = now;
      }
      const outcome = await join();
      if (outcome.result === "ended") endedAheadFor = outcome.token;
    },
    endedAhead: (value) => value !== null && value === endedAheadFor,
  });
  return session;
}

// ── axios ─────────────────────────────────────────────────────────────────────

/** The config fields the kit reads and writes — what axios's request config has. */
interface SessionRefreshAxiosConfig extends ServerWakeAxiosConfig {
  /** axios's `AxiosHeaders` (written through its `set`), or a plain record. */
  headers?: unknown;
}

/** An axios instance, structurally: {@link AxiosLikeInstance}, plus `request(config)` for
 *  the replay. `axios.create()`'s result fits it as is. `NoInfer`, because axios's
 *  `request` takes the WIDER `AxiosRequestConfig`: inferred from there, the config type
 *  no longer fits the interceptors, which hand out `InternalAxiosRequestConfig`. */
interface SessionRefreshInstance<
  C extends SessionRefreshAxiosConfig,
  R extends { config: C },
> extends AxiosLikeInstance<C, R> {
  request(config: NoInfer<C>): Promise<unknown>;
}

/** The keys the kit keeps on a request's config, as `attachServerWake` keeps
 *  `_serverWake`: never a header. Plain string keys holding primitives, because axios
 *  copies the config on a replay (`mergeConfig`) and a symbol key would be dropped. */
const STAMP = "_sessionStamp";
const REFRESHED = "_sessionRefreshed";
const RESTAMPED = "_sessionRestamped";
type Marked = {
  /** `currentToken()` when the request went out. */
  [STAMP]?: string | null;
  /** Replayed after a refresh: a 401 now is definitive (decision 3). */
  [REFRESHED]?: boolean;
  /** Replayed because it was sent with an older token: once for this reason. */
  [RESTAMPED]?: boolean;
};

/** `Authorization: Bearer <token>` on a config about to be replayed. The app's own
 *  request interceptor runs again on the replay and writes the same, from the same
 *  source.
 *
 *  @internal Package-private — not re-exported from the barrel. Since 0.63 it is also
 *  `@eifi1/ui-kit/accounts`' request interceptor, which is that app-side writer: one rule
 *  for axios's `AxiosHeaders` and a plain record. */
export function authorize(config: SessionRefreshAxiosConfig, token: string): void {
  const value = `Bearer ${token}`;
  const headers = config.headers;
  if (typeof headers !== "object" || headers === null) {
    config.headers = { Authorization: value };
  } else if (typeof (headers as { set?: unknown }).set === "function") {
    (headers as { set(name: string, value: string): unknown }).set("Authorization", value);
  } else {
    (headers as Record<string, unknown>).Authorization = value;
  }
}

/**
 * Hook a session to an axios instance: `attachSessionRefresh(api, session)`. Adds a
 * request interceptor (the stamp) and a response interceptor (the 401), and returns a
 * function that ejects both.
 *
 * Attach it LAST (§11.3, kk 4): after `attachServerWake`, which asks to be first, and
 * after the app's own response interceptors (logging, a watchdog of its own). axios runs
 * response interceptors in the order they were added, and each of those must see the 401
 * settle before the refresh is awaited. The request side's order does not matter.
 *
 * On a 401, in this order (§11.3):
 *
 *  1. a signed-out step → reject, nothing else;
 *  2. sent with an older token → replayed with the app's token now, with no refresh, once
 *     for this reason; with no token now, reject;
 *  3. a demo → `onEnded({ demo: true })`, reject;
 *  4. already replayed after a refresh → definitive: `onEnded({ demo: false })`, reject;
 *  5. otherwise it joins the flight, or starts it. A renewal replays it once with the
 *     renewal's token (`replay: false`: rejects, unmarked); definitive ends the session;
 *     transient rejects, marked; a session that changed meanwhile sends it through step
 *     2 again.
 *
 * Every rejection is the request's OWN error. Any other status passes through untouched.
 */
export function attachSessionRefresh<C extends SessionRefreshAxiosConfig, R extends { config: C }>(
  instance: SessionRefreshInstance<C, R>,
  session: SessionRefresh<SessionRenewal>,
): () => void {
  const engine = engines.get(session);
  if (!engine) throw new TypeError("attachSessionRefresh takes the session createSessionRefresh made");

  const onUnauthorized = async (error: object, config: C & Marked): Promise<unknown> => {
    if (engine.isSignedOutStep(config.url ?? "", config as { baseURL?: string })) throw error;
    // A config the kit never stamped (sent before it was attached) counts as current.
    const stamp = config[STAMP] === undefined ? engine.token() : config[STAMP];
    const replay = (token: string) => {
      authorize(config, token);
      return instance.request(config);
    };
    for (;;) {
      const now = engine.token();
      // 2. The session it was sent for is gone, and whatever ended it has already done
      // what follows (ka 3, KS 3, KS 4).
      if (stamp !== now) {
        if (now === null || config[RESTAMPED]) throw error;
        config[RESTAMPED] = true;
        return replay(now);
      }
      // 3. A demo has nothing to refresh: its token lives as long as its account
      // (landing-demo §5.5).
      if (engine.isDemo()) {
        engine.end(now, true);
        throw error;
      }
      // 4. A replay for an older token doesn't count here: the app's current token may
      // simply have expired too, which needs a refresh, not a sign-out.
      if (config[REFRESHED]) {
        engine.end(now, false);
        throw error;
      }
      // 5. The flight — unless a renewal ahead has just been refused for this very token
      // (0.67): the server would only say so again.
      if (engine.endedAhead(now)) {
        engine.end(now, false);
        throw error;
      }
      const flight = await engine.join();
      if (flight.result === "changed") continue;
      if (flight.result === "ended") {
        engine.end(flight.token, false);
        throw error;
      }
      if (flight.result === "transient") {
        (error as Record<symbol, unknown>)[TRANSIENT] = true;
        throw error;
      }
      if (flight.renewal.replay === false) throw error;
      config[REFRESHED] = true;
      return replay(flight.renewal.token);
    }
  };

  const request = instance.interceptors.request.use(
    async (config) => {
      // Renew ahead first (0.67), so the stamp — and the app's own interceptor, which axios
      // runs after this last-attached one — read the renewed token.
      await engine.ahead(config.url ?? "", config as { baseURL?: string });
      (config as C & Marked)[STAMP] = engine.token();
      return config;
    },
    (error) => Promise.reject(error),
  );
  const response = instance.interceptors.response.use(
    (res) => res,
    (error) => {
      const failed = error as { config?: C & Marked; response?: { status?: unknown } } | null;
      if (failed?.response?.status !== 401 || !failed.config) return Promise.reject(error);
      return onUnauthorized(failed, failed.config);
    },
  );
  return () => {
    instance.interceptors.request.eject(request);
    instance.interceptors.response.eject(response);
  };
}

// ── Another tab ───────────────────────────────────────────────────────────────

/** What the app hands {@link watchSessionElsewhere}. */
export interface SessionElsewhereOptions {
  /**
   * Whether this tab's session is over: this tab holds one, and the storage every tab
   * shares no longer does — its token removed by a sign-out elsewhere, the storage
   * cleared — or holds another account's. Read where the app's request interceptor reads
   * the token (`readStored`), against what this tab keeps in memory. A renewal elsewhere
   * rewrites the token and is no end; a tab with no session has nothing to end.
   */
  ended: () => boolean;
  /**
   * The session is over in this tab: drop what this tab holds of it (the user, the query
   * cache, the unlocked keys), then leave with a full load, of the sign-in or the demo's
   * end. Not the app's whole sign-out: the other tab has already removed what the device
   * kept, and may since have stored a session that is not this tab's to delete.
   *
   * Called once per session: further `storage` events while `ended` still reads `true`
   * call nothing, until it has read `false` again. A restored page is asked afresh.
   */
  onEnded: () => void;
  /** Also check a page the browser brings back from its back/forward cache (`pageshow`
   *  with `persisted`). Default `true`. */
  checkRestored?: boolean;
}

/**
 * Watch for this tab's session ending in another tab (kastlan reuse audit 2026-11-02,
 * proposal 6): `const stop = watchSessionElsewhere({ ended, onEnded })`, once per tab,
 * beside the app's session store. Returns the function that stops watching.
 *
 * The session belongs to the device — its tokens sit in localStorage, which every tab
 * shares — and the account on screen to the tab: the user, the query cache and the
 * unlocked keys sit in this tab's memory. A sign-out in another tab changed the first and
 * left the second, so this tab kept the previous account on screen and wrote its data
 * back into the offline copy the other tab had just wiped (refactor audit 2026-10-30:
 * keksdose FS-2, kastlan FLW-1). Two moments tell it:
 *
 *  - a `storage` event: another tab wrote or removed a key. `ended` is read after every
 *    one, whatever its key — it reads the state, so it needs no list of keys, and a
 *    cleared storage (`key` null) counts like any removal;
 *  - a page restored from the back/forward cache (`pageshow` with `persisted`). Frozen
 *    there, it heard no `storage` event and came back on the previous account, where it
 *    could renew the old session and store its tokens again over the sign-out (keksdose
 *    F-31; kastlan listened to `storage` alone). A fresh load reads the storage anyway,
 *    so nothing is checked when the watch starts, nor on a `pageshow` that is no restore.
 *
 * Framework-free and storage-free: `ended` is the app's read, guarded where it reads
 * (the kit's `readStored` never throws). Nothing is watched where there is no `window`.
 */
export function watchSessionElsewhere(options: SessionElsewhereOptions): () => void {
  if (typeof window === "undefined") return () => undefined;
  /** `onEnded` was called, and `ended` has not read `false` since. */
  let told = false;
  const check = () => {
    if (!options.ended()) {
      told = false;
      return;
    }
    if (told) return;
    told = true;
    options.onEnded();
  };
  const onStorage = () => check();
  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    // A page shown again is asked again, told or not: its `onEnded` left with a full load,
    // the browser kept the page, and Back brought it back on the previous account.
    told = false;
    check();
  };
  window.addEventListener("storage", onStorage);
  if (options.checkRestored !== false) window.addEventListener("pageshow", onPageShow);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
}
