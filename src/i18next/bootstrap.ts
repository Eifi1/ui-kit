import { useCallback, useEffect } from "react";
import type { i18n as I18n, InitOptions } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import type { AppLanguages } from "../i18n/app-languages";
import type { UiKitLabels } from "../i18n/kit-labels";
import { loadUiKitLabels, primeUiKitLabels, useUiKitLabels, type KitLanguageCode } from "../i18n/languages";
import { withAllPlurals } from "../i18n/plurals";
import { registerDeviceSetting } from "../lib/device-settings";
import { matchOfferedLanguage } from "../settings/use-account-language";

/**
 * The start every app wrote around i18next, once (0.68, kit round C, the i18n bootstrap):
 * register the app's catalogues next to the kit's, pick the reader's language and remember
 * it, keep `<html lang>` and the kit's provider in step, switch at runtime.
 *
 * Built from the four apps' copies. Kurvenschmiede's `shared/i18n/index.ts` (418 lines) is
 * the canon — Staunlabor's is the same code without page parts — and keksdose's
 * (`index.ts`, `account-language.tsx`, `kit-labels.tsx`) and kastlan's (`config.ts`,
 * `switch-language.ts`, `language-storage.ts`) are the same start spelled otherwise. What
 * every one of them does, and so this does:
 *  - **the catalogue arrives before the switch.** i18next's switch is synchronous as far as
 *    React is concerned, so a component that re-rendered between switch and fetch drew a
 *    frame of raw keys; and the kit's catalogue is fetched beside the app's, never after,
 *    so the kit's words and the app's are never in two languages on one screen;
 *  - **the start order is H5's** (`AppLanguages.start`): this device's pick → the
 *    account's language → the browser's list → the fallback, and only a reader's own pick
 *    is remembered — detection never writes the device's choice (settings §6.2), which is
 *    why keksdose ran i18next's detector with `caches: []` and kastlan dropped it;
 *  - **`<html lang>` is the language's tag** (`en-GB`, not `en`), set from i18next's own
 *    `languageChanged`, so no path to a switch can leave it behind;
 *  - **every plural category** the language has is filled from `_other` (`withAllPlurals`)
 *    as a catalogue is registered — Staunlabor's start was the one that did not, so its
 *    French and Italian took a million from the German.
 *
 * The differences between the apps are the options: which catalogue is compiled in
 * (`bundled`: Kurvenschmiede, Staunlabor) or none (keksdose); how another arrives (`load`,
 * a dynamic `import()` per language) or i18next's own backend plugin does it (kastlan's
 * `i18next-http-backend`: leave `load` out); page parts fetched with their pages (`parts`:
 * Kurvenschmiede); the kit's fallback catalogue compiled in (`kitLabels`); where the
 * account's language is read from at start (`account`).
 *
 * Its own entry point, `@eifi1/ui-kit/i18next`, with i18next and react-i18next optional
 * peers of it alone: the barrel never reaches an optional peer (packaging-contract.test.ts).
 * It imports i18next only for its types — the instance is the app's — and react-i18next for
 * `useTranslation`, which every hook here reads the instance through: all four apps render
 * their tests under an `I18nextProvider` holding an instance of the test's own, and a hook
 * bound to the app's singleton would read the wrong one there.
 */

/** One language's catalogue (or one part of it), as its JSON file has it. */
export type CatalogueWords = Record<string, unknown>;

