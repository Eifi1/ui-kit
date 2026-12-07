import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { featureOn, resolveFeatureSettings, type FeatureCatalog, type FeatureSettings } from "./feature-catalog";

/** The body of `PATCH /auth/me` for a choice: one field, as server-kit 0.36's
 *  `ProfileUpdate` spells it. */
export type FeaturePatch<Level extends string = string, Area extends string = string> =
  { feature_level: Level } | { feature_areas: Area[] };

/** What {@link useFeatureSettings} answers: the settings in force, and the writes. */
export interface FeatureSettingsControl<
  Level extends string = string,
  Area extends string = string,
> extends FeatureSettings<Level, Area> {
  /** The catalogue the provider was given. */
  catalog: FeatureCatalog<Level, Area, string>;
  /** Choose a level: in force at once, then written (`onChange`). The promise is the
   *  write's; on a rejection the level goes back and the promise rejects. */
  setLevel: (level: Level) => Promise<unknown>;
  /** Choose the areas that are on, as {@link setLevel}. Kept in the catalogue's order. */
  setAreas: (areas: readonly Area[]) => Promise<unknown>;
  /** Turn one area on or off, as {@link setAreas}. */
  setArea: (area: Area, on: boolean) => Promise<unknown>;
  /** A write is running for the level, or for the areas. */
  pending: { level: boolean; areas: boolean };
}

const FeatureContext = createContext<FeatureSettingsControl | null>(null);

export interface FeatureProviderProps<Level extends string, Area extends string, Id extends string> {
  /** The app's {@link defineFeatureCatalog}. */
  catalog: FeatureCatalog<Level, Area, Id>;
  /** The account's stored level — `/auth/me`'s `feature_level`. `null` or left out: never
   *  chosen (or signed out), so the catalogue's `defaultLevel`. */
  level?: string | null;
  /** The account's stored areas — `/auth/me`'s `feature_areas`; `null` or left out: never
   *  chosen, so the catalogue's `defaultAreas`. */
  areas?: readonly string[] | null;
  /**
   * Write a choice to the account: `PATCH /auth/me` with the patch as its body, and update
   * the app's `/auth/me` with the answer. Return its promise. Left out (signed out, a page
   * with no account), a choice holds for the page's life.
   */
  onChange?: (patch: FeaturePatch<Level, Area>) => unknown;
  children?: ReactNode;
}

interface Override<Level, Area> {
  level?: Level;
  areas?: readonly Area[];
}

/**
 * The settings in force for everything under it (0.71, keksdose): the account's stored
 * level and areas resolved against the catalogue, with a choice made here in force at
 * once while its write runs.
 *
 * ```tsx
 * <FeatureProvider
 *   catalog={FEATURES}
 *   level={me?.feature_level}
 *   areas={me?.feature_areas}
 *   onChange={(patch) => updateMe(patch)}
 * >
 * ```
 *
 * A choice is kept over the stored values until those change — the PATCH's answer, a
 * refetch, another tab — and then they are in force again; a failed write takes it back.
 * Nothing writes the account on its own: rendering, signing in and a new device adopt
 * what the account holds.
 */
