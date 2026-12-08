/* eslint-disable jsx-a11y/aria-role -- `ProfileSetting` takes a `role` prop that is the
   person's JOB TITLE ("Treasurer"), not an ARIA role. jsx-a11y matches on the attribute
   name for a component it cannot resolve to a DOM element, and a directive cannot be
   placed between JSX attributes, so this is file-scoped. No DOM `role` is set here. */
import { useEffect, useState } from "react";
import {
  Button,
  createSwipeSettingsStore,
  defineFeatureCatalog,
  DeviceResetSetting,
  FeatureGate,
  FeatureLevelSetting,
  FeatureProvider,
  deviceSettings,
  FEEDBACK_SWIPE_SURFACE,
  LanguageSetting,
  PasswordSetting,
  ProfileSetting,
  readStored,
  registerDeviceSetting,
  SettingsHeadingLevel,
  Switch,
  SwipeSetting,
  ThemeSetting,
  TRANSLATION_REVIEW_SWIPE_SURFACE,
  TwoFactorSetting,
  useFeature,
  useFeatureSettings,
  writeStored,
} from "@eifi1/ui-kit";
import type { DeviceSetting, PasswordSettingLabels, ProfileSettingLabels, TwoFactorSettingLabels } from "@eifi1/ui-kit";
import { Example, Note, OutTable, Row, beat } from "../lib/section";
import { useTheme } from "../stores";

/**
 * Settings fields.
 *
 * Two modules, one section, and the split between them is the thing to notice.
 * `settings-fields.tsx` holds two stateless `Select` wrappers the app drives
 * entirely; `account-settings.tsx` holds three `Card` sections that own their own
 * transient form state (drafts, the typed code, the validation message) and hand
 * the app only the committed values. So the first pair needs state from you and the
 * second trio mostly needs handlers — the shape of the props says which is which.
 *
 * Every handler below resolves after a beat rather than instantly: `saving`,
 * `pending` and `busy` are the only way these cards say "I heard you", and a
 * handler that resolves in the same tick renders that state for zero frames.
 */

/** Long enough to read the disabled button, short enough not to feel broken. */
const BEAT_MS = 800;

/**
 * A placeholder for whatever the app's `/2fa/setup` call returns. It is a real
 * base64-encoded SVG because that is what `TwoFactorSetting` expects — it renders
 * `data:image/svg+xml;base64,${setup.qrSvg}` and nothing validates the payload, so
 * a bare string here would show a broken-image icon and read as a component bug.
 * The image says SAMPLE on purpose: a scannable code on a public page would invite
 * somebody to point an authenticator at it.
 */
