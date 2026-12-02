import { billingRefusalText, errorBodyWithCode, isRateLimited, retryAfterSeconds } from "../auth/auth-errors";
import type { BillingLabels } from "../billing/billing-labels";
import { DEFAULT_BILLING_LABELS } from "../billing/billing-labels";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { DEFAULT_API_FAILURE_LABELS } from "./api-failure-labels";
import { httpStatusOf } from "./http-status";
import { isSignedOutStep as kitSignedOutStep, isTransientRefreshFailure } from "./session-refresh";

/**
 * A failed request to the app's own API, as one sentence in the reader's language (kit
 * round A, A14) — Kurvenschmiede's `apiErrorMessage`, which all four apps had in some form
 * (keksdose's `extractApiErrorMessage`, kastlan's `serverDetail`, Staunlabor's
 * `apiErrorMessage`). The account routes' coded refusals are `describeAccountFailure`'s
 * (`@eifi1/ui-kit/accounts`); this is for everything else an app's server answers.
 *
 * The three failures people met most carry no `detail` at all, so each has its own words:
 * no answer (offline, or the server too slow), an uncaught crash (a 5xx — server-kit 0.33's
 * handlers send its `error_id`, the one string that ties what the reader saw to the log),
 * and a 422, whose list of field errors used to show as its first entry, without the field.
 */

/** Every string {@link describeApiFailure} says — the `apiFailure` namespace of
 *  `<UiKitProvider labels>`. */
export interface ApiFailureLabels {
  /** No answer at all — offline, DNS, CORS — or a refresh that could not reach the server. */
  offline: string;
  /** The request ran past its timeout. */
  timeout: string;
  /** A signed-in request's 401: by the time anything reads it, the refresh has failed. */
  sessionEnded: string;
  /** 403 without words of its own. */
  forbidden: string;
  /** 404 without words of its own. */
  notFound: string;
  /** 409 without words of its own. */
  conflict: string;
  /** 413. */
  tooLarge: string;
  /** 429, given the wait its `Retry-After` asks for in seconds, or `undefined`. */
  rateLimited: (seconds?: number) => string;
  /** A 5xx without the app's own words — a crash, or a proxy's page: the server's fault, not
   *  the reader's. */
  server: string;
  /** Any other refusal without words of its own, given its status. */
  rejected: (status: number) => string;
  /** A sentence with the server's `error_id` after it. */
  withId: (message: string, id: string) => string;
  /** A 422's first field errors, and how many more there were. */
  andMore: (message: string, count: number) => string;
  /** Not an answer from the server at all — a bug, a guard on the device: the caller's
   *  `fallback` when it has one. */
  failed: string;
}

export { DEFAULT_API_FAILURE_LABELS };

/** What {@link describeApiFailure} takes beside the error and the words. */
export interface DescribeApiFailureOptions {
  /**
   * The app's own coded refusals (`{detail, code}`, the shape the kit's refusals have):
   * called with the code and the body that carries it — its extra fields name what the
   * sentence names — answering the app's sentence, or `undefined` to go on. Asked first,
   * before billing's words and anything read from the status (0.67.1; billing's came first
   * in 0.67.0).
   */
  appCode?: (code: string, body: Record<string, unknown>) => string | undefined;
  /** Billing's words: its ten codes are worded as `billingRefusalText` words them. The hook
   *  passes the provider's. */
  billing?: BillingLabels;
  /** Whether a request's URL is a signed-out step, whose 401 is the form's to word (a wrong
   *  password) and never the session's end. Default: the session refresh's list. */
  isSignedOutStep?: (url: string) => boolean;
  /** The call site's own sentence ("Could not save the rule."): for an error that is no HTTP
   *  failure at all (a bug, a guard on the device), and since 0.67.1 for a 403, 404, 409 or
   *  other refusal that came without words of its own — it names WHAT failed, which the
   *  status sentence cannot (keksdose's ~130 translated fallbacks). Default `labels.failed`,
   *  and the status sentences. Never the error's `message`: a developer's string ("locked")
   *  is nothing a reader can act on (keksdose). */
  fallback?: string;
}

type Bag = Record<string, unknown>;

