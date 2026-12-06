/**
 * How much of an app shows (0.71, keksdose's "Simple / Enhanced"): a closed list of the
 * app's features, each needing a level and, for an opt-in part of the app, an area. Pure:
 * the provider, the hooks and the settings card build on it (./feature-provider).
 *
 * - **Levels** are ordered, the smallest first (`["simple", "enhanced"]`). A feature is in
 *   reach once the account's level is its level or a later one.
 * - **Areas** are opt-in parts of the app (keksdose's shopping, assets, tax), independent
 *   of the level: an area that is on shows at every level, and its features' own levels
 *   still decide how deep it goes.
 * - **What holds data never disappears**: `usedWhen` turns a feature on whatever the
 *   settings say — an account that has a depot sees its depot, a transaction with a flag
 *   shows the flag field. The settings hide what is not used yet, never what is.
 *
 * The account keeps the choice: server-kit 0.36's `FeatureColumns`, `feature_level` and
 * `feature_areas` on `/auth/me`, written by `PATCH /auth/me`. `null` there is "never
 * chosen", which reads as the catalogue's defaults for a new account.
 */

/** One feature: the level it needs, and the area it belongs to, if any. An app's own fields
 *  ride along (keksdose's `screen`, `labelKey`): {@link defineFeatureCatalog} keeps their
 *  types. */
export interface FeatureEntry<Level extends string = string, Area extends string = string> {
  level: Level;
  area?: Area;
}

/** The app's features, its levels and its areas — {@link defineFeatureCatalog}. */
export interface FeatureCatalog<
  Level extends string = string,
  Area extends string = string,
  Id extends string = string,
  Entry extends FeatureEntry<Level, Area> = FeatureEntry<Level, Area>,
> {
  /** The levels, the smallest first. */
  levels: readonly Level[];
  /** The opt-in areas, in the order the settings card lists them. `[]` for none. */
  areas: readonly Area[];
  /** Every feature by its id (`"nav.rules"`, `"reports.tab.investments"`). */
  features: Readonly<Record<Id, Entry>>;
  /** A new account's level, and the level of one that never chose: keksdose's `"simple"`. */
  defaultLevel: NoInfer<Level>;
  /** A new account's areas. Default none. */
  defaultAreas?: readonly NoInfer<Area>[];
}

/** The settings in force: a level of the catalogue's and the areas that are on. */
export interface FeatureSettings<Level extends string = string, Area extends string = string> {
  level: Level;
  /** In the catalogue's order, each once. */
  areas: readonly Area[];
}

/** The account's stored values as `/auth/me` answers them: `null` or missing is "never
 *  chosen". */
export interface StoredFeatureSettings {
  level?: string | null;
  areas?: readonly string[] | null;
}

/** The level of a catalogue. */
export type FeatureLevelOf<C> = C extends { readonly levels: readonly (infer Level extends string)[] } ? Level : never;
/** The areas of a catalogue. */
export type FeatureAreaOf<C> = C extends { readonly areas: readonly (infer Area extends string)[] } ? Area : never;
/** The feature ids of a catalogue — for an app's own typed `useFeature`. */
export type FeatureIdOf<C> = C extends { readonly features: infer Features } ? keyof Features & string : never;
/** A catalogue's entry, with the app's own fields. */
export type FeatureEntryOf<C> = C extends { readonly features: infer Features } ? Features[keyof Features] : never;

/**
 * The app's catalogue, checked and typed: the ids, levels and areas are inferred from it,
 * so a feature naming a level or an area the catalogue does not have is a type error, and
 * {@link FeatureIdOf} gives the app its id type. An entry may carry the app's own fields
 * (`{ level: "enhanced", screen: "rules", labelKey: "nav.rules" }`); they keep their types
 * on the result ({@link FeatureEntryOf}).
 *
 * ```ts
 * export const FEATURES = defineFeatureCatalog({
 *   levels: ["simple", "enhanced"],
 *   areas: ["shopping", "assets", "tax"],
 *   defaultLevel: "simple",
 *   features: {
 *     "nav.rules": { level: "enhanced" },
 *     "nav.prices": { level: "simple", area: "shopping" },
 *     "reports.tab.investments": { level: "enhanced", area: "assets" },
 *   },
 * });
 * ```
 *
 * Throws on a catalogue that cannot work: no level, a default level or area it does not
 * list, a level or an area named twice.
 */