const QR_SVG_BASE64 = [
  "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyOSAyOSIgc2hhcGUt",
  "cmVuZGVyaW5nPSJjcmlzcEVkZ2VzIj48cmVjdCB3aWR0aD0iMjkiIGhlaWdodD0iMjkiIGZpbGw9IiNmZmYiLz48",
  "ZyBmaWxsPSIjMTExIj48cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iNyIgaGVpZ2h0PSI3Ii8+PHJlY3QgeD0iMyIg",
  "eT0iMyIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iI2ZmZiIvPjxyZWN0IHg9IjQiIHk9IjQiIHdpZHRoPSIz",
  "IiBoZWlnaHQ9IjMiLz48cmVjdCB4PSIyMCIgeT0iMiIgd2lkdGg9IjciIGhlaWdodD0iNyIvPjxyZWN0IHg9IjIx",
  "IiB5PSIzIiB3aWR0aD0iNSIgaGVpZ2h0PSI1IiBmaWxsPSIjZmZmIi8+PHJlY3QgeD0iMjIiIHk9IjQiIHdpZHRo",
  "PSIzIiBoZWlnaHQ9IjMiLz48cmVjdCB4PSIyIiB5PSIyMCIgd2lkdGg9IjciIGhlaWdodD0iNyIvPjxyZWN0IHg9",
  "IjMiIHk9IjIxIiB3aWR0aD0iNSIgaGVpZ2h0PSI1IiBmaWxsPSIjZmZmIi8+PHJlY3QgeD0iNCIgeT0iMjIiIHdp",
  "ZHRoPSIzIiBoZWlnaHQ9IjMiLz48cmVjdCB4PSIxMSIgeT0iNiIgd2lkdGg9IjEiIGhlaWdodD0iMSIvPjxyZWN0",
  "IHg9IjEzIiB5PSI2IiB3aWR0aD0iMSIgaGVpZ2h0PSIxIi8+PHJlY3QgeD0iMTYiIHk9IjYiIHdpZHRoPSIxIiBo",
  "ZWlnaHQ9IjEiLz48cmVjdCB4PSI2IiB5PSIxMSIgd2lkdGg9IjEiIGhlaWdodD0iMSIvPjxyZWN0IHg9IjYiIHk9",
  "IjEzIiB3aWR0aD0iMSIgaGVpZ2h0PSIxIi8+PHJlY3QgeD0iNiIgeT0iMTYiIHdpZHRoPSIxIiBoZWlnaHQ9IjEi",
  "Lz48dGV4dCB4PSIxNC41IiB5PSIxNS42IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ibW9ub3Nw",
  "YWNlIiBmb250LXNpemU9IjMuNiI+U0FNUExFPC90ZXh0Pjx0ZXh0IHg9IjE0LjUiIHk9IjE5LjIiIHRleHQtYW5j",
  "aG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJtb25vc3BhY2UiIGZvbnQtc2l6ZT0iMi42Ij5ub3QgYSByZWFsIGNv",
  "ZGU8L3RleHQ+PC9nPjwvc3ZnPg==",
].join("");

/** A dummy base32 TOTP seed, the shape an authenticator app expects. */
const FAKE_SECRET = "JBSWY3DPEHPK3PXPKRUGKIDROVUWG2ZA";

/** Where these cards stand against the palette switch. */
function PaletteBlindNote() {
  return (
    <Note>
      The cards paint in the kit&apos;s tokens throughout — switch the palette in the top bar and all of it moves. The
      one literal colour is the white mat behind the QR code, on purpose: a camera reads a code by the contrast between
      its modules and a light quiet zone, which a dark-theme surface would lower.
    </Note>
  );
}

/**
 * Wired to the SHOWCASE'S theme store, not to a throwaway `useState`. That is what
 * the component is for — the top bar's `ThemeToggle` and this select are two views
 * of one preference, and you can only see that if they share it. It also gets you
 * the third option: `ThemeToggle` can only flip light↔dark, so "system" is
 * reachable from here and nowhere else on this page.
 */
function ThemeRow() {
  const preference = useTheme((s) => s.preference);
  const setPreference = useTheme((s) => s.setPreference);
  const mode = useTheme((s) => s.mode);

  return (
    <Example label="ThemeSetting" hint="bound to this page's real theme preference — changing it repaints the showcase">
      <div className="max-w-xs">
        <ThemeSetting
          value={preference}
          onChange={setPreference}
          label="Theme"
          optionLabels={{ system: "Match system", light: "Light", dark: "Dark" }}
        />
      </div>
      <p className="mt-3 text-xs text-secondary">
        preference <code className="font-mono text-brand">{preference}</code> → resolved mode{" "}
        <code className="font-mono text-brand">{mode}</code>
      </p>
      <div className="mt-3">
        <Note>
          The props are <code className="font-mono">label</code> plus <code className="font-mono">optionLabels</code>,
          not a <code className="font-mono">labels</code> object like the three cards below — and the option VALUES are
          the <code className="font-mono">"system" | "light" | "dark"</code> union baked into the component, so an app
          cannot add a fourth choice. Nothing here touches a theme store: the select reports a preference and the app
          decides what that means.
        </Note>
      </div>
    </Example>
  );
}

/**
 * Local state, unlike the theme row: the showcase's language lives in `Showcase`
 * next to the `LanguageMenu` in the top bar and is not exported, so this row cannot
 * share it without changing the scaffold.
 */
