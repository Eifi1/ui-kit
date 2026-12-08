import { SERVER_KIT_API } from "../server-kit/api";
import { TEXT_SIZES } from "../../../src/theme/text-size";
import { CONTRAST_MODES } from "../../../src/theme/contrast";
import type { AccountAppearanceFields, AccountAppearancePatch } from "../../../src/settings/use-account-appearance";
import type { DemoSessionUser } from "../../../src/demo/demo-session";
import type { AccountErrorCode, DemoErrorCode } from "../../../src/auth/auth-errors";
import type { AdminPerson } from "../../../src/admin/admin-parts";
import { ADMIN_ACTION_KINDS } from "../../../src/admin/admin-action-log";
import { USER_ROSTER_MAX_PAGE_SIZE, USER_ROSTER_PAGE_SIZE } from "../../../src/admin/user-roster";
import { FEEDBACK_CATEGORY_ORDER, FEEDBACK_STATUS_ORDER } from "../../../src/feedback/feedback-vocabulary";
import { FEEDBACK_QUEUE_STATUSES } from "../../../src/feedback/feedback-record";
import type {
  FeedbackComment,
  FeedbackEntryKind,
  FeedbackPublicListItem,
  FeedbackReply,
} from "../../../src/feedback/feedback-public-types";
import { SUBSCRIPTION_STATUSES } from "../../../src/billing/billing-labels";
import type {
  BillingOverview,
  PortalRequest,
  PortalTarget,
  PlanSwitchRequest,
  SubscriptionSource,
} from "../../../src/billing/billing-overview";
import type { PlanChoice } from "../../../src/billing/plan-card";
import { CHECKOUT_RETURN_PARAM, CHECKOUT_RETURN_VALUE } from "../../../src/billing/checkout-return";
import type { NotificationInboxItem } from "../../../src/notifications/notification-inbox";
import type {
  DigestCadence,
  NotificationSettingsPatch,
  NotificationSwitches,
} from "../../../src/notifications/notification-types";
import type { TourProgressAccount, TourProgressBody } from "../../../src/tour/use-tour-progress";
import type {
  ApiTranslationReview,
  ApiTranslationReviewWrite,
  ApiTranslationReviewsResponse,
  TranslationVerdict,
} from "../../../src/lib/translation-review";
import type { SyncPageCursor, SyncRefusalBody, SyncRequestBody, SyncWireChange } from "../../../src/sync/wire";
import type {
  AccountAdminActionPage,
  AccountAdminActionRow,
  AccountAdminUser,
  AccountDeletionResult,
  AccountDeletionTerms,
  AccountEmailChange,
  AccountEmailConfirmed,
  AccountEmailVerification,
  AccountInvitation,
  AccountInvitationAccepted,
  AccountInvitationCheck,
  AccountInvitationDraft,
  AccountMe,
  AccountPasskey,
  AccountPasskeyOptions,
  AccountPasswordReset,
  AccountProfilePatch,
  AccountRosterPage,
  AccountRosterQuery,
  AccountSessionInfo,
  AccountTwoFactorEnabled,
  AccountTwoFactorSetup,
  AccountTwoFactorStatus,
} from "../../../src/accounts/accounts-api";
import { ACCOUNT_TEAM_ERROR_CODES } from "../../../src/accounts/account-teams-api";
import type {
  AccountAdminPlan,
  AccountBillingPlan,
  AccountBillingStatus,
  AccountPlanGrant,
  AccountProviderPage,
} from "../../../src/accounts/account-billing-api";
import type { DemoStartOptions } from "../../../src/accounts/account-demo";
import type {
  AccountLegalChangeSendResult,
  AccountLegalChangeSendState,
  AccountLegalChangeStanding,
  AccountLegalChangeStop,
} from "../../../src/accounts/account-legal-api";
import type { AccountNotificationSettings, AccountUnsubscribed } from "../../../src/accounts/account-notifications-api";
import type {
  AccountAdminTeam,
  AccountAdminTeams,
  AccountTeam,
  AccountTeamInvitation,
  AccountTeamInvited,
  AccountTeamMember,
  AccountTeamMemberDraft,
  AccountTeamRole,
} from "../../../src/accounts/account-teams-api";

