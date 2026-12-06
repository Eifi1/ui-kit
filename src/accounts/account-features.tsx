import { FeatureProvider, type FeatureProviderProps } from "../features/feature-provider";
import type { AccountMe } from "./accounts-api";
import { useAccountsClient } from "./accounts-context";
import { useUpdateProfile } from "./accounts-hooks";

/** What {@link AccountFeatureProvider} takes: {@link FeatureProvider}'s props but the three
 *  it reads from the session. */
export type AccountFeatureProviderProps<Level extends string, Area extends string, Id extends string> = Omit<
  FeatureProviderProps<Level, Area, Id>,
  "level" | "areas" | "onChange"
>;

/**
 * {@link FeatureProvider} on the client's session (0.71): the signed-in account's
 * `feature_level` and `feature_areas`, a choice written with `PATCH /auth/me` and the
 * answer put back in the session. Signed out, the catalogue's defaults, and a choice holds
 * for the page's life. The server needs server-kit 0.36's `FeatureColumns` and
 * `AuthDeps(feature_levels=…, feature_areas=…)`.
 */
export function AccountFeatureProvider<Level extends string, Area extends string, Id extends string>(
  props: AccountFeatureProviderProps<Level, Area, Id>,
) {
  const client = useAccountsClient<AccountMe>();
  const me = client.useSession((state) => state.user);
  const save = useUpdateProfile<AccountMe>();
  return (
    <FeatureProvider
      {...props}
      level={me?.feature_level}
      areas={me?.feature_areas}
      onChange={me ? (patch) => save.mutateAsync(patch) : undefined}
    />
  );
}
