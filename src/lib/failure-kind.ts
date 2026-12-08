import { errorBodyWithCode, retryAfterSeconds } from "../auth/auth-errors";
import { httpStatusOf, isUnansweredError } from "./http-status";
import { isTransientRefreshFailure } from "./session-refresh";

/**
 * What a failed request was, read once for every ladder that words one (refactor audit
 * 2026-12-08, ACC-1): `describeApiFailure`, `describeAccountFailure`, what a kit card asks
 * beside its own words, and the kit parts' own ladders. Each had its own copy of the timeout
 * codes, the no-answer rule and the body's reader, and a fix that reached one copy left its
 * twin wrong (ACC-3). The ladders keep their own ORDER and words; what a failure IS comes
 * from here.
 *
 * @internal Package-private — not re-exported from any entry.
 */

type Bag = Record<string, unknown>;

/** A request the server answered, refusing it. */
export interface AnsweredFailure {
  kind: "answered";
  status: number;
  /** The parsed body, wherever the apps' clients put it: axios's `response.data`, ofetch's
   *  `data`, a generated client's `body`. */
  body?: Bag;
  /** A refusal's code — `{code}`, or FastAPI's `{detail: {code}}`, as `authErrorCode` reads
   *  it — of the shape an app's or the kit's refusals have. Never axios's or Node's own
   *  (`ERR_BAD_REQUEST`, which axios puts on every 4xx it rejects, `ERR_NETWORK`). */
  code?: string;
  /** The body that carries {@link code}, its extra fields beside it. */
  refusal?: Bag;
  /** The body's `detail`: FastAPI's sentence, its list of field errors, or a nested refusal. */
  detail?: unknown;
  /** server-kit's `error_id` (0.33): what ties what the reader saw to the log. */
  errorId?: string;
  /** A 429's `Retry-After`, in seconds. */
  retryAfter?: number;
}

/**
 * - `transient`: a request the session refresh could not get through — its own 401 would
 *   read as the session's end, the opposite of what happened;
 * - `timeout`: cut off by its timeout;
 * - `offline`: no answer at all (axios without a status, fetch's network TypeError);
 * - `bug`: no HTTP failure at all — any other TypeError, a guard on the device, a thrown
 *   string;
 * - `answered`: a refusal the server sent.
 */
export type FailureKind =
  { kind: "transient" } | { kind: "timeout" } | { kind: "offline" } | { kind: "bug" } | AnsweredFailure;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;

/** axios's and Node's names for a request cut off by its timeout. */
const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT"]);

/** A code an app's or the kit's refusal can carry: never axios's or Node's own. */
const REFUSAL_CODE = /^[a-z][a-z0-9_]*$/;

/** Whether `code` has the shape of a refusal's code, an app's or the kit's. */
const isRefusalCode = (code: unknown): code is string => typeof code === "string" && REFUSAL_CODE.test(code);

/** The parsed body of the answer, wherever the apps' clients put it (as `authErrorCode`
 *  reads it). */
function bodyOf(error: Bag): Bag | undefined {
  const response = error.response;
  for (const body of [isBag(response) ? response.data : undefined, error.data, error.body]) {
    if (isBag(body)) return body;
  }
  return undefined;
}

/** What `error` was: see {@link FailureKind}. */
export function failureKind(error: unknown): FailureKind {
  if (isTransientRefreshFailure(error)) return { kind: "transient" };
  const status = httpStatusOf(error);
  if (status === undefined || !isBag(error)) {
    if (isBag(error) && typeof error.code === "string" && TIMEOUT_CODES.has(error.code)) return { kind: "timeout" };
    return { kind: isUnansweredError(error) ? "offline" : "bug" };
  }
  const body = bodyOf(error);
  const refusal = errorBodyWithCode(error, isRefusalCode);
  const errorId = body?.error_id;
  return {
    kind: "answered",
    status,
    body,
    code: refusal?.code as string | undefined,
    refusal,
    detail: body?.detail,
    errorId: typeof errorId === "string" && errorId !== "" ? errorId : undefined,
    retryAfter: status === 429 ? retryAfterSeconds(error) : undefined,
  };
}