function LanguageRow() {
  const [lang, setLang] = useState("de");

  return (
    <Example label="LanguageSetting" hint="app-supplied options; no flags, unlike the top bar's LanguageMenu">
      <div className="max-w-xs">
        <LanguageSetting
          value={lang}
          onChange={setLang}
          label="Language"
          options={[
            { code: "en", label: "English" },
            { code: "de", label: "Deutsch" },
            { code: "fr", label: "Français" },
          ]}
        />
      </div>
      <p className="mt-3 text-xs text-secondary">
        value <code className="font-mono text-brand">{lang}</code>
      </p>
      <div className="mt-3">
        <Note>
          Its option type is <code className="font-mono">{"{ code, label }"}</code> — no{" "}
          <code className="font-mono">country</code>, so this row cannot show a flag. That is the one difference from
          the top bar's <code className="font-mono">LanguageMenu</code>, whose
          <code className="font-mono"> LanguageOption</code> carries an ISO-3166 country precisely to draw one. An app
          with both ends up mapping between the two shapes.
        </Note>
      </div>
    </Example>
  );
}

const PROFILE_LABELS: ProfileSettingLabels = {
  title: "Your profile",
  email: "Email",
  role: "Role",
  memberSince: "Member since",
  displayName: "Display name",
  save: "Save profile",
};

/**
 * `name` is state rather than a constant so a save can COMMIT: the card's Save
 * button is disabled while the draft equals `name`, and with a frozen `name` it
 * would re-enable the moment the request finished and never look settled.
 */
function ProfileRow() {
  const [name, setName] = useState("Amelia Fournier");
  const [draft, setDraft] = useState("Amelia Fournier");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await beat(BEAT_MS);
    setName(draft.trim());
    setSaving(false);
  };

  return (
    <Example label="ProfileSetting" hint="Save stays disabled until the draft differs from `name` and is non-empty">
      <div className="max-w-md">
        <ProfileSetting
          name={name}
          email="amelia.fournier@example.org"
          role="Treasurer"
          memberSince="14 March 2019"
          value={draft}
          onChange={setDraft}
          onSave={() => void save()}
          saving={saving}
          labels={PROFILE_LABELS}
        />
      </div>
      <div className="mt-3 space-y-2">
        <Note>
          The dirty test is <code className="font-mono">value.trim() !== (name ?? "")</code>, so clearing the field does
          not enable Save: this card cannot express "remove my display name". Deletion needs a different affordance.
        </Note>
        <Note>
          <code className="font-mono">name</code> and <code className="font-mono">email</code> take{" "}
          <code className="font-mono">null</code> as well as a string — that is the not-loaded-yet case, and both fall
          back to an em dash rather than to empty space. <code className="font-mono">role</code> and{" "}
          <code className="font-mono">memberSince</code> are <code className="font-mono">ReactNode</code>, so a badge or
          a formatted date element can go in where these pass plain text.
        </Note>
        <PaletteBlindNote />
      </div>
    </Example>
  );
}

const PASSWORD_LABELS: PasswordSettingLabels = {
  title: "Change password",
  current: "Current password",
  next: "New password",
  confirm: "Confirm new password",
  submit: "Update password",
  tooShort: "Use at least 10 characters.",
  mismatch: "The two new passwords do not match.",
};

/**
 * Two specimens, because the interesting half of this card is the FAILURE path:
 * it awaits `onSubmit` and only clears the three fields if the promise resolves.
 * A rejecting handler is the only way to see that the typed values survive a failed
 * request, which is what makes a retry possible.
 */
