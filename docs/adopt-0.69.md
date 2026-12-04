# Adopting `@eifi1/ui-kit` 0.69

ui-kit 0.69 takes up the gaps keksdose found adopting 0.68 (Marcel, 2026-12-04: go). Each part is a general one: a
second app with a drop zone, a scan page or a language menu of its own wants the same. Rule (Marcel): a part comes
into the kit once a second app is likely to need it. Sections go by area; each says which app asked and what that
app changes.

## Must change (breaking)

Nothing is removed or renamed.

## Behaviour changes (no edit needed)

- **A field without a hint keeps its own height in a row a neighbour makes taller (keksdose).** A field with no
  hint, error or counter is not wrapped, so its own box is the item of the caller's flex row or grid, and a row's
  default `stretch` made that box as tall as a neighbour with a hint under it. The parts that centre on the box — a
  select's chevron, a clear ×, a reveal toggle, a number field's calculator — then sat below the field's middle:
  keksdose's price filter showed "Ebene"'s chevron 9 px low at Normal, beside "Güte", whose hint kept it wrapped. Every
  field's outermost box now has a height of its own (`FIELD_BOX`, `relative h-fit`): FloatingField's, the unlabelled
  Select's and Input's, and the roots of DatePicker, MonthPicker, SearchField, Combobox, InlineEntityCombobox,
  EntityCombobox, MultiEntityCombobox, Autocomplete, CurrencySelect and MultiSelect. The box stands at the top of
  the row, as a wrapped field's box always did; the field itself does not move, since it sat at the top of its
  stretched box. A row that aligns its items (`items-end`, `items-center`) places it as before, and a caller's own
  `h-*` on the field still wins. At Large, 0.68.2's `content-start` already kept label and field together; now the box
  is not stretched in the first place.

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
  again, which works; `open` has already answered `true` by then. "No camera" is `useHasCamera`'s answer, which
  comes a moment after the first button on a page mounts; before it, Camera is offered. So on a page that has not
  heard yet, `open("camera")` in a mount effect answers `true` on a device without a camera too, and the viewfinder
  finds none and closes. On a page reached from one that had the button the answer is kept, and it answers `false`.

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
- **`AttachButton` mounts its Photos input only where Photos is a tile**, and each hidden input says which it is:
  **`data-attach-input="photos" | "files" | "camera"`**. On a desktop (Files is the one dialog, and jsdom is a
  desktop) there is no gallery input any more, so a test that took the inputs by position finds another one there:
  Kurvenschmiede's `top-bar.test.tsx` took the second as Files (Photos, Files, Camera until 0.68.2) and got the
  camera app's, whose `image/*` refused its text file. Take an input by its marker instead:
  `container.querySelector('input[data-attach-input="files"]')`.
  - Kurvenschmiede: `top-bar.test.tsx` "files a report after its file is uploaded". keksdose, Staunlabor: grep the
    tests for `input[type="file"]` taken by index or destructuring.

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
    for those codes: **`languageFlagCountries(codes)`** (new in `@eifi1/ui-kit/vite`) names them from the table
    `KIT_LANGUAGES` reads (`["de-CH", "en", "fr", "it"]` → `["ch", "fr", "gb", "it"]`; an unknown code throws). The
    script cannot import `languages.ts` (it imports the barrel), so keep the four codes in a module both import — a
    `languages.codes.ts` with the `offered` tuple — and the flags have one source again.

### Fields (Kurvenschmiede, keksdose)

- **`BesideField`** — a box for a control that stands beside labelled fields in a row (a Checkbox, a Switch, a
  Button), level with their frames: a field's frame tall at every text size (`FIELD_FRAME_HEIGHT`: 2.5rem + 2px, the
  frame with its label strip at Normal; 2.25rem + 2px from Large on, where the label stands above), its content
  centred. Give the row `items-end`, and the frames and the box share a bottom edge, so the control sits on the
  frames' middle whether the labels stand in the frames or above them, and however many lines a neighbour's label
  wraps to. Kurvenschmiede's recipe from 0.68.2, now in the kit, with the reason it is a box around the control and not
  classes on it: a checkbox whose words wrap (a phone at Extra large) keeps its tick on their first line, where
  `items-center` on the Checkbox would put it between the lines. A field with a hint or a message UNDER its frame does
  not belong in such a row: `items-end` would line the box up with that text. Move the hint into the label line (a
  `FieldHint` "?"), or keep that field out of the row.
  ```tsx
  <div className="grid items-end gap-3 sm:grid-cols-3">
    <Input label="Ramp list above (%)" … />
    <Input label="Repeats" … />
    <BesideField>
      <Checkbox label="Back to the start at the end" … />
    </BesideField>
  </div>
  ```
  - Kurvenschmiede: `CHECKBOX_BESIDE_A_FIELD` in the shortcut dialog (on its 0.68.2 branch) becomes `<BesideField>`.
