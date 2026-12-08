import type { ReactNode } from "react";

import type { AccountErrorCode, AuthErrorCode, KitErrorCode } from "../auth/auth-errors";
import { authErrorCode, billingRefusalText, errorBodyWithCode } from "../auth/auth-errors";
import { DEFAULT_BILLING_LABELS, type BillingLabels } from "../billing/billing-labels";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { failureKind, type FailureKind } from "../lib/failure-kind";
import { DEFAULT_ACCOUNT_FAILURE_LABELS } from "./account-failure-labels";

/**
 * A failed account request, as one sentence in the reader's language
 * (docs/auth-harmonization.md §12.9 "Refusals") — Kurvenschmiede's `apiErrorMessage` and
 * `describeAuthFailure`, for every app. server-kit 0.29 codes every refusal of `auth_router`
 * (§12.5 item 3), so the kit words each code itself: the server's `detail` is English on
 * every locale, and the pages recognise the code, never the sentence (§5.2).
 *
 * Billing's codes it words with the `billing` option (0.68.1, Kurvenschmiede), as
 * `describeApiFailure` does — the hooks pass the provider's — so a manager's add to a team that
 * server-kit's `billing_gate` refused on the kit's team page reads the sentence every other
 * page says; before, each app's `appCode` called `billingRefusalText` itself. A guest's
 * read-only lock (`billingRefusalText`'s `guest`) is the app's to word, in `appCode`. What it
 * does not word: the demo's other refusals, and the app's own codes, which come from the app's
 * catalogue through `appCode`.
 */

/** The coded refusals {@link describeAccountFailure} words: the sign-in's and the account
 *  routes' ({@link AuthErrorCode}), the account settings' and admin's
 *  ({@link AccountErrorCode}), and the demo's `demo_refused`, which several account routes
 *  answer (an export, a password change). */
export type AccountFailureCode = AuthErrorCode | AccountErrorCode | "demo_refused";

/** Every string {@link describeAccountFailure} says — the `accountFailure` namespace of
 *  `<UiKitProvider labels>`. */
export interface AccountFailureLabels {
  /** One sentence per coded refusal. */
  codes: Record<AccountFailureCode, string>;
  /** No answer at all: offline, DNS, CORS — or a refresh that could not reach the server. */
  offline: string;
  /** The request ran past its timeout. */
  timeout: string;
  /** A 5xx with no code: the server's fault, not the reader's. */
  server: string;
  /** HTTP 429, given the wait its `Retry-After` asks for in seconds, or `undefined`. */
  rateLimited: (seconds?: number) => string;
  /** Anything else. */
  failed: string;
}

// Defined in ./account-failure-labels, which holds no code but the words (0.34, KS U8).
export { DEFAULT_ACCOUNT_FAILURE_LABELS };

/** Every code {@link describeAccountFailure} words, in its table's order — for an app's
 *  tests, and a review that lists them. */
export const ACCOUNT_FAILURE_CODES: readonly AccountFailureCode[] = Object.freeze(
  Object.keys(DEFAULT_ACCOUNT_FAILURE_LABELS.codes) as AccountFailureCode[],
);
const WORDED: ReadonlySet<string> = new Set(ACCOUNT_FAILURE_CODES);

/** What {@link describeAccountFailure} takes beside the error and the words. */
export interface DescribeAccountFailureOptions {
  /**
   * The app's own coded refusals: called with a code the kit does not word, and the body
   * that carries it (its extra fields: a team's name, a limit), answering the app's
   * sentence, or `undefined` to go on. Never asked for one of the kit's codes.
   */
  appCode?: (code: string, body: Record<string, unknown>) => string | undefined;
  /** Billing's words: its codes are worded as `billingRefusalText` words them (the payer's
   *  sentences), after `appCode` — which may keep its own sentence for one of them and answer
   *  `undefined` for the rest (`describeApiFailure`'s order). The hooks pass the provider's. */
  billing?: BillingLabels;
}

/**
 * The account words for a failure, or `undefined` where all they could say is `failed` — the
 * one ladder {@link describeAccountFailure}, {@link useFailureBeside} and the kit parts' own
 * describers stand on (refactor audit 2026-12-08, ACC-1: each read the failure itself, and
 * the feedback pages told "nothing to say" by comparing with `describe(undefined)`). Its
 * order is {@link describeAccountFailure}'s.
 */
