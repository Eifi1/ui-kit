import { useState } from "react";
import { Button, LanguageSetting, ToggleGroup, createAppLanguages } from "@eifi1/ui-kit";
import { Example, Note, OutTable, Row, code, READOUT } from "../lib/section";

/**
 * The i18n bootstrap: an app's languages decided once (`createAppLanguages`, the barrel),
 * and the start on i18next (`createI18nextBootstrap`, `@eifi1/ui-kit/i18next`).
 *
 * The showcase runs no i18n library (see `showcase/src/i18n/index.ts`), so the i18next half
 * is shown as the code an app writes; the framework-free half runs live. Its pick is kept
 * under a key of its own, and it never writes `<html lang>`: the top bar's language is the
 * showcase's, not this specimen's.
 */
export function AppLanguagesDemo() {
  return (
    <>
      <LanguagesExample />
      <BootstrapExample />
    </>
  );
}

const DEMO_KEY = "uikit-showcase-demo-lang";
const languages = createAppLanguages({
  offered: ["de-CH", "en", "fr", "it"],
  storageKey: DEMO_KEY,
  // The rows' own label for one code; the kit's list says "Deutsch".
  optionLabels: { "de-CH": "Deutsch (Schweiz)" },
});

type Account = "out" | "none" | "it" | "en-GB";
const ACCOUNTS: { value: Account; label: string }[] = [
  { value: "out", label: "Signed out" },
  { value: "none", label: "No language" },
  { value: "it", label: "it" },
  { value: "en-GB", label: "en-GB" },
];
const accountLocale = (account: Account) => (account === "out" ? undefined : account === "none" ? null : account);

type Browser = "es-MX,en-US" | "de-AT,de" | "pt-BR";
const BROWSERS: Browser[] = ["es-MX,en-US", "de-AT,de", "pt-BR"];

function LanguagesExample() {
  const [account, setAccount] = useState<Account>("out");
  const [browser, setBrowser] = useState<Browser>("es-MX,en-US");
  // The pick lives in localStorage; this only re-renders after a write.
  const [, setWrites] = useState(0);
  const written = () => setWrites((n) => n + 1);
  const start = languages.start({ account: accountLocale(account), browser: browser.split(",") });
  return (
    <Example
      label="createAppLanguages — an app's languages, decided once"
      hint="the offered codes, the fallback, this device's pick and the order a reader starts in"
    >
      <pre className="overflow-x-auto rounded-md border border-subtle bg-surface-2 p-3 font-mono text-xs text-secondary">
        {`import { createAppLanguages } from "@eifi1/ui-kit";

export const languages = createAppLanguages({
  offered: ["de-CH", "en", "fr", "it"],
  storageKey: "myapp-lang",
  optionLabels: { "de-CH": "Deutsch (Schweiz)" }, // the menus' row; the kit's list says "Deutsch"
});

languages.start({ account: user?.locale }); // this device → the account → the browser → de-CH
languages.remember(code);                     // a reader's own pick, and only that
<LanguageMenu options={languages.options} current={code} onChange={pick} />`}
      </pre>
      <div className="mt-3 grid max-w-xl gap-3">
        <LanguageSetting
          label="This device's pick"
          options={languages.options}
          value={start.language}
          onChange={(code) => {
            languages.remember(code);
            written();
          }}
        />
        <ToggleGroup<Account>
          aria-label="The account's language"
          value={account}
          onChange={setAccount}
          options={ACCOUNTS}
        />
        <ToggleGroup<Browser>
          aria-label="The browser's languages"
          value={browser}
          onChange={setBrowser}
          options={BROWSERS.map((value) => ({ value, label: value }))}
        />
        <Row>
          <span className={READOUT}>
            start: {start.language} · source: {start.source} · tag: {languages.tagOf(start.language)}
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              languages.forget();
              written();
            }}
          >
            Forget this device&apos;s pick
          </Button>
        </Row>
      </div>
      <OutTable
        rows={[
          ['languages.resolve("de-AT")', languages.resolve("de-AT")],
          ['languages.resolve("es-MX", "en-US")', languages.resolve("es-MX", "en-US")],
          ['languages.resolve("zh-TW")', languages.resolve("zh-TW")],
          ['languages.tagOf("en")', languages.tagOf("en")],
          ['languages.tagOf("fr-CH")', languages.tagOf("fr-CH")],
          ["languages.fallback", languages.fallback],
          ["languages.options[0].label", languages.options[0].label],
        ]}
      />
      <Note>
        The app names its codes and its storage key; the rest is the kit&apos;s registry. A pick made on this device
        outranks the account&apos;s language, which outranks the browser&apos;s list, walked in its own order: a browser
        asking for Mexican Spanish first and English second gets English from an app without Spanish, not the fallback.
        Only a reader&apos;s own pick is remembered — signing in or a browser&apos;s guess never writes it — so a new
        device still adopts the account&apos;s language. A pick stored under an older spelling ({code("de")},{" "}
        {code("de-informal")}) is read as the code it is now and written back so; {code("legacyKeys")} moves a pick an
        earlier version kept under another key. Storage that throws (a private window, blocked site data) reads as no
        pick. {code("syncHtmlLang(code)")} writes the language&apos;s tag to {code("<html lang>")} — {code("en-GB")},
        never a bare {code("en")} — which this specimen leaves to the top bar. {code("optionLabels")} names a
        code&apos;s row in {code("options")} the app&apos;s own way — &ldquo;Deutsch (Schweiz)&rdquo; for a German that
        is Swiss Standard German — so the menus need no list of their own; the code, its flag and every stored pick stay
        as they were, and a code left out keeps its native name.
      </Note>
    </Example>
  );
}

