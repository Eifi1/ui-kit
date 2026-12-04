import { afterEach, describe, expect, it } from "vitest";
import { createAppLanguages } from "../app-languages";
import { loadUiKitLabels, peekUiKitLabels, primeUiKitLabels } from "../languages";
import { uiKitLabelsDeCh } from "../locales/de-CH";

/**
 * The framework-free half of the i18n bootstrap (0.68): what the four apps' `languages.ts`,
 * `language-storage.ts` and `languageCodeFor` each answered, answered once.
 */

const KEY = "test-lang";
const languages = createAppLanguages({ offered: ["de-CH", "en", "fr", "it"], storageKey: KEY });

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("lang");
});

/** `window.localStorage` that throws on every access, as a browser with site data
 *  blocked does. Returns the restore function. */
function blockSiteData(): () => void {
  const real = Object.getOwnPropertyDescriptor(window, "localStorage");
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new DOMException("The operation is insecure.", "SecurityError");
    },
  });
  return () => {
    if (real) Object.defineProperty(window, "localStorage", real);
    else Reflect.deleteProperty(window, "localStorage");
  };
}

describe("createAppLanguages — the list", () => {
  it("falls back to de-CH when offered, else to the first offered code", () => {
    expect(languages.fallback).toBe("de-CH");
    expect(createAppLanguages({ offered: ["en", "fr"], storageKey: KEY }).fallback).toBe("en");
    expect(createAppLanguages({ offered: ["en", "fr"], fallback: "fr", storageKey: KEY }).fallback).toBe("fr");
  });

  it("refuses a list that offers nothing, and a fallback it does not offer", () => {
    expect(() => createAppLanguages({ offered: [], storageKey: KEY })).toThrow(/offers|names no language/);
    expect(() => createAppLanguages({ offered: ["en"], fallback: "de-CH", storageKey: KEY })).toThrow(/not offered/);
  });

  it("resolves the first candidate that means an offered code: every German de-CH, regions to their base", () => {
    expect(languages.resolve("de-AT")).toBe("de-CH");
    expect(languages.resolve("de-informal")).toBe("de-CH");
    expect(languages.resolve("fr-CA")).toBe("fr");
    // A language the app does not offer passes to the next candidate, not to a guess.
    expect(languages.resolve("es-MX", "en")).toBe("en");
    expect(languages.resolve("zh-TW", null, undefined, "")).toBe("de-CH");
  });

  it("formats each language like its home, whatever the tag asked for", () => {
    expect(languages.tagOf("en")).toBe("en-GB");
    expect(languages.tagOf("en-US")).toBe("en-GB");
    expect(languages.tagOf("de")).toBe("de-CH");
    expect(languages.tagOf(undefined)).toBe("de-CH");
    // Not offered: the fallback's tag, as its words would be.
    expect(languages.tagOf("hu")).toBe("de-CH");
  });

  it("gives the switchers their rows in the order offered", () => {
    expect(languages.options.map((option) => option.code)).toEqual(["de-CH", "en", "fr", "it"]);
    expect(languages.options[0]).toMatchObject({ label: "Deutsch", country: "ch" });
  });

  it("labels a row the app's own way with optionLabels, and nothing else moves (0.69, keksdose)", () => {
    const swiss = createAppLanguages({
      offered: ["de-CH", "en", "fr", "it"],
      storageKey: KEY,
      optionLabels: { "de-CH": "Deutsch (Schweiz)" },
    });
    expect(swiss.options).toEqual([
      { code: "de-CH", label: "Deutsch (Schweiz)", country: "ch" },
      { code: "en", label: "English", country: "gb" },
      { code: "fr", label: "Français", country: "fr" },
      { code: "it", label: "Italiano", country: "it" },
    ]);
    expect(swiss.resolve("de-AT")).toBe("de-CH");
    expect(swiss.tagOf("de")).toBe("de-CH");
    swiss.remember("de");
    expect(swiss.stored()).toBe("de-CH");
  });

  it("types optionLabels by what is offered", () => {
    const options = createAppLanguages({
      offered: ["en", "fr"],
      storageKey: KEY,
      // @ts-expect-error -- "it" is not offered: a label for it does not compile, nor widen the codes.
      optionLabels: { it: "Italiano (Svizzera)" },
    }).options;
    // At run time a label for a code that is not offered is simply unused.
    expect(options.map((option) => option.label)).toEqual(["English", "Français"]);
  });
});