function accountWords(
  error: unknown,
  failure: FailureKind,
  labels: AccountFailureLabels,
  options: DescribeAccountFailureOptions & Pick<KitPartCall, "partCodes">,
): string | undefined {
  if (failure.kind === "transient") return labels.offline;
  // A kit part's own codes (a team's refusals), before the account's: the part knows them.
  if (options.partCodes) {
    const body = errorBodyWithCode(error, (value) => typeof value === "string");
    const own = body ? options.partCodes(body.code as string, body) : undefined;
    if (own !== undefined) return own;
  }
  const code = authErrorCode(error);
  if (code !== undefined && WORDED.has(code)) return labels.codes[code as AccountFailureCode];
  if (options.appCode) {
    const body = errorBodyWithCode(error, (value) => typeof value === "string" && !WORDED.has(value));
    const own = body ? options.appCode(body.code as string, body) : undefined;
    if (own !== undefined) return own;
  }
  const billing = options.billing ? billingRefusalText(error, options.billing) : null;
  if (billing !== null) return billing;
  switch (failure.kind) {
    case "timeout":
      return labels.timeout;
    case "offline":
      return labels.offline;
    case "bug":
      return undefined;
  }
  if (failure.status === 429) return labels.rateLimited(failure.retryAfter);
  if (failure.status === 401) return labels.codes.session_ended;
  if (failure.status >= 500) return labels.server;
  return undefined;
}

/**
 * The sentence for a failed account request, in this order:
 *
 *  1. a request the session refresh could not get through (`isTransientRefreshFailure`)
 *     → `offline`: its own 401 would otherwise read as the session's end;
 *  2. a code the kit words → its sentence;
 *  3. another code → the app's `appCode`, when it has words; then billing's words, with
 *     `billing`;
 *  4. a 429 → `rateLimited`, with the wait `Retry-After` asks for;
 *  5. no answer → `timeout` for a cut-off request, else `offline` (axios's error without a
 *     `response`, `fetch`'s own network TypeError — any other TypeError is a bug, or the
 *     client's own "answered no session", and reads `failed`: refactor audit 2026-12-08,
 *     ACC-3, the rule `describeApiFailure` took in 0.67.1);
 *  6. an uncoded 401 → `codes.session_ended`; a 5xx → `server`; anything else → `failed`.
 *
 * Reads the code wherever the kit's other readers do (`authErrorCode`: axios, ofetch, a
 * generated client, FastAPI's nested `detail`), and what the failure was through the one
 * reading every ladder shares (`failureKind`, refactor audit 2026-12-08, ACC-1).
 */
export function describeAccountFailure(
  error: unknown,
  labels: AccountFailureLabels,
  options: DescribeAccountFailureOptions = {},
): string {
  return accountWords(error, failureKind(error), labels, options) ?? labels.failed;
}

/**
 * {@link describeAccountFailure} with the provider's words — its `accountFailure` namespace,
 * and `billing` for billing's codes: `const describe = useDescribeAccountFailure();
 * toast.error(describe(error))`, or a card's `describeError`. `labels` overrides the
 * provider's, as every kit namespace does.
 */
export function useDescribeAccountFailure(
  options: Omit<DescribeAccountFailureOptions, "billing"> & { labels?: LabelOverride<AccountFailureLabels> } = {},
): (error: unknown) => string {
  const labels = useKitLabels("accountFailure", DEFAULT_ACCOUNT_FAILURE_LABELS, options.labels);
  const billing = useKitLabels("billing", DEFAULT_BILLING_LABELS);
  const { appCode } = options;
  return (error) => describeAccountFailure(error, labels, { appCode, billing });
}

/**
 * A kit form's or card's `describeError`, which each asks FIRST: `undefined` for what the
 * component words itself (the codes in `handled`, a dismissed passkey prompt, an uncoded 4xx
 * it calls a plain failure), the account words for the rest — a code it does not know, no
 * answer, a throttle, the server's fault, the app's own codes. Answering everything would
 * have taken the field-level messages (a wrong password under its field) away from the cards.
 *
 * Public since 0.64 (Kurvenschmiede): an app that hands a kit part its own `describeError`
 * builds it here with the codes that part words itself, so it neither repeats the part's
 * field-level messages nor leaves a refusal unsaid.
 */
