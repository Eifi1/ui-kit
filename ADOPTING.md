# Brief: adopt the `@eifi1/ui-kit` design system

Hand this to the new consuming repo's agent. The package is on npm and its full
contract is in its own README — canonically at
<https://github.com/Eifi1/ui-kit#readme>, and on disk at
`node_modules/@eifi1/ui-kit/README.md` after `npm install`. **No sibling checkout is
needed for any step below**, which is the whole point of the move off the `file:`
submodule.

**Goal.** Consume the shared design system (`@eifi1/ui-kit`) so future design-system
design changes flow in automatically, and replace this app's own generic UI
primitives with the shared ones. Keep this app's domain-specific pieces local.

## Steps

1. **Add the dependency**:
   ```bash
   npm install @eifi1/ui-kit
   ```
   Then install the peers. **Required:** `react` and `react-dom` (`>=19.2`),
   `react-router` (`>=7`; imported unconditionally, so a Router must be mounted),
   `recharts` (`>=3.8`; the main barrel re-exports the chart kit) and `lucide-react`.
   **Optional:** `sonner` (the kit's `toast` / `<Toaster>`), `react-hook-form` (only for
   `@eifi1/ui-kit/rhf`), `modern-screenshot` (the feedback dialog's screenshot
   capture); for `@eifi1/ui-kit/offline` and `@eifi1/ui-kit/accounts`,
   `@tanstack/react-query`, and for the offline entry's persisted
   cache `@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister`
   and `idb-keyval`; `dexie` for `@eifi1/ui-kit/sync`; and `@testing-library/react` for
   `@eifi1/ui-kit/testing/react`. Each is needed only by the entry that names it.
   `flag-icons` is a stylesheet your app imports if it renders flags. The README's "What
   you install alongside it" table has the ranges and the reasons.
   ```bash
   npm install react-router recharts lucide-react sonner
   ```

2. **Vite — dedupe.** Your app and the package must share one copy of these;
   two instances break hooks and context:
   ```ts
   resolve: { dedupe: ["react", "react-dom", "zustand", "recharts", "sonner", "react-router"] }
   ```

