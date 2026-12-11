import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router";
import {
  applyPersistedContrast,
  applyPersistedTextSize,
  applyPersistedTheme,
  applyTextSize,
  readStored,
} from "@eifi1/ui-kit";
import { Showcase } from "./showcase";
import { isDesignFrame } from "./designer/protocol";
import { LOCALE_STORAGE_KEY, LocaleProvider, dictionaryFor } from "./i18n";
import {
  CONTRAST_KEY,
  TEXT_SIZE_KEY,
  THEME_KEY,
  URL_TEXT_SIZE,
  applyPersistedPresentationMode,
  applyShowcasePalette,
} from "./stores";
import "./app.css";
// LanguageMenu's trigger and CurrencyFlag render `fi fi-xx` spans. Without this
// stylesheet they are empty boxes — and `flag-icons` is a hard dependency of the
// package that nothing inside the package imports, so every consumer has to
// discover this line for itself. The apps subset the file; a showcase can afford it.
import "flag-icons/css/flag-icons.min.css";

// The designer's preview frame (designer/frame.tsx): this page loaded with `?design-frame`.
// It paints the design the page sends it, so the stored theme, palette and sizes stay out.
const DESIGN_FRAME = isDesignFrame();
const DesignFrame = React.lazy(() => import("./designer/frame"));

// Pre-hydration, at module scope, BEFORE createRoot — the no-flash boot the README
// describes. Resolve the persisted preference, put `.dark` on <html>, write the
// active preset's tokens inline. The first paint is already correct, so the page
// demonstrates the pattern by depending on it rather than by describing it. The preset
// is the top bar's choice, the showcase's own; an app paints its one palette here with
// `createFixedPalette`'s `applyPalette(mode)`.
if (!DESIGN_FRAME) {
  const mode = applyPersistedTheme(THEME_KEY);
  applyShowcasePalette(mode);
  // The text size and the contrast, the same way (0.32): `data-text-size` sets the root
  // font size, so painting Normal first and then the stored size would reflow the whole
  // page. The contrast re-steps the palette's tokens just written — either order works.
  applyPersistedTextSize(TEXT_SIZE_KEY);
  // A preview frame's (or a screenshot's) own size, from `?text-size=` — never stored.
  if (URL_TEXT_SIZE) applyTextSize(URL_TEXT_SIZE);
  applyPersistedContrast(CONTRAST_KEY);
  // Presentation mode, the same way: a reload during a shared screen never flashes a figure.
  applyPersistedPresentationMode();
}

// The same no-flash boot, for the language. `LocaleProvider` sets `lang`/`dir` in an
// effect, which is one paint too late: between first paint and that effect the page is
// laid out left-to-right, so a reader who chose العربية watches the sidebar jump across
// the screen on every load. Direction is a LAYOUT property — flipping it after paint is
// not the cosmetic flash a wrong theme is.
//
// Guarded, and total: `dictionaryFor` answers English for null, for a stale code and for
// a full tag, and a blocked `localStorage` throws on READ rather than returning null
// (Safari private browsing, a partitioned webview) — `readStored` answers null there. This
// runs before `createRoot`, so an unguarded throw here is a blank page rather than a lost
// preference.
{
  // The designer's sample app is written in English, whatever the chrome's language.
  const dict = dictionaryFor(DESIGN_FRAME ? "en" : (readStored(LOCALE_STORAGE_KEY) ?? ""));
  document.documentElement.lang = dict.tag;
  document.documentElement.dir = dict.dir;
}

// HashRouter, not BrowserRouter. A router is not optional here: DataTable, useWizard,
// AppShell and TopBarActionMenu call useSearchParams/NavLink unconditionally and throw
// outside one. The hash costs nothing on a local dev server and is what makes a static
// GitHub Pages deploy serve deep links instead of 404ing.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      {DESIGN_FRAME ? (
        <React.Suspense fallback={null}>
          <DesignFrame />
        </React.Suspense>
      ) : (
        // Above everything, including AppShell: the provider owns `<html dir>`, and the
        // whole frame — sidebar side, menu alignment, pager arrows — is laid out from it.
        <LocaleProvider>
          <Showcase />
        </LocaleProvider>
      )}
    </HashRouter>
  </React.StrictMode>,
);
