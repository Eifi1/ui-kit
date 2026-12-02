import { act, renderHook, waitFor } from "@testing-library/react";
import { createInstance, type BackendModule, type i18n as I18n } from "i18next";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAppLanguages } from "../../i18n/app-languages";
import { DEFAULT_UI_KIT_LABELS } from "../../i18n/defaults";
import { loadUiKitLabels, peekUiKitLabels } from "../../i18n/languages";
import { uiKitLabelsDeCh } from "../../i18n/locales/de-CH";
import { deviceSettings, resetDeviceSettings } from "../../lib/device-settings";
import { drainTasks } from "../../test/tasks";
import { createI18nextBootstrap, type CatalogueWords, type I18nextBootstrapOptions } from "../bootstrap";

/**
 * The i18n bootstrap on a real i18next instance (0.68): the start, the switch, the page
 * parts, the account and the device, and the hooks — what Kurvenschmiede's
 * `locale-loading.test.ts` and `catalogue-parts.test.ts`, Staunlabor's `i18n.test.ts` and
 * kastlan's `switch-language.test.ts` held for each app's own copy.
 */

type Code = "de-CH" | "en" | "fr" | "it";

const DE: CatalogueWords = {
  greeting: "Grüezi",
  germanOnly: "nur Deutsch",
  rows_one: "{{count}} Zeile",
  rows_other: "{{count}} Zeilen",
};
const CORE: Record<Exclude<Code, "de-CH">, CatalogueWords> = {
  en: { greeting: "Hello", rows_one: "{{count}} row", rows_other: "{{count}} rows" },
  fr: { greeting: "Bonjour", rows_one: "{{count}} ligne", rows_other: "{{count}} lignes" },
  it: { greeting: "Buongiorno", rows_one: "{{count}} riga", rows_other: "{{count}} righe" },
};
const SIZING: Record<Code, CatalogueWords> = {
  "de-CH": { sizing: { title: "Auslegung" } },
  en: { sizing: { title: "Sizing" } },
  fr: { sizing: { title: "Dimensionnement" } },
  it: { sizing: { title: "Dimensionamento" } },
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

/** The browser's list, as `navigator.languages` reports it. */
function browserSays(...tags: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(tags);
}

let keys = 0;

/** A bootstrap over a fresh instance, its own storage key, and loaders that record what
 *  they fetched. */
function setup(overrides: Partial<I18nextBootstrapOptions<Code, "sizing">> = {}) {
  const i18n = createInstance();
  const storageKey = `boot-lang-${++keys}`;
  const languages = createAppLanguages<Code>({ offered: ["de-CH", "en", "fr", "it"], storageKey });
  const fetched: string[] = [];
  const boot = createI18nextBootstrap<Code, "sizing">({
    i18n,
    languages,
    bundled: DE,
    load: (code) => {
      fetched.push(code);
      return code === "de-CH" ? Promise.resolve(DE) : Promise.resolve(CORE[code]);
    },
    parts: {
      sizing: (code) => {
        fetched.push(`${code}:sizing`);
        return Promise.resolve(SIZING[code]);
      },
    },
    kitLabels: uiKitLabelsDeCh(),
    ...overrides,
  });
  return { i18n, languages, boot, fetched, storageKey };
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("lang");
  vi.restoreAllMocks();
});