export function useFailureBeside(
  handled: readonly KitErrorCode[],
  appCode?: DescribeAccountFailureOptions["appCode"],
): (error: unknown) => string | undefined {
  const labels = useKitLabels("accountFailure", DEFAULT_ACCOUNT_FAILURE_LABELS);
  const billing = useKitLabels("billing", DEFAULT_BILLING_LABELS);
  return (error) => {
    if (error instanceof Error && error.name === "AbortError") return undefined;
    const code = authErrorCode(error);
    if (code !== undefined && handled.includes(code)) return undefined;
    const failure = failureKind(error);
    const words = accountWords(error, failure, labels, { appCode, billing });
    // A code, no answer, the server's fault: said here, if only as `failed`. An uncoded 4xx
    // the account words have nothing for is the card's own to word.
    if (code !== undefined || failure.kind !== "answered" || failure.status >= 500) return words ?? labels.failed;
    return words;
  };
}

/** An uncoded 4xx's own sentence: a FastAPI `detail` that is a string (a validation 422's
 *  list is not one). English on every locale — but the server's reason, which the apps
 *  showed before, where the part's own words say only that it failed. A coded refusal's
 *  `detail` is never read: its code is the contract. */
function uncodedSentence(failure: FailureKind): string | undefined {
  if (failure.kind !== "answered" || failure.status < 400 || failure.status >= 500) return undefined;
  if (failure.code !== undefined || typeof failure.detail !== "string") return undefined;
  const said = failure.detail.trim();
  return said === "" ? undefined : said;
}

/** One call of what {@link useKitPartFailure} answers.
 *  @internal */
export interface KitPartCall {
  /** The part's own coded refusals, asked before the account's: a team's, naming the team
   *  in hand when the answer names none. */
  partCodes?: (code: string, body: Record<string, unknown>) => string | undefined;
  /** The part's own sentence for what failed ("Could not send the reply."). Default: the
   *  hook's, else `failed`. */
  fallback?: string;
}

/** What {@link useKitPartFailure} takes.
 *  @internal */
export interface KitPartFailureOptions extends KitPartCall {
  /** The app's `describeError`, asked first: its words for a refusal, or `undefined`. */
  describeError?: (error: unknown) => ReactNode | undefined;
  /** The app's own coded refusals, after the kit's. */
  appCode?: DescribeAccountFailureOptions["appCode"];
}

/** What {@link useKitPartFailure} answers.
 *  @internal */
export interface KitPartFailure {
  (error: unknown, call?: KitPartCall): ReactNode;
  /** As a string, for a kit part that toasts one: the app's answer when it is a string, the
   *  kit's words otherwise. */
  text(error: unknown, call?: KitPartCall): string;
}

/**
 * A failed request on a kit part — the teams, the roster, the invitations, the feedback
 * pages — as one sentence, in this order (refactor audit 2026-12-08, ACC-1: four hand-written
 * ladders, re-ordered by six fixes in three weeks):
 *
 *  1. the app's `describeError`;
 *  2. a request the session refresh could not get through → `offline`;
 *  3. the part's own codes (`partCodes`);
 *  4. the kit's account codes; the app's `appCode`; billing's words;
 *  5. no answer, a throttle, an uncoded 401, the server's fault — the account words;
 *  6. an uncoded 4xx → the server's `detail` sentence, as `describeApiFailure` and the
 *     feedback pages always said it (one rule since 0.72; the roster, the teams and the
 *     invitations said "That didn't work");
 *  7. the part's `fallback`, else `failed`.
 *
 * Not `useFailureBeside`: that one is a form's `describeError`, and leaves an uncoded 4xx
 * to the form's own words.
 *
 * @internal Package-private — not re-exported from any entry.
 */
export function useKitPartFailure(options: KitPartFailureOptions = {}): KitPartFailure {
  const labels = useKitLabels("accountFailure", DEFAULT_ACCOUNT_FAILURE_LABELS);
  const billing = useKitLabels("billing", DEFAULT_BILLING_LABELS);
  const { describeError, appCode } = options;
  const kit = (error: unknown, call: KitPartCall = {}): string => {
    const failure = failureKind(error);
    const partCodes = call.partCodes ?? options.partCodes;
    return (
      accountWords(error, failure, labels, { partCodes, appCode, billing }) ??
      uncodedSentence(failure) ??
      call.fallback ??
      options.fallback ??
      labels.failed
    );
  };
  return Object.assign((error: unknown, call?: KitPartCall) => describeError?.(error) ?? kit(error, call), {
    text: (error: unknown, call?: KitPartCall) => {
      const own = describeError?.(error);
      return typeof own === "string" ? own : kit(error, call);
    },
  });
}
