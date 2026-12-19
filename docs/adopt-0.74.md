# Adopting `@eifi1/ui-kit` 0.74

## 0.74.0

Two new parts, both asked for by an app that collects test-rig measurements: `ProcessSteps`, the steps of a
process, only shown, each with a state of its own; and live updates over server-sent events behind a bearer token
(`useEventStream`, `LiveStatus`), which that app built and the kit took over before its first release (Marcel,
2026-12-19). Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing — unless an app writes a whole `UiKitLabels` catalogue of its own (not one of the seven
the kit ships): `processSteps` (`states`, `summary`, `stepState`, `separator`) and `liveStatus` (`live`,
`connecting`, `disconnected`) are new namespaces, and tsc names them. A partial `labels` override needs nothing.

New (opt-in):

- **`ProcessSteps`**: `steps` of `{ key, label, state, time?, detail? }`. `state` is one of `done`, `active`
  (`aria-current="step"`), `warning` (open, with a problem: a receipt nobody fetched), `halted` (the process
  stopped here: quarantine), `skipped` (never reached) and `pending` (still to come). One step can be done while
  an earlier one waits, which `WizardStepper` — a current step and nothing else — cannot show.
  - Each state has its own shape as well as its colour: a filled circle (done ✓, active), a ring (warning !), a
    square (halted !), a dotted ring (skipped), a dashed ring with a clock (pending). The colours are the role
    tokens `success`, `brand`, `warning` and the strong border, light and dark.
  - The line between two marks is solid up to the last step reached (`done`, `active`, `halted`) and dashed
    after it; a `warning` step has not been reached.
  - `time` and `detail` are the app's, formatted (`"13.12. 01:56:40"`, `"939 KB, checksum matches"`); the
    detail may wrap.
  - It is an `<ol>` (name it: `aria-label="Path of R1-T001_0001.dat"`), and each step is read as "Uploaded:
    done" from the kit's catalogue (`processSteps.states`, `stepState`), in the app's language.
  - `orientation`: `"auto"` (default) puts the steps side by side while each gets 6rem of the list's width
    (7.5rem in 0.74.0), and one under the other below that — measured, so a phone, a narrow column and Large
    text stack them instead of scrolling them or cutting their names. Nine steps stand side by side from
    864 px at Normal, 1080 px at Large.
    `"horizontal"` and `"vertical"` fix it.
  - `variant="dots"`, for a table cell: a 10px dot a step, the same shapes, no text; they wrap to a second row
    in a cell narrower than the row of dots. A screen reader hears one sentence, "7 of 9 done, Receipt
    collected: open with a problem" (`processSteps.summary`, then a `stepState` for each step that is active,
    has a warning or halted). Put the words a sighted reader needs beside the dots yourself ("Receipt not
    collected"), and centre the row (`<TableRow valign="middle">`).

```tsx
<ProcessSteps
  aria-label={`Path of ${file.name}`}
  steps={[
    { key: "uploaded", label: "Uploaded", state: "done", time: "13.12. 01:56:40", detail: "939 KB, checksum matches" },
    { key: "recognised", label: "Recognised", state: "halted", time: "01:57:51", detail: "No rule matches" },
    { key: "unified", label: "Unified", state: "skipped" },
    { key: "receipt", label: "Receipt collected", state: "warning", time: "open" },
    { key: "deleted", label: "Deleted locally", state: "pending", time: "later" },
  ]}
/>
```

The showcase has it on the Feedback & progress page: the full steps with an orientation switch, held at a step,
in a narrow column, and as dots in a table.

**Live updates** — for an app that asks every few seconds whether something changed, and would rather be told:

- **`useEventStream(url, options)`** keeps a `text/event-stream` open while `url` is set and returns
  `"connecting"`, `"live"` or `"disconnected"`. It reads with `fetch`, not `EventSource`, so it can send
  `headers: () => ({ Authorization: … })`, read again at every (re)connect. `onEvent` gets `{ event, data,
  lastEventId }`; `onEvent`, `onUnauthorized` and `headers` may change between renders without a reconnect.
  - Reconnects after every failure with a growing wait (1 s, doubling to 30 s, each between half and all of it;
    the server's `retry:` replaces the first), sends `Last-Event-ID`, and calls a stream dead after 45 s without
    a byte (`idleTimeoutMs`). Closes while the tab is hidden, and reconnects at once when it shows again or the
    network comes back (`pauseWhenHidden`, default `true`).
  - Stops on 401 or 403 (`onUnauthorized(status)`: sign out) and on 204. A 200 that is not `text/event-stream`
    (the app's `index.html` from a fallback route) is retried as a failure, never "live".
  - `connectEventStream(url, options, onState)` is the same without React; `SseParser` the parser alone.
- **`LiveStatus state={state}`**: a dot and a word — "Live" (success), "Connecting…" (neutral), "Not live"
  (warning) — as a `role="status"`. `className`, `title` and the rest go to its outer element.
- **The server** answers `Content-Type: text/event-stream`, sends an event on every connect (`ready`: what
  happened while the client was away was not sent to it), pings with a comment line (`: ping`) every ~15 s, and
  may resend after `Last-Event-ID`. On each event the app refetches what the page shows
  (`queryClient.invalidateQueries`), batched over a few hundred ms; while the stream is live its polling can
  slow down, and speed up again on "Not live".

```tsx
const state = useEventStream(signedIn ? "/api/changes" : null, {
  headers: () => ({ Authorization: `Bearer ${token()}` }),
  onEvent: refetchSoon,
  onUnauthorized: signOut,
});
<LiveStatus state={state} className="text-muted" />
```

The showcase has it on the Offline page, against a server simulated in the page: send a change, drop the
connection, expire the session.

## 0.74.1

`ProcessSteps` with `orientation="auto"` puts its steps side by side sooner: from 6rem a step, not 7.5rem.
Nine steps stand side by side from 864 px at Normal (1080 px before), 1080 px at Large (1350 px before). On a
1340 px laptop the card beside the sidebar has 972 px, and the nine steps of the app that asked for the part
stacked there into a list 748 px high that pushed the rest of the page below the screen; side by side the card
is 240 px high. Measured in the kit's font: the longest one-word name, "Vereinheitlicht", is 90 px at Normal
and 113 px at Large, so a 6rem column holds it whole. Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing.

**Check:** a `ProcessSteps` in a box between 864 and 1080 px (Normal) now stands side by side, where it was
stacked. A name of two words ("Receipt collected") may take two lines there, and a longer one-word name than
the above may hyphenate; an app that wants the old look keeps it with `orientation="vertical"` below a width
of its own.

## 0.74.2

A `ProcessSteps` step's time and detail hyphenate a long word, as its name already did: "Version 1.0.0, Frieda
Fachverantwortung" in a 6rem column read "Fachverantwortun" / "g" and now reads "Fachverantwor-" / "tung". The
browser hyphenates by the page's `lang` (`<html lang="de-CH">`); a word with no syllables (a key, a path) is
still cut where it must. Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing. An app whose `<html>` has no `lang` gets no hyphens, only the cut: set it.
