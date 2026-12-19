import { DEFAULT_UI_KIT_LABELS } from "../defaults";
import { formatFileSize } from "../kit-labels";
import type { UiKitLabels } from "../kit-labels";

/**
 * The kit's English words with every count and file size formatted for
 * `numberLocale` — `uiKitLabelsEn("en-CH")` reads "12’345 rows", where the defaults
 * print "12345". For `<UiKitProvider labels={uiKitLabelsEn("en-CH")}>`.
 *
 * A factory and not a constant on purpose: {@link DEFAULT_UI_KIT_LABELS} prints counts
 * raw and has since 0.1, so an app that passes nothing must keep seeing exactly that.
 * Formatting is something an app asks for, by calling this.
 *
 * Derived rather than copied: every word is the default's own, spread in, and only the
 * labels that print a number are restated — with the same wording and the same
 * singular/plural split — so a key added to the defaults is here the moment it lands.
 * A new label that prints a count must be restated by hand; the catalogue parity test
 * in `__tests__/locales.test.ts` fails until it is (round 0.34 DOC-6: eleven were not).
 * Row and line numbers (`lineItems.row`, `measuredGrid.cell`) are positions, not
 * counts, and stay as the defaults print them, as in the other catalogues.
 */
export function uiKitLabelsEn(numberLocale = "en-US"): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  const d = DEFAULT_UI_KIT_LABELS;
  // As `inDays` in src/billing/billing-labels.ts: 0 (or less) is today, 1 tomorrow.
  const inDays = (days: number) => (days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${n(days)} days`);

  return {
    ...d,
    feedbackAttachment: {
      ...d.feedbackAttachment,
      attachmentLimit: (max) =>
        max === 1
          ? "Up to 1 attachment — remove it to add another."
          : `Up to ${n(max)} attachments — remove one to add another.`,
    },
    feedbackToast: {
      ...d.feedbackToast,
      attachmentTooMany: (count) =>
        count === 1
          ? "Only 1 attachment fits — the rest were left out."
          : `Only ${n(count)} attachments fit — the rest were left out.`,
    },
    feedbackPage: {
      ...d.feedbackPage,
      // `userFallback`'s number is an id, not a count: it stays as the default prints it.
      reworkChip: (count) => (count === 1 ? "Rework" : `Rework ×${n(count)}`),
      // 0.57: the bulk bar's four counts.
      bulkChanged: (count, value) =>
        count === 1 ? `Set 1 report to “${value}”` : `Set ${n(count)} reports to “${value}”`,
      bulkFailed: (count) =>
        count === 1
          ? "1 report could not be changed and stays selected."
          : `${n(count)} reports could not be changed and stay selected.`,
      bulkRestored: (count) =>
        count === 1 ? "1 report is back as it was" : `${n(count)} reports are back as they were`,
      focusIds: (count) => (count === 1 ? "Only this report" : `Only these ${n(count)} reports`),
      bulkRestoreFailed: (count) =>
        count === 1 ? "1 report could not be put back." : `${n(count)} reports could not be put back.`,
    },
    // 0.38.0: the public list's two counts.
    feedbackPublic: {
      ...d.feedbackPublic,
      total: (count) => (count === 1 ? "1 report" : `${n(count)} reports`),
      comments: (count) => (count === 1 ? "1 comment" : `${n(count)} comments`),
      votes: (count) => (count === 1 ? "1 vote" : `${n(count)} votes`),
      page: (page) => `Page ${n(page)}`,
    },
    measuredGrid: {
      ...d.measuredGrid,
      points: (count) => (count === 1 ? "1 point" : `${n(count)} points`),
      problems: (count) => (count === 1 ? "1 cell is not a number" : `${n(count)} cells are not numbers`),
    },
    dataTable: {
      ...d.dataTable,
      filterResults: (shown, total) => `${n(shown)} of ${n(total)} rows`,
      pageChanged: (page, totalPages) => `Page ${n(page)} of ${n(totalPages)}`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Columns (${n(visible)}/${n(total)})`,
      keyFilter: (count) => (count === 1 ? "Only this row" : `Only these ${n(count)} rows`),
    },
    calendarHeatmap: {
      ...d.calendarHeatmap,
      truncated: (count) =>
        `Showing the most recent days; ${n(count)} earlier ${count === 1 ? "day is" : "days are"} not shown.`,
    },
    combobox: {
      ...d.combobox,
      selectedCount: (count) => `${n(count)} selected`,
      resultCount: (count) => (count === 1 ? "1 result" : `${n(count)} results`),
      minChars: (count) => (count === 1 ? "Type at least 1 character" : `Type at least ${n(count)} characters`),
    },
    multiSelect: {
      ...d.multiSelect,
      selectedCount: (count) => n(count),
    },
    chipInput: {
      ...d.chipInput,
      atLimit: (max) => `Limit of ${n(max)} reached`,
    },
    list: {
      ...d.list,
      showAll: (count) => `Show all (${n(count)})`,
    },
    iconPicker: {
      ...d.iconPicker,
      resultCount: (count) => (count === 1 ? "1 icon" : `${n(count)} icons`),
    },
    bulkActionBar: {
      ...d.bulkActionBar,
      selected: (count) => `${n(count)} selected`,
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3.4 MB").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      ...d.filePicker,
      rejectedCount: (name, maxFiles) =>
        `“${name}” was not added: at most ${n(maxFiles)} ${maxFiles === 1 ? "file" : "files"}`,
      rejectedMany: (count) => `${n(count)} files were not added`,
      rejectedPick: (count) => (count === 1 ? "The file was not added" : `None of the ${n(count)} files were added`),
      selected: (count, firstName) => (count === 1 ? `“${firstName}” selected` : `${n(count)} files selected`),
    },
    // 0.55: the viewfinder's two counts.
    camera: {
      ...d.camera,
      taken: (count) => (count === 1 ? "1 photo taken." : `${n(count)} photos taken.`),
      done: (count) => (count === 1 ? "Use 1 photo" : `Use ${n(count)} photos`),
    },
    wizard: {
      ...d.wizard,
      step: (current, total) => `Step ${n(current)} of ${n(total)}`,
    },
    tour: {
      ...d.tour,
      step: (current, total) => `${n(current)} / ${n(total)}`,
    },
    passwordStrength: {
      ...d.passwordStrength,
      ruleLength: (minLength) => `At least ${n(minLength)} characters`,
      tooLong: (maxBytes) => `At most ${n(maxBytes)} characters (accents and emoji count for more than one).`,
    },
    floatingPanel: {
      ...d.floatingPanel,
      badge: (count) => `${n(count)} new`,
    },
    imageGrid: {
      ...d.imageGrid,
      item: (index, count) => `Image ${n(index)} of ${n(count)}`,
    },
    lightbox: {
      ...d.lightbox,
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `Image ${n(index)} of ${n(count)}`,
    },
    zoomableImage: {
      ...d.zoomableImage,
      level: (percent) => `Zoom ${n(percent)}%`,
    },
    translationReview: {
      ...d.translationReview,
      filterCount: (label, count) => `${label} · ${n(count)}`,
      placeholdersOnly: (count) => `Only placeholder problems (${n(count)})`,
      progress: (approved, total) => `${n(approved)} of ${n(total)} approved`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      exportCorrections: (count) => `Export corrections (${n(count)})`,
      approvedToast: (count) => (count === 1 ? "String approved" : `${n(count)} strings approved`),
      clearedToast: (count) => (count === 1 ? "String marked unreviewed" : `${n(count)} strings marked unreviewed`),
      groupCount: (unreviewed, total) => `${n(unreviewed)} unreviewed / ${n(total)}`,
      approveGroup: (count) => `Approve unreviewed (${n(count)})`,
      confirmGroup: (count, group) =>
        count === 1
          ? `Approve the unreviewed string in ${group}?`
          : `Approve all ${n(count)} unreviewed strings in ${group}, including those not on screen?`,
    },
    characterCount: {
      ...d.characterCount,
      count: (used, max) => `${n(used)} of ${n(max)} characters`,
      remaining: (left) => (left === 1 ? "1 character left" : `${n(left)} characters left`),
    },
    ibanInput: {
      ...d.ibanInput,
      length: (actual, expected) =>
        `An IBAN from this country has ${n(expected)} characters — this one has ${n(actual)}.`,
    },
    columnMapper: {
      ...d.columnMapper,
      summary: (columns, rows) =>
        `${n(columns)} ${columns === 1 ? "column" : "columns"}, ${n(rows)} ${rows === 1 ? "row" : "rows"}`,
      unreadCount: (count) => (count === 1 ? "1 line could not be read" : `${n(count)} lines could not be read`),
      unreadMore: (count) => `…and ${n(count)} more`,
      previewOf: (shown, total) =>
        shown === 1 ? `The first of ${n(total)} rows` : `The first ${n(shown)} of ${n(total)} rows`,
    },
    signIn: {
      ...d.signIn,
      recoveryCodeHint: (length) => `${n(length)} letters and digits. Dashes and spaces don’t matter.`,
    },
    verifyEmail: {
      ...d.verifyEmail,
      resendIn: (seconds) => `Send again in ${n(seconds)} s`,
    },
    deleteAccount: {
      ...d.deleteAccount,
      afterDays: (days) =>
        days === 1
          ? "Your account is deactivated at once and erased for good 1 day later."
          : `Your account is deactivated at once and erased for good ${n(days)} days later.`,
      handOver: (count) =>
        count === 1
          ? "1 item others can see will pass to an administrator."
          : `${n(count)} items others can see will pass to an administrator.`,
    },
    notifications: {
      ...d.notifications,
      testSent: (count) => (count === 1 ? "Test sent to 1 device" : `Test sent to ${n(count)} devices`),
      failures: (count) => (count === 1 ? "1 failed delivery in a row" : `${n(count)} failed deliveries in a row`),
      bellUnread: (count) => `${n(count)} unread`,
    },
    settings: {
      ...d.settings,
      matchCount: (count) => (count === 1 ? "1 match" : `${n(count)} matches`),
    },
    // 0.42.0: the admin area's two counts (docs/admin-harmonization.md §3.1).
    adminArea: {
      ...d.adminArea,
      waiting: (count) => `${n(count)} waiting`,
      waitingLabel: (label, count) => `${label}, ${n(count)} waiting`,
      tiles: { ...d.adminArea.tiles, usersNew: (count) => `${n(count)} new in 7 days` },
    },
    // 0.43.0: the tours page's counts (docs/tours-harmonization.md §3).
    tourCatalogue: {
      ...d.tourCatalogue,
      groupAll: (count) => `All topics (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateAll: (count) => `All (${n(count)})`,
      stateTodo: (count) => `Not taken (${n(count)})`,
      stateDone: (count) => `Completed (${n(count)})`,
      showing: (shown, total) => `Showing ${n(shown)} of ${n(total)} tours`,
      points: (count) => `+${n(count)} pts`,
      steps: (count) => (count === 1 ? "1 step" : `${n(count)} steps`),
      duration: (minutes) => `About ${n(minutes)} min`,
    },
    // 0.42.0: the top bar's three counts (docs/top-bar-harmonization.md §3.1).
    topBarParts: {
      ...d.topBarParts,
      sync: {
        ...d.topBarParts.sync,
        blocked: (count) =>
          count === 1
            ? "1 change cannot be sent from this device"
            : `${n(count)} changes cannot be sent from this device`,
        pending: (count) => (count === 1 ? "1 change waiting to sync" : `${n(count)} changes waiting to sync`),
        waitingShort: (count) => `${n(count)} waiting`,
      },
    },
    demo: {
      ...d.demo,
      rateLimited: (minutes) =>
        minutes
          ? `Too many demos from this network. Try again in ${n(minutes)} min.`
          : "Too many demos from this network. Try again later.",
      hoursLeft: (hours, minutes) => `Demo · ${n(hours)} h ${n(minutes)} min left`,
      minutesLeft: (minutes) => `Demo · ${n(minutes)} min left`,
    },
    billing: {
      ...d.billing,
      trialEnding: (days) =>
        `Your trial ends ${inDays(days)}. After that you can still view everything, but changes need a plan.`,
      grantEnding: (days) =>
        `Your free access ends ${inDays(days)}. After that you can still view everything, but changes need a plan.`,
      waitingChanges: (count) =>
        count === 1 ? "1 change waiting for a plan" : `${n(count)} changes waiting for a plan`,
    },
    signOutPending: {
      ...d.signOutPending,
      lost: (count) =>
        count === 1
          ? d.signOutPending.lost(1)
          : `${n(count)} changes are still waiting to sync. Logging out clears this device’s copy, and it is the only copy.`,
      kept: (count) =>
        count === 1
          ? d.signOutPending.kept(1)
          : `${n(count)} changes are still waiting to sync. They stay on this device for you and sync the next time you log in here.`,
    },
    // 0.55: the held-changes banner's sentence and its question (top-bar §2.6.1).
    heldChanges: {
      ...d.heldChanges,
      message: (count) =>
        count === 1
          ? d.heldChanges.message(1)
          : `${n(count)} changes cannot be sent from here. They stay on this device until they can be sent, or until you discard them.`,
      confirmTitle: (count) =>
        count === 1 ? d.heldChanges.confirmTitle(1) : `Discard ${n(count)} changes that cannot be sent from here?`,
    },
    // 0.58: a moved row's place and the row count, both formatted as every catalogue does.
    reorder: {
      ...d.reorder,
      moved: (position, total) => `Moved to position ${n(position)} of ${n(total)}`,
    },
    // 0.64: a team's deletion counts what goes with it.
    accountTeams: {
      ...d.accountTeams,
      countMembers: (count) => (count === 1 ? "1 member" : `${n(count)} members`),
      countGrants: (count) => (count === 1 ? "1 share" : `${n(count)} shares`),
      countInvitations: (count) => (count === 1 ? "1 invitation" : `${n(count)} invitations`),
    },
    // 0.67: how many more field errors a 422 had.
    apiFailure: {
      ...d.apiFailure,
      andMore: (message, count) => `${message} — and ${n(count)} more ${count === 1 ? "problem" : "problems"}`,
    },
    // 0.71: the getting-started checklist's progress.
    onboarding: {
      ...d.onboarding,
      progress: (done, total) => `${n(done)} of ${n(total)} done`,
    },
    // 0.74: the dots' summary of `ProcessSteps`.
    processSteps: {
      ...d.processSteps,
      summary: (done, total) => `${n(done)} of ${n(total)} done`,
    },
    code: {
      ...d.code,
      highlighted: (from, to) =>
        from === to ? `Line ${n(from)} highlighted` : `Lines ${n(from)} to ${n(to)} highlighted`,
      summary: (removed, added) => `${n(removed)} ${removed === 1 ? "line" : "lines"} removed, ${n(added)} added`,
      showUnchanged: (count) => `Show ${n(count)} unchanged ${count === 1 ? "line" : "lines"}`,
    },
  };
}