export interface I18nextBootstrapOptions<Code extends KitLanguageCode, Part extends string = never> {
  /** The app's i18next instance — `import i18n from "i18next"`, after any `.use(plugin)`
   *  of its own (a backend). The bootstrap adds react-i18next itself. */
  i18n: I18n;
  /** The app's languages, `createAppLanguages(…)`. */
  languages: AppLanguages<Code>;
  /**
   * The fallback language's catalogue, compiled into the entry chunk (Kurvenschmiede,
   * Staunlabor): every key the reader's language lacks is read from it, and a language in
   * flight cannot be a fallback, so it is the one catalogue that must not arrive late. A
   * German reader then starts without a request. Leave it out to fetch the fallback like
   * any other (keksdose: one awaited fetch, whichever the language).
   */
  bundled?: CatalogueWords;
  /**
   * Fetch one language's catalogue: `(code) => import(\`./locales/${…}.json\`)…` — each
   * specifier a LITERAL (a map of seven `import()`s, or `import.meta.glob`), since a path
   * assembled from a code is a chunk the bundler cannot make. `undefined`: nothing to fetch
   * for that language (i18next then reads the fallback). Not called for the fallback when
   * `bundled` is given. Leave it out when i18next's own backend plugin loads the catalogues
   * (kastlan's `i18next-http-backend`): the bootstrap then asks `i18n.loadLanguages`.
   */
  load?: (code: Code) => Promise<CatalogueWords> | undefined;
  /**
   * Parts of the catalogue only some pages need, fetched with those pages
   * ({@link I18nextBootstrap.withWords}) — Kurvenschmiede's engine pages, 104,537 B of its
   * entry (34,285 gzip) until they were. Each part is deep-merged into `namespace`, so no
   * `t()` knows it exists. A part asked for stays asked for: every later switch brings it in
   * the new language and in the fallback.
   */
  parts?: Readonly<Record<Part, (code: Code) => Promise<CatalogueWords> | undefined>>;
  /**
   * One language's namespaces in its file's order, for {@link I18nextBootstrap.loadBundle}
   * (0.68.1, Kurvenschmiede): a translation review groups its rows by namespace in the order
   * they come, and a catalogue cut into a core and `parts` at build time has lost it — put
   * back together, every part's namespaces would follow the core's, the engine's words at the
   * end of the page. Kurvenschmiede's core modules export it (`order`, the file's
   * `Object.keys`): `order: (code) => (code === "de-CH" ? deCHOrder : FETCHED[code]?.().then(
   * (core) => core.order))`. Without it, the core's namespaces come first, then each part's in
   * `parts`' order — the file's whenever there are no parts.
   */
  order?: (code: Code) => readonly string[] | Promise<readonly string[] | undefined> | undefined;
  /** The i18next namespace `bundled`, `load` and `parts` go into. Default `translation`. */
  namespace?: string;
  /**
   * The kit's catalogue for the fallback, compiled in beside `bundled`
   * (`uiKitLabelsDeCh()` from `@eifi1/ui-kit/i18n/de-CH` — it formats as `de-CH` already, no
   * `tagOf` needed): primed into the kit's loader, so the fallback's kit words are never
   * fetched either. Left out, the kit's catalogue for the language a reader starts in is
   * fetched with the app's, the fallback's among them.
   *
   * No default (0.68.1, asked by Staunlabor): only the app's own static import puts one
   * catalogue into its entry chunk. The bootstrap cannot name "the fallback's" statically —
   * it would bundle all seven, or `de-CH` for every app, keksdose's too, which compiles no
   * language in on purpose — and a default fetched at start would only add a request for
   * every reader of another language, for words a complete catalogue never falls back to.
   */
  kitLabels?: UiKitLabels;
  /** The signed-in account's language as this device knows it at start — the persisted
   *  session's `user?.locale` — for {@link I18nextBootstrap.init} and
   *  {@link I18nextBootstrap.resetDevice}. `undefined` while signed out. */
  account?: () => string | null | undefined;
  /** More i18next options (a backend's, `ns`, `defaultNS`, `react`), under the
   *  bootstrap's: `lng`, `fallbackLng` and `supportedLngs` are the languages' own. */
  init?: InitOptions;
}

export interface I18nextStartOptions {
  /** The account's language, where the `account` option does not know it. */
  account?: string | null;
  /** Start in this language whatever the order says, choosing nothing — a link-preview
   *  card rendered in one fixed language (Staunlabor), a test. */
  language?: string;
}

export interface ChangeLanguageOptions {
  /** Keep it as this device's pick. Only for a reader's own pick: a language shown for a
   *  moment (a legal page's "show the German version") or applied from the account is no
   *  choice made here. Default `false`. */
  remember?: boolean;
  /** The instance to switch, when it is not the app's — the one a test renders under
   *  (`useTranslation().i18n`). */
  i18n?: I18n;
}