- **`FIELD_BOX`** — the class behind the behaviour change above, public for a control composed from `FieldChevron`
  and the field constants: use it in place of a bare `relative` on the box the chevron or a clear × is positioned
  against, when that box is what the row lays out. No app does this today. With it, **`LABEL_ABOVE_BOX`** is public
  too, the Large grid such a box takes while its label stands above the field (`FLOATING_LABEL_STATIC`,
  `FieldLabel`): without it a composed select's chevron centred on label and field together at Large, 11 px low in
  the showcase's own specimen.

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

- keksdose: nothing to do; its `test/setup.ts` already imports the kit in a `beforeAll`. Kurvenschmiede, Staunlabor,
  kastlan: check that no setup file imports `@eifi1/ui-kit` at the top, or that no test mocks recharts.

## Per app

- keksdose: the receipt zone's `browse={false}`; the scan page's `actions` for "Photograph another receipt";
  `optionLabels` in `createAppLanguages`, and its own `LANGUAGES` list and the flag script's regex go (above).
- Kurvenschmiede: `BesideField` for its checkbox box in the shortcut dialog (above). Nothing else.
- Staunlabor, kastlan: nothing to change. Every app gets the fields' own height (Behaviour changes); a before/after
  sweep of each app at Normal and Large shows where a chevron or a × moves onto its field's middle.

Legal wording: none.

## 0.69.1

`stubResizeObserver().resize(target, size)` (`@eifi1/ui-kit/testing`) also gives `target` that size as its
`clientWidth` / `clientHeight` and `offsetWidth` / `offsetHeight` before the observers are called, and `restore()`
takes the four back. From recharts 3.11 on, `ResponsiveContainer` takes a `ResizeObserver` callback only as a cue
and measures the element itself (`clientWidth` / `clientHeight` less padding); the entry's `contentRect` is not read.
jsdom lays nothing out, so a chart a test sized with `resize` stayed 0×0 and drew nothing: keksdose's report, 257
"width(0) and height(0)" warnings and three tests that found no bar to press. A component that measures itself
inside its callback now reads the size the test gave, as it would in a browser. The size stands in for jsdom's 0
only: an element that answers a size of its own (a test that lays out with getters on `HTMLElement.prototype`, as the
kit's DataTable fit tests do, or a value the test set on it) keeps that answer. Recharts before 3.11 read the entry
and is unaffected. Legal wording: none.

What an app's tests may see when recharts moves to 3.11 (keksdose is on 3.11.3; Kurvenschmiede and Staunlabor are on
3.10.1 until their next Dependabot round):

- A chart under `stubJsdomGaps`' passive `ResizeObserver` draws nothing at 3.10 and at 3.11 alike, with the same one
  warning. Nothing changes there.
- A chart a test sizes with `stubResizeObserver().resize(...)` draws again with 0.69.1; at 0.69.0 with recharts 3.11
  it stayed empty.
- A test with its own `ResizeObserver` stub that reports a `contentRect` gets 0×0 charts at 3.11. Size the element
  itself: `resize` from `@eifi1/ui-kit/testing`, or getters for `clientWidth` / `clientHeight` on
  `.recharts-responsive-container`, as keksdose's `test/setup.ts` does (4402bd824).

Per app: no app calls `stubResizeObserver` today. keksdose can keep its setup getters, or size the charts its tests
press with `resize` instead. Kurvenschmiede, Staunlabor, kastlan: nothing to change.

## 0.69.2

`RestartButton` takes `onRunningChange`: pass Run/Pause's setter (`onRunningChange={setRunning}`) and a press resets
(`onClick`) and then runs the animation, from pause too. Marcel's call on Staunlabor's Brownian motion page, where
"Neu starten" from pause only reset: a button that says start always starts. Left out, the clock stays as it is, as
before; that is for a page whose restart is something else, named through `labels` ("Wieder hochheben", "Zurück in den
Trichter"), which the reader then runs. Nothing breaks. Legal wording: none.

Per app:

- Staunlabor: the 19 pages that call `setRunning(true)` after the reset can pass `onRunningChange={setRunning}`
  instead; the pages with their own words for the reset leave it out.
- Kurvenschmiede, keksdose, kastlan: no `RestartButton` (Kurvenschmiede's chain animation and corner motion have
  Run/Pause only); nothing to change.