/** server-kit's `errors.SERVER_ERROR_DETAIL` (0.33): the `detail` of a crash its handler
 *  answered — with `expose_error_detail` the exception follows it. Not an app's words. */
/** fetch's own network failure, as each engine words its TypeError (Chromium, Firefox,
 *  Safari, Node's undici, React Native). Any other TypeError is a bug in the page — in an
 *  axios app every one is — and "you're offline" would send the reader to a connection that
 *  works (0.67.1, Kurvenschmiede). */
const FETCH_NETWORK_ERROR =
  /failed to fetch|networkerror when attempting to fetch|^load failed$|^fetch failed$|network request failed/i;

/** @internal */
export const SERVER_ERROR_DETAIL = "The server hit an unexpected error.";
const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;

/** How many field errors a 422 spells out: enough to see the shape of what is wrong. */
const MAX_FIELD_ERRORS = 3;

/** axios's and Node's names for a request cut off by its timeout. */
const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT"]);

/** A code an app's refusal can carry: never axios's or Node's own (`ERR_NETWORK`). */
const REFUSAL_CODE = /^[a-z][a-z0-9_]*$/;

/** The parsed body of the answer, wherever the apps' clients put it (as `authErrorCode`
 *  reads it): axios's `response.data`, ofetch's `data`, a generated client's `body`. */
function bodyOf(error: Bag): Bag | undefined {
  const response = error.response;
  for (const body of [isBag(response) ? response.data : undefined, error.data, error.body]) {
    if (isBag(body)) return body;
  }
  return undefined;
}

/** The readable half of a pydantic `loc`: without the part of the request it came from
 *  (`body`, `query`, `path`), which pushes the useful part off a toast — "segments → 2 →
 *  jerk". */
function fieldPath(loc: unknown): string {
  if (!Array.isArray(loc) || loc.length === 0) return "";
  const parts = loc[0] === "body" || loc[0] === "query" || loc[0] === "path" ? loc.slice(1) : loc;
  return parts.map(String).join(" → ");
}

function fieldErrors(detail: readonly unknown[], labels: ApiFailureLabels): string | undefined {
  const listed = detail
    .slice(0, MAX_FIELD_ERRORS)
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (!isBag(entry)) return "";
      const message = typeof entry.msg === "string" ? entry.msg : "";
      const path = fieldPath(entry.loc);
      return path && message ? `${path}: ${message}` : message || path;
    })
    .filter(Boolean)
    .join("; ");
  if (!listed) return undefined;
  const rest = detail.length - MAX_FIELD_ERRORS;
  return rest > 0 ? labels.andMore(listed, rest) : listed;
}

/** The status words, grouped: what a reader needs is the difference between "you sent
 *  something wrong", "you may not" and "the server broke". A call site's `fallback` names
 *  what failed and wins over all but 413, whose sentence says what to do (a smaller file). */
function statusWords(status: number, labels: ApiFailureLabels, fallback: string | undefined): string {
  if (status === 413) return labels.tooLarge;
  if (fallback !== undefined) return fallback;
  if (status === 403) return labels.forbidden;
  if (status === 404) return labels.notFound;
  if (status === 409) return labels.conflict;
  return labels.rejected(status);
}

/**
 * The sentence for a failed API request, in this order:
 *
 *  1. a request the session refresh could not get through (`isTransientRefreshFailure`) →
 *     `offline`: its own 401 would read as the session's end, the opposite of what happened;
 *  2. no answer → `timeout` for a cut-off request, `offline` for axios's error without a
 *     `response` or `fetch`'s own network TypeError ("Failed to fetch"; any other TypeError
 *     is a bug, 0.67.1); anything else that is no HTTP failure → `fallback`, else `failed`;
 *  3. a coded refusal → the app's `appCode`, then billing's words (with `billing`) — the app
 *     first since 0.67.1, so it can keep its own sentence for one billing code;
 *  4. a signed-in request's 401 → `sessionEnded`;
 *  5. a 429 → `rateLimited`, with the wait `Retry-After` asks for;
 *  6. a 5xx → `server`, with the answer's `error_id` after it (`withId`) — unless the app
 *     wrote its own `detail` (0.67.1, keksdose: a bank connection's 502 with what the bank
 *     said, an upload guard's 503): those are its words. A crash's detail — none, a proxy's
 *     page, or server-kit's {@link SERVER_ERROR_DETAIL} — is not;
 *  7. FastAPI's list of field errors (a 422) → the first three, path first, and how many more;
 *  8. a `detail` sentence → the server's own words (`withId` when it carries an `error_id`):
 *     an app's domain refusal is written to be read;
 *  9. else the call site's `fallback` (0.67.1), but 413's `tooLarge` first; without one, by
 *     status: 403, 404, 409, or `rejected` with the status.
 *
 * Reads the status and the body wherever the kit's other readers do (axios, ofetch, a
 * generated client). The server's `detail` is English on every locale; an app that wants a
 * refusal in the reader's language gives it a `code` and words it in `appCode`.
 */
