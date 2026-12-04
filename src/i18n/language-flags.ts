// The flag each kit language flies, in a module of its own (0.69, keksdose).
//
// This module imports NOTHING, so `@eifi1/ui-kit/vite` can read it in an app's
// vite.config.ts: `languages.ts`, which builds `KIT_LANGUAGES` from it, imports React and the
// catalogues, which Node cannot evaluate there. One table, so the flag a switcher draws and
// the flag a stylesheet carries cannot drift apart.

/**
 * The flag-icons country (ISO 3166-1 alpha-2, lower case) of each kit language — NOT the
 * language code: English flies the UK flag, German the Swiss one (the catalogue is Swiss
 * Standard German), Chinese the PRC's (the catalogue is Simplified). `KIT_LANGUAGES[i].flag`
 * reads it.
 */
export const LANGUAGE_FLAGS = Object.freeze({
  "de-CH": "ch",
  en: "gb",
  es: "es",
  fr: "fr",
  it: "it",
  hu: "hu",
  zh: "cn",
} as const);