function PasswordRow() {
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [failPending, setFailPending] = useState(false);

  const submit = async (current: string, next: string) => {
    setPending(true);
    setReceipt(null);
    await beat(BEAT_MS);
    setPending(false);
    setReceipt(`onSubmit(current: ${current.length} chars, new: ${next.length} chars)`);
  };

  // Rejects the way an app's client does — an axios-shaped error with server-kit's coded
  // body. "offline" as the current password stands for a failure the card cannot read.
  const submitAndFail = async (current: string) => {
    setFailPending(true);
    await beat(BEAT_MS);
    setFailPending(false);
    if (current === "offline") throw new Error("Network Error");
    throw Object.assign(new Error("Request failed with status code 400"), {
      response: { status: 400, data: { detail: "The current password is not correct", code: "password_incorrect" } },
    });
  };

  return (
    <>
      <Example
        label="PasswordSetting — resolving handler"
        hint="`minLength` is 10 here, not the built-in 8; mismatch and too-short are client-side"
      >
        <div className="max-w-md">
          <PasswordSetting
            onSubmit={(current, next) => submit(current, next)}
            pending={pending}
            minLength={10}
            labels={PASSWORD_LABELS}
          />
        </div>
        {receipt && <p className="mt-3 font-mono text-xs text-secondary">{receipt}</p>}
        <div className="mt-3 space-y-2">
          <Note>
            Both validation messages come out of <code className="font-mono">labels</code> —{" "}
            <code className="font-mono">tooShort</code> and <code className="font-mono">mismatch</code> — because the
            card has no strings of its own and no way to translate one. The check runs on click, not while typing, so
            the message stands under the field it is about and clears as that field is typed in.
          </Note>
          <Note>
            The card holds the three passwords itself and never lifts them; the app sees them only as the two arguments
            to <code className="font-mono">onSubmit</code>, and only after they validate. There is no{" "}
            <code className="font-mono">value</code>/<code className="font-mono">onChange</code> pair to hold them with,
            which also means nothing outside can clear the form — only a resolving submit does that.
          </Note>
        </div>
      </Example>

      <Example
        label="PasswordSetting — rejecting handler"
        hint="fill in three fields (10+ chars, matching) and submit: a wrong password is said under its field; “offline” as the current password goes through describeError"
      >
        <div className="max-w-md">
          <PasswordSetting
            onSubmit={(current) => submitAndFail(current)}
            pending={failPending}
            minLength={10}
            labels={PASSWORD_LABELS}
            describeError={(error) =>
              error instanceof Error && error.message === "Network Error"
                ? "You are offline. Your new password was not saved."
                : undefined
            }
          />
        </div>
        <div className="mt-3">
          <Note>
            The card reads a rejection by its code: server-kit&apos;s{" "}
            <code className="font-mono">400 password_incorrect</code> is said under the current password, in{" "}
            <code className="font-mono">labels.wrongPassword</code> — the words the email-change and deletion cards use
            — and that field takes the focus. <code className="font-mono">describeError</code> is asked first, for every
            failure, and its words stand in the card; anything else stays the app&apos;s to say, in its own toast, as
            before. The typed values stay for a retry either way.
          </Note>
        </div>
      </Example>
    </>
  );
}

const TWO_FACTOR_LABELS: TwoFactorSettingLabels = {
  status: "Two-factor authentication",
  enabledText: "on",
  disabledText: "off",
  enable: "Set up two-factor",
  scanHint: "Scan this with your authenticator app, then enter the six-digit code it shows.",
  codeLabel: "Authentication code",
  verify: "Verify and enable",
  disableSection: "Turn off two-factor",
  password: "Current password",
  disable: "Turn off",
  // Optional, unlike every key above — it defaults to "QR code".
  qrAlt: "Sample QR code for an authenticator app",
};

/**
 * The only stateful machine in this section, and the one place the props do not
 * fully describe the component: `enabled` and `setup` are independent, and the card
 * renders the scan panel whenever `setup` is non-null — including while `enabled`
 * is true. Clearing `setup` on a successful enable is therefore the APP'S job, and
 * this specimen does it (see `enable`). Leave it set and you get the QR and the
 * turn-off form stacked in one card.
 */