export function describeApiFailure(
  error: unknown,
  labels: ApiFailureLabels,
  options: DescribeApiFailureOptions = {},
): string {
  if (isTransientRefreshFailure(error)) return labels.offline;
  const status = httpStatusOf(error);
  if (status === undefined || !isBag(error)) {
    if (isBag(error) && typeof error.code === "string" && TIMEOUT_CODES.has(error.code)) return labels.timeout;
    const unanswered =
      (error instanceof TypeError && FETCH_NETWORK_ERROR.test(error.message)) ||
      (isBag(error) && error.isAxiosError === true);
    return unanswered ? labels.offline : (options.fallback ?? labels.failed);
  }
  const body = bodyOf(error);
  // `{code}` on the body, or FastAPI's `{detail: {code}}`, as `authErrorCode` reads it.
  const coded = errorBodyWithCode(error, (code) => typeof code === "string" && REFUSAL_CODE.test(code));
  if (coded) {
    // The app's words first (0.67.1, Kurvenschmiede): it may keep its own sentence for one
    // billing code — `billing_read_only`, `plan_limit` with its figure — and leave the rest to
    // billing's, by answering `undefined`.
    const own = options.appCode?.(coded.code as string, coded);
    if (own !== undefined) return own;
    const billing = options.billing ? billingRefusalText(error, options.billing) : null;
    if (billing !== null) return billing;
  }
  if (status === 401) {
    const config = isBag(error.config) ? error.config : undefined;
    const url = typeof config?.url === "string" ? config.url : "";
    if (!(options.isSignedOutStep ?? kitSignedOutStep)(url)) return labels.sessionEnded;
  }
  if (isRateLimited(error)) return labels.rateLimited(retryAfterSeconds(error));
  const id = typeof body?.error_id === "string" && body.error_id ? body.error_id : undefined;
  const withId = (message: string) => (id === undefined ? message : labels.withId(message, id));
  const detail = body?.detail;
  if (status >= 500) {
    const own = typeof detail === "string" ? detail.trim() : "";
    return withId(own && !own.startsWith(SERVER_ERROR_DETAIL) ? own : labels.server);
  }
  if (Array.isArray(detail)) {
    const listed = fieldErrors(detail, labels);
    if (listed !== undefined) return listed;
  }
  if (typeof detail === "string" && detail.trim()) return withId(detail.trim());
  return statusWords(status, labels, options.fallback);
}

/**
 * {@link describeApiFailure} with the provider's words — its `apiFailure` namespace, and
 * `billing` for billing's codes: `const describe = useDescribeApiFailure(); toast.error(
 * describe(error))`. `labels` overrides the provider's, as every kit namespace does.
 */
export function useDescribeApiFailure(
  options: Omit<DescribeApiFailureOptions, "billing" | "fallback"> & { labels?: LabelOverride<ApiFailureLabels> } = {},
): (error: unknown, fallback?: string) => string {
  const labels = useKitLabels("apiFailure", DEFAULT_API_FAILURE_LABELS, options.labels);
  const billing = useKitLabels("billing", DEFAULT_BILLING_LABELS);
  const { appCode, isSignedOutStep } = options;
  return (error, fallback) => describeApiFailure(error, labels, { appCode, isSignedOutStep, billing, fallback });
}
