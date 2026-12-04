# Adopting `@eifi1/ui-kit` 0.69

ui-kit 0.69 takes up the gaps keksdose found adopting 0.68 (Marcel, 2026-12-04: go). Each part is a general one: a
second app with a drop zone, a scan page or a language menu of its own wants the same. Rule (Marcel): a part comes
into the kit once a second app is likely to need it. Sections go by area; each says which app asked and what that
app changes.

## Must change (breaking)

Nothing is removed or renamed.

## Behaviour changes (no edit needed)

None in the parts below.

## New

### Attachments (keksdose)

- **`FileDropzone browse={false}`** — no Browse button: the body's own control is the way in. keksdose's receipt zone
  holds an `<AttachButton layout="sheet">` in `renderBody`, the pattern `attachDropzoneProps` documents, and with
  Browse beside it a desktop showed two buttons that open a file dialog. Honoured only together with `renderBody`;
  without it the prop is ignored, because the default body has no control of its own and Browse is its keyboard
  path (a development build says so on the console). The zone keeps everything else: the drop, the click anywhere
  on it, `busy`, `disabled`, `disabledReason` and the write lock, the inline error, the live regions, and multiple
  mode's "Remove all files". Two things follow from the body's control being the keyboard path: a development build
  warns once when the body has no focusable control after mount (a disabled one counts), and after `onClear` /
  `onRemove` the focus goes to the body's first enabled control, looked up once the removal has rendered, where it
  went to Browse. The body sits in a `display: contents` wrapper (`data-slot="file-dropzone-body"`) only with
  `browse={false}`, so a zone that keeps Browse lays out as before.
  - keksdose: `browse={false}` on the receipt zone whose `renderBody` holds the AttachButton. A test that clicked
    **Browse** there opens the AttachButton (or clicks the zone).
- **`AttachButton actions`** — a ref to **`AttachButtonActions`** (barrel, type only), whose `open(tile): boolean`
  does what a tap on that tile does. It answers `false` and opens nothing where the button does not offer the tile
  here (`attachTiles`' rule: no Photos on a desktop, where Files is the one dialog; no Camera where the device has
  none or `accept` takes no JPEG; no Screenshot without `onCaptureScreenshot`; a tile `sources` leaves out) or where
  it refuses (`disabled`, `pending`, a screenshot under way, locked by `disabledReason` or the write lock); `true`
  once it has asked. An open sheet closes first. It reads the render it is called after, so a lock that has just
  arrived refuses. Chosen over an `autoOpen` prop: a declarative one would open again on every remount (a route
  revisited, a list re-keyed), and when "once" is over is the app's to know, so the app keeps that rule.

  The limit to know: on arrival, without a tap, the browser lets a page ask for the camera (`getUserMedia`) but
  opens no file dialog, which needs a user activation. So `open("camera")` on mount brings up the viewfinder, while
  Photos, Files and the camera app — the viewfinder's fallback where it cannot stream (an insecure context, a denied
  permission) — open nothing then. A viewfinder that fails on arrival closes, and the reader taps the Camera tile
  again, which works; `open` has already answered `true` by then.

  ```tsx
  const actions = useRef<AttachButtonActions>(null);
  useEffect(() => {
    if (arrivedFromAnother) actions.current?.open("camera"); // once, by the page's own rule
  }, [arrivedFromAnother]);
  <AttachButton {...options} actions={actions} />;
  ```

  - keksdose: "Photograph another receipt" opens the scan page's viewfinder on arrival through `actions`, with its
    own once-only state (a navigation state or search param it clears after the call). A `false` answer (a desktop
    without a camera, the page locked) leaves the page as a plain arrival.

### Languages (keksdose)

- **`createAppLanguages({ …, optionLabels })`** — a code's own label in `languages.options`, the rows `LanguageMenu`,
  `LanguageSetting` and `AccountMenuLanguage` take: `optionLabels: { "de-CH": "Deutsch (Schweiz)" }`. keksdose's one
  German is Swiss Standard German, and its menus name the region so a reader from Germany or Austria is not
  surprised by "Strasse"; the kit's list says "Deutsch", so keksdose kept a `LANGUAGES` list of its own beside the
  kit's. Only the rows' labels change: the code, its flag, `resolve`, `tagOf` and every stored pick stay as they were,
  and a code left out keeps its native name. Typed by `offered` (`NoInfer`): a label for a code the app does not
  offer does not compile, rather than widening the codes. Without `optionLabels`, `options` is what it was.
  - keksdose: `shared/i18n/languages.ts` becomes the one call, and `LANGUAGES` goes:
    ```ts
    export const languages = createAppLanguages({
      offered: ["de-CH", "en", "fr", "it"],
      storageKey: "keksdose-lang",
      fallback: "de-CH",
      optionLabels: { "de-CH": "Deutsch (Schweiz)" },
    });
    ```
    `options={LANGUAGES}` (appearance card, landing header, register page) becomes `options={languages.options}`;
    the account menu, the budget share card and the reviewer scope map over `languages.options` (the same `code`,
    `label`, `country`); the admin page's `INVITATION_LANGUAGES` is `languages.offered`; the translations page's
    `languageLabel` finds its row in `languages.options`. One type moves: a row's `code` is `string` there
    (`LanguageOption`), where `LANGUAGES`' was `KitLanguageCode`; `languages.offered` is typed by the codes.
  - keksdose's flag script (`scripts/flag-sheets.ts`) reads `country:` out of `languages.ts` by regex. With the list
    gone it finds none, and its sheet's `atLeast: 2` stops the build, as it is meant to. The four flags are the kit's
    for those codes (`ch`, `gb`, `fr`, `it`, as `languages.options` says): name them in the script, where
    `flag-sheets.test.ts` already pins them.

<!-- Field layout: the field-layout sections of 0.69 go here, one ### per area, beside the ones above. -->

## Testing: the setup file imports the barrel late (keksdose)

Documentation only (ADOPTING.md, step 9). A vitest setup file's static imports run before a test file registers its
`vi.mock(...)` calls, and `@eifi1/ui-kit` imports recharts. keksdose's setup imported the barrel at the top to
preload the kit's catalogues for its four languages; that loaded the real recharts first, and
`cashflow-chart-width`'s `vi.mock("recharts")` (a fixed-width `ResponsiveContainer`) no longer reached the kit's
charts. It now preloads them in a `beforeAll` with the kit imported there: by then the test file's mocks are in, and
the import is the same, mocked module.

```ts
beforeAll(async () => {
  const [{ loadUiKitLabels }, { languages }] = await Promise.all([
    import("@eifi1/ui-kit"),
    import("@/shared/i18n/languages"),
  ]);
  await Promise.all(languages.offered.map((code) => loadUiKitLabels(code)));
});
```

A `vi.mock("@eifi1/ui-kit", …)` in the setup file is fine (its factory runs on the first import), and so are static
imports of `@eifi1/ui-kit/testing` and the `@eifi1/ui-kit/i18n/<code>` catalogues, which import no chart.

- keksdose: done (its `test/setup.ts`). Kurvenschmiede, Staunlabor, kastlan: check that no setup file imports
  `@eifi1/ui-kit` at the top, or that no test mocks recharts.

## Per app

- keksdose: the receipt zone's `browse={false}`; the scan page's `actions` for "Photograph another receipt";
  `optionLabels` in `createAppLanguages`, and its own `LANGUAGES` list and the flag script's regex go (above).
- Kurvenschmiede, Staunlabor, kastlan: nothing from the parts above.

Legal wording: none.