function TwoFactorRow() {
  const [enabled, setEnabled] = useState(false);
  const [setup, setSetup] = useState<{ qrSvg: string; secret: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string | null>(null);
  // The escape hatch the card lacks: once `setup` is set there is no Cancel inside
  // it, so a reader who started setup and does not want to finish would be stuck.
  const stuck = setup !== null && !enabled;

  const startSetup = async () => {
    setBusy(true);
    setLog(null);
    await beat(BEAT_MS);
    setSetup({ qrSvg: QR_SVG_BASE64, secret: FAKE_SECRET });
    setBusy(false);
  };

  const enable = async (code: string) => {
    setBusy(true);
    await beat(BEAT_MS);
    setEnabled(true);
    setSetup(null);
    setBusy(false);
    setLog(`onEnable("${code}") → accepted`);
  };

  const disable = async (password: string, code: string) => {
    setBusy(true);
    await beat(BEAT_MS);
    setEnabled(false);
    setSetup(null);
    setBusy(false);
    setLog(`onDisable(password: ${password.length} chars, code: "${code}") → accepted`);
  };

  return (
    <Example label="TwoFactorSetting" hint="any code is accepted here — the real check lives in the app's verify call">
      <div className="max-w-md">
        <TwoFactorSetting
          enabled={enabled}
          setup={setup}
          onStartSetup={() => void startSetup()}
          onEnable={(code) => void enable(code)}
          onDisable={(password, code) => void disable(password, code)}
          busy={busy}
          labels={TWO_FACTOR_LABELS}
        />
      </div>
      <Row className="mt-3">
        {log && <span className="font-mono text-xs text-secondary">{log}</span>}
        {stuck && (
          <Button
            variant="secondary"
            onClick={() => {
              setSetup(null);
              setLog(null);
            }}
          >
            Abandon setup
          </Button>
        )}
      </Row>
      <div className="mt-3 space-y-2">
        <Note>
          The code field is <code className="font-mono">readOnly</code> until you focus it — a guard against browsers
          autofilling a one-time-code field with the saved username. It keeps the look of an editable field via{" "}
          <code className="font-mono">FIELD_WRITABLE_LOOK</code>, so it reads as typeable and becomes typeable on click.
          Enter submits, as does the button.
        </Note>
        <Note>
          <code className="font-mono">setup</code> is opaque to the card:{" "}
          <code className="font-mono">{"{ qrSvg, secret }"}</code>, where <code className="font-mono">qrSvg</code> is
          base64 of an SVG document — not a URL and not raw markup. Nothing validates it, so a wrong shape shows a
          broken image rather than an error.
        </Note>
        <Note>
          One <code className="font-mono">code</code> state is shared by the enable form and the disable form. They
          never show together in this specimen, but they can (see above), and then both fields are the same box typed
          twice.
        </Note>
        <PaletteBlindNote />
      </div>
    </Example>
  );
}

/**
 * Both settings fields are a `Select` with two props re-typed, so everything else a
 * `Select` takes — `hint`, `disabled`, `required`, `invalid`, `error`, `id` — passes
 * straight through.
 */
function PassthroughRow() {
  const [lang, setLang] = useState("");
  return (
    <Example
      label="ThemeSetting · LanguageSetting — Select props pass through"
      hint="hint, disabled, required, invalid, error, id"
    >
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <ThemeSetting
          id="theme-managed"
          value="dark"
          onChange={() => {}}
          label="Theme"
          optionLabels={{ system: "Match system", light: "Light", dark: "Dark" }}
          hint="Managed by your organisation"
          disabled
        />
        <LanguageSetting
          id="language-required"
          value={lang}
          onChange={setLang}
          label="Language"
          options={[
            { code: "", label: "—" },
            { code: "en", label: "English" },
            { code: "de", label: "Deutsch" },
          ]}
          required
          invalid={lang === ""}
          error={lang === "" ? "Pick the language your reports are written in." : undefined}
        />
      </div>
    </Example>
  );
}

/** The card before the account has loaded, and with rich nodes where it takes them. */
function ProfileLoadingRow() {
  const [draft, setDraft] = useState("");
  return (
    <Example
      label="ProfileSetting — before the account has loaded"
      hint="name and email null → em dashes and a placeholder avatar; role and memberSince as nodes"
    >
      <div className="max-w-md">
        <ProfileSetting
          name={null}
          email={null}
          role={<span className="rounded bg-surface-2 px-1.5 py-0.5 text-xs font-medium">Owner</span>}
          memberSince={<time dateTime="2019-03-14">14.03.2019</time>}
          value={draft}
          onChange={setDraft}
          onSave={() => setDraft("")}
          labels={PROFILE_LABELS}
        />
      </div>
      <div className="mt-3">
        <Note>
          Two cards on one page, as here: the display-name field&apos;s <code className="font-mono">id</code> is
          generated per card, so each label focuses its own input — click this card&apos;s label and the caret lands
          here, not in the card above.
        </Note>
      </div>
    </Example>
  );
}

/** A setting of this demo's own, on the device, as an app's would be: it joins the
 *  registry while the demo is mounted, with a `reset` that switches it off live. */
const DEMO_HINTS_KEY = "uikit-showcase-device-reset-hints";

function describeEntry(entry: DeviceSetting): string {
  const parts: string[] = [entry.kind];
  if (entry.prefix) parts.push("every key under it");
  if (entry.storage === "session") parts.push("sessionStorage");
  parts.push(entry.reset ? "reset live" : "removed");
  return parts.join(" · ");
}

/**
 * Bound to THIS page's registry: the showcase's real theme, palette, text-size and
 * contrast stores (stores.ts), its AppShell's sidebar, the provider's table prefix, and
 * the switch below. Pressing Reset resets the showcase itself, as the card would an app.
 */
function DeviceResetRow() {
  const [hints, setHints] = useState(() => readStored(DEMO_HINTS_KEY) === "1");
  const [entries, setEntries] = useState<readonly DeviceSetting[]>([]);
  const [lastKeys, setLastKeys] = useState<string[] | null>(null);

  useEffect(() => {
    writeStored(DEMO_HINTS_KEY, hints ? "1" : "0");
  }, [hints]);
  useEffect(() => registerDeviceSetting({ key: DEMO_HINTS_KEY, kind: "view", reset: () => setHints(false) }), []);
  // The provider joins a microtask after it mounts; read the list once everything has.
  useEffect(() => {
    const id = window.setTimeout(() => setEntries(deviceSettings()), 0);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <Example
      label="DeviceResetSetting — this page's own registry"
      hint="pressing Reset resets the showcase: theme, palette, text size, contrast, sidebar, table views"
    >
      <div className="max-w-xl space-y-4">
        <Switch
          label="Show the demo's hints"
          description="A key this demo keeps on the device and registers itself, with a reset that turns it off"
          checked={hints}
          onCheckedChange={setHints}
        />
        {/* Under this example's own h3, the card titles itself one level down. */}
        <SettingsHeadingLevel level="h4">
          <DeviceResetSetting
            description="Here that is the showcase's own look, its sidebar and its tables; the language menu is not registered and stays."
            onReset={(keys) => {
              setLastKeys(keys);
              setEntries(deviceSettings());
            }}
          />
        </SettingsHeadingLevel>
        <OutTable rows={entries.map((entry) => [entry.key, describeEntry(entry)])} />
        {lastKeys && (
          <p className="text-xs text-secondary">
            onReset → <code className="font-mono text-brand">{lastKeys.length ? lastKeys.join(", ") : "[]"}</code>
          </p>
        )}
      </div>
      <Note>
        docs/settings-harmonization.md §11: the appearance group&apos;s last card. The kit&apos;s stores join
        `registerDeviceSetting` when they are created, `UiKitProvider` and `AppShell` while mounted; an app adds its own
        keys beside the store that owns each. A confirm, not an undo, and no commit: nothing is written to the account,
        so a write lock leaves it enabled. The sign-in, the session and anything waiting to be sent never join, so they
        never go.
      </Note>
    </Example>
  );
}

/**
 * The showcase's own swipe store, as an app's: the kit's two lists, and one of the page's
 * own — its ids, its defaults, and its words through the card's `surfaceLabels`.
 */
const swipeSettings = createSwipeSettingsStore({
  storageKey: "uikit-showcase-swipe-settings",
  surfaces: {
    feedback: FEEDBACK_SWIPE_SURFACE,
    translations: TRANSLATION_REVIEW_SWIPE_SURFACE,
    tasks: {
      actions: ["complete", "snooze", "archive"],
      defaults: { right: ["complete", "none"], left: ["snooze", "archive"] },
    },
  },
});

const TASK_WORDS = {
  tasks: { name: "Tasks", actions: { complete: "Complete", snooze: "Snooze", archive: "Archive" } },
};

const ladder = (ids: readonly string[]) => (ids.length ? `[${ids.join(", ")}]` : "[]");

function SwipeSettingRow() {
  const feedback = swipeSettings.useSwipeBinding("feedback");
  const translations = swipeSettings.useSwipeBinding("translations");
  return (
    <Example
      label="SwipeSetting — the kit's two lists and an app's own"
      hint="kept on this device under the page's key; Reset this device puts the shipped bindings back"
    >
      <div className="max-w-2xl space-y-4">
        {/* Under this example's own h3, the card titles itself one level down. */}
        <SettingsHeadingLevel level="h4">
          <SwipeSetting store={swipeSettings} surfaceLabels={TASK_WORDS} />
        </SettingsHeadingLevel>
        <OutTable
          rows={[
            ['useSwipeBinding("feedback").end', ladder(feedback.end)],
            ['useSwipeBinding("feedback").start', ladder(feedback.start)],
            ['useSwipeBinding("translations").end', ladder(translations.end)],
            ['useSwipeBinding("translations").start', ladder(translations.start)],
          ]}
        />
      </div>
      <Note>
        {"`createSwipeSettingsStore` keeps per list a `right` and a `left` ladder, a short and a long swipe, with " +
          "`none` where a stage binds nothing; `useSwipeBinding` hands one list over as the `{ start, end }` that " +
          "`FeedbackInbox` and `TranslationReviewPanel` take as `swipe`, `none` left out, right as the end of a " +
          "left-to-right line. An id a list does not offer reads as `none`. The kit names its own lists and their " +
          "actions — the status a feedback swipe sets, the review panel's buttons; an app's own list brings its words " +
          "in `surfaceLabels`. One list at a time, in the URL inside a `SettingsLayout` (the path segment after the " +
          "group)."}
      </Note>
    </Example>
  );
}

/**
 * An app's feature catalogue, keksdose's shape: two levels, opt-in areas, and features
 * that need one, the other or both.
 */
const FEATURES = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping", "assets"],
  defaultLevel: "simple",
  features: {
    "nav.budget": { level: "simple" },
    "nav.rules": { level: "enhanced" },
    "nav.prices": { level: "simple", area: "shopping" },
    "prices.history": { level: "enhanced", area: "shopping" },
    "nav.depots": { level: "enhanced", area: "assets" },
  },
});

