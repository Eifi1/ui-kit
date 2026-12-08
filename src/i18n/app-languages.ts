import { readStored, removeStored, writeStored } from "../lib/safe-storage";
import {
  matchOfferedLanguage,
  navigatorLanguages,
  resolveAccountLanguage,
  type AccountLanguageSource,
} from "../settings/use-account-language";
import type { LanguageOption } from "../shell/topbar-controls";
import type { UiKitLabels } from "./kit-labels";
import { formatLocaleOf, languageOptions, peekUiKitLabels, resolveLanguage, type KitLanguageCode } from "./languages";

/**
 * An app's languages, decided once: which of the kit's seven it offers, which one a reader
 * nothing matches gets, where this device keeps its pick, and the answers every part of
 * the app asks of that — which code a tag means, how it formats, what the device picked,
 * what a reader starts in, what `<html lang>` says (0.68, kit round C, the i18n bootstrap).
 *
 * All four apps wrote this half for themselves, around the registry the kit already had
 * (`resolveLanguage`, `formatLocaleOf`, `languageOptions`, H2): Staunlabor's and
 * Kurvenschmiede's `languages.ts` (`offered(...)`, `tagOf`, `LANGUAGE_CODES`,
 * `FALLBACK_LOCALE`) are the same file; keksdose's `languageCodeFor` and
 * `readDeviceLanguage`, and kastlan's `language-storage.ts` (`deviceLanguage`, the move off
 * i18next's old `i18nextLng` key, `forgetDeviceLanguage`) are the same answers spelled
 * otherwise; and each set `<html lang>` its own way (two from i18next's `languageChanged`,
 * two after their own switch). The storage key differs per app and nothing else does.
 *
 * Framework-free on purpose — no i18next, so it lives in the barrel: the i18next half
 * (`@eifi1/ui-kit/i18next`, `createI18nextBootstrap`) is built on it, and an app on
 * another library, a server-rendered guess or a test gets the same answers without one.
 *
 * Every storage access goes through the kit's guarded helpers (`readStored`, …): reading
 * `localStorage` THROWS where site data is blocked, and a reader who cannot be remembered
 * is a reader who has picked nothing — not a page that fails to start.
 */
export interface AppLanguagesOptions<Code extends KitLanguageCode = KitLanguageCode> {
  /** The languages the app ships, in its menus' order: a subset of the kit's seven. */
  readonly offered: readonly Code[];
  /** Where this device keeps the reader's own pick: `<app>-lang` (H5). */
  readonly storageKey: string;
  /** What a reader nothing matches gets, and what every missing key falls back to.
   *  Default: `de-CH` when offered, else the first offered code (`resolveLanguage`'s rule).
   *  Must be offered. */
  readonly fallback?: Code;
  /**
   * Keys an earlier version kept the pick under, read when the device has none under
   * `storageKey`, moved there and then removed — kastlan's `i18nextLng`, where i18next's
   * detector kept it before `kastlan-lang`. Forgotten with the pick ({@link AppLanguages.forget}).
   */
  readonly legacyKeys?: readonly string[];
  /**
   * A code's own label in {@link AppLanguages.options}, where the app's menus name a
   * language otherwise than the kit's list (0.69, keksdose): its one German is Swiss
   * Standard German, and its menus say "Deutsch (Schweiz)", so a reader from Germany or
   * Austria is not surprised by "Strasse", where the kit's list says "Deutsch". The rows'
   * labels only: the code, its flag, `resolve`, `tagOf` and every stored pick stay as they
   * were. A code left out keeps its native name. Typed by `offered` (`NoInfer`): a label
   * for a code the app does not offer does not compile, rather than widening the codes.
   *
   *     optionLabels: { "de-CH": "Deutsch (Schweiz)" }
   */
  readonly optionLabels?: Partial<Record<NoInfer<Code>, string>>;
}

/** The language a reader starts in, and which source decided it (settings §6.2). */
export interface StartLanguage<Code extends KitLanguageCode = KitLanguageCode> {
  language: Code;
  source: AccountLanguageSource;
}

/**
 * What {@link createAppLanguages} answers. Only the kit builds one, so check:api compares it
 * as what an app receives: a member gone or narrowed is a change, a member new is not. A
 * double an app writes by hand learns of a new member from its own typecheck (refactor audit
 * 2026-12-08, API-1).
 *
 * @sealed
 */