/**
 * KIT-15 (round 0.49): the vocabularies and wire shapes written twice — in this package's
 * TypeScript and in server-kit's Python — checked against server-kit's API export
 * (`showcase/src/server-kit/api.json`, pinned per server-kit release by
 * `npm run sync:server-kit`). Before this, each side was held to the other by a comment
 * and a hard-coded value in a test; a server-kit release that renamed a code or a field
 * now fails here on the next sync.
 *
 * The two packages keep separate versions (the decision of round 0.49: keep A). The
 * snapshot is the contract between them: the release this ui-kit is tested against is
 * `api.json`'s `kit_version`.
 *
 * Values are compared as sets where the order is the kit's own (a lifecycle, a menu);
 * keys of a TypeScript shape are listed through {@link keysOf}/{@link membersOf}, whose
 * mapped parameter types make the list exhaustive at compile time — a field added to the
 * TS interface and not here fails `tsc`, a field listed here and not on the interface too.
 */

const api = SERVER_KIT_API;

/** A member of a server-kit module (`auth`, `user_admin`, …) by name. */
function member(module: string, name: string) {
  const mod = api.modules.find((m) => m.name === `eifi1_server_kit.${module}`);
  if (!mod) throw new Error(`server-kit has no module ${module}`);
  const found = mod.members.find((m) => m.name === name);
  if (!found) throw new Error(`server-kit's ${module} has no ${name}`);
  return found;
}

/** An enum's wire values. */
const enumValues = (module: string, name: string) => (member(module, name).values ?? []).map((v) => String(v.value));

/** A model's field names. */
/** A model's wire fields: a `ClassVar` is the class's knob (`offered_locales`, 0.36's
 *  `last_name_required`), never in a body or an answer. */
const fieldNames = (module: string, name: string) =>
  (member(module, name).fields ?? []).filter((f) => !f.type?.startsWith("ClassVar[")).map((f) => f.name);

/** The string literals of a field's `Literal[...]` type — `stopped: Literal['these', 'all']`. */
function fieldLiterals(module: string, name: string, field: string): string[] {
  const type = (member(module, name).fields ?? []).find((f) => f.name === field)?.type ?? "";
  return [...type.matchAll(/'([^']*)'/g)].map((m) => m[1]);
}