export interface PickLanguageOptions<Code extends KitLanguageCode = KitLanguageCode> {
  /** The signed-in account's language: `undefined` while signed out (nothing is saved),
   *  `null` for an account with none yet. */
  account?: string | null;
  /** Write the account's language — `PATCH /auth/me {locale}`. Mails are written in it. */
  save?: (code: Code) => unknown;
  /** A demo session: the pick stays on the device; its throwaway account is never written
   *  (settings §6.2, the landing-demo contract §6.4). */
  isDemo?: boolean;
}

/**
 * What {@link createI18nextBootstrap} answers. Only the kit builds one, so check:api compares
 * it as what an app receives: a member gone or narrowed is a change, a member new is not
 * (refactor audit 2026-12-08, API-1).
 *
 * @sealed
 */
export interface I18nextBootstrap<Code extends KitLanguageCode, Part extends string = never> {
  readonly i18n: I18n;
  readonly languages: AppLanguages<Code>;
  /**
   * Start i18next in the reader's language (H5's order), its catalogue and the kit's in
   * hand, `<html lang>` set. Await it before the first render: a frame rendered before
   * the words arrive is a frame of raw keys. Resolves with the language on screen — the
   * fallback, when the reader's could not be fetched (offline, a deploy replaced the
   * chunk), rather than a page that never starts.
   */
  init(options?: I18nextStartOptions): Promise<Code>;
  /** Switch to `code` (any tag; resolved to an offered code), its words — the app's, every
   *  part asked for, the kit's — fetched first. Resolves with the code switched to. */
  changeLanguage(code: string, options?: ChangeLanguageOptions): Promise<Code>;
  /** The account's language, once the account is known (sign-in, `/auth/me`): applied
   *  where this device has no pick of its own, which outranks it. An account with no
   *  language, or a sign-out, leaves the language on screen alone. */
  followAccount(account: string | null | undefined, options?: { i18n?: I18n }): Promise<void>;
  /** "Reset this device's settings" (settings §11): forget the pick and show the language
   *  a new device starts in — the account's, else the browser's, else the fallback. Joined
   *  to `registerDeviceSetting` (kind `appearance`) when the bootstrap is created. */
  resetDevice(): Promise<void>;
  /** A page's part of the catalogue, in the fallback and in the language on screen. */
  loadWords(part: Part, into?: I18n): Promise<void>;
  /** A page and its part of the catalogue, fetched in one wave: `lazy(() =>
   *  withWords("sizing", import("@/features/sizing/page")))`. */
  withWords<T>(part: Part, page: Promise<T>): Promise<T>;
  /** One language's whole catalogue as shipped — the core and every part, without the
   *  filled plurals, its namespaces in the file's order where `order` gives it — for a
   *  translation review. Needs `load` (or `bundled`, for the fallback); with a backend
   *  plugin, read the backend. A code that means no offered language rejects (0.68.1): a
   *  review of "pt" is no review of the fallback's words. */
  loadBundle(code: string): Promise<CatalogueWords>;
  /** The offered code on screen, for a switcher's value and the account form. */
  useLanguage(): Code;
  /** The tag it formats in (`en-GB`): `<UiKitProvider locale>` and every `Intl` call. */
  useLocale(): string;
  /** The kit's catalogue for the language on screen: `<UiKitProvider labels>`. Keeps the
   *  previous language's through a switch made some other way; `undefined` only before
   *  the first catalogue arrived (never after {@link init}). */
  useKitLabels(): UiKitLabels | undefined;
  /**
   * The kit's catalogue for the language on screen, read synchronously — for code outside
   * React that words something (0.68.1, Kurvenschmiede): an API client's failure sentence
   * (`getKitLabels()?.apiFailure ?? DEFAULT_API_FAILURE_LABELS`, the namespace's own English,
   * never `DEFAULT_UI_KIT_LABELS`: its static import puts the whole English tree into the
   * caller's chunk; refactor audit 2026-12-08, I18N-2), a toast from a store. The
   * language on screen's, else the fallback's (compiled in with `kitLabels`); `undefined`, as
   * {@link useKitLabels}, only before the first catalogue arrived — never after
   * {@link init}. `into` as for {@link changeLanguage}. The languages' `kitLabels(code)` is
   * the same read for a module that cannot import the bootstrap.
   */
  getKitLabels(into?: I18n): UiKitLabels | undefined;
  /** What every language switcher calls with the reader's pick: the language applies,
   *  becomes this device's pick, and — signed in, not a demo — the account's. Rejects when
   *  the switch or the save fails; the device keeps a pick whose save failed. */
  usePickLanguage(options?: PickLanguageOptions<Code>): (code: string) => Promise<void>;
  /**
   * {@link followAccount} while mounted, each time `account` changes, into the instance the
   * tree renders under — once, in the shell (0.68, kit round B, the account wired into the
   * shell): `useFollowAccount(useAccountLocale())` on `@eifi1/ui-kit/accounts`, or an app's
   * own store's `user?.locale` (`undefined` signed out). Kurvenschmiede's `useSessionUser`
   * and keksdose's `AccountLanguageProvider` each wrote this effect; it is here, not in
   * `/accounts`, because applying a language is i18next's and only this entry reaches it. A
   * switch that fails (offline, a chunk a deploy replaced) keeps the language on screen and
   * says so on the console; the next change of `account` tries again.
   */
  useFollowAccount(account: string | null | undefined): void;
}

