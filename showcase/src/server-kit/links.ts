import { PAGES } from "../routes";

/**
 * Kit parts ↔ server parts: which showcase pages each server-kit module is the other half
 * of. One map, read both ways — a server page lists its "Kit counterparts" from it, and
 * the page frame (showcase.tsx) puts a "Server side" link under the title of every kit
 * page it names — so the two directions cannot disagree.
 *
 * Keyed by the module's short name (`user_admin`, `feedback.router`), valued by kit page slugs from
 * routes.tsx. A slug that is not a page fails the server-kit test, so a renamed page
 * shows up there rather than as a dead link.
 *
 * Small and free of the export on purpose: the page frame imports it on every page, and
 * the JSON belongs to the Server kit group's own chunk.
 */
export const KIT_COUNTERPARTS: Readonly<Record<string, readonly string[]>> = {
  // The sign-in, register, reset and verify pages, and the session rules behind them.
  auth: ["auth-account"],
  // server-kit 0.29 (auth §12): the account layer — the routes those pages call, the service
  // and ports behind them, their mails, the passkey ceremony and the `[sql]` tables.
  "auth.router": ["auth-account"],
  "auth.service": ["auth-account"],
  "auth.ports": ["auth-account"],
  "auth.mails": ["auth-account"],
  "auth.passkeys": ["auth-account"],
  "auth.sql": ["auth-account"],
  // server-kit 0.30–0.31: the daily jobs, the ready signer and hasher (the account pages),
  // the admin half (the admin pages), the feedback's and the verdicts' ready tables.
  "auth.jobs": ["auth-account"],
  "auth.jwt_signer": ["auth-account"],
  "auth.bcrypt_hasher": ["auth-account"],
  // server-kit 0.32: the TOTP secret's ready seal (the second factor on the account pages).
  "auth.seal": ["auth-account"],
  "user_admin.router": ["user-admin"],
  "user_admin.service": ["user-admin"],
  "user_admin.scope": ["user-admin"],
  "user_admin.ports": ["user-admin"],
  // server-kit 0.32: the opt-in teams (AccountTeamsSection and AccountTeamsPage beside the
  // user admin's parts).
  teams: ["user-admin"],
  "teams.router": ["user-admin"],
  "teams.sql": ["user-admin"],
  "feedback.sql": ["feedback-compose", "feedback-inbox"],
  "translation_review.sql": ["localisation", "kit-review"],
  // The admin roster, actions and invitations — and the account's own email change,
  // sessions, deletion and export, which the Auth page shows.
  user_admin: ["user-admin", "auth-account"],
  // One PATCH rule and the account's language: the settings rows, and the kit's own
  // language resolution beside `canonical_locale`.
  settings: ["settings", "localisation"],
  // The demo's start, banner and end, and the routing that lets a demo through.
  demo: ["landing-demo"],
  // The dev-only role and plan switch (0.14) behind the Account section of the Shell
  // page's `DevMenu`.
  dev_switch: ["shell"],
  // The plans, the standing and the read-only lock the Subscription page's parts render.
  billing: ["subscription"],
  // The reset and email-change mails the Auth page's forms ask for.
  mail: ["auth-account"],
  // The types, switches, quiet hours, push devices and unsubscribe token the
  // Notifications page's cards read and write (server-kit 0.9).
  notifications: ["notifications"],
  // server-kit 0.16: the inbox routes and the queue's tick job as router factories (the
  // `fastapi` extra), nested like `feedback.router`; the Notifications page's inbox reads them.
  "notifications.router": ["notifications"],
  feedback: ["feedback-compose", "feedback-inbox"],
  // The same two pages' routes, as one router factory (server-kit 0.9, the `fastapi`
  // extra). Nested: its anchor is `#feedback.router` (server-kit/api.ts anchors).
  "feedback.router": ["feedback-compose", "feedback-inbox"],
  // The attachment policy behind the feedback dialog's attachment field.
  uploads: ["feedback-compose"],
  // server-kit 0.26: the object store the same field's files are kept in, behind the app's
  // feedback `AttachmentStorage` (server-services §2.5).
  objects: ["feedback-compose"],
  // `Retry-After` and the per-address delay, which `isRateLimited` / `retryAfterSeconds`
  // read; and the feedback routes' upload and crash windows.
  limiter: ["auth-account", "feedback-compose"],
  // `{detail, code}` — the codes the auth pages switch on instead of the English detail.
  errors: ["auth-account"],
  translation_review: ["localisation", "kit-review"],
  // server-kit 0.10: the review's routes as one factory (the `fastapi` extra), nested
  // like `feedback.router`; the kit's review page talks to them.
  "translation_review.router": ["localisation", "kit-review"],
  // server-kit 0.15: tour progress on the account and its routes, which the Tour page's
  // `useTourProgress({account})` reads and writes (tours §10).
  tours: ["tour"],
  "tours.router": ["tour"],
  // server-kit 0.15: the sync shapes behind the Offline page's cache and dialogs (local-first §1).
  // server-kit 0.16: the same shapes are the sync engine's wire (local-first §2.3).
  sync: ["offline", "sync"],
  // server-kit 0.10: the layer-2 services' shared clock; no page of the kit has one.
  clock: [],
  // The extra-origin CORS that lets this very site's Kit review page call the configured app.
  cors: ["kit-review"],
  // The scheduler's token on an app's job routes (server-kit 0.8): no kit page speaks it.
  jobs: [],
  // server-kit 0.21: the dependency audit a backend's gate runs, as the frontends' `npm
  // audit --audit-level=high`; a tool, so no kit page renders it.
  dependency_audit: [],
  // server-kit 0.22: a legal change's list and mail, behind the Account page's
  // `LegalChangeNotice` (legal §3.5).
  legal: ["auth-account"],
  // server-kit 0.33 (round A of the kit inventory): what every backend wrote around its
  // FastAPI app. None has a page of its own here: they serve the routes, not a screen.
  app_routes: [],
  database: [],
  "database.dependencies": [],
  "database.schema": [],
  "database.testing": [],
  "database.local_setup": [],
  version: [],
  "version.router": [],
  request_log: [],
  "dev_switch.router": ["shell"],
  dependency_check: [],
  // server-kit 0.34 (rounds B and C of the kit inventory): layer 2 of billing, the legal
  // change, the notification settings, the demo and the tours — the routes the kit's
  // `/accounts` hooks of ui-kit 0.68 call. No page shows those hooks (they draw nothing), so
  // each module points at the pages whose parts they feed: the Subscription group's, the
  // admin's plan change, the Account page's legal notice, the Notifications page, the
  // landing's demo, the Tour page.
  "billing.router": ["subscription", "user-admin"],
  "billing.service": ["subscription"],
  "billing.ports": ["subscription"],
  "billing.sql": ["subscription"],
  "legal.router": ["auth-account"],
  "legal.service": ["auth-account"],
  "legal.sql": ["auth-account"],
  "notifications.settings_router": ["notifications"],
  "notifications.sql": ["notifications"],
  "demo.router": ["landing-demo"],
  "demo.sql": ["landing-demo"],
  "tours.sql": ["tour"],
  // The jobs' one route, and the feedback loop's command: tools, no screen of the kit.
  "jobs.router": [],
  "feedback.loop": [],
  // The help assistant: the kit draws no assistant — the help menu links to the app's page.
  assistant: [],
  "assistant.router": [],
  "assistant.corpus_build": [],
  "assistant.gemini": [],
  // Encryption at rest and the metrics serve the database and the operator, not a screen.
  at_rest: [],
  "at_rest.sql": [],
  "at_rest.rotation": [],
  metrics: [],
};

/** The Server kit page a module is documented on (routes.tsx `serverModules`). */
export function serverPageOf(module: string): string | undefined {
  return PAGES.find((p) => p.serverModules?.includes(module))?.slug;
}

/** The server modules a kit page is the client half of, in the map's order. */
export function serverModulesFor(kitSlug: string): string[] {
  return Object.entries(KIT_COUNTERPARTS)
    .filter(([, slugs]) => slugs.includes(kitSlug))
    .map(([module]) => module);
}