/** The string literals in a constant's signature — `X: tuple[...] = ("a", "b")`. */
function constantStrings(module: string, name: string): string[] {
  const signature = member(module, name).signature;
  const value = signature.slice(signature.indexOf("=") + 1);
  return [...value.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

/** `T`'s declared keys, without an index signature's `string` (an app's fields beside). */
type DeclaredKeys<T> = keyof {
  [K in keyof T as string extends K ? never : number extends K ? never : K]: true;
};

/** Every declared key of `T`, listed in an object literal the compiler checks both ways. A
 *  type that also takes an app's fields (`[field: string]: unknown`) is held to its declared
 *  keys too: through `keyof` alone it would take any list (0.66, API-2). */
function keysOf<T>(record: { [K in DeclaredKeys<T>]-?: true }): string[] {
  return Object.keys(record);
}

/** Every member of a string union, listed the same way. */
function membersOf<U extends string>(record: Record<U, true>): string[] {
  return Object.keys(record);
}

const sorted = (values: readonly string[]) => [...values].sort();

/** `expected ⊆ actual`, naming what is missing. */
function expectSubset(of: readonly string[], within: readonly string[], what: string) {
  expect(
    of.filter((key) => !within.includes(key)),
    `${what}: not in server-kit's shape`,
  ).toEqual([]);
}

describe("server-kit's vocabularies, as this package writes them", () => {
  it("names the release it is checked against", () => {
    expect(api.kit_version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  // 1. src/theme/text-size.ts ↔ auth/schemas.py TEXT_SIZES
  it("text sizes: TEXT_SIZES, value for value and in order", () => {
    expect([...TEXT_SIZES]).toEqual(constantStrings("auth", "TEXT_SIZES"));
  });

  // 2. src/theme/contrast.ts ↔ auth/schemas.py CONTRAST_MODES
  it("contrast modes: CONTRAST_MODES, value for value and in order", () => {
    expect([...CONTRAST_MODES]).toEqual(constantStrings("auth", "CONTRAST_MODES"));
  });

  // 3. src/settings/use-account-appearance.ts, src/demo/demo-session.ts ↔ auth/schemas.py
  it("/auth/me: the fields the kit reads are UserResponse's, the PATCH's are ProfileUpdate's", () => {
    const user = fieldNames("auth", "UserResponse");
    expectSubset(keysOf<AccountAppearanceFields>({ text_size: true, contrast: true }), user, "AccountAppearanceFields");
    // Neither is server-kit's: `isDemo` is a client's camel-cased copy, and `is_demo` the
    // field an app adds when it subclasses UserResponse (auth/schemas.py's own example).
    // Listed so a new DemoSessionUser field has to be placed here; neither is compared.
    keysOf<DemoSessionUser>({ is_demo: true, isDemo: true });
    type PatchKey = AccountAppearancePatch extends infer P ? (P extends unknown ? keyof P : never) : never;
    expectSubset(
      membersOf<PatchKey>({ text_size: true, contrast: true }),
      fieldNames("auth", "ProfileUpdate"),
      "AccountAppearancePatch",
    );
  });

  // 4. src/auth/auth-errors.ts AccountErrorCode ↔ user_admin/errors.py
  it("account error codes: AccountErrorCode", () => {
    const codes = membersOf<AccountErrorCode>({
      last_admin: true,
      self_action: true,
      other_companies: true,
      household_has_members: true,
      confirmation_required: true,
      confirmation_mismatch: true,
      password_incorrect: true,
      user_not_found: true,
      role_not_grantable: true,
      reviewer_is_admin: true,
      account_inactive: true,
      email_already_verified: true,
      deletion_not_requested: true,
    });
    expect(sorted(codes)).toEqual(sorted(enumValues("user_admin", "AccountErrorCode")));
  });

  // 5. src/auth/auth-errors.ts DemoErrorCode ↔ demo.py
  it("demo error codes: DemoErrorCode", () => {
    const codes = membersOf<DemoErrorCode>({
      demo_disabled: true,
      demo_rate_limited: true,
      demo_capacity: true,
      demo_not_ready: true,
      demo_read_only: true,
      demo_refused: true,
    });
    expect(sorted(codes)).toEqual(sorted(enumValues("demo", "DemoErrorCode")));
  });

  // 6. src/admin/admin-parts.ts AdminPerson ↔ user_admin/schemas.py PersonRef
  it("a person: AdminPerson takes PersonRef's fields under their wire names", () => {
    const wire = keysOf<AdminPerson>({
      id: true,
      first: true,
      last: true,
      first_name: true,
      last_name: true,
      name: true,
      email: true,
    }).filter((k) => !["first", "last", "name"].includes(k)); // the kit's own spellings
    expect(sorted(wire)).toEqual(sorted(fieldNames("user_admin", "PersonRef")));
  });

  // 7. src/admin/admin-action-log.tsx ↔ user_admin/actions.py AdminAction
  it("admin actions: ADMIN_ACTION_KINDS is AdminAction", () => {
    expect(sorted(ADMIN_ACTION_KINDS)).toEqual(sorted(enumValues("user_admin", "AdminAction")));
  });

  // 7b. src/admin/user-roster.tsx ↔ user_admin DEFAULT_PAGE_SIZE / MAX_PAGE_SIZE (server-kit
  // 0.21 exports a constant's `value`; keksdose's users panel copied both, audit F-63).
  it("the roster's page sizes are server-kit's", () => {
    expect(USER_ROSTER_PAGE_SIZE).toBe(member("user_admin", "DEFAULT_PAGE_SIZE").value);
    expect(USER_ROSTER_MAX_PAGE_SIZE).toBe(member("user_admin", "MAX_PAGE_SIZE").value);
  });

  // 8. src/feedback/feedback-vocabulary.ts, feedback-record.ts ↔ feedback/enums.py
  it("feedback: the statuses, the categories and the loops' queue", () => {
    expect(sorted(FEEDBACK_STATUS_ORDER)).toEqual(sorted(enumValues("feedback", "FeedbackStatus")));
    expect(sorted(FEEDBACK_CATEGORY_ORDER)).toEqual(sorted(enumValues("feedback", "FeedbackCategory")));
    // QUEUE_STATUSES is a frozenset of FeedbackStatus members: compare by member name.
    const queue = [...member("feedback", "QUEUE_STATUSES").signature.matchAll(/FeedbackStatus\.(\w+)/g)].map(
      (m) => m[1],
    );
    expect(sorted(FEEDBACK_QUEUE_STATUSES)).toEqual(sorted(queue));
  });

  // 9. src/feedback/feedback-public-types.ts ↔ feedback schemas
  it("feedback's public side: entries, comments and the list item", () => {
    expect(sorted(membersOf<FeedbackEntryKind>({ reply: true, rework: true }))).toEqual(
      sorted(enumValues("feedback", "FeedbackEntryKind")),
    );
    expect(
      sorted(
        keysOf<FeedbackReply>({
          id: true,
          author_name: true,
          body: true,
          kind: true,
          attachment_url: true,
          status_to: true,
          status_from: true,
          created_at: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("feedback", "FeedbackReplyResponse")));
    expect(
      sorted(
        keysOf<FeedbackComment>({
          id: true,
          author_name: true,
          mine: true,
          staff: true,
          body: true,
          hidden: true,
          attachment_url: true,
          created_at: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("feedback", "FeedbackCommentResponse")));
    expect(
      sorted(
        keysOf<FeedbackPublicListItem>({
          id: true,
          title: true,
          category: true,
          status: true,
          created_at: true,
          updated_at: true,
          resolved_at: true,
          author_name: true,
          mine: true,
          votes: true,
          voted: true,
          comment_count: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("feedback", "FeedbackPublicListItem")));
  });

  // 10. src/billing/billing-labels.ts, billing-overview.ts, checkout-return.ts ↔ billing
  it("billing: the statuses, the sources, the overview and the way back", () => {
    expect(sorted(SUBSCRIPTION_STATUSES)).toEqual(sorted(enumValues("billing", "SubscriptionStatus")));
    expect(sorted(membersOf<SubscriptionSource>({ trial: true, provider: true, manual: true, beta: true }))).toEqual(
      sorted(enumValues("billing", "SubscriptionSource")),
    );
    expect(
      sorted(
        keysOf<BillingOverview>({
          plan: true,
          status: true,
          source: true,
          in_good_standing: true,
          trial_ends_at: true,
          comped_until: true,
          current_period_end: true,
          cancel_at_period_end: true,
          limits: true,
          usage: true,
          currency: true,
          at_provider: true,
          paid: true,
          switching: true,
          portal: true,
          buyer_name: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("billing", "BillingOverview")));
    expect([CHECKOUT_RETURN_PARAM]).toEqual(constantStrings("billing", "CHECKOUT_RETURN_PARAM"));
    expect([CHECKOUT_RETURN_VALUE]).toEqual(constantStrings("billing", "CHECKOUT_RETURN_VALUE"));
  });

  // 11. src/notifications/notification-inbox.tsx ↔ notifications/inbox.py InboxItem
  it("notifications: a NotificationInboxItem is an InboxItem", () => {
    expect(
      sorted(
        keysOf<NotificationInboxItem>({
          id: true,
          notification_type: true,
          title: true,
          body: true,
          url: true,
          created_at: true,
          read_at: true,
          company: true,
          company_id: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("notifications", "InboxItem")));
  });

  // 12. src/lib/translation-review.ts ↔ translation_review/schemas.py
  it("translation review: the verdicts, a stored review, a write and the list", () => {
    expect(sorted(membersOf<TranslationVerdict>({ APPROVED: true, NEEDS_CHANGE: true }))).toEqual(
      sorted(enumValues("translation_review", "TranslationVerdict")),
    );
    expect(
      sorted(
        keysOf<ApiTranslationReview>({
          locale: true,
          key: true,
          text: true,
          reference_text: true,
          verdict: true,
          note: true,
          suggestion: true,
          reviewer_name: true,
          reviewer_first_name: true,
          reviewer_last_name: true,
          reviewed_at: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("translation_review", "TranslationReviewOut")));
    expect(
      sorted(
        keysOf<ApiTranslationReviewWrite>({
          locale: true,
          key: true,
          text: true,
          reference_text: true,
          verdict: true,
          note: true,
          suggestion: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("translation_review", "TranslationReviewWrite")));
    expect(sorted(keysOf<ApiTranslationReviewsResponse>({ locales: true, areas: true, reviews: true }))).toEqual(
      sorted(fieldNames("translation_review", "TranslationReviewsResponse")),
    );
  });

  // 13. src/sync/wire.ts ↔ sync/schemas.py
  it("sync: the request, a change, the cursor and a refusal", () => {
    expect(sorted(keysOf<SyncPageCursor>({ entity: true, knowledge: true, id: true, window_end: true }))).toEqual(
      sorted(fieldNames("sync", "SyncPageCursor")),
    );
    expect(
      sorted(
        keysOf<SyncRequestBody>({
          scope: true,
          last_knowledge: true,
          changes: true,
          refusals: true,
          client_now: true,
          paged: true,
          page_cursor: true,
        }),
      ),
    ).toEqual(sorted(fieldNames("sync", "SyncRequest")));
    expect(sorted(keysOf<SyncRefusalBody>({ code: true, detail: true, change_ids: true }))).toEqual(
      sorted(fieldNames("sync", "SyncRefusal")),
    );
    // `pk` is one app's server id on a pulled change, beyond server-kit's SyncChange.
    const change = keysOf<SyncWireChange>({
      entity: true,
      id: true,
      op: true,
      data: true,
      updated_at: true,
      pk: true,
      knowledge: true,
    }).filter((k) => k !== "pk");
    expect(sorted(change)).toEqual(sorted(fieldNames("sync", "SyncChange")));
  });

  // 14. src/accounts/accounts-api.ts, account-teams-api.ts ↔ auth, user_admin, teams (0.66;
  // refactor audit 2026-11-22, API-2). 0.63–0.64 wrote the account layer's 30 wire shapes by
  // hand from server-kit's models, held to them by doc comments only; one had drifted already
  // (`AccountInvitationAccepted` had no `group`, read through its index signature).
  describe("/accounts: the account layer's wire shapes", () => {
    /** An answer: the kit's keys are the model's fields, both ways — `extras` are the kit's
     *  own (server-derived, or an app's), listed so a new one has to be placed. */
    const same = (module: string, model: string, keys: readonly string[], extras: readonly string[] = []) =>
      expect(sorted(keys.filter((key) => !extras.includes(key))), `${module}.${model}`).toEqual(
        sorted(fieldNames(module, model)),
      );
    /** A body or a query the kit sends: only fields the model takes (it may send fewer). */
    const sent = (module: string, model: string, keys: readonly string[]) =>
      expectSubset(keys, fieldNames(module, model), `${module}.${model}`);

    it("the account's own answers are auth's models", () => {
      // `display_name` and `name_incomplete` are derived on the server, outside the model's
      // fields; `is_demo` is an app's (AccountUser, for a demo session).
      same(
        "auth",
        "UserResponse",
        keysOf<AccountMe>({
          id: true,
          email: true,
          first_name: true,
          last_name: true,
          display_name: true,
          locale: true,
          role: true,
          is_active: true,
          email_verified: true,
          totp_enabled: true,
          created_at: true,
          name_incomplete: true,
          demo_expires_at: true,
          text_size: true,
          contrast: true,
          device_timezone: true,
          feature_level: true,
          feature_areas: true,
          is_demo: true,
        }),
        ["display_name", "name_incomplete", "is_demo"],
      );
      same(
        "auth",
        "SessionInfo",
        keysOf<AccountSessionInfo>({
          id: true,
          device: true,
          ip_address: true,
          started_at: true,
          last_active: true,
          expires_at: true,
          shared_device: true,
          current: true,
        }),
      );
      same(
        "auth",
        "PasskeyResponse",
        keysOf<AccountPasskey>({ id: true, name: true, created_at: true, last_used_at: true }),
      );
      same("auth", "PasskeyOptions", keysOf<AccountPasskeyOptions>({ options: true, challenge_token: true }));
      same("auth", "TwoFactorStatus", keysOf<AccountTwoFactorStatus>({ enabled: true, backup_codes_left: true }));
      same("auth", "TwoFactorSetup", keysOf<AccountTwoFactorSetup>({ secret: true, otpauth_url: true }));
      same("auth", "TwoFactorEnabled", keysOf<AccountTwoFactorEnabled>({ backup_codes: true }));
      same("auth", "DeletionTerms", keysOf<AccountDeletionTerms>({ mode: true, days: true }));
      same("auth", "DeletionResult", keysOf<AccountDeletionResult>({ deletion_scheduled_at: true, mail_sent: true }));
      same(
        "auth",
        "EmailChangeState",
        keysOf<AccountEmailChange>({ email: true, pending_email: true, pending_expires_at: true, sent: true }),
      );
      same(
        "auth",
        "EmailChangeConfirmed",
        keysOf<AccountEmailConfirmed>({ email: true, email_verified: true, invitations_attached: true }),
      );
      same("auth", "EmailVerificationStatus", keysOf<AccountEmailVerification>({ email: true, email_verified: true }));
      same("auth", "PasswordResetState", keysOf<AccountPasswordReset>({ email: true }));
      // The three below also take an app's fields beside (an index signature); `keysOf` holds
      // them to their declared keys.
      same(
        "auth",
        "InvitationCheck",
        keysOf<AccountInvitationCheck>({ email: true, expires_at: true, account_exists: true, role: true }),
      );
      same("auth", "InvitationAccepted", keysOf<AccountInvitationAccepted>({ email: true, role: true, group: true }));
      same(
        "auth",
        "InvitationGroup",
        keysOf<NonNullable<AccountInvitationAccepted["group"]>>({ id: true, name: true }),
      );
      sent(
        "auth",
        "ProfileUpdate",
        keysOf<AccountProfilePatch>({
          first_name: true,
          last_name: true,
          locale: true,
          text_size: true,
          contrast: true,
          device_timezone: true,
          feature_level: true,
          feature_areas: true,
        }),
      );
    });

    it("the admin's are user_admin's", () => {
      same(
        "user_admin",
        "InvitationRow",
        keysOf<AccountInvitation>({
          id: true,
          email: true,
          role: true,
          scope: true,
          note: true,
          locale: true,
          invited_by: true,
          created_at: true,
          expires_at: true,
          status: true,
          link: true,
        }),
      );
      sent(
        "user_admin",
        "InvitationCreate",
        keysOf<AccountInvitationDraft>({ email: true, role: true, scope: true, note: true, locale: true }),
      );
      // The roster's row: `levels` is an app's (keksdose's `to_rows`), `display_name` and
      // `roles` the kit's roster row's; the model's appearance fields the kit does not read.
      sent(
        "user_admin",
        "AdminUserRow",
        keysOf<AccountAdminUser>({
          id: true,
          email: true,
          first_name: true,
          last_name: true,
          role: true,
          locale: true,
          is_active: true,
          translation_review_locales: true,
          translation_review_areas: true,
          totp_enabled: true,
          levels: true,
          extra: true,
          display_name: true,
          roles: true,
          created_at: true,
          last_login_at: true,
          email_verified: true,
          password_change_required_at: true,
          deletion_scheduled_at: true,
          deletion_requested_at: true,
        }).filter((key) => !["levels", "display_name", "roles"].includes(key)),
      );
      same(
        "user_admin",
        "UserListResponse",
        keysOf<AccountRosterPage>({ users: true, total: true, mail_backend: true, summary: true, levels: true }),
      );
      same(
        "user_admin",
        "UserListQuery",
        keysOf<AccountRosterQuery>({ limit: true, offset: true, sort: true, q: true, role: true, state: true }),
      );
      same(
        "user_admin",
        "AdminActionRow",
        keysOf<AccountAdminActionRow>({
          id: true,
          at: true,
          action: true,
          actor_id: true,
          target_user_id: true,
          target_email: true,
          detail: true,
          actor: true,
          target: true,
          target_group_id: true,
          target_group: true,
          company_id: true,
        }),
      );
      same("user_admin", "AdminActionPage", keysOf<AccountAdminActionPage>({ actions: true, total: true }));
    });

    it("the teams' are teams', with its codes and roles", () => {
      const team = {
        id: true,
        name: true,
        version: true,
        created_at: true,
        my_role: true,
        members: true,
        invitations: true,
        invited: true,
      } as const;
      same("teams", "TeamOut", keysOf<AccountTeam>(team));
      same("teams", "AdminTeamOut", keysOf<AccountAdminTeam>({ ...team, grant_count: true }));
      same("teams", "AdminTeamsResponse", keysOf<AccountAdminTeams>({ teams: true, levels: true }));
      same(
        "teams",
        "TeamMemberOut",
        keysOf<AccountTeamMember>({
          user_id: true,
          first_name: true,
          last_name: true,
          display_name: true,
          email: true,
          role: true,
          is_active: true,
        }),
      );
      same(
        "teams",
        "TeamInvitationOut",
        keysOf<AccountTeamInvitation>({ id: true, email: true, role: true, status: true, expires_at: true }),
      );
      same("teams", "TeamInvited", keysOf<AccountTeamInvited>({ email: true, sent: true, link: true }));
      // A manager's add sends no role (the manager adds members); the admin's adds it.
      sent("teams", "TeamMemberIn", keysOf<AccountTeamMemberDraft>({ email: true, locale: true }));
      expect(sorted(ACCOUNT_TEAM_ERROR_CODES)).toEqual(sorted(enumValues("teams", "TeamErrorCode")));
      expect(sorted(membersOf<AccountTeamRole>({ member: true, manager: true }))).toEqual(
        sorted(enumValues("teams", "TeamRole")),
      );
    });

    // Refactor audit 2026-12-08, ACC-5: the 0.68 modules wrote their shapes by hand again and
    // stood outside this check; they matched field for field, so a server-side rename would
    // have been found in an app's billing page instead.
    it("billing's are billing's: the status, the plans, the operator's, the provider's page and the bodies", () => {
      // `standing` only where the router is built with a `standing` dependency (kastlan's).
      const status = keysOf<AccountBillingStatus>({ billing_enabled: true, standing: true });
      same("billing", "BillingStatusWithStanding", status);
      same("billing", "BillingStatus", status, ["standing"]);
      // `current` only where the router marks the payer's plan (kastlan's `mark_current_plan`).
      const plan = keysOf<AccountBillingPlan>({ code: true, prices: true, limits: true, sort: true, current: true });
      same("billing", "PayerPlanOut", plan);
      same("billing", "PlanOut", plan, ["current"]);
      same("billing", "AdminPlan", keysOf<AccountAdminPlan>({ code: true, limits: true, sort: true }));
      same(
        "billing",
        "PlanChangeRequest",
        keysOf<AccountPlanGrant>({ plan: true, comped_until: true, acknowledged: true }),
      );
      same("billing", "CheckoutAnswer", keysOf<AccountProviderPage>({ url: true }));
      sent("billing", "CheckoutRequest", keysOf<PlanChoice>({ plan: true, interval: true, currency: true }));
      sent("billing", "PlanSwitchRequest", keysOf<PlanSwitchRequest>({ plan: true, interval: true }));
      sent("billing", "PortalRequest", keysOf<PortalRequest>({ target: true }));
      expect(sorted(membersOf<PortalTarget>({ overview: true, cancel: true, payment_method: true }))).toEqual(
        sorted(constantStrings("billing", "PortalTarget")),
      );
    });

    it("the legal changes' are legal's, with the send's states and why a batch stopped", () => {
      same(
        "legal.service",
        "LegalChangeStanding",
        keysOf<AccountLegalChangeStanding>({
          key: true,
          page: true,
          announced: true,
          effective: true,
          mail_by: true,
          href: true,
          send: true,
          recipients: true,
          mailed: true,
        }),
      );
      same(
        "legal.service",
        "LegalChangeSendResult",
        keysOf<AccountLegalChangeSendResult>({
          key: true,
          sent: true,
          skipped: true,
          failed: true,
          complete: true,
          stopped: true,
          recipients: true,
          mailed: true,
        }),
      );
      // The send's body is `{key}`, the standing's own.
      sent("legal.router", "LegalChangeSendRequest", keysOf<Pick<AccountLegalChangeStanding, "key">>({ key: true }));
      expect(sorted(membersOf<AccountLegalChangeSendState>({ open: true, not_yet: true, too_late: true }))).toEqual(
        sorted(constantStrings("legal.service", "SendState")),
      );
      expect(
        sorted(membersOf<AccountLegalChangeStop>({ done: true, partial: true, batch: true, failures: true })),
      ).toEqual(sorted(constantStrings("legal.service", "StopReason")));
    });

    it("the demo's start sends DemoSessionRequest's locale", () => {
      sent("demo.router", "DemoSessionRequest", keysOf<Pick<DemoStartOptions, "locale">>({ locale: true }));
    });

    // The audit took these two for absent from the export; 0.36's has them.
    it("the notification settings are notifications', the knobs an app's mix-ins", () => {
      const fields = (...models: string[]) => models.flatMap((model) => fieldNames("notifications", model));
      // The answer: the types, and the knobs where the app's model mixes them in (keksdose's
      // `QuietHoursFields`, `DigestFields`).
      expect(
        sorted(
          keysOf<AccountNotificationSettings>({
            types: true,
            quiet_hours_start: true,
            quiet_hours_end: true,
            digest_cadence: true,
          }),
        ),
      ).toEqual(sorted(fields("NotificationSettingsResponse", "QuietHoursFields", "DigestFields")));
      same("notifications", "TypeSwitches", keysOf<NotificationSwitches>({ app: true, push: true, email: true }));
      expect(sorted(membersOf<DigestCadence>({ weekly: true, monthly: true }))).toEqual(
        sorted(constantStrings("notifications", "DigestCadence")),
      );
      // The PATCH: the types, and the knobs' updates.
      expectSubset(
        keysOf<NotificationSettingsPatch>({
          types: true,
          digest_cadence: true,
          quiet_hours_start: true,
          quiet_hours_end: true,
        }),
        fields("NotificationSettingsUpdate", "QuietHoursUpdate", "DigestUpdate"),
        "notifications' PATCH",
      );
      same("notifications", "Unsubscribed", keysOf<AccountUnsubscribed>({ stopped: true }));
      expect(sorted(membersOf<AccountUnsubscribed["stopped"]>({ these: true, all: true }))).toEqual(
        sorted(fieldLiterals("notifications", "Unsubscribed", "stopped")),
      );
    });

    it("the tour progress is tours'", () => {
      type Progress = Awaited<ReturnType<TourProgressAccount["load"]>>;
      same("tours", "TourProgressResponse", keysOf<Progress>({ completed: true }));
      sent("tours", "TourProgressPatch", keysOf<TourProgressBody>({ completed: true, forget: true }));
    });
  });
});