describe("createAppLanguages — the device's pick", () => {
  it("remembers a pick as the offered code, and forgets it", () => {
    languages.remember("de-AT");
    expect(localStorage.getItem(KEY)).toBe("de-CH");
    expect(languages.stored()).toBe("de-CH");
    languages.forget();
    expect(languages.stored()).toBeNull();
  });

  it("writes an old spelling of a pick back as the code it is now", () => {
    localStorage.setItem(KEY, "de");
    expect(languages.stored()).toBe("de-CH");
    expect(localStorage.getItem(KEY)).toBe("de-CH");
  });

  it("reads a stored value that names nothing offered as no pick, and leaves it alone", () => {
    localStorage.setItem(KEY, "pt-BR");
    expect(languages.stored()).toBeNull();
    expect(localStorage.getItem(KEY)).toBe("pt-BR");
  });

  it("moves a pick kept under a legacy key once, then forgets both", () => {
    const moving = createAppLanguages({ offered: ["de-CH", "en"], storageKey: KEY, legacyKeys: ["i18nextLng"] });
    localStorage.setItem("i18nextLng", "en");
    expect(moving.stored()).toBe("en");
    expect(localStorage.getItem(KEY)).toBe("en");
    expect(localStorage.getItem("i18nextLng")).toBeNull();
    localStorage.setItem("i18nextLng", "de");
    moving.forget();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem("i18nextLng")).toBeNull();
  });

  it("reads blocked storage as no pick and remembers nothing, without throwing", () => {
    const restore = blockSiteData();
    try {
      expect(languages.stored()).toBeNull();
      expect(() => languages.remember("en")).not.toThrow();
      expect(() => languages.forget()).not.toThrow();
      expect(languages.start({ browser: ["fr-CH"] })).toEqual({ language: "fr", source: "browser" });
    } finally {
      restore();
    }
  });
});

describe("createAppLanguages — where a reader starts (H5)", () => {
  it("takes this device's pick over the account's language over the browser's", () => {
    expect(languages.start({ account: "it", browser: ["en-GB"] })).toEqual({ language: "it", source: "account" });
    languages.remember("fr");
    expect(languages.start({ account: "it", browser: ["en-GB"] })).toEqual({ language: "fr", source: "device" });
  });

  it("walks the browser's whole list before the fallback", () => {
    expect(languages.start({ browser: ["es-MX", "en-US"] })).toEqual({ language: "en", source: "browser" });
    expect(languages.start({ browser: ["pt-BR"] })).toEqual({ language: "de-CH", source: "default" });
  });

  it("reads the browser's list from navigator when none is passed", () => {
    // jsdom's navigator.languages is ["en-US", "en"].
    expect(languages.start()).toEqual({ language: "en", source: "browser" });
  });

  it("does not write the device's pick on its own", () => {
    languages.start({ account: "it", browser: ["en"] });
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe("createAppLanguages — <html lang>", () => {
  it("declares the language's tag, not its code", () => {
    languages.syncHtmlLang("en");
    expect(document.documentElement.lang).toBe("en-GB");
    languages.syncHtmlLang("de");
    expect(document.documentElement.lang).toBe("de-CH");
  });
});

describe("createAppLanguages — the kit's words outside React (0.68.1)", () => {
  it("reads the language's catalogue once loaded, else the fallback's, else nothing yet", async () => {
    // Languages no other test here loads: the kit's cache is the module's.
    const app = createAppLanguages({ offered: ["hu", "zh"], storageKey: "kit-words" });
    expect(app.fallback).toBe("hu");
    expect(app.kitLabels("zh")).toBeUndefined();
    const hu = await loadUiKitLabels("hu");
    expect(app.kitLabels("zh")).toBe(hu);
    expect(app.kitLabels(undefined)).toBe(hu);
    const zh = await loadUiKitLabels("zh");
    expect(app.kitLabels("zh-Hans-CN")).toBe(zh);
    // A code nothing offered matches reads the fallback's, as i18next would.
    expect(app.kitLabels("pt")).toBe(hu);
  });
});

describe("primeUiKitLabels", () => {
  it("answers the loader, the peek and the hook with the app's own object, without a fetch", async () => {
    const bundled = uiKitLabelsDeCh();
    primeUiKitLabels("de-CH", bundled);
    expect(peekUiKitLabels("de-CH")).toBe(bundled);
    expect(peekUiKitLabels("de-AT")).toBe(bundled);
    await expect(loadUiKitLabels("de")).resolves.toBe(bundled);
  });

  it("is keyed by the format locale, like the loader", () => {
    const germanDigits = uiKitLabelsDeCh("de-DE");
    primeUiKitLabels("de-CH", germanDigits, "de-DE");
    expect(peekUiKitLabels("de-CH", "de-DE")).toBe(germanDigits);
    expect(peekUiKitLabels("de-CH")).not.toBe(germanDigits);
  });
});
