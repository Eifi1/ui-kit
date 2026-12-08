import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { featureOn, resolveFeatureSettings, type FeatureCatalog, type FeatureSettings } from "./feature-catalog";

/** The body of `PATCH /auth/me` for a choice, as server-kit 0.36's `ProfileUpdate` spells
 *  it: one field, or since 0.72 both, from {@link FeatureSettingsControl.setChoice}. */
export type FeaturePatch<Level extends string = string, Area extends string = string> =
  { feature_level: Level } | { feature_areas: Area[] } | { feature_level: Level; feature_areas: Area[] };

/**
 * What {@link useFeatureSettings} answers: the settings in force, and the writes.
 *
 * Only the kit builds one, so check:api compares it as what an app receives: a member new
 * is no change (0.72's `setChoice`), a member gone or narrowed is. A double an app's test
 * writes by hand learns of a new member from its own typecheck.
 *
 * @sealed
 */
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
  /**
   * 0.72: choose the level and the areas together, written as ONE `onChange` patch with
   * both fields (server-kit 0.36's `PATCH /auth/me` takes them together), where
   * {@link setLevel} and then {@link setAreas} were two requests — keksdose's "Turn on" for
   * a page of the enhanced level in an area that is off (keksdose's audit, 2026-12-08).
   * Either may be left out: the patch carries what is given, and nothing given writes
   * nothing. Areas are kept in the catalogue's order. In force at once; on a rejection both
   * go back, as each setter's does, and the promise rejects.
   */
  setChoice: (choice: { level?: Level; areas?: readonly Area[] }) => Promise<unknown>;
  /** A write is running for the level, or for the areas — or, since 0.72, waiting its
   *  turn behind the one before it (see {@link FeatureProviderProps.onChange}). */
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
   *
   * One at a time (0.72): a call waits until the promise of the call before it has settled,
   * resolved or rejected, so the last choice is the last write and the account ends at it.
   * Sent side by side, two quick choices' answers could come back in the other order and
   * leave the account at the older one (keksdose's audit, 2026-12-08). A patch has both
   * fields when it comes from {@link FeatureSettingsControl.setChoice}: a hand-written split
   * of it reads each field on its own.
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
 * A choice is kept over the stored value of its field until that value changes — the
 * PATCH's answer, a refetch, another tab — and then the stored value is in force again; a
 * failed write takes it back. Since 0.72 per field, and not while a write of that field is
 * running or waiting: a refetch that brings the areas another tab changed leaves a level
 * chosen here alone, and the answer to the first of two quick picks does not put it back
 * while the second is on its way. The writes go one at a time (`onChange`). Nothing writes
 * the account on its own: rendering, signing in and a new device adopt what the account
 * holds.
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
  // The stored values by value, each field on its own: a fresh `/auth/me` with the same
  // field is no change to it.
  const storedKey = { level: JSON.stringify(storedLevel ?? null), areas: JSON.stringify(storedAreas ?? null) };
  const [seen, setSeen] = useState(storedKey);
  // The account moved: a field's stored value is in force again, in the same render — per
  // field, and once no write of that field is running or waiting (keksdose's audit,
  // 2026-12-08). Until 0.72 any change threw both choices away: the areas another tab
  // changed undid a level still being written here, and the answer to the first of two
  // quick picks put it back while the second was on its way. A field that moved under a
  // write is looked at again when the write settles: `pending` changes then.
  const moved = {
    level: seen.level !== storedKey.level && !pending.level,
    areas: seen.areas !== storedKey.areas && !pending.areas,
  };
  if (moved.level || moved.areas) {
    setSeen({
      level: moved.level ? storedKey.level : seen.level,
      areas: moved.areas ? storedKey.areas : seen.areas,
    });
    setOverride((current) => {
      const next = { ...current };
      if (moved.level) delete next.level;
      if (moved.areas) delete next.areas;
      return next;
    });
  }
  const stored = useMemo(
    () => resolveFeatureSettings(catalog, { level: storedLevel, areas: storedAreas }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- by value, through storedKey
    [catalog, storedKey.level, storedKey.areas],
  );
  const level = override.level ?? stored.level;
  const areas = override.areas ?? stored.areas;

  // The latest write per field wins; an older one settling does not undo a newer pick.
  const runs = useRef({ level: 0, areas: 0 });
  // One write at a time (0.72, keksdose's audit, 2026-12-08): the last write in the line,
  // settled or not, or null once it has settled. A choice made while it is there waits for
  // it, so the server takes the choices in the order they were made and the last one is
  // what the account keeps; answered out of order, the older one was. A choice made with
  // nothing running is sent at once, as before.
  const queue = useRef<Promise<void> | null>(null);
  // The latest `onChange` without making every pick's callbacks new with each render.
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  const write = useCallback((values: Override<Level, Area>, patch: FeaturePatch<Level, Area>) => {
    // The fields this write chooses, each with its run: one for a setter, both for setChoice.
    const fields = (["level", "areas"] as const).filter((field) => values[field] !== undefined);
    const run = { level: 0, areas: 0 };
    for (const field of fields) run[field] = ++runs.current[field];
    setOverride((current) => ({ ...current, ...values }));
    const save = onChangeRef.current;
    if (!save) return Promise.resolve();
    setPending((current) => ({
      level: current.level || run.level > 0,
      areas: current.areas || run.areas > 0,
    }));
    const send = (): Promise<unknown> => {
      try {
        return Promise.resolve(save(patch));
      } catch (error) {
        return Promise.reject(error);
      }
    };
    const before = queue.current;
    const result = before ? before.then(send) : send();
    const leave = () => {
      if (queue.current === turn) queue.current = null;
    };
    // Settled either way: a rejected write does not hold the next one back.
    const turn: Promise<void> = result.then(leave, leave);
    queue.current = turn;
    const done = (ok: boolean) => {
      // A field a newer write has chosen since is that write's to settle.
      const latest = fields.filter((field) => run[field] === runs.current[field]);
      if (latest.length === 0) return;
      setPending((current) => {
        const next = { ...current };
        for (const field of latest) next[field] = false;
        return next;
      });
      if (!ok) {
        setOverride((current) => {
          const next = { ...current };
          for (const field of latest) delete next[field];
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
  }, []);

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
      setLevel: (next) => write({ level: next }, { feature_level: next }),
      setAreas: (next) => {
        const list = ordered(next);
        return write({ areas: list }, { feature_areas: list });
      },
      setArea: (area, on) => {
        const list = ordered(on ? [...areas, area] : areas.filter((each) => each !== area));
        return write({ areas: list }, { feature_areas: list });
      },
      setChoice: ({ level: nextLevel, areas: nextAreas }) => {
        const list = nextAreas === undefined ? undefined : ordered(nextAreas);
        if (nextLevel !== undefined && list !== undefined)
          return write({ level: nextLevel, areas: list }, { feature_level: nextLevel, feature_areas: list });
        if (nextLevel !== undefined) return write({ level: nextLevel }, { feature_level: nextLevel });
        if (list !== undefined) return write({ areas: list }, { feature_areas: list });
        return Promise.resolve();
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
