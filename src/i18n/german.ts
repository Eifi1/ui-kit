import { formatFileSize } from "./kit-labels";
import type { UiKitLabels } from "./kit-labels";

/**
 * The kit's German, formal ("Sie"), written in standard spelling with "ß" — the SOURCE
 * the public `de-CH` catalogue is derived from (via `swiss()`), not a catalogue itself.
 *
 * Internal on purpose: it lives outside `src/i18n/locales/` because every file there is
 * a public `@eifi1/ui-kit/i18n/<code>` subpath, and the kit ships ONE German — Swiss,
 * formal (0.18.0 removed `/i18n/de`, `/i18n/de-informal` and `/i18n/de-CH-informal`).
 * The text stays written with "ß" because `swiss()` respells at runtime, so a Swiss app
 * also gets an argument it passes in (a file name, a phrase to type) respelled; writing
 * "ss" here instead would change that behaviour for every function label.
 *
 * Counts and sizes are formatted with `numberLocale`'s digits; the words never change.
 */
export function germanLabels(numberLocale: string): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  // 0.30.0 — a throttled request (HTTP 429), as `englishRateLimited` in
  // src/auth/auth-errors-labels.ts: no wait → "einen Moment", under a minute → seconds, else
  // minutes rounded up. kastlan's reviewed "auth.throttled" is the sentence without one.
  const wait = (seconds: number) => (seconds < 60 ? `${n(Math.ceil(seconds))} s` : `${n(Math.ceil(seconds / 60))} min`);
  const rateLimited = (seconds?: number) =>
    !seconds || seconds <= 0
      ? "Zu viele Versuche. Bitte warten Sie einen Moment und versuchen Sie es dann noch einmal."
      : `Zu viele Versuche. Versuchen Sie es in ${wait(seconds)} erneut.`;
  // 0.32.0 — when a trial or a grant ends, as `inDays` in src/billing/billing-labels.ts:
  // 0 (or less) is today, 1 tomorrow.
  const inDays = (days: number) => (days <= 0 ? "heute" : days === 1 ? "morgen" : `in ${n(days)} Tagen`);

  return {
    feedbackAttachment: {
      attachmentAdd: "Anhang hinzufügen",
      attachmentCapture: "Screenshot aufnehmen",
      attachmentPaste:
        "…oder einen Screenshot direkt aus der Zwischenablage einfügen — so lässt sich ein Ausschnitt zeigen statt der ganzen Seite.",
      attachmentRemove: "Anhang entfernen",
      attachmentList: "Anhänge",
      attachmentScreenshot: "Screenshot",
      attachmentRemoveFile: (name) => `${name} entfernen`,
      attachmentLimit: (max) =>
        max === 1
          ? `Höchstens ${n(max)} Anhang – entfernen Sie ihn, um einen weiteren hinzuzufügen.`
          : `Höchstens ${n(max)} Anhänge – entfernen Sie einen, um einen weiteren hinzuzufügen.`,
      attachmentUploading: "Wird hochgeladen…",
      attachmentUploadFailed: (name) => `„${name}“ konnte nicht hochgeladen werden`,
    },
    feedbackDialog: {
      title: "Feedback senden",
      category: "Kategorie",
      subject: "Betreff",
      body: "Was ist passiert?",
      bodyOptional: "Was ist passiert? (optional)",
      attachment: "Anhang",
      // keksdose's "Strg+Enter zum Senden"; Apple's ⌘ as `form.submitShortcut` writes it.
      submitHint: (apple) => (apple ? "⌘ Enter zum Senden" : "Strg+Enter zum Senden"),
      cancel: "Abbrechen",
      save: "Senden",
      publicNotice: "Andere Personen sehen Titel und Text (nie Ihre Screenshots oder Dateien).",
    },
    feedbackThread: {
      thread: "Kommentare",
      empty: "Noch keine Kommentare",
      loading: "Kommentare werden geladen…",
      // The reader's own messages. "Ich" rather than "Sie": it reads the same whether
      // the app addresses its users with "Sie" or "du", so neither has to override it.
      you: "Ich",
      staff: "Team",
      attachments: "Anhänge",
    },
    feedbackComposer: {
      field: "Kommentar schreiben",
      placeholder: "Kommentar schreiben…",
      send: "Senden",
      // German keyboards label the key "Strg".
      sendHint: (modifier) => `${modifier === "Ctrl" ? "Strg" : modifier} + Enter zum Senden`,
      // "Umschalt", the German key label, as in the table's sort hint.
      sendHintEnter: "Enter zum Senden, Umschalt + Enter für neue Zeile",
    },
    // 0.27.0 — keksdose's de-CH wording is the canon (docs/feedback-harmonization.md §4),
    // written here with "ß" like the rest of this source; `swiss()` makes it "grösser".
    feedbackStatus: {
      OPEN: "Offen",
      READY: "Bereit zur Umsetzung",
      REWORK: "Nacharbeit angefordert",
      IN_PROGRESS: "In Bearbeitung",
      IN_EVALUATION: "Zur Prüfung",
      NEEDS_LIVE_TEST: "Live testen",
      POSTPONED: "Zurückgestellt",
      DONE: "Erledigt",
      WONT_DO: "Wird nicht umgesetzt",
    },
    feedbackCategory: {
      CRASH: "Absturz",
      BUG: "Fehler",
      IDEA: "Idee",
      QUESTION: "Frage",
      OTHER: "Sonstiges",
    },
    feedbackToast: {
      submitted: "Danke für Ihr Feedback!",
      submitFailed: "Feedback konnte nicht gesendet werden",
      attachmentUnsupported: "Nur Bilder, PDF- oder Textdateien sind erlaubt",
      attachmentTooLarge: "Datei ist größer als 10 MB",
      attachmentTooMany: (count) =>
        count === 1
          ? "Es passt nur 1 Anhang – die übrigen wurden weggelassen."
          : `Es passen nur ${n(count)} Anhänge – die übrigen wurden weggelassen.`,
      captureFailed: "Screenshot konnte nicht aufgenommen werden",
      updateFailed: "Änderung konnte nicht gespeichert werden.",
      statusChanged: (status, title) => `Auf „${status}“ gesetzt: ${title}`,
      statusUndo: "Rückgängig",
      statusRestored: (status, title) => `Zurück auf „${status}“: ${title}`,
      commentFailed: "Kommentar konnte nicht gesendet werden.",
      voteFailed: "Stimme konnte nicht gespeichert werden.",
      replyFailed: "Antwort konnte nicht gesendet werden.",
      legacyReworkAppend: "Diese Seite ist nicht mehr aktuell. Laden Sie sie neu und versuchen Sie es noch einmal.",
    },
    feedbackMenu: {
      trigger: "Feedback senden",
      myFeedback: "Mein Feedback",
      discussion: "Feedback-Diskussion",
      inbox: "Feedback-Eingang",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9: the public pages and the two feedback
    // notification types. "Rückmeldungen" and "Eine Person" are the contract's (§9.2, §9.5).
    feedbackPublic: {
      title: "Feedback-Diskussion",
      sort: "Sortieren",
      sortNewest: "Neueste",
      sortVotes: "Meistgewünscht",
      sortUpdated: "Zuletzt aktualisiert",
      search: "Titel durchsuchen",
      columnVotes: "Stimmen",
      total: (count) => (count === 1 ? "1 Meldung" : `${n(count)} Meldungen`),
      comments: (count) => (count === 1 ? "1 Kommentar" : `${n(count)} Kommentare`),
      votes: (count) => (count === 1 ? "1 Stimme" : `${n(count)} Stimmen`),
      anonymous: "Eine Person",
      filedBy: (name) => `Von ${name}`,
      body: "Beschreibung",
      conversation: "Antworten und Kommentare",
      loading: "Wird geladen…",
      empty: "Noch keine Meldungen",
      visibleToOthers: "Für andere sichtbar",
      visibleHint: "Andere Personen sehen Titel und Text, nie Ihre Screenshots oder Dateien.",
      visibleLocked: "Nur solange die Meldung noch offen ist.",
      page: (page) => `Seite ${n(page)}`,
      // 0.61: FeedbackPublicPage's read states and the toast for a link it cannot open; the
      // wording is keksdose's reviewed `common.load_failed` / `feedback_row_unavailable`.
      loadFailed: "Das konnte nicht geladen werden.",
      offlineHint: "Dafür ist eine Verbindung nötig. Es lädt, sobald Sie wieder online sind.",
      rowUnavailable: (id) =>
        `Meldung #${id} konnte nicht geöffnet werden. Möglicherweise wurde sie entfernt oder für andere ausgeblendet.`,
    },
    feedbackNotificationTypes: {
      answered: "Antworten auf Ihre Meldungen",
      answeredDescription: "Wenn eine Meldung, die Sie geschrieben oder kommentiert haben, eine Antwort erhält.",
      comment: "Kommentare zu Meldungen, denen Sie folgen",
      commentDescription: "Wenn jemand eine Meldung kommentiert, die Sie geschrieben oder kommentiert haben.",
      received: "Neue Rückmeldungen und Überarbeitungen",
      receivedDescription: "Wenn jemand eine Meldung erfasst oder eine zurückschickt.",
      adminGroup: "Admin",
    },
    feedbackContext: {
      user: "Nutzer",
      attachUrl: "Aktuelle Seiten-URL anhängen",
      diagnostics: "Mitgesendete Diagnose",
    },
    feedbackPage: {
      title: "Feedback-Eingang",
      myTitle: "Mein Feedback",
      columnId: "#",
      columnDate: "Datum",
      columnCategory: "Kategorie",
      columnSubject: "Betreff",
      columnUser: "Nutzer",
      columnEmail: "E-Mail",
      columnUrl: "URL",
      columnStatus: "Status",
      columnResolved: "Erledigt am",
      openPage: "Seite öffnen",
      empty: "Keine",
      deletedUser: "<gelöschter Nutzer>",
      // An id, not a count: printed as it is, like the "#" column.
      userFallback: (id) => `Nutzer #${id}`,
      environment: (environment) => String(environment ?? "").toUpperCase(),
      reworkChip: (count) => (count === 1 ? "Nacharbeit" : `Nacharbeit ×${n(count)}`),
      awaitingFilter: "Nur was auf Sie wartet",
      phoneActions: "Feedback-Aktionen",
      // 0.57 (keksdose dev #663): the inbox's bulk bar. "Meldung" as in `feedbackPublic.total`.
      bulkStatus: "Status setzen",
      bulkCategory: "Kategorie setzen",
      bulkVisibility: "Sichtbarkeit",
      bulkPublicOn: "Für andere sichtbar",
      bulkPublicOff: "Nicht für andere sichtbar",
      bulkChanged: (count, value) =>
        count === 1 ? `1 Meldung auf „${value}“ gesetzt` : `${n(count)} Meldungen auf „${value}“ gesetzt`,
      bulkFailed: (count) =>
        count === 1
          ? "1 Meldung konnte nicht geändert werden und bleibt ausgewählt."
          : `${n(count)} Meldungen konnten nicht geändert werden und bleiben ausgewählt.`,
      bulkRestored: (count) =>
        count === 1 ? "1 Meldung wiederhergestellt" : `${n(count)} Meldungen wiederhergestellt`,
      focusIds: (count) => (count === 1 ? "Nur diese Meldung" : `Nur diese ${n(count)} Meldungen`),
      bulkRestoreFailed: (count) =>
        count === 1
          ? "1 Meldung konnte nicht wiederhergestellt werden."
          : `${n(count)} Meldungen konnten nicht wiederhergestellt werden.`,
    },
    feedbackDetail: {
      subject: "Betreff",
      body: "Beschreibung",
      edit: "Bearbeiten",
      editDescription: "Beschreibung bearbeiten",
      save: "Speichern",
      cancel: "Abbrechen",
      url: "URL",
      copyUrl: "URL kopieren",
      diagnostics: "Diagnose",
      attachment: "Anhang",
      download: (name) => `${name} herunterladen`,
      downloadFailed: "Der Anhang konnte nicht heruntergeladen werden.",
      outcome: "Ergebnis",
      replies: "Antworten",
      resolvedAt: (date) => `Erledigt am: ${date}`,
      rework: "Nacharbeit",
      reworkTitle: "Zur Nacharbeit senden",
      reworkSend: "Nacharbeit senden",
      reworkPlaceholder: "Was muss noch angepasst werden? Neue Anforderungen oder Richtungswechsel.",
      reworkUploadFailed: "Die Datei konnte nicht hochgeladen werden. Die Nacharbeit wurde nicht gesendet.",
      status: "Status",
      note: "Notiz",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9.15: the vote, the comment thread, the replies.
    feedbackVote: {
      vote: "Will ich auch",
      own: "Ihr Bericht",
    },
    feedbackComments: {
      comments: "Kommentare",
      empty: "Noch keine Kommentare",
      hidden: "Von einem Admin ausgeblendet",
      hide: "Ausblenden",
      unhide: "Einblenden",
      delete: "Löschen",
      deleteTitle: "Diesen Kommentar löschen?",
      deleteBody: "Er wird für alle entfernt. Das kann nicht rückgängig gemacht werden.",
      field: "Kommentar schreiben",
      placeholder: "Kommentar schreiben…",
      send: "Kommentieren",
    },
    feedbackReplies: {
      replies: "Antworten",
      empty: "Noch keine Antwort",
      admin: "Admin",
      statusChanged: "Status geändert auf",
      field: "Antwort schreiben",
      placeholder: "Antwort schreiben…",
      reply: "Antworten",
      status: "Status mit der Antwort",
      noChange: "Keine Änderung",
      nudge: "Die meldende Person wurde nicht benachrichtigt. Schreiben Sie eine Antwort.",
    },
    accountSettings: {
      profile: {
        title: "Profil",
        email: "E-Mail",
        role: "Rolle",
        memberSince: "Mitglied seit",
        displayName: "Anzeigename",
        save: "Speichern",
        firstName: "Vorname",
        lastName: "Nachname",
        lastNameOptional: "Nachname (optional)", // 0.71: ProfileSetting lastNameRequired={false}.
        nameRequired: "Geben Sie Vor- und Nachnamen ein.",
        firstNameRequired: "Geben Sie einen Vornamen ein.", // 0.71: ProfileSetting lastNameRequired={false}.
      },
      password: {
        title: "Passwort ändern",
        current: "Aktuelles Passwort",
        next: "Neues Passwort",
        confirm: "Neues Passwort bestätigen",
        submit: "Passwort ändern",
        tooShort: "Das neue Passwort ist zu kurz.",
        mismatch: "Die Passwörter stimmen nicht überein.",
        wrongPassword: "Das Passwort ist falsch.",
      },
      twoFactor: {
        status: "Zwei-Faktor-Authentifizierung",
        enabledText: "Aktiv",
        disabledText: "Inaktiv",
        enable: "Zwei-Faktor-Authentifizierung einrichten",
        scanHint: "Diesen Code mit der Authenticator-App scannen und den angezeigten Code eingeben.",
        codeLabel: "Bestätigungscode",
        verify: "Bestätigen und aktivieren",
        disableSection: "Zwei-Faktor-Authentifizierung deaktivieren",
        password: "Aktuelles Passwort",
        disable: "Deaktivieren",
        qrAlt: "QR-Code für die Authenticator-App",
        secretHint: "Scannen nicht möglich? Stattdessen diesen Schlüssel in der App eingeben:",
        copySecret: "Schlüssel kopieren",
        // 0.31.0: the card's title; the state ("Aktiv") stands beside it.
        title: "Zwei-Faktor-Authentifizierung",
        // 0.64 (keksdose): a lost authenticator's way back, and the accounts section's words.
        replaceTitle: "Authenticator verloren?",
        replaceHint:
          "Geben Sie Ihr Kontopasswort ein, um einen neuen Authenticator einzurichten. Der bisherige funktioniert weiter, bis Sie den neuen Code bestätigen.",
        replace: "Authenticator ersetzen",
        setupReauth:
          "Die Zwei-Faktor-Authentifizierung ändert, wie Sie sich anmelden – darum braucht die Einrichtung zuerst Ihr Kontopasswort. Danach scannen Sie einen Code mit Ihrer Authenticator-App.",
        turnedOn: "Zwei-Faktor-Authentifizierung aktiviert.",
        turnedOff: "Zwei-Faktor-Authentifizierung deaktiviert.",
        // 0.64: the backup codes, shown once, and how many are left.
        backupTitle: "Backup-Codes",
        backupHint:
          "Jeder Code meldet Sie einmal anstelle des Codes aus der Authenticator-App an. Bewahren Sie sie sicher auf: Sie werden nur jetzt angezeigt.",
        backupLeft: (count) => (count === 1 ? "Noch 1 Backup-Code übrig." : `Noch ${count} Backup-Codes übrig.`),
        backupRenew: "Neue Backup-Codes erstellen",
        backupRenewHint: "Neue Codes ersetzen die bisherigen; diese funktionieren sofort nicht mehr.",
        backupCopy: "Codes kopieren",
        backupDownload: "Herunterladen",
        backupDone: "Ich habe sie gespeichert",
      },
      passkeys: {
        title: "Passkeys",
        description: "Mit Fingerabdruck, Gesichtserkennung oder Geräte-PIN statt Passwort anmelden.",
        descriptionAlongside:
          "Mit Fingerabdruck, Gesichtserkennung oder Geräte-PIN anmelden. Das Passwort funktioniert weiterhin.",
        empty: "Noch keine Passkeys",
        loading: "Passkeys werden geladen…",
        list: "Registrierte Passkeys",
        nameLabel: "Name (optional)",
        namePlaceholder: "z. B. Laptop, Handy",
        add: "Passkey hinzufügen",
        adding: "Warten auf das Gerät…",
        rename: "Umbenennen",
        renameItem: (name) => `${name} umbenennen`,
        renameField: (name) => `Neuer Name für ${name}`,
        save: "Speichern",
        cancel: "Abbrechen",
        delete: "Löschen",
        deleteItem: (name) => `${name} löschen`,
        deleteConfirm: (name) => `„${name}“ löschen? Eine Anmeldung damit ist dann nicht mehr möglich.`,
        confirmDelete: "Passkey löschen",
        created: (date) => `Hinzugefügt am ${date}`,
        lastUsed: (date) => `Zuletzt verwendet am ${date}`,
        neverUsed: "Noch nie verwendet",
      },
    },
    measuredGrid: {
      view: "Tabellenansicht",
      cellsView: "Zellen",
      textView: "Text",
      addRow: "Zeile hinzufügen",
      removeRow: (row) => `Zeile ${row} entfernen`,
      clear: "Tabelle leeren",
      pasteHint: "Einen Block aus einer Tabellenkalkulation in eine beliebige Zelle einfügen",
      cell: (column, row) => `${column}, Zeile ${row}`,
      rowNumber: "Zeile",
      rowActions: "Zeilenaktionen",
      keyboardHint:
        "Pfeiltasten wechseln zwischen Zellen. Tippen ersetzt eine Zelle, F2 bearbeitet sie, Escape macht die Bearbeitung rückgängig. Enter geht nach unten und fügt am Ende eine Zeile hinzu.",
      lineError: (line) => `Zeile ${line} konnte nicht gelesen werden`,
      points: (count) => (count === 1 ? "1 Punkt" : `${n(count)} Punkte`),
      problems: (count) => (count === 1 ? "1 Zelle ist keine Zahl" : `${n(count)} Zellen sind keine Zahlen`),
    },
    pageContents: { title: "Auf dieser Seite" },
    common: {
      dismiss: "Schließen",
      close: "Schließen",
      clear: "Leeren",
      search: "Suchen",
      done: "Fertig",
      cancel: "Abbrechen",
      save: "Speichern",
      back: "Zurück",
      next: "Weiter",
      remove: "Entfernen",
      loading: "Wird geladen…",
      noResults: "Keine Ergebnisse",
      fieldValue: (field, value) => `${field}: ${value}`,
      opensInNewTab: "öffnet in einem neuen Tab",
      aboutField: (field) => `Hilfe zu „${field}“`,
      help: "Hilfe",
      showMore: "Mehr",
      showLess: "Weniger",
    },
    dataTable: {
      columns: "Spalten",
      selectAllRows: "Alle Zeilen auswählen",
      sortHint: "Klicken zum Sortieren · Umschalt-Klick für weitere Sortierung",
      filter: "Filter",
      close: "Schließen",
      selectRow: "Zeile auswählen",
      selectRows: "Zeilen auswählen",
      cancelSelection: "Abbrechen",
      rowDetails: "Details",
      autoSize: "Spaltenbreiten anpassen",
      hiddenForWidth: "aus Platzgründen ausgeblendet",
      loading: "Wird geladen…",
      filters: "Filter",
      // Resets every active filter; "Alle löschen" would read as deleting the filters.
      clearAll: "Alle zurücksetzen",
      done: "Fertig",
      pageSize: "Zeilen pro Seite",
      // Sits among 10 / 25 / 50 counting "Zeilen", so the plural "Alle", not "Alles".
      pageSizeAll: "Alle",
      prevPage: "Vorherige Seite",
      nextPage: "Nächste Seite",
      clearFilter: "Filter zurücksetzen",
      filterPlaceholder: "Filtern…",
      selectFilter: "Auswählen",
      selectAll: "Alle",
      selectNone: "Keine",
      dateFrom: "Von",
      dateTo: "Bis",
      numberMin: "Min.",
      numberMax: "Max.",
      numberAbs: "Betrag",
      presets: {
        today: "Heute",
        yesterday: "Gestern",
        this_week: "Diese Woche",
        last_week: "Letzte Woche",
        last_7_days: "Letzte 7 Tage",
        last_30_days: "Letzte 30 Tage",
        this_month: "Dieser Monat",
        last_month: "Letzter Monat",
        last_3_months: "Letzte 3 Monate",
        ytd: "Seit Jahresbeginn",
        last_year: "Letztes Jahr",
      },
      table: "Datentabelle",
      filterResults: (shown, total) => `${n(shown)} von ${n(total)} ${total === 1 ? "Zeile" : "Zeilen"}`,
      sortedAscending: (column) => `Sortiert nach ${column}, aufsteigend`,
      sortedDescending: (column) => `Sortiert nach ${column}, absteigend`,
      sortCleared: (column) => `Sortierung nach ${column} aufgehoben`,
      pageChanged: (page, totalPages) => `Seite ${n(page)} von ${n(totalPages)}`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Spalten (${n(visible)}/${n(total)})`,
      filterColumn: (column, active) => (active ? `${column} filtern (aktiv)` : `${column} filtern`),
      keyFilter: (count) => (count === 1 ? "Nur diese Zeile" : `Nur diese ${n(count)} Zeilen`),
      empty: "Keine Einträge",
      actions: "Aktionen",
      edit: "Bearbeiten",
      delete: "Löschen",
      booleanTrue: "Ja",
      booleanFalse: "Nein",
      booleanUnset: "Nicht festgelegt",
      loadMore: "Mehr laden",
      allLoaded: "Alle Zeilen geladen",
      sortBy: "Sortieren nach",
      sortDefault: "Standardreihenfolge",
      sortAscending: "Aufsteigend",
      sortDescending: "Absteigend",
    },
    miniCalendar: {
      previousMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      // Already formatted in the provider's locale ("Montag, 14. September 2026").
      day: (date) => date,
      chooseStart: "Startdatum wählen",
      chooseEnd: "Enddatum wählen",
      startSelected: (date) => `${date} als Startdatum gewählt. Wählen Sie jetzt ein Enddatum.`,
      rangeSelected: (from, to) => `Zeitraum ${from} bis ${to} gewählt. Wählen Sie ein Startdatum, um neu zu beginnen.`,
    },
    calendarHeatmap: {
      grid: "Tageswerte",
      day: (date, value) => `${date}: ${value}`,
      less: "Weniger",
      more: "Mehr",
      truncated: (count) =>
        `Die neuesten Tage werden angezeigt; ${n(count)} ${count === 1 ? "früherer Tag wird" : "frühere Tage werden"} nicht angezeigt.`,
    },
    datePicker: {
      apply: "Übernehmen",
      cancel: "Abbrechen",
      presets: "Schnellauswahl",
      panel: "Datum wählen",
      rangePanel: "Zeitraum wählen",
      clear: "Leeren",
      previousDay: "Vorheriger Tag",
      nextDay: "Nächster Tag",
      today: "Heute",
    },
    monthPicker: {
      previousYear: "Vorheriges Jahr",
      nextYear: "Nächstes Jahr",
      panel: "Monat wählen",
      month: (monthYear) => monthYear,
      previousMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      today: "Heute",
      yearPanel: "Jahr wählen",
      earlierYears: "Frühere Jahre",
      laterYears: "Spätere Jahre",
      thisYear: "Dieses Jahr",
    },
    popover: {
      panel: "Aufklappfenster",
    },
    combobox: {
      search: "Suchen",
      noResults: "Keine Ergebnisse",
      clear: "Leeren",
      loading: "Wird geladen…",
      create: (query) => `„${query}“ anlegen`,
      selectedCount: (count) => `${n(count)} ausgewählt`,
      loadError: "Ergebnisse konnten nicht geladen werden",
      resultCount: (count) => `${n(count)} ${count === 1 ? "Ergebnis" : "Ergebnisse"}`,
      // "Zeichen" is the same in singular and plural.
      minChars: (count) => `Mindestens ${n(count)} Zeichen eingeben`,
    },
    multiSelect: {
      search: "Suchen",
      selectAll: "Alle auswählen",
      clear: "Leeren",
      all: "Alle",
      // The bare count, as in English: the trigger has always shown just the number.
      selectedCount: (count) => n(count),
    },
    calculator: {
      open: "Taschenrechner öffnen",
      panel: "Taschenrechner",
      calculation: "Rechnung",
      backspace: "Rücktaste",
      clear: "Löschen",
      equals: "Ist gleich",
      done: "Fertig",
      plus: "Plus",
      minus: "Minus",
      times: "Mal",
      divide: "Geteilt durch",
      decimal: "Dezimaltrennzeichen",
    },
    currency: {
      currency: "Währung",
      search: "Währung suchen",
    },
    chipInput: {
      // The value is arbitrary user text, quoted as a citation, so the participle agrees
      // with the implied "Eintrag" whatever the chip says.
      added: (value) => `„${value}“ hinzugefügt`,
      removed: (value) => `„${value}“ entfernt`,
      remove: "Entfernen",
      // `von` governs the dative, visible only in the plural: "von 1 Eintrag", "von 2 Einträgen".
      atLimit: (max) => `Grenze von ${n(max)} ${max === 1 ? "Eintrag" : "Einträgen"} erreicht`,
      duplicate: (value) => `„${value}“ steht bereits in der Liste`,
    },
    swatchPicker: {
      none: "Keine Farbe",
      mixed: "Gemischt: Die ausgewählten Elemente haben unterschiedliche Farben",
    },
    iconPicker: {
      none: "Kein Symbol",
      mixed: "Gemischt: Die ausgewählten Elemente haben unterschiedliche Symbole",
      search: "Symbole suchen",
      noResults: "Keine passenden Symbole",
      resultCount: (count) => `${n(count)} ${count === 1 ? "Symbol" : "Symbole"}`,
    },
    passwordReveal: {
      show: "Passwort anzeigen",
      hide: "Passwort verbergen",
    },
    dangerConfirm: {
      arm: "Löschen…",
      confirm: "Löschen",
      cancel: "Abbrechen",
      prompt: "Dies kann nicht rückgängig gemacht werden.",
      password: "Passwort",
      phrase: (phrase) => `Geben Sie zur Bestätigung „${phrase}“ ein`,
      acknowledge: "Ich habe gelesen, was dies bewirkt, und möchte fortfahren.",
      needsPhrase: (phrase) => `Geben Sie zur Bestätigung „${phrase}“ ein`,
      needsAcknowledge: "Setzen Sie zur Bestätigung das Häkchen",
      needsPassword: "Geben Sie zur Bestätigung Ihr Passwort ein",
    },
    tabs: {
      // "Tab" is what German UIs say; "Registerkarte" reads like a 1990s manual.
      add: "Tab hinzufügen",
      remove: (tab) => `${tab} entfernen`,
      more: "Weitere Tabs",
      previous: "Vorherige Tabs",
    },
    appShell: {
      collapse: "Seitenleiste einklappen",
      expand: "Seitenleiste ausklappen",
      toggleGroup: (groupLabel) => `${groupLabel}: Seiten`,
      navigation: "Navigation",
      openNavigation: "Navigation öffnen",
      closeNavigation: "Navigation schließen",
    },
    topBar: {
      theme: "Theme wechseln",
      language: "Sprache",
      languageCurrent: (name) => `Sprache wählen, aktuell: ${name}`,
      role: (value) => `Rolle: ${value}`,
    },
    pickerSheet: {
      close: "Schließen",
      done: "Fertig",
    },
    dialogFrame: {
      close: "Schließen",
    },
    bulkActionBar: {
      selected: (count) => `${n(count)} ausgewählt`,
      clear: "Auswahl aufheben",
      cleared: "Auswahl aufgehoben",
    },
    swipeableRow: {
      actions: "Zeilenaktionen",
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3,4 MB").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      dropzone: "Datei-Upload",
      browse: "Durchsuchen",
      empty: "Datei hier ablegen",
      emptyMultiple: "Dateien hier ablegen",
      hint: (accept) => (accept ? `Erlaubt: ${accept}` : "Beliebiger Dateityp"),
      busy: "Wird hochgeladen…",
      rejectedPick: (count) =>
        count === 1 ? "Die Datei wurde nicht hinzugefügt" : `Keine der ${n(count)} Dateien wurde hinzugefügt`,
      rejectedType: (name) => `„${name}“ hat einen nicht unterstützten Dateityp`,
      rejectedTypeOnly: (accept) => `Nur ${accept}-Dateien`,
      rejectedSize: (name, maxSize) => `„${name}“ ist größer als ${maxSize}`,
      rejectedCount: (name, maxFiles) =>
        `„${name}“ wurde nicht hinzugefügt: höchstens ${n(maxFiles)} ${maxFiles === 1 ? "Datei" : "Dateien"}`,
      rejectedInvalid: (name) => `„${name}“ kann hier nicht verwendet werden`,
      rejectedMany: (count) =>
        count === 1 ? "1 Datei wurde nicht hinzugefügt" : `${n(count)} Dateien wurden nicht hinzugefügt`,
      selected: (count, firstName) => (count === 1 ? `„${firstName}“ ausgewählt` : `${n(count)} Dateien ausgewählt`),
      remove: (name) => `„${name}“ entfernen`,
      clearAll: "Alle Dateien entfernen",
      removed: (name) => `„${name}“ entfernt`,
      cleared: "Alle Dateien entfernt",
    },
    // keksdose's de-CH invoices.take_photo, camera_starting, camera_shutter and
    // shots_captured; kastlan's handover.takePhoto ("Kamera") and wizard addPhoto.
    camera: {
      takePhoto: "Foto aufnehmen",
      choosePhoto: "Foto hinzufügen",
      title: "Kamera",
      hint: "Motiv ausrichten und auslösen.",
      starting: "Kamera wird gestartet…",
      shutter: "Foto aufnehmen",
      taken: (count) => (count === 1 ? "1 Foto aufgenommen." : `${n(count)} Fotos aufgenommen.`),
      done: (count) => (count === 1 ? "1 Foto übernehmen" : `${n(count)} Fotos übernehmen`),
    },
    // 0.66: AttachButton. "Anhang hinzufügen" is the feedback field's attachmentAdd.
    attach: {
      trigger: "Anhängen",
      title: "Anhang hinzufügen",
      camera: "Kamera",
      photos: "Fotos",
      files: "Dateien",
      screenshot: "Screenshot",
      close: "Schließen",
      anotherPage: "Weitere Seite",
    },
    wizard: {
      done: "Fertig",
      cancel: "Abbrechen",
      back: "Zurück",
      next: "Weiter",
      skip: "Überspringen",
      finish: "Abschließen",
      submitting: "Wird erstellt…",
      steps: "Schritte",
      step: (current, total) => `Schritt ${n(current)} von ${n(total)}`,
      cancelTitle: "Formular verwerfen?",
      confirmCancel: "Ihre Eingaben gehen verloren.",
      cancelConfirmLabel: "Verwerfen",
      cancelDismissLabel: "Weiter bearbeiten",
      reviewTitle: "Überprüfen",
      edit: "Bearbeiten",
      missingRequired: "Bitte füllen Sie alle Pflichtfelder aus.",
      genericError: "Ein Fehler ist aufgetreten",
    },
    tour: {
      next: "Weiter",
      back: "Zurück",
      skip: "Überspringen",
      done: "Fertig",
      awaitClickHint: "Klicken Sie auf das hervorgehobene Element, um fortzufahren",
      awaitInputHint: "Geben Sie im hervorgehobenen Feld einen Wert ein, um fortzufahren", // 0.46: TourStep.awaitInput (keksdose live #436).
      step: (current, total) => `${n(current)} / ${n(total)}`,
      // 0.50: guided form tours (docs/tours-harmonization.md §11).
      leaveEmpty: "Leer lassen",
      optional: "Optional",
      gateHint: "Füllen Sie das hervorgehobene Feld aus, um fortzufahren",
      gateReady: "Bereit. Drücken Sie Weiter oder die Eingabetaste, um fortzufahren.",
      awaitGateHint: "Speichern Sie, um fortzufahren",
      awaitGateRefused: "Das ist noch nicht gespeichert. Prüfen Sie das Formular und versuchen Sie es erneut.",
      backToStep: (title) => `Zurück zu „${title}“`,
    },
    // 0.50: the form's "Guide me" (TourGuideButton, docs/tours-harmonization.md §11).
    tourGuide: {
      label: "Schritt für Schritt",
      description: "Führt Sie Feld für Feld durch dieses Formular",
    },
    // 0.43.0 — docs/tours-harmonization.md §3, §8: the tours page. keksdose's reviewed words.
    tourCatalogue: {
      searchLabel: "Touren durchsuchen",
      searchPlaceholder: "Touren durchsuchen…",
      groupLabel: "Thema",
      groupAll: (count) => `Alle Themen (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateLabel: "Touren filtern",
      stateAll: (count) => `Alle (${n(count)})`,
      stateTodo: (count) => `Offen (${n(count)})`,
      stateDone: (count) => `Abgeschlossen (${n(count)})`,
      showing: (shown, total) => `${n(shown)} von ${n(total)} Touren`,
      noMatches: "Keine Tour passt",
      noMatchesHint: "Anderes Wort versuchen oder Filter zurücksetzen.",
      clearFilters: "Filter zurücksetzen",
      badgeNew: "Neu",
      badgeUpdated: "Aktualisiert",
      resetOn: (date, reason) => (reason ? `Zurückgesetzt am ${date}: ${reason}` : `Zurückgesetzt am ${date}`),
      points: (count) => `+${n(count)} Pkt`,
      steps: (count) => (count === 1 ? `${n(count)} Schritt` : `${n(count)} Schritte`),
      duration: (minutes) => `Etwa ${n(minutes)} Min.`,
      completedOn: (date) => `Abgeschlossen am ${date}`,
      completed: "Abgeschlossen",
      notCompleted: "Nicht abgeschlossen",
      markUndone: "Als nicht erledigt markieren",
      start: "Starten",
      replay: "Erneut",
    },
    commandPalette: {
      clear: "Suche löschen",
      submit: "Suchen",
      close: "Schließen",
      placeholder: "Suchen…",
      empty: "Keine Ergebnisse",
      loading: "Wird gesucht…",
      dialog: "Suche",
      error: "Die Suche ist fehlgeschlagen. Bitte erneut versuchen.",
    },
    globalSearch: {
      trigger: "Suche",
      placeholder: "Suchen oder springen zu…",
      shortcut: (keys) => `Suche (${keys})`,
      suggestions: "Vorschläge",
      results: "Ergebnisse",
    },
    sparkline: {
      rising: (first, last) => `Steigend von ${first} auf ${last}`,
      falling: (first, last) => `Fallend von ${first} auf ${last}`,
      flat: (value) => `Unverändert bei ${value}`,
      single: (value) => `Ein Wert: ${value}`,
      noData: "Keine Daten",
      named: (name, summary) => `${name}: ${summary}`,
    },
    statTile: {
      // `amount` arrives formatted and unsigned ("5 %", "1.200 €").
      increase: (amount) => `Um ${amount} gestiegen`,
      decrease: (amount) => `Um ${amount} gesunken`,
      unchanged: "Keine Veränderung",
      better: (change) => `${change} (besser)`,
      worse: (change) => `${change} (schlechter)`,
      noValue: "Keine Daten",
      loading: "Wird geladen…",
    },
    signaturePad: {
      label: "Unterschrift",
      instructions: "Unterschreiben Sie im Feld mit der Maus, dem Finger oder einem Stift.",
      typedFallbackHint: "Wenn Sie nicht zeichnen können, geben Sie stattdessen Ihren Namen ein.",
      empty: "Noch nichts gezeichnet",
      signed: "Unterschrift gezeichnet",
      undo: "Letzten Strich rückgängig machen",
      clear: "Leeren",
      save: "Unterschrift speichern",
      useTyped: "Stattdessen Namen eingeben",
      useDrawn: "Stattdessen zeichnen",
      typedName: "Vollständiger Name",
      cleared: "Unterschrift gelöscht",
      undone: "Letzter Strich entfernt",
      viewEmpty: "Nicht unterschrieben",
      viewDrawn: "Handschriftliche Unterschrift",
      viewTyped: (name) => `Unterschrieben mit dem eingegebenen Namen ${name}`,
    },
    passwordStrength: {
      tooShort: "Zu kurz",
      weak: "Schwach",
      fair: "Mittel",
      good: "Gut",
      strong: "Stark",
      announcement: (level) => `Passwortstärke: ${level}`,
      // "Zeichen" is the same in singular and plural. The English default does not
      // format these counts, so neither does this file.
      ruleLength: (minLength) => `Mindestens ${n(minLength)} Zeichen`,
      ruleCase: "Groß- und Kleinbuchstaben",
      ruleDigit: "Eine Ziffer",
      ruleSymbol: "Ein Sonderzeichen",
      optional: (rule) => `${rule} (optional)`,
      met: "Erfüllt:",
      notMet: "Nicht erfüllt:",
      tooLong: (maxBytes) => `Höchstens ${n(maxBytes)} Zeichen (Buchstaben mit Akzent und Emojis zählen mehrfach).`,
    },
    seriesChart: {
      resetZoom: "Zoom zurücksetzen",
      zoomBack: "Zurück",
      zoomWindow: "Sichtbarer Bereich",
      zoomWindowRange: (from, to) => `${from} bis ${to}`,
      zoomHint:
        "Zum Zoomen ziehen: Eine annähernd quadratische Auswahl zoomt beide Achsen, eine lange, schmale nur ihre eigene. Auf einem Touchscreen liest ein Finger die Werte ab, zwei Finger zoomen und verschieben. Um auf einem Trackpad durch Auf- und Zuziehen mit zwei Fingern oder mit dem Mausrad bei gedrückter Ctrl-Taste zu zoomen, klicken Sie zuerst auf das Diagramm. «Zurück» nimmt einen Zoomschritt zurück; Doppelklick oder «Zoom zurücksetzen» zeigt wieder den ganzen Bereich.",
      empty: "Keine Daten",
      legend: "Datenreihen",
      points: "Diagrammwerte",
      // Kurvenschmiede's de-CH `common.chart_name` (0.55), as every catalogue takes its own.
      nameFromAxes: (ordinates, abscissa) => (abscissa ? `${ordinates} über ${abscissa}` : ordinates),
      stackPart: (total, part) => `${total}, davon ${part}`,
    },
    pieChart: {
      slices: "Diagrammsegmente",
      slice: (label, value, percent) => `${label}: ${value} (${percent})`,
      sliceShare: (label, percent) => `${label}: ${percent}`,
      total: "Gesamt",
      empty: "Keine Daten",
      legend: "Kategorien",
    },
    treemap: {
      tile: (name, value, share) => `${name}: ${value}${share ? ` (${share})` : ""}`,
      group: (name, value, share) => `${name}, Gruppe: ${value}${share ? ` (${share})` : ""}`,
      inGroup: (name, group) => `${name}, in ${group}`,
    },
    confirmDialog: {
      confirm: "Bestätigen",
      cancel: "Abbrechen",
      typed: (text) => `Geben Sie zur Bestätigung „${text}“ ein`,
    },
    floatingPanel: {
      close: "Schließen",
      badge: (count) => `${n(count)} neu`,
    },
    copyButton: {
      copy: "Kopieren",
      copyNamed: (name) => `${name} kopieren`,
      copied: "Kopiert",
      failed: "Kopieren fehlgeschlagen",
      copiedAnnouncement: "In die Zwischenablage kopiert",
      failedAnnouncement: "Kopieren in die Zwischenablage fehlgeschlagen",
    },
    list: {
      unread: "Ungelesen",
      opensInNewTab: "öffnet in einem neuen Tab",
      showAll: (count) => `Alle anzeigen (${n(count)})`,
      showFewer: "Weniger anzeigen",
    },
    breadcrumbs: {
      label: "Brotkrümelnavigation",
      showAll: "Vollständigen Pfad anzeigen",
    },
    toast: {
      close: "Benachrichtigung schließen",
      notifications: "Benachrichtigungen",
      undo: "Rückgängig",
      redo: "Wiederholen",
    },
    form: {
      save: "Speichern",
      cancel: "Abbrechen",
      // German keyboards label the key "Strg"; Apple's ⌘ is the same everywhere.
      submitShortcut: (apple) => (apple ? "⌘ Enter" : "Strg+Enter"),
    },
    descriptionList: {
      empty: "—",
    },
    lineItems: {
      add: "Zeile hinzufügen",
      remove: (row) => `Zeile ${row} entfernen`,
      confirmRemove: (row) => `Zeile ${row} entfernen? Zum Bestätigen erneut drücken`,
      row: (row) => `Zeile ${row}`,
      cell: (column, row) => `${column}, Zeile ${row}`,
      totals: "Summe",
    },
    progressBar: {
      unlimited: "Unbegrenzt",
      overLimit: (amount) => `${amount} über dem Limit`,
    },
    signedAmount: {
      positive: (amount) => `plus ${amount}`,
      negative: (amount) => `minus ${amount}`,
    },
    errorBoundary: {
      title: "Etwas ist schiefgelaufen",
      message: "Dieser Teil der Seite konnte nicht angezeigt werden. Bitte erneut versuchen oder die Seite neu laden.",
      retry: "Erneut versuchen",
      details: "Fehlerdetails",
      reload: "Neu laden",
      updateTitle: "Eine neue Version ist verfügbar",
      updateMessage:
        "Ein Teil der App hat sich seit dem Laden dieser Seite geändert. Zum Aktualisieren die Seite neu laden.",
      offlineTitle: "Keine Internetverbindung",
      offlineMessage:
        "Diese Seite konnte ohne Verbindung nicht geladen werden. Nach dem Wiederherstellen der Verbindung die Seite neu laden.",
      copyReport: "Fehlerbericht kopieren",
      reported: "Der Fehler wurde automatisch gemeldet.",
      reportedAs: (reference) => `Gemeldet unter ${reference}`,
    },
    authedImage: {
      loading: "Bild wird geladen…",
      loadError: "Bild konnte nicht geladen werden",
      failedImage: (alt) => `${alt}: Bild konnte nicht geladen werden`,
    },
    imageGrid: {
      list: "Bilder",
      item: (index, count) => `Bild ${n(index)} von ${n(count)}`,
      actions: (name) => `Aktionen für ${name}`,
    },
    lightbox: {
      dialog: "Bildansicht",
      close: "Schließen",
      previous: "Vorheriges Bild",
      next: "Nächstes Bild",
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `Bild ${n(index)} von ${n(count)}`,
      download: "Herunterladen",
      zoom: "Zoomen",
      noPreview: "Für diese Datei ist keine Vorschau verfügbar",
      openInNewTab: "In neuem Tab öffnen",
    },
    zoomableImage: {
      viewer: (alt) => (alt ? `Zoombares Bild: ${alt}` : "Zoombares Bild"),
      hint: "Mit + und − zoomen, mit 0 an die Breite anpassen.",
      controls: "Zoom",
      zoomIn: "Vergrößern",
      zoomOut: "Verkleinern",
      fit: "An Breite anpassen",
      level: (percent) => `Zoom ${n(percent)}\u00a0%`,
      fitted: "An Breite angepasst",
    },
    writeLock: {
      // Impersonal, like the rest of this catalogue where it can be: an app that
      // addresses its users with "du" then has fewer keys to override.
      reason: "Nur zum Ansehen – Änderungen sind hier nicht möglich.",
      offline: "Nur mit Internetverbindung möglich.",
    },
    accountState: {
      active: "Aktiv",
      inactive: "Inaktiv",
      invited: "Eingeladen",
      registered: "Registriert",
      unverified: "Nicht bestätigt",
      passwordChange: "Passwortänderung erforderlich",
      deletion: "Löschung beantragt",
      deletionOn: (date) => `Löschung am ${date}`,
    },
    shareCard: {
      dialogTitle: "Teilen",
      close: "Schließen",
      email: "E-Mail-Adresse",
      emailOptional: "E-Mail-Adresse (optional)",
      // example.com is reserved for examples (RFC 2606); a German-looking domain is
      // somebody's real one.
      emailPlaceholder: "name@example.com",
      invalidEmail: "Bitte eine vollständige E-Mail-Adresse eingeben.",
      role: "Rolle",
      roleOf: (name) => `Rolle von ${name}`,
      add: "Teilen",
      whoHasAccess: "Wer hat Zugriff",
      nobodyYet: "Bisher hat niemand sonst Zugriff.",
      pending: "Ausstehend",
      openInvite: "Offener Einladungslink",
      copyLink: "Link kopieren",
      team: "Team",
      teamHint: (name) => `Alle in ${name} erhalten Zugriff.`,
      remove: "Zugriff entfernen",
      removeConfirm: (name) => `Zugriff für ${name} entfernen?`,
      revokePending: "Einladung zurückziehen",
      revokePendingConfirm: (name) => `Einladung für ${name} zurückziehen?`,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
      loading: "Wird geladen…",
    },
    reauthDialog: {
      title: "Identität bestätigen",
      description: "Zum Fortfahren das aktuelle Passwort eingeben.",
      password: "Aktuelles Passwort",
      submit: "Weiter",
      cancel: "Abbrechen",
    },
    serverWake: {
      slow: "Lädt noch – das dauert länger als sonst.",
      waking: (appName) =>
        `Der Server schläft ein, wenn ${appName ?? "die App"} gerade niemand benutzt. Die erste Anfrage nach einer Pause muss ihn erst wieder starten. Das kann einen Moment dauern – es geht nichts verloren, die Seite füllt sich von selbst.`,
    },
    // 0.28.0 — docs/legal-harmonization.md §4.3/§4.4: keksdose's reviewed de-CH wording,
    // and Kurvenschmiede's for the browser section and the beta notice. None of it needs
    // a "ß", so `swiss()` leaves it as the apps wrote it.
    legal: {
      navLabel: "Rechtliches",
      links: {
        impressum: "Impressum",
        privacy: "Datenschutz",
        terms: "Nutzungsbedingungen",
        security: "Sicherheit",
        accessibility: "Barrierefreiheit",
      },
      titles: {
        impressum: "Impressum",
        privacy: "Datenschutzerklärung",
        terms: "Nutzungsbedingungen",
      },
      backHome: "Zurück zur Startseite",
      accept: "Ich akzeptiere die {terms} und die {privacy}",
      acceptWithAge: (minAge) => `Ich bin mindestens ${minAge} Jahre alt und akzeptiere die {terms} und die {privacy}`,
      changeNotice: {
        terms: (date) => `Unsere Nutzungsbedingungen ändern sich am ${date}.`,
        privacy: (date) => `Unsere Datenschutzerklärung ändert sich am ${date}.`,
        read: "Neuen Text lesen",
      },
      notice: {
        beta: "Geschlossene Beta. Diese Texte sind noch nicht anwaltlich geprüft; das geschieht vor einem öffentlichen Start.",
        privacy:
          "Geschlossene Beta. Die rechtlichen Formulierungen unten sind noch nicht anwaltlich geprüft; das geschieht vor einem öffentlichen Start. Die technischen Angaben — was gespeichert wird, wo, und wer es lesen kann — beschreiben, was die Software heute tatsächlich tut, und sind ausdrücklich dazu da, daran überprüft zu werden.",
      },
      translation: {
        note: (o) =>
          `Dies ist eine Übersetzung zu Ihrer Information. Massgebend ist die Fassung auf ${o.bindingLanguage}.`,
        show: (o) => `Fassung auf ${o.bindingLanguage} anzeigen`,
      },
      updated: (date) => `Stand: ${date}`,
      summary: {
        title: "Das Wichtigste in Kürze",
        note: "Diese Zusammenfassung dient der Orientierung; verbindlich ist allein der vollständige Text.",
      },
      sections: {
        impressum: {
          operator: {
            title: "Betreiber",
            body: (o) =>
              `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nDie vollständige Postanschrift wird auf Anfrage an alle Personen mit berechtigtem rechtlichem Interesse herausgegeben; wenden Sie sich dazu an die unten genannte Kontaktadresse.`,
          },
          contact: {
            title: "Kontakt",
            body: (o) => `E-Mail: ${o.email}`,
          },
          disclaimer: {
            title: "Haftung für Inhalte und Links",
            body: "Dies ist ein privates, nicht-kommerzielles Projekt, das im Rahmen einer geschlossenen Beta ohne Gewähr bereitgestellt wird. Für verlinkte externe Websites sind deren Betreiber verantwortlich; auf deren Inhalte haben wir keinen Einfluss.",
            // 0.32.0 — the commercial variant (docs/billing-harmonization.md §8). "Tarif"
            // and "Abonnement" as the `billing` namespace; "MWST", the Swiss abbreviation.
            commercial:
              "Dies ist ein kommerzieller Dienst. Kostenpflichtige Tarife verkauft unser Wiederverkäufer, der als Merchant of Record auftritt: Er verkauft das Abonnement im eigenen Namen, nimmt die Zahlung entgegen, stellt die Rechnung aus und rechnet die MWST ab, und für den Kauf gelten seine Verkaufsbedingungen. Wir achten darauf, dass die Inhalte dieses Dienstes richtig sind, können aber keine Gewähr für ihre Vollständigkeit und Aktualität übernehmen. Für verlinkte externe Websites sind deren Betreiber verantwortlich; auf deren Inhalte haben wir keinen Einfluss.",
          },
          // 0.63: the credits for the kit's default chart palette (Staunlabor's wording,
          // the charts only).
          credits: {
            title: "Danksagungen",
            body: "Die Farben in den Diagrammen stammen aus „{palette}“, der kategorialen Palette von {site}. Ihre acht Farbtöne hat anyplot.ai gegen Deuteranopie, Protanopie und Tritanopie geprüft und auf warmes Papier abgestimmt.",
          },
        },
        privacy: {
          controller: {
            title: "Verantwortlicher",
            body: (o) =>
              `Verantwortlich für die Verarbeitung personenbezogener Daten in diesem Dienst ist:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nE-Mail: ${o.email}\n\nDie vollständige Postanschrift wird betroffenen Personen und Aufsichtsbehörden auf Anfrage mitgeteilt.`,
          },
          legal_basis: {
            title: "Rechtsgrundlage",
            body: "Da der Betreiber in der Schweiz ansässig ist, richtet sich die Verarbeitung nach dem Schweizer Datenschutzgesetz (DSG). Soweit die EU-Datenschutz-Grundverordnung (DSGVO) auf Sie anwendbar ist, stützen wir uns auf die Vertragserfüllung zur Bereitstellung des Dienstes (Art. 6 Abs. 1 lit. b DSGVO) und unser berechtigtes Interesse am Betrieb und an der Sicherheit des Dienstes (Art. 6 Abs. 1 lit. f DSGVO).",
          },
          browser: {
            title: "Was Ihr Browser speichert",
            // 0.59 — keksdose's scan for absolute claims (Marcel, 2026-11-10): what the APP
            // sets, not "keine Cookies" for every script a page loads.
            lead: "Die App setzt keine Cookies und legt Folgendes im Speicher Ihres Browsers ab:",
            tail: "Nichts davon dient dazu, Sie zu verfolgen. Noch nicht gesendete Einträge werden an uns übermittelt, sobald das möglich ist. Das alles verschwindet, wenn Sie die Websitedaten löschen, und beim Abmelden werden die Anmeldetoken entfernt.",
            // 0.59: the commercial variant, the checkout's window on Paddle's own domain —
            // beside the commercial disclaimer and changes clause.
            commercial:
              "Nichts davon dient dazu, Sie zu verfolgen. Noch nicht gesendete Einträge werden an uns übermittelt, sobald das möglich ist. Das alles verschwindet, wenn Sie die Websitedaten löschen, und beim Abmelden werden die Anmeldetoken entfernt. Die Zahlung läuft in einem Fenster von Paddle auf Paddles eigener Domain; was dieses dort speichert (etwa ein Sicherheits-Cookie und Einstellungen), regelt die Datenschutzerklärung von Paddle.",
            // 0.61 (Marcel 2026-11-12): the persisted cache and the shared-computer flag, for an app's entries.
            standardEntries: {
              recentData: (hours) =>
                `Kürzlich geladene Daten, damit Seiten auch ohne Verbindung öffnen; was älter als ${hours === 1 ? "1 Stunde" : `${hours} Stunden`} ist, verwendet die App nicht mehr und entfernt es, sobald sie wieder geöffnet wird. Davon bleibt nichts, wenn Sie sich mit «Dies ist ein gemeinsam genutzter Computer» anmelden`,
              sharedComputer:
                "Ob Sie bei der Anmeldung «Dies ist ein gemeinsam genutzter Computer» gewählt haben, zusammen mit dem Tab gespeichert",
              // 0.63 (auth §12.9): the sign-in `@eifi1/ui-kit/accounts` keeps.
              session:
                "Ihre Anmeldung, bis Sie sich abmelden: die Anmeldetoken und die Angaben Ihres Kontos, etwa Ihr Name und Ihre E-Mail-Adresse. Nach einer Anmeldung mit «Dies ist ein gemeinsam genutzter Computer» nur zusammen mit dem Tab gespeichert",
            },
          },
          rights: {
            title: "Ihre Rechte",
            lead: "Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch.",
            tail: "In der Schweiz können Sie sich an den Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) wenden; in der EU können Sie sich bei Ihrer zuständigen Aufsichtsbehörde beschweren.",
          },
          contact: {
            title: "Kontakt zum Datenschutz",
            body: (o) => `Für Datenschutzanfragen wenden Sie sich an: ${o.email}`,
          },
        },
        terms: {
          warranty: {
            title: "Keine Gewährleistung",
            body: "Der Dienst wird im gesetzlich zulässigen Rahmen „wie besehen“ und „wie verfügbar“ ohne jegliche Gewährleistung bereitgestellt. Als Beta kann er Fehler enthalten, sich ändern oder jederzeit unterbrochen werden – bewahren Sie eigene Sicherungskopien wichtiger Daten auf.",
          },
          liability: {
            title: "Haftungsbeschränkung",
            body: "Soweit gesetzlich zulässig, haftet der Betreiber nicht für indirekte Schäden oder Folgeschäden, die aus der Nutzung oder Nichtnutzbarkeit des Dienstes entstehen. Eine Haftung, die gesetzlich nicht ausgeschlossen werden kann, bleibt unberührt.",
          },
          changes: {
            title: "Änderungen dieser Bedingungen",
            body: "Wir können diese Bedingungen im Zuge der Weiterentwicklung des Dienstes anpassen. Wesentliche Änderungen kündigen wir mindestens 30 Tage vor ihrem Inkrafttreten per E-Mail und in der App an, zusammen mit dem neuen Text. Wenn Sie nicht einverstanden sind, können Sie vor diesem Datum widersprechen oder Ihr Konto löschen und bis dahin Ihre Daten exportieren. Nutzen Sie den Dienst nach diesem Datum weiter, gelten die geänderten Bedingungen. Änderungen, die nur zu Ihrem Vorteil sind oder gesetzlich vorgeschrieben sind, gelten ohne diese Ankündigung; ihnen kann nicht widersprochen werden. Widersprechen Sie einer Änderung, können wir Ihr Konto auf den Tag ihres Inkrafttretens schließen.",
            // 0.58 — keksdose's legal audit (Marcel, 2026-11-09): the refund of a paid
            // period only in the commercial variant, beside the commercial disclaimer.
            commercial:
              "Wir können diese Bedingungen im Zuge der Weiterentwicklung des Dienstes anpassen. Wesentliche Änderungen kündigen wir mindestens 30 Tage vor ihrem Inkrafttreten per E-Mail und in der App an, zusammen mit dem neuen Text. Wenn Sie nicht einverstanden sind, können Sie vor diesem Datum widersprechen oder Ihr Konto löschen und bis dahin Ihre Daten exportieren. Nutzen Sie den Dienst nach diesem Datum weiter, gelten die geänderten Bedingungen. Änderungen, die nur zu Ihrem Vorteil sind oder gesetzlich vorgeschrieben sind, gelten ohne diese Ankündigung; ihnen kann nicht widersprochen werden. Widersprechen Sie einer Änderung, können wir Ihr Konto auf den Tag ihres Inkrafttretens schließen. Haben Sie einen Zeitraum bezahlt, der über dieses Datum hinausgeht, erstatten wir den nicht genutzten Teil.",
          },
          language: {
            title: "Sprache",
            body: (o) =>
              `Diese Bedingungen sind auf ${o.bindingLanguage} verfasst. Übersetzungen in andere Sprachen dienen nur der Information; weicht eine Übersetzung ab, ist die Fassung auf ${o.bindingLanguage} massgebend.`,
          },
          law: {
            title: "Anwendbares Recht",
            body: (o) =>
              `Es gilt schweizerisches Recht unter Ausschluss des Kollisionsrechts. Soweit gesetzlich zulässig, ist Gerichtsstand ${o.city} (${o.region}), ${o.country}.`,
          },
        },
      },
    },
    // 0.29.0 — docs/auth-harmonization.md: keksdose's reviewed de-CH wording (auth.*,
    // verify_email, error.not_found_*, budget_share.join_*), kastlan's for the names and
    // the 2FA prompt; written fresh where neither app had the sentence. Formal "Sie".
    signIn: {
      email: "E-Mail",
      password: "Passwort",
      submit: "Anmelden",
      passkey: "Mit Passkey anmelden",
      forgotPassword: "Passwort vergessen?",
      noAccount: "Noch kein Konto?",
      register: "Registrieren",
      invalidCredentials: "Die E-Mail-Adresse oder das Passwort ist falsch.",
      failed: "Anmeldung fehlgeschlagen. Bitte versuchen Sie es erneut.",
      passkeyFailed: "Passkey-Anmeldung fehlgeschlagen.",
      deactivatedHint: "Konto deaktiviert? Schreiben Sie an {contact}.",
      tagHint: (taggedAddress) => `Mit ${taggedAddress} registriert? Verwenden Sie diese Adresse.`,
      twoFactorTitle: "Zwei-Faktor-Authentifizierung",
      twoFactorIntro: "Geben Sie den Code aus Ihrer Authenticator-App ein.",
      code: "2FA-Code",
      verify: "Bestätigen",
      codeInvalid: "Ungültiger 2FA-Code.",
      setPasswordTitle: "Neues Passwort vergeben",
      setPasswordIntro:
        "Für dieses Konto wurde ein neues Passwort angefordert. Vergeben Sie eines, dann geht es direkt weiter.",
      newPassword: "Neues Passwort",
      confirmPassword: "Neues Passwort wiederholen",
      passwordMismatch: "Die Passwörter stimmen nicht überein.",
      setPasswordSubmit: "Passwort vergeben und anmelden",
      setPasswordFailed: "Das Passwort konnte nicht vergeben werden.",
      expired: "Diese Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an.",
      backToSignIn: "Zurück zur Anmeldung",
      // kastlan's backup-code words ("Backup-Code" — not keksdose's
      // "Wiederherstellungscode", which is the key of its end-to-end encryption).
      useRecoveryCode: "Backup-Code verwenden",
      useAuthenticatorCode: "Authenticator-App verwenden",
      recoveryCode: "Backup-Code",
      recoveryIntro:
        "Geben Sie einen der Backup-Codes ein, die Sie beim Einrichten der Zwei-Faktor-Authentifizierung gespeichert haben.",
      recoveryCodeHint: (length) =>
        `${n(length)} Buchstaben und Ziffern. Bindestriche und Leerzeichen spielen keine Rolle.`,
      recoveryCodeInvalid: "Dieser Backup-Code ist ungültig oder wurde schon verwendet.",
      rateLimited,
      // 0.31.0: the same words as `landing.requestAccess`.
      requestAccess: "Zugang anfragen",
    },
    register: {
      firstName: "Vorname",
      lastName: "Nachname",
      lastNameOptional: "Nachname (optional)", // 0.71: RegisterForm lastNameRequired={false} (keksdose).
      email: "E-Mail",
      emailTagUse: (address) => `${address} verwenden`,
      emailTagHint:
        "Viele Anbieter stellen name+kennung@… an dasselbe Postfach zu, damit Post von dieser App filter- und zuordenbar wird. Prüfen Sie vorher, ob Ihrer das tut: Angemeldet wird dann mit der markierten Adresse.",
      invitedEmailHint: "Die Adresse, an die Ihre Einladung gesendet wurde.",
      invitedTagNote: "Die markierte Adresse erhält eine eigene Bestätigungs-E-Mail.",
      password: "Passwort",
      confirmPassword: "Passwort wiederholen",
      passwordMismatch: "Die Passwörter stimmen nicht überein.",
      language: "Sprache",
      submit: "Registrieren",
      haveAccount: "Bereits registriert?",
      signIn: "Anmelden",
      emailTaken: "Ein Konto mit dieser E-Mail-Adresse existiert bereits.",
      registrationClosed:
        "Neue Konten gibt es nur auf Einladung. Bitten Sie den Betreiber, Ihre E-Mail-Adresse einzuladen.",
      invitationInvalid: "Dieser Einladungslink ist ungültig.",
      invitationExpired: "Diese Einladung ist abgelaufen. Bitten Sie um eine neue.",
      failed: "Registrierung fehlgeschlagen. Bitte versuchen Sie es erneut.",
      rateLimited,
    },
    completeName: {
      title: "Namen vervollständigen",
      description:
        "Vor- und Nachname werden jetzt getrennt erfasst. Prüfen Sie, was eingetragen ist, und ergänzen Sie, was fehlt.",
      firstName: "Vorname",
      lastName: "Nachname",
      lastNameOptional: "Nachname (optional)", // 0.71: CompleteNameDialog lastNameRequired={false}.
      save: "Speichern",
      later: "Später",
      failed: "Ihr Name konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
    },
    forgotPassword: {
      title: "Passwort vergessen",
      intro:
        "Geben Sie die E-Mail-Adresse Ihres Kontos ein. Wir schicken Ihnen einen Link, mit dem Sie ein neues Passwort vergeben können.",
      email: "E-Mail",
      submit: "Link anfordern",
      sent: (email) => `Falls es ein Konto zu ${email} gibt, ist der Link unterwegs.`,
      sentHint: "Der Link gilt eine Stunde und funktioniert genau einmal. Sehen Sie auch im Spam-Ordner nach.",
      backToSignIn: "Zurück zur Anmeldung",
      error: "Anfrage fehlgeschlagen. Bitte versuchen Sie es später noch einmal.",
      rateLimited,
    },
    resetPassword: {
      title: "Neues Passwort vergeben",
      checking: "Link wird geprüft…",
      intro: (email) => `Sie vergeben ein neues Passwort für ${email}.`,
      newPassword: "Neues Passwort",
      confirmPassword: "Neues Passwort wiederholen",
      mismatch: "Die Passwörter stimmen nicht überein.",
      submit: "Passwort speichern",
      failed: "Das Passwort konnte nicht geändert werden.",
      noToken: "Dieser Link ist unvollständig.",
      invalid: "Dieser Link ist ungültig oder abgelaufen.",
      invalidHint: "Links gelten eine Stunde und funktionieren nur einmal. Fordern Sie einfach einen neuen an.",
      requestNew: "Neuen Link anfordern",
      success: "Ihr Passwort ist geändert. Sie können sich jetzt damit anmelden.",
      sessionsEnded: "Angemeldete Geräte wurden abgemeldet – dort müssen Sie sich neu anmelden.",
      signIn: "Zur Anmeldung",
      rateLimited,
    },
    verifyEmail: {
      title: "E-Mail-Adresse bestätigen",
      verifying: "Wird bestätigt…",
      verified: "Ihre E-Mail-Adresse ist bestätigt.",
      continue: "Weiter",
      invalid: "Dieser Bestätigungslink ist ungültig",
      expired: "Dieser Bestätigungslink ist abgelaufen",
      noToken: "Diesem Link fehlt das Bestätigungs-Token.",
      invalidHint: "Der Link ist vermutlich abgelaufen oder wurde schon benutzt.",
      requestInApp: "Sie können in der App einen neuen anfordern.",
      requestHere: "Sie können hier einen neuen anfordern.",
      resend: "Erneut senden",
      resendIn: (seconds) => `In ${n(seconds)} s erneut senden`,
      resent: "Bestätigungs-E-Mail gesendet",
      resendError: "Bestätigungs-E-Mail konnte nicht gesendet werden",
      rateLimited,
      banner: "Bitte bestätigen Sie Ihre E-Mail-Adresse.",
      dismiss: "Später",
    },
    notFound: {
      title: "Seite nicht gefunden",
      body: "Diese Adresse gibt es (nicht mehr). Vielleicht ein Tippfehler – oder die Seite ist umgezogen.",
      home: "Zur Startseite",
      app: "Zurück zur App",
    },
    acceptInvitation: {
      title: "Einladung annehmen",
      // Not keksdose's "Trete bei…": first person, where this catalogue's progress
      // words are impersonal ("Wird geladen…").
      accepting: "Beitritt läuft…",
      accepted: "Einladung angenommen.",
      joined: (name) => `Sie sind ${name} beigetreten.`,
      continue: "Weiter",
      invalid: "Beitritt über diesen Link nicht möglich",
      expired: "Diese Einladung ist abgelaufen",
      noToken: "Diesem Link fehlt das Einladungs-Token.",
      askAgain: "Bitten Sie die Person, die Sie eingeladen hat, um eine neue Einladung.",
      signInFirst: "Melden Sie sich an, um diese Einladung anzunehmen",
      signInHint: "Verwenden Sie das Konto, an das die Einladung gesendet wurde.",
      signIn: "Anmelden",
      register: "Registrieren",
    },
    companySwitcher: {
      // "Unternehmen" (0.30), the word kastlan's admin strings use ("Aus dem Unternehmen
      // entfernen"), so one German word names a company across the kit.
      switchCompany: "Unternehmen wechseln",
      heading: "Unternehmen",
      current: (name) => `Unternehmen: ${name}`,
      currentMark: "(aktuell)",
      switching: "Unternehmen wird gewechselt…",
    },
    // 0.30.0 — docs/user-admin-harmonization.md: keksdose's reviewed de-CH for the admin
    // words (admin.users.*), Kurvenschmiede's for transfer, invitations and sessions,
    // kastlan's for "Unternehmen", the throttle and "Überall abmelden"; written fresh where
    // no app had the sentence. Formal "Sie". "Administratorrechte" rather than "der letzte
    // Administrator", which would give the reader a gender.
    emailChange: {
      title: "E-Mail-Adresse",
      current: "Aktuelle Adresse",
      newEmail: "Neue E-Mail-Adresse",
      password: "Aktuelles Passwort",
      passwordHint: "Mit Ihrer Adresse melden Sie sich an – deshalb braucht eine Änderung Ihr Passwort.",
      emailTagUse: (address) => `${address} verwenden`,
      emailTagHint:
        "Viele Anbieter stellen name+kennung@… an dasselbe Postfach zu, damit Post von dieser App filter- und zuordenbar wird. Prüfen Sie vorher, ob Ihrer das tut: Angemeldet wird dann mit der markierten Adresse.",
      submit: "E-Mail-Adresse ändern",
      sameAsCurrent: "Das ist bereits Ihre Adresse.",
      emailTaken: "Ein Konto mit dieser E-Mail-Adresse existiert bereits.",
      wrongPassword: "Das Passwort ist falsch.",
      pending: (newEmail) => `Bestätigen Sie den Link, den wir an ${newEmail} geschickt haben.`,
      pendingHint: (currentEmail) =>
        `Bis dahin melden Sie sich weiterhin mit ${currentEmail} an. Sehen Sie auch im Spam-Ordner nach.`,
      resend: "Link erneut senden",
      resent: "Wir haben den Link erneut gesendet.",
      cancel: "Änderung abbrechen",
      confirmed: (email) => `Ihre E-Mail-Adresse ist jetzt ${email}.`,
      passkeyNote:
        "Ihre Passkeys funktionieren weiterhin. Ihr Gerät zeigt sie eventuell noch unter der alten Adresse an.",
      rateLimited,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    // 0.36.0 — docs/notifications-harmonization.md §4.2: the notification cards. The push
    // and device words follow keksdose's reviewed German, formal.
    notifications: {
      typesTitle: "Benachrichtigungen zu",
      typesDescription: "Wählen Sie, worüber Sie benachrichtigt werden, und wie.",
      channelApp: "In der App",
      channelPush: "Push",
      channelEmail: "E-Mail",
      emailUnverified: "Bestätigen Sie Ihre Adresse, um diese zu erhalten.",
      digestCadence: "Häufigkeit",
      digestWeekly: "Wöchentlich",
      digestMonthly: "Monatlich",
      typesLoading: "Benachrichtigungseinstellungen werden geladen…",
      typesEmpty: "Für dieses Konto gibt es keine Benachrichtigungen.",
      quietTitle: "Ruhezeiten",
      quietDescription: (inbox, held) =>
        held
          ? inbox
            ? "Push-Benachrichtigungen warten in diesem Zeitfenster und kommen, sobald es endet. Im Posteingang kommen sie sofort an."
            : "Push-Benachrichtigungen warten in diesem Zeitfenster und kommen, sobald es endet."
          : inbox
            ? "In diesem Zeitfenster kommen keine Push-Benachrichtigungen. Im Posteingang kommen sie trotzdem an."
            : "In diesem Zeitfenster kommen keine Push-Benachrichtigungen.",
      quietZone: (zone) => `In Ihrer Zeitzone (${zone}), die sich nach dem zuletzt verwendeten Gerät richtet.`,
      quietFrom: "Von",
      quietUntil: "Bis",
      quietIncomplete: "Legen Sie eine Start- und eine Endzeit fest. Ruhezeiten gelten erst, wenn beide gesetzt sind.",
      regions: {
        Africa: "Afrika",
        America: "Amerika",
        Antarctica: "Antarktis",
        Arctic: "Arktis",
        Asia: "Asien",
        Atlantic: "Atlantik",
        Australia: "Australien",
        Europe: "Europa",
        Indian: "Indischer Ozean",
        Pacific: "Pazifik",
      },
      pushTitle: "Push-Benachrichtigungen",
      pushDescription: "Benachrichtigungen auf diesem Gerät, auch wenn die App geschlossen ist.",
      unsupported: "Dieser Browser unterstützt keine Push-Benachrichtigungen.",
      iosInstall: (app) =>
        `Fügen Sie ${app} auf dem iPhone oder iPad zuerst zum Home-Bildschirm hinzu: iOS stellt Benachrichtigungen nur der installierten App zu.`,
      notConfigured: "Push-Benachrichtigungen sind auf diesem Server nicht eingerichtet.",
      blocked: "Benachrichtigungen sind in den Einstellungen dieses Browsers blockiert.",
      on: "Benachrichtigungen sind für dieses Gerät eingeschaltet.",
      off: "Benachrichtigungen sind für dieses Gerät ausgeschaltet.",
      otherAccount:
        "Dieser Browser erhält Benachrichtigungen für ein anderes Konto. Schalten Sie sie hier ein, um sie für das angemeldete Konto zu erhalten.",
      sharedComputer:
        "Auf einem gemeinsam genutzten Computer nicht verfügbar: Dieser Browser würde Ihre Benachrichtigungen auch dann noch erhalten, wenn Sie nicht mehr da sind.",
      enable: "Benachrichtigungen einschalten",
      disable: "Ausschalten",
      sendTest: "Test senden",
      enableFailed: "Benachrichtigungen konnten nicht eingeschaltet werden.",
      noServiceWorker:
        "Der Service Worker der App ist nicht erreichbar. Laden Sie die Seite neu und versuchen Sie es erneut.",
      pushTimeout:
        "Der Push-Dienst des Browsers antwortet nicht. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      testSent: (count) => (count === 1 ? `Test an ${n(count)} Gerät gesendet` : `Test an ${n(count)} Geräte gesendet`),
      testNone: "Kein Gerät hat den Test angenommen. Schalten Sie zuerst die Benachrichtigungen für dieses Gerät ein.",
      testFailed: "Die Test-Benachrichtigung konnte nicht gesendet werden.",
      explainerTitle: "Benachrichtigungen einschalten?",
      explainerBody: (app) =>
        `${app} sendet nur Benachrichtigungen zu dem, was Sie auswählen, und Sie können sie jederzeit ausschalten.`,
      explainerHint: "Als Nächstes fragt Ihr Browser nach der Berechtigung.",
      explainerContinue: "Weiter",
      devicesTitle: "Benachrichtigungsgeräte",
      devicesDescription:
        "Alle Geräte, die Push-Benachrichtigungen für Ihr Konto erhalten. Entfernen Sie die, die Sie nicht mehr nutzen.",
      devicesLoading: "Geräte werden geladen…",
      devicesEmpty: "Noch kein Gerät erhält Benachrichtigungen.",
      unknownDevice: "Unbekanntes Gerät",
      thisDevice: "Dieses Gerät",
      added: (date) => `Hinzugefügt am ${date}`,
      lastDelivery: (date) => `Letzte Zustellung am ${date}`,
      noDelivery: "Noch keine Zustellung",
      failures: (count) =>
        count === 1
          ? `${n(count)} fehlgeschlagene Zustellung in Folge`
          : `${n(count)} fehlgeschlagene Zustellungen in Folge`,
      remove: "Entfernen",
      // Starts with `remove`, the button's visible text, for voice control.
      removeItem: (device) => `Entfernen: ${device}`,
      removePrompt: "Keine Benachrichtigungen mehr an dieses Gerät senden?",
      deviceTypes: "Arten auf diesem Gerät",
      deviceTypesDescription: "Schalten Sie eine Art aus, um sie nur auf diesem Gerät stummzuschalten.",
      deviceTypesEmpty: "Für keine Art sind Push-Benachrichtigungen eingeschaltet.",
      inboxTitle: "Posteingang",
      inboxLoading: "Benachrichtigungen werden geladen…",
      inboxEmpty: "Alles gelesen – nichts Neues.",
      markAllRead: "Alle als gelesen markieren",
      clearAll: "Alle löschen",
      clearPrompt: "Alle Benachrichtigungen aus Ihrem Posteingang löschen?",
      showMore: "Mehr anzeigen",
      bellLabel: "Benachrichtigungen",
      bellUnread: (count) => `${n(count)} ungelesen`,
      allNotifications: "Alle Benachrichtigungen",
      unsubscribeTitle: "E-Mail-Benachrichtigungen",
      unsubscribeAbout: (type) => `Sie erhalten E-Mails zu: ${type}.`,
      unsubscribeGeneric: "Sie erhalten Benachrichtigungs-E-Mails.",
      stopThese: "Diese E-Mails abbestellen",
      stopAll: (app) => `Alle Benachrichtigungs-E-Mails von ${app} abbestellen`,
      stoppedThese: "Erledigt. Sie erhalten diese E-Mails nicht mehr.",
      stoppedAll: (app) => `Erledigt. Sie erhalten keine Benachrichtigungs-E-Mails von ${app} mehr.`,
      accountMail: "E-Mails zu Ihrem Konto erhalten Sie weiterhin.",
      turnBackOn: "Sie können sie jederzeit in den Einstellungen wieder einschalten.",
      stoppedHint: (accountMail, turnBackOn) => `${accountMail} ${turnBackOn}`,
      openSettings: "Einstellungen öffnen",
      invalidLink:
        "Dieser Link funktioniert nicht mehr. Sie können E-Mails stattdessen in den Einstellungen abbestellen.",
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    sessions: {
      title: "Sitzungen",
      description:
        "Auf einem Gerät angemeldet, das Sie nicht mehr nutzen oder dem Sie nicht trauen? Melden Sie sich überall ab.",
      signOutEverywhere: "Überall abmelden…",
      signOutEverywherePrompt:
        "Damit enden alle Sitzungen, auch diese: Sie werden auch auf diesem Gerät abgemeldet und melden sich hier neu an.",
      confirmSignOutEverywhere: "Überall abmelden",
      list: "Wo Sie angemeldet sind",
      loading: "Sitzungen werden geladen…",
      empty: "Keine Sitzungen vorhanden.",
      current: "Dieses Gerät",
      unknownDevice: "Unbekanntes Gerät",
      // A colon: `when` is either "vor 3 Stunden" or a date.
      lastActive: (when) => `Zuletzt aktiv: ${when}`,
      ip: (address) => `IP ${address}`,
      revoke: "Abmelden",
      // Starts with `revoke`, the button's visible text, for voice control.
      revokeItem: (device) => `Abmelden: ${device}`,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    deleteAccount: {
      title: "Konto löschen",
      afterDays: (days) =>
        days === 1
          ? "Ihr Konto wird sofort deaktiviert und 1 Tag später endgültig gelöscht."
          : `Ihr Konto wird sofort deaktiviert und ${n(days)} Tage später endgültig gelöscht.`,
      operator: "Ihr Konto wird sofort deaktiviert und anschließend vom Betreiber endgültig gelöscht.",
      arm: "Konto löschen…",
      prompt: "Sie werden auf allen Geräten abgemeldet, und Ihr Konto kann nicht mehr verwendet werden.",
      handOver: (count) =>
        count === 1
          ? "1 Element, das andere sehen können, geht an einen Administrator über."
          : `${n(count)} Elemente, die andere sehen können, gehen an einen Administrator über.`,
      confirm: "Mein Konto löschen",
      done: "Ihr Konto ist deaktiviert. Sie werden abgemeldet.",
      requested:
        "Ihr Antrag auf Löschung des Kontos ist eingegangen. Das Konto ist deaktiviert, und Sie sind auf allen Geräten abgemeldet.",
      wrongPassword: "Das Passwort ist falsch.",
      confirmationMismatch: "Das ist nicht die Adresse Ihres Kontos.",
      lastAdmin:
        "Ihr Konto ist das letzte mit Administratorrechten. Geben Sie zuerst einem anderen Konto Administratorrechte.",
      lastAdminOf: (companies) =>
        `Ihr Konto ist das letzte mit Administratorrechten bei ${companies}. Geben Sie dort zuerst einem anderen Konto Administratorrechte.`,
      // keksdose's "Haushalt".
      householdHasMembers:
        "Ihr Haushalt hat weitere Mitglieder, deshalb kann das Konto hier nicht gelöscht werden. Bitte schreiben Sie dem Betreiber.",
      rateLimited,
      failed: "Ihr Konto konnte nicht gelöscht werden. Bitte versuchen Sie es erneut.",
    },
    dataExport: {
      title: "Ihre Daten exportieren",
      description: "Laden Sie eine Kopie der Daten Ihres Kontos als JSON-Datei herunter.",
      download: "Meine Daten herunterladen",
      started: "Ihr Download hat begonnen.",
      saveAgain: "Nicht gestartet? Datei speichern",
      rateLimited: (seconds) =>
        seconds && seconds > 0
          ? `Sie haben Ihre Daten gerade erst exportiert. Versuchen Sie es in ${wait(seconds)} erneut.`
          : "Sie haben Ihre Daten gerade erst exportiert. Bitte versuchen Sie es in einer Minute erneut.",
      failed: "Der Export ist fehlgeschlagen. Bitte versuchen Sie es erneut.",
    },
    userRoster: {
      name: "Name",
      email: "E-Mail",
      role: "Rolle",
      state: "Status",
      created: "Erstellt",
      lastLogin: "Letzte Anmeldung",
      never: "Nie",
      actions: "Aktionen",
      actionsFor: (name) => `Aktionen für ${name}`,
    },
    roleSelect: {
      label: "Rolle",
      rolesLegend: "Rollen",
      roleOf: (name) => `Rolle von ${name}`,
      lockedLastAdmin: "Das letzte aktive Konto mit Administratorrechten behält diese Rolle.",
      lockedSelf: "Ihre eigene Rolle können Sie nicht ändern.",
      notForLastAdmin: "nicht für das letzte Administratorkonto",
      notForSelf: "nicht für Ihr eigenes Konto",
      unavailable: (role, reason) => `${role} (${reason})`,
    },
    reviewerScope: {
      languages: "Sprachen",
      hint: "Kreuzen Sie die Sprachen an, die diese Person prüft.",
      none: "Keine Sprache: Beim Speichern wird die Prüfrolle entzogen.",
      areas: "Beschränken auf",
      legalOnly: "Nur die rechtlichen Seiten",
      legalOnlyHint:
        "Impressum, Datenschutzerklärung und Nutzungsbedingungen – für eine Juristin oder einen Juristen statt für Muttersprachler.",
      failed: "Die Prüfrolle konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
    },
    adminAction: {
      confirm: "Bestätigen",
      cancel: "Abbrechen",
      close: "Schließen",
      lastAdmin:
        "Dies ist das letzte aktive Konto mit Administratorrechten. Geben Sie zuerst einem anderen Konto Administratorrechte.",
      self: "Mit Ihrem eigenen Konto ist das nicht möglich.",
      confirmationMismatch: "Die Adresse passt nicht zu diesem Konto. Prüfen Sie, bei welchem Konto Sie sind.",
      otherCompanies:
        "Dieses Konto gehört auch zu anderen Unternehmen, deshalb kann nur der Plattformbetreiber das tun. Sie können es stattdessen aus diesem Unternehmen entfernen.",
      removeFromCompany: "Aus dem Unternehmen entfernen",
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    adminActionLog: {
      title: "Admin-Aktionen",
      empty: "Noch keine Admin-Aktionen.",
      loading: "Wird geladen…",
      // "durch", not "von": it takes the accusative, so `erased` ("ein gelöschtes Konto")
      // reads right both on its own and after it.
      by: (actor) => `durch ${actor}`,
      bySelf: "durch die Person selbst",
      automatic: "automatisch",
      erased: "ein gelöschtes Konto",
      filteredTo: (target) => `Nur ${target}`,
      showAll: "Alle Aktionen zeigen",
      filterBy: (target) => `Nur Aktionen zu ${target} zeigen`,
      notSent: "E-Mail nicht gesendet",
      reviewerNone: "Keine Prüfrolle mehr",
      actions: {
        deactivate: "Deaktiviert",
        reactivate: "Reaktiviert",
        role: "Rolle geändert",
        password_change_require: "Neues Passwort verlangt",
        password_change_withdraw: "Passwortforderung zurückgenommen",
        two_factor_reset: "Zwei-Faktor-Anmeldung zurückgesetzt",
        mail_verification: "Bestätigungsmail gesendet",
        mail_reset: "Mail zum Zurücksetzen des Passworts gesendet",
        reviewer: "Prüfrolle geändert",
        invite: "Eingeladen",
        invite_resend: "Einladung erneut gesendet",
        invite_revoke: "Einladung zurückgezogen",
        transfer: "Arbeit übergeben",
        deletion_request: "Löschung beantragt",
        deletion_cancel: "Löschung aufgehoben",
        erase: "Konto endgültig gelöscht",
        plan: "Tarif geändert",
      },
      // 0.34 (§11.5): whole phrases per noun. `team` in Kurvenschmiede's own words ("Team
      // angelegt", "aufnehmen"), `budget` in keksdose's, `company` with the string
      // `actions.membership_remove` held until 0.34.
      renamedFromTo: (from, to) => `von ${from} in ${to}`,
      groupActions: {
        group: {
          group_create: "Gruppe erstellt",
          group_rename: "Gruppe umbenannt",
          group_delete: "Gruppe gelöscht",
          group_deactivate: "Gruppe deaktiviert",
          group_reactivate: "Gruppe reaktiviert",
          membership_add: "Zur Gruppe hinzugefügt",
          membership_role: "Rolle in der Gruppe geändert",
          membership_remove: "Aus der Gruppe entfernt",
          deleted: "eine gelöschte Gruppe",
        },
        team: {
          group_create: "Team angelegt",
          group_rename: "Team umbenannt",
          group_delete: "Team gelöscht",
          group_deactivate: "Team deaktiviert",
          group_reactivate: "Team reaktiviert",
          membership_add: "Ins Team aufgenommen",
          membership_role: "Rolle im Team geändert",
          membership_remove: "Aus dem Team entfernt",
          deleted: "ein gelöschtes Team",
        },
        company: {
          group_create: "Unternehmen erstellt",
          group_rename: "Unternehmen umbenannt",
          group_delete: "Unternehmen gelöscht",
          group_deactivate: "Unternehmen deaktiviert",
          group_reactivate: "Unternehmen reaktiviert",
          membership_add: "Zum Unternehmen hinzugefügt",
          membership_role: "Rolle im Unternehmen geändert",
          membership_remove: "Aus dem Unternehmen entfernt",
          deleted: "ein gelöschtes Unternehmen",
        },
        budget: {
          group_create: "Budget erstellt",
          group_rename: "Budget umbenannt",
          group_delete: "Budget gelöscht",
          group_deactivate: "Budget deaktiviert",
          group_reactivate: "Budget reaktiviert",
          membership_add: "Zum Budget hinzugefügt",
          membership_role: "Rolle im Budget geändert",
          membership_remove: "Aus dem Budget entfernt",
          deleted: "ein gelöschtes Budget",
        },
      },
    },
    transferOwnership: {
      title: (name) => `Arbeit von ${name} übergeben`,
      body: "Alles, was diesem Konto gehört, geht in einem Schritt an das gewählte Konto.",
      recipient: "Übergeben an",
      choose: "Konto wählen…",
      chooseFirst: "Wählen Sie, wer die Arbeit erhält",
      confirm: "Übergeben",
      deactivated: "deaktiviert",
      self: "dasselbe Konto",
      unavailable: (account, reason) => `${account} (${reason})`,
      noCandidates: "Kein anderes Konto kann sie erhalten.",
    },
    invitations: {
      email: "E-Mail-Adresse",
      invalidEmail: "Bitte eine vollständige E-Mail-Adresse eingeben.",
      role: "Rolle",
      scope: "Bereich",
      scopeNone: "Keiner",
      language: "Sprache der Einladung",
      note: "Notiz",
      invite: "Einladen",
      listTitle: "Einladungen",
      empty: "Noch niemand ist eingeladen.",
      loading: "Wird geladen…",
      status: { open: "Offen", accepted: "Angenommen", expired: "Abgelaufen", revoked: "Zurückgezogen" },
      sent: (date) => `Gesendet am ${date}`,
      // kastlan's "Gültig bis".
      expires: (date) => `Gültig bis ${date}`,
      invitedBy: (name) => `von ${name}`,
      resend: (email) => `${email} einen neuen Link senden`,
      copyLink: "Einladungslink kopieren",
      revoke: (email) => `Einladung an ${email} zurückziehen`,
      consoleHint:
        "Dieser Server verschickt keine Mails – sie werden ins Server-Log geschrieben. Kopieren Sie jeden Einladungslink hier und geben Sie ihn selbst weiter: Er wird nur einmal angezeigt.",
      linkReady: (email) => `Der Einladungslink für ${email}, nur dieses eine Mal angezeigt:`,
      notSent: (email) => `${email} ist eingeladen, aber die Mail konnte nicht gesendet werden. Senden Sie sie erneut.`,
      sentAgain: (email) => `${email} hatte schon eine Einladung. Sie wurde mit einem neuen Link erneut gesendet.`,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    characterCount: {
      // "Zeichen" is the same in singular and plural.
      count: (used, max) => `${n(used)} von ${n(max)} Zeichen`,
      remaining: (left) => `Noch ${n(left)} Zeichen`,
      limitReached: "Zeichenlimit erreicht",
    },
    countrySelect: {
      country: "Land",
      search: "Land suchen",
      others: "Weitere Länder",
    },
    inlineEdit: {
      edit: (label) => `${label} bearbeiten`,
      failed: "Die Änderung konnte nicht gespeichert werden.",
      empty: "Leer",
    },
    ibanInput: {
      format: "Eine IBAN beginnt mit einem Ländercode aus zwei Buchstaben und zwei Prüfziffern.",
      country: (code) => `„${code}“ ist kein Ländercode einer IBAN.`,
      length: (actual, expected) => `Eine IBAN aus diesem Land hat ${n(expected)} Zeichen – diese hat ${n(actual)}.`,
      checksum: "Die Prüfziffern stimmen nicht – vermutlich ist ein Zeichen falsch eingegeben.",
      qrRequired: "Dies ist eine reguläre IBAN. Eine QR-Rechnung braucht die QR-IBAN des Kontos.",
      qrNotAllowed:
        "Dies ist eine QR-IBAN, die nur Zahlungen mit QR-Rechnung empfängt. Geben Sie die reguläre IBAN des Kontos ein.",
    },
    phoneInput: {
      countryCode: "Ländervorwahl",
      other: "Andere",
    },
    columnMapper: {
      paste: "Tabelle einfügen",
      pasteHint:
        "Die Zeilen aus einer Tabellenkalkulation kopieren und hier einfügen – oder eine CSV- oder Textdatei hier ablegen.",
      chooseFile: "Datei auswählen",
      readError: (name) => `„${name}“ konnte nicht gelesen werden`,
      headerRow: "Die erste Zeile enthält die Spaltennamen",
      summary: (columns, rows) =>
        `${n(columns)} ${columns === 1 ? "Spalte" : "Spalten"}, ${n(rows)} ${rows === 1 ? "Zeile" : "Zeilen"}`,
      // Fragments of the summary line ("3 Spalten, 120 Zeilen · durch Semikolons getrennt").
      separatorSemicolon: "durch Semikolons getrennt",
      separatorComma: "durch Kommas getrennt",
      separatorTab: "durch Tabulatoren getrennt",
      separatorSpace: "durch Leerzeichen getrennt",
      // The examples stay as written: they show the convention, not the reader's locale.
      decimalComma: "Dezimalkomma (1,5)",
      decimalPoint: "Dezimalpunkt (1.5)",
      unreadCount: (count) =>
        count === 1 ? "1 Zeile konnte nicht gelesen werden" : `${n(count)} Zeilen konnten nicht gelesen werden`,
      // A line number is a position, not a count: unformatted, as `measuredGrid.lineError`.
      unreadLine: (line) => `Zeile ${line} konnte nicht gelesen werden`,
      unreadMore: (count) => `…und ${n(count)} weitere`,
      noRows: "Keine Zeile dieses Textes lässt sich als Tabellenzeile lesen.",
      table: "Spaltenzuordnung",
      columnN: (column) => `Spalte ${column}`,
      roleOf: (column) => `Was enthält die Spalte „${column}“?`,
      ignore: "Ignorieren",
      requiredRole: (role) => `${role} (erforderlich)`,
      requiredRoleShort: (role) => `${role} *`,
      previewOf: (shown, total) =>
        shown === 1 ? `Die erste von ${n(total)} Zeilen` : `Die ersten ${n(shown)} von ${n(total)} Zeilen`,
      // `roles` arrives joined with "oder" ("Soll oder Haben").
      oneOf: (roles) => `entweder ${roles}`,
      missing: (roles) => `Noch erforderlich: ${roles}.`,
    },
    translationReview: {
      statusMissing: "Fehlt",
      statusUnreviewed: "Ungeprüft",
      statusChanged: "Seit der Prüfung geändert",
      statusNeedsChange: "Änderung nötig",
      statusApproved: "Bestätigt",
      statusFilter: "Status",
      all: "Alle",
      filterCount: (label, count) => `${label} · ${n(count)}`,
      source: "Texte",
      allSources: "Alle Texte",
      namespace: "Bereich",
      allNamespaces: "Alle Bereiche",
      search: "Schlüssel und Texte durchsuchen",
      placeholdersOnly: (count) => `Nur Platzhalter-Probleme (${n(count)})`,
      placeholderChip: "Platzhalter",
      key: "Schlüssel",
      statusColumn: "Status",
      empty: "Keine Texte passen zu diesen Filtern.",
      missingText: "Fehlt in dieser Sprache",
      progress: (approved, total) => `${n(approved)} von ${n(total)} bestätigt`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      locales: "Sprachen",
      approve: "Bestätigen",
      flag: "Änderung nötig",
      suggest: "Übersetzung vorschlagen",
      flagRow: "Zur Änderung markieren…",
      suggestRow: "Übersetzung ergänzen…",
      reset: "Als ungeprüft markieren",
      cancel: "Abbrechen",
      approveSelected: "Auswahl bestätigen",
      resetSelected: "Auswahl als ungeprüft markieren",
      selectShown: "Alle angezeigten auswählen",
      changedSince: "Dieser Text wurde nach der Prüfung geändert. Bitte lesen Sie ihn noch einmal.",
      reviewedWording: "Wortlaut bei der Prüfung",
      reviewedReference: "Vorlage bei der Prüfung",
      placeholderMismatch: (reference, text) =>
        `Die Platzhalter weichen von der Vorlage ab – Vorlage: ${reference}; dieser Text: ${text}. Die App setzt dort Werte ein, deshalb müssen sie genau so bleiben.`,
      lastApproved: (name, date) => `Bestätigt von ${name} am ${date}`,
      lastFlagged: (name, date) => `Als änderungsbedürftig markiert von ${name} am ${date}`,
      // Dative, after "von": "Bestätigt von einem gelöschten Konto".
      erasedReviewer: "einem gelöschten Konto",
      suggestion: "Bessere Formulierung",
      translation: "Übersetzung",
      note: "Notiz (optional)",
      notePlaceholder: "Was falsch ist oder worauf zu achten ist",
      readOnly: "Sie können diese Sprache lesen, aber nicht prüfen.",
      scope: (areas) => `Ihre Prüfung ist beschränkt auf: ${areas}.`,
      exportCorrections: (count) => `Korrekturen exportieren (${n(count)})`,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
      approvedToast: (count) => (count === 1 ? "Text bestätigt" : `${n(count)} Texte bestätigt`),
      clearedToast: (count) =>
        count === 1 ? "Text als ungeprüft markiert" : `${n(count)} Texte als ungeprüft markiert`,
      groupCount: (unreviewed, total) => `${n(unreviewed)} ungeprüft / ${n(total)}`,
      approveGroup: (count) => `Ungeprüfte bestätigen (${n(count)})`,
      // The group's name quoted, as `columnMapper.roleOf`'s column: it is often a key
      // ("billing"), which unquoted would read as part of the sentence.
      confirmGroup: (count, group) =>
        count === 1
          ? `Den ungeprüften Text in „${group}“ bestätigen?`
          : `Alle ${n(count)} ungeprüften Texte in „${group}“ bestätigen – auch die nicht angezeigten?`,
    },
    // 0.31.0 — docs/settings-harmonization.md §4.3 and docs/landing-demo-harmonization.md
    // §4–§5: the settings shell, the landing page's generic words and the demo. The group
    // names are the contracts' ("Darstellung", "Konto", "Sicherheit", "Benachrichtigungen",
    // "Daten"); the help lines name things as `accountSettings`, `sessions` and
    // `dataExport` do. Formal "Sie".
    settings: {
      title: "Einstellungen",
      search: "Einstellungen durchsuchen",
      searchPlaceholder: "Einstellungen durchsuchen…",
      results: "Passende Einstellungen",
      noMatches: (query) => `Keine Einstellung passt zu „${query}“.`,
      // As `commandPalette.clear`.
      clearSearch: "Suche löschen",
      back: "Zurück zu den Einstellungen",
      sections: "Einstellungsbereiche",
      // "Treffer" is the same in singular and plural.
      matchCount: (count) => `${n(count)} Treffer`,
      groups: {
        appearance: {
          title: "Darstellung",
          // "Theme", as `topBar.theme`.
          help: "Sprache, Theme und wie die App auf diesem Gerät aussieht.",
        },
        account: {
          title: "Konto",
          help: "Ihr Profil und Ihre E-Mail-Adresse.",
        },
        security: {
          title: "Sicherheit",
          help: "Wie Sie sich anmelden und wo Sie angemeldet sind.",
        },
        notifications: {
          title: "Benachrichtigungen",
          help: "Worüber Sie informiert werden, wann und auf welchen Geräten.",
        },
        data: {
          title: "Daten",
          help: "Ihre Daten exportieren oder zusammen mit Ihrem Konto löschen.",
        },
      },
    },
    landing: {
      signIn: "Anmelden",
      requestAccess: "Zugang anfragen",
      getStarted: "Jetzt starten",
      tryDemo: "Demo ausprobieren",
      openApp: "App öffnen",
      continueDemo: "Demo fortsetzen",
      beta: "Beta",
      // Plain text: a mail's subject and body lines, never HTML.
      accessSubject: (app) => (app ? `Zugang zu ${app}` : "Zugangsanfrage"),
      accessName: "Name:",
      // "Unternehmen", as `companySwitcher`.
      accessCompany: "Unternehmen:",
      accessUse: "Wofür Sie die App nutzen möchten:",
      siteNavLabel: "Weitere Seiten",
    },
    demo: {
      starting: "Demo wird gestartet…",
      rateLimited: (minutes) =>
        minutes
          ? `Zu viele Demos aus diesem Netzwerk. Versuchen Sie es in ${n(minutes)} min erneut.`
          : "Zu viele Demos aus diesem Netzwerk. Versuchen Sie es später erneut.",
      capacity: "Die Demo ist gerade ausgelastet. Versuchen Sie es später erneut.",
      unavailable: "Die Demo ist gerade nicht verfügbar.",
      failed: "Die Demo konnte nicht gestartet werden. Bitte versuchen Sie es erneut.",
      // As `legal.backHome`.
      backToStart: "Zurück zur Startseite",
      hoursLeft: (hours, minutes) => `Demo · noch ${n(hours)} h ${n(minutes)} min`,
      minutesLeft: (minutes) => `Demo · noch ${n(minutes)} min`,
      badge: "Demo",
      readOnly: "Sie sehen Beispieldaten. Änderungen sind nicht möglich.",
      sandbox: "Was Sie selbst anlegen, wird gelöscht, wenn die Demo endet.",
      details: "Demo-Details",
      writeLocked: "In der Demo nicht möglich.",
      endedTitle: "Die Demo ist beendet",
      endedReadOnly: "Die Beispieldaten werden regelmäßig zurückgesetzt.",
      endedSandbox:
        "Die Beispieldaten werden regelmäßig zurückgesetzt; was Sie in der Demo selbst angelegt haben, wird gelöscht.",
      restart: "Neue Demo starten",
    },
    // 0.32.0 — docs/billing-harmonization.md §7, §10 and §12.24: "Tarif" is what is
    // bought (Free, Pro), "Abonnement" the standing arrangement and the settings group.
    // Formal "Sie".
    billing: {
      group: "Abonnement",
      plans: "Tarife",
      interval: "Abrechnungszeitraum",
      yearly: "Jährlich",
      monthly: "Monatlich",
      // As `currency.currency`.
      currency: "Währung",
      perYear: "pro Jahr",
      perMonth: "pro Monat",
      // The Swiss abbreviation (§12.17).
      vatIncluded: "inkl. MWST",
      free: "Kostenlos",
      notOffered: "Für diesen Abrechnungszeitraum nicht erhältlich",
      // As `progressBar.unlimited`.
      unlimited: "Unbegrenzt",
      limits: "Limits",
      features: "Inbegriffen",
      current: "Aktueller Tarif",
      choose: (plan) => `${plan} wählen`,
      upgrade: (plan) => `Auf ${plan} upgraden`,
      downgrade: (plan) => `Auf ${plan} wechseln`,
      isCurrent: "Das ist Ihr aktueller Tarif.",
      pickFirst: "Wählen Sie zuerst einen Tarif.",
      status: {
        trialing: "Testphase",
        active: "Aktiv",
        past_due: "Zahlung überfällig",
        canceled: "Gekündigt",
        // As `invitations.status.expired`.
        expired: "Abgelaufen",
        // Not "Kostenlos", the price of the Free plan: free by the operator's grant.
        comped: "Kostenlos gewährt",
      },
      // 0.55 (§7, Marcel 2026-11-04): the standing line. keksdose's reviewed de-CH
      // (`billing.trial_until`, …); `ended` is the first sentence of `planEnded`, and
      // "Die Zahlung ist fehlgeschlagen" as `paymentFailedAskBuyer`.
      standing: {
        ended: "Ihr Tarif ist abgelaufen.",
        pastDue:
          "Die Zahlung ist fehlgeschlagen – wir versuchen es erneut. Ihr Tarif bleibt in der Zwischenzeit aktiv.",
        trialUntil: (date) => `Testphase bis ${date}`,
        freeUntil: (date) => `Kostenlos bis ${date}`,
        free: "Kostenlos, ohne Enddatum",
        endsOn: (date) => `Endet am ${date}`,
        renewsOn: (date) => `Verlängert sich am ${date}`,
      },
      trialEnding: (days) =>
        `Ihre Testphase endet ${inDays(days)}. Danach können Sie weiterhin alles ansehen, für Änderungen brauchen Sie aber einen Tarif.`,
      grantEnding: (days) =>
        `Ihr kostenloser Zugang endet ${inDays(days)}. Danach können Sie weiterhin alles ansehen, für Änderungen brauchen Sie aber einen Tarif.`,
      paymentFailed:
        "Ihre letzte Zahlung ist nicht durchgegangen. Aktualisieren Sie Ihre Zahlungsmethode, um Ihren Tarif zu behalten.",
      planEnded:
        "Ihr Tarif ist abgelaufen. Sie können weiterhin alles ansehen und exportieren; wählen Sie einen Tarif, um wieder Änderungen vorzunehmen.",
      // "Nur angesehen", as `writeLock.reason` ("Nur zum Ansehen"). Never why: the owner's
      // payment status is the owner's personal data (§12.6).
      guestReadOnly: (item) =>
        item
          ? `„${item}“ kann vorerst nur angesehen werden; der Eigentümer kann diese Einschränkung aufheben.`
          : "Dies kann vorerst nur angesehen werden; der Eigentümer kann diese Einschränkung aufheben.",
      processing:
        "Ihre Zahlung wird verarbeitet. Ihr Tarif beginnt, sobald sie bestätigt ist; diese Seite aktualisiert sich von selbst.",
      choosePlan: "Tarif wählen",
      updatePayment: "Zahlungsmethode aktualisieren",
      // 0.42 (§16.7 A): for an admin who isn't the buyer. "Das Admin-Konto", which gives the
      // reader no gender.
      paymentFailedAskBuyer: (buyer) =>
        buyer
          ? `Die Zahlung ist fehlgeschlagen. ${buyer} kann die Zahlungsmethode aktualisieren.`
          : "Die Zahlung ist fehlgeschlagen. Die Zahlungsmethode kann über das Admin-Konto aktualisiert werden, mit dem das Abonnement abgeschlossen wurde.",
      checkAgain: "Erneut prüfen",
      lockReason: "Ihr Tarif ist abgelaufen. Wählen Sie einen Tarif, um wieder Änderungen vorzunehmen.",
      // As `characterCount.limitReached` ("Zeichenlimit erreicht").
      limitReached: "Tariflimit erreicht",
      limitUpgrade: "Um mehr hinzuzufügen, wählen Sie einen Tarif mit einem höheren Limit.",
      limitContact: "Um mehr hinzuzufügen, fragen Sie uns nach einem höheren Limit.",
      askForMore: "Mehr anfragen",
      // Both figures arrive formatted.
      usage: (used, limit) => `${used} von ${limit}`,
      contactSubject: (dimension) => `Tariflimit: ${dimension}`,
      // The toast's figure line (§14.11) and the plan change's over-limit lines (§14.12).
      limitUsageLine: (dimension, used, limit) => `${dimension}: ${used} von ${limit}`,
      manage: "Zahlung und Rechnungen",
      // §312k BGB: the button that leads to the cancellation says exactly this (§12.26).
      cancel: "Verträge hier kündigen",
      // §14.5: no customer at the provider yet, so no portal to open.
      notAtProvider:
        "Noch nichts zu verwalten. Zahlungen und Rechnungen erscheinen hier, sobald Sie einen kostenpflichtigen Tarif haben.",
      // §14.4: the pay page's lines, built into its bundle. "Bezahlvorgang", Paddle's own
      // German for its checkout.
      payOpening: "Der sichere Bezahlvorgang wird geöffnet…",
      payNothing: "Hier ist nichts zu bezahlen. Um einen Tarif zu wählen, kehren Sie zur App zurück.",
      payFailed:
        "Der Bezahlvorgang konnte nicht geöffnet werden. Bitte kehren Sie zurück und versuchen Sie es gleich noch einmal.",
      payBack:
        "Der Bezahlvorgang wurde geschlossen. Sie können zurückkehren oder diese Seite neu laden, um ihn wieder zu öffnen.",
      payDone: "Zahlung abgeschlossen. Sie können diese Seite schließen.",
      // 0.39 (§15.2.10): PlanSwitchConfirm.
      switchTitle: "Tarif ändern",
      switchFromTo: (from, to) => `Von ${from} zu ${to}`,
      switchChargedNow: "Jetzt belastet",
      switchCredited: "Gutschrift auf die nächsten Belastungen",
      switchNextCharge: (date) => `Nächste Belastung am ${date}`,
      switchConfirm: "Tarif ändern",
      // 0.42 (§16): the portal for the buyer only, the in-app cancel, the grant warning.
      buyerHolds: (buyer) =>
        buyer
          ? `Zahlungsmethode und Rechnungen liegen bei ${buyer}: Das Abonnement wurde über dieses Konto abgeschlossen.`
          : "Zahlungsmethode und Rechnungen liegen beim Admin-Konto, mit dem das Abonnement abgeschlossen wurde.",
      cancelConfirmTitle: "Abonnement kündigen",
      cancelConfirmBody: (date) => `Ihr Abonnement endet am ${date}. Bis dahin funktioniert alles wie bisher.`,
      // §312k BGB: the confirmation button says exactly this.
      cancelConfirmAction: "Jetzt kündigen",
      keepSubscription: "Abonnement behalten",
      portalOpensNewTab: (provider, app) =>
        `Zahlung und Rechnungen öffnen sich bei ${provider} in einem neuen Tab; ${app ? `${app} bleibt hier offen` : "diese Seite bleibt offen"}.`,
      grantWarningTitle: "Ihr kostenloser Zugang läuft weiter",
      grantWarningBody:
        "Ihr kostenloser Zugang hat kein Enddatum. Solange er läuft, ändert ein Kauf Ihren Tarif nicht: Sie würden für einen Tarif bezahlen, der nicht gilt.",
      grantWarningAction: "Trotzdem kaufen",
      waitingChanges: (count) =>
        count === 1 ? `${n(count)} Änderung wartet auf einen Tarif` : `${n(count)} Änderungen warten auf einen Tarif`,
      // "Verwerfen", as `wizard.cancelConfirmLabel`.
      discardWaiting: "Wartende Änderungen verwerfen",
      notConfigured: "Zahlungen sind noch nicht eingerichtet. Bitte versuchen Sie es später noch einmal.",
      disabled: "Abonnements sind hier nicht verfügbar.",
      // §14.2: server-kit 0.7's refusals. "Zahlung und Rechnungen", as `manage`.
      providerUnavailable:
        "Der Zahlungsanbieter ist gerade nicht erreichbar. Bitte versuchen Sie es gleich noch einmal.",
      alreadySubscribed: "Sie haben bereits ein Abonnement. Ändern Sie Ihren Tarif oben.",
      planNotSold:
        "Dieser Tarif ist für diesen Abrechnungszeitraum oder diese Währung nicht erhältlich. Bitte wählen Sie einen anderen.",
      // 0.39 (§15.2.10): the plan switch's refusals.
      notSubscribed: "Es läuft kein Abonnement, das sich ändern ließe. Wählen Sie einen Tarif, um eines abzuschließen.",
      planUnchanged: "Das ist bereits Ihr Tarif. Wählen Sie einen anderen Tarif oder Abrechnungszeitraum.",
    },
    // 0.33.0 — docs/billing-harmonization.md §14.12: the operator's plan parts, "Tarif" as
    // in `billing`; keksdose's reviewed admin wording where it had one.
    planChange: {
      column: "Tarif",
      title: "Tarif ändern",
      confirm: "Tarif ändern",
      plan: "Tarif",
      current: (plan) => `Aktueller Tarif: ${plan}`,
      keepsItems: "Ein kleinerer Tarif sperrt nur das Anlegen weiterer Einträge; gelöscht wird nichts.",
      until: "Kostenlos bis",
      untilHint: "Leer lassen für kein Ende. Eine laufende Beta behält ihr eigenes Ende.",
      needsChange: "Wählen Sie einen anderen Tarif oder ein Enddatum.",
      changed: (from, to) => `Tarif von ${from} auf ${to} geändert.`,
      set: (to) => `Tarif auf ${to} gesetzt.`,
      keptBeta: "Die Beta behält ihr Ende; nur der Tarif wurde geändert.",
      untilDone: (date) => `Kostenlos bis ${date}.`,
      overLimit: "Über dem Limit des neuen Tarifs: Nichts wird entfernt, neue Einträge sind gesperrt.",
      // 0.33.1: the app's word heads the line. After "von" it would want the dative
      // plural ("von 5 Objekten"), which no app's `one`/`other` form carries; as a
      // heading it is the nominative, in the form for the limit ("Objekt: 1 von 1").
      usageOf: (used, limit, dimension) => `${dimension}: ${used} von ${limit}`,
    },
    // 0.32.0 — docs/text-size-harmonization.md §6: the text-size and contrast settings in
    // the "Darstellung" group.
    appearance: {
      textSize: "Textgröße",
      textSizeHelp: "Größere Buchstaben und ein Layout, das ihnen Platz macht.",
      textSizes: { normal: "Normal", large: "Groß", xlarge: "Sehr groß" },
      contrast: "Kontrast",
      contrastHelp:
        "Mehr Kontrast macht dezente Texte und Linien dunkler und Fokusrahmen dicker. „System“ richtet sich nach diesem Gerät.",
      contrastModes: { system: "System", standard: "Standard", more: "Mehr" },
      saveFailed: "Konnte nicht in Ihrem Konto gespeichert werden. Auf diesem Gerät gilt es trotzdem.",
      // 0.46: DateFormatSetting (keksdose's words where it has them).
      dateFormat: "Datumsformat",
      dateFormatHelp:
        "Wie Datumsangaben in der ganzen App geschrieben werden. Unabhängig von der Oberflächensprache — Sie können die App also auf Englisch lesen und trotzdem deutsche Datumsangaben sehen.",
      dateFormatAuto: "Der Sprache folgen",
      // 0.46: AccountMenuTextSize (keksdose live #426).
      textSmaller: "Kleinere Schrift",
      textLarger: "Größere Schrift",
    },
    // 0.36.0 — docs/settings-harmonization.md §11.3: resetting this device's settings, the
    // last card of "Darstellung". "Theme", as `topBar.theme`; "Bereiche" for the panels
    // (the sidebar, folded groups).
    deviceReset: {
      title: "Dieses Gerät zurücksetzen",
      description:
        "Setzt die Darstellung auf diesem Gerät und die Ansicht seiner Tabellen und Bereiche auf die Standardwerte zurück. Ihr Konto, Ihre Daten und Ihre Anmeldung bleiben unberührt.",
      action: "Einstellungen dieses Geräts zurücksetzen",
      confirmTitle: "Einstellungen dieses Geräts zurücksetzen?",
      confirmBody:
        "Theme, Farben, Textgröße, Kontrast und Sprache kehren hier zu ihren Standardwerten zurück, und Tabellen und Bereiche öffnen sich wie beim ersten Mal. Wo Ihr Konto eine Sprache, eine Textgröße oder einen Kontrast festlegt, folgt dieses Gerät wieder dem Konto. Ihr Konto und Ihre anderen Geräte bleiben, wie sie sind.",
      confirmAction: "Zurücksetzen",
      done: "Die Einstellungen dieses Geräts sind auf die Standardwerte zurückgesetzt.",
      keywords: "zurücksetzen standard standardwerte gerät wiederherstellen darstellung tabellen layout",
    },
    // 0.71 — FeatureLevelSetting (keksdose's "Funktionsumfang: Einfach / Erweitert").
    featureLevel: {
      title: "Funktionsumfang",
      description: "Wie viel die App zeigt. Was schon Ihre Daten enthält, bleibt sichtbar.",
      level: "Stufe",
      areas: "Bereiche",
      areasHint: "Ein Bereich zeigt sich auf jeder Stufe; die Stufe bestimmt, wie viel davon.",
      saveFailed: "Ihre Wahl konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
      keywords: "einfach erweitert funktionen funktionsumfang stufe bereiche umfang",
    },
    // 0.71 — OnboardingChecklist (keksdose's setup checklist).
    onboarding: {
      title: "Erste Schritte",
      progress: (done, total) => `${n(done)} von ${n(total)} erledigt`,
      start: "Los",
      doneStep: "erledigt",
      openStep: "offen",
      dismiss: "Ausblenden",
    },
    // 0.61 — SwipeSetting (keksdose's Settings → Interaction, `settings.swipe_*`, its de-CH
    // wording). The actions are named by `feedbackStatus` and `translationReview`.
    swipeSetting: {
      title: "Wischgesten",
      description: "Wie Listenzeilen auf horizontales Ziehen reagieren – per Wischgeste oder mit gedrückter Maustaste.",
      surfacePicker: "Welche Liste",
      surfaces: { feedback: "Feedback", translationReview: "Übersetzungen" },
      right: "Nach rechts wischen",
      left: "Nach links wischen",
      primary: "Kurz wischen",
      secondary: "Weit wischen",
      none: "— keine —",
      nextStatus: "Nächster Status",
      help: "Ein kurzer Zug löst die erste Aktion aus, ein weiterer Zug die zweite. Aktionen, die eine Zeile nicht ausführen kann, werden übersprungen — die nächste rückt auf.",
      saveDefault: "Als meine Standardwerte setzen",
      reset: "Auf Standard zurücksetzen",
      resetMine: "Auf meine Standardwerte",
      defaultSaved: "Zurücksetzen führt jetzt auf Ihre gespeicherten Standardwerte.",
      resetShipped: "Auslieferungszustand wiederherstellen",
      keywords: "wischen wischgeste ziehen links rechts kurz weit zeilen listen",
    },
    rowActions: {
      actions: "Aktionen",
      actionsFor: (name) => `Aktionen für ${name}`,
      confirmTitle: (action, name) => (name ? `${action}: «${name}»?` : `${action}?`),
      confirmBody: "Das lässt sich nicht rückgängig machen.",
    },
    appShellMore: {
      more: "Mehr",
      moreTitle: "Weitere Seiten",
      overview: "Übersicht",
    },
    // 0.42.0 — docs/admin-harmonization.md §3.1: the admin area's shared words. "Verwaltung"
    // as settings §5 names the page; "mit Administratorrechten" rather than "für
    // Administratoren", which would give the reader a gender (as `transferOwnership`).
    mailTestCard: {
      title: "Testmail",
      description:
        "Sendet eine Mail an Ihre eigene Adresse, über den Versand, mit dem diese Installation alle Mails verschickt.",
      transport: (backend) => `Versand: ${backend}`,
      action: "Testmail an mich senden",
      sent: (address) => `An ${address} gesendet. Bitte prüfen Sie den Posteingang.`,
      console: "Der Konsolen-Versand schreibt Mails nur ins Log; es wurde nichts gesendet.",
      failed: "Senden fehlgeschlagen. Die Antwort des Anbieters steht im Server-Log.",
      rateLimited,
      keywords: "testmail test e-mail mail versand transport smtp resend konsole senden zustellen",
    },
    adminArea: {
      title: "Verwaltung",
      waiting: (count) => `${n(count)} offen`,
      waitingLabel: (label, count) => `${label}, ${n(count)} offen`,
      forbiddenTitle: "Nur mit Administratorrechten",
      forbiddenBody: (appName) => `Hier wird ${appName} verwaltet. Ihr Konto kann diese Seite nicht öffnen.`,
      forbiddenHome: "Zur Startseite",
      forbiddenReviewer: "Übersetzungen prüfen",
      sections: {
        overview: { title: "Übersicht", help: "Was gerade wartet, auf einen Blick." },
        users: { title: "Benutzer", help: "Wer ein Konto hat und was jede Person darf." },
        invitations: {
          title: "Einladungen",
          help: "Laden Sie Personen per E-Mail in ihrer Sprache ein; senden Sie offene Einladungen erneut oder widerrufen Sie sie.",
        },
        billing: { title: "Abrechnung", help: "Tarif, Zahlung und Rechnungen." },
        activity: { title: "Aktivität", help: "Was in der Verwaltung getan wurde, das Neueste zuerst." },
      },
      tiles: {
        feedbackWaiting: "Zu sichten",
        deletionRequests: "Löschanfragen",
        invitationsPending: "Offene Einladungen",
        users: "Benutzer",
        usersNew: (count) => `${n(count)} neu in 7 Tagen`,
        awaitingVerdict: "Warten auf ein Urteil",
        awaitingVerdictHint: "Beantwortet; Sie oder die meldende Person bestätigen die Lösung",
        releasedForWork: "Zur Umsetzung freigegeben",
        releasedForWorkHint: "Bereit, Nacharbeit angefordert oder in Arbeit",
      },
      overviewError: "Die Übersicht konnte nicht geladen werden.",
      retry: "Erneut versuchen",
      tools: "Werkzeuge",
    },
    // 0.42.0 — docs/top-bar-harmonization.md §3.1: the top bar's shared parts. keksdose's
    // reviewed sync words where they are not about its budgets; "Tarif" as `billing`.
    topBarParts: {
      tours: {
        menu: "Geführte Touren",
        newDot: "Neue Touren",
        thisPage: "Auf dieser Seite",
        newTours: "Neue Touren",
        allTours: "Alle Touren…",
        badgeNew: "Neu",
        completed: "Abgeschlossen",
        badgeUpdated: "Aktualisiert",
        updatedDot: "Aktualisierte Touren",
        newAndUpdated: "Neu und aktualisiert",
      },
      sync: {
        blocked: (count) =>
          count === 1
            ? `${n(count)} Änderung kann von diesem Gerät nicht gesendet werden`
            : `${n(count)} Änderungen können von diesem Gerät nicht gesendet werden`,
        offline: "Offline – Änderungen werden auf diesem Gerät gespeichert und bei erneuter Verbindung synchronisiert",
        refused: "Der Server hat den letzten Abgleich abgelehnt",
        syncing: "Wird synchronisiert…",
        pending: (count) =>
          count === 1
            ? `${n(count)} Änderung wartet auf Synchronisierung`
            : `${n(count)} Änderungen warten auf Synchronisierung`,
        syncedAt: (time) => `Synchronisiert um ${time}`,
        idle: "Aktuell",
        syncHint: "Tippen, um jetzt zu synchronisieren",
        offlineHint: "offline gibt es nichts zu synchronisieren",
        withHint: (state, hint) => `${state} – ${hint}`,
        scoped: (scope, state) => `${scope}: ${state}`,
        offlineShort: "Offline",
        syncingShort: "Sync läuft…",
        waitingShort: (count) => `${n(count)} ausstehend`,
        refusedShort: "Nicht synchronisiert",
        offlineUnsaved: "Offline – Änderungen können erst nach erneuter Verbindung gespeichert werden",
        saving: "Wird gespeichert…",
        waitingForTab: "Wartet, bis ein anderer Tab mit dem Synchronisieren fertig ist",
        waitingForTabShort: "Wartet auf Tab",
      },
      dev: {
        menu: "Dev-Werkzeuge",
        overridesOn: "Überschreibungen aktiv",
        roleHeading: "Dev · Rolle",
        plan: (value) => `Tarif: ${value}`,
        planHeading: "Dev · Tarif",
        backTo: (role) => `Zurück zu ${role}`,
        billingOff: "Die Abrechnung ist lokal aus: Tarife ändern nichts",
      },
    },
    // 0.66: TopBarNav — the page links' landmark (no word for "navigation": a screen
    // reader adds the role) and the menu button they fold into.
    topBarNav: {
      navigation: "Seiten",
      menu: "Menü",
    },
    // 0.45.0 — docs/local-first-harmonization.md §1.6 (`@eifi1/ui-kit/offline`): keksdose's
    // reviewed words (nav.logout_queued_*, pwa.*) where it has the language.
    signOutPending: {
      title: "Einige Änderungen sind noch nicht auf dem Server",
      lost: (count) =>
        count === 1
          ? `${n(count)} Änderung wartet noch auf die Synchronisierung. Beim Abmelden wird die Kopie auf diesem Gerät gelöscht – und das ist die einzige.`
          : `${n(count)} Änderungen warten noch auf die Synchronisierung. Beim Abmelden wird die Kopie auf diesem Gerät gelöscht – und das ist die einzige.`,
      kept: (count) =>
        count === 1
          ? `${n(count)} Änderung wartet noch auf die Synchronisierung. Sie bleibt für Sie auf diesem Gerät und wird bei Ihrer nächsten Anmeldung hier synchronisiert.`
          : `${n(count)} Änderungen warten noch auf die Synchronisierung. Sie bleiben für Sie auf diesem Gerät und werden bei Ihrer nächsten Anmeldung hier synchronisiert.`,
      syncNow: "Jetzt synchronisieren",
      signOutAnyway: "Trotzdem abmelden",
      discardWaiting: "Wartende Änderungen verwerfen",
      cancel: "Abbrechen",
    },
    pwaUpdate: {
      updateAvailable: "Eine neue Version ist verfügbar.",
      reload: "Neu laden",
    },
    sharedComputer: {
      label: "Dies ist ein gemeinsam genutzter Computer",
      hint: "Auf diesem Gerät bleibt keine Kopie Ihrer Daten. Seiten öffnen sich dann nur mit einer Verbindung.",
      idleWarning: "Hier ist seit einer Weile nichts passiert. In einer Minute werden Sie abgemeldet.",
      staySignedIn: "Angemeldet bleiben",
    },
    // 0.55 — docs/top-bar-harmonization.md §2.6.1: keksdose's reviewed words (sync.held_*,
    // sync.discard_held_*, sync.switch_back_held) without its budgets.
    heldChanges: {
      message: (count) =>
        count === 1
          ? `${n(count)} Änderung kann von hier aus nicht gesendet werden. Sie bleibt auf diesem Gerät, bis sie gesendet werden kann oder bis Sie sie verwerfen.`
          : `${n(count)} Änderungen können von hier aus nicht gesendet werden. Sie bleiben auf diesem Gerät, bis sie gesendet werden können oder bis Sie sie verwerfen.`,
      switchBack: "Zurückwechseln",
      discard: "Verwerfen…",
      confirmTitle: (count) =>
        count === 1
          ? `${n(count)} Änderung verwerfen, die von hier aus nicht gesendet werden kann?`
          : `${n(count)} Änderungen verwerfen, die von hier aus nicht gesendet werden können?`,
      confirmBody: (count) =>
        count === 1
          ? "Sie lässt sich nicht wiederherstellen. Dieses Gerät synchronisiert anschließend mit dem Stand des Servers."
          : "Sie lassen sich nicht wiederherstellen. Dieses Gerät synchronisiert anschließend mit dem Stand des Servers.",
      confirmAction: "Verwerfen",
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    // 0.55 (keksdose dev #638): the "suggested from" caption under a field — the kit's
    // default when the app names no source, and the button that takes the value back out.
    fieldSuggestion: {
      suggested: "Vorgeschlagen",
      clear: "Entfernen",
      clearName: (field) => (field ? `Vorschlag für „${field}“ entfernen` : "Vorschlag entfernen"),
    },
    // 0.55: keksdose's reviewed headings (changelog.section_*) where it had one.
    releaseNotes: {
      version: (version) => `v${version}`,
      sections: {
        breaking: "Inkompatible Änderungen",
        added: "Neu",
        changed: "Geändert",
        fixed: "Behoben",
        deprecated: "Veraltet",
        removed: "Entfernt",
        security: "Sicherheit",
        reverted: "Zurückgenommen",
      },
    },
    // 0.57 (keksdose SL-10): a quantity's words — "Stk.", the usual abbreviation (g, kg,
    // ml, cl, dl and l are SI symbols in every language), the unit select's name, and the
    // suggestion's lead and button.
    quantity: {
      pcs: "Stk.",
      unit: (field) => (field ? `Einheit für „${field}“` : "Einheit"),
      suggested: "Vorgeschlagen",
      takeSuggestion: (quantity) => `${quantity} übernehmen`,
    },
    // 0.58 (keksdose SL-10): a row moved by hand — the two actions, why one is not
    // available at an end, and the move as a screen reader hears it.
    reorder: {
      moveUp: "Nach oben verschieben",
      moveDown: "Nach unten verschieben",
      atTop: "Steht bereits ganz oben",
      atBottom: "Steht bereits ganz unten",
      moved: (position, total) => `An Position ${n(position)} von ${n(total)} verschoben`,
    },
    // 0.63 (auth §12.9, server-kit 0.29): describeAccountFailure — every coded refusal of the
    // account routes; the older codes in the words the kit's forms already use for them.
    accountFailure: {
      codes: {
        invalid_credentials: "Die E-Mail-Adresse oder das Passwort ist falsch.",
        registration_closed:
          "Neue Konten gibt es nur auf Einladung. Bitten Sie den Betreiber, Ihre E-Mail-Adresse einzuladen.",
        email_taken: "Ein Konto mit dieser E-Mail-Adresse existiert bereits.",
        invitation_invalid: "Dieser Einladungslink ist ungültig.",
        invitation_expired: "Diese Einladung ist abgelaufen. Bitten Sie um eine neue.",
        token_invalid: "Dieser Link ist ungültig oder abgelaufen.",
        token_expired: "Dieser Link ist abgelaufen. Fordern Sie einen neuen an.",
        account_inactive: "Dieses Konto ist deaktiviert.",
        session_ended: "Ihre Sitzung ist beendet. Bitte melden Sie sich erneut an.",
        not_signed_in: "Sie sind nicht angemeldet. Bitte melden Sie sich an.",
        admin_required: "Das ist nur mit Administratorrechten möglich.",
        password_unchanged: "Das neue Passwort ist dasselbe wie das bisherige. Bitte wählen Sie ein anderes.",
        password_change_not_required: "Für dieses Konto ist kein neues Passwort mehr nötig. Bitte melden Sie sich an.",
        email_unchanged: "Das ist bereits Ihre Adresse.",
        email_change_not_pending: "Es wartet keine Adressänderung.",
        mail_not_sent: "Die E-Mail konnte nicht gesendet werden. Bitte versuchen Sie es später erneut.",
        passkey_refused: "Passkey-Anmeldung fehlgeschlagen.",
        passkey_registration_refused: "Der Passkey konnte nicht hinzugefügt werden. Bitte versuchen Sie es erneut.",
        passkey_not_found: "Diesen Passkey gibt es nicht mehr.",
        session_not_found: "Diese Sitzung ist bereits beendet.",
        invitation_not_found: "Diese Einladung gibt es nicht mehr.",
        invitation_closed: "Diese Einladung wurde bereits angenommen oder zurückgezogen.",
        invitation_scope_invalid: "Die Auswahl für diese Einladung ist nicht verfügbar.",
        last_admin:
          "Dies ist das letzte aktive Konto mit Administratorrechten. Geben Sie zuerst einem anderen Konto Administratorrechte.",
        self_action: "Mit Ihrem eigenen Konto ist das nicht möglich.",
        other_companies:
          "Dieses Konto gehört auch zu anderen Unternehmen, deshalb kann nur der Plattformbetreiber das tun. Sie können es stattdessen aus diesem Unternehmen entfernen.",
        household_has_members:
          "Ihr Haushalt hat weitere Mitglieder, deshalb kann das Konto hier nicht gelöscht werden. Bitte schreiben Sie dem Betreiber.",
        confirmation_required: "Bitte bestätigen Sie das zuerst.",
        confirmation_mismatch: "Das ist nicht die Adresse Ihres Kontos.",
        password_incorrect: "Das Passwort ist falsch.",
        demo_refused: "Das ist in der Demo nicht möglich.",
        user_not_found: "Dieses Konto gibt es nicht mehr.",
        role_not_grantable: "Diese Rolle kann hier nicht vergeben werden.",
        reviewer_is_admin:
          "Ein Konto mit Administratorrechten kann keine Prüfrolle haben. Ändern Sie zuerst die Rolle.",
        email_already_verified: "Diese Adresse ist bereits bestätigt.",
        deletion_not_requested: "Für dieses Konto wurde keine Löschung beantragt, oder es ist noch aktiv.",
        two_factor_invalid:
          "Dieser Code stimmt nicht oder wurde schon verwendet. Geben Sie den Code ein, den Ihre Authenticator-App jetzt anzeigt.",
        two_factor_unavailable:
          "Die Zwei-Faktor-Anmeldung ist auf diesem Server gerade nicht verfügbar. Ihre Authenticator-App ist in Ordnung. Bitte versuchen Sie es später erneut.",
        two_factor_not_pending: "Keine Einrichtung wartet auf einen Code. Starten Sie die Einrichtung erneut.",
        two_factor_not_enabled:
          "Für dieses Konto ist die Zwei-Faktor-Anmeldung ausgeschaltet. Richten Sie sie zuerst ein.",
      },
      offline: "Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      timeout: "Der Server hat zu lange nicht geantwortet. Bitte versuchen Sie es erneut.",
      server: "Auf dem Server ist etwas schiefgegangen. Bitte versuchen Sie es später erneut.",
      rateLimited,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    // 0.64 (auth §12.9): AccountUserRosterSection — the roster's actions, the question each
    // asks and what it says once done.
    accountRoster: {
      search: "Konten durchsuchen",
      consoleMail:
        "Dieser Server versendet keine E-Mails: Jede landet in seinem Protokoll. Nach einer Mail-Aktion erscheint ihr Link hier zum Weitergeben.",
      mailLink: (email) => `Der Link für ${email}, zum Weitergeben:`,
      onlyDeletions: "Nur die Konten, die ihre Löschung beantragt haben.",
      showEverybody: "Alle anzeigen",
      reviews: "Prüfsprachen",
      sendVerification: "Bestätigungsmail erneut senden",
      verificationSent: (email) => `Bestätigungsmail an ${email} gesendet.`,
      sendReset: "Mail zum Zurücksetzen des Passworts senden",
      resetSent: (email) => `Mail zum Zurücksetzen des Passworts an ${email} gesendet.`,
      requirePasswordChange: "Neues Passwort verlangen",
      requirePasswordChangeTitle: (name) => `Von ${name} ein neues Passwort verlangen?`,
      requirePasswordChangeBody:
        "Bei der nächsten Anmeldung muss das Konto zuerst ein neues Passwort wählen. Alle Sitzungen des Kontos enden sofort.",
      passwordChangeRequired: (email) => `${email} muss bei der nächsten Anmeldung ein neues Passwort wählen.`,
      withdrawPasswordChange: "Passwortforderung zurücknehmen",
      passwordChangeWithdrawn: (email) => `${email} muss kein neues Passwort mehr wählen.`,
      reviewer: "Übersetzungsprüfung",
      reviewerTitle: (name) => `Was ${name} prüft`,
      reviewerSet: (email, languages) => `${email} prüft jetzt: ${languages}.`,
      reviewerRemoved: (email) => `${email} prüft keine Übersetzungen mehr.`,
      changeRole: "Rolle ändern",
      roleTitle: (name, role) => `Die Rolle von ${name} auf „${role}“ ändern?`,
      roleBody: "Was das Konto darf, ändert sich sofort, mit seiner nächsten Anfrage.",
      roleToAdminBody:
        "Mit Administratorrechten darf das Konto alle Konten und die Einstellungen der App verwalten, sofort, ab seiner nächsten Anfrage.",
      roleFromAdminBody: "Das Konto verliert seine Administratorrechte sofort, ab seiner nächsten Anfrage.",
      // 0.64: an administrator's reset of another account's second factor.
      resetTwoFactor: "Zwei-Faktor-Anmeldung zurücksetzen",
      resetTwoFactorTitle: (name) => `Die Zwei-Faktor-Anmeldung von ${name} zurücksetzen?`,
      resetTwoFactorBody:
        "Das Konto meldet sich danach nur mit Passwort oder Passkey an und erhält dazu eine E-Mail. Es kann die Zwei-Faktor-Anmeldung danach neu einrichten.",
      twoFactorReset: (email) => `Die Zwei-Faktor-Anmeldung von ${email} ist zurückgesetzt.`,
      roleChanged: (email, role) => `${email} hat jetzt die Rolle „${role}“.`,
      deactivate: "Deaktivieren",
      deactivateTitle: (name) => `${name} deaktivieren?`,
      deactivateBody:
        "Das Konto wird überall abgemeldet und kann sich nicht mehr anmelden. Gelöscht wird nichts, und es lässt sich wieder aktivieren.",
      deactivated: (email) => `${email} ist deaktiviert.`,
      reactivate: "Reaktivieren",
      reactivateTitle: (name) => `${name} reaktivieren?`,
      reactivated: (email) => `${email} ist wieder aktiv.`,
      cancelDeletion: "Löschung aufheben",
      cancelDeletionTitle: (name) => `Das Konto von ${name} behalten?`,
      deletionCancelled: (email) => `${email} bleibt bestehen und ist wieder aktiv.`,
      erase: "Jetzt endgültig löschen",
      eraseTitle: (name) => `Das Konto von ${name} jetzt endgültig löschen?`,
      eraseBody: "Das Konto und was es enthält, werden endgültig gelöscht. Das Protokoll behält nur seine Adresse.",
      erased: (email) => `${email} ist endgültig gelöscht.`,
    },
    // 0.64 (auth §12.9): AccountTranslationReview — the review page's heading, its empty
    // state and the source filter's words.
    accountTranslations: {
      title: "Übersetzungen prüfen",
      description:
        "Lesen Sie jeden Text in Ihrer Sprache neben der Vorlage, und geben Sie ihn frei oder sagen Sie, was sich ändern soll. Korrekturen werden für die Entwicklung exportiert; die Texte selbst ändern sich hier nicht.",
      saved: "Gespeichert",
      cleared: "Als ungeprüft markiert",
      noAccess: "Keine Sprachen zu prüfen",
      noAccessHint:
        "Welche Sprachen Sie prüfen, legt ein Administrator fest. Fragen Sie nach, wenn Sie hier welche erwartet haben.",
      sourceApp: "Texte dieser App",
      sourceKit: "Gemeinsame Bausteine",
    },
    // 0.64 (server-kit 0.32's opt-in teams): AccountTeamsSection and AccountTeamsPage — the
    // admin's list and a member's page, their questions, counts and a team's refusals.
    accountTeams: {
      title: "Teams",
      pageHint:
        "Die Teams, in denen Sie sind. Was mit einem Team geteilt wird, ist mit allen darin geteilt, solange sie dazugehören. Leiter nehmen Mitglieder auf, entfernen sie und laden jemanden ohne Konto ein; Administratoren legen Teams an und bestimmen die Leiter.",
      adminHelp: "Gruppen zum Teilen und wer sie leitet.",
      adminHint:
        "Ein Team ist jemand, mit dem man teilt, nicht jemand, der besitzt: Eine Freigabe an ein Team erreicht alle darin und geht mit jedem, der geht. Sie bestimmen die Leiter, die dann selbst Mitglieder aufnehmen und entfernen.",
      none: "Sie sind in keinem Team.",
      noneAdmin: "Noch keine Teams.",
      youManage: "Sie leiten dieses Team.",
      youAreIn: "Sie sind Mitglied.",
      name: "Teamname",
      create: "Team anlegen",
      created: (name) => `Team ${name} angelegt.`,
      rename: "Umbenennen",
      renameTitle: (name) => `Das Team ${name} umbenennen`,
      renamed: (name) => `Das Team heisst jetzt ${name}.`,
      delete: "Team löschen",
      deleteTitle: (name) => `Das Team ${name} löschen?`,
      deleteBody:
        "Alles, was mit dem Team geteilt war, ist sofort nicht mehr mit seinen Mitgliedern geteilt. Deren eigene Arbeit bleibt unberührt.",
      deleteGoes: (list) => `Was mit dem Team geht: ${list}.`,
      deleted: (name) => `Das Team ${name} ist gelöscht.`,
      countMembers: (count) => `${n(count)} ${count === 1 ? "Mitglied" : "Mitglieder"}`,
      countGrants: (count) => `${n(count)} ${count === 1 ? "Freigabe" : "Freigaben"}`,
      countInvitations: (count) => `${n(count)} ${count === 1 ? "Einladung" : "Einladungen"}`,
      members: "Mitglieder",
      managers: "Leiter",
      invitedTitle: "Eingeladen",
      nobody: "Noch niemand darin.",
      roles: { member: "Mitglied", manager: "Leiter" },
      roleOf: (name) => `Rolle von ${name} im Team`,
      roleLabel: "Als",
      remove: (name) => `${name} entfernen`,
      removeShort: "Entfernen",
      removeTitle: (name, team) => `${name} aus ${team} entfernen?`,
      removeBody:
        "Was mit dem Team geteilt war, ist ab der nächsten Anfrage dieser Person nicht mehr mit ihr geteilt. Ihre eigene Arbeit bleibt unberührt.",
      addEmail: "Per E-Mail-Adresse aufnehmen",
      add: "Aufnehmen",
      added: (email, team) => `${email} ist jetzt in ${team}.`,
      removed: (name, team) => `${name} ist nicht mehr in ${team}.`,
      invited: (email, team) => `${email} hat noch kein Konto – eine Einladung ins Team ${team} ist unterwegs.`,
      invitedNotSent: (email) =>
        `${email} hat noch kein Konto, und die Einladung konnte nicht gesendet werden – senden Sie sie erneut.`,
      withdraw: (email) => `Einladung an ${email} zurückziehen`,
      withdrawShort: "Zurückziehen",
      withdrawTitle: (email) => `Einladung an ${email} zurückziehen?`,
      withdrawBody: "Der Link funktioniert nicht mehr. Ein bereits darüber angelegtes Konto bleibt bestehen.",
      codes: {
        team_not_found: "Dieses Team gibt es nicht mehr, oder Sie leiten es nicht mehr.",
        team_name_taken: (name) => `Es gibt bereits ein Team namens ${name}.`,
        team_changed: (name) =>
          `Das Team ${name} wurde geändert, nachdem Sie es geöffnet haben. Es zeigt die Änderung jetzt; bitte versuchen Sie es erneut.`,
        manager_named_by_admin: "Nur ein Administrator bestimmt die Leiter eines Teams.",
        manager_kept_by_admin: (email) => `${email} leitet dieses Team; das ändert nur ein Administrator.`,
        manager_removed_by_admin: "Nur ein Administrator entfernt den Leiter eines Teams.",
      },
    },
    // 0.67: `describeApiFailure` (kit round A, A14). The words it shares with `accountFailure`
    // are that namespace's; the rest is Kurvenschmiede's reviewed `error.status`.
    apiFailure: {
      offline: "Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      timeout: "Der Server hat zu lange nicht geantwortet. Bitte versuchen Sie es erneut.",
      sessionEnded: "Ihre Sitzung ist beendet. Bitte melden Sie sich erneut an.",
      forbidden: "Das dürfen Sie nicht.",
      notFound: "Das gibt es nicht mehr — womöglich wurde es gelöscht.",
      conflict: "Jemand anderes hat das zuerst geändert.",
      tooLarge: "Diese Datei ist zu groß.",
      rateLimited,
      server: "Auf dem Server ist etwas schiefgegangen. Bitte versuchen Sie es später erneut.",
      rejected: (status) => `Der Server hat das abgelehnt (${status}).`,
      withId: (message, id) => `${message} (Referenz ${id})`,
      andMore: (message, count) =>
        `${message} — und ${n(count)} ${count === 1 ? "weiteres Problem" : "weitere Probleme"}`,
      failed: "Das hat nicht geklappt. Bitte erneut versuchen.",
    },
    // 0.67: `QueryState` and `CardPending` (kit round A, A17) — the error boundary's and the
    // feedback page's words for the same two cards.
    queryState: {
      offlineTitle: "Keine Internetverbindung",
      offlineHint: "Dafür ist eine Verbindung nötig. Es lädt, sobald Sie wieder online sind.",
      failed: "Das konnte nicht geladen werden.",
      retry: "Erneut versuchen",
    },
    // 0.68: `useLeaveGuard` (keksdose's unsaved-changes guard, kit round B) — the question
    // before a Back throws edits away.
    leaveGuard: {
      confirm: "Nicht gespeicherte Änderungen verwerfen?",
    },
    // 0.68: the undo journal (keksdose's, kit round B) — its failure toasts; the buttons are
    // `toast.undo` and `toast.redo`.
    undoJournal: {
      undoFailed: "Rückgängig machen hat nicht geklappt – es wurde nichts zurückgesetzt.",
      redoFailed: "Wiederholen hat nicht geklappt.",
    },
    // 0.68: `WhatsNewDialog` (keksdose's what's-new dialog, kit round B) — its heading, the line
    // under it, the switch and the two buttons.
    whatsNew: {
      title: (version) => `Neu in v${version}`,
      since: (version) => `Änderungen seit v${version} – der Version, die dieses Gerät zuletzt hatte.`,
      latest: "Die neuesten Versionen.",
      dontShowAgain: "Nach künftigen Updates nicht mehr anzeigen",
      allReleases: "Alle Versionen",
      close: "Schließen",
    },
    // 0.68: `RunPauseButton` and `RestartButton` (kit round B) — Staunlabor's reviewed
    // `experiments.play.*`; 0.68.1 `start`, the first press of an animation that starts paused.
    playControls: {
      start: "Starten",
      run: "Weiter",
      pause: "Anhalten",
      restart: "Neu starten",
    },
    // 0.68: `Equation` (`@eifi1/ui-kit/math`) — Staunlabor's `experiments.equation.symbols`.
    equation: {
      symbols: "Was die Zeichen bedeuten",
    },
    // 0.74: `ProcessSteps`.
    processSteps: {
      states: {
        done: "fertig",
        active: "läuft",
        warning: "offen mit Problem",
        halted: "angehalten",
        skipped: "nicht erreicht",
        pending: "noch offen",
      },
      summary: (done, total) => `${n(done)} von ${n(total)} fertig`,
      stepState: (step, state) => `${step}: ${state}`,
      separator: ", ",
    },
    // 0.74: `LiveStatus`, a live stream's state.
    liveStatus: {
      live: "Live",
      connecting: "Verbindet…",
      disconnected: "Nicht live",
    },
    code: {
      region: "Code",
      highlighted: (from, to) =>
        from === to ? `Zeile ${n(from)} hervorgehoben` : `Zeilen ${n(from)} bis ${n(to)} hervorgehoben`,
      removed: "entfernt",
      added: "neu",
      summary: (removed, added) => `${n(removed)} ${removed === 1 ? "Zeile" : "Zeilen"} entfernt, ${n(added)} neu`,
      noChanges: "Keine Änderungen: Beide Fassungen sind gleich.",
      showUnchanged: (count) => `${n(count)} unveränderte ${count === 1 ? "Zeile" : "Zeilen"} zeigen`,
    },
  };
}