function BootstrapExample() {
  return (
    <Example
      label="createI18nextBootstrap — the start on i18next"
      hint="@eifi1/ui-kit/i18next; i18next and react-i18next are optional peers of this entry alone"
    >
      <pre className="overflow-x-auto rounded-md border border-subtle bg-surface-2 p-3 font-mono text-xs text-secondary">
        {`// shared/i18n/index.ts
import i18n from "i18next";
import { createI18nextBootstrap } from "@eifi1/ui-kit/i18next";
import { uiKitLabelsDeCh } from "@eifi1/ui-kit/i18n/de-CH";
import deCH from "./locales/de-CH.json";

const FETCHED = import.meta.glob<{ default: Record<string, unknown> }>(
  ["./locales/*.json", "!./locales/de-CH.json"],
);

export const { init, changeLanguage, followAccount, useLanguage, useLocale, useKitLabels, usePickLanguage } =
  createI18nextBootstrap({
    i18n,
    languages,                    // createAppLanguages(…)
    bundled: deCH,                // the fallback, compiled in
    load: (code) => FETCHED[\`./locales/\${code}.json\`]?.().then((m) => m.default),
    kitLabels: uiKitLabelsDeCh(), // the kit's fallback words, compiled in too
    account: () => useAuth.getState().user?.locale,
  });

// main.tsx — no frame before the words are in
await init();

// the root
<UiKitProvider labels={useKitLabels()} locale={useLocale()}>…</UiKitProvider>

// every switcher
const pick = usePickLanguage({ account: user ? user.locale ?? null : undefined, save, isDemo });
<LanguageMenu options={languages.options} current={useLanguage()} onChange={pick} />

// once the account is known (sign-in, /auth/me)
void followAccount(me.locale);`}
      </pre>
      <Note>
        A switch fetches the language&apos;s catalogue and the kit&apos;s together and only then changes the language,
        so no frame shows raw keys or the kit&apos;s words in the old language beside the app&apos;s in the new.{" "}
        {code("<html lang>")} follows every switch, whichever path made it. Each catalogue is registered with every
        plural category its language has, filled from {code("_other")}. {code("init")} awaits the reader&apos;s language
        and starts in the fallback when it cannot be fetched, rather than not at all. Without {code("load")}, an i18next
        backend plugin loads the catalogues and the bootstrap asks it before the switch. {code("parts")} and{" "}
        {code("withWords(part, import(page))")} fetch the words only some pages use with those pages, in the fallback
        and the language on screen; a part asked for while a switch is fetching holds the switch until it is in. The
        bootstrap joins the device settings: a reset forgets the pick and shows the language a new device starts in. The
        hooks read the instance the tree renders under, so a test&apos;s own {code("I18nextProvider")} is the one they
        see. {code("getKitLabels()")} is the same catalogue for code outside React, an API client&apos;s failure
        sentence; {code("languages.kitLabels(code)")} reads it where the bootstrap cannot be imported.{" "}
        {code("loadBundle(code)")} is one language&apos;s whole catalogue for a translation review, its namespaces in
        the file&apos;s order when {code("order")} gives it; a code no offered language matches is refused.{" "}
        {code("primeUiKitLabels(code, labels)")} is what {code("kitLabels")} does with the bundled catalogue: the
        kit&apos;s loader answers with it and never fetches that language.
      </Note>
    </Example>
  );
}