function FeatureNav({ hasDepot }: { hasDepot: boolean }) {
  const { level, areas } = useFeatureSettings();
  const rows: Array<[string, boolean]> = [
    ['useFeature("nav.budget")', useFeature("nav.budget")],
    ['useFeature("nav.rules")', useFeature("nav.rules")],
    ['useFeature("nav.prices")', useFeature("nav.prices")],
    ['useFeature("prices.history")', useFeature("prices.history")],
    [`useFeature("nav.depots", ${hasDepot})`, useFeature("nav.depots", hasDepot)],
  ];
  return (
    <OutTable
      rows={[
        ["level", level],
        ["areas", areas.length ? `[${areas.join(", ")}]` : "[]"],
        ...rows.map(([call, on]): [string, string] => [call, on ? "shows" : "hidden"]),
      ]}
    />
  );
}

/**
 * A hidden page's "Turn on" (keksdose's): the level and the area the depots need, chosen
 * with 0.72's `setChoice` — one `onChange`, one `PATCH /auth/me` with both fields, where
 * `setLevel` and then `setAreas` were two.
 */
function TurnOnDepots() {
  const { level, areas, setChoice } = useFeatureSettings();
  const on = level === "enhanced" && areas.includes("assets");
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={on}
      onClick={() => void setChoice({ level: "enhanced", areas: [...areas, "assets"] })}
    >
      Turn on depots
    </Button>
  );
}

