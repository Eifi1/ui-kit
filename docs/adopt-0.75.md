# Adopting `@eifi1/ui-kit` 0.75

## 0.75.0

A new entry, `@eifi1/ui-kit/code`: source code to read, asked for by an app that shows the Python behind its
figures, a calculation's source per version (Marcel, 2026-12-19). Nothing is removed or renamed. Legal wording:
none.

**Must change:** nothing — unless an app writes a whole `UiKitLabels` catalogue of its own (not one of the seven
the kit ships): `code` (`region`, `highlighted`, `removed`, `added`, `summary`, `noChanges`, `showUnchanged`) is
a new namespace, and tsc names it. A partial `labels` override needs nothing.

New (opt-in), from `@eifi1/ui-kit/code` only — the main barrel does not re-export it, so a page that shows no
code loads none of it, and it needs no package the barrel does not:

- **`CodeBlock`**: `code` and `language` (`"python"` colours keywords, strings, comments, numbers, decorators and
  the names a `def` or `class` defines; `"text"`, the default, is one colour).
  - Line numbers down the left edge stay while a long line scrolls sideways (`lineNumbers`, default on;
    `startLine` for an excerpt). The code never wraps.
  - `title` over the code ("kennwerte.py"), beside a Copy button that copies `code` whole (`copy`, default on).
  - `highlight={[41, 67]}` (or one line) tints those lines and draws a bar at their edge, so they are found
    without their colour; a screen reader hears "Lines 41 to 67 highlighted" before the code. The first one is
    scrolled into view when the block opens and whenever the range changes (`scrollToHighlight`, default on):
    a link "How it is computed" that opens the page with the function's range lands on it. Keep each
    function's line range beside its source, as the app stores the source per version.
  - `maxHeight` ("32rem") scrolls the code inside the block instead of growing the page.
  - The code stays text: a selection copies it with its empty lines and without the line numbers.
- **`CodeDiff`**: `before`, `after`, `language`, `title`, in one column (Marcel: "Eine Spalte"), as `git diff`
  reads. Each removed line is marked − and tinted, the added lines that replace it follow it, marked +; each
  carries its number in the old and the new version. Over it, the count ("2 lines removed, 3 added"). Unchanged
  runs beyond `context` lines (default 3) of a change are folded behind a button that says how many lines it
  holds; opening one moves the focus to its first line. Two equal versions say so ("No changes: both versions
  are the same.") over the file folded whole. A screen reader hears "removed:" or "added:" before a changed line.
- `tokenizePython(source)` and `diffLines(before, after)` / `foldUnchanged(lines, context)` are exported for an
  app that wants the colours or the comparison on their own. The lexer is the kit's own, small and without a
  dependency (Marcel: no Lezer, no Shiki): it colours what a reader scans for and never changes the text.

The colours are the kit's text roles and categorical hues on the block's ground (`surface`), measured at 4.5:1 or
more in light and dark, with and without More contrast, also under a highlight (`info-soft`) and in a removed or
added line (`danger-soft`, `success-soft`).

```tsx
import { CodeBlock, CodeDiff } from "@eifi1/ui-kit/code";

<CodeBlock code={file.source} language="python" title={file.name} highlight={figure.lines} />
<CodeDiff before={older.source} after={newer.source} language="python" title={`${file.name}, ${older.version} → ${newer.version}`} />
```

**In an app's tests:** the words come from the kit's catalogue, as every part's do. A test that reads them ("Zeilen
4 bis 6 hervorgehoben", "Kopieren", "2 Zeilen entfernt, 3 neu") renders inside a `UiKitProvider` with the app's
labels, as the app loads them (`loadUiKitLabels`); a provider without `labels` speaks English ("Lines 4 to 6
highlighted"). The app that asked for the part found its test helper's provider without them.

The showcase has both on its Code page, in the Charts group beside the formulas.

## 0.75.1

Two of Marcel's notes on `ProcessSteps`, from a phone (406 px) in the app that shows a receipt's path. Nothing is
removed or renamed. Legal wording: none.

- **`orientation="auto"` measures the names.** The steps stand side by side while every column, all equally wide,
  holds the longest word of any step's name and time whole, and at least 4rem for its mark and a stretch of line;
  the words are measured in the page's font, again when the fonts have loaded and when a name changes. The
  fixed 6rem a step stacked four short names ("Hochgeladen", 83 px) in the phone's 374 px, which they fit at
  89 px a column: they now stand side by side. Nine steps with "Vereinheitlicht" (90.4 px) turn at 867 px at
  Normal (864 before) and 1086 px at Large (1080): no change on a page that had room.
- **`variant="dots"` keeps one row, evenly spaced.** Beside a title in a list row the dots keep their size and
  the title truncates; only where the room itself is narrower than the dots does each dot get smaller, to
  6 px, all alike. In 0.74 and 0.75.0 they could wrap, and a list row squeezed four of them into three and one.

**Must change:** nothing. **Check:** a `ProcessSteps` with short names in a narrow box (a phone) may now stand side
by side where it stacked; one that should stack whatever its names keeps `orientation="vertical"`.

**Restart the Vite dev server after the bump** (`vite --force` if a change still does not show). A server left
running serves the kit it pre-bundled before the install: the app that checked 0.75.1 first saw 0.75.0's dots
(`size-2.5`, `flex-wrap`) until it restarted.

## 0.75.2

A `DataTable` phone card's label stands on the first line of its value. Label and value sat side by side, each
centred in its row: a value of two lines (a path's dots, then a sentence) had its label between the two lines.
They now share their first baseline; beside a chip or a one-line value the label stands where it stood. Found by
the app that collects test-rig data, on its file list at 390 px. Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing.
