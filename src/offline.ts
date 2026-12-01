// `@eifi1/ui-kit/offline` — local-first phase 1 (docs/local-first-harmonization.md §1.6,
// 0.45): the persisted query cache with its scrub list, the sign-out question while changes
// wait, the service-worker update prompt, and the shared-computer choice.
//
// The only entry point that requires `@tanstack/react-query`,
// `@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister` and
// `idb-keyval` — optional peers for that reason. NOT re-exported from the main barrel, which
// would make them everyone's install; the packaging contract test holds that line. Since 0.63
// the entry loads with `@tanstack/react-query` alone: `createQueryPersistence` imports the
// persister and idb-keyval on first use, so an app that takes only `SharedComputerChoice` or
// `useFeedbackCommentsQuery` installs neither.
export {
  createQueryPersistence,
  DEFAULT_SCRUB_FIELDS,
  isCacheSafe,
  removeStaleQueryCopies,
} from "./offline/query-persistence";
export type {
  QueryPersistence,
  QueryPersistenceOptions,
  QueryPersistenceStorage,
  RemoveStaleQueryCopiesOptions,
  ScrubField,
} from "./offline/query-persistence";
export { SignOutPendingDialog, DEFAULT_SIGN_OUT_PENDING_DIALOG_LABELS } from "./offline/sign-out-pending-dialog";
export type { SignOutPendingDialogProps, SignOutPendingDialogLabels } from "./offline/sign-out-pending-dialog";
export { PwaUpdatePrompt, DEFAULT_PWA_UPDATE_PROMPT_LABELS } from "./offline/pwa-update-prompt";
export type { PwaUpdatePromptProps, PwaUpdatePromptLabels } from "./offline/pwa-update-prompt";
// 0.46 (kastlan K3): the service worker registered once at start, its update state as a store.
export { createServiceWorkerUpdates, useServiceWorkerUpdate } from "./offline/service-worker-updates";
export type { RegisterServiceWorker, ServiceWorkerUpdates } from "./offline/service-worker-updates";
export {
  SharedComputerChoice,
  DEFAULT_SHARED_COMPUTER_LABELS,
  isSharedComputer,
  setSharedComputer,
} from "./offline/shared-computer";
export type { SharedComputerChoiceProps, SharedComputerLabels, SharedComputerStorage } from "./offline/shared-computer";
// 0.62 (Marcel 2026-11-12): an abandoned shared-computer tab signs itself out after 15 idle
// minutes, beside server-kit 0.27's short life for a shared session.
export { useSharedComputerIdleSignOut } from "./offline/shared-computer-idle";
export type { SharedComputerIdleSignOutOptions } from "./offline/shared-computer-idle";
// 0.46 (§2.3): the leaf utilities, shared with `@eifi1/ui-kit/sync` from one module that imports no peer.
export {
  isOfflineError,
  randomUuid,
  readLocalFirst,
  stampAfter,
  uuid5,
  uuid5Sync,
  writeLocalFirst,
} from "./offline/local-first";
// 0.61 (Marcel 2026-11-12): one report's comment thread through the app's TanStack cache, so
// a persisted cache keeps it for offline reading — keksdose's hook, for every app.
export { useFeedbackCommentsQuery, feedbackCommentsQueryKey } from "./offline/feedback-comments-query";
export type { UseFeedbackCommentsQueryOptions } from "./offline/feedback-comments-query";
// 0.67 (kit round A, A19): a server's answer once the inputs held still, the last answer kept on
// screen meanwhile — Staunlabor's useSettledQuery, which Kurvenschmiede wrote inline three times.
export { useSettledQuery } from "./offline/settled-query";
export type { SettledQueryOptions } from "./offline/settled-query";
