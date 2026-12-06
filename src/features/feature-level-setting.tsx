import { useState } from "react";
import type { ReactNode } from "react";

import { Card } from "../components/card";
import { ChoiceCardGroup } from "../components/choice-card";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { cn } from "../lib/cn";
import { hasContent } from "../lib/presence";
import { SettingsCardTitle } from "../settings/settings-heading";
import { CARD_DESCRIPTION_CLASS } from "../settings/settings-card-classes";
import { DEFAULT_FEATURE_LEVEL_SETTING_LABELS, type FeatureLevelSettingLabels } from "./feature-level-setting-labels";
import { useFeatureSettings } from "./feature-provider";

export type { FeatureLevelSettingLabels };
export { DEFAULT_FEATURE_LEVEL_SETTING_LABELS };

/** How a level or an area is named on the card: the app's words. */
export interface FeatureChoiceText {
  label: ReactNode;
  /** One line on what it brings. */
  description?: ReactNode;
}

export interface FeatureLevelSettingProps<Level extends string = string, Area extends string = string> {
  /** The card's DOM id — the settings catalogue's `anchor`, the `?focus=` target. Default
   *  `"features"`. */
  id?: string;
  /** Each level's words, by the catalogue's levels. */
  levels: Readonly<Record<Level, FeatureChoiceText>>;
  /** Each area's words, by the catalogue's areas. Without areas in the catalogue, leave it
   *  out: the card then has no areas group. */
  areas?: Readonly<Record<Area, FeatureChoiceText>>;
  /** The app's words for a failed write, in place of `saveFailed`. */
  describeError?: (error: unknown) => ReactNode | undefined;
  /** Under the choices, inside the card: the app's own lines — keksdose's "What Simple
   *  leaves out", a disclosure built from its catalogue. */
  children?: ReactNode;
  labels?: LabelOverride<FeatureLevelSettingLabels>;
  className?: string;
}

/**
 * "Feature set" (0.71, keksdose's "Funktionsumfang: Einfach / Erweitert"): the level as one
 * card per level, with the app's line on what it brings, and the opt-in areas as a card
 * each to tick. Under a {@link FeatureProvider}: a choice is in force at once and written
 * to the account (`PATCH /auth/me`), and taken back, said under the card, if that fails.
 *
 * The level and the areas are separate questions, as the catalogue has them: an area that
 * is on shows at every level; the level decides how much of it.
 */
export function FeatureLevelSetting<Level extends string = string, Area extends string = string>({
  id = "features",
  levels,
  areas,
  describeError,
  children,
  labels: labelsProp,
  className,
}: FeatureLevelSettingProps<Level, Area>) {
  const labels = useKitLabels("featureLevel", DEFAULT_FEATURE_LEVEL_SETTING_LABELS, labelsProp);
  const control = useFeatureSettings<Level, Area>();
  const [failure, setFailure] = useState<ReactNode>(null);

  const report = (write: Promise<unknown>) => {
    setFailure(null);
    write.catch((error: unknown) => {
      const own = describeError?.(error);
      setFailure(hasContent(own) ? own : labels.saveFailed);
    });
  };

  const areaIds = areas ? control.catalog.areas.filter((area) => area in areas) : [];

  return (
    <Card id={id} className={cn("space-y-4 p-4", className)}>
      <div>
        <SettingsCardTitle>{labels.title}</SettingsCardTitle>
        <p className={CARD_DESCRIPTION_CLASS}>{labels.description}</p>
      </div>
      <ChoiceCardGroup<Level>
        legend={labels.level}
        value={control.level}
        onChange={(next) => {
          if (next !== control.level) report(control.setLevel(next));
        }}
        options={control.catalog.levels.map((level) => ({
          value: level,
          title: levels[level].label,
          description: levels[level].description,
        }))}
      />
      {areas && areaIds.length > 0 && (
        <div className="space-y-1">
          <ChoiceCardGroup<Area>
            multiple
            legend={labels.areas}
            value={[...control.areas]}
            onChange={(next) => report(control.setAreas(next))}
            options={areaIds.map((area) => ({
              value: area,
              title: areas[area].label,
              description: areas[area].description,
            }))}
          />
          <p className="text-xs text-muted">{labels.areasHint}</p>
        </div>
      )}
      {children}
      {hasContent(failure) && (
        <p role="alert" className="text-xs text-danger">
          {failure}
        </p>
      )}
    </Card>
  );
}