export interface AppLanguages<Code extends KitLanguageCode = KitLanguageCode> {
  readonly offered: readonly Code[];
  readonly fallback: Code;
  readonly storageKey: string;
  /** The rows `LanguageMenu` and `LanguageSetting` take, in `offered`'s order: each
   *  language's native name, or its `optionLabels` entry. */
  readonly options: LanguageOption[];
  /** The offered code the first candidate that matches one means — exact, then by
   *  language (every German `de-CH`, every Chinese `zh`) — else the fallback. */
  resolve(...candidates: readonly (string | null | undefined)[]): Code;
  /** The BCP 47 tag a code formats and declares itself in (`en` → `en-GB`): for
   *  `<UiKitProvider locale>`, `<html lang>` and every `Intl` call. */
  tagOf(code: string | null | undefined): string;
  /** This device's own pick, as an offered code; `null` when nobody picked here, or the
   *  pick names nothing the app offers any more. */
  stored(): Code | null;
  /** Keep `code` (resolved) as this device's own pick. Only a reader's pick: a language
   *  that came from the account or the browser is no choice made here (settings §6.2). */
  remember(code: string): void;
  /** Forget this device's pick, and any legacy copy of it. */
  forget(): void;
  /** The language a reader starts in (H5): this device's pick → the account's language →
   *  the browser's list, in its own order → the fallback. `account` is `undefined` while
   *  signed out; `browser` defaults to `navigator.languages`. */
  start(input?: { account?: string | null; browser?: readonly string[] }): StartLanguage<Code>;
  /** `<html lang>` = the code's tag: a screen reader pronounces by it, and `en` alone does
   *  not say which English. Nothing outside a browser. */
  syncHtmlLang(code: string | null | undefined): void;
  /**
   * The kit's catalogue for `code` (resolved), read synchronously — for code outside React
   * that words something, an API client's failure sentence: `describeApiFailure(error,
   * languages.kitLabels(i18n.language)?.apiFailure ?? DEFAULT_API_FAILURE_LABELS, …)` (0.68.1,
   * Kurvenschmiede's `kitLabels()`). The language's catalogue once the kit's loader has it
   * (the i18n bootstrap loads it before every switch), else the fallback's
   * (`primeUiKitLabels`); `undefined` only before either arrived — a test that never started
   * i18n. Not the kit's English itself: that would put the whole English catalogue into
   * every app's entry chunk beside its languages. Nor is the fallback for `undefined` the
   * whole English tree: a static import of `DEFAULT_UI_KIT_LABELS` costs its 80 kB whether
   * the fallback ever runs or not, so it is the namespace's own `DEFAULT_*` (refactor audit
   * 2026-12-08, I18N-2). Here, in the app's languages module, and
   * not only on the bootstrap (`getKitLabels`), because an API client cannot import the
   * i18n start that imports the client's session.
   */
  kitLabels(code: string | null | undefined): UiKitLabels | undefined;
}

/**
 * The app's languages (see {@link AppLanguagesOptions}). Create it once, at module scope,
 * beside the app's catalogues:
 *
 *     export const languages = createAppLanguages({
 *       offered: ["de-CH", "en", "fr", "it"],
 *       storageKey: "myapp-lang",
 *     });
 *
 * Throws on a list that offers nothing, or a fallback it does not offer: the fallback is
 * the language every missing key is read from, so it has to be one the app ships.
 */
export function createAppLanguages<Code extends KitLanguageCode>(
  options: AppLanguagesOptions<Code>,
): AppLanguages<Code> {
  const offered: readonly Code[] = [...options.offered];
  const { storageKey, legacyKeys = [], optionLabels = {} } = options;
  if (offered.length === 0) throw new Error("createAppLanguages: `offered` names no language");
  const fallback = (options.fallback ?? resolveLanguage([], offered)) as Code;
  if (!offered.includes(fallback)) throw new Error(`createAppLanguages: the fallback "${fallback}" is not offered`);

  const resolve = (...candidates: readonly (string | null | undefined)[]) =>
    resolveLanguage(candidates, offered, fallback) as Code;
  const tagOf = (code: string | null | undefined) => formatLocaleOf(resolve(code));

  function stored(): Code | null {
    let raw = readStored(storageKey);
    if (raw === null) {
      for (const legacy of legacyKeys) {
        const old = readStored(legacy);
        if (old === null) continue;
        writeStored(storageKey, old);
        // Only once the copy is in: a full or blocked storage keeps the old key for the
        // next visit rather than losing the pick (kastlan's move off `i18nextLng`).
        if (readStored(storageKey) === old) removeStored(legacy);
        raw = old;
        break;
      }
    }
    const code = matchOfferedLanguage(raw, offered) as Code | null;
    // A pick spelled the way an earlier version wrote it — `de`, `de-informal` from before
    // there was one German — is the same pick: written back as the code it is now
    // (Kurvenschmiede's init did this), so the privacy page and the next read see one
    // spelling. A value that names nothing offered is left alone; it is no pick to honour.
    if (code !== null && raw !== code) writeStored(storageKey, code);
    return code;
  }

  return {
    offered,
    fallback,
    storageKey,
    options: languageOptions(offered).map((option) => {
      const label = (optionLabels as Partial<Record<string, string>>)[option.code];
      return label === undefined ? option : { ...option, label };
    }),
    resolve,
    tagOf,
    stored,
    remember: (code) => writeStored(storageKey, resolve(code)),
    forget: () => {
      removeStored(storageKey);
      for (const legacy of legacyKeys) removeStored(legacy);
    },
    start: ({ account, browser = navigatorLanguages() } = {}) => {
      const { language, source } = resolveAccountLanguage({ device: stored(), account, browser, offered, fallback });
      return { language: language as Code, source };
    },
    syncHtmlLang: (code) => {
      if (typeof document !== "undefined") document.documentElement.lang = tagOf(code);
    },
    kitLabels: (code) => peekUiKitLabels(resolve(code)) ?? peekUiKitLabels(fallback),
  };
}
