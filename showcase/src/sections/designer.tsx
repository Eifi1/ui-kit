import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { CircleAlert, CircleCheck, Download, Info, Link2, RotateCcw, TriangleAlert } from "lucide-react";
import {
  Button,
  Checkbox,
  CopyButton,
  FileButton,
  Input,
  readStored,
  readStoredJson,
  Select,
  SliderField,
  Switch,
  Textarea,
  ToggleGroup,
  writeStored,
  writeStoredJson,
  type TextSize,
  type ThemeMode,
} from "@eifi1/ui-kit";
import { Example, Note } from "../lib/section";
import {
  BUTTON_WEIGHTS,
  decodeDesign,
  designChecks,
  encodeDesign,
  KIT_DESIGN,
  LOOKS,
  lookOf,
  mailBrand,
  normaliseDesign,
  normaliseHex,
  PILL,
  withLook,
  type Design,
  type DesignCheck,
  type FontFallback,
  type LogoFile,
  type LookId,
} from "../designer/design";
import { appCss, fontFileName, mailBrandPy, paletteStoreTs } from "../designer/exports";
import { frameUrl, isFromFrame, type DesignScreen, type FrameState, type ToFrame } from "../designer/protocol";
import { SERVER_KIT_API, type ApiMail } from "../server-kit/api";
import { brandedMailHtml } from "../server-kit/branded-mail";
import { MailFrame } from "../server-kit/mail-preview";

/**
 * The designer: a company's look set in the browser and seen at once on a sample app, its
 * sign-in page and its mail, measured for contrast, and handed over as the three files an
 * app pastes (docs/corporate-design.md).
 *
 * NOTHING LEAVES THE BROWSER. The logo and a typeface file are read here and kept in this
 * browser's storage; a link carries the rest of the design in its `d=` parameter and no
 * file. The page sends no request of its own, so it can be used with a company's
 * unreleased design.
 */

const DESIGN_KEY = "uikit-showcase-designer";
const LOGO_KEY = "uikit-showcase-designer-logo";
/** A logo larger than this stays for the visit only: storage holds a few megabytes per site. */
const LOGO_STORE_LIMIT = 400_000;

const DEVICES = {
  phone: { label: "Phone", width: 390 },
  tablet: { label: "Tablet", width: 768 },
  desktop: { label: "Desktop", width: 1280 },
} as const;
type Device = keyof typeof DEVICES;
const FRAME_HEIGHT = 760;

type Screen = DesignScreen | "mail";

const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object";

function readLogo(): LogoFile | null {
  const raw = readStoredJson(LOGO_KEY, isObject) as Partial<LogoFile> | null;
  if (!raw || typeof raw.url !== "string" || !raw.url.startsWith("data:image/")) return null;
  if (typeof raw.width !== "number" || typeof raw.height !== "number") return null;
  return { url: raw.url, width: raw.width, height: raw.height, name: typeof raw.name === "string" ? raw.name : "logo" };
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function imageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 160, height: img.naturalHeight || 40 });
    img.onerror = () => resolve({ width: 160, height: 40 });
    img.src = url;
  });
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The frame keeps its real width and is scaled down to fit the column. */
function useFitScale(width: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width;
      setScale(available > 0 ? Math.min(1, available / width) : 1);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [width]);
  return { ref, scale };
}

/* ── Fields ──────────────────────────────────────────────────────────────── */

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-subtle pt-4 first:border-t-0 first:pt-0">
      <legend className="text-sm font-semibold text-primary">{title}</legend>
      {children}
    </fieldset>
  );
}

