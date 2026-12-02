import { useEffect, useState } from "react";
import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { compareVersions, releasesSince } from "../lib/changelog";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { DialogFrame, type DialogFrameProps } from "./dialog-frame";
import { ReleaseNotes, type ReleaseNotesLabels, type ReleaseNotesRelease } from "./release-notes";
import { DEFAULT_WHATS_NEW_LABELS } from "./whats-new-labels";

/**
 * "What changed since you were last here" (0.68, lifted from keksdose's
 * `features/changelog/whats-new.tsx`, feedback #171 and live #422).
 *
 * An app that updates itself — a service worker swaps the build in behind the person — makes
 * a release indistinguishable from nothing having happened, and a changelog page helps only
 * someone who already suspects there was one. So after an update the dialog lists every
 * release since the version this device last saw, once, on the kit's {@link ReleaseNotes}.
 *
 * keksdose's decisions, which it keeps:
 *
 * - **A first run shows nothing.** With no version seen, it records the current one and stays
 *   shut: a new person does not want forty releases.
 * - **The RANGE, not the newest entry** ({@link releasesSince}): releases are cut faster than
 *   a phone reloads.
 * - **A release with nothing to say is recorded silently** — a chore-only cut is not an
 *   empty dialog. So is an update while the notice is switched off, and dismissing records
 *   the version even then, so switching it back on starts from now, not from a backlog.
 * - **It also opens by hand** (`open`, live #422): from the version in a menu or a
 *   "Changelog" link. Then it lists what this device has not seen if anything, else the
 *   latest few, and "All releases" leads on to the full page.
 *
 * Controlled, and storage-free: the version seen and the switch are the app's to keep (a
 * device preference — a person who read the notes on a laptop has not seen them on the
 * phone), and so is fetching. {@link whatsNewNeedsReleases} says when the history is worth
 * a request: keksdose's dialog sits in the app shell, and the history is 62 KB that 99 % of
 * page loads never need.
 */

export { DEFAULT_WHATS_NEW_LABELS };

/** The words of {@link WhatsNewDialog} — the `whatsNew` namespace. */
export interface WhatsNewLabels {
  /** The heading, with the running version as the changelog writes it ("1.4.0"). */
  title: (version: string) => string;
  /** Under it, after an update: since which version the list runs. */
  since: (version: string) => string;
  /** Under it, opened by hand with nothing unseen. */
  latest: string;
  /** The switch that stops the dialog opening by itself. */
  dontShowAgain: string;
  /** The link to the full changelog page. */
  allReleases: string;
  close: string;
}

export interface WhatsNewDialogProps {
  /** The version running now. Nothing renders and nothing is recorded while it is unknown. */
  current: string | null | undefined;
  /**
   * The release history, in any order: `parseChangelog`'s releases, or the same shape from a
   * server. `undefined` while it loads; `null` when it could not be loaded — settled with
   * nothing to say, so an update is recorded rather than waited on for ever.
   */
  releases: readonly ReleaseNotesRelease[] | null | undefined;
  /** The version this device last showed the notice for; `null` on a first run. */
  lastSeen: string | null | undefined;
  /** Record `version` as seen: on a dismiss, and silently where nothing is shown. */
  onSeen: (version: string) => void;
  /** Whether it opens by itself after an update. Default true. */
  enabled?: boolean;
  /** With it, the "don't show this again" box at the start of the actions row. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Opened by hand (a click on the version, a "Changelog" link). */
  open?: boolean;
  /** Called with `false` when the dialog closes. */
  onOpenChange?: (open: boolean) => void;
  /** The full changelog page; with it, an "All releases" link that closes the dialog. */
  allReleasesHref?: string;
  /** How many releases it lists when opened by hand with nothing unseen. Default 3. */
  latest?: number;
  /** Default `xl`: the width a changelog page reads at, so a note stays on one line (live
   *  #422: at `lg` nearly every note wrapped on a desktop). A phone gets the sheet anyway. */
  size?: DialogFrameProps["size"];
  /** The release day as the app writes it; default the provider's `formatDate`. */
  formatDate?: (date: string) => string;
  labels?: LabelOverride<WhatsNewLabels>;
  /** The `releaseNotes` words for this dialog's releases — an app's changelog page's, so the
   *  two surfaces cannot describe one release differently. */
  releaseLabels?: LabelOverride<ReleaseNotesLabels>;
}

/** A release with something to show: a note in a section, or a hand-written body. */
function hasNotes(release: ReleaseNotesRelease): boolean {
  return release.sections.some((section) => section.items.length > 0) || Boolean(release.body?.trim());
}

