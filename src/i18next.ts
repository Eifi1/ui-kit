// `@eifi1/ui-kit/i18next` — the i18n bootstrap on i18next (0.68, kit round C):
// `createI18nextBootstrap`, the start all four apps wrote around i18next — the app's
// catalogues registered beside the kit's, the reader's language picked and remembered,
// `<html lang>` and the kit's provider kept in step, a switch at runtime.
//
// The only entry point that needs i18next and react-i18next, and both are optional peers
// for that reason: an app on another library installs neither, as `/rhf` holds
// react-hook-form. NOT re-exported from the main barrel, which would make them everyone's;
// the packaging contract test holds that line. Standalone, so it shares no name with the
// barrel. Its framework-free half — `createAppLanguages`, the language list, the device's
// pick, the start order, `<html lang>` — is in the barrel, and this is built on it.
export { createI18nextBootstrap } from "./i18next/bootstrap";
export type {
  CatalogueWords,
  ChangeLanguageOptions,
  I18nextBootstrap,
  I18nextBootstrapOptions,
  I18nextStartOptions,
  PickLanguageOptions,
} from "./i18next/bootstrap";
