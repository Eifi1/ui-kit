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

<!-- Field layout: the field-layout sections of 0.69 go here, one ### per area, beside the ones above. -->

## Per app

- keksdose: the receipt zone's `browse={false}` (above).
- Kurvenschmiede, Staunlabor, kastlan: nothing from the parts above.

Legal wording: none.