/** A colour as `#rrggbb`: the browser's picker beside the text, which keeps a half-typed value to itself. */
function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  // The design moved (a look, the picker, a reset): show its colour, unless the text already
  // says it — a keystroke that keeps the same colour keeps its spelling.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (normaliseHex(text) !== value) setText(value);
  }
  const invalid = normaliseHex(text) === null;
  return (
    <div className="flex items-end gap-2">
      <input
        type="color"
        aria-label={`${label}, picker`}
        value={value}
        onChange={(e) => onChange(e.target.value.toLowerCase())}
        className="h-10 w-12 shrink-0 cursor-pointer rounded-control border border-subtle bg-surface p-1"
      />
      <div className="min-w-0 flex-1">
        <Input
          label={label}
          value={text}
          spellCheck={false}
          autoComplete="off"
          invalid={invalid}
          error={invalid ? "A colour as #rrggbb" : undefined}
          onChange={(e) => {
            setText(e.target.value);
            const hex = normaliseHex(e.target.value);
            if (hex) onChange(hex);
          }}
        />
      </div>
    </div>
  );
}

const CHECK_LOOK = {
  pass: { Icon: CircleCheck, tone: "text-success", word: "Passes" },
  fail: { Icon: CircleAlert, tone: "text-danger", word: "Fails" },
  warn: { Icon: TriangleAlert, tone: "text-warning", word: "Warning" },
  note: { Icon: Info, tone: "text-info", word: "Note" },
} as const;

