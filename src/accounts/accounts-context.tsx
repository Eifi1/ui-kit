import { createContext, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { AccountMe } from "./accounts-api";
import type { AccountsClient } from "./accounts-client";
import type { AccountUser } from "./session-store";

/**
 * The accounts client for the kit's account pages, hooks and settings sections
 * (docs/auth-harmonization.md §12.9): the app makes one client at module scope and hands it
 * down once, under its TanStack `QueryClientProvider`.
 */

/** Typed loosely: the context holds one app's client, whatever its user type. The hooks
 *  name `U` when they read it. */
const AccountsContext = createContext<AccountsClient<AccountUser> | null>(null);

/** The query keys the kit's account hooks use, under one root, so an app can invalidate or
 *  drop them together — and the provider drops them when the account changes. */
export const accountQueryKeys = {
  all: ["accounts"] as const,
  me: ["accounts", "me"] as const,
  emailChange: ["accounts", "email-change"] as const,
  sessions: ["accounts", "sessions"] as const,
  passkeys: ["accounts", "passkeys"] as const,
  /** The second factor's status (0.64): on or off, and the backup codes left. */
  twoFactor: ["accounts", "two-factor"] as const,
  deletionTerms: ["accounts", "deletion-terms"] as const,
  invitations: ["accounts", "admin", "invitations"] as const,
  /** Everything the admin reads (0.64): an action invalidates it all at once. */
  admin: ["accounts", "admin"] as const,
  roster: (query: object) => ["accounts", "admin", "users", query] as const,
  adminActions: (query: object) => ["accounts", "admin", "actions", query] as const,
  adminAttention: ["accounts", "admin", "attention"] as const,
  adminMail: ["accounts", "admin", "mail"] as const,
  /** The verdicts the viewer may see (0.64); a save or a clear patches the answer. */
  translationReviews: ["accounts", "translations", "reviews"] as const,
  /** The strings the review reads, per set of languages: what the app ships, so they
   *  never go stale in a tab. */
  translationStrings: ["accounts", "translations", "strings"] as const,
  invitationCheck: (token: string) => ["accounts", "invitation-check", token] as const,
  /** Every feedback list (0.64): a write invalidates them all. Under their own root, as the
   *  comment threads (`feedbackCommentsQueryKey`, `["feedback", "comments", id]`) and the apps'
   *  own keys are, NOT under `accounts`: an app persisting its cache denies the account's root
   *  (the account, its sessions, its passkeys) and keeps a reader's own reports for offline
   *  (Kurvenschmiede's U10 on dev.5). */
  feedback: ["feedback"] as const,
  feedbackMine: ["feedback", "mine"] as const,
  feedbackAll: ["feedback", "all"] as const,
  /** Every public page of titles, whatever its query: a vote's answer is written into each. */
  feedbackPublicLists: ["feedback", "public", "list"] as const,
  feedbackPublic: (query: object) => ["feedback", "public", "list", query] as const,
  feedbackPublicOne: (id: number) => ["feedback", "public", "one", id] as const,
  /** Every team list (0.64, server-kit 0.32's opt-in teams): a change invalidates them all.
   *  Under their own root, as the feedback's, not under `accounts`. */
  teams: ["teams"] as const,
  /** The teams the caller is in (`GET /teams`). */
  teamsMine: ["teams", "mine"] as const,
  /** Every team, for the admin (`GET /admin/teams`). */
  teamsAdmin: ["teams", "admin"] as const,
  /** Billing (0.68, server-kit 0.34's billing layer 2): a landing invalidates it all. The
   *  three apps' own keys, spelt as keksdose, Kurvenschmiede and kastlan spelt them, so an
   *  app's own invalidation by `["billing"]` and its persister's deny list keep working.
   *  Under their own root, as the feedback's: one account's subscription is never the
   *  next one's, so the provider drops it when the account changes. */
  billing: ["billing"] as const,
  /** `GET /billing/status`: whether billing exists, and kastlan's standing beside it. */
  billingStatus: ["billing", "status"] as const,
  /** `GET /billing/overview`: the payer's own subscription. */
  billingOverview: ["billing", "overview"] as const,
  /** `GET /billing/plans`: the plans on sale, with kastlan's `current`. */
  billingPlans: ["billing", "plans"] as const,
  /** `GET /admin/plans` (0.68): the operator's catalogue, under the admin's root. */
  adminPlans: ["accounts", "admin", "plans"] as const,
  /** `GET /admin/legal-changes` (0.68): each change's mail, under the admin's root. */
  adminLegalChanges: ["accounts", "admin", "legal-changes"] as const,
  /** `GET /notifications/settings` (0.68, server-kit 0.34): the one resource the types
   *  card, the quiet hours and keksdose's check-up read — the three apps' own key. */
  notificationSettings: ["notifications", "settings"] as const,
  /** `GET /legal/changes` (0.68): public, the same for every account, so the provider
   *  keeps it — keksdose's key (Kurvenschmiede's was `["legal-changes"]`, kastlan's
   *  `["meta", "legal-changes"]`). */
  legalChanges: ["legal", "changes"] as const,
};

export interface AccountsProviderProps {
  client: AccountsClient<AccountUser>;
  children?: ReactNode;
}

/**
 * Hands the client to the kit's account parts: `<AccountsProvider client={accounts}>` inside
 * the app's `QueryClientProvider`.
 *
 * When the account in the session changes — a sign-out, another tab, a sign-in as someone
 * else — it drops the kit's own queries (`accountQueryKeys.all`, and the feedback's
 * `accountQueryKeys.feedback`, the teams' `accountQueryKeys.teams`, and since 0.68 the
 * billing's and the notification settings', roots of their own so an app may persist them):
 * what one account read
 * (its sessions, its passkeys, its pending address) is never shown to the next one in this
 * tab, Kurvenschmiede's F33. The app's own queries are its `onSessionEnded`'s to drop.
 */
export function AccountsProvider({ client, children }: AccountsProviderProps) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let account = client.useSession.getState().user?.id ?? null;
    return client.useSession.subscribe((state) => {
      const next = state.user?.id ?? null;
      if (next === account) return;
      account = next;
      queryClient.removeQueries({ queryKey: accountQueryKeys.all });
      // The feedback's own root (0.64): one account's reports are never the next one's.
      queryClient.removeQueries({ queryKey: accountQueryKeys.feedback });
      // The teams' own root (0.64): one account's teams are never the next one's.
      queryClient.removeQueries({ queryKey: accountQueryKeys.teams });
      // 0.68: the subscription and the notification switches are the account's too. The
      // legal changes are public and stay.
      queryClient.removeQueries({ queryKey: accountQueryKeys.billing });
      queryClient.removeQueries({ queryKey: accountQueryKeys.notificationSettings });
    });
  }, [client, queryClient]);
  return <AccountsContext.Provider value={client}>{children}</AccountsContext.Provider>;
}

/** The client {@link AccountsProvider} hands down. Throws outside one: a page or hook of the
 *  kit's that cannot reach the session would otherwise act as signed out, silently. */
export function useAccountsClient<U extends AccountUser = AccountMe>(): AccountsClient<U> {
  const client = useContext(AccountsContext);
  if (!client) throw new Error("useAccountsClient needs an <AccountsProvider client={…}> above it");
  return client as unknown as AccountsClient<U>;
}