export function FeatureProvider<Level extends string, Area extends string, Id extends string>({
  catalog,
  level: storedLevel,
  areas: storedAreas,
  onChange,
  children,
}: FeatureProviderProps<Level, Area, Id>) {
  const [override, setOverride] = useState<Override<Level, Area>>({});
  const [pending, setPending] = useState({ level: false, areas: false });
  // The stored values by value: a fresh `/auth/me` with the same two fields is no change.
  const storedKey = JSON.stringify([storedLevel ?? null, storedAreas ?? null]);
  const [seen, setSeen] = useState(storedKey);
  if (seen !== storedKey) {
    // The account moved: what it now holds is in force, in the same render.
    setSeen(storedKey);
    setOverride({});
  }
  const stored = useMemo(
    () => resolveFeatureSettings(catalog, { level: storedLevel, areas: storedAreas }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- by value, through storedKey
    [catalog, storedKey],
  );
  const level = override.level ?? stored.level;
  const areas = override.areas ?? stored.areas;

  // The latest write per field wins; an older one settling does not undo a newer pick.
  const runs = useRef({ level: 0, areas: 0 });
  // The latest `onChange` without making every pick's callbacks new with each render.
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  const write = useCallback(
    <K extends "level" | "areas">(
      field: K,
      value: NonNullable<Override<Level, Area>[K]>,
      patch: FeaturePatch<Level, Area>,
    ) => {
      const run = ++runs.current[field];
      setOverride((current) => ({ ...current, [field]: value }));
      const save = onChangeRef.current;
      if (!save) return Promise.resolve();
      setPending((current) => ({ ...current, [field]: true }));
      let result: Promise<unknown>;
      try {
        result = Promise.resolve(save(patch));
      } catch (error) {
        result = Promise.reject(error);
      }
      const done = (ok: boolean) => {
        if (run !== runs.current[field]) return;
        setPending((current) => ({ ...current, [field]: false }));
        if (!ok) {
          setOverride((current) => {
            const next = { ...current };
            delete next[field];
            return next;
          });
        }
      };
      return result.then(
        (answer) => {
          done(true);
          return answer;
        },
        (error: unknown) => {
          done(false);
          throw error;
        },
      );
    },
    [],
  );

  const ordered = useCallback(
    (chosen: readonly Area[]) => catalog.areas.filter((area) => chosen.includes(area)),
    [catalog],
  );

  const value = useMemo<FeatureSettingsControl<Level, Area>>(
    () => ({
      catalog,
      level,
      areas,
      pending,
      setLevel: (next) => write("level", next, { feature_level: next }),
      setAreas: (next) => {
        const list = ordered(next);
        return write("areas", list, { feature_areas: list });
      },
      setArea: (area, on) => {
        const list = ordered(on ? [...areas, area] : areas.filter((each) => each !== area));
        return write("areas", list, { feature_areas: list });
      },
    }),
    [catalog, level, areas, pending, write, ordered],
  );

  return (
    <FeatureContext.Provider value={value as unknown as FeatureSettingsControl}>{children}</FeatureContext.Provider>
  );
}

/**
 * The settings in force and the writes, for the app's own settings card or a page's
 * "Turn on" button. Throws without a {@link FeatureProvider} above: a control that
 * writes nowhere would look as if it worked.
 */
export function useFeatureSettings<
  Level extends string = string,
  Area extends string = string,
>(): FeatureSettingsControl<Level, Area> {
  const control = useContext(FeatureContext);
  if (control === null) throw new Error("useFeatureSettings needs a <FeatureProvider> above it");
  return control as unknown as FeatureSettingsControl<Level, Area>;
}

/**
 * The same, or `null` without a {@link FeatureProvider} above — for a part that renders
 * on its own too and reads the settings without writing them (keksdose's tour launcher,
 * whose test runs without the provider). `null` is "no settings", as {@link useFeature}
 * reads it: everything shows.
 */
export function useOptionalFeatureSettings<
  Level extends string = string,
  Area extends string = string,
>(): FeatureSettingsControl<Level, Area> | null {
  return useContext(FeatureContext) as unknown as FeatureSettingsControl<Level, Area> | null;
}

/**
 * Whether a feature shows (0.71): its level reached and its area on — or `usedWhen`, the
 * rule that what holds data never disappears (`useFeature("nav.depots", depots.length >
 * 0)`). Without a {@link FeatureProvider} above it everything shows: a part rendered on
 * its own (a test, a showcase) is not hidden by a gate nobody set up.
 *
 * Ids are strings here; narrow them with the catalogue's {@link FeatureIdOf}:
 * `export const useAppFeature: (id: FeatureIdOf<typeof FEATURES>, usedWhen?: boolean) =>
 * boolean = useFeature;`
 */
export function useFeature(id: string, usedWhen = false): boolean {
  const control = useContext(FeatureContext);
  if (control === null) return true;
  return featureOn(control.catalog, id, control, usedWhen);
}

export interface FeatureGateProps {
  /** The feature's id in the catalogue. */
  id: string;
  /** It shows whatever the settings say — it holds data (see {@link useFeature}). */
  usedWhen?: boolean;
  /** What shows in its place while it is off. Default nothing. */
  fallback?: ReactNode;
  children?: ReactNode;
}

/** `children` while the feature shows ({@link useFeature}), `fallback` otherwise. */
export function FeatureGate({ id, usedWhen = false, fallback = null, children }: FeatureGateProps) {
  return <>{useFeature(id, usedWhen) ? children : fallback}</>;
}