export function defineFeatureCatalog<
  const Level extends string,
  const Area extends string,
  const Id extends string,
  const Entry extends FeatureEntry<NoInfer<Level>, NoInfer<Area>> = FeatureEntry<Level, Area>,
>(catalog: FeatureCatalog<Level, Area, Id, Entry>): FeatureCatalog<Level, Area, Id, Entry> {
  const fail = (why: string) => {
    throw new Error(`defineFeatureCatalog: ${why}`);
  };
  if (catalog.levels.length === 0) fail("it needs at least one level");
  if (new Set(catalog.levels).size !== catalog.levels.length) fail("a level is listed twice");
  if (new Set(catalog.areas).size !== catalog.areas.length) fail("an area is listed twice");
  if (!catalog.levels.includes(catalog.defaultLevel))
    fail(`the default level "${catalog.defaultLevel}" is not a level`);
  for (const area of catalog.defaultAreas ?? []) {
    if (!catalog.areas.includes(area)) fail(`the default area "${area}" is not an area`);
  }
  // The types say the same; a catalogue built at run time (or cast) is checked here too.
  for (const [id, entry] of Object.entries<FeatureEntry>(catalog.features)) {
    if (!catalog.levels.includes(entry.level as Level)) fail(`"${id}" needs the level "${entry.level}", not a level`);
    if (entry.area !== undefined && !catalog.areas.includes(entry.area as Area)) {
      fail(`"${id}" is in the area "${entry.area}", not an area`);
    }
  }
  return catalog;
}

/**
 * The settings in force from the account's stored ones: a known level, else the
 * default; the known areas, each once and in the catalogue's order, else the default
 * areas while the account never chose. A value the app no longer has (a level renamed, an
 * area dropped) is skipped, never an error: the account was written by an older build.
 */
export function resolveFeatureSettings<Level extends string, Area extends string>(
  catalog: FeatureCatalog<Level, Area, string>,
  stored: StoredFeatureSettings | null | undefined,
): FeatureSettings<Level, Area> {
  const level = catalog.levels.find((known) => known === stored?.level) ?? catalog.defaultLevel;
  const chosen = stored?.areas;
  const areas =
    chosen === null || chosen === undefined
      ? catalog.areas.filter((area) => (catalog.defaultAreas ?? []).includes(area))
      : catalog.areas.filter((area) => chosen.includes(area));
  return { level, areas };
}

/** Whether `have` is `need` or a later level. A level the catalogue does not list reaches
 *  nothing, and is reached by nothing. */
export function levelReaches<Level extends string>(
  catalog: Pick<FeatureCatalog<Level, string, string>, "levels">,
  have: Level,
  need: Level,
): boolean {
  const at = catalog.levels.indexOf(have);
  const needed = catalog.levels.indexOf(need);
  return at >= 0 && needed >= 0 && at >= needed;
}

/**
 * Whether a feature shows: **its level is reached and its area, if any, is on — or it is
 * used** (`usedWhen`, what holds data never disappears). Pure; {@link useFeature} is this
 * with the settings in force.
 *
 * An id the catalogue does not list shows: a feature hidden by a typo would be lost
 * silently, so a development build throws on it instead.
 */
export function featureOn<Level extends string, Area extends string, Id extends string>(
  catalog: FeatureCatalog<Level, Area, Id>,
  id: Id,
  settings: FeatureSettings<Level, Area>,
  usedWhen = false,
): boolean {
  if (usedWhen) return true;
  const entry: FeatureEntry<Level, Area> | undefined = Object.prototype.hasOwnProperty.call(catalog.features, id)
    ? catalog.features[id]
    : undefined;
  if (entry === undefined) {
    if (import.meta.env?.DEV) throw new Error(`featureOn: "${id}" is not in the feature catalogue`);
    return true;
  }
  return (
    levelReaches(catalog, settings.level, entry.level) &&
    (entry.area === undefined || settings.areas.includes(entry.area))
  );
}
