// The English words of ./feature-level-setting, in a module with no component code: the
// English catalogue (src/i18n/defaults.ts) imports them without the component, so `en` loads
// as one chunk like the other languages (0.34, KS U8).

/** Every string {@link FeatureLevelSetting} renders of its own — the `featureLevel` namespace
 *  of `<UiKitProvider labels>`, overridable per instance through `labels`. The levels' and
 *  the areas' names are the app's, given as props. */
export interface FeatureLevelSettingLabels {
  /** The card's title, and the app's catalogue entry's. */
  title: string;
  /** The line under it. */
  description: string;
  /** The levels' group: its legend. */
  level: string;
  /** The areas' group: its legend. */
  areas: string;
  /** Under the areas' legend: that an area shows at every level. */
  areasHint: string;
  /** Said under the card when a choice could not be saved, and was taken back. */
  saveFailed: string;
  /** Words a settings search finds the card by. */
  keywords: string;
}

export const DEFAULT_FEATURE_LEVEL_SETTING_LABELS: FeatureLevelSettingLabels = {
  title: "Feature set",
  description: "How much of the app shows. Whatever already holds your data stays visible.",
  level: "Level",
  areas: "Areas",
  areasHint: "An area shows at every level; the level decides how much of it.",
  saveFailed: "Your choice could not be saved. Please try again.",
  keywords: "simple enhanced advanced features level areas complexity",
};