/** What one instance has been handed: the parts its pages asked for, and each piece of
 *  each language on its way or in. Per instance, because a test switches its own. */
interface Held<Part extends string> {
  asked: Set<Part>;
  loading: Map<string, Promise<void>>;
  done: Set<string>;
}

/** A language's core catalogue is the piece `null`; a part is its name. */
type Piece<Part extends string> = Part | null;

const keyOf = (lng: string, piece: string | null) => (piece === null ? lng : `${lng}\u0000${piece}`);

/** Instances react-i18next was added to, so a second `init` does not add it twice. */
const withReact = new WeakSet<I18n>();

/**
 * The app's i18next start (see {@link I18nextBootstrapOptions}). Create it once, at module
 * scope, and export what the app uses:
 *
 *     export const { init, changeLanguage, followAccount, useLanguage, useLocale, useKitLabels, getKitLabels, usePickLanguage } =
 *       createI18nextBootstrap({ i18n, languages, bundled: deCH, load: (code) => FETCHED[code]?.(), kitLabels: uiKitLabelsDeCh() });
 *
 * Creating it joins the device-settings registry (the language key, `appearance`) and
 * starts keeping `<html lang>` in step with the instance.
 */
export function createI18nextBootstrap<Code extends KitLanguageCode, Part extends string = never>(
  options: I18nextBootstrapOptions<Code, Part>,
): I18nextBootstrap<Code, Part> {
  const { i18n: app, languages, bundled, load, namespace = "translation" } = options;
  const parts = (options.parts ?? {}) as Partial<Record<Part, (code: Code) => Promise<CatalogueWords> | undefined>>;
  const { fallback } = languages;
  if (options.kitLabels) primeUiKitLabels(fallback, options.kitLabels);

  const held = new WeakMap<I18n, Held<Part>>();
  const heldBy = (into: I18n): Held<Part> => {
    let state = held.get(into);
    if (!state) held.set(into, (state = { asked: new Set(), loading: new Map(), done: new Set() }));
    return state;
  };
  const onScreen = (into: I18n) => languages.resolve(into.resolvedLanguage ?? into.language);

  /** The fetch behind one piece, or `undefined` when it has nothing to fetch. */
  function fetchPiece(into: I18n, lng: Code, piece: Piece<Part>): Promise<CatalogueWords | undefined> | undefined {
    if (piece !== null) return parts[piece]?.(lng);
    if (lng === fallback && bundled) {
      // In the app's instance since `init`; an instance of a test's own gets it here.
      return into.hasResourceBundle(lng, namespace) ? undefined : Promise.resolve(bundled);
    }
    if (load) return load(lng);
    return into.loadLanguages(lng).then(() => undefined);
  }

  /**
   * Fetch one piece of one language into the instance — once: the same piece is asked for
   * by every page of an area and every switch back, and adding it again would re-walk what
   * is already in memory. A fetch that fails is forgotten, so the next page or switch asks
   * again rather than inheriting the failure.
   */
  function addWords(into: I18n, lng: Code, piece: Piece<Part>): Promise<void> {
    const state = heldBy(into);
    const key = keyOf(lng, piece);
    if (state.done.has(key)) return Promise.resolve();
    let pending = state.loading.get(key);
    if (!pending) {
      const fetched = fetchPiece(into, lng, piece);
      if (!fetched) {
        state.done.add(key);
        return Promise.resolve();
      }
      pending = fetched.then((words) => {
        if (words) into.addResourceBundle(lng, namespace, withAllPlurals(words, languages.tagOf(lng)), true, true);
        state.done.add(key);
      });
      state.loading.set(key, pending);
      const settle = () => state.loading.delete(key);
      pending.then(settle, settle);
    }
    return pending;
  }

  /** Every piece a language needs to be the one on screen: its core, and each part asked
   *  for, in it and in the fallback that part's keys fall back to. */
  function piecesFor(into: I18n, lng: Code): [Code, Piece<Part>][] {
    const pieces: [Code, Piece<Part>][] = [[lng, null]];
    for (const part of heldBy(into).asked) {
      pieces.push([lng, part]);
      if (lng !== fallback) pieces.push([fallback, part]);
    }
    return pieces;
  }

  const inHand = (into: I18n, lng: Code) =>
    piecesFor(into, lng).every(([code, piece]) => heldBy(into).done.has(keyOf(code, piece)));

  async function changeLanguage(code: string, { remember = false, i18n: into = app }: ChangeLanguageOptions = {}) {
    const lng = languages.resolve(code);
    // The last check and the switch are one synchronous step (Kurvenschmiede's rule): a page
    // may ask for its part while this fetches, and `loadWords` loads it only for the
    // language still on screen — switching on what was fetched would show that page in the
    // new language with its own words in the old. So fetch until nothing is missing.
    do await Promise.all([loadUiKitLabels(lng), ...piecesFor(into, lng).map(([c, p]) => addWords(into, c, p))]);
    while (!inHand(into, lng));
    await into.changeLanguage(lng);
    if (remember) languages.remember(lng);
    return lng;
  }

  async function init({ account, language }: I18nextStartOptions = {}) {
    const start =
      language !== undefined
        ? languages.resolve(language)
        : languages.start({ account: account !== undefined ? account : options.account?.() }).language;
    // Before i18next resolves anything, so even a start that fails is declared right.
    languages.syncHtmlLang(start);
    if (!withReact.has(app)) {
      app.use(initReactI18next);
      withReact.add(app);
    }
    const extra = options.init ?? {};
    await app.init({
      ...extra,
      lng: start,
      fallbackLng: fallback,
      supportedLngs: [...languages.offered],
      // Catalogues are added after init; without it a backend plugin would read the
      // bundled fallback as the whole of that language.
      partialBundledLanguages: extra.partialBundledLanguages ?? true,
      interpolation: { escapeValue: false, ...extra.interpolation },
      resources: bundled
        ? {
            ...extra.resources,
            [fallback]: {
              ...extra.resources?.[fallback],
              [namespace]: withAllPlurals(bundled, languages.tagOf(fallback)),
            },
          }
        : extra.resources,
    });
    try {
      return await changeLanguage(start);
    } catch (error) {
      if (start === fallback) throw error;
      console.warn(`[ui-kit i18next] "${start}" could not be loaded; starting in "${fallback}"`, error);
      return changeLanguage(fallback);
    }
  }

  async function followAccount(account: string | null | undefined, { i18n: into = app }: { i18n?: I18n } = {}) {
    if (!into.isInitialized) return;
    const { language, source } = languages.start({ account, browser: [] });
    if (source === "account" && language !== onScreen(into)) await changeLanguage(language, { i18n: into });
  }

  async function resetDevice() {
    languages.forget();
    // An instance nobody started has no language on screen to change.
    if (!app.isInitialized) return;
    const { language } = languages.start({ account: options.account?.() });
    if (language !== onScreen(app)) await changeLanguage(language);
  }

  async function loadWords(part: Part, into: I18n = app) {
    heldBy(into).asked.add(part);
    // Not started yet (a test rendering the route table): recorded, and `init` loads it.
    if (!into.isInitialized) return;
    await Promise.all([addWords(into, fallback, part), addWords(into, languages.resolve(into.language), part)]);
  }

  async function loadBundle(code: string): Promise<CatalogueWords> {
    // Exact or by language (`de` → `de-CH`), as `resolve`; but never the fallback for a code
    // that names nothing offered (0.68.1, Kurvenschmiede).
    const lng = matchOfferedLanguage(code, languages.offered) as Code | null;
    if (lng === null) {
      throw new Error(
        `createI18nextBootstrap: loadBundle has no catalogue for "${code}" (offered: ${languages.offered.join(", ")})`,
      );
    }
    const fromBundle = lng === fallback && bundled;
    if (!fromBundle && !load) {
      throw new Error("createI18nextBootstrap: loadBundle reads `load`; with a backend plugin, read the backend");
    }
    const [core, order, ...rest] = await Promise.all([
      fromBundle ? bundled : Promise.resolve(load?.(lng)).then((words) => words ?? {}),
      options.order?.(lng),
      ...Object.values<((code: Code) => Promise<CatalogueWords> | undefined) | undefined>(parts).map(
        (get) => get?.(lng) ?? Promise.resolve({}),
      ),
    ]);
    const whole = Object.assign({}, core, ...rest) as CatalogueWords;
    if (!order) return whole;
    // The file's order; a namespace it does not name (a file changed since) keeps its place
    // after them rather than going missing from the review.
    const named = order.filter((ns) => Object.hasOwn(whole, ns));
    const others = Object.keys(whole).filter((ns) => !named.includes(ns));
    return Object.fromEntries([...named, ...others].map((ns) => [ns, whole[ns]]));
  }

  app.on("languageChanged", (lng: string) => languages.syncHtmlLang(lng));
  registerDeviceSetting({
    key: languages.storageKey,
    kind: "appearance",
    reset: () => void resetDevice().catch(() => {}),
  });

  function useLanguage(): Code {
    return onScreen(useTranslation().i18n);
  }

  return {
    i18n: app,
    languages,
    init,
    changeLanguage,
    followAccount,
    resetDevice,
    loadWords,
    withWords: (part, page) => Promise.all([page, loadWords(part)]).then(([module]) => module),
    loadBundle,
    useLanguage,
    useLocale: () => languages.tagOf(useLanguage()),
    useKitLabels: () => useUiKitLabels(useLanguage()),
    getKitLabels: (into = app) => languages.kitLabels(onScreen(into)),
    usePickLanguage: ({ account, save, isDemo = false } = {}) => {
      const { i18n: into } = useTranslation();
      return useCallback(
        async (code: string) => {
          const lng = languages.resolve(code);
          // Side by side: the switch is local and must feel instant; the save is the
          // account's copy, which its mails are written in (useAccountLanguage's rule).
          await Promise.all([
            changeLanguage(lng, { remember: true, i18n: into }),
            save && account !== undefined && !isDemo ? Promise.resolve().then(() => save(lng)) : undefined,
          ]);
        },
        [into, account, save, isDemo],
      );
    },
    useFollowAccount: (account) => {
      const { i18n: into } = useTranslation();
      useEffect(() => {
        // Signed out, or an account with no language: nothing to follow (followAccount's rule).
        if (!account) return;
        followAccount(account, { i18n: into }).catch((error: unknown) =>
          console.warn(`[ui-kit i18next] the account's "${account}" could not be applied`, error),
        );
      }, [into, account]);
    },
  };
}