const newestFirst = (a: ReleaseNotesRelease, b: ReleaseNotesRelease) => compareVersions(b.version, a.version);

/** Whether `current` is a newer version than `lastSeen` — an update since the last notice. */
function isBehind(current: string | null | undefined, lastSeen: string | null | undefined): boolean {
  return Boolean(current && lastSeen && compareVersions(current, lastSeen) > 0);
}

/**
 * Whether {@link WhatsNewDialog} needs the release history now: after an update, or opened by
 * hand. Hand it to the history request's `enabled`, so a session that is up to date never
 * fetches it — the version alone, which an app usually reads anyway, decides.
 */
export function whatsNewNeedsReleases({
  current,
  lastSeen,
  open = false,
}: {
  current: string | null | undefined;
  lastSeen: string | null | undefined;
  open?: boolean;
}): boolean {
  return open || isBehind(current, lastSeen);
}

/**
 * The releases since this device's last visit, after an update — or the latest few, opened by
 * hand — in a dialog of the kit's {@link ReleaseNotes} (see the module note).
 */
export function WhatsNewDialog({
  current,
  releases,
  lastSeen,
  onSeen,
  enabled = true,
  onEnabledChange,
  open = false,
  onOpenChange,
  allReleasesHref,
  latest = 3,
  size = "xl",
  formatDate,
  labels: labelsProp,
  releaseLabels,
}: WhatsNewDialogProps) {
  const labels = useKitLabels("whatsNew", DEFAULT_WHATS_NEW_LABELS, labelsProp);
  const behind = isBehind(current, lastSeen);
  // The history may arrive LATER than the version (keksdose fetches it only once it knows the
  // device is behind). Until it has, "behind, but nothing to say" describes every update, and
  // recording then moved the pointer on the first render: the dialog never opened.
  const settled = !behind || releases !== undefined;
  const unseen =
    behind && current && lastSeen
      ? releasesSince(releases ?? [], lastSeen, current)
          .filter(hasNotes)
          .sort(newestFirst)
      : [];
  // The version the dialog opened itself for. Ticking "don't show this again" inside it must
  // not snatch the notes away mid-read (keksdose's did: the switch closed it and recorded the
  // version at once); it stays until dismissed, and the switch governs the next update.
  const [shownFor, setShownFor] = useState<string | null>(null);
  const opensItself = behind && enabled && unseen.length > 0;
  if (opensItself && current && shownFor !== current) setShownFor(current);
  const show = behind && unseen.length > 0 && (opensItself || shownFor === current);

  // Every case that must NOT open the dialog but must move the pointer: a first run, the
  // notice switched off, an update with nothing to say. In an effect: it writes the app's
  // store, which other components read.
  useEffect(() => {
    if (!current || !settled) return;
    const off = !enabled && shownFor !== current;
    if (!lastSeen || (behind && (off || unseen.length === 0))) onSeen(current);
  }, [current, settled, lastSeen, behind, enabled, shownFor, unseen.length, onSeen]);

  if (!current || (!show && !open)) return null;
  // Opened by hand: the unseen ones if any, else the latest few that have notes.
  const listed = show
    ? unseen
    : unseen.length > 0
      ? unseen
      : (releases ?? [])
          .filter((release) => compareVersions(release.version, current) <= 0 && hasNotes(release))
          .sort(newestFirst)
          .slice(0, latest);
  // Opened before the notes have arrived: wait for them rather than draw an empty dialog.
  if (listed.length === 0 && releases === undefined) return null;

  const dismiss = () => {
    onSeen(current);
    onOpenChange?.(false);
  };
  return (
    <DialogFrame
      onClose={dismiss}
      size={size}
      title={labels.title(current)}
      description={unseen.length > 0 && lastSeen ? labels.since(lastSeen) : labels.latest}
      bodyClassName="space-y-4"
      data-slot="whats-new"
      actions={
        <>
          {onEnabledChange && (
            // At the start of the row, the buttons at its end.
            <Checkbox
              className="me-auto"
              checked={!enabled}
              onCheckedChange={(checked) => onEnabledChange(!checked)}
              label={<span className="text-xs text-muted">{labels.dontShowAgain}</span>}
            />
          )}
          {allReleasesHref && (
            <Button href={allReleasesHref} variant="ghost" onClick={dismiss}>
              {labels.allReleases}
            </Button>
          )}
          <Button onClick={dismiss}>{labels.close}</Button>
        </>
      }
    >
      {listed.map((release) => (
        <ReleaseNotes
          key={release.version}
          release={release}
          frame="plain"
          formatDate={formatDate}
          labels={releaseLabels}
        />
      ))}
    </DialogFrame>
  );
}