describe("init", () => {
  it("starts in this device's pick, with its words and the kit's in hand and <html lang> its tag", async () => {
    browserSays("en-US");
    const { i18n, boot, fetched, storageKey } = setup();
    localStorage.setItem(storageKey, "fr");
    await expect(boot.init()).resolves.toBe("fr");
    expect(i18n.resolvedLanguage).toBe("fr");
    expect(i18n.t("greeting")).toBe("Bonjour");
    expect(peekUiKitLabels("fr")).toBeDefined();
    expect(document.documentElement.lang).toBe("fr-FR");
    expect(fetched).toEqual(["fr"]);
  });

  it("starts a reader of the fallback without fetching anything, the kit's words the bundled ones", async () => {
    browserSays("de-AT", "en");
    const bundledKit = uiKitLabelsDeCh();
    const { i18n, boot, fetched } = setup({ kitLabels: bundledKit });
    await expect(boot.init()).resolves.toBe("de-CH");
    expect(i18n.t("greeting")).toBe("Grüezi");
    expect(fetched).toEqual([]);
    expect(peekUiKitLabels("de-CH")).toBe(bundledKit);
    expect(document.documentElement.lang).toBe("de-CH");
  });

  it("takes the account's language before the browser's, from the call or the `account` option", async () => {
    browserSays("en-US");
    const first = setup();
    await expect(first.boot.init({ account: "it" })).resolves.toBe("it");
    const second = setup({ account: () => "fr" });
    await expect(second.boot.init()).resolves.toBe("fr");
  });

  it("does not remember what it started in", async () => {
    browserSays("it-CH");
    const { boot, storageKey } = setup();
    await boot.init({ account: "en" });
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("starts in a fixed language when asked, choosing nothing", async () => {
    browserSays("en-US");
    const { i18n, boot, storageKey } = setup();
    await expect(boot.init({ language: "it" })).resolves.toBe("it");
    expect(i18n.t("greeting")).toBe("Buongiorno");
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("starts in the fallback when the reader's catalogue cannot be fetched, rather than not at all", async () => {
    browserSays("fr-FR");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { i18n, boot } = setup({ load: () => Promise.reject(new Error("chunk gone")) });
    await expect(boot.init()).resolves.toBe("de-CH");
    expect(i18n.resolvedLanguage).toBe("de-CH");
    expect(i18n.t("greeting")).toBe("Grüezi");
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("changeLanguage", () => {
  it("switches only once the language's words are in, and remembers only when asked", async () => {
    browserSays("de-CH");
    const english = deferred<CatalogueWords>();
    const { i18n, boot, storageKey } = setup({
      load: (code) => (code === "en" ? english.promise : Promise.resolve(CORE[code as "fr"])),
    });
    await boot.init();
    const switching = boot.changeLanguage("en-AU");
    await Promise.resolve();
    expect(i18n.language).toBe("de-CH");
    english.resolve(CORE.en);
    await expect(switching).resolves.toBe("en");
    expect(i18n.t("greeting")).toBe("Hello");
    expect(document.documentElement.lang).toBe("en-GB");
    expect(localStorage.getItem(storageKey)).toBeNull();

    await boot.changeLanguage("fr", { remember: true });
    expect(localStorage.getItem(storageKey)).toBe("fr");
  });

  it("fills every plural category the language has, so a French million is French", async () => {
    browserSays("de-CH");
    const { i18n, boot } = setup();
    await boot.init();
    await boot.changeLanguage("fr");
    expect(i18n.t("rows", { count: 1_000_000 })).toBe("1000000 lignes");
    expect(i18n.t("rows", { count: 2 })).toBe("2 lignes");
  });

  it("reads a key the language lacks from the bundled fallback", async () => {
    browserSays("de-CH");
    const { i18n, boot } = setup();
    await boot.init();
    await boot.changeLanguage("it");
    expect(i18n.t("germanOnly")).toBe("nur Deutsch");
  });

  it("asks again after a failed fetch instead of keeping the failure", async () => {
    browserSays("de-CH");
    let attempts = 0;
    const { i18n, boot } = setup({
      load: (code) => {
        attempts += 1;
        return attempts === 1 ? Promise.reject(new Error("offline")) : Promise.resolve(CORE[code as "en"]);
      },
    });
    await boot.init();
    await expect(boot.changeLanguage("en")).rejects.toThrow("offline");
    expect(i18n.language).toBe("de-CH");
    await expect(boot.changeLanguage("en")).resolves.toBe("en");
    expect(i18n.t("greeting")).toBe("Hello");
  });
});

describe("page parts", () => {
  it("fetches a page's part in the fallback and the language on screen, with the page", async () => {
    browserSays("en");
    const { i18n, boot, fetched } = setup();
    await boot.init();
    const page = await boot.withWords("sizing", Promise.resolve({ default: "the page" }));
    expect(page).toEqual({ default: "the page" });
    expect(fetched).toEqual(expect.arrayContaining(["de-CH:sizing", "en:sizing"]));
    expect(i18n.t("sizing.title")).toBe("Sizing");
    expect(i18n.t("greeting")).toBe("Hello");
  });

  it("brings a part asked for before init in with the start", async () => {
    browserSays("it");
    const { i18n, boot, fetched } = setup();
    await boot.loadWords("sizing");
    expect(fetched).toEqual([]);
    await boot.init();
    expect(i18n.t("sizing.title")).toBe("Dimensionamento");
  });

  it("does not switch until a part asked for during the switch is in the new language too", async () => {
    browserSays("de-CH");
    const english = deferred<CatalogueWords>();
    const { i18n, boot, fetched } = setup({
      load: (code) => (code === "en" ? english.promise : Promise.resolve(CORE[code as "fr"])),
    });
    await boot.init();
    const switching = boot.changeLanguage("en");
    // A page opens while the switch is fetching: its part loads for the language still on screen.
    await boot.loadWords("sizing");
    expect(fetched).not.toContain("en:sizing");
    english.resolve(CORE.en);
    await switching;
    expect(fetched).toContain("en:sizing");
    expect(i18n.t("sizing.title")).toBe("Sizing");
  });

  it("keeps a part asked for: every later switch brings it in the new language", async () => {
    browserSays("de-CH");
    const { i18n, boot } = setup();
    await boot.init();
    await boot.loadWords("sizing");
    await boot.changeLanguage("fr");
    expect(i18n.t("sizing.title")).toBe("Dimensionnement");
  });
});

describe("the account and the device", () => {
  it("follows the account's language where this device has no pick, and only then", async () => {
    browserSays("en");
    const { i18n, boot, languages } = setup();
    await boot.init();
    await boot.followAccount("it");
    expect(i18n.language).toBe("it");
    await boot.followAccount(null);
    await boot.followAccount(undefined);
    expect(i18n.language).toBe("it");
    languages.remember("fr");
    await boot.followAccount("en");
    expect(i18n.language).toBe("it");
  });

  it("joins the device settings: a reset forgets the pick and shows what a new device starts in", async () => {
    browserSays("en");
    const { i18n, boot, storageKey } = setup({ account: () => "it" });
    localStorage.setItem(storageKey, "fr");
    await boot.init();
    expect(i18n.language).toBe("fr");
    expect(deviceSettings()).toContainEqual(expect.objectContaining({ key: storageKey, kind: "appearance" }));
    act(() => resetDeviceSettings());
    await waitFor(() => expect(i18n.language).toBe("it"));
    expect(localStorage.getItem(storageKey)).toBeNull();
  });
});

describe("a backend plugin instead of `load`", () => {
  it("asks i18next to load the language, before the switch", async () => {
    browserSays("de-CH");
    const read = vi.fn<BackendModule["read"]>((lng, _ns, done) => done(null, lng === "de-CH" ? DE : CORE[lng as "en"]));
    const backend: BackendModule = { type: "backend", init: () => {}, read };
    const i18n = createInstance().use(backend);
    const languages = createAppLanguages<Code>({
      offered: ["de-CH", "en", "fr", "it"],
      storageKey: `boot-lang-${++keys}`,
    });
    const boot = createI18nextBootstrap<Code>({ i18n, languages });
    await boot.init();
    expect(i18n.t("greeting")).toBe("Grüezi");
    await boot.changeLanguage("en");
    expect(read).toHaveBeenCalledWith("en", "translation", expect.any(Function));
    expect(i18n.t("greeting")).toBe("Hello");
    await expect(boot.loadBundle("en")).rejects.toThrow(/backend/);
  });
});

describe("loadBundle", () => {
  it("is one language's catalogue as shipped: the core and every part, plurals untouched", async () => {
    const { boot } = setup();
    await expect(boot.loadBundle("fr")).resolves.toEqual({ ...CORE.fr, ...SIZING.fr });
    await expect(boot.loadBundle("de")).resolves.toEqual({ ...DE, ...SIZING["de-CH"] });
  });

  it("puts the namespaces back in the file's order where `order` gives it (0.68.1, Kurvenschmiede)", async () => {
    // The file: sizing, greeting, rows…; the build cut `sizing` out into a part.
    const order = vi.fn((code: Code) =>
      Promise.resolve(code === "fr" ? ["sizing", "greeting", "rows_one", "rows_other", "gone"] : undefined),
    );
    const { boot } = setup({ order });
    expect(Object.keys(await boot.loadBundle("fr"))).toEqual(["sizing", "greeting", "rows_one", "rows_other"]);
    expect(order).toHaveBeenCalledWith("fr");
    // Without an order for the language: the core first, then the parts.
    expect(Object.keys(await boot.loadBundle("it"))).toEqual(["greeting", "rows_one", "rows_other", "sizing"]);
    // A namespace the order leaves out is kept, after the ones it names.
    const partial = setup({ order: () => ["sizing"] });
    expect(Object.keys(await partial.boot.loadBundle("en"))).toEqual(["sizing", "greeting", "rows_one", "rows_other"]);
  });

  it("refuses a code that means no offered language, rather than reviewing the fallback's words", async () => {
    const { boot, fetched } = setup();
    await expect(boot.loadBundle("pt")).rejects.toThrow(/"pt"/);
    await expect(boot.loadBundle("")).rejects.toThrow(/no catalogue/);
    expect(fetched).toEqual([]);
  });
});

describe("getKitLabels", () => {
  it("is the kit's catalogue on screen, synchronously, for code outside React (0.68.1)", async () => {
    browserSays("de-CH");
    const bundledKit = uiKitLabelsDeCh();
    const { boot } = setup({ kitLabels: bundledKit });
    // Before the start: the fallback's, compiled in.
    expect(boot.getKitLabels()).toBe(bundledKit);
    await boot.init();
    expect(boot.getKitLabels()).toBe(bundledKit);
    await boot.changeLanguage("fr");
    expect(boot.getKitLabels()).toBe(peekUiKitLabels("fr"));
    expect(boot.getKitLabels().apiFailure.offline).not.toBe(bundledKit.apiFailure.offline);
  });

  it("reads the instance it is handed, and the kit's English before any catalogue", async () => {
    // Two languages no other test here loads: the kit's cache is the module's.
    const languages = createAppLanguages<"zh" | "hu">({ offered: ["zh", "hu"], storageKey: `boot-lang-${++keys}` });
    const boot = createI18nextBootstrap<"zh" | "hu">({ i18n: createInstance(), languages });
    expect(boot.getKitLabels()).toBe(DEFAULT_UI_KIT_LABELS);
    const other = createInstance();
    await other.init({ lng: "hu", resources: {} });
    await loadUiKitLabels("hu");
    expect(boot.getKitLabels(other)).toBe(peekUiKitLabels("hu"));
  });
});

describe("the hooks", () => {
  /** The app's instance, started, and a second one a test renders under. */
  async function twoInstances() {
    browserSays("de-CH");
    const app = setup();
    await app.boot.init();
    const testI18n = createInstance();
    await testI18n.init({ lng: "en", fallbackLng: "de-CH", resources: { en: { translation: CORE.en } } });
    return { ...app, testI18n };
  }

  const under =
    (i18n: I18n) =>
    ({ children }: { children: ReactNode }) => <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;

  it("read the instance the tree renders under, not the app's", async () => {
    const { boot, testI18n } = await twoInstances();
    const { result } = renderHook(() => [boot.useLanguage(), boot.useLocale()], { wrapper: under(testI18n) });
    expect(result.current).toEqual(["en", "en-GB"]);
  });

  it("follow a switch, the kit's catalogue with them", async () => {
    const { boot, i18n } = await twoInstances();
    const { result } = renderHook(() => ({ language: boot.useLanguage(), labels: boot.useKitLabels() }), {
      wrapper: under(i18n),
    });
    expect(result.current.language).toBe("de-CH");
    expect(result.current.labels).toBe(peekUiKitLabels("de-CH"));
    await act(() => boot.changeLanguage("it"));
    expect(result.current.language).toBe("it");
    expect(result.current.labels).toBe(peekUiKitLabels("it"));
  });

  describe("useFollowAccount", () => {
    it("follows the account's language into the instance it renders under, as it changes", async () => {
      const { boot, i18n, testI18n } = await twoInstances();
      testI18n.addResourceBundle("de-CH", "translation", DE);
      const { rerender } = renderHook(({ account }) => boot.useFollowAccount(account), {
        wrapper: under(testI18n),
        initialProps: { account: undefined as string | null | undefined },
      });
      expect(testI18n.language).toBe("en");
      rerender({ account: "it" });
      await waitFor(() => expect(testI18n.language).toBe("it"));
      expect(testI18n.t("greeting")).toBe("Buongiorno");
      rerender({ account: null });
      expect(testI18n.language).toBe("it");
      expect(i18n.language).toBe("de-CH");
    });

    it("leaves a pick made on this device alone, and a failed switch on screen", async () => {
      const { boot, testI18n, languages } = await twoInstances();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      languages.remember("fr");
      const picked = renderHook(() => boot.useFollowAccount("it"), { wrapper: under(testI18n) });
      await drainTasks();
      expect(testI18n.language).toBe("en");
      picked.unmount();
      languages.forget();

      const failing = setup({ load: () => Promise.reject(new Error("offline")) });
      await failing.boot.init({ language: "de-CH" });
      renderHook(() => failing.boot.useFollowAccount("fr"), { wrapper: under(failing.i18n) });
      await waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining('"fr"'), expect.any(Error)));
      expect(failing.i18n.language).toBe("de-CH");
    });
  });

  describe("usePickLanguage", () => {
    it("applies the pick, keeps it on the device and saves it to a signed-in account", async () => {
      const { boot, i18n, storageKey } = await twoInstances();
      const save = vi.fn(() => Promise.resolve());
      const { result } = renderHook(() => boot.usePickLanguage({ account: "de-CH", save }), { wrapper: under(i18n) });
      await act(() => result.current("fr-CH"));
      expect(i18n.language).toBe("fr");
      expect(localStorage.getItem(storageKey)).toBe("fr");
      expect(save).toHaveBeenCalledWith("fr");
    });

    it("saves nothing signed out or in a demo", async () => {
      const { boot, i18n, storageKey } = await twoInstances();
      const save = vi.fn();
      const signedOut = renderHook(() => boot.usePickLanguage({ save }), { wrapper: under(i18n) });
      await act(() => signedOut.result.current("en"));
      const demo = renderHook(() => boot.usePickLanguage({ account: null, save, isDemo: true }), {
        wrapper: under(i18n),
      });
      await act(() => demo.result.current("it"));
      expect(save).not.toHaveBeenCalled();
      expect(localStorage.getItem(storageKey)).toBe("it");
    });

    it("rejects when the save fails, the device keeping the pick", async () => {
      const { boot, i18n, storageKey } = await twoInstances();
      const save = () => Promise.reject(new Error("offline"));
      const { result } = renderHook(() => boot.usePickLanguage({ account: "de-CH", save }), { wrapper: under(i18n) });
      await act(() => expect(result.current("en")).rejects.toThrow("offline"));
      expect(i18n.language).toBe("en");
      expect(localStorage.getItem(storageKey)).toBe("en");
    });

    it("switches the instance it renders under, not the app's", async () => {
      const { boot, i18n, testI18n } = await twoInstances();
      const { result } = renderHook(() => boot.usePickLanguage(), { wrapper: under(testI18n) });
      await act(() => result.current("it"));
      expect(testI18n.language).toBe("it");
      expect(testI18n.t("greeting")).toBe("Buongiorno");
      expect(i18n.language).toBe("de-CH");
    });
  });
});
