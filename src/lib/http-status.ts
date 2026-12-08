/**
 * The HTTP status of a thrown error, as one probe (DUP-11, refactor audit 2026-10: the
 * session refresh carried its own copy).
 *
 * It lived in `auth/auth-errors.ts` until 0.52, which made `lib/session-refresh` and
 * `/sync`'s engine import the auth folder — and put auth's English error words in the
 * `/sync` entry's closure — for a three-line reader of `status` (refactor audit
 * 2026-10-30, MOD-6). `auth-errors.ts` re-exports it, so nothing that imported it there
 * moved.
 *
 * @internal Package-private — not re-exported from the barrel.
 */

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;

/** An HTTP status as a number, or undefined. */
function statusOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) ? value : undefined;
}

/**
 * The HTTP status a thrown error carries, wherever the apps' HTTP clients put it —
 * without depending on any of them:
 *
 *  1. `err.response.status` — axios (all three apps' clients);
 *  2. `err.status` — ofetch's `FetchError`, the generated OpenAPI clients' `ApiError`, and
 *     a `Response` thrown as it came;
 *  3. `err.statusCode` — ofetch's alias, and Node-style errors.
 *
 * `undefined` when none is a whole number.
 */
export function httpStatusOf(err: unknown): number | undefined {
  if (!isBag(err)) return undefined;
  const response = err.response;
  return (isBag(response) ? statusOf(response.status) : undefined) ?? statusOf(err.status) ?? statusOf(err.statusCode);
}

/** fetch's own network failure, as each engine words its TypeError (Chromium, Firefox,
 *  Safari, Node's undici, React Native). Any other TypeError is a bug in the page — in an
 *  axios app every one is — and "you're offline" would send the reader to a connection that
 *  works (0.67.1, Kurvenschmiede). */
const FETCH_NETWORK_ERROR =
  /failed to fetch|networkerror when attempting to fetch|^load failed$|^fetch failed$|network request failed/i;

/**
 * Whether a thrown error is a request that got no answer at all: fetch's own network
 * TypeError, or axios's error without a status. Never any other TypeError — a bug, or the
 * accounts client's own "answered no session" — which is the caller's to word.
 *
 * One reader for both describers (refactor audit 2026-12-08, ACC-3): 0.67.1 took "any
 * TypeError is offline" out of `describeApiFailure`, and `describeAccountFailure`, which had
 * its own copy, kept telling every kit account card that a bug was a lost connection.
 */
export function isUnansweredError(error: unknown): boolean {
  if (error instanceof TypeError) return FETCH_NETWORK_ERROR.test(error.message);
  return isBag(error) && error.isAxiosError === true && httpStatusOf(error) === undefined;
}
