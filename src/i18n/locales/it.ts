import { formatFileSize } from "../kit-labels";
import type { UiKitLabels } from "../kit-labels";

/**
 * The kit's words in Italian: every namespace of {@link UiKitLabels}, for
 * `<UiKitProvider labels={UI_KIT_LABELS_IT}>`.
 *
 * Self-contained on purpose — nothing but the kit's own `formatFileSize` — so it works
 * as a starting point to copy and adjust. Counts and sizes are formatted with
 * `it-IT` digits; {@link uiKitLabelsIt} takes another number locale
 * (e.g. `"de-CH"` for 1’234) without touching the words.
 */
export function uiKitLabelsIt(numberLocale = "it-IT"): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);
  // 0.30.0 — a throttled request (HTTP 429), as `englishRateLimited` in
  // src/auth/auth-errors-labels.ts: no wait → "un momento", under a minute → seconds, else
  // minutes rounded up. kastlan's reviewed "auth.throttled" is the sentence without one.
  const wait = (seconds: number) => (seconds < 60 ? `${n(Math.ceil(seconds))} s` : `${n(Math.ceil(seconds / 60))} min`);
  const rateLimited = (seconds?: number) =>
    !seconds || seconds <= 0
      ? "Troppi tentativi. Attenda un momento e riprovi."
      : `Troppi tentativi. Riprovi tra ${wait(seconds)}.`;
  // 0.32.0 — when a trial or a grant ends, as `inDays` in src/billing/billing-labels.ts:
  // 0 (or less) is today, 1 tomorrow.
  const inDays = (days: number) =>
    days <= 0 ? "oggi" : days === 1 ? "domani" : `tra ${n(days)} ${plural(days, "giorno", "giorni")}`;

  return {
    feedbackAttachment: {
      attachmentAdd: "Aggiungi allegato",
      attachmentCapture: "Cattura schermata",
      attachmentPaste:
        "…oppure incolli uno screenshot direttamente dagli appunti, così può mostrare solo un dettaglio invece dell’intera pagina.",
      attachmentRemove: "Rimuovi allegato",
      attachmentList: "Allegati",
      attachmentScreenshot: "Screenshot",
      attachmentRemoveFile: (name) => `Rimuovi ${name}`,
      attachmentLimit: (max) =>
        max === 1
          ? `Massimo ${n(max)} allegato: lo rimuova per aggiungerne un altro.`
          : `Massimo ${n(max)} allegati: ne rimuova uno per aggiungerne un altro.`,
      attachmentUploading: "Caricamento…",
      attachmentUploadFailed: (name) => `Impossibile caricare «${name}»`,
    },
    feedbackDialog: {
      title: "Invia feedback",
      category: "Categoria",
      subject: "Oggetto",
      body: "Cosa è successo?",
      bodyOptional: "Cosa è successo? (facoltativo)",
      attachment: "Allegato",
      submitHint: (apple) => (apple ? "⌘ Invio per inviare" : "Ctrl+Invio per inviare"),
      cancel: "Annulla",
      save: "Invia",
      publicNotice: "Le altre persone vedranno il titolo e il testo (mai i Suoi screenshot o file).",
    },
    feedbackThread: {
      thread: "Commenti",
      empty: "Ancora nessun commento",
      loading: "Caricamento dei commenti…",
      you: "Lei",
      staff: "Team",
      attachments: "Allegati",
    },
    feedbackComposer: {
      field: "Scriva un commento",
      placeholder: "Scriva un commento…",
      send: "Invia",
      sendHint: (modifier) => `${modifier} + Invio per inviare`,
      sendHintEnter: "Invio per inviare, Maiusc + Invio per andare a capo",
    },
    // 0.27.0. "Feedback" stays, as `feedbackDialog`; "rielaborazione" for rework.
    feedbackStatus: {
      OPEN: "Aperto",
      READY: "Pronto da implementare",
      REWORK: "Rielaborazione richiesta",
      IN_PROGRESS: "In corso",
      IN_EVALUATION: "In valutazione",
      NEEDS_LIVE_TEST: "Da testare in produzione",
      POSTPONED: "Rimandato",
      DONE: "Completato",
      WONT_DO: "Non verrà fatto",
    },
    feedbackCategory: {
      CRASH: "Arresto anomalo",
      BUG: "Errore",
      IDEA: "Idea",
      QUESTION: "Domanda",
      OTHER: "Altro",
    },
    feedbackToast: {
      submitted: "Grazie per il feedback!",
      submitFailed: "Impossibile inviare il feedback",
      attachmentUnsupported: "Sono consentiti solo immagini, PDF o file di testo",
      attachmentTooLarge: "Il file supera i 10 MB",
      attachmentTooMany: (count) =>
        count === 1
          ? "C’è posto solo per 1 allegato: gli altri sono stati esclusi."
          : `C’è posto solo per ${n(count)} allegati: gli altri sono stati esclusi.`,
      captureFailed: "Impossibile catturare lo screenshot",
      updateFailed: "Non è stato possibile salvare la modifica.",
      statusChanged: (status, title) => `Impostato su «${status}»: ${title}`,
      statusUndo: "Annulla",
      statusRestored: (status, title) => `Tornato a «${status}»: ${title}`,
      commentFailed: "Non è stato possibile pubblicare il commento.",
      voteFailed: "Non è stato possibile salvare il Suo voto.",
      replyFailed: "Non è stato possibile inviare la risposta.",
      legacyReworkAppend: "Questa pagina non è più aggiornata. La ricarichi e riprovi.",
    },
    feedbackMenu: {
      trigger: "Invia feedback",
      myFeedback: "I miei feedback",
      discussion: "Discussione sui feedback",
      inbox: "Feedback ricevuti",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9: the public pages and the two feedback
    // notification types. "Segnalazione" for one report; formal "Lei", as elsewhere.
    feedbackPublic: {
      title: "Discussione sui feedback",
      sort: "Ordina",
      sortNewest: "Più recenti",
      sortVotes: "Più richiesti",
      sortUpdated: "Aggiornati di recente",
      search: "Cerca nei titoli",
      columnVotes: "Voti",
      total: (count) => (count === 1 ? "1 segnalazione" : `${n(count)} segnalazioni`),
      comments: (count) => (count === 1 ? "1 commento" : `${n(count)} commenti`),
      votes: (count) => (count === 1 ? "1 voto" : `${n(count)} voti`),
      anonymous: "Una persona",
      filedBy: (name) => `Da ${name}`,
      body: "Descrizione",
      conversation: "Risposte e commenti",
      loading: "Caricamento…",
      empty: "Ancora nessuna segnalazione",
      visibleToOthers: "Visibile agli altri",
      visibleHint: "Le altre persone vedono il titolo e il testo, mai i Suoi screenshot o file.",
      visibleLocked: "Solo finché la segnalazione è ancora aperta.",
      page: (page) => `Pagina ${n(page)}`,
      // 0.61: FeedbackPublicPage — keksdose's `load_failed`, "segnalazione" as above.
      loadFailed: "Impossibile caricare.",
      offlineHint: "Serve una connessione. Il caricamento riprenderà appena sarà di nuovo online.",
      rowUnavailable: (id) =>
        `Impossibile aprire la segnalazione #${id}. Potrebbe essere stata rimossa o nascosta agli altri.`,
    },
    feedbackNotificationTypes: {
      answered: "Risposte alle Sue segnalazioni",
      answeredDescription: "Quando una segnalazione che ha scritto o commentato riceve una risposta.",
      comment: "Commenti sulle segnalazioni che segue",
      commentDescription: "Quando qualcuno commenta una segnalazione che ha scritto o commentato.",
      received: "Nuove segnalazioni e revisioni",
      receivedDescription: "Quando qualcuno invia una segnalazione o ne rimanda una.",
      adminGroup: "Admin",
    },
    feedbackContext: {
      user: "Utente",
      attachUrl: "Allega l’URL della pagina corrente",
      diagnostics: "Diagnostica inviata con la segnalazione",
    },
    feedbackPage: {
      title: "Feedback ricevuti",
      myTitle: "I miei feedback",
      columnId: "#",
      columnDate: "Data",
      columnCategory: "Categoria",
      columnSubject: "Oggetto",
      columnUser: "Utente",
      columnEmail: "Email",
      columnUrl: "URL",
      columnStatus: "Stato",
      columnResolved: "Risolto il",
      openPage: "Apri pagina",
      empty: "Nessuno",
      deletedUser: "<utente eliminato>",
      // An id, not a count: printed as it is, like the "#" column.
      userFallback: (id) => `utente #${id}`,
      environment: (environment) => String(environment ?? "").toUpperCase(),
      reworkChip: (count) => (count === 1 ? "Rielaborazione" : `Rielaborazione ×${n(count)}`),
      awaitingFilter: "Solo ciò che attende Lei",
      phoneActions: "Azioni sul feedback",
      // 0.57 (keksdose dev #663): the inbox's bulk bar. "Segnalazione" as in
      // `feedbackPublic.total`.
      bulkStatus: "Imposta stato",
      bulkCategory: "Imposta categoria",
      bulkVisibility: "Visibilità",
      bulkPublicOn: "Visibile agli altri",
      bulkPublicOff: "Non visibile agli altri",
      bulkChanged: (count, value) =>
        count === 1 ? `1 segnalazione impostata su «${value}»` : `${n(count)} segnalazioni impostate su «${value}»`,
      bulkFailed: (count) =>
        count === 1
          ? "1 segnalazione non è stata modificata e resta selezionata."
          : `${n(count)} segnalazioni non sono state modificate e restano selezionate.`,
      bulkRestored: (count) => (count === 1 ? "1 segnalazione ripristinata" : `${n(count)} segnalazioni ripristinate`),
      focusIds: (count) => (count === 1 ? "Solo questa segnalazione" : `Solo queste ${n(count)} segnalazioni`),
      bulkRestoreFailed: (count) =>
        count === 1
          ? "1 segnalazione non è stata ripristinata."
          : `${n(count)} segnalazioni non sono state ripristinate.`,
    },
    feedbackDetail: {
      subject: "Oggetto",
      body: "Descrizione",
      edit: "Modifica",
      editDescription: "Modifica descrizione",
      save: "Salva",
      cancel: "Annulla",
      url: "URL",
      copyUrl: "Copia URL",
      diagnostics: "Diagnostica",
      attachment: "Allegato",
      download: (name) => `Scarica ${name}`,
      downloadFailed: "Non è stato possibile scaricare l’allegato.",
      outcome: "Esito",
      replies: "Risposte",
      resolvedAt: (date) => `Risolto il ${date}`,
      rework: "Rielaborazione",
      reworkTitle: "Rimanda in rielaborazione",
      reworkSend: "Richiedi rielaborazione",
      reworkPlaceholder: "Cosa va ancora perfezionato? Eventuali nuovi vincoli o cambi di direzione.",
      reworkUploadFailed: "Non è stato possibile caricare il file. La richiesta di rielaborazione non è stata inviata.",
      status: "Stato",
      note: "Nota",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9.15: the vote, the comment thread, the replies.
    feedbackVote: {
      vote: "Lo voglio anch’io",
      own: "La Sua segnalazione",
    },
    feedbackComments: {
      comments: "Commenti",
      empty: "Ancora nessun commento",
      hidden: "Nascosto da un amministratore",
      hide: "Nascondi",
      unhide: "Mostra",
      delete: "Elimina",
      deleteTitle: "Eliminare questo commento?",
      deleteBody: "Verrà rimosso per tutti. L’operazione non può essere annullata.",
      field: "Scrivi un commento",
      placeholder: "Scriva un commento…",
      send: "Commenta",
    },
    feedbackReplies: {
      replies: "Risposte",
      empty: "Ancora nessuna risposta",
      admin: "Admin",
      statusChanged: "Stato cambiato in",
      field: "Scrivi una risposta",
      placeholder: "Scriva una risposta…",
      reply: "Rispondi",
      status: "Stato con la risposta",
      noChange: "Nessuna modifica",
      nudge: "Chi ha inviato la segnalazione non è stato avvisato. Aggiunga una risposta.",
    },
    accountSettings: {
      profile: {
        title: "Profilo",
        email: "Email",
        role: "Ruolo",
        memberSince: "Membro dal",
        displayName: "Nome visualizzato",
        save: "Salva",
        firstName: "Nome",
        lastName: "Cognome",
        lastNameOptional: "Cognome (facoltativo)", // 0.71: ProfileSetting lastNameRequired={false}.
        nameRequired: "Inserisca sia il nome sia il cognome.",
        firstNameRequired: "Inserisca il nome.", // 0.71: ProfileSetting lastNameRequired={false}.
      },
      password: {
        title: "Cambia password",
        current: "Password attuale",
        next: "Nuova password",
        confirm: "Conferma la nuova password",
        submit: "Cambia password",
        tooShort: "La nuova password è troppo corta.",
        mismatch: "Le password non coincidono.",
        wrongPassword: "La password non è corretta.",
      },
      twoFactor: {
        status: "Autenticazione a due fattori",
        enabledText: "Attiva",
        disabledText: "Non attiva",
        enable: "Configura l’autenticazione a due fattori",
        scanHint: "Scansioni questo codice con la Sua app di autenticazione, poi inserisca il codice che mostra.",
        codeLabel: "Codice di verifica",
        verify: "Verifica e attiva",
        disableSection: "Disattiva l’autenticazione a due fattori",
        password: "Password attuale",
        disable: "Disattiva",
        qrAlt: "Codice QR per la Sua app di autenticazione",
        secretHint: "Non riesce a scansionarlo? Inserisca invece questa chiave nell’app:",
        copySecret: "Copia chiave",
        // 0.31.0: the card's title; the state ("Attiva") stands beside it.
        title: "Autenticazione a due fattori",
        // 0.64 (keksdose): a lost authenticator's way back, and the accounts section's words.
        replaceTitle: "Ha perso l’autenticatore?",
        replaceHint:
          "Inserisca la password del Suo account per configurare un nuovo autenticatore. Quello attuale continua a funzionare finché non conferma il nuovo codice.",
        replace: "Sostituisci autenticatore",
        setupReauth:
          "L’autenticazione a due fattori cambia il modo in cui accede, perciò per configurarla serve prima la password del Suo account. Poi scansiona un codice con la Sua app di autenticazione.",
        turnedOn: "Autenticazione a due fattori attivata.",
        turnedOff: "Autenticazione a due fattori disattivata.",
        // 0.64: the backup codes, shown once, and how many are left.
        backupTitle: "Codici di riserva",
        backupHint:
          "Ogni codice permette di accedere una volta al posto del codice dell’app di autenticazione. Li conservi in un luogo sicuro: vengono mostrati solo ora.",
        backupLeft: (count) => (count === 1 ? "Resta 1 codice di riserva." : `Restano ${count} codici di riserva.`),
        backupRenew: "Crea nuovi codici di riserva",
        backupRenewHint: "I nuovi codici sostituiscono quelli precedenti, che smettono subito di funzionare.",
        backupCopy: "Copia i codici",
        backupDownload: "Scarica",
        backupDone: "Li ho salvati",
      },
      passkeys: {
        title: "Passkey",
        description: "Acceda con impronta, volto o PIN del dispositivo invece che con una password.",
        descriptionAlongside:
          "Acceda con impronta, volto o PIN del dispositivo. La Sua password continua a funzionare.",
        empty: "Ancora nessuna passkey",
        loading: "Caricamento delle passkey…",
        list: "Le Sue passkey",
        nameLabel: "Nome (facoltativo)",
        namePlaceholder: "ad es. Portatile, Telefono",
        add: "Aggiungi passkey",
        adding: "In attesa del dispositivo…",
        rename: "Rinomina",
        renameItem: (name) => `Rinomina ${name}`,
        renameField: (name) => `Nuovo nome per ${name}`,
        save: "Salva",
        cancel: "Annulla",
        delete: "Elimina",
        deleteItem: (name) => `Elimina ${name}`,
        deleteConfirm: (name) => `Eliminare «${name}»? Non potrà più essere usata per accedere.`,
        confirmDelete: "Elimina passkey",
        created: (date) => `Aggiunta il ${date}`,
        lastUsed: (date) => `Ultimo uso: ${date}`,
        neverUsed: "Mai usata",
      },
    },
    measuredGrid: {
      view: "Vista tabella",
      cellsView: "Celle",
      textView: "Testo",
      addRow: "Aggiungi riga",
      removeRow: (row) => `Rimuovi riga ${row}`,
      clear: "Svuota tabella",
      pasteHint: "Incolli un blocco da un foglio di calcolo in qualsiasi cella",
      cell: (column, row) => `${column}, riga ${row}`,
      rowNumber: "Riga",
      rowActions: "Azioni riga",
      keyboardHint:
        "I tasti freccia spostano tra le celle. Digiti per sostituire una cella, F2 per modificarla, Esc per annullare la modifica. Invio scende e aggiunge una riga alla fine.",
      lineError: (line) => `Impossibile leggere la riga ${line}`,
      points: (count) => (count === 1 ? "1 punto" : `${n(count)} punti`),
      problems: (count) => (count === 1 ? "1 cella non è un numero" : `${n(count)} celle non sono numeri`),
    },
    pageContents: { title: "In questa pagina" },
    common: {
      dismiss: "Chiudi",
      close: "Chiudi",
      clear: "Cancella",
      search: "Cerca",
      done: "Fine",
      cancel: "Annulla",
      save: "Salva",
      back: "Indietro",
      next: "Avanti",
      remove: "Rimuovi",
      loading: "Caricamento…",
      noResults: "Nessun risultato",
      fieldValue: (field, value) => `${field}: ${value}`,
      opensInNewTab: "si apre in una nuova scheda",
      aboutField: (field) => `Informazioni su «${field}»`,
      help: "Aiuto",
      showMore: "Altro",
      showLess: "Meno",
    },
    dataTable: {
      columns: "Colonne",
      selectAllRows: "Seleziona tutte le righe",
      sortHint: "Faccia clic per ordinare · Maiusc+clic per aggiungere un ordinamento",
      filter: "Filtra",
      close: "Chiudi",
      selectRow: "Seleziona riga",
      selectRows: "Seleziona righe",
      cancelSelection: "Annulla",
      rowDetails: "Dettagli",
      autoSize: "Adatta larghezza colonne",
      hiddenForWidth: "nascosta per mancanza di spazio",
      loading: "Caricamento…",
      filters: "Filtri",
      clearAll: "Cancella tutto",
      done: "Fine",
      pageSize: "Righe per pagina",
      pageSizeAll: "Tutte",
      prevPage: "Pagina precedente",
      nextPage: "Pagina successiva",
      clearFilter: "Cancella filtro",
      filterPlaceholder: "Filtra…",
      selectFilter: "Seleziona",
      selectAll: "Tutti",
      selectNone: "Nessuno",
      dateFrom: "Dal",
      dateTo: "Al",
      numberMin: "Min",
      numberMax: "Max",
      numberAbs: "Valore assoluto",
      presets: {
        today: "Oggi",
        yesterday: "Ieri",
        this_week: "Questa settimana",
        last_week: "Settimana scorsa",
        last_7_days: "Ultimi 7 giorni",
        last_30_days: "Ultimi 30 giorni",
        this_month: "Questo mese",
        last_month: "Mese scorso",
        last_3_months: "Ultimi 3 mesi",
        ytd: "Da inizio anno",
        last_year: "Anno scorso",
      },
      table: "Tabella dati",
      filterResults: (shown, total) => `${n(shown)} di ${n(total)} ${plural(total, "riga", "righe")}`,
      sortedAscending: (column) => `Ordinato per ${column}, crescente`,
      sortedDescending: (column) => `Ordinato per ${column}, decrescente`,
      sortCleared: (column) => `Ordinamento per ${column} rimosso`,
      pageChanged: (page, totalPages) => `Pagina ${n(page)} di ${n(totalPages)}`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Colonne (${n(visible)}/${n(total)})`,
      filterColumn: (column, active) => (active ? `Filtra ${column} (attivo)` : `Filtra ${column}`),
      keyFilter: (count) => (count === 1 ? "Solo questa riga" : `Solo queste ${n(count)} righe`),
      empty: "Nessuna voce",
      actions: "Azioni",
      edit: "Modifica",
      delete: "Elimina",
      booleanTrue: "Sì",
      booleanFalse: "No",
      booleanUnset: "Non impostato",
      loadMore: "Carica altro",
      allLoaded: "Tutte le righe caricate",
      sortBy: "Ordina per",
      sortDefault: "Ordine predefinito",
      sortAscending: "Crescente",
      sortDescending: "Decrescente",
    },
    miniCalendar: {
      previousMonth: "Mese precedente",
      nextMonth: "Mese successivo",
      // Already formatted in the provider's locale ("lunedì 14 settembre 2026").
      day: (date) => date,
      chooseStart: "Scelga una data di inizio",
      chooseEnd: "Scelga una data di fine",
      // "Data" is feminine and the formatted day cannot agree with a participle, so the
      // date follows a label instead of being the subject.
      startSelected: (date) => `Data di inizio: ${date}. Scelga una data di fine.`,
      rangeSelected: (from, to) =>
        `Periodo selezionato: da ${from} a ${to}. Scelga una data di inizio per ricominciare.`,
    },
    monthPicker: {
      previousYear: "Anno precedente",
      nextYear: "Anno successivo",
      panel: "Scegli un mese",
      month: (monthYear) => monthYear,
      previousMonth: "Mese precedente",
      nextMonth: "Mese successivo",
      today: "Oggi",
      yearPanel: "Scegli un anno",
      earlierYears: "Anni precedenti",
      laterYears: "Anni successivi",
      thisYear: "Quest’anno",
    },
    calendarHeatmap: {
      grid: "Valori giornalieri",
      day: (date, value) => `${date}: ${value}`,
      less: "Meno",
      more: "Più",
      truncated: (count) =>
        `Vengono mostrati i giorni più recenti; ${count === 1 ? "1 giorno precedente non è mostrato" : `${n(count)} giorni precedenti non sono mostrati`}.`,
    },
    datePicker: {
      apply: "Applica",
      cancel: "Annulla",
      presets: "Intervalli rapidi",
      panel: "Scegli una data",
      rangePanel: "Scegli un intervallo di date",
      clear: "Cancella",
      previousDay: "Giorno precedente",
      nextDay: "Giorno successivo",
      today: "Oggi",
    },
    popover: {
      panel: "Finestra a comparsa",
    },
    combobox: {
      search: "Cerca",
      noResults: "Nessun risultato",
      clear: "Cancella",
      loading: "Caricamento…",
      create: (query) => `Crea «${query}»`,
      selectedCount: (count) => `${n(count)} ${plural(count, "selezionato", "selezionati")}`,
      loadError: "Impossibile caricare i risultati",
      resultCount: (count) => `${n(count)} ${plural(count, "risultato", "risultati")}`,
      minChars: (count) => `Digiti almeno ${n(count)} ${plural(count, "carattere", "caratteri")}`,
    },
    multiSelect: {
      search: "Cerca",
      selectAll: "Seleziona tutto",
      clear: "Cancella",
      all: "Tutti",
      // The bare count, as in English: the trigger has always shown just the number.
      selectedCount: (count) => n(count),
    },
    calculator: {
      open: "Apri calcolatrice",
      panel: "Calcolatrice",
      calculation: "Calcolo",
      backspace: "Cancella ultimo carattere",
      clear: "Azzera",
      equals: "Uguale",
      done: "Fine",
      plus: "Più",
      minus: "Meno",
      times: "Per",
      divide: "Diviso",
      decimal: "Separatore decimale",
    },
    currency: {
      currency: "Valuta",
      search: "Cerca valuta",
    },
    chipInput: {
      // The quoted value is a citation; the participle agrees with the implied
      // "elemento" whatever the chip says.
      added: (value) => `«${value}» aggiunto`,
      removed: (value) => `«${value}» rimosso`,
      remove: "Rimuovi",
      atLimit: (max) => `Limite di ${n(max)} ${plural(max, "elemento", "elementi")} raggiunto`,
      duplicate: (value) => `«${value}» è già nell’elenco`,
    },
    swatchPicker: {
      none: "Nessun colore",
      mixed: "Misto: gli elementi selezionati hanno colori diversi",
    },
    iconPicker: {
      none: "Nessuna icona",
      mixed: "Misto: gli elementi selezionati hanno icone diverse",
      search: "Cerca icone",
      noResults: "Nessuna icona corrispondente",
      resultCount: (count) => `${n(count)} ${plural(count, "icona", "icone")}`,
    },
    passwordReveal: {
      show: "Mostra password",
      hide: "Nascondi password",
    },
    dangerConfirm: {
      arm: "Elimina…",
      confirm: "Elimina",
      cancel: "Annulla",
      prompt: "Questa operazione non può essere annullata.",
      password: "Password",
      phrase: (phrase) => `Digiti «${phrase}» per confermare`,
      acknowledge: "Ho letto cosa comporta questa operazione e desidero continuare.",
      needsPhrase: (phrase) => `Digiti «${phrase}» per confermare`,
      needsAcknowledge: "Spunti la casella per confermare",
      needsPassword: "Inserisca la password per confermare",
    },
    tabs: {
      add: "Aggiungi scheda",
      remove: (tab) => `Rimuovi ${tab}`,
      more: "Altre schede",
      previous: "Schede precedenti",
    },
    appShell: {
      collapse: "Comprimi barra laterale",
      expand: "Espandi barra laterale",
      toggleGroup: (groupLabel) => `${groupLabel}: pagine`,
      navigation: "Navigazione",
      openNavigation: "Apri la navigazione",
      closeNavigation: "Chiudi la navigazione",
    },
    topBar: {
      theme: "Cambia tema",
      language: "Lingua",
      languageCurrent: (name) => `Scegli la lingua, attuale: ${name}`,
      role: (value) => `Ruolo: ${value}`,
    },
    pickerSheet: {
      close: "Chiudi",
      done: "Fine",
    },
    dialogFrame: {
      close: "Chiudi",
    },
    bulkActionBar: {
      selected: (count) => `${n(count)} ${count === 1 ? "selezionato" : "selezionati"}`,
      clear: "Annulla selezione",
      cleared: "Selezione annullata",
    },
    swipeableRow: {
      actions: "Azioni della riga",
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3,4 MB").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      dropzone: "Caricamento file",
      browse: "Sfoglia",
      empty: "Trascini qui un file",
      emptyMultiple: "Trascini qui i file",
      hint: (accept) => (accept ? `Accettati: ${accept}` : "Qualsiasi tipo di file"),
      busy: "Caricamento…",
      rejectedPick: (count) =>
        count === 1 ? "Il file non è stato aggiunto" : `Nessuno dei ${n(count)} file è stato aggiunto`,
      // "file" is invariable in Italian ("1 file", "3 file"); only the verb agrees.
      rejectedType: (name) => `Il tipo di file di «${name}» non è supportato`,
      rejectedTypeOnly: (accept) => `Solo file ${accept}`,
      rejectedSize: (name, maxSize) => `«${name}» supera ${maxSize}`,
      rejectedCount: (name, maxFiles) => `«${name}» non è stato aggiunto: al massimo ${n(maxFiles)} file`,
      rejectedInvalid: (name) => `«${name}» non può essere usato qui`,
      rejectedMany: (count) =>
        count === 1 ? "1 file non è stato aggiunto" : `${n(count)} file non sono stati aggiunti`,
      selected: (count, firstName) => (count === 1 ? `«${firstName}» selezionato` : `${n(count)} file selezionati`),
      remove: (name) => `Rimuovi «${name}»`,
      clearAll: "Rimuovi tutti i file",
      removed: (name) => `«${name}» rimosso`,
      cleared: "Tutti i file rimossi",
    },
    // keksdose's it invoices.take_photo, camera_starting, camera_shutter and
    // shots_captured; kastlan's handover.takePhoto ("Fotocamera") and wizard addPhoto.
    // "foto" is invariable; only the participle agrees.
    camera: {
      takePhoto: "Scatta foto",
      choosePhoto: "Aggiungi foto",
      title: "Fotocamera",
      hint: "Inquadri il soggetto, poi tocchi l’otturatore.",
      starting: "Avvio della fotocamera…",
      shutter: "Scatta la foto",
      taken: (count) => `${n(count)} ${plural(count, "foto scattata", "foto scattate")}.`,
      done: (count) => `Usa ${n(count)} foto`,
    },
    // 0.66: AttachButton. "Aggiungi allegato" is the feedback field's attachmentAdd.
    attach: {
      trigger: "Allega",
      title: "Aggiungi allegato",
      camera: "Fotocamera",
      photos: "Foto",
      files: "File",
      screenshot: "Screenshot",
      close: "Chiudi",
      anotherPage: "Altra pagina",
    },
    wizard: {
      done: "Fine",
      cancel: "Annulla",
      back: "Indietro",
      next: "Avanti",
      skip: "Salta",
      finish: "Fine",
      submitting: "Creazione in corso…",
      steps: "Passaggi",
      step: (current, total) => `Passaggio ${n(current)} di ${n(total)}`,
      cancelTitle: "Scartare questo modulo?",
      confirmCancel: "I dati inseriti andranno persi.",
      cancelConfirmLabel: "Scarta",
      cancelDismissLabel: "Continua a modificare",
      reviewTitle: "Riepilogo",
      edit: "Modifica",
      missingRequired: "Compili tutti i campi obbligatori.",
      genericError: "Si è verificato un errore",
    },
    tour: {
      next: "Avanti",
      back: "Indietro",
      skip: "Salta",
      done: "Fine",
      awaitClickHint: "Faccia clic sull’elemento evidenziato per continuare",
      awaitInputHint: "Inserisca un valore nel campo evidenziato per continuare", // 0.46: TourStep.awaitInput (keksdose live #436).
      step: (current, total) => `${n(current)} / ${n(total)}`,
      // 0.50: guided form tours (docs/tours-harmonization.md §11).
      leaveEmpty: "Lascia vuoto",
      optional: "Facoltativo",
      gateHint: "Compili il campo evidenziato per continuare",
      gateReady: "Pronto. Prema Avanti o Invio per continuare.",
      awaitGateHint: "Salvi per continuare",
      awaitGateRefused: "Non è ancora stato salvato. Controlli il modulo e riprovi.",
      backToStep: (title) => `Torna a «${title}»`,
    },
    // 0.50: the form's "Guide me" (TourGuideButton, docs/tours-harmonization.md §11).
    tourGuide: {
      label: "Guidami",
      description: "La guida in questo modulo, campo per campo",
    },
    // 0.43.0 — docs/tours-harmonization.md §3, §8: the tours page. keksdose's reviewed words.
    tourCatalogue: {
      searchLabel: "Cerca tour",
      searchPlaceholder: "Cerca tour…",
      groupLabel: "Argomento",
      groupAll: (count) => `Tutti gli argomenti (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateLabel: "Filtra i tour",
      stateAll: (count) => `Tutti (${n(count)})`,
      stateTodo: (count) => `Da fare (${n(count)})`,
      stateDone: (count) => `Completati (${n(count)})`,
      showing: (shown, total) => `${n(shown)} di ${n(total)} tour`,
      noMatches: "Nessun tour corrisponde",
      noMatchesHint: "Provi un’altra parola o cancelli il filtro.",
      clearFilters: "Cancella filtri",
      badgeNew: "Nuovo",
      badgeUpdated: "Aggiornato",
      resetOn: (date, reason) => (reason ? `Reimpostato il ${date}: ${reason}` : `Reimpostato il ${date}`),
      points: (count) => `+${n(count)} pt`,
      steps: (count) => (count === 1 ? `${n(count)} passaggio` : `${n(count)} passaggi`),
      duration: (minutes) => `Circa ${n(minutes)} min`,
      completedOn: (date) => `Completato il ${date}`,
      completed: "Completato",
      notCompleted: "Non completato",
      markUndone: "Segna come non completato",
      start: "Avvia",
      replay: "Ripeti",
    },
    commandPalette: {
      clear: "Cancella ricerca",
      submit: "Cerca",
      close: "Chiudi",
      placeholder: "Cerca…",
      empty: "Nessun risultato",
      loading: "Ricerca in corso…",
      dialog: "Ricerca",
      error: "Ricerca non riuscita. Riprovi.",
    },
    globalSearch: {
      trigger: "Cerca",
      placeholder: "Cerca o vai a…",
      shortcut: (keys) => `Cerca (${keys})`,
      suggestions: "Provi",
      results: "Risultati",
    },
    sparkline: {
      rising: (first, last) => `In aumento da ${first} a ${last}`,
      falling: (first, last) => `In calo da ${first} a ${last}`,
      flat: (value) => `Stabile a ${value}`,
      single: (value) => `Un solo valore: ${value}`,
      noData: "Nessun dato",
      named: (name, summary) => `${name}: ${summary}`,
    },
    statTile: {
      increase: (amount) => `In aumento di ${amount}`,
      decrease: (amount) => `In calo di ${amount}`,
      unchanged: "Nessuna variazione",
      better: (change) => `${change} (favorevole)`,
      worse: (change) => `${change} (sfavorevole)`,
      noValue: "Nessun dato",
      loading: "Caricamento…",
    },
    signaturePad: {
      label: "Firma",
      instructions: "Firmi nel riquadro con il mouse, il dito o una penna.",
      typedFallbackHint: "Se non può disegnare, scriva invece il Suo nome.",
      empty: "Ancora nessun tratto",
      signed: "Firma tracciata",
      undo: "Annulla l’ultimo tratto",
      clear: "Cancella",
      save: "Salva firma",
      useTyped: "Scrivi il nome",
      useDrawn: "Disegna la firma",
      typedName: "Nome e cognome",
      cleared: "Firma cancellata",
      undone: "Ultimo tratto rimosso",
      viewEmpty: "Non firmato",
      viewDrawn: "Firma autografa",
      viewTyped: (name) => `Firmato con il nome digitato ${name}`,
    },
    passwordStrength: {
      // Agrees with "password" (feminine in Italian).
      tooShort: "Troppo corta",
      weak: "Debole",
      fair: "Discreta",
      good: "Buona",
      strong: "Forte",
      announcement: (level) => `Sicurezza della password: ${level}`,
      // Unformatted, as in the English default.
      ruleLength: (minLength) => `Almeno ${n(minLength)} ${plural(minLength, "carattere", "caratteri")}`,
      ruleCase: "Maiuscole e minuscole",
      ruleDigit: "Un numero",
      ruleSymbol: "Un simbolo",
      optional: (rule) => `${rule} (facoltativo)`,
      met: "Soddisfatto:",
      notMet: "Non soddisfatto:",
      tooLong: (maxBytes) =>
        `Al massimo ${n(maxBytes)} ${plural(maxBytes, "carattere", "caratteri")} (le lettere accentate e le emoji contano più di uno).`,
    },
    seriesChart: {
      resetZoom: "Reimposta zoom",
      zoomBack: "Indietro",
      zoomWindow: "Intervallo visibile",
      zoomWindowRange: (from, to) => `da ${from} a ${to}`,
      zoomHint:
        "Trascini per ingrandire: una selezione più o meno quadrata ingrandisce entrambi gli assi, una lunga e sottile solo il proprio. Su uno schermo tattile, un dito legge i valori e due dita ingrandiscono e spostano. Per ingrandire su un trackpad avvicinando o allontanando due dita, oppure con il mouse tenendo premuto Ctrl e girando la rotellina, faccia prima clic sul grafico. «Indietro» annulla un passo di zoom; un doppio clic o «Reimposta zoom» mostra di nuovo l’intervallo intero.",
      empty: "Nessun dato",
      legend: "Serie",
      points: "Valori del grafico",
      nameFromAxes: (ordinates, abscissa) => (abscissa ? `${ordinates} in funzione di ${abscissa}` : ordinates),
      stackPart: (total, part) => `${total}, di cui ${part}`,
    },
    pieChart: {
      slices: "Settori del grafico",
      slice: (label, value, percent) => `${label}: ${value} (${percent})`,
      sliceShare: (label, percent) => `${label}: ${percent}`,
      total: "Totale",
      empty: "Nessun dato",
      legend: "Categorie",
    },
    treemap: {
      tile: (name, value, share) => `${name}: ${value}${share ? ` (${share})` : ""}`,
      group: (name, value, share) => `${name}, gruppo: ${value}${share ? ` (${share})` : ""}`,
      inGroup: (name, group) => `${name}, in ${group}`,
    },
    confirmDialog: {
      confirm: "Conferma",
      cancel: "Annulla",
      typed: (text) => `Digiti «${text}» per confermare`,
    },
    floatingPanel: {
      close: "Chiudi",
      badge: (count) => `${n(count)} ${plural(count, "nuovo", "nuovi")}`,
    },
    copyButton: {
      copy: "Copia",
      copyNamed: (name) => `Copia ${name}`,
      copied: "Copiato",
      failed: "Copia non riuscita",
      copiedAnnouncement: "Copiato negli appunti",
      failedAnnouncement: "Impossibile copiare negli appunti",
    },
    list: {
      unread: "Non letto",
      opensInNewTab: "si apre in una nuova scheda",
      showAll: (count) => `Mostra tutto (${n(count)})`,
      showFewer: "Mostra meno",
    },
    breadcrumbs: {
      label: "Percorso di navigazione",
      showAll: "Mostra percorso completo",
    },
    toast: {
      close: "Chiudi notifica",
      notifications: "Notifiche",
      undo: "Annulla",
      redo: "Ripeti",
    },
    form: {
      save: "Salva",
      cancel: "Annulla",
      submitShortcut: (apple) => (apple ? "⌘ Invio" : "Ctrl+Invio"),
    },
    descriptionList: {
      empty: "—",
    },
    lineItems: {
      add: "Aggiungi riga",
      remove: (row) => `Rimuovi riga ${row}`,
      confirmRemove: (row) => `Rimuovere la riga ${row}? Prema di nuovo per confermare`,
      row: (row) => `Riga ${row}`,
      cell: (column, row) => `${column}, riga ${row}`,
      totals: "Totale",
    },
    progressBar: {
      unlimited: "Illimitato",
      overLimit: (amount) => `${amount} oltre il limite`,
    },
    signedAmount: {
      positive: (amount) => `più ${amount}`,
      negative: (amount) => `meno ${amount}`,
    },
    errorBoundary: {
      title: "Si è verificato un errore",
      message: "Impossibile mostrare questa parte della pagina. Riprovi o ricarichi la pagina.",
      retry: "Riprova",
      details: "Dettagli dell’errore",
      reload: "Ricarica",
      updateTitle: "È disponibile una nuova versione",
      updateMessage:
        "Una parte dell’app è cambiata da quando questa pagina è stata caricata. Ricarichi per ottenere la nuova versione.",
      offlineTitle: "Nessuna connessione",
      offlineMessage: "Impossibile caricare questa pagina senza connessione. Si riconnetta, poi ricarichi la pagina.",
      copyReport: "Copia il rapporto di errore",
      reported: "L’errore è stato segnalato automaticamente.",
      reportedAs: (reference) => `Segnalato con riferimento ${reference}`,
    },
    authedImage: {
      loading: "Caricamento immagine…",
      loadError: "Impossibile caricare l’immagine",
      failedImage: (alt) => `${alt}: impossibile caricare l’immagine`,
    },
    imageGrid: {
      list: "Immagini",
      item: (index, count) => `Immagine ${n(index)} di ${n(count)}`,
      actions: (name) => `Azioni per ${name}`,
    },
    lightbox: {
      dialog: "Visualizzatore immagini",
      close: "Chiudi",
      previous: "Immagine precedente",
      next: "Immagine successiva",
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `Immagine ${n(index)} di ${n(count)}`,
      download: "Scarica",
      zoom: "Ingrandisci",
      noPreview: "Nessuna anteprima disponibile per questo file",
      openInNewTab: "Apri in una nuova scheda",
    },
    zoomableImage: {
      viewer: (alt) => (alt ? `Immagine ingrandibile: ${alt}` : "Immagine ingrandibile"),
      hint: "Prema + o − per ingrandire o ridurre e 0 per adattare alla larghezza.",
      controls: "Zoom",
      zoomIn: "Ingrandisci",
      zoomOut: "Riduci",
      fit: "Adatta alla larghezza",
      level: (percent) => `Zoom ${n(percent)}%`,
      fitted: "Adattata alla larghezza",
    },
    writeLock: {
      reason: "Può visualizzarlo, ma non modificarlo.",
      offline: "Richiede una connessione.",
    },
    accountState: {
      // Agreeing with "account" (masculine): the chip is the state of an account.
      active: "Attivo",
      inactive: "Non attivo",
      invited: "Invitato",
      registered: "Registrato",
      unverified: "Non verificato",
      passwordChange: "Deve cambiare la password",
      deletion: "Eliminazione richiesta",
      deletionOn: (date) => `Eliminazione il ${date}`,
    },
    shareCard: {
      dialogTitle: "Condividi",
      close: "Chiudi",
      email: "Indirizzo email",
      emailOptional: "Indirizzo email (facoltativo)",
      // example.com is reserved for examples (RFC 2606); a localised domain is real.
      emailPlaceholder: "nome@example.com",
      invalidEmail: "Inserisca un indirizzo email completo.",
      role: "Ruolo",
      roleOf: (name) => `Ruolo di ${name}`,
      add: "Condividi",
      whoHasAccess: "Chi ha accesso",
      nobodyYet: "Nessun altro ha ancora accesso.",
      pending: "In attesa",
      openInvite: "Link di invito aperto",
      copyLink: "Copia link",
      team: "Team",
      teamHint: (name) => `Tutti i membri di ${name} avranno accesso.`,
      remove: "Rimuovi accesso",
      removeConfirm: (name) => `Rimuovere l’accesso di ${name}?`,
      revokePending: "Ritira invito",
      revokePendingConfirm: (name) => `Ritirare l’invito per ${name}?`,
      failed: "Non ha funzionato. Riprovi.",
      loading: "Caricamento…",
    },
    reauthDialog: {
      title: "Confermi la Sua identità",
      description: "Inserisca la password attuale per continuare.",
      password: "Password attuale",
      submit: "Continua",
      cancel: "Annulla",
    },
    // 0.35: keksdose's reviewed Italian (its `boot.slow` / `boot.waking`), which is canon.
    serverWake: {
      slow: "Sta ancora caricando: ci vuole più del solito.",
      waking: (appName) =>
        `Il server si addormenta quando nessuno usa ${appName ?? "l’app"}, perciò la prima richiesta dopo una pausa deve prima riavviarlo. Può volerci un momento: non va perso nulla, la pagina si riempie da sola.`,
    },
    // 0.28.0 — docs/legal-harmonization.md §4.3/§4.4: keksdose's reviewed Italian, and
    // Kurvenschmiede's for the browser section and the beta notice; formal, "Lei" and
    // "Suo" capitalised, like the rest of this catalogue.
    legal: {
      navLabel: "Note legali",
      links: {
        impressum: "Impressum",
        privacy: "Privacy",
        terms: "Condizioni d’uso",
        security: "Sicurezza",
        accessibility: "Accessibilità",
      },
      titles: {
        impressum: "Impressum",
        privacy: "Informativa sulla privacy",
        terms: "Condizioni d’uso",
      },
      backHome: "Torna alla pagina iniziale",
      // The elided article stays glued to the link: "e l’Informativa", no space (§4.4).
      accept: "Accetto le {terms} e l’{privacy}",
      acceptWithAge: (minAge) => `Ho almeno ${minAge} anni e accetto le {terms} e l’{privacy}`,
      changeNotice: {
        terms: (date) => `Le nostre Condizioni d’uso cambiano a partire dal ${date}.`,
        privacy: (date) => `La nostra Informativa sulla privacy cambia a partire dal ${date}.`,
        read: "Leggi il nuovo testo",
      },
      notice: {
        beta: "Beta chiusa. Questi testi non sono ancora stati verificati da un avvocato e lo saranno prima di un lancio pubblico.",
        privacy:
          "Beta chiusa. Le formulazioni legali qui sotto non sono ancora state verificate da un avvocato; lo saranno prima di un lancio pubblico. Le descrizioni tecniche — cosa viene memorizzato, dove e chi può leggerlo — descrivono ciò che il software fa davvero oggi e sono pensate per essere verificate rispetto a esso.",
      },
      translation: {
        note: (o) => `Questa è una traduzione fornita per Sua comodità. Fa fede la versione in ${o.bindingLanguage}.`,
        show: (o) => `Mostra la versione in ${o.bindingLanguage}`,
      },
      updated: (date) => `Ultimo aggiornamento: ${date}`,
      summary: {
        title: "In breve",
        note: "Questo riepilogo serve da orientamento; fa fede solo il testo completo.",
      },
      sections: {
        impressum: {
          operator: {
            title: "Gestore",
            body: (o) =>
              `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nL’indirizzo postale completo viene fornito su richiesta a chiunque abbia un legittimo interesse giuridico; scriva all’indirizzo di contatto qui sotto.`,
          },
          contact: {
            title: "Contatto",
            body: (o) => `Email: ${o.email}`,
          },
          disclaimer: {
            title: "Responsabilità per contenuti e link",
            body: "Questo è un progetto privato e non commerciale, offerto nell’ambito di una beta chiusa, senza garanzia. I siti esterni a cui rimandiamo sono di responsabilità dei rispettivi gestori; non abbiamo alcun controllo sui loro contenuti.",
            // 0.32.0 — the commercial variant (docs/billing-harmonization.md §8). "Piano"
            // and "abbonamento" as the `billing` namespace.
            commercial:
              "Questo è un servizio commerciale. I piani a pagamento sono venduti dal nostro rivenditore, che agisce in qualità di Merchant of Record: vende l’abbonamento in nome proprio, incassa il pagamento, emette la fattura e gestisce l’IVA, e all’acquisto si applicano le sue condizioni di vendita. Ci impegniamo affinché i contenuti di questo servizio siano corretti, ma non possiamo garantire che siano completi o aggiornati. I siti esterni a cui rimandiamo sono di responsabilità dei rispettivi gestori; non abbiamo alcun controllo sui loro contenuti.",
          },
          // 0.63: the credits for the kit's default chart palette (Staunlabor's wording,
          // the charts only).
          credits: {
            title: "Ringraziamenti",
            body: "I colori dei grafici provengono da «{palette}», la palette categoriale di {site}. Le sue otto tonalità sono state verificate da anyplot.ai per deuteranopia, protanopia e tritanopia e calibrate per carta calda.",
          },
        },
        privacy: {
          controller: {
            title: "Titolare del trattamento",
            // "Titolare", as the title says: in the GDPR's Italian the "responsabile del
            // trattamento" is the processor (Art. 28), not the controller.
            body: (o) =>
              `Il titolare del trattamento dei dati personali in questo servizio è:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nEmail: ${o.email}\n\nL’indirizzo postale completo viene fornito su richiesta agli interessati e alle autorità di controllo.`,
          },
          legal_basis: {
            title: "Base giuridica",
            body: "Poiché il gestore risiede in Svizzera, il trattamento è disciplinato dalla Legge federale svizzera sulla protezione dei dati (LPD). Dove il Regolamento generale sulla protezione dei dati dell’UE (GDPR) si applica a Lei, ci basiamo sull’esecuzione di un contratto per fornire il servizio (art. 6, par. 1, lett. b GDPR) e sul nostro legittimo interesse a gestirlo e proteggerlo (art. 6, par. 1, lett. f GDPR).",
          },
          browser: {
            title: "Che cosa salva il Suo browser",
            lead: "L’app non imposta alcun cookie e salva quanto segue nella memoria del Suo browser:",
            tail: "Niente di tutto ciò viene usato per tracciarLa. Le voci in attesa di invio ci vengono trasmesse non appena possibile. Tutto questo scompare quando cancella i dati del sito, e uscendo dall’account vengono rimossi i token di accesso.",
            commercial:
              "Niente di tutto ciò viene usato per tracciarLa. Le voci in attesa di invio ci vengono trasmesse non appena possibile. Tutto questo scompare quando cancella i dati del sito, e uscendo dall’account vengono rimossi i token di accesso. Il pagamento avviene in una finestra di Paddle, sul dominio proprio di Paddle; ciò che questa finestra vi salva (ad esempio un cookie di sicurezza e alcune impostazioni) è disciplinato dall’informativa sulla privacy di Paddle.",
            // 0.61 (Marcel 2026-11-12): the persisted cache and the shared-computer flag, for an app's entries.
            standardEntries: {
              recentData: (hours) =>
                `I dati caricati di recente, perché le pagine si aprano anche senza connessione; ciò che ha più di ${hours === 1 ? "1 ora" : `${hours} ore`} l’app non lo usa più e lo rimuove alla successiva apertura. Non ne resta nulla se accede con «Questo è un computer condiviso»`,
              sharedComputer:
                "Se all’accesso ha scelto «Questo è un computer condiviso», conservato insieme alla scheda",
              // 0.63 (auth §12.9): the sign-in `@eifi1/ui-kit/accounts` keeps.
              session:
                "Il Suo accesso, finché non esce dall’account: i token di accesso e i dati del Suo account, come il nome e l’indirizzo e-mail. Dopo un accesso con «Questo è un computer condiviso», conservato solo insieme alla scheda",
            },
          },
          rights: {
            title: "I Suoi diritti",
            lead: "Ha diritto di accesso, rettifica, cancellazione, limitazione, portabilità dei dati e opposizione.",
            tail: "Se si trova in Svizzera può rivolgersi all’Incaricato federale della protezione dei dati e della trasparenza (IFPDT); se si trova nell’UE può presentare reclamo alla Sua autorità di controllo locale.",
          },
          contact: {
            title: "Contatto per la protezione dei dati",
            body: (o) => `Per qualsiasi richiesta sulla privacy, si rivolga a: ${o.email}`,
          },
        },
        terms: {
          warranty: {
            title: "Nessuna garanzia",
            body: "Il servizio è fornito «così com’è» e «come disponibile», senza garanzie di alcun tipo nei limiti consentiti dalla legge. Come beta può contenere errori, cambiare o essere interrotto in qualsiasi momento: conservi copie di backup dei dati importanti.",
          },
          liability: {
            title: "Limitazione di responsabilità",
            body: "Nei limiti consentiti dalla legge applicabile, il gestore non è responsabile per danni indiretti o consequenziali derivanti dall’uso o dall’impossibilità di usare il servizio. Nulla di quanto qui previsto limita la responsabilità che non può essere limitata per legge.",
          },
          changes: {
            title: "Modifiche a queste condizioni",
            body: "Possiamo aggiornare queste condizioni con l’evoluzione del servizio. Annunciamo ogni modifica sostanziale almeno 30 giorni prima della sua entrata in vigore, via email e nell’app, insieme al nuovo testo. Se non è d’accordo, può opporsi o eliminare il Suo account prima di tale data, e può esportare i Suoi dati fino ad allora. Se continua a usare il servizio dopo tale data, si applicano le condizioni modificate. Le modifiche che vanno solo a Suo vantaggio, o che sono imposte dalla legge, si applicano senza questo preavviso e non è possibile opporvisi. Se si oppone a una modifica, possiamo chiudere il Suo account alla data della sua entrata in vigore.",
            commercial:
              "Possiamo aggiornare queste condizioni con l’evoluzione del servizio. Annunciamo ogni modifica sostanziale almeno 30 giorni prima della sua entrata in vigore, via email e nell’app, insieme al nuovo testo. Se non è d’accordo, può opporsi o eliminare il Suo account prima di tale data, e può esportare i Suoi dati fino ad allora. Se continua a usare il servizio dopo tale data, si applicano le condizioni modificate. Le modifiche che vanno solo a Suo vantaggio, o che sono imposte dalla legge, si applicano senza questo preavviso e non è possibile opporvisi. Se si oppone a una modifica, possiamo chiudere il Suo account alla data della sua entrata in vigore. Se ha pagato un periodo che va oltre tale data, Le rimborsiamo la parte non utilizzata.",
          },
          language: {
            title: "Lingua",
            body: (o) =>
              `Le presenti condizioni sono redatte in ${o.bindingLanguage}. Le traduzioni in altre lingue sono fornite solo per comodità; in caso di divergenza prevale la versione in ${o.bindingLanguage}.`,
          },
          law: {
            title: "Legge applicabile",
            body: (o) =>
              `Queste condizioni sono disciplinate dal diritto svizzero, con esclusione delle norme sui conflitti di legge. Nei limiti consentiti dalla legge, il foro competente è ${o.city} (${o.region}), ${o.country}.`,
          },
        },
      },
    },
    // 0.29.0 — docs/auth-harmonization.md: keksdose's reviewed Italian (auth.*,
    // verify_email, error.not_found_*, budget_share.join_*), kastlan's for the names and
    // the 2FA prompt; written fresh where neither app had the sentence. Formal, "Lei" and
    // "Suo" capitalised; headings addressed formally ("Scelga", not keksdose's "Scegli").
    signIn: {
      email: "Email",
      password: "Password",
      submit: "Accedi",
      passkey: "Accedi con una passkey",
      forgotPassword: "Password dimenticata?",
      noAccount: "Non ha ancora un account?",
      register: "Crea account",
      invalidCredentials: "L’indirizzo email o la password non sono corretti.",
      failed: "Accesso non riuscito. Riprovi.",
      passkeyFailed: "Accesso con passkey non riuscito.",
      deactivatedHint: "Account disattivato? Scriva a {contact}.",
      // "Account creato con…" rather than "Si è registrato con…", which needs a gender.
      tagHint: (taggedAddress) => `Account creato con ${taggedAddress}? Usi quell’indirizzo.`,
      twoFactorTitle: "Autenticazione a due fattori",
      twoFactorIntro: "Inserisca il codice mostrato dalla Sua app di autenticazione.",
      code: "Codice 2FA",
      verify: "Verifica",
      codeInvalid: "Codice 2FA non valido.",
      setPasswordTitle: "Scelga una nuova password",
      setPasswordIntro: "Per questo account è stata richiesta una nuova password. Ne scelga una e accederà subito.",
      newPassword: "Nuova password",
      confirmPassword: "Ripeti la nuova password",
      passwordMismatch: "Le password non coincidono.",
      setPasswordSubmit: "Imposta la password e accedi",
      setPasswordFailed: "Impossibile impostare la password.",
      expired: "Questo accesso è scaduto. Acceda di nuovo.",
      backToSignIn: "Torna all’accesso",
      // kastlan's backup-code words ("codice di riserva" — not keksdose's "codice di
      // recupero", which is the key of its end-to-end encryption).
      useRecoveryCode: "Usa un codice di riserva",
      useAuthenticatorCode: "Usa la Sua app di autenticazione",
      recoveryCode: "Codice di riserva",
      recoveryIntro:
        "Inserisca uno dei codici di riserva che ha salvato quando ha attivato l’autenticazione a due fattori.",
      recoveryCodeHint: (length) => `${n(length)} lettere e cifre. Trattini e spazi non contano.`,
      recoveryCodeInvalid: "Questo codice di riserva non è valido o è già stato usato.",
      rateLimited,
      // 0.31.0: the same words as `landing.requestAccess`.
      requestAccess: "Richiedi l’accesso",
    },
    register: {
      firstName: "Nome",
      lastName: "Cognome",
      lastNameOptional: "Cognome (facoltativo)", // 0.71: RegisterForm lastNameRequired={false} (keksdose).
      email: "Email",
      emailTagUse: (address) => `Usa ${address}`,
      emailTagHint:
        "Molti provider recapitano nome+tag@… nella stessa casella, così la posta di questa app è filtrabile e riconoscibile. Verifichi che il Suo lo faccia prima di farci affidamento: accederebbe con l’indirizzo con il tag.",
      invitedEmailHint: "L’indirizzo a cui è stato inviato il Suo invito.",
      invitedTagNote: "L’indirizzo con il tag riceve una propria email di conferma.",
      password: "Password",
      confirmPassword: "Ripeti la password",
      passwordMismatch: "Le password non coincidono.",
      language: "Lingua",
      submit: "Crea account",
      haveAccount: "Ha già un account?",
      signIn: "Accedi",
      emailTaken: "Esiste già un account con questo indirizzo email.",
      registrationClosed:
        "I nuovi account si creano solo su invito. Chieda al gestore di invitare il Suo indirizzo email.",
      invitationInvalid: "Questo link di invito non è valido.",
      invitationExpired: "Questo invito è scaduto. Ne chieda uno nuovo.",
      failed: "Registrazione non riuscita. Riprovi.",
      rateLimited,
    },
    completeName: {
      title: "Completi il Suo nome",
      description:
        "Nome e cognome ora vengono richiesti separatamente. Controlli quanto è già compilato e aggiunga ciò che manca.",
      firstName: "Nome",
      lastName: "Cognome",
      lastNameOptional: "Cognome (facoltativo)", // 0.71: CompleteNameDialog lastNameRequired={false}.
      save: "Salva",
      later: "Più tardi",
      failed: "Impossibile salvare il Suo nome. Riprovi.",
    },
    forgotPassword: {
      title: "Password dimenticata",
      intro: "Inserisca l’indirizzo email del Suo account. Le invieremo un link per scegliere una nuova password.",
      email: "Email",
      submit: "Invia il link",
      sent: (email) => `Se esiste un account per ${email}, il link è in arrivo.`,
      sentHint: "Il link è valido per un’ora e funziona una sola volta. Controlli anche la cartella spam.",
      backToSignIn: "Torna all’accesso",
      error: "Richiesta non riuscita. Riprovi più tardi.",
      rateLimited,
    },
    resetPassword: {
      title: "Scelga una nuova password",
      checking: "Verifica del link…",
      intro: (email) => `Sta impostando una nuova password per ${email}.`,
      newPassword: "Nuova password",
      confirmPassword: "Ripeti la nuova password",
      mismatch: "Le password non coincidono.",
      submit: "Salva password",
      failed: "Impossibile cambiare la password.",
      noToken: "Questo link è incompleto.",
      invalid: "Questo link non è valido o è scaduto.",
      invalidHint: "I link sono validi per un’ora e funzionano una sola volta. Ne richieda semplicemente uno nuovo.",
      requestNew: "Richiedi un nuovo link",
      success: "La Sua password è stata cambiata. Ora può accedere con quella.",
      sessionsEnded: "I dispositivi connessi sono stati disconnessi: lì dovrà accedere di nuovo.",
      signIn: "Vai all’accesso",
      rateLimited,
    },
    verifyEmail: {
      title: "Confermi il Suo indirizzo email",
      verifying: "Conferma in corso…",
      verified: "Il Suo indirizzo email è confermato.",
      continue: "Continua",
      invalid: "Questo link di conferma non è valido",
      expired: "Questo link di conferma è scaduto",
      noToken: "A questo link manca il token di conferma.",
      invalidHint: "Il link potrebbe essere scaduto o già stato usato.",
      requestInApp: "Può richiederne uno nuovo dall’app.",
      requestHere: "Può richiederne uno nuovo qui.",
      resend: "Invia di nuovo",
      resendIn: (seconds) => `Invia di nuovo tra ${n(seconds)} s`,
      resent: "Email di conferma inviata",
      resendError: "Impossibile inviare l’email di conferma",
      rateLimited,
      banner: "Confermi il Suo indirizzo email.",
      dismiss: "Non ora",
    },
    notFound: {
      title: "Pagina non trovata",
      body: "Questo indirizzo non esiste (più). Forse è un errore di battitura, oppure la pagina è stata spostata.",
      home: "Vai alla pagina iniziale",
      app: "Torna all’app",
    },
    acceptInvitation: {
      title: "Accetta l’invito",
      accepting: "Adesione in corso…",
      accepted: "Invito accettato.",
      // "Ora fa parte di…" rather than "Si è unito/a a…", which needs a gender.
      joined: (name) => `Ora fa parte di ${name}.`,
      continue: "Continua",
      invalid: "Impossibile unirsi con questo link",
      expired: "Questo invito è scaduto",
      noToken: "A questo link manca il token di invito.",
      askAgain: "Chieda a chi ha inviato l’invito di mandarne uno nuovo.",
      signInFirst: "Acceda per accettare questo invito",
      signInHint: "Usi l’account a cui è stato inviato l’invito.",
      signIn: "Accedi",
      register: "Crea account",
    },
    companySwitcher: {
      switchCompany: "Cambia azienda",
      heading: "Aziende",
      current: (name) => `Azienda: ${name}`,
      currentMark: "(attuale)",
      switching: "Cambio azienda in corso…",
    },
    // 0.30.0 — docs/user-admin-harmonization.md: keksdose's reviewed Italian for the admin
    // words (admin.users.*), Kurvenschmiede's for transfer, invitations and sessions,
    // kastlan's for the company, the throttle and "Esci ovunque"; written fresh where no
    // app had the sentence. "Lei", and phrased so that no sentence about the reader needs
    // a gender ("disconnesso/a").
    emailChange: {
      title: "Indirizzo email",
      current: "Indirizzo attuale",
      newEmail: "Nuovo indirizzo email",
      password: "Password attuale",
      passwordHint: "Accede con il Suo indirizzo, quindi per cambiarlo serve la password.",
      emailTagUse: (address) => `Usa ${address}`,
      emailTagHint:
        "Molti provider recapitano nome+tag@… nella stessa casella, così la posta di questa app è filtrabile e riconoscibile. Verifichi che il Suo lo faccia prima di farci affidamento: accederebbe con l’indirizzo con il tag.",
      submit: "Cambia indirizzo email",
      sameAsCurrent: "Questo è già il Suo indirizzo.",
      emailTaken: "Esiste già un account con questo indirizzo email.",
      wrongPassword: "La password non è corretta.",
      pending: (newEmail) => `Confermi il link che abbiamo inviato a ${newEmail}.`,
      pendingHint: (currentEmail) =>
        `Fino ad allora continua ad accedere con ${currentEmail}. Controlli anche la cartella spam.`,
      resend: "Invia di nuovo il link",
      resent: "Abbiamo inviato di nuovo il link.",
      cancel: "Annulla la modifica",
      confirmed: (email) => `Il Suo indirizzo email ora è ${email}.`,
      passkeyNote:
        "Le Sue passkey continuano a funzionare. Il Suo dispositivo potrebbe ancora mostrarle con il vecchio indirizzo.",
      rateLimited,
      failed: "Non ha funzionato. Riprovi.",
    },
    // 0.36.0 — docs/notifications-harmonization.md §4.2: the notification cards. The push
    // and device words follow keksdose's reviewed Italian.
    notifications: {
      typesTitle: "Avvisami per",
      typesDescription: "Scelga di cosa essere avvisato, e come.",
      channelApp: "Nell’app",
      channelPush: "Push",
      channelEmail: "E-mail",
      emailUnverified: "Confermi il Suo indirizzo per riceverle.",
      digestCadence: "Frequenza",
      digestWeekly: "Settimanale",
      digestMonthly: "Mensile",
      typesLoading: "Caricamento delle impostazioni di notifica…",
      typesEmpty: "Non ci sono notifiche per questo account.",
      quietTitle: "Ore di silenzio",
      quietDescription: (inbox, held) =>
        held
          ? inbox
            ? "Le notifiche push attendono in questa fascia oraria e arrivano quando finisce. Nella Sua casella arrivano subito."
            : "Le notifiche push attendono in questa fascia oraria e arrivano quando finisce."
          : inbox
            ? "Nessuna notifica push in questa fascia oraria. Arrivano comunque nella Sua casella."
            : "Nessuna notifica push in questa fascia oraria.",
      quietZone: (zone) => `Nel Suo fuso orario (${zone}), che segue l’ultimo dispositivo che ha usato.`,
      quietFrom: "Dalle",
      quietUntil: "Alle",
      quietIncomplete:
        "Imposti sia l’ora di inizio sia quella di fine. Le ore di silenzio valgono solo quando sono impostate entrambe.",
      regions: {
        Africa: "Africa",
        America: "Americhe",
        Antarctica: "Antartide",
        Arctic: "Artide",
        Asia: "Asia",
        Atlantic: "Atlantico",
        Australia: "Australia",
        Europe: "Europa",
        Indian: "Oceano Indiano",
        Pacific: "Pacifico",
      },
      pushTitle: "Notifiche push",
      pushDescription: "Notifiche su questo dispositivo, anche quando l’app è chiusa.",
      unsupported: "Questo browser non supporta le notifiche push.",
      iosInstall: (app) =>
        `Su iPhone o iPad aggiunga prima ${app} alla schermata Home: iOS recapita le notifiche solo all’app installata.`,
      notConfigured: "Le notifiche push non sono configurate su questo server.",
      blocked: "Le notifiche sono bloccate nelle impostazioni di questo browser.",
      on: "Le notifiche sono attive per questo dispositivo.",
      off: "Le notifiche sono disattivate per questo dispositivo.",
      otherAccount:
        "Questo browser riceve le notifiche di un altro account. Le attivi qui per riceverle sull’account con cui ha effettuato l’accesso.",
      sharedComputer:
        "Non disponibile su un computer condiviso: questo browser continuerebbe a ricevere le Sue notifiche anche dopo che avrà lasciato il computer.",
      enable: "Attiva notifiche",
      disable: "Disattiva",
      sendTest: "Invia un test",
      enableFailed: "Impossibile attivare le notifiche.",
      noServiceWorker: "Impossibile raggiungere il service worker dell’app. Ricarichi la pagina e riprovi.",
      pushTimeout: "Il servizio push del browser non ha risposto. Controlli la connessione e riprovi.",
      testSent: (count) => `Test inviato a ${n(count)} ${plural(count, "dispositivo", "dispositivi")}`,
      testNone: "Nessun dispositivo ha accettato il test. Attivi prima le notifiche per questo dispositivo.",
      testFailed: "Impossibile inviare la notifica di prova.",
      explainerTitle: "Attivare le notifiche?",
      explainerBody: (app) =>
        `${app} invia notifiche solo per ciò che sceglie Lei, e può disattivarle in qualsiasi momento.`,
      explainerHint: "Il browser Le chiederà poi il permesso.",
      explainerContinue: "Continua",
      devicesTitle: "Dispositivi di notifica",
      devicesDescription:
        "Tutti i dispositivi che ricevono notifiche push per il Suo account. Rimuova quelli che non usa più.",
      devicesLoading: "Caricamento dei dispositivi…",
      devicesEmpty: "Nessun dispositivo riceve ancora notifiche.",
      unknownDevice: "Dispositivo sconosciuto",
      thisDevice: "Questo dispositivo",
      added: (date) => `Aggiunto il ${date}`,
      lastDelivery: (date) => `Ultimo recapito il ${date}`,
      noDelivery: "Ancora nessun recapito",
      failures: (count) => `${n(count)} ${plural(count, "recapito fallito", "recapiti falliti")} di fila`,
      remove: "Rimuovi",
      // Starts with `remove`, the button's visible text, for voice control.
      removeItem: (device) => `Rimuovi ${device}`,
      removePrompt: "Smettere di inviare notifiche a questo dispositivo?",
      deviceTypes: "Tipi su questo dispositivo",
      deviceTypesDescription: "Disattivi un tipo per silenziarlo solo su questo dispositivo.",
      deviceTypesEmpty: "Nessun tipo ha le notifiche push attive.",
      inboxTitle: "Casella",
      inboxLoading: "Caricamento delle notifiche…",
      inboxEmpty: "È in pari: niente di nuovo.",
      markAllRead: "Segna tutte come lette",
      clearAll: "Elimina tutte",
      clearPrompt: "Eliminare tutte le notifiche dalla casella?",
      showMore: "Mostra altre",
      bellLabel: "Notifiche",
      bellUnread: (count) => (count === 1 ? `${n(count)} non letta` : `${n(count)} non lette`),
      allNotifications: "Tutte le notifiche",
      unsubscribeTitle: "Notifiche via e-mail",
      unsubscribeAbout: (type) => `Riceve e-mail su: ${type}.`,
      unsubscribeGeneric: "Riceve e-mail di notifica.",
      stopThese: "Non ricevere più queste e-mail",
      stopAll: (app) => `Non ricevere più e-mail di notifica da ${app}`,
      stoppedThese: "Fatto. Non riceverà più queste e-mail.",
      stoppedAll: (app) => `Fatto. Non riceverà più e-mail di notifica da ${app}.`,
      accountMail: "Le e-mail sul Suo account continuano ad arrivare.",
      turnBackOn: "Può riattivarle in qualsiasi momento nelle impostazioni.",
      stoppedHint: (accountMail, turnBackOn) => `${accountMail} ${turnBackOn}`,
      openSettings: "Apri le impostazioni",
      invalidLink: "Questo link non funziona più. Può disattivare le e-mail nelle impostazioni.",
      failed: "Non ha funzionato. Riprovi.",
    },
    sessions: {
      title: "Sessioni",
      description: "Ha effettuato l’accesso su un dispositivo che non usa più o di cui non si fida? Esca ovunque.",
      signOutEverywhere: "Esci ovunque…",
      signOutEverywherePrompt:
        "Tutte le sessioni terminano, compresa questa: anche questo dispositivo verrà disconnesso e dovrà accedere di nuovo da qui.",
      confirmSignOutEverywhere: "Esci ovunque",
      list: "Dove ha effettuato l’accesso",
      loading: "Caricamento delle sessioni…",
      empty: "Nessuna sessione da mostrare.",
      current: "Questo dispositivo",
      unknownDevice: "Dispositivo sconosciuto",
      // A colon: `when` is either "3 ore fa" or a date.
      lastActive: (when) => `Ultima attività: ${when}`,
      ip: (address) => `IP ${address}`,
      revoke: "Disconnetti",
      // Starts with `revoke`, the button's visible text, for voice control.
      revokeItem: (device) => `Disconnetti ${device}`,
      failed: "Non ha funzionato. Riprovi.",
    },
    deleteAccount: {
      title: "Elimina account",
      afterDays: (days) =>
        `Il Suo account viene disattivato subito ed eliminato definitivamente ${n(days)} ${plural(days, "giorno", "giorni")} dopo.`,
      operator: "Il Suo account viene disattivato subito, poi il gestore lo eliminerà definitivamente.",
      arm: "Elimina account…",
      prompt: "Tutte le Sue sessioni terminano, su ogni dispositivo, e il Suo account non potrà più essere usato.",
      handOver: (count) =>
        count === 1
          ? "1 elemento visibile ad altri passerà a un amministratore."
          : `${n(count)} elementi visibili ad altri passeranno a un amministratore.`,
      confirm: "Elimina il mio account",
      done: "Il Suo account è disattivato. Disconnessione in corso.",
      requested:
        "La Sua richiesta di eliminare l’account è stata ricevuta. L’account è disattivato e la sessione è stata chiusa su tutti i dispositivi.",
      wrongPassword: "La password non è corretta.",
      confirmationMismatch: "Questo non è l’indirizzo del Suo account.",
      lastAdmin: "Il Suo è l’ultimo account amministratore. Renda prima amministratore qualcun altro.",
      lastAdminOf: (companies) =>
        `Il Suo è l’ultimo account amministratore di ${companies}. Lì renda prima amministratore qualcun altro.`,
      // keksdose's "famiglia".
      householdHasMembers:
        "La Sua famiglia ha altri membri, quindi l’account non può essere eliminato qui. Scriva al gestore.",
      rateLimited,
      failed: "Impossibile eliminare il Suo account. Riprovi.",
    },
    dataExport: {
      title: "Esporta i Suoi dati",
      description: "Scarichi una copia dei dati del Suo account come file JSON.",
      download: "Scarica i miei dati",
      started: "Il download è iniziato.",
      saveAgain: "Non è partito? Salva il file",
      rateLimited: (seconds) =>
        seconds && seconds > 0
          ? `Ha appena esportato i Suoi dati. Riprovi tra ${wait(seconds)}.`
          : "Ha appena esportato i Suoi dati. Riprovi tra un minuto.",
      failed: "Esportazione non riuscita. Riprovi.",
    },
    userRoster: {
      name: "Nome",
      email: "Email",
      role: "Ruolo",
      state: "Stato",
      created: "Creato il",
      lastLogin: "Ultimo accesso",
      never: "Mai",
      actions: "Azioni",
      actionsFor: (name) => `Azioni per ${name}`,
    },
    roleSelect: {
      label: "Ruolo",
      rolesLegend: "Ruoli",
      roleOf: (name) => `Ruolo di ${name}`,
      lockedLastAdmin: "L’ultimo account amministratore attivo mantiene questo ruolo.",
      lockedSelf: "Non può cambiare il Suo ruolo.",
      notForLastAdmin: "non per l’ultimo amministratore",
      notForSelf: "non per il Suo account",
      unavailable: (role, reason) => `${role} (${reason})`,
    },
    reviewerScope: {
      languages: "Lingue",
      hint: "Spunti le lingue che questa persona rivede.",
      none: "Nessuna lingua: salvando si toglie il ruolo di revisore.",
      areas: "Limita a",
      legalOnly: "Solo le pagine legali",
      legalOnlyHint:
        "Impressum, informativa sulla privacy e condizioni d’uso: per un giurista più che per un madrelingua.",
      failed: "Impossibile salvare il ruolo di revisore. Riprovi.",
    },
    adminAction: {
      confirm: "Conferma",
      cancel: "Annulla",
      close: "Chiudi",
      lastAdmin: "Questo è l’ultimo account amministratore attivo. Renda prima amministratore qualcun altro.",
      self: "Non può farlo sul Suo account.",
      confirmationMismatch: "L’indirizzo non corrisponde a questo account. Controlli su quale account si trova.",
      otherCompanies:
        "Questo account appartiene anche ad altre aziende, quindi solo il gestore della piattaforma può farlo. Può invece rimuoverlo da questa azienda.",
      removeFromCompany: "Rimuovi dall’azienda",
      failed: "Non ha funzionato. Riprovi.",
    },
    adminActionLog: {
      title: "Azioni di amministrazione",
      empty: "Ancora nessuna azione di amministrazione.",
      loading: "Caricamento…",
      by: (actor) => `da ${actor}`,
      bySelf: "dall’utente stesso",
      automatic: "automaticamente",
      erased: "un account cancellato",
      filteredTo: (target) => `Solo ${target}`,
      showAll: "Mostra tutte le azioni",
      filterBy: (target) => `Mostra solo le azioni su ${target}`,
      notSent: "E-mail non inviata",
      reviewerNone: "Ruolo di revisore rimosso",
      // Agreeing with "account" (masculine), like `accountState`.
      actions: {
        deactivate: "Disattivato",
        reactivate: "Riattivato",
        role: "Ruolo cambiato",
        password_change_require: "Nuova password richiesta",
        password_change_withdraw: "Richiesta di nuova password ritirata",
        two_factor_reset: "Accesso a due fattori reimpostato",
        mail_verification: "Email di conferma inviata",
        mail_reset: "Email di reimpostazione password inviata",
        reviewer: "Ambito di revisione cambiato",
        invite: "Invitato",
        invite_resend: "Invito inviato di nuovo",
        invite_revoke: "Invito ritirato",
        transfer: "Lavoro passato ad altri",
        deletion_request: "Eliminazione richiesta",
        deletion_cancel: "Eliminazione annullata",
        erase: "Account cancellato",
        plan: "Piano modificato",
      },
      // 0.34 (§11.5): whole phrases per noun. The group's own agree with the noun
      // ("Azienda creata"; Kurvenschmiede's "il team" is masculine, never "squadra"), a
      // member's with "account", as `actions` do. `budget` is keksdose's; `company` keeps
      // `actions.membership_remove`'s string.
      renamedFromTo: (from, to) => `da ${from} a ${to}`,
      groupActions: {
        group: {
          group_create: "Gruppo creato",
          group_rename: "Gruppo rinominato",
          group_delete: "Gruppo eliminato",
          group_deactivate: "Gruppo disattivato",
          group_reactivate: "Gruppo riattivato",
          membership_add: "Aggiunto al gruppo",
          membership_role: "Ruolo nel gruppo cambiato",
          membership_remove: "Rimosso dal gruppo",
          deleted: "un gruppo eliminato",
        },
        team: {
          group_create: "Team creato",
          group_rename: "Team rinominato",
          group_delete: "Team eliminato",
          group_deactivate: "Team disattivato",
          group_reactivate: "Team riattivato",
          membership_add: "Aggiunto al team",
          membership_role: "Ruolo nel team cambiato",
          membership_remove: "Rimosso dal team",
          deleted: "un team eliminato",
        },
        company: {
          group_create: "Azienda creata",
          group_rename: "Azienda rinominata",
          group_delete: "Azienda eliminata",
          group_deactivate: "Azienda disattivata",
          group_reactivate: "Azienda riattivata",
          membership_add: "Aggiunto all’azienda",
          membership_role: "Ruolo nell’azienda cambiato",
          membership_remove: "Rimosso dall’azienda",
          deleted: "un’azienda eliminata",
        },
        budget: {
          group_create: "Budget creato",
          group_rename: "Budget rinominato",
          group_delete: "Budget eliminato",
          group_deactivate: "Budget disattivato",
          group_reactivate: "Budget riattivato",
          membership_add: "Aggiunto al budget",
          membership_role: "Ruolo nel budget cambiato",
          membership_remove: "Rimosso dal budget",
          deleted: "un budget eliminato",
        },
      },
    },
    transferOwnership: {
      title: (name) => `Passa il lavoro di ${name}`,
      body: "Tutto ciò che possiede questo account passa all’account scelto, in un solo passo.",
      recipient: "Passalo a",
      choose: "Scelga un account…",
      chooseFirst: "Scelga chi riceve il lavoro",
      confirm: "Passa il lavoro",
      deactivated: "disattivato",
      self: "lo stesso account",
      unavailable: (account, reason) => `${account} (${reason})`,
      noCandidates: "Nessun altro account può riceverlo.",
    },
    invitations: {
      email: "Indirizzo email",
      invalidEmail: "Inserisca un indirizzo email completo.",
      role: "Ruolo",
      scope: "Ambito",
      scopeNone: "Nessuno",
      language: "Lingua dell’invito",
      note: "Nota",
      invite: "Invita",
      listTitle: "Inviti",
      empty: "Non è ancora stato invitato nessuno.",
      loading: "Caricamento…",
      // Agreeing with "invito" (masculine).
      status: { open: "Aperto", accepted: "Accettato", expired: "Scaduto", revoked: "Ritirato" },
      sent: (date) => `Inviato il ${date}`,
      // kastlan's "Valido fino al".
      expires: (date) => `Valido fino al ${date}`,
      invitedBy: (name) => `da ${name}`,
      resend: (email) => `Invia a ${email} un nuovo link`,
      copyLink: "Copia link di invito",
      revoke: (email) => `Ritira l’invito per ${email}`,
      consoleHint:
        "Questo server non invia email: vengono scritte nel log del server. Copi qui ogni link di invito e lo inoltri Lei stesso: viene mostrato una sola volta.",
      linkReady: (email) => `Il link di invito per ${email}, mostrato solo questa volta:`,
      notSent: (email) => `${email} è invitato, ma non è stato possibile inviare l’email. La reinvii.`,
      sentAgain: (email) => `${email} aveva già un invito. È stato inviato di nuovo con un nuovo link.`,
      failed: "Non ha funzionato. Riprovi.",
    },
    characterCount: {
      count: (used, max) => `${n(used)} di ${n(max)} ${plural(max, "carattere", "caratteri")}`,
      remaining: (left) => (left === 1 ? "Resta 1 carattere" : `Restano ${n(left)} caratteri`),
      limitReached: "Limite di caratteri raggiunto",
    },
    countrySelect: {
      country: "Paese",
      search: "Cerca paese",
      others: "Altri paesi",
    },
    inlineEdit: {
      edit: (label) => `Modifica ${label}`,
      failed: "Non è stato possibile salvare la modifica.",
      empty: "Vuoto",
    },
    ibanInput: {
      format: "Un IBAN inizia con un codice paese di due lettere e due cifre di controllo.",
      country: (code) => `«${code}» non è il codice paese di un IBAN.`,
      length: (actual, expected) => `Un IBAN di questo paese ha ${n(expected)} caratteri, questo ne ha ${n(actual)}.`,
      checksum: "Le cifre di controllo non corrispondono: probabilmente un carattere è stato digitato male.",
      qrRequired: "Questo è un IBAN normale. Una QR-fattura richiede il QR-IBAN del conto.",
      qrNotAllowed:
        "Questo è un QR-IBAN, che riceve solo pagamenti con QR-fattura. Inserisca l’IBAN normale del conto.",
    },
    phoneInput: {
      countryCode: "Prefisso internazionale",
      other: "Altro",
    },
    columnMapper: {
      paste: "Incolla una tabella",
      pasteHint: "Copi le righe da un foglio di calcolo e le incolli qui, oppure trascini un file CSV o di testo.",
      chooseFile: "Scegli un file",
      readError: (name) => `Impossibile leggere «${name}»`,
      headerRow: "La prima riga contiene i nomi delle colonne",
      summary: (columns, rows) =>
        `${n(columns)} ${plural(columns, "colonna", "colonne")}, ${n(rows)} ${plural(rows, "riga", "righe")}`,
      // Fragments of the summary line. "Separato da…" would have to agree with a noun the
      // line does not name, so the separator is stated as a value.
      separatorSemicolon: "separatore: punto e virgola",
      separatorComma: "separatore: virgola",
      separatorTab: "separatore: tabulazione",
      separatorSpace: "separatore: spazio",
      // The examples stay as written: they show the convention, not the reader's locale.
      decimalComma: "virgola decimale (1,5)",
      decimalPoint: "punto decimale (1.5)",
      unreadCount: (count) => (count === 1 ? "Impossibile leggere 1 riga" : `Impossibile leggere ${n(count)} righe`),
      unreadLine: (line) => `Impossibile leggere la riga ${line}`,
      unreadMore: (count) => (count === 1 ? "…e un’altra" : `…e altre ${n(count)}`),
      noRows: "Nessuna riga di questo testo si può leggere come riga della tabella.",
      table: "Colonne e relativi ruoli",
      columnN: (column) => `Colonna ${column}`,
      roleOf: (column) => `Che cosa contiene la colonna «${column}»?`,
      ignore: "Ignora",
      requiredRole: (role) => `${role} (obbligatorio)`,
      requiredRoleShort: (role) => `${role} *`,
      previewOf: (shown, total) =>
        shown === 1 ? `La prima di ${n(total)} righe` : `Le prime ${n(shown)} di ${n(total)} righe`,
      // `roles` arrives joined with "o" ("Dare o Avere").
      oneOf: (roles) => `${roles} (a scelta)`,
      // A participle phrase: no verb to agree with however many roles follow.
      missing: (roles) => `Ancora da assegnare: ${roles}.`,
    },
    translationReview: {
      statusMissing: "Mancante",
      statusUnreviewed: "Non rivisto",
      statusChanged: "Modificato dopo la revisione",
      statusNeedsChange: "Da modificare",
      statusApproved: "Approvato",
      statusFilter: "Stato",
      all: "Tutti",
      filterCount: (label, count) => `${label} · ${n(count)}`,
      source: "Testi",
      allSources: "Tutti i testi",
      namespace: "Area",
      allNamespaces: "Tutte le aree",
      search: "Cerca nelle chiavi e nei testi",
      placeholdersOnly: (count) => `Solo problemi di segnaposto (${n(count)})`,
      placeholderChip: "Segnaposto",
      key: "Chiave",
      statusColumn: "Stato",
      empty: "Nessun testo corrisponde a questi filtri.",
      missingText: "Mancante in questa lingua",
      progress: (approved, total) => `${n(approved)} di ${n(total)} ${plural(approved, "approvato", "approvati")}`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      locales: "Lingue",
      approve: "Approva",
      flag: "Da modificare",
      suggest: "Proponi una traduzione",
      flagRow: "Segnala una modifica…",
      suggestRow: "Aggiungi una traduzione…",
      reset: "Segna come non rivisto",
      cancel: "Annulla",
      approveSelected: "Approva i selezionati",
      resetSelected: "Segna i selezionati come non rivisti",
      selectShown: "Seleziona tutti quelli mostrati",
      changedSince: "Questo testo è stato modificato dopo la revisione. Lo rilegga, per favore.",
      reviewedWording: "Formulazione al momento della revisione",
      reviewedReference: "Riferimento al momento della revisione",
      placeholderMismatch: (reference, text) =>
        `I segnaposto differiscono dal riferimento — riferimento: ${reference}; questo testo: ${text}. L’app vi inserisce dei valori, quindi devono restare esattamente come sono.`,
      lastApproved: (name, date) => `Approvato da ${name} il ${date}`,
      lastFlagged: (name, date) => `Segnato da modificare da ${name} il ${date}`,
      erasedReviewer: "un account eliminato",
      suggestion: "Formulazione migliore",
      translation: "Traduzione",
      note: "Nota (facoltativa)",
      notePlaceholder: "Cosa non va, o di cosa tenere conto",
      readOnly: "Può leggere questa lingua, ma non rivederla.",
      scope: (areas) => `La Sua revisione è limitata a: ${areas}.`,
      exportCorrections: (count) => `Esporta le correzioni (${n(count)})`,
      failed: "Non ha funzionato. Riprovi.",
      approvedToast: (count) => (count === 1 ? "Testo approvato" : `${n(count)} testi approvati`),
      clearedToast: (count) =>
        count === 1 ? "Testo segnato come non rivisto" : `${n(count)} testi segnati come non rivisti`,
      groupCount: (unreviewed, total) =>
        `${n(unreviewed)} ${plural(unreviewed, "non rivisto", "non rivisti")} / ${n(total)}`,
      approveGroup: (count) => `Approva i non rivisti (${n(count)})`,
      confirmGroup: (count, group) =>
        count === 1
          ? `Approvare il testo non rivisto in «${group}»?`
          : `Approvare tutti i ${n(count)} testi non rivisti in «${group}», compresi quelli non visibili sullo schermo?`,
    },
    // 0.31.0 — docs/settings-harmonization.md §4.3 and docs/landing-demo-harmonization.md
    // §4–§5: the settings shell, the landing page's generic words and the demo. The help
    // lines name things as `accountSettings`, `sessions` and `dataExport` do. "Lei", and
    // no sentence about the reader needs a gender ("avvisato/a").
    settings: {
      title: "Impostazioni",
      search: "Cerca nelle impostazioni",
      searchPlaceholder: "Cerca nelle impostazioni…",
      results: "Impostazioni corrispondenti",
      noMatches: (query) => `Nessuna impostazione corrisponde a «${query}».`,
      // As `commandPalette.clear`.
      clearSearch: "Cancella ricerca",
      back: "Torna alle impostazioni",
      sections: "Sezioni delle impostazioni",
      matchCount: (count) => `${n(count)} ${plural(count, "risultato", "risultati")}`,
      groups: {
        appearance: {
          title: "Aspetto",
          help: "Lingua, tema e aspetto dell’app su questo dispositivo.",
        },
        account: {
          title: "Account",
          help: "Il Suo profilo e il Suo indirizzo email.",
        },
        security: {
          title: "Sicurezza",
          help: "Come accede, e su quali dispositivi la sessione è aperta.",
        },
        notifications: {
          title: "Notifiche",
          help: "Quali notifiche riceve, quando e su quali dispositivi.",
        },
        data: {
          title: "Dati",
          help: "Esporti i Suoi dati o li elimini insieme al Suo account.",
        },
      },
    },
    landing: {
      signIn: "Accedi",
      requestAccess: "Richiedi l’accesso",
      getStarted: "Inizia",
      tryDemo: "Prova la demo",
      openApp: "Apri l’app",
      continueDemo: "Continua la demo",
      beta: "Beta",
      // Plain text: a mail's subject and body lines, never HTML.
      accessSubject: (app) => (app ? `Accesso a ${app}` : "Richiesta di accesso"),
      accessName: "Nome:",
      accessCompany: "Azienda:",
      accessUse: "Uso previsto:",
      siteNavLabel: "Altre pagine",
    },
    demo: {
      starting: "Avvio della demo…",
      rateLimited: (minutes) =>
        minutes
          ? `Troppe demo da questa rete. Riprovi tra ${n(minutes)} min.`
          : "Troppe demo da questa rete. Riprovi più tardi.",
      capacity: "La demo è al completo in questo momento. Riprovi più tardi.",
      unavailable: "La demo non è disponibile in questo momento.",
      failed: "Impossibile avviare la demo. Riprovi.",
      // As `legal.backHome`.
      backToStart: "Torna alla pagina iniziale",
      // "ancora" rather than "mancano", which would have to agree with the count.
      hoursLeft: (hours, minutes) => `Demo · ancora ${n(hours)} h ${n(minutes)} min`,
      minutesLeft: (minutes) => `Demo · ancora ${n(minutes)} min`,
      badge: "Demo",
      readOnly: "Sta guardando dati di esempio. Non è possibile apportare modifiche.",
      sandbox: "Quello che crea viene eliminato al termine della demo.",
      details: "Dettagli della demo",
      writeLocked: "Non è possibile nella demo.",
      endedTitle: "La demo è terminata",
      endedReadOnly: "I dati di esempio vengono reimpostati regolarmente.",
      endedSandbox:
        "I dati di esempio vengono reimpostati regolarmente; quello che ha creato nella demo viene eliminato.",
      restart: "Avvia una nuova demo",
    },
    // 0.32.0 — docs/billing-harmonization.md §7, §10 and §12.24: "piano" is what is bought
    // (Free, Pro), "abbonamento" the standing arrangement and the settings group;
    // "disdire", the word for ending a contract. "Lei" in sentences, the imperative on
    // buttons, as everywhere in this catalogue.
    billing: {
      group: "Abbonamento",
      plans: "Piani",
      interval: "Periodo di fatturazione",
      yearly: "Annuale",
      monthly: "Mensile",
      // As `currency.currency`.
      currency: "Valuta",
      perYear: "all’anno",
      perMonth: "al mese",
      vatIncluded: "IVA inclusa",
      free: "Gratuito",
      notOffered: "Non disponibile per questo periodo di fatturazione",
      // As `progressBar.unlimited`.
      unlimited: "Illimitato",
      limits: "Limiti",
      features: "Incluso",
      current: "Piano attuale",
      choose: (plan) => `Scegli ${plan}`,
      upgrade: (plan) => `Passa a ${plan}`,
      // "Passare a" either way: Italian has no plain verb for a downgrade.
      downgrade: (plan) => `Passa a ${plan}`,
      isCurrent: "Questo è il Suo piano attuale.",
      pickFirst: "Scelga prima un piano.",
      // Agreeing with "abbonamento"; "scaduto", as `invitations.status.expired`.
      status: {
        trialing: "In prova",
        active: "Attivo",
        past_due: "Pagamento in ritardo",
        canceled: "Disdetto",
        expired: "Scaduto",
        comped: "In omaggio",
      },
      // 0.55 (§7, Marcel 2026-11-04): the standing line. keksdose's reviewed Italian
      // (`billing.trial_until`, …); `ended` is the first sentence of `planEnded`.
      standing: {
        ended: "Il Suo piano è terminato.",
        pastDue: "Il pagamento non è andato a buon fine — stiamo riprovando. Nel frattempo il Suo piano resta attivo.",
        trialUntil: (date) => `In prova fino al ${date}`,
        freeUntil: (date) => `Gratuito fino al ${date}`,
        free: "Gratuito, senza data di fine",
        endsOn: (date) => `Termina il ${date}`,
        renewsOn: (date) => `Si rinnova il ${date}`,
      },
      trialEnding: (days) =>
        `Il Suo periodo di prova termina ${inDays(days)}. In seguito potrà ancora vedere tutto, ma per apportare modifiche servirà un piano.`,
      grantEnding: (days) =>
        `Il Suo accesso gratuito termina ${inDays(days)}. In seguito potrà ancora vedere tutto, ma per apportare modifiche servirà un piano.`,
      paymentFailed:
        "Il Suo ultimo pagamento non è andato a buon fine. Aggiorni il metodo di pagamento per mantenere il Suo piano.",
      planEnded:
        "Il Suo piano è terminato. Può ancora vedere ed esportare tutto; scelga un piano per apportare di nuovo modifiche.",
      // Never why: the owner's payment status is the owner's personal data (§12.6).
      guestReadOnly: (item) =>
        item
          ? `«${item}» per ora è in sola lettura; il proprietario può rimuovere questa limitazione.`
          : "Per ora è in sola lettura; il proprietario può rimuovere questa limitazione.",
      processing:
        "Il Suo pagamento è in elaborazione. Il Suo piano inizia non appena viene confermato; questa pagina si aggiorna da sola.",
      choosePlan: "Scegli un piano",
      updatePayment: "Aggiorna il metodo di pagamento",
      // 0.42 (§16.7 A): for an admin who isn't the buyer.
      paymentFailedAskBuyer: (buyer) =>
        buyer
          ? `Il pagamento non è andato a buon fine. ${buyer} può aggiornare il metodo di pagamento.`
          : "Il pagamento non è andato a buon fine. L’amministratore che ha sottoscritto l’abbonamento può aggiornare il metodo di pagamento.",
      checkAgain: "Verifica di nuovo",
      lockReason: "Il Suo piano è terminato. Scelga un piano per apportare di nuovo modifiche.",
      // As `characterCount.limitReached` ("Limite di caratteri raggiunto").
      limitReached: "Limite del piano raggiunto",
      limitUpgrade: "Per aggiungerne altri, scelga un piano con un limite più alto.",
      limitContact: "Per aggiungerne altri, ci chieda un limite più alto.",
      askForMore: "Chiedi di più",
      // Both figures arrive formatted; "di", as `characterCount.count`.
      usage: (used, limit) => `${used} di ${limit}`,
      contactSubject: (dimension) => `Limite del piano: ${dimension}`,
      // The toast's figure line (§14.11) and the plan change's over-limit lines (§14.12).
      limitUsageLine: (dimension, used, limit) => `${dimension}: ${used} di ${limit}`,
      manage: "Pagamento e fatture",
      cancel: "Disdici l’abbonamento",
      // §14.5: no customer at the provider yet, so no portal to open.
      notAtProvider: "Ancora niente da gestire. Pagamenti e fatture compariranno qui quando avrà un piano a pagamento.",
      // §14.4: the pay page's lines, built into its bundle. "Lei".
      payOpening: "Apertura del pagamento sicuro…",
      payNothing: "Qui non c’è nulla da pagare. Per scegliere un piano, torni all’app.",
      payFailed: "Non è stato possibile aprire il pagamento. Torni indietro e riprovi tra un momento.",
      payBack: "Il pagamento è stato chiuso. Può tornare indietro, oppure ricaricare questa pagina per riaprirlo.",
      payDone: "Pagamento completato. Può chiudere questa pagina.",
      // 0.39 (§15.2.10): PlanSwitchConfirm.
      switchTitle: "Cambia piano",
      switchFromTo: (from, to) => `Da ${from} a ${to}`,
      switchChargedNow: "Addebitato ora",
      switchCredited: "Accreditato sui prossimi addebiti",
      switchNextCharge: (date) => `Prossimo addebito il ${date}`,
      switchConfirm: "Cambia piano",
      // 0.42 (§16): the portal for the buyer only, the in-app cancel, the grant warning.
      buyerHolds: (buyer) =>
        buyer
          ? `Il metodo di pagamento e le fatture sono gestiti da ${buyer}, che ha sottoscritto l’abbonamento.`
          : "Il metodo di pagamento e le fatture sono gestiti dall’amministratore che ha sottoscritto l’abbonamento.",
      cancelConfirmTitle: "Disdici l’abbonamento",
      cancelConfirmBody: (date) => `Il Suo abbonamento termina il ${date}. Fino ad allora tutto funziona come prima.`,
      cancelConfirmAction: "Disdici ora",
      keepSubscription: "Mantieni l’abbonamento",
      portalOpensNewTab: (provider, app) =>
        `Pagamenti e fatture si aprono su ${provider} in una nuova scheda; ${app ? `${app} resta aperto qui` : "questa pagina resta aperta"}.`,
      grantWarningTitle: "Il Suo accesso gratuito continua",
      grantWarningBody:
        "Il Suo accesso gratuito non ha una data di fine. Finché dura, un acquisto non cambia il Suo piano: pagherebbe per un piano che non si applica.",
      grantWarningAction: "Acquista comunque",
      waitingChanges: (count) =>
        `${n(count)} ${plural(count, "modifica in attesa", "modifiche in attesa")} di un piano`,
      // "Scarta", as `wizard.cancelConfirmLabel`.
      discardWaiting: "Scarta le modifiche in attesa",
      notConfigured: "I pagamenti non sono ancora configurati. Riprovi più tardi.",
      disabled: "Gli abbonamenti non sono disponibili qui.",
      // §14.2: server-kit 0.7's refusals. "Pagamento e fatture", as `manage`. "Lei".
      providerUnavailable: "Il fornitore dei pagamenti non è raggiungibile al momento. Riprovi tra un momento.",
      alreadySubscribed: "Ha già un abbonamento. Cambi piano qui sopra.",
      planNotSold:
        "Questo piano non è disponibile per questo periodo di fatturazione o questa valuta. Ne scelga un altro.",
      // 0.39 (§15.2.10): the plan switch's refusals.
      notSubscribed: "Non c’è nessun abbonamento attivo da modificare. Scelga un piano per abbonarsi.",
      planUnchanged: "Questo è già il Suo piano. Scelga un altro piano o un altro periodo di fatturazione.",
    },
    // 0.33.0 — docs/billing-harmonization.md §14.12: the operator's plan parts, "piano" as
    // in `billing`. "Lei" in sentences, the imperative on the title and the button.
    planChange: {
      column: "Piano",
      title: "Cambia piano",
      confirm: "Cambia piano",
      plan: "Piano",
      current: (plan) => `Piano attuale: ${plan}`,
      keepsItems: "Un piano più piccolo blocca solo la creazione di nuovi elementi; non viene eliminato nulla.",
      until: "Gratuito fino al",
      untilHint: "Lasci vuoto per nessuna scadenza. Una beta in corso mantiene la propria scadenza.",
      needsChange: "Scelga un altro piano o una data di fine.",
      changed: (from, to) => `Piano cambiato da ${from} a ${to}.`,
      set: (to) => `Piano impostato su ${to}.`,
      keptBeta: "La beta mantiene la sua scadenza; è cambiato solo il piano.",
      untilDone: (date) => `Gratuito fino al ${date}.`,
      overLimit: "Oltre il limite del nuovo piano: non viene rimosso nulla, i nuovi elementi sono bloccati.",
      // Figures formatted; "di", as `billing.usage`. The app's word follows the limit,
      // in its form (0.33.1): "1 di 1 budget", "1 di 5 budget".
      usageOf: (used, limit, dimension) => `${used} di ${limit} ${dimension}`,
    },
    // 0.32.0 — docs/text-size-harmonization.md §6: the text-size and contrast settings in
    // the "Aspetto" group.
    appearance: {
      textSize: "Dimensione del testo",
      textSizeHelp: "Lettere più grandi e un layout che fa loro spazio.",
      textSizes: { normal: "Normale", large: "Grande", xlarge: "Molto grande" },
      contrast: "Contrasto",
      contrastHelp:
        "Il contrasto aumentato scurisce i testi tenui e le linee e ispessisce i riquadri di focus. «Sistema» segue l’impostazione di questo dispositivo.",
      contrastModes: { system: "Sistema", standard: "Standard", more: "Aumentato" },
      saveFailed: "Non è stato possibile salvarlo nel Suo account. Su questo dispositivo vale comunque.",
      // 0.46: DateFormatSetting (keksdose's words where it has them).
      dateFormat: "Formato data",
      dateFormatHelp:
        "Come vengono scritte le date in tutta l’app. Indipendente dalla lingua dell’interfaccia, così può leggere l’app in inglese e vedere comunque le date in formato tedesco.",
      dateFormatAuto: "Segui la lingua",
      // 0.46: AccountMenuTextSize (keksdose live #426).
      textSmaller: "Testo più piccolo",
      textLarger: "Testo più grande",
    },
    // 0.36.0 — docs/settings-harmonization.md §11.3: resetting this device's settings, the
    // last card of "Aspetto". "Lei", capitalised as the rest of the catalogue.
    deviceReset: {
      title: "Ripristina questo dispositivo",
      description:
        "Riporta ai valori predefiniti l’aspetto di questo dispositivo e il modo in cui sono state lasciate le sue tabelle e i suoi pannelli. Il Suo account, i Suoi dati e il Suo accesso restano invariati.",
      action: "Ripristina le impostazioni di questo dispositivo",
      confirmTitle: "Ripristinare le impostazioni di questo dispositivo?",
      confirmBody:
        "Tema, colori, dimensione del testo, contrasto e lingua tornano qui ai valori predefiniti, e tabelle e pannelli si aprono come la prima volta. Se il Suo account ha una lingua, una dimensione del testo o un contrasto, questo dispositivo torna a seguirli. Il Suo account e i Suoi altri dispositivi restano come sono.",
      confirmAction: "Ripristina",
      done: "Le impostazioni di questo dispositivo sono tornate ai valori predefiniti.",
      keywords: "ripristina predefiniti dispositivo reimposta aspetto tabelle layout",
    },
    // 0.71 — FeatureLevelSetting.
    featureLevel: {
      title: "Funzionalità",
      description: "Quanto mostra l’app. Ciò che contiene già i suoi dati resta visibile.",
      level: "Livello",
      areas: "Aree",
      areasHint: "Un’area si vede a ogni livello; il livello decide quanto.",
      saveFailed: "Non è stato possibile salvare la sua scelta. Riprovi.",
      keywords: "semplice avanzato funzionalità livello aree",
    },
    // 0.71 — OnboardingChecklist (keksdose's setup checklist).
    onboarding: {
      title: "Primi passi",
      progress: (done, total) => `${n(done)} di ${n(total)} fatt${done === 1 ? "o" : "i"}`,
      start: "Inizia",
      doneStep: "fatto",
      openStep: "da fare",
      dismiss: "Nascondi",
    },
    // 0.61 — SwipeSetting: keksdose's `settings.swipe_*`, its Italian wording.
    swipeSetting: {
      title: "Gesti di scorrimento",
      description:
        "Come le righe degli elenchi rispondono a un trascinamento orizzontale: con il tocco o trascinando con il mouse.",
      surfacePicker: "Quale elenco",
      surfaces: { feedback: "Feedback", translationReview: "Traduzioni" },
      right: "Scorri a destra",
      left: "Scorri a sinistra",
      primary: "Scorrimento breve",
      secondary: "Scorrimento lungo",
      none: "— nessuna —",
      nextStatus: "Stato successivo",
      help: "Un trascinamento breve esegue la prima azione; trascinando oltre si esegue la seconda. Un’azione che una riga non può eseguire viene saltata, così la successiva sale di posto.",
      saveDefault: "Imposta come miei predefiniti",
      reset: "Ripristina predefiniti",
      resetMine: "Torna ai miei predefiniti",
      defaultSaved: "Ripristina ora torna ai predefiniti che ha salvato.",
      resetShipped: "Ripristina i predefiniti di fabbrica",
      keywords: "scorrere scorrimento gesto trascinare sinistra destra breve lungo righe elenchi",
    },
    rowActions: {
      actions: "Azioni",
      actionsFor: (name) => `Azioni per ${name}`,
      confirmTitle: (action, name) => (name ? `${action} «${name}»?` : `${action}?`),
      confirmBody: "Questa azione non può essere annullata.",
    },
    appShellMore: {
      more: "Altro",
      moreTitle: "Altre pagine",
      overview: "Panoramica",
    },
    // 0.42.0 — docs/admin-harmonization.md §3.1: the admin area's shared words. "Lei", as
    // the rest of the catalogue.
    mailTestCard: {
      title: "Email di prova",
      description:
        "Invia un’email al Suo indirizzo, tramite il trasporto con cui questa installazione invia tutte le sue email.",
      transport: (backend) => `Trasporto: ${backend}`,
      action: "Inviami un’email di prova",
      sent: (address) => `Inviata a ${address}. Controlli la posta in arrivo.`,
      console: "Il trasporto console registra solo le email; non è stato inviato nulla.",
      failed: "Invio non riuscito. Il log del server contiene la risposta del provider.",
      rateLimited,
      keywords: "email prova test posta trasporto smtp resend console inviare consegna",
    },
    adminArea: {
      title: "Amministrazione",
      waiting: (count) => `${n(count)} in attesa`,
      waitingLabel: (label, count) => `${label}, ${n(count)} in attesa`,
      forbiddenTitle: "Solo per gli amministratori",
      forbiddenBody: (appName) =>
        `Qui gli amministratori gestiscono ${appName}. Il Suo account non può aprire questa pagina.`,
      forbiddenHome: "Vai alla pagina iniziale",
      forbiddenReviewer: "Rivedi le traduzioni",
      sections: {
        overview: { title: "Panoramica", help: "Ciò che è in attesa, a colpo d’occhio." },
        users: { title: "Utenti", help: "Chi ha un account e cosa può fare ciascuno." },
        invitations: {
          title: "Inviti",
          help: "Inviti persone via e-mail nella loro lingua; reinvii o revochi gli inviti ancora aperti.",
        },
        billing: { title: "Fatturazione", help: "Il piano, il pagamento e le fatture." },
        activity: { title: "Attività", help: "Ciò che hanno fatto gli amministratori, dal più recente." },
      },
      tiles: {
        feedbackWaiting: "Da smistare",
        deletionRequests: "Richieste di eliminazione",
        invitationsPending: "Inviti in sospeso",
        users: "Utenti",
        usersNew: (count) => `${n(count)} ${plural(count, "nuovo", "nuovi")} in 7 giorni`,
        awaitingVerdict: "In attesa di un verdetto",
        awaitingVerdictHint: "Con risposta, in attesa che Lei o chi l’ha segnalato confermi la soluzione",
        releasedForWork: "Pronti per la lavorazione",
        releasedForWorkHint: "Pronti, rielaborazione richiesta o in corso",
      },
      overviewError: "Non è stato possibile caricare la panoramica.",
      retry: "Riprova",
      tools: "Strumenti",
    },
    // 0.42.0 — docs/top-bar-harmonization.md §3.1: the top bar's shared parts, keksdose's
    // reviewed sync words where they are not about its budgets; "piano" as `billing`.
    topBarParts: {
      tours: {
        menu: "Tour guidati",
        newDot: "Nuovi tour",
        thisPage: "In questa pagina",
        newTours: "Nuovi tour",
        allTours: "Tutti i tour…",
        badgeNew: "Nuovo",
        completed: "Completato",
        badgeUpdated: "Aggiornato",
        updatedDot: "Tour aggiornati",
        newAndUpdated: "Nuovi e aggiornati",
      },
      sync: {
        blocked: (count) =>
          `${n(count)} ${plural(count, "modifica non può essere inviata", "modifiche non possono essere inviate")} da questo dispositivo`,
        offline: "Offline: le modifiche vengono salvate su questo dispositivo e sincronizzate alla riconnessione",
        refused: "Il server ha rifiutato l’ultima sincronizzazione",
        syncing: "Sincronizzazione…",
        pending: (count) => `${n(count)} ${plural(count, "modifica", "modifiche")} in attesa di sincronizzazione`,
        syncedAt: (time) => `Sincronizzato alle ${time}`,
        idle: "Aggiornato",
        syncHint: "Tocchi per sincronizzare ora",
        offlineHint: "offline non c’è nulla da sincronizzare",
        withHint: (state, hint) => `${state} — ${hint}`,
        scoped: (scope, state) => `${scope}: ${state}`,
        offlineShort: "Offline",
        syncingShort: "Sincronizzazione…",
        waitingShort: (count) => `${n(count)} in attesa`,
        refusedShort: "Non sincronizzato",
        offlineUnsaved: "Offline: le modifiche non possono essere salvate finché non si riconnette",
        saving: "Salvataggio…",
        waitingForTab: "In attesa che un’altra scheda finisca di sincronizzare",
        waitingForTabShort: "Attesa altra scheda",
      },
      dev: {
        menu: "Strumenti di sviluppo",
        overridesOn: "Override attivi",
        roleHeading: "Dev · ruolo",
        plan: (value) => `Piano: ${value}`,
        planHeading: "Dev · piano",
        backTo: (role) => `Torna a ${role}`,
        billingOff: "La fatturazione è disattivata in locale: i piani non cambiano nulla",
      },
    },
    // 0.66: TopBarNav — the page links' landmark (no word for "navigation": a screen
    // reader adds the role) and the menu button they fold into.
    topBarNav: {
      navigation: "Pagine",
      menu: "Menu",
    },
    // 0.45.0 — docs/local-first-harmonization.md §1.6 (`@eifi1/ui-kit/offline`): keksdose's
    // reviewed words (nav.logout_queued_*, pwa.*) where it has the language.
    signOutPending: {
      title: "Alcune modifiche non sono ancora state salvate sul server",
      lost: (count) =>
        count === 1
          ? `${n(count)} modifica è ancora in attesa di sincronizzazione. Uscendo, la copia su questo dispositivo viene cancellata, ed è l’unica.`
          : `${n(count)} modifiche sono ancora in attesa di sincronizzazione. Uscendo, la copia su questo dispositivo viene cancellata, ed è l’unica.`,
      kept: (count) =>
        count === 1
          ? `${n(count)} modifica è ancora in attesa di sincronizzazione. Resta per Lei su questo dispositivo e verrà sincronizzata al Suo prossimo accesso qui.`
          : `${n(count)} modifiche sono ancora in attesa di sincronizzazione. Restano per Lei su questo dispositivo e verranno sincronizzate al Suo prossimo accesso qui.`,
      syncNow: "Sincronizza ora",
      signOutAnyway: "Esci comunque",
      discardWaiting: "Scarta le modifiche in attesa",
      cancel: "Annulla",
    },
    pwaUpdate: {
      updateAvailable: "È disponibile una nuova versione.",
      reload: "Ricarica",
    },
    sharedComputer: {
      label: "Questo è un computer condiviso",
      hint: "Su questo dispositivo non resta alcuna copia dei Suoi dati. Le pagine si aprono quindi solo con una connessione.",
      idleWarning: "Qui non succede nulla da un po’. Tra un minuto la sessione terminerà.",
      staySignedIn: "Continua la sessione",
    },
    // 0.55 — docs/top-bar-harmonization.md §2.6.1: keksdose's reviewed words (sync.held_*,
    // sync.discard_held_*, sync.switch_back_held) without its budgets.
    heldChanges: {
      message: (count) =>
        count === 1
          ? `${n(count)} modifica non può essere inviata da qui. Resta su questo dispositivo finché non potrà essere inviata, o finché non la scarta.`
          : `${n(count)} modifiche non possono essere inviate da qui. Restano su questo dispositivo finché non potranno essere inviate, o finché non le scarta.`,
      switchBack: "Torna indietro",
      discard: "Scarta…",
      confirmTitle: (count) =>
        `Scartare ${n(count)} ${plural(count, "modifica che non può essere inviata", "modifiche che non possono essere inviate")} da qui?`,
      confirmBody: (count) =>
        count === 1
          ? "Non potrà essere recuperata. Questo dispositivo si sincronizza poi con i dati del server."
          : "Non potranno essere recuperate. Questo dispositivo si sincronizza poi con i dati del server.",
      confirmAction: "Scarta",
      failed: "Non ha funzionato. Riprovi.",
    },
    // 0.55 (keksdose dev #638): the "suggested from" caption under a field — the kit's
    // default when the app names no source, and the button that takes the value back out.
    fieldSuggestion: {
      suggested: "Suggerito",
      clear: "Cancella",
      clearName: (field) => (field ? `Cancella il suggerimento per «${field}»` : "Cancella il suggerimento"),
    },
    // 0.55: keksdose's reviewed headings (changelog.section_*) where it had one.
    releaseNotes: {
      version: (version) => `v${version}`,
      sections: {
        breaking: "Modifiche incompatibili",
        added: "Novità",
        changed: "Modificato",
        fixed: "Corretto",
        deprecated: "Deprecato",
        removed: "Rimosso",
        security: "Sicurezza",
        reverted: "Ritirato",
      },
    },
    // 0.57 (keksdose SL-10): a quantity's words — "pz." (pezzi), the usual abbreviation
    // for pieces (g, kg, ml, cl, dl and l are SI symbols in every language), the unit select's
    // name, and the suggestion's lead and button.
    quantity: {
      pcs: "pz.",
      unit: (field) => (field ? `Unità per «${field}»` : "Unità"),
      suggested: "Suggerito",
      takeSuggestion: (quantity) => `Usa ${quantity}`,
    },
    // 0.58 (keksdose SL-10): a row moved by hand — the two actions, why one is not
    // available at an end, and the move as a screen reader hears it.
    reorder: {
      moveUp: "Sposta su",
      moveDown: "Sposta giù",
      atTop: "Già in cima",
      atBottom: "Già in fondo",
      moved: (position, total) => `Spostato alla posizione ${n(position)} di ${n(total)}`,
    },
    // 0.63 (auth §12.9, server-kit 0.29): describeAccountFailure — every coded refusal of the
    // account routes; the older codes in the words the kit's forms already use for them.
    accountFailure: {
      codes: {
        invalid_credentials: "L’indirizzo email o la password non sono corretti.",
        registration_closed:
          "I nuovi account si creano solo su invito. Chieda al gestore di invitare il Suo indirizzo email.",
        email_taken: "Esiste già un account con questo indirizzo email.",
        invitation_invalid: "Questo link di invito non è valido.",
        invitation_expired: "Questo invito è scaduto. Ne chieda uno nuovo.",
        token_invalid: "Questo link non è valido o è scaduto.",
        token_expired: "Questo link è scaduto. Ne chieda uno nuovo.",
        account_inactive: "Questo account è disattivato.",
        session_ended: "La Sua sessione è terminata. Acceda di nuovo.",
        not_signed_in: "Non ha effettuato l’accesso. Acceda, per favore.",
        admin_required: "Solo un amministratore può farlo.",
        password_unchanged: "La nuova password è uguale a quella attuale. Ne scelga un’altra.",
        password_change_not_required: "Questo account non ha più bisogno di una nuova password. Acceda, per favore.",
        email_unchanged: "Questo è già il Suo indirizzo.",
        email_change_not_pending: "Nessuna modifica dell’indirizzo è in attesa.",
        mail_not_sent: "Non è stato possibile inviare l’email. Riprovi più tardi.",
        passkey_refused: "Accesso con passkey non riuscito.",
        passkey_registration_refused: "Non è stato possibile aggiungere la passkey. Riprovi.",
        passkey_not_found: "Questa passkey non esiste più.",
        session_not_found: "Questa sessione è già terminata.",
        invitation_not_found: "Questo invito non esiste più.",
        invitation_closed: "Questo invito è già stato accettato o revocato.",
        invitation_scope_invalid: "La selezione per questo invito non è disponibile.",
        last_admin: "Questo è l’ultimo account amministratore attivo. Renda prima amministratore qualcun altro.",
        self_action: "Non può farlo sul Suo account.",
        other_companies:
          "Questo account appartiene anche ad altre aziende, quindi solo il gestore della piattaforma può farlo. Può invece rimuoverlo da questa azienda.",
        household_has_members:
          "La Sua famiglia ha altri membri, quindi l’account non può essere eliminato qui. Scriva al gestore.",
        confirmation_required: "Confermi prima, per favore.",
        confirmation_mismatch: "Questo non è l’indirizzo del Suo account.",
        password_incorrect: "La password non è corretta.",
        demo_refused: "Nella demo non è possibile.",
        user_not_found: "Questo account non esiste più.",
        role_not_grantable: "Questo ruolo non può essere assegnato qui.",
        reviewer_is_admin: "Un account amministratore non può avere il ruolo di revisore. Cambi prima il ruolo.",
        email_already_verified: "Questo indirizzo è già confermato.",
        deletion_not_requested: "Questo account non ha chiesto la cancellazione, oppure è ancora attivo.",
        two_factor_invalid:
          "Questo codice non è corretto o è già stato usato. Inserisca il codice che la Sua app di autenticazione mostra ora.",
        two_factor_unavailable:
          "L’accesso a due fattori non è disponibile su questo server al momento. La Sua app di autenticazione funziona. Riprovi più tardi.",
        two_factor_not_pending: "Nessuna configurazione è in attesa di un codice. Avvii di nuovo la configurazione.",
        two_factor_not_enabled: "L’accesso a due fattori è disattivato per questo account. Lo configuri prima.",
      },
      offline: "Il server non è raggiungibile. Controlli la connessione e riprovi.",
      timeout: "Il server ha impiegato troppo tempo a rispondere. Riprovi.",
      server: "Si è verificato un problema sul server. Riprovi più tardi.",
      rateLimited,
      failed: "Non ha funzionato. Riprovi.",
    },
    // 0.64 (auth §12.9): AccountUserRosterSection — the roster's actions, the question each
    // asks and what it says once done.
    accountRoster: {
      search: "Cerca account",
      consoleMail:
        "Questo server non invia email: ognuna finisce nel suo registro. Dopo un’azione email, il suo link compare qui da inoltrare.",
      mailLink: (email) => `Il link per ${email}, da inoltrare:`,
      onlyDeletions: "Solo gli account che hanno chiesto di essere eliminati.",
      showEverybody: "Mostra tutti",
      reviews: "Lingue in revisione",
      sendVerification: "Invia di nuovo l’email di conferma",
      verificationSent: (email) => `Email di conferma inviata a ${email}.`,
      sendReset: "Invia un’email di reimpostazione password",
      resetSent: (email) => `Email di reimpostazione password inviata a ${email}.`,
      requirePasswordChange: "Richiedi una nuova password",
      requirePasswordChangeTitle: (name) => `Richiedere una nuova password a ${name}?`,
      requirePasswordChangeBody:
        "Al prossimo accesso, l’account dovrà prima scegliere una nuova password. Tutte le sessioni dell’account terminano subito.",
      passwordChangeRequired: (email) => `${email} dovrà scegliere una nuova password al prossimo accesso.`,
      withdrawPasswordChange: "Ritira la richiesta di nuova password",
      passwordChangeWithdrawn: (email) => `${email} non deve più scegliere una nuova password.`,
      reviewer: "Revisione delle traduzioni",
      reviewerTitle: (name) => `Cosa rivede ${name}`,
      reviewerSet: (email, languages) => `${email} ora rivede: ${languages}.`,
      reviewerRemoved: (email) => `${email} non rivede più traduzioni.`,
      changeRole: "Cambia ruolo",
      roleTitle: (name, role) => `Cambiare il ruolo di ${name} in «${role}»?`,
      roleBody: "Ciò che l’account può fare cambia subito, dalla sua prossima richiesta.",
      roleToAdminBody:
        "Con i diritti di amministratore, l’account può gestire tutti gli account e le impostazioni dell’app, subito, dalla sua prossima richiesta.",
      roleFromAdminBody: "L’account perde subito i diritti di amministratore, dalla sua prossima richiesta.",
      // 0.64: an administrator's reset of another account's second factor.
      resetTwoFactor: "Reimposta l’accesso a due fattori",
      resetTwoFactorTitle: (name) => `Reimpostare l’accesso a due fattori di ${name}?`,
      resetTwoFactorBody:
        "L’account accederà poi solo con la password o una passkey e riceverà un’e-mail. Potrà configurarlo di nuovo.",
      twoFactorReset: (email) => `L’accesso a due fattori di ${email} è stato reimpostato.`,
      roleChanged: (email, role) => `${email} ha ora il ruolo «${role}».`,
      deactivate: "Disattiva",
      deactivateTitle: (name) => `Disattivare ${name}?`,
      deactivateBody:
        "L’account viene disconnesso ovunque e non può più accedere. Non viene eliminato nulla, e può essere riattivato.",
      deactivated: (email) => `${email} è disattivato.`,
      reactivate: "Riattiva",
      reactivateTitle: (name) => `Riattivare ${name}?`,
      reactivated: (email) => `${email} è di nuovo attivo.`,
      cancelDeletion: "Annulla l’eliminazione",
      cancelDeletionTitle: (name) => `Mantenere l’account di ${name}?`,
      deletionCancelled: (email) => `${email} viene mantenuto ed è di nuovo attivo.`,
      erase: "Cancella ora",
      eraseTitle: (name) => `Cancellare ora l’account di ${name}?`,
      eraseBody:
        "L’account e ciò che contiene vengono cancellati per sempre. Il registro conserva solo il suo indirizzo.",
      erased: (email) => `${email} è cancellato.`,
    },
    // 0.64 (auth §12.9): AccountTranslationReview — the review page's heading, its empty
    // state and the source filter's words.
    accountTranslations: {
      title: "Rivedere le traduzioni",
      description:
        "Legga ogni testo nella Sua lingua accanto al riferimento, poi lo approvi o indichi che cosa deve cambiare. Le correzioni vengono esportate per uno sviluppatore; qui i testi non cambiano.",
      saved: "Salvato",
      cleared: "Segnato come non rivisto",
      noAccess: "Nessuna lingua da rivedere",
      noAccessHint: "Le lingue da rivedere le assegna un amministratore. Si rivolga a lui se se ne aspettava qui.",
      sourceApp: "Testi di questa app",
      sourceKit: "Componenti condivisi",
    },
    // 0.64 (server-kit 0.32's opt-in teams): AccountTeamsSection and AccountTeamsPage — the
    // admin's list and a member's page, their questions, counts and a team's refusals.
    accountTeams: {
      title: "Team",
      pageHint:
        "I team di cui fa parte. Ciò che è condiviso con un team è condiviso con tutti i suoi membri, finché ne fanno parte. I responsabili aggiungono e rimuovono membri e invitano chi non ha ancora un account; gli amministratori creano i team e nominano i responsabili.",
      adminHelp: "I gruppi con cui condividere e chi li gestisce.",
      adminHint:
        "Un team è qualcuno con cui condividere, non qualcuno che possiede: un’autorizzazione a un team raggiunge tutti i suoi membri e se ne va con chi se ne va. Lei nomina i responsabili, che poi aggiungono e rimuovono i membri da sé.",
      none: "Non fa parte di alcun team.",
      noneAdmin: "Ancora nessun team.",
      youManage: "Lei gestisce questo team.",
      youAreIn: "Lei è un membro.",
      name: "Nome del team",
      create: "Crea team",
      created: (name) => `Team ${name} creato.`,
      rename: "Rinomina",
      renameTitle: (name) => `Rinomina il team ${name}`,
      renamed: (name) => `Il team ora si chiama ${name}.`,
      delete: "Elimina team",
      deleteTitle: (name) => `Eliminare il team ${name}?`,
      deleteBody:
        "Tutto ciò che era condiviso con il team smette subito di esserlo con i suoi membri. Il loro lavoro resta intatto.",
      deleteGoes: (list) => `Che cosa se ne va con il team: ${list}.`,
      deleted: (name) => `Il team ${name} è eliminato.`,
      countMembers: (count) => `${n(count)} ${plural(count, "membro", "membri")}`,
      countGrants: (count) => `${n(count)} ${plural(count, "condivisione", "condivisioni")}`,
      countInvitations: (count) => `${n(count)} ${plural(count, "invito", "inviti")}`,
      members: "Membri",
      managers: "Responsabili",
      invitedTitle: "Invitati",
      nobody: "Ancora nessun membro.",
      roles: { member: "Membro", manager: "Responsabile" },
      roleOf: (name) => `Ruolo di ${name} nel team`,
      roleLabel: "Come",
      remove: (name) => `Rimuovi ${name}`,
      removeShort: "Rimuovi",
      removeTitle: (name, team) => `Rimuovere ${name} da ${team}?`,
      removeBody:
        "Ciò che era condiviso con il team smette di esserlo con questa persona alla sua prossima richiesta. Il suo lavoro resta intatto.",
      addEmail: "Aggiungi per indirizzo e-mail",
      add: "Aggiungi",
      added: (email, team) => `${email} ora fa parte di ${team}.`,
      removed: (name, team) => `${name} non fa più parte di ${team}.`,
      invited: (email, team) => `${email} non ha ancora un account: è in arrivo un invito nel team ${team}.`,
      invitedNotSent: (email) =>
        `${email} non ha ancora un account e non è stato possibile inviare l’invito: lo reinvii.`,
      withdraw: (email) => `Ritira l’invito di ${email}`,
      withdrawShort: "Ritira",
      withdrawTitle: (email) => `Ritirare l’invito di ${email}?`,
      withdrawBody: "Il link smette di funzionare. Un account già creato con esso resta.",
      codes: {
        team_not_found: "Questo team non esiste più, oppure Lei non lo gestisce più.",
        team_name_taken: (name) => `Esiste già un team chiamato ${name}.`,
        team_changed: (name) =>
          `Il team ${name} è stato modificato dopo che Lei lo ha aperto. Ora mostra la modifica: riprovi, per favore.`,
        manager_named_by_admin: "Solo un amministratore nomina i responsabili di un team.",
        manager_kept_by_admin: (email) =>
          `${email} è responsabile di questo team; solo un amministratore può cambiarlo.`,
        manager_removed_by_admin: "Solo un amministratore rimuove il responsabile di un team.",
      },
    },
    // 0.67: `describeApiFailure` (kit round A, A14). The words it shares with `accountFailure`
    // are that namespace's; the rest is Kurvenschmiede's reviewed `error.status`.
    apiFailure: {
      offline: "Il server non è raggiungibile. Controlli la connessione e riprovi.",
      timeout: "Il server ha impiegato troppo tempo a rispondere. Riprovi.",
      sessionEnded: "La Sua sessione è terminata. Acceda di nuovo.",
      forbidden: "Non ha l’autorizzazione per farlo.",
      notFound: "Non esiste più — qualcuno potrebbe averlo eliminato.",
      conflict: "Qualcun altro l’ha modificato prima.",
      tooLarge: "Il file è troppo grande.",
      rateLimited,
      server: "Si è verificato un problema sul server. Riprovi più tardi.",
      rejected: (status) => `Il server ha rifiutato la richiesta (${status}).`,
      withId: (message, id) => `${message} (riferimento ${id})`,
      andMore: (message, count) =>
        count === 1 ? `${message} — e un altro problema` : `${message} — e altri ${n(count)} problemi`,
      failed: "Non ha funzionato. Riprovi.",
    },
    // 0.67: `QueryState` and `CardPending` (kit round A, A17) — the error boundary's and the
    // feedback page's words for the same two cards.
    queryState: {
      offlineTitle: "Nessuna connessione",
      offlineHint: "Serve una connessione. Il caricamento riprenderà appena sarà di nuovo online.",
      failed: "Impossibile caricare.",
      retry: "Riprova",
    },
    // 0.68: `useLeaveGuard` (keksdose's unsaved-changes guard, kit round B) — the question
    // before a Back throws edits away.
    leaveGuard: {
      confirm: "Scartare le modifiche non salvate?",
    },
    // 0.68: the undo journal (keksdose's, kit round B) — its failure toasts; the buttons are
    // `toast.undo` and `toast.redo`.
    undoJournal: {
      undoFailed: "Impossibile annullare – non è stato ripristinato nulla.",
      redoFailed: "Impossibile ripetere.",
    },
    // 0.68: `WhatsNewDialog` (keksdose's what's-new dialog, kit round B) — its heading, the line
    // under it, the switch and the two buttons.
    whatsNew: {
      title: (version) => `Novità nella v${version}`,
      since: (version) => `Modifiche dalla v${version}, l’ultima versione usata su questo dispositivo.`,
      latest: "Le versioni più recenti.",
      dontShowAgain: "Non mostrare più dopo i prossimi aggiornamenti",
      allReleases: "Tutte le versioni",
      close: "Chiudi",
    },
    // 0.68: `RunPauseButton` and `RestartButton` (kit round B) — Staunlabor's reviewed
    // `experiments.play.*`; 0.68.1 `start`, the first press of an animation that starts paused.
    playControls: {
      start: "Avvia",
      run: "Continua",
      pause: "Pausa",
      restart: "Ricomincia",
    },
    // 0.68: `Equation` (`@eifi1/ui-kit/math`) — Staunlabor's `experiments.equation.symbols`.
    equation: {
      symbols: "Che cosa significano i simboli",
    },
    // 0.74: `ProcessSteps`.
    processSteps: {
      states: {
        done: "fatto",
        active: "in corso",
        warning: "aperto con un problema",
        halted: "fermato",
        skipped: "non raggiunto",
        pending: "da fare",
      },
      summary: (done, total) => `${n(done)} di ${n(total)} fatti`,
      stepState: (step, state) => `${step}: ${state}`,
      separator: ", ",
    },
    // 0.74: `LiveStatus`, a live stream's state.
    liveStatus: {
      live: "In diretta",
      connecting: "Connessione…",
      disconnected: "Non in diretta",
    },
    code: {
      region: "Codice",
      highlighted: (from, to) =>
        from === to ? `Riga ${n(from)} evidenziata` : `Righe da ${n(from)} a ${n(to)} evidenziate`,
      removed: "rimossa",
      added: "aggiunta",
      summary: (removed, added) =>
        `${n(removed)} ${plural(removed, "riga rimossa", "righe rimosse")}, ${n(added)} ${plural(added, "aggiunta", "aggiunte")}`,
      noChanges: "Nessuna modifica: le due versioni sono uguali.",
      showUnchanged: (count) => `Mostra ${n(count)} ${plural(count, "riga invariata", "righe invariate")}`,
    },
  };
}

export const UI_KIT_LABELS_IT: UiKitLabels = uiKitLabelsIt();