3. **Tailwind v4 — tokens + source scan** (in your main CSS, after
   `@import "tailwindcss";`):
   ```css
   @import "@eifi1/ui-kit/tokens.css";
   @source "../../node_modules/@eifi1/ui-kit/dist";
   @source not "../../node_modules/@eifi1/ui-kit/dist/**/*.{map,d.ts}";
   ```
   `@source` is required — Tailwind ignores `node_modules`, so without it the class
   names `@eifi1/ui-kit`'s components use won't be generated and every component
   renders unstyled with no error anywhere. **The path is relative to the CSS file
   it is written in**, and a path that points at nothing fails silently — keksdose
   and Kurvenschmiede (`../../node_modules/…` from `src/app.css`) and kastlan
   (`../node_modules/…`) each count from their own file. Verify with
   `npm run build && grep -c 'pointer-events-auto' dist/assets/*.css` — `0` means the
   scan missed.
   `@source not` keeps the scan to the built `.js`: the `.d.ts` files' JSDoc and the
   source maps' `sourcesContent` are the kit's comments, and Tailwind made a rule of
   every class-like word in them (181 rules, 11 KB in every app's stylesheet on 0.51.7).
   Don't write a `dist/**/*.js` glob instead: it un-ignores the whole folder and scans
   the same files. The tarball ships no `src` since 0.55, so an `@source` still pointing
   there scans nothing, silently: replace it with the pair above.

4. **Appearance stores: theme, text size, contrast, and the palette** — the factories let
   you use your own persistence keys. The palette is one preset with no choice
   (`createFixedPalette`, 0.59): painted for the theme's mode, nothing stored:
   ```ts
   import { createContrastStore, createFixedPalette, createTextSizeStore, createThemeStore } from "@eifi1/ui-kit";
   export const { useTheme, useApplyTheme } = createThemeStore("<app>-theme");
   export const { applyPalette, useApplyPalette, useActiveTokenSet, useChartHex, useHeatStops } =
     createFixedPalette(useTheme);
   export const { useTextSizeStore, useApplyTextSize } = createTextSizeStore("<app>-text-size");
   export const { useContrastStore, useApplyContrast } = createContrastStore("<app>-contrast");
   ```
   Call `useApplyTheme()`, `useApplyPalette()`, `useApplyTextSize({ account })` and
   `useApplyContrast({ account })` once at the root (`account`: the signed-in user's
   saved `text_size` / `contrast`, which applies while this device has chosen nothing).
   `TextSizeSetting` and `ContrastSetting` are the settings controls. For no flash on
   load, apply all four before hydration:
   ```ts
   // main.tsx, at module scope, before createRoot
   const mode = applyPersistedTheme("<app>-theme");
   applyPalette(mode);
   applyPersistedTextSize("<app>-text-size", { account: () => /* the persisted user's text_size */ null });
   applyPersistedContrast("<app>-contrast", { account: () => /* the persisted user's contrast */ null });
   ```
   A boot splash in `index.html` paints before any module runs: give it
   `TEXT_SIZE_INLINE_SCRIPT` and the two root rules (README → Styling → "Before the
   first paint"), and add the script's hash if you run a hash-based CSP.

   The theme, text-size and contrast stores join the **device reset** on their own (0.36,
   docs/settings-harmonization.md §11; the fixed palette keeps nothing and joins nothing),
   as do `UiKitProvider` (its tables' prefix) and
   `AppShell` (the sidebar). Register what else this device keeps of your app's look and
   views, at module scope beside the store that owns it, with a `reset` through the
   store's own setter for anything held in memory:
   ```ts
   registerDeviceSetting({ key: "<app>-date-format", kind: "appearance", reset: () => useDateFormat.getState().setPref(DEFAULT) });
   registerDeviceSetting({ key: "<app>.pageParams.", prefix: true, kind: "view" }); // read at the next mount
   ```
   Never the sign-in, the session or anything waiting to be sent. `DeviceResetSetting`
   is the last card of your appearance group, with its catalogue entry
   (`DEVICE_RESET_ANCHOR`).

5. **Labels: one provider, the shipped catalogues.** Every word the kit renders is a
   label with an English default, and the kit ships its own words in seven languages.
   Your app decides the language and hands the kit's catalogue to one provider at the
   root — no per-component label props:
   ```tsx
   import { formatLocaleOf, loadUiKitLabels, resolveLanguage, UiKitProvider } from "@eifi1/ui-kit";

   const code = resolveLanguage([storedChoice, user?.locale, ...navigator.languages], OFFERED);
   const labels = await loadUiKitLabels(code); // before the first render, beside your own i18n init

   <UiKitProvider labels={labels} locale={formatLocaleOf(code)}>
     <App />
   </UiKitProvider>
   ```
   `useUiKitLabels(code)` does the same from inside a render (it keeps the previous
   language through a switch). To change a few words, spread over the catalogue rather
   than copying it; a component's own `labels` prop still wins for one call site.
   Import one catalogue statically at most (the first-paint fallback); every other
   language comes through `loadUiKitLabels`, read with `peekUiKitLabels`. Each static
   catalogue is in every reader's entry chunk: three of them cost keksdose 56 KB gzip.
   README → i18n has the language registry and the precedence.

6. **Replace local primitives.** Swap your own `Button`/`Input`/`Select`/`Card`/
   `Modal`/dropdowns/etc. for the `@eifi1/ui-kit` exports and delete the local copies.
   Accounts too: sign-in, sign-up, the session, the account's settings and user admin are
   the kit's `@eifi1/ui-kit/accounts` on server-kit's `auth_router` (README → Accounts,
   docs/auth-harmonization.md §12.9), so the app writes no account wiring of its own.
   Keep only your domain's own parts local (your data formatting, domain selects).

7. **Styling.** Paint with the role utilities — `text-muted`, `bg-surface`,
   `border-subtle`, `bg-danger-soft` — never `text-[var(--text-muted)]` and never a
   palette colour like `text-slate-500`. Use `large:` / `xlarge:` / `contrast:` where
   a layout must change at a larger text size or under More contrast,
   `truncate-until-large` (prose) or `truncate-until-large-words` (figures) instead of
   `truncate`, and named breakpoints (they scale with the text size; `min-[…]` does
   not). README → Styling lists every utility and the token it reads. Turn on the kit's
   lint rule, which reports a `[var(--role)]` class where a role utility exists and
   fixes it (the apps run it):
   ```js
   // eslint.config.js
   import uiKit from "@eifi1/ui-kit/eslint";
   export default [/* … */ uiKit.configs.recommended];
   ```
   README → "Lint: the role utilities in an app" has the details.

8. **Shell.** Build your app frame by composing `TopBar` + `AppShell` +
   `ThemeToggle`/`LanguageMenu` with your own nav items and app-owned
   menus (account, etc.). See the example at the end of the README.

9. **Tests.**
   - **The CSS-variable guard.** A `var(--x)` that nothing declares paints nothing,
     silently. One test file, such as `src/app/css-variables.test.ts`:
     ```ts
     import { expect, it } from "vitest";
     import { undeclaredCssVariables } from "@eifi1/ui-kit/testing";

     const sources = import.meta.glob<string>(
       ["/src/**/*.{ts,tsx,css}", "!/src/**/*.test.{ts,tsx}", "!/src/**/__tests__/**"],
       { query: "?raw", import: "default", eager: true },
     );

     it("reads no CSS variable that nothing declares", () => {
       expect(undeclaredCssVariables(sources)).toEqual([]);
     });
     ```
     Opt your stylesheet out of Vitest's CSS stub (`test: { css: { include:
     [/src\/app\.css/] } }`): the guard throws on an empty `.css` entry rather than
     pass over nothing. Options: `runtime` (a library's own variables),
     `checkFallbacks`, `refusePalette`. `--app-nav-h` and `--app-subnav-h` exist only
     while `AppShell` is mounted: read them as `var(--app-nav-h,0px)`.
   - **Confirm dialogs.** The kit's confirm dialogs (`DangerConfirm`,
     `AdminActionConfirm`, `DeleteAccountSetting`'s confirmation) submit through the
     confirm button's `form` attribute, because the button sits in the dialog's footer
     outside the `<form>`. jsdom doesn't follow that attribute on a click, so in a test
     submit the form itself:
     `fireEvent.submit(screen.getByRole("dialog").querySelector("form")!)`. A real
     browser needs nothing (Kurvenschmiede's 0.30 adoption).
   - **The setup file imports the barrel late.** A setup file's static imports run
     before a test file registers its `vi.mock(...)` calls, and `@eifi1/ui-kit` imports
     recharts: a static `import … from "@eifi1/ui-kit"` at the top of `test/setup.ts`
     loads the real recharts first, and a test file's `vi.mock("recharts")` (a fixed-width
     `ResponsiveContainer`) no longer reaches the kit's charts. Work that needs the kit
     before every test, such as loading its catalogues for the app's languages, goes in a
     `beforeAll` with the kit imported there; by then the test file's mocks are in, and
     the import is the same, mocked module (keksdose, 0.68):
     ```ts
     beforeAll(async () => {
       const [{ loadUiKitLabels }, { languages }] = await Promise.all([
         import("@eifi1/ui-kit"),
         import("@/shared/i18n/languages"),
       ]);
       await Promise.all(languages.offered.map((code) => loadUiKitLabels(code)));
     });
     ```
     `vi.mock("@eifi1/ui-kit", …)` in the setup file is fine (its factory runs on first
     import), and so are static imports of `@eifi1/ui-kit/testing` and the
     `@eifi1/ui-kit/i18n/<code>` catalogues, which import no chart.

## Every later bump

Read that release's `docs/adopt-0.NN.md` (the CHANGELOG points to it; once every active consumer
has adopted a release its note moves to `docs/archive/adopt/`, and `docs/README.md` lists
every one), and **restart the Vite dev server after `npm install`**: Vite pre-bundles dependencies into `node_modules/.vite/deps`
and keeps serving that copy while it runs, so an open dev server goes on running the OLD kit
with no error. If a change still does not show, start it once with `vite --force` (or delete
`node_modules/.vite`). Tests and `vite build` are not affected.

## Reference

| | |
|---|---|
| <https://github.com/Eifi1/ui-kit#readme> | Full wiring detail, the styling utilities, the colour and i18n contracts, and the complete generated export inventory. Also at `node_modules/@eifi1/ui-kit/README.md` once installed. |
| <https://eifi1.github.io/ui-kit/> | The kit rendered page by page, one component family per page, with the theme, palette, text-size, contrast and language switchers live. Equivalently `npm run dev:showcase` from a checkout. |
| <https://github.com/Eifi1/ui-kit/blob/main/docs/README.md> | The contracts the apps build to (auth and its `/accounts` layer in §12, settings, billing, colour roles, text size …), and each release's adoption notes. |
| <https://github.com/Eifi1/ui-kit/blob/main/CHANGELOG.md> | What changed, and the semver contract the package keeps below 1.0. |
| <https://github.com/Eifi1/ui-kit/issues> | Anything this brief does not cover, and anything that turns out to be wrong in it. |

Only the README ships inside the npm tarball, so the rest are URLs rather than paths.

## Definition of done

App builds and runs consuming `@eifi1/ui-kit`; the light/dark, text-size and contrast
switches work with no flash on reload; the kit's words follow the app's language
through one `UiKitProvider`; the CSS-variable guard passes; this app's duplicated generic
primitives are deleted (domain-specific ones stay).
