// The English words of ./api-failure, in a module with no code beyond them: the English
// catalogue (src/i18n/defaults.ts) imports them without the function, as it does
// ../accounts/account-failure-labels.

import { englishRateLimited } from "../auth/auth-errors-labels";
import type { ApiFailureLabels } from "./api-failure";

/** 0.67: what `describeApiFailure` says, in English. Offline, the timeout, the server's
 *  fault, a throttle, the session's end and "didn't work" are `accountFailure`'s words, so a
 *  failure reads the same from an account card and from an app's own page; the rest is
 *  Kurvenschmiede's `apiErrorMessage`, reviewed in its seven languages. */
export const DEFAULT_API_FAILURE_LABELS: ApiFailureLabels = {
  offline: "Can’t reach the server. Check your connection and try again.",
  timeout: "The server took too long to answer. Please try again.",
  sessionEnded: "Your session has ended. Please sign in again.",
  forbidden: "You are not allowed to do that.",
  notFound: "That no longer exists — somebody may have deleted it.",
  conflict: "Somebody else changed that first.",
  tooLarge: "That file is too large.",
  rateLimited: englishRateLimited,
  server: "Something went wrong on the server. Please try again later.",
  rejected: (status) => `The server rejected that (${status}).`,
  withId: (message, id) => `${message} (reference ${id})`,
  andMore: (message, count) => `${message} — and ${count} more ${count === 1 ? "problem" : "problems"}`,
  failed: "That didn’t work. Please try again.",
};