function CheckList({ checks }: { checks: DesignCheck[] }) {
  return (
    <ul className="space-y-2">
      {checks.map((check) => {
        // Colour is never the only signal: the glyph and the word carry it too.
        const { Icon, tone, word } = CHECK_LOOK[check.status];
        return (
          <li key={check.id} className="flex gap-2 text-sm">
            <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${tone}`} />
            <div className="min-w-0">
              <p className="text-primary">
                <span className="sr-only">{word}: </span>
                {check.title}
              </p>
              {check.detail.length > 0 && (
                <ul className="mt-0.5 space-y-0.5 text-xs text-secondary">
                  {check.detail.map((line) => (
                    <li key={line} className="[overflow-wrap:anywhere]">
                      {line}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ExportBlock({ title, file, text, type }: { title: string; file: string; text: string; type: string }) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-primary">
          {title} <code className="ms-1 font-mono text-xs font-normal text-muted">{file}</code>
        </h4>
        <div className="flex gap-1">
          <CopyButton text={text} variant="label" label="Copy" size="sm" buttonVariant="secondary" />
          <Button size="sm" variant="secondary" onClick={() => download(file, text, type)}>
            <Download aria-hidden /> Download
          </Button>
        </div>
      </div>
      <pre className="max-h-80 overflow-auto rounded-box bg-surface-2 p-3 font-mono text-xs text-secondary">{text}</pre>
    </div>
  );
}

/* ── The page ────────────────────────────────────────────────────────────── */

/** The sample mail the preview lays out: the password reset, in the chosen language. */
const SAMPLE_MAIL_ID = "password-reset";

export function Designer() {
  const [params] = useSearchParams();
  const [design, setDesignState] = useState<Design>(() => {
    const linked = params.get("d");
    const fromLink = linked ? decodeDesign(linked) : null;
    if (fromLink) return fromLink;
    const stored = readStoredJson(DESIGN_KEY, isObject);
    return stored ? normaliseDesign(stored) : KIT_DESIGN;
  });
  const [logo, setLogo] = useState<LogoFile | null>(readLogo);
  const [font, setFont] = useState<{ family: string; data: ArrayBuffer | null; name: string }>({
    family: "",
    data: null,
    name: "",
  });
  const [screen, setScreen] = useState<Screen>("app");
  const [mode, setMode] = useState<ThemeMode>("light");
  const [contrast, setContrast] = useState<"standard" | "more">("standard");
  const [textSize, setTextSize] = useState<TextSize>("normal");
  const [device, setDevice] = useState<Device>(() =>
    (readStored(`${DESIGN_KEY}-device`) as Device) in DEVICES
      ? (readStored(`${DESIGN_KEY}-device`) as Device)
      : "desktop",
  );
  const [mailLocale, setMailLocale] = useState("en");
  const [linkCopied, setLinkCopied] = useState(false);
  const ids = { address: useId() };

  const setDesign = useCallback((patch: Partial<Design>) => {
    setDesignState((prev) => {
      const next = normaliseDesign({ ...prev, ...patch });
      writeStoredJson(DESIGN_KEY, next);
      return next;
    });
  }, []);

  /* The frame: the design goes to it on every change and whenever it (re)loads. */
  const frameRef = useRef<HTMLIFrameElement>(null);
  const state: FrameState = useMemo(
    () => ({ design, logo, mode, contrast, textSize, screen: screen === "sign-in" ? "sign-in" : "app" }),
    [design, logo, mode, contrast, textSize, screen],
  );
  const latest = useRef({ state, font });
  useLayoutEffect(() => {
    latest.current = { state, font };
  });
  const post = useCallback((message: ToFrame) => {
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (!isFromFrame(event.data)) return;
      post({ type: "design-state", state: latest.current.state });
      post({ type: "design-font", family: latest.current.font.family, data: latest.current.font.data });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post]);
  useEffect(() => post({ type: "design-state", state }), [post, state]);
  useEffect(() => post({ type: "design-font", family: font.family, data: font.data }), [post, font]);

  const checks = useMemo(() => designChecks(design), [design]);
  const failing = checks.filter((c) => c.status === "fail").length;

  const mail: ApiMail | null = useMemo(() => {
    const sample = SERVER_KIT_API.mails.find((m) => m.id === SAMPLE_MAIL_ID && m.locale === mailLocale);
    if (!sample?.parts) return null;
    return { ...sample, html: brandedMailHtml(mailBrand(design, logo), sample.subject, sample.parts) };
  }, [design, logo, mailLocale]);
  const mailLocales = [...new Set(SERVER_KIT_API.mails.filter((m) => m.id === SAMPLE_MAIL_ID).map((m) => m.locale))];

  const width = DEVICES[device].width;
  const { ref: fitRef, scale } = useFitScale(width);

  async function takeLogo(file: File | undefined) {
    if (!file) return;
    const url = await readFile(file);
    const size = await imageSize(url);
    const next = { url, ...size, name: file.name };
    setLogo(next);
    if (url.length <= LOGO_STORE_LIMIT) writeStoredJson(LOGO_KEY, next);
    else writeStored(LOGO_KEY, "");
  }

  async function takeFont(file: File | undefined) {
    if (!file) return;
    const data = await file.arrayBuffer();
    const family =
      design.fontFamily ||
      file.name
        .replace(/\.[a-z0-9]+$/i, "")
        .replace(/[^A-Za-z0-9 -]+/g, " ")
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60);
    if (!design.fontFamily) setDesign({ fontFamily: family });
    setFont({ family, data, name: file.name });
  }

  function copyLink() {
    const link = `${window.location.origin}${window.location.pathname}#/corporate-design?d=${encodeDesign(design)}`;
    void navigator.clipboard?.writeText(link).then(
      () => {
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      },
      () => setLinkCopied(false),
    );
  }

  function reset() {
    setDesignState(KIT_DESIGN);
    writeStoredJson(DESIGN_KEY, KIT_DESIGN);
    setLogo(null);
    writeStored(LOGO_KEY, "");
    setFont({ family: "", data: null, name: "" });
  }

  const pill = design.radiusControl === PILL;
  const look = lookOf(design);

  return (
    <div className="space-y-10">
      <Example
        label="Design an app's look"
        hint="the company's colours, logo and typeface, its corners, shadows, controls, capitals and focus colour, and its mail"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          {/* The levers */}
          <div className="space-y-5">
            <Group title="Start from">
              <ToggleGroup<LookId>
                aria-label="Start from a look"
                allowEmpty
                value={look}
                onChange={(id) => id && setDesign(withLook(design, id))}
                options={(Object.keys(LOOKS) as LookId[]).map((id) => ({ value: id, label: LOOKS[id].label }))}
                overflow="wrap"
              />
              <Button size="sm" variant="ghost" onClick={reset}>
                <RotateCcw aria-hidden /> Start over
              </Button>
            </Group>

            <Group title="Company">
              <Input
                label="Name"
                value={design.name}
                maxLength={60}
                onChange={(e) => setDesign({ name: e.target.value || " " })}
              />
              <div className="flex flex-wrap items-center gap-2">
                <FileButton
                  variant="secondary"
                  size="sm"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onFiles={([file]) => void takeLogo(file)}
                >
                  {logo ? "Another logo" : "Choose a logo"}
                </FileButton>
                {logo && (
                  <Button size="sm" variant="ghost" onClick={() => (setLogo(null), writeStored(LOGO_KEY, ""))}>
                    Remove the logo
                  </Button>
                )}
              </div>
              {logo && (
                <p className="text-xs text-muted [overflow-wrap:anywhere]">
                  {logo.name}, {logo.width} × {logo.height}
                </p>
              )}
            </Group>

            <Group title="Colours">
              <ColourField label="Brand colour" value={design.brand} onChange={(brand) => setDesign({ brand })} />
              <SliderField
                label="Warmth of the page"
                value={design.surfaceTint}
                min={0}
                max={1}
                step={0.05}
                digits={2}
                onChange={(surfaceTint) => setDesign({ surfaceTint })}
              />
              <ToggleGroup<"kit" | "brand">
                label="Chart series"
                value={design.chart}
                onChange={(chart) => setDesign({ chart })}
                options={[
                  { value: "kit", label: "The kit's" },
                  { value: "brand", label: "The brand's hues" },
                ]}
              />
            </Group>

            <Group title="Typeface">
              <Input
                label="Family"
                value={design.fontFamily}
                placeholder="Corporate Sans"
                hint="Letters, digits, spaces and hyphens, as a mail's font stack takes them."
                onChange={(e) => {
                  const family = e.target.value.replace(/[^A-Za-z0-9 -]/g, "").slice(0, 60);
                  setDesign({ fontFamily: family });
                  if (font.data) setFont((prev) => ({ ...prev, family: family.trim() }));
                }}
              />
              <FileButton
                variant="secondary"
                size="sm"
                accept=".woff2,.woff,.ttf,.otf"
                onFiles={([file]) => void takeFont(file)}
              >
                {font.data ? "Another font file" : "Preview a font file"}
              </FileButton>
              {font.name && <p className="text-xs text-muted [overflow-wrap:anywhere]">{font.name}, for this visit</p>}
              <Select
                label="Followed by"
                value={design.fontFallback}
                onChange={(e) => setDesign({ fontFallback: e.target.value as FontFallback })}
              >
                <option value="system">The device's interface font</option>
                <option value="arial">Arial, Helvetica</option>
                <option value="georgia">Georgia (serif)</option>
              </Select>
            </Group>

            <Group title="Corners">
              <SliderField
                label="Buttons and fields"
                unit="px"
                value={pill ? 24 : design.radiusControl}
                min={0}
                max={24}
                disabled={pill}
                onChange={(radiusControl) => setDesign({ radiusControl })}
              />
              <Checkbox
                label="Round, as a pill"
                checked={pill}
                onCheckedChange={(on) => setDesign({ radiusControl: on ? PILL : KIT_DESIGN.radiusControl })}
              />
              <SliderField
                label="Menus and popovers"
                unit="px"
                value={design.radiusPopover}
                min={0}
                max={16}
                onChange={(radiusPopover) => setDesign({ radiusPopover })}
              />
              <SliderField
                label="Cards and dialogs"
                unit="px"
                value={design.radiusSurface}
                min={0}
                max={24}
                onChange={(radiusSurface) => setDesign({ radiusSurface })}
              />
            </Group>

            <Group title="Shadows">
              <ToggleGroup<Design["shadows"]>
                aria-label="Shadows"
                value={design.shadows}
                onChange={(shadows) => setDesign({ shadows })}
                options={[
                  { value: "kit", label: "The kit's" },
                  { value: "flat", label: "Flat" },
                  { value: "soft", label: "Soft" },
                ]}
              />
            </Group>

            <Group title="Buttons and fields">
              <SliderField
                label="Padding across"
                unit="px"
                value={design.controlX}
                min={8}
                max={20}
                onChange={(controlX) => setDesign({ controlX })}
              />
              <SliderField
                label="Padding up and down"
                unit="px"
                value={design.controlY}
                min={4}
                max={14}
                onChange={(controlY) => setDesign({ controlY })}
              />
              <Select
                label="A button's weight"
                value={String(design.buttonWeight)}
                onChange={(e) => setDesign({ buttonWeight: Number(e.target.value) })}
              >
                {BUTTON_WEIGHTS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>
              <Switch
                label="Buttons in capitals"
                checked={design.buttonUppercase}
                onCheckedChange={(buttonUppercase) => setDesign({ buttonUppercase })}
              />
              <SliderField
                label="A button's letter spacing"
                unit="em"
                value={design.buttonTracking}
                min={0}
                max={0.12}
                step={0.01}
                digits={2}
                onChange={(buttonTracking) => setDesign({ buttonTracking })}
              />
            </Group>

            <Group title="Labels and focus">
              <Switch
                label="Labels, table heads and badges in capitals"
                checked={design.caps}
                onCheckedChange={(caps) => setDesign({ caps })}
              />
              <Switch
                label="A focus colour of its own"
                description="Unset, the focus frame is the brand colour."
                checked={design.focusInk !== null}
                onCheckedChange={(on) => setDesign({ focusInk: on ? design.brand : null })}
              />
              {design.focusInk && (
                <ColourField
                  label="Focus colour"
                  value={design.focusInk}
                  onChange={(focusInk) => setDesign({ focusInk })}
                />
              )}
            </Group>

            <Group title="Mail">
              <Textarea
                id={ids.address}
                label="Address in the footer"
                rows={3}
                value={design.mailAddress.join("\n")}
                placeholder={"Muster AG\nMusterstrasse 1\n8000 Zürich"}
                onChange={(e) => setDesign({ mailAddress: e.target.value.split("\n") })}
              />
              <Input
                label="Imprint"
                type="url"
                value={design.imprintUrl}
                placeholder="https://www.example.com/imprint"
                onChange={(e) => setDesign({ imprintUrl: e.target.value.trim() })}
              />
              <Input
                label="Privacy policy"
                type="url"
                value={design.privacyUrl}
                placeholder="https://www.example.com/privacy"
                onChange={(e) => setDesign({ privacyUrl: e.target.value.trim() })}
              />
              <Input
                label="Where the app serves its files"
                type="url"
                value={design.appUrl}
                hint="The mail's logo is a PNG there, over https."
                onChange={(e) => setDesign({ appUrl: e.target.value.trim().replace(/\/+$/, "") })}
              />
              <SliderField
                label="The logo's height in a mail"
                unit="px"
                value={design.mailLogoHeight}
                min={24}
                max={64}
                onChange={(mailLogoHeight) => setDesign({ mailLogoHeight })}
              />
            </Group>
          </div>

          {/* The preview */}
          <div className="min-w-0 space-y-3">
            {/* The screen across the top; the four ways to see it two by two below. */}
            <div className="grid gap-2 sm:grid-cols-2">
              <ToggleGroup<Screen>
                className="sm:col-span-2"
                aria-label="Screen"
                size="sm"
                value={screen}
                onChange={setScreen}
                options={[
                  { value: "app", label: "App" },
                  { value: "sign-in", label: "Sign-in" },
                  { value: "mail", label: "Mail" },
                ]}
              />
              {screen !== "mail" ? (
                <>
                  <ToggleGroup<ThemeMode>
                    aria-label="Theme"
                    size="sm"
                    value={mode}
                    onChange={setMode}
                    options={[
                      { value: "light", label: "Light" },
                      { value: "dark", label: "Dark" },
                    ]}
                  />
                  <ToggleGroup<"standard" | "more">
                    aria-label="Contrast"
                    size="sm"
                    value={contrast}
                    onChange={setContrast}
                    options={[
                      { value: "standard", label: "Standard" },
                      { value: "more", label: "More contrast" },
                    ]}
                  />
                  <ToggleGroup<TextSize>
                    aria-label="Text size"
                    size="sm"
                    value={textSize}
                    onChange={setTextSize}
                    options={[
                      { value: "normal", label: "Normal" },
                      { value: "large", label: "Large" },
                      { value: "xlarge", label: "Extra large" },
                    ]}
                  />
                  <ToggleGroup<Device>
                    aria-label="Screen width"
                    size="sm"
                    value={device}
                    onChange={(next) => (setDevice(next), writeStored(`${DESIGN_KEY}-device`, next))}
                    options={(Object.keys(DEVICES) as Device[]).map((key) => ({
                      value: key,
                      label: DEVICES[key].label,
                    }))}
                  />
                </>
              ) : (
                mailLocales.length > 1 && (
                  <ToggleGroup
                    aria-label="Language of the mail"
                    size="sm"
                    value={mailLocale}
                    onChange={setMailLocale}
                    options={mailLocales.map((l) => ({ value: l, label: l }))}
                  />
                )
              )}
            </div>
            {screen === "mail" ? (
              mail ? (
                <div className="max-w-[602px]">
                  <MailFrame mail={mail} height={560} />
                </div>
              ) : (
                <p className="text-sm text-muted">This server-kit release carries no sample mail to lay out.</p>
              )
            ) : (
              <div ref={fitRef} className="min-w-0">
                <div
                  className="overflow-hidden rounded-surface border border-strong bg-page shadow-raised"
                  style={{ width: width * scale, height: FRAME_HEIGHT * scale }}
                >
                  <iframe
                    ref={frameRef}
                    title={`${design.name}, a sample app under the design`}
                    src={frameUrl()}
                    width={width}
                    height={FRAME_HEIGHT}
                    className="block origin-top-left border-0"
                    style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}
                  />
                </div>
              </div>
            )}
            <Note>
              The sample is the kit&apos;s own components under the design, in a frame of its own: menus, dialogs and
              toasts open inside it. A mail client shows only the reader&apos;s fonts, so the mail falls back to its
              second font here unless the family is installed.
            </Note>
          </div>
        </div>
      </Example>

      <Example label="Checks" hint="measured in both themes, at Standard and More contrast">
        <p className="mb-3 text-sm text-secondary" role="status">
          {failing === 0
            ? "The design passes every check."
            : `${failing} ${failing === 1 ? "check fails" : "checks fail"}.`}
        </p>
        <CheckList checks={checks} />
      </Example>

      <Example label="The files it takes" hint="paste them into the app; the guide is docs/corporate-design.md">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={copyLink}>
            <Link2 aria-hidden /> Copy a link to this design
          </Button>
          <span className="text-xs text-muted" role="status">
            {linkCopied ? "Copied. The link carries no logo and no font file." : ""}
          </span>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <ExportBlock title="The colours" file="palette-store.ts" text={paletteStoreTs(design)} type="text/plain" />
          <ExportBlock title="The stylesheet" file="app.css" text={appCss(design)} type="text/css" />
          <ExportBlock title="The mail" file="mail_brand.py" text={mailBrandPy(design, logo)} type="text/plain" />
        </div>
        <div className="mt-3">
          <Note>
            The logo goes to the app as it is, and to the mail as a PNG at twice the size{" "}
            <code className="font-mono">mail_brand.py</code> names, served at{" "}
            <code className="font-mono">{design.appUrl}/mail-logo.png</code>.
            {design.fontFamily ? (
              <>
                {" "}
                The typeface is served by the app as{" "}
                <code className="font-mono">/fonts/{fontFileName(design.fontFamily)}</code>.
              </>
            ) : null}
          </Note>
        </div>
      </Example>
    </div>
  );
}