function FeatureLevelRow() {
  // The account's stored values, as `/auth/me` would answer them: never chosen at first.
  const [me, setMe] = useState<{ level: string | null; areas: string[] | null }>({ level: null, areas: null });
  const [hasDepot, setHasDepot] = useState(false);
  // The body of the last write, to show that "Turn on depots" sends both fields at once.
  const [sent, setSent] = useState("none yet");
  return (
    <Example
      label="FeatureLevelSetting — how much of the app shows"
      hint="a level and opt-in areas on the account; what holds data never disappears"
    >
      <FeatureProvider
        catalog={FEATURES}
        level={me.level}
        areas={me.areas}
        onChange={async (patch) => {
          setSent(JSON.stringify(patch));
          await beat(BEAT_MS);
          setMe((current) => ({
            level: "feature_level" in patch ? patch.feature_level : current.level,
            areas: "feature_areas" in patch ? patch.feature_areas : current.areas,
          }));
        }}
      >
        <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
          <SettingsHeadingLevel level="h4">
            <FeatureLevelSetting
              levels={{
                simple: { label: "Simple", description: "Accounts, transactions and the budget." },
                enhanced: { label: "Enhanced", description: "Rules, reports, flags and more fields." },
              }}
              areas={{
                shopping: { label: "Shopping & prices", description: "Receipts, shops and what things cost." },
                assets: { label: "Assets & net worth", description: "Depots, property and their worth." },
              }}
            >
              {/* The card's `children`: the app's own lines, here built from the catalogue. */}
              <details className="text-sm">
                <summary className="cursor-pointer text-muted">What Simple leaves out</summary>
                <ul className="mt-1 list-disc pl-5 text-xs text-muted">
                  {Object.entries(FEATURES.features)
                    .filter(([, entry]) => entry.level !== "simple")
                    .map(([id]) => (
                      <li key={id}>
                        <code>{id}</code>
                      </li>
                    ))}
                </ul>
              </details>
            </FeatureLevelSetting>
          </SettingsHeadingLevel>
          <div className="space-y-3">
            <Switch label="The account has a depot" checked={hasDepot} onCheckedChange={setHasDepot} />
            <FeatureNav hasDepot={hasDepot} />
            <div className="flex flex-wrap items-center gap-2">
              <TurnOnDepots />
              <p className="text-xs text-muted">
                Last <code>PATCH /auth/me</code>: <code>{sent}</code>
              </p>
            </div>
            <FeatureGate id="nav.rules" fallback={<p className="text-xs text-muted">Rules: hidden at Simple.</p>}>
              <p className="text-xs">Rules: a page of the Enhanced level.</p>
            </FeatureGate>
          </div>
        </div>
      </FeatureProvider>
      <Note>
        {"`defineFeatureCatalog` lists the app's features, each with the level it needs and, for an opt-in part of " +
          "the app, its area. `FeatureProvider` takes the account's stored `feature_level` and `feature_areas` " +
          "(server-kit's `FeatureColumns`; never chosen reads as the catalogue's defaults) and writes a choice with " +
          "`onChange` — `PATCH /auth/me`, in force at once and taken back if the write fails. Since 0.72 the writes " +
          "go one at a time, each once the one before has answered, so the account ends at the last choice " +
          "(pick quickly here: this answer takes a beat), and a choice is given up for the stored value of its own " +
          'field only, once no write of that field is on its way. A page\'s "Turn on" that needs both, the level ' +
          "and an area, calls `setChoice({ level, areas })` (0.72): one patch with both fields. `useFeature(id, " +
          "usedWhen)` and `FeatureGate` answer whether a feature shows: its level reached and its area on, or " +
          "`usedWhen`, so a depot the account already has never disappears. An area shows at every level; the level " +
          "decides how much of it. With the kit's account client, `AccountFeatureProvider` (/accounts) reads and " +
          "writes the session for you."}
      </Note>
    </Example>
  );
}

export function Settings() {
  return (
    <>
      <ThemeRow />
      <LanguageRow />
      <PassthroughRow />
      <ProfileRow />
      <ProfileLoadingRow />
      <PasswordRow />
      <TwoFactorRow />
      <SwipeSettingRow />
      <FeatureLevelRow />
      <DeviceResetRow />
    </>
  );
}
