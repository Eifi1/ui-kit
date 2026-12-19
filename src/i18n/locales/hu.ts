import { formatFileSize } from "../kit-labels";
import type { UiKitLabels } from "../kit-labels";

/**
 * The kit's words in Hungarian: every namespace of {@link UiKitLabels}, for
 * `<UiKitProvider labels={UI_KIT_LABELS_HU}>`.
 *
 * Self-contained on purpose — nothing but the kit's own `formatFileSize` — so it works
 * as a starting point to copy and adjust. Counts and sizes are formatted with
 * `hu-HU` digits; {@link uiKitLabelsHu} takes another number locale
 * (e.g. `"de-CH"` for 1’234) without touching the words.
 */
export function uiKitLabelsHu(numberLocale = "hu-HU"): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  // 0.30.0 — a throttled request (HTTP 429), as `englishRateLimited` in
  // src/auth/auth-errors-labels.ts: no wait → "egy kicsit", under a minute → seconds, else
  // minutes rounded up. The numeral stays bare before its unit ("30 mp múlva").
  const wait = (seconds: number) =>
    seconds < 60 ? `${n(Math.ceil(seconds))} mp` : `${n(Math.ceil(seconds / 60))} perc`;
  const rateLimited = (seconds?: number) =>
    !seconds || seconds <= 0
      ? "Túl sok próbálkozás. Várjon egy kicsit, majd próbálja újra."
      : `Túl sok próbálkozás. Próbálja újra ${wait(seconds)} múlva.`;
  // 0.32.0 — when a trial or a grant ends, as `inDays` in src/billing/billing-labels.ts:
  // 0 (or less) is today, 1 tomorrow. The numeral stays bare ("5 nap múlva").
  const inDays = (days: number) => (days <= 0 ? "ma" : days === 1 ? "holnap" : `${n(days)} nap múlva`);

  return {
    feedbackAttachment: {
      attachmentAdd: "Melléklet hozzáadása",
      attachmentCapture: "Képernyőkép készítése",
      attachmentPaste:
        "…vagy illesszen be egy képernyőképet közvetlenül a vágólapról – így elég egy részletet megmutatnia az egész oldal helyett.",
      attachmentRemove: "Melléklet eltávolítása",
      attachmentList: "Mellékletek",
      attachmentScreenshot: "Képernyőkép",
      attachmentRemoveFile: (name) => `${name} eltávolítása`,
      attachmentLimit: (max) =>
        max === 1
          ? `Legfeljebb ${n(max)} melléklet – egy újabbhoz távolítsa el.`
          : `Legfeljebb ${n(max)} melléklet – egy újabbhoz távolítson el egyet.`,
      attachmentUploading: "Feltöltés…",
      // Opens with the quoted name, as `filePicker`'s refusals: no a/az has to agree with it.
      attachmentUploadFailed: (name) => `„${name}”: a feltöltés nem sikerült`,
    },
    feedbackDialog: {
      title: "Visszajelzés küldése",
      category: "Kategória",
      subject: "Tárgy",
      body: "Mi történt?",
      bodyOptional: "Mi történt? (nem kötelező)",
      attachment: "Melléklet",
      submitHint: (apple) => (apple ? "⌘ Enter a küldéshez" : "Ctrl+Enter a küldéshez"),
      cancel: "Mégse",
      save: "Küldés",
      publicNotice: "Mások látni fogják a címet és a szöveget (a képernyőképeit és fájljait soha).",
    },
    feedbackThread: {
      thread: "Hozzászólások",
      empty: "Még nincs hozzászólás",
      loading: "Hozzászólások betöltése…",
      you: "Ön",
      staff: "Csapat",
      attachments: "Mellékletek",
    },
    feedbackComposer: {
      field: "Hozzászólás írása",
      placeholder: "Hozzászólás írása…",
      send: "Küldés",
      sendHint: (modifier) => `${modifier} + Enter a küldéshez`,
      sendHintEnter: "Enter: küldés, Shift + Enter: új sor",
    },
    // 0.27.0. "Visszajelzés" for feedback, as `feedbackDialog`; "átdolgozás" for rework.
    // A noun after a number stays singular in Hungarian, so the counts need no plural.
    feedbackStatus: {
      OPEN: "Nyitott",
      READY: "Megvalósításra kész",
      REWORK: "Átdolgozás kérve",
      IN_PROGRESS: "Folyamatban",
      IN_EVALUATION: "Értékelés alatt",
      NEEDS_LIVE_TEST: "Élesben tesztelendő",
      POSTPONED: "Elhalasztva",
      DONE: "Kész",
      WONT_DO: "Nem valósul meg",
    },
    feedbackCategory: {
      CRASH: "Összeomlás",
      BUG: "Hiba",
      IDEA: "Ötlet",
      QUESTION: "Kérdés",
      OTHER: "Egyéb",
    },
    feedbackToast: {
      submitted: "Köszönjük a visszajelzését!",
      submitFailed: "A visszajelzést nem sikerült elküldeni",
      attachmentUnsupported: "Csak képek, PDF- és szöveges fájlok engedélyezettek",
      attachmentTooLarge: "A fájl nagyobb 10 MB-nál",
      attachmentTooMany: (count) => `Csak ${n(count)} melléklet fér el – a többi kimaradt.`,
      captureFailed: "Nem sikerült képernyőképet készíteni",
      updateFailed: "A módosítást nem sikerült menteni.",
      statusChanged: (status, title) => `„${status}” állapotra állítva: ${title}`,
      statusUndo: "Visszavonás",
      statusRestored: (status, title) => `Vissza „${status}” állapotra: ${title}`,
      commentFailed: "A hozzászólást nem sikerült elküldeni.",
      voteFailed: "A szavazatot nem sikerült menteni.",
      replyFailed: "A választ nem sikerült elküldeni.",
      legacyReworkAppend: "Ez az oldal elavult. Töltse be újra, és próbálja meg ismét.",
    },
    feedbackMenu: {
      trigger: "Visszajelzés küldése",
      myFeedback: "Visszajelzéseim",
      discussion: "Visszajelzések megvitatása",
      inbox: "Beérkezett visszajelzések",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9: the public pages and the two feedback
    // notification types. A noun after a number stays singular in Hungarian.
    feedbackPublic: {
      title: "Visszajelzések megvitatása",
      sort: "Rendezés",
      sortNewest: "Legújabb",
      sortVotes: "Legkeresettebb",
      sortUpdated: "Nemrég frissítve",
      search: "Keresés a címekben",
      columnVotes: "Szavazatok",
      total: (count) => `${n(count)} bejelentés`,
      comments: (count) => `${n(count)} hozzászólás`,
      votes: (count) => `${n(count)} szavazat`,
      anonymous: "Egy felhasználó",
      filedBy: (name) => `Beküldte: ${name}`,
      body: "Leírás",
      conversation: "Válaszok és hozzászólások",
      loading: "Betöltés…",
      empty: "Még nincs bejelentés",
      visibleToOthers: "Mások számára látható",
      visibleHint: "Mások a címet és a szöveget látják, a képernyőképeit és fájljait soha.",
      visibleLocked: "Csak amíg a bejelentés nyitott.",
      page: (page) => `${n(page)}. oldal`,
      // 0.61: FeedbackPublicPage's read states and its toast. The number after a colon, as
      // `userFallback` writes an id after its noun, so no article has to agree with it.
      loadFailed: "Nem sikerült betölteni.",
      offlineHint: "Ehhez internetkapcsolat kell. Amint újra online lesz, betöltődik.",
      rowUnavailable: (id) =>
        `Nem sikerült megnyitni ezt a bejelentést: #${id}. Lehet, hogy törölték, vagy elrejtették mások elől.`,
    },
    feedbackNotificationTypes: {
      answered: "Válaszok a bejelentéseire",
      answeredDescription: "Amikor egy Ön által írt vagy hozzászólt bejelentés választ kap.",
      comment: "Hozzászólások a követett bejelentésekhez",
      commentDescription: "Amikor valaki hozzászól egy Ön által írt vagy hozzászólt bejelentéshez.",
      received: "Új bejelentések és átdolgozások",
      receivedDescription: "Amikor valaki bejelentést tesz vagy visszaküld egyet.",
      adminGroup: "Admin",
    },
    feedbackContext: {
      user: "Felhasználó",
      attachUrl: "Az aktuális oldal URL-jének csatolása",
      diagnostics: "A bejelentéssel küldött diagnosztika",
    },
    feedbackPage: {
      title: "Beérkezett visszajelzések",
      myTitle: "Visszajelzéseim",
      columnId: "#",
      columnDate: "Dátum",
      columnCategory: "Kategória",
      columnSubject: "Tárgy",
      columnUser: "Felhasználó",
      columnEmail: "E-mail",
      columnUrl: "URL",
      columnStatus: "Állapot",
      columnResolved: "Lezárva",
      openPage: "Oldal megnyitása",
      empty: "Nincs",
      deletedUser: "<törölt felhasználó>",
      // An id, not a count: printed as it is, like the "#" column.
      userFallback: (id) => `felhasználó #${id}`,
      environment: (environment) => String(environment ?? "").toUpperCase(),
      reworkChip: (count) => (count === 1 ? "Átdolgozás" : `Átdolgozás ×${n(count)}`),
      awaitingFilter: "Csak ami Önre vár",
      phoneActions: "Visszajelzés-műveletek",
      // 0.57 (keksdose dev #663): the inbox's bulk bar. "Bejelentés" as in
      // `feedbackPublic.total`; singular after a numeral, as Hungarian has it.
      bulkStatus: "Állapot beállítása",
      bulkCategory: "Kategória beállítása",
      bulkVisibility: "Láthatóság",
      bulkPublicOn: "Mások számára látható",
      bulkPublicOff: "Mások számára nem látható",
      bulkChanged: (count, value) => `${n(count)} bejelentés „${value}” értékre állítva`,
      bulkFailed: (count) => `${n(count)} bejelentést nem sikerült módosítani, kijelölve marad.`,
      bulkRestored: (count) => `${n(count)} bejelentés visszaállítva`,
      focusIds: (count) => (count === 1 ? "Csak ez a bejelentés" : `Csak ez a ${n(count)} bejelentés`),
      bulkRestoreFailed: (count) => `${n(count)} bejelentést nem sikerült visszaállítani.`,
    },
    feedbackDetail: {
      subject: "Tárgy",
      body: "Leírás",
      edit: "Szerkesztés",
      editDescription: "Leírás szerkesztése",
      save: "Mentés",
      cancel: "Mégse",
      url: "URL",
      copyUrl: "URL másolása",
      diagnostics: "Diagnosztika",
      attachment: "Melléklet",
      download: (name) => `${name} letöltése`,
      downloadFailed: "A mellékletet nem sikerült letölteni.",
      outcome: "Eredmény",
      replies: "Válaszok",
      resolvedAt: (date) => `Lezárva: ${date}`,
      rework: "Átdolgozás",
      reworkTitle: "Visszaküldés átdolgozásra",
      reworkSend: "Átdolgozás kérése",
      reworkPlaceholder: "Min kell még finomítani? Új feltételek vagy irányváltás.",
      reworkUploadFailed: "A fájlt nem sikerült feltölteni. Az átdolgozási kérés nem ment el.",
      status: "Állapot",
      note: "Megjegyzés",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9.15: the vote, the comment thread, the replies.
    feedbackVote: {
      vote: "Én is szeretném",
      own: "Az Ön bejelentése",
    },
    feedbackComments: {
      comments: "Hozzászólások",
      empty: "Még nincs hozzászólás",
      hidden: "Egy admin elrejtette",
      hide: "Elrejtés",
      unhide: "Megjelenítés",
      delete: "Törlés",
      deleteTitle: "Törli ezt a hozzászólást?",
      deleteBody: "Mindenki számára eltűnik. Ez nem vonható vissza.",
      field: "Hozzászólás írása",
      placeholder: "Hozzászólás írása…",
      send: "Hozzászólás",
    },
    feedbackReplies: {
      replies: "Válaszok",
      empty: "Még nincs válasz",
      admin: "Admin",
      statusChanged: "Állapot módosítva erre:",
      field: "Válasz írása",
      placeholder: "Válasz írása…",
      reply: "Válasz",
      status: "Állapot a válasszal",
      noChange: "Nincs változás",
      nudge: "A bejelentő nem kapott értesítést. Írjon választ.",
    },
    accountSettings: {
      profile: {
        title: "Profil",
        email: "E-mail",
        role: "Szerepkör",
        memberSince: "Regisztráció dátuma",
        displayName: "Megjelenített név",
        save: "Mentés",
        firstName: "Keresztnév",
        lastName: "Vezetéknév",
        lastNameOptional: "Vezetéknév (nem kötelező)", // 0.71: ProfileSetting lastNameRequired={false}.
        nameRequired: "Adja meg a keresztnevet és a vezetéknevet is.",
        firstNameRequired: "Adja meg a keresztnevet.", // 0.71: ProfileSetting lastNameRequired={false}.
      },
      password: {
        title: "Jelszó módosítása",
        current: "Jelenlegi jelszó",
        next: "Új jelszó",
        confirm: "Új jelszó megerősítése",
        submit: "Jelszó módosítása",
        tooShort: "Az új jelszó túl rövid.",
        mismatch: "A jelszavak nem egyeznek.",
        wrongPassword: "A jelszó helytelen.",
      },
      twoFactor: {
        status: "Kétlépcsős azonosítás",
        enabledText: "Bekapcsolva",
        disabledText: "Kikapcsolva",
        enable: "Kétlépcsős azonosítás beállítása",
        scanHint: "Olvassa be ezt a kódot a hitelesítő alkalmazással, majd adja meg a megjelenő kódot.",
        codeLabel: "Ellenőrző kód",
        verify: "Ellenőrzés és bekapcsolás",
        disableSection: "Kétlépcsős azonosítás kikapcsolása",
        password: "Jelenlegi jelszó",
        disable: "Kikapcsolás",
        qrAlt: "QR-kód a hitelesítő alkalmazáshoz",
        secretHint: "Nem sikerül beolvasni? Adja meg inkább ezt a kulcsot az alkalmazásban:",
        copySecret: "Kulcs másolása",
        // 0.31.0: the card's title; the state ("Bekapcsolva") stands beside it.
        title: "Kétlépcsős azonosítás",
        // 0.64 (keksdose): a lost authenticator's way back, and the accounts section's words.
        replaceTitle: "Elveszett a hitelesítő alkalmazása?",
        replaceHint:
          "Adja meg a fiókja jelszavát egy új hitelesítő beállításához. A jelenlegi addig működik, amíg meg nem erősíti az új kódot.",
        replace: "Hitelesítő cseréje",
        setupReauth:
          "A kétlépcsős azonosítás megváltoztatja a bejelentkezés módját, ezért a beállításához először a fiókja jelszava kell. Utána egy kódot olvas be a hitelesítő alkalmazásával.",
        turnedOn: "Kétlépcsős azonosítás bekapcsolva.",
        turnedOff: "Kétlépcsős azonosítás kikapcsolva.",
        // 0.64: the backup codes, shown once, and how many are left.
        backupTitle: "Tartalékkódok",
        backupHint:
          "Minden kód egyszer használható bejelentkezésre a hitelesítő alkalmazás kódja helyett. Tárolja őket biztonságos helyen: csak most jelennek meg.",
        backupLeft: (count) => `${count} tartalékkód maradt.`,
        backupRenew: "Új tartalékkódok létrehozása",
        backupRenewHint: "Az új kódok felváltják a régieket, amelyek azonnal érvényüket vesztik.",
        backupCopy: "Kódok másolása",
        backupDownload: "Letöltés",
        backupDone: "Elmentettem őket",
      },
      passkeys: {
        title: "Hozzáférési kulcsok",
        description: "Jelentkezzen be ujjlenyomattal, arcfelismeréssel vagy az eszköz PIN-kódjával jelszó helyett.",
        descriptionAlongside:
          "Jelentkezzen be ujjlenyomattal, arcfelismeréssel vagy az eszköz PIN-kódjával. A jelszava továbbra is működik.",
        empty: "Még nincs hozzáférési kulcs",
        loading: "Hozzáférési kulcsok betöltése…",
        list: "Az Ön hozzáférési kulcsai",
        nameLabel: "Név (nem kötelező)",
        namePlaceholder: "pl. Laptop, Telefon",
        add: "Hozzáférési kulcs hozzáadása",
        adding: "Várakozás az eszközre…",
        rename: "Átnevezés",
        renameItem: (name) => `${name} átnevezése`,
        renameField: (name) => `${name} új neve`,
        save: "Mentés",
        cancel: "Mégse",
        delete: "Törlés",
        deleteItem: (name) => `${name} törlése`,
        deleteConfirm: (name) => `Törli ezt: „${name}”? Ezzel többé nem lehet bejelentkezni.`,
        confirmDelete: "Hozzáférési kulcs törlése",
        created: (date) => `Hozzáadva: ${date}`,
        lastUsed: (date) => `Utoljára használva: ${date}`,
        neverUsed: "Még nem használt",
      },
    },
    measuredGrid: {
      view: "Táblázatnézet",
      cellsView: "Cellák",
      textView: "Szöveg",
      addRow: "Sor hozzáadása",
      removeRow: (row) => `Sor törlése: ${row}.`,
      clear: "Táblázat ürítése",
      pasteHint: "Illesszen be egy táblázatkezelőből másolt blokkot bármelyik cellába",
      cell: (column, row) => `${column}, ${row}. sor`,
      rowNumber: "Sor",
      rowActions: "Sorműveletek",
      keyboardHint:
        "A nyílbillentyűk a cellák között mozognak. Gépeléssel felülírja a cellát, F2-vel szerkeszti, Escape-pel visszavonja a szerkesztést. Az Enter lefelé lép, és a végén új sort ad hozzá.",
      lineError: (line) => `A(z) ${line}. sor nem olvasható`,
      points: (count) => `${n(count)} pont`,
      problems: (count) => `${n(count)} cella nem szám`,
    },
    pageContents: { title: "Ezen az oldalon" },
    common: {
      dismiss: "Bezárás",
      close: "Bezárás",
      clear: "Törlés",
      search: "Keresés",
      done: "Kész",
      cancel: "Mégse",
      save: "Mentés",
      back: "Vissza",
      next: "Tovább",
      remove: "Eltávolítás",
      loading: "Betöltés…",
      noResults: "Nincs találat",
      fieldValue: (field, value) => `${field}: ${value}`,
      opensInNewTab: "új lapon nyílik meg",
      aboutField: (field) => `Súgó: ${field}`,
      help: "Súgó",
      showMore: "Több",
      showLess: "Kevesebb",
    },
    dataTable: {
      columns: "Oszlopok",
      selectAllRows: "Összes sor kijelölése",
      sortHint: "Kattintás: rendezés · Shift+kattintás: további rendezési szempont",
      filter: "Szűrés",
      close: "Bezárás",
      selectRow: "Sor kijelölése",
      selectRows: "Sorok kijelölése",
      cancelSelection: "Mégse",
      rowDetails: "Részletek",
      autoSize: "Oszlopszélességek igazítása",
      hiddenForWidth: "szélesség miatt rejtve",
      loading: "Betöltés…",
      filters: "Szűrők",
      clearAll: "Összes törlése",
      done: "Kész",
      pageSize: "Sorok oldalanként",
      pageSizeAll: "Összes",
      prevPage: "Előző oldal",
      nextPage: "Következő oldal",
      clearFilter: "Szűrő törlése",
      filterPlaceholder: "Szűrés…",
      selectFilter: "Kiválasztás",
      selectAll: "Összes",
      selectNone: "Egyik sem",
      dateFrom: "Ettől",
      dateTo: "Eddig",
      numberMin: "Min.",
      numberMax: "Max.",
      numberAbs: "Abszolút érték",
      presets: {
        today: "Ma",
        yesterday: "Tegnap",
        this_week: "Ez a hét",
        last_week: "Előző hét",
        last_7_days: "Elmúlt 7 nap",
        last_30_days: "Elmúlt 30 nap",
        this_month: "Ez a hónap",
        last_month: "Előző hónap",
        last_3_months: "Elmúlt 3 hónap",
        ytd: "Év eleje óta",
        last_year: "Előző év",
      },
      table: "Adattáblázat",
      // See convention 3: "12 / 137 sor" keeps both numerals free of case endings.
      filterResults: (shown, total) => `${n(shown)} / ${n(total)} sor`,
      sortedAscending: (column) => `Rendezés: ${column}, növekvő`,
      sortedDescending: (column) => `Rendezés: ${column}, csökkenő`,
      sortCleared: (column) => `Rendezés megszüntetve: ${column}`,
      pageChanged: (page, totalPages) => `${n(page)}. oldal (összesen ${n(totalPages)})`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Oszlopok (${n(visible)}/${n(total)})`,
      filterColumn: (column, active) => (active ? `${column} szűrése (aktív)` : `${column} szűrése`),
      keyFilter: (count) => (count === 1 ? "Csak ez a sor" : `Csak ez a ${n(count)} sor`),
      empty: "Nincsenek bejegyzések",
      actions: "Műveletek",
      edit: "Szerkesztés",
      delete: "Törlés",
      booleanTrue: "Igen",
      booleanFalse: "Nem",
      booleanUnset: "Nincs megadva",
      loadMore: "Továbbiak betöltése",
      allLoaded: "Minden sor betöltve",
      sortBy: "Rendezés alapja",
      sortDefault: "Alapértelmezett sorrend",
      sortAscending: "Növekvő",
      sortDescending: "Csökkenő",
    },
    miniCalendar: {
      previousMonth: "Előző hónap",
      nextMonth: "Következő hónap",
      // Already formatted in the provider's locale ("2026. szeptember 14., hétfő").
      day: (date) => date,
      chooseStart: "Válassza ki a kezdő dátumot",
      chooseEnd: "Válassza ki a záró dátumot",
      startSelected: (date) => `Kezdő dátum: ${date}. Válassza ki a záró dátumot.`,
      rangeSelected: (from, to) => `Kiválasztott időszak: ${from} – ${to}. Az újrakezdéshez válasszon kezdő dátumot.`,
    },
    monthPicker: {
      previousYear: "Előző év",
      nextYear: "Következő év",
      panel: "Hónap kiválasztása",
      month: (monthYear) => monthYear,
      previousMonth: "Előző hónap",
      nextMonth: "Következő hónap",
      today: "Ma",
      yearPanel: "Év kiválasztása",
      earlierYears: "Korábbi évek",
      laterYears: "Későbbi évek",
      thisYear: "Ez az év",
    },
    calendarHeatmap: {
      grid: "Napi értékek",
      day: (date, value) => `${date}: ${value}`,
      less: "Kevesebb",
      more: "Több",
      truncated: (count) => `A legutóbbi napok láthatók; ${n(count)} korábbi nap nem látható.`,
    },
    datePicker: {
      apply: "Alkalmaz",
      cancel: "Mégse",
      presets: "Gyors tartományok",
      panel: "Dátum kiválasztása",
      rangePanel: "Időszak kiválasztása",
      clear: "Törlés",
      previousDay: "Előző nap",
      nextDay: "Következő nap",
      today: "Ma",
    },
    popover: {
      panel: "Felugró panel",
    },
    combobox: {
      search: "Keresés",
      noResults: "Nincs találat",
      clear: "Törlés",
      loading: "Betöltés…",
      create: (query) => `„${query}” létrehozása`,
      selectedCount: (count) => `${n(count)} kiválasztva`,
      loadError: "Az eredmények betöltése nem sikerült",
      // No plural after a numeral (convention 2).
      resultCount: (count) => `${n(count)} találat`,
      minChars: (count) => `Írjon be legalább ${n(count)} karaktert`,
    },
    multiSelect: {
      search: "Keresés",
      selectAll: "Összes kijelölése",
      clear: "Törlés",
      all: "Összes",
      // The bare count, as in English: the trigger has always shown just the number.
      selectedCount: (count) => n(count),
    },
    calculator: {
      open: "Számológép megnyitása",
      panel: "Számológép",
      calculation: "Számítás",
      backspace: "Visszatörlés",
      clear: "Törlés",
      equals: "Egyenlő",
      done: "Kész",
      plus: "Plusz",
      minus: "Mínusz",
      times: "Szorozva",
      divide: "Osztva",
      decimal: "Tizedesjel",
    },
    currency: {
      currency: "Pénznem",
      search: "Pénznem keresése",
    },
    chipInput: {
      added: (value) => `„${value}” hozzáadva`,
      removed: (value) => `„${value}” eltávolítva`,
      remove: "Eltávolítás",
      // "legfeljebb N elem" — no article before the numeral (see convention 3).
      atLimit: (max) => `Elérte a korlátot: legfeljebb ${n(max)} elem adható meg`,
      duplicate: (value) => `„${value}” már szerepel a listában`,
    },
    swatchPicker: {
      none: "Nincs szín",
      mixed: "Vegyes: a kiválasztott elemek színe eltérő",
    },
    iconPicker: {
      none: "Nincs ikon",
      mixed: "Vegyes: a kiválasztott elemek ikonja eltérő",
      search: "Ikonok keresése",
      noResults: "Nincs megfelelő ikon",
      resultCount: (count) => `${n(count)} ikon`,
    },
    passwordReveal: {
      show: "Jelszó megjelenítése",
      hide: "Jelszó elrejtése",
    },
    dangerConfirm: {
      arm: "Törlés…",
      confirm: "Törlés",
      cancel: "Mégse",
      prompt: "Ez a művelet nem vonható vissza.",
      password: "Jelszó",
      // Phrase after a colon, so no article has to agree with it.
      phrase: (phrase) => `A megerősítéshez írja be: „${phrase}”`,
      acknowledge: "Elolvastam, mit eredményez ez a művelet, és folytatni szeretném.",
      needsPhrase: (phrase) => `A megerősítéshez írja be: „${phrase}”`,
      needsAcknowledge: "A megerősítéshez jelölje be a négyzetet",
      needsPassword: "A megerősítéshez adja meg a jelszavát",
    },
    tabs: {
      add: "Lap hozzáadása",
      remove: (tab) => `${tab} eltávolítása`,
      more: "További lapok",
      previous: "Előző lapok",
    },
    appShell: {
      collapse: "Oldalsáv összecsukása",
      expand: "Oldalsáv kibontása",
      toggleGroup: (groupLabel) => `${groupLabel}: oldalak`,
      navigation: "Navigáció",
      openNavigation: "Navigáció megnyitása",
      closeNavigation: "Navigáció bezárása",
    },
    topBar: {
      theme: "Téma váltása",
      language: "Nyelv",
      languageCurrent: (name) => `Nyelv kiválasztása, jelenlegi: ${name}`,
      role: (value) => `Szerepkör: ${value}`,
    },
    pickerSheet: {
      close: "Bezárás",
      done: "Kész",
    },
    dialogFrame: {
      close: "Bezárás",
    },
    bulkActionBar: {
      selected: (count) => `${n(count)} kijelölve`,
      clear: "Kijelölés törlése",
      cleared: "Kijelölés törölve",
    },
    swipeableRow: {
      actions: "Sorműveletek",
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3,4 MB").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      dropzone: "Fájlfeltöltés",
      browse: "Tallózás",
      empty: "Húzzon ide egy fájlt",
      emptyMultiple: "Húzzon ide fájlokat",
      hint: (accept) => (accept ? `Elfogadott: ${accept}` : "Bármilyen fájltípus"),
      busy: "Feltöltés…",
      rejectedPick: (count) =>
        count === 1 ? "A fájl nem lett hozzáadva" : `A(z) ${n(count)} fájl közül egy sem lett hozzáadva`,
      // Each message opens with the quoted name, so no a/az has to agree with it, and
      // keeps numerals and the formatted size bare (convention 3).
      rejectedType: (name) => `„${name}”: nem támogatott fájltípus`,
      rejectedTypeOnly: (accept) => `Csak ${accept} fájl engedélyezett`,
      rejectedSize: (name, maxSize) => `„${name}”: a fájl mérete legfeljebb ${maxSize} lehet`,
      rejectedCount: (name, maxFiles) => `„${name}” nem lett hozzáadva: legfeljebb ${n(maxFiles)} fájl adható meg`,
      rejectedInvalid: (name) => `„${name}” itt nem használható`,
      rejectedMany: (count) => `${n(count)} fájl nem lett hozzáadva`,
      selected: (count, firstName) => (count === 1 ? `„${firstName}” kiválasztva` : `${n(count)} fájl kiválasztva`),
      remove: (name) => `„${name}” eltávolítása`,
      clearAll: "Összes fájl eltávolítása",
      removed: (name) => `„${name}” eltávolítva`,
      cleared: "Minden fájl eltávolítva",
    },
    // No plural after a numeral (convention 3): "1 fénykép", "3 fénykép".
    camera: {
      takePhoto: "Fénykép készítése",
      choosePhoto: "Fénykép hozzáadása",
      title: "Kamera",
      hint: "Állítsa be a képet, majd nyomja meg az exponálógombot.",
      starting: "A kamera indul…",
      shutter: "Fénykép elkészítése",
      taken: (count) => `${n(count)} fénykép elkészült.`,
      done: (count) => `${n(count)} fénykép használata`,
    },
    // 0.66: AttachButton (hu wants a native read, as the draft says). "Melléklet
    // hozzáadása" is the feedback field's attachmentAdd.
    attach: {
      trigger: "Csatolás",
      title: "Melléklet hozzáadása",
      camera: "Kamera",
      photos: "Fotók",
      files: "Fájlok",
      screenshot: "Képernyőkép",
      close: "Bezárás",
      anotherPage: "Újabb oldal",
    },
    wizard: {
      done: "Kész",
      cancel: "Mégse",
      back: "Vissza",
      next: "Tovább",
      skip: "Kihagyás",
      finish: "Befejezés",
      submitting: "Létrehozás…",
      steps: "Lépések",
      // "2/5. lépés" — the ordinal dot sits after the fraction, as Hungarian writes it.
      step: (current, total) => `${n(current)}/${n(total)}. lépés`,
      cancelTitle: "Elveti az űrlapot?",
      confirmCancel: "A megadott adatok elvesznek.",
      cancelConfirmLabel: "Elvetés",
      cancelDismissLabel: "Szerkesztés folytatása",
      reviewTitle: "Áttekintés",
      edit: "Szerkesztés",
      missingRequired: "Kérjük, töltse ki az összes kötelező mezőt.",
      genericError: "Hiba történt",
    },
    tour: {
      next: "Tovább",
      back: "Vissza",
      skip: "Kihagyás",
      done: "Kész",
      awaitClickHint: "A folytatáshoz kattintson a kiemelt elemre",
      awaitInputHint: "A folytatáshoz adjon meg egy értéket a kiemelt mezőben", // 0.46: TourStep.awaitInput (keksdose live #436).
      step: (current, total) => `${n(current)} / ${n(total)}`,
      // 0.50: guided form tours (docs/tours-harmonization.md §11).
      leaveEmpty: "Hagyja üresen",
      optional: "Nem kötelező",
      gateHint: "A folytatáshoz töltse ki a kiemelt mezőt",
      gateReady: "Kész. A folytatáshoz nyomja meg a Tovább gombot vagy az Entert.",
      awaitGateHint: "A folytatáshoz mentsen",
      awaitGateRefused: "Ez még nincs mentve. Ellenőrizze az űrlapot, és próbálja újra.",
      backToStep: (title) => `Vissza ide: „${title}”`,
    },
    // 0.50: the form's "Guide me" (TourGuideButton, docs/tours-harmonization.md §11).
    tourGuide: {
      label: "Vezessen végig",
      description: "Mezőről mezőre végigvezeti az űrlapon",
    },
    // 0.43.0 — docs/tours-harmonization.md §3, §8: the tours page.
    tourCatalogue: {
      searchLabel: "Bemutatók keresése",
      searchPlaceholder: "Bemutatók keresése…",
      groupLabel: "Téma",
      groupAll: (count) => `Összes téma (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateLabel: "Bemutatók szűrése",
      stateAll: (count) => `Összes (${n(count)})`,
      stateTodo: (count) => `Teendő (${n(count)})`,
      stateDone: (count) => `Elvégezve (${n(count)})`,
      showing: (shown, total) => `${n(shown)} / ${n(total)} bemutató látható`,
      noMatches: "Nincs megfelelő bemutató",
      noMatchesHint: "Próbáljon egy másik szót, vagy törölje a szűrőket.",
      clearFilters: "Szűrők törlése",
      badgeNew: "Új",
      badgeUpdated: "Frissítve",
      resetOn: (date, reason) => (reason ? `Visszaállítva: ${date} – ${reason}` : `Visszaállítva: ${date}`),
      points: (count) => `+${n(count)} pont`,
      steps: (count) => `${n(count)} lépés`,
      duration: (minutes) => `Kb. ${n(minutes)} perc`,
      completedOn: (date) => `Elvégezve: ${date}`,
      completed: "Elvégezve",
      notCompleted: "Még nincs elvégezve",
      markUndone: "Megjelölés el nem végzettként",
      start: "Indítás",
      replay: "Újra",
    },
    commandPalette: {
      clear: "Keresés törlése",
      submit: "Keresés",
      close: "Bezárás",
      placeholder: "Keresés…",
      empty: "Nincs találat",
      loading: "Keresés folyamatban…",
      dialog: "Keresés",
      error: "A keresés nem sikerült. Próbálja újra.",
    },
    globalSearch: {
      trigger: "Keresés",
      placeholder: "Keresés vagy ugrás…",
      shortcut: (keys) => `Keresés (${keys})`,
      suggestions: "Próbálja ki",
      results: "Találatok",
    },
    sparkline: {
      // Numerals stay bare (see 3. above): "12-ről 40-re" would need vowel harmony.
      rising: (first, last) => `Emelkedik (első érték: ${first}, utolsó: ${last})`,
      falling: (first, last) => `Csökken (első érték: ${first}, utolsó: ${last})`,
      flat: (value) => `Változatlan: ${value}`,
      single: (value) => `Egyetlen érték: ${value}`,
      noData: "Nincs adat",
      named: (name, summary) => `${name}: ${summary}`,
    },
    statTile: {
      increase: (amount) => `Növekedés: ${amount}`,
      decrease: (amount) => `Csökkenés: ${amount}`,
      unchanged: "Nincs változás",
      better: (change) => `${change} (kedvező)`,
      worse: (change) => `${change} (kedvezőtlen)`,
      noValue: "Nincs adat",
      loading: "Betöltés…",
    },
    signaturePad: {
      label: "Aláírás",
      instructions: "Írja alá a mezőben egérrel, ujjal vagy tollal.",
      typedFallbackHint: "Ha nem tud rajzolni, írja be inkább a nevét.",
      empty: "Még nincs aláírás",
      signed: "Aláírás megrajzolva",
      undo: "Utolsó vonás visszavonása",
      clear: "Törlés",
      save: "Aláírás mentése",
      useTyped: "Név begépelése",
      useDrawn: "Aláírás rajzolása",
      typedName: "Teljes név",
      cleared: "Aláírás törölve",
      undone: "Utolsó vonás eltávolítva",
      viewEmpty: "Nincs aláírva",
      viewDrawn: "Kézzel írt aláírás",
      viewTyped: (name) => `Aláírva a begépelt névvel: ${name}`,
    },
    passwordStrength: {
      tooShort: "Túl rövid",
      weak: "Gyenge",
      fair: "Közepes",
      good: "Jó",
      strong: "Erős",
      announcement: (level) => `Jelszó erőssége: ${level}`,
      // Unformatted, as in the English default; no plural after a number.
      ruleLength: (minLength) => `Legalább ${n(minLength)} karakter`,
      ruleCase: "Kis- és nagybetűk",
      ruleDigit: "Számjegy",
      ruleSymbol: "Speciális karakter",
      optional: (rule) => `${rule} (nem kötelező)`,
      met: "Teljesül:",
      notMet: "Nem teljesül:",
      tooLong: (maxBytes) =>
        `Legfeljebb ${n(maxBytes)} karakter (az ékezetes betűk és az emojik egynél többnek számítanak).`,
    },
    seriesChart: {
      resetZoom: "Nagyítás visszaállítása",
      zoomBack: "Vissza",
      zoomWindow: "Látható tartomány",
      zoomWindowRange: (from, to) => `${from} – ${to}`,
      zoomHint:
        "Húzással nagyíthat: a nagyjából négyzetes kijelölés mindkét tengelyt nagyítja, a hosszú, keskeny csak a saját tengelyét. Érintőképernyőn egy ujjal leolvashatja az értékeket, két ujjal nagyíthat és mozgathat. Ha érintőpadon két ujjal csippentve vagy egérrel a Ctrl billentyűt lenyomva tartva görgetéssel szeretne nagyítani, előbb kattintson a diagramra. A „Vissza” egy nagyítási lépést visszavon; dupla kattintás vagy a „Nagyítás visszaállítása” ismét a teljes tartományt mutatja.",
      empty: "Nincs adat",
      legend: "Adatsorok",
      points: "Diagramértékek",
      nameFromAxes: (ordinates, abscissa) => (abscissa ? `${ordinates}, ${abscissa} függvényében` : ordinates),
      stackPart: (total, part) => `${total}, ebből ${part}`,
    },
    pieChart: {
      slices: "Diagramszeletek",
      slice: (label, value, percent) => `${label}: ${value} (${percent})`,
      sliceShare: (label, percent) => `${label}: ${percent}`,
      total: "Összesen",
      empty: "Nincs adat",
      legend: "Kategóriák",
    },
    treemap: {
      tile: (name, value, share) => `${name}: ${value}${share ? ` (${share})` : ""}`,
      // Appositive, not a case ending: "-ban/-ben" and the article follow the name's own
      // sounds, which a template cannot know.
      group: (name, value, share) => `${name} csoport: ${value}${share ? ` (${share})` : ""}`,
      inGroup: (name, group) => `${name}, ${group} csoport`,
    },
    confirmDialog: {
      confirm: "Megerősítés",
      cancel: "Mégse",
      typed: (text) => `A megerősítéshez írja be: „${text}”`,
    },
    floatingPanel: {
      close: "Bezárás",
      badge: (count) => `${n(count)} új`,
    },
    copyButton: {
      copy: "Másolás",
      copyNamed: (name) => `${name} másolása`,
      copied: "Másolva",
      failed: "A másolás nem sikerült",
      copiedAnnouncement: "Vágólapra másolva",
      failedAnnouncement: "Nem sikerült a vágólapra másolni",
    },
    list: {
      unread: "Olvasatlan",
      opensInNewTab: "új lapon nyílik meg",
      showAll: (count) => `Összes megjelenítése (${n(count)})`,
      showFewer: "Kevesebb megjelenítése",
    },
    breadcrumbs: {
      label: "Morzsamenü",
      showAll: "Teljes útvonal megjelenítése",
    },
    toast: {
      close: "Értesítés bezárása",
      notifications: "Értesítések",
      undo: "Visszavonás",
      redo: "Újra",
    },
    form: {
      save: "Mentés",
      cancel: "Mégse",
      submitShortcut: (apple) => (apple ? "⌘ Enter" : "Ctrl+Enter"),
    },
    descriptionList: {
      empty: "—",
    },
    lineItems: {
      add: "Sor hozzáadása",
      remove: (row) => `${row}. sor eltávolítása`,
      confirmRemove: (row) => `Eltávolítja a(z) ${row}. sort? A megerősítéshez nyomja meg újra`,
      row: (row) => `${row}. sor`,
      cell: (column, row) => `${column}, ${row}. sor`,
      totals: "Összesen",
    },
    progressBar: {
      unlimited: "Korlátlan",
      overLimit: (amount) => `${amount} a korlát felett`,
    },
    signedAmount: {
      positive: (amount) => `plusz ${amount}`,
      negative: (amount) => `mínusz ${amount}`,
    },
    errorBoundary: {
      title: "Hiba történt",
      message: "Az oldal ezen része nem jeleníthető meg. Próbálja újra, vagy töltse be újra az oldalt.",
      retry: "Újrapróbálás",
      details: "Hiba részletei",
      reload: "Újratöltés",
      updateTitle: "Új verzió érhető el",
      updateMessage:
        "Az alkalmazás egy része megváltozott az oldal betöltése óta. Az új verzióhoz töltse be újra az oldalt.",
      offlineTitle: "Nincs internetkapcsolat",
      offlineMessage:
        "Az oldal kapcsolat nélkül nem tölthető be. A kapcsolat helyreállása után töltse be újra az oldalt.",
      copyReport: "Hibajelentés másolása",
      reported: "A hibát automatikusan jelentettük.",
      reportedAs: (reference) => `Bejelentés azonosítója: ${reference}`,
    },
    authedImage: {
      loading: "Kép betöltése…",
      loadError: "A képet nem sikerült betölteni",
      failedImage: (alt) => `${alt}: a képet nem sikerült betölteni`,
    },
    imageGrid: {
      list: "Képek",
      item: (index, count) => `${n(index)}. kép / ${n(count)}`,
      actions: (name) => `Műveletek: ${name}`,
    },
    lightbox: {
      dialog: "Képnézegető",
      close: "Bezárás",
      previous: "Előző kép",
      next: "Következő kép",
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `${n(index)}. kép / ${n(count)}`,
      download: "Letöltés",
      zoom: "Nagyítás",
      noPreview: "Ehhez a fájlhoz nincs előnézet",
      openInNewTab: "Megnyitás új lapon",
    },
    zoomableImage: {
      viewer: (alt) => (alt ? `Nagyítható kép: ${alt}` : "Nagyítható kép"),
      hint: "A + és a − billentyűvel nagyíthat és kicsinyíthet, a 0-val a szélességhez igazíthatja.",
      controls: "Méretezés",
      zoomIn: "Nagyítás",
      zoomOut: "Kicsinyítés",
      fit: "Szélességhez igazítás",
      level: (percent) => `Nagyítás: ${n(percent)}%`,
      fitted: "Szélességhez igazítva",
    },
    writeLock: {
      reason: "Ezt megtekintheti, de nem módosíthatja.",
      offline: "Internetkapcsolat szükséges.",
    },
    accountState: {
      active: "Aktív",
      inactive: "Inaktív",
      invited: "Meghívva",
      registered: "Regisztrált",
      unverified: "Nincs megerősítve",
      passwordChange: "Jelszócsere szükséges",
      deletion: "Törlés kérelmezve",
      deletionOn: (date) => `Törlés: ${date}`,
    },
    shareCard: {
      dialogTitle: "Megosztás",
      close: "Bezárás",
      email: "E-mail-cím",
      emailOptional: "E-mail-cím (nem kötelező)",
      // example.com is reserved for examples (RFC 2606); a localised domain is real.
      emailPlaceholder: "nev@example.com",
      invalidEmail: "Adjon meg egy teljes e-mail-címet.",
      role: "Szerepkör",
      // The name after a colon, never inflected: the article before it (a/az) and a
      // possessive suffix on it both depend on how the name sounds. As `deleteConfirm`.
      roleOf: (name) => `Szerepkör (${name})`,
      add: "Megosztás",
      whoHasAccess: "Hozzáféréssel rendelkezők",
      nobodyYet: "Még senki más nem fér hozzá.",
      pending: "Függőben",
      openInvite: "Nyitott meghívólink",
      copyLink: "Link másolása",
      team: "Csapat",
      teamHint: (name) => `A(z) ${name} minden tagja hozzáférést kap.`,
      remove: "Hozzáférés megvonása",
      removeConfirm: (name) => `Megvonja a hozzáférést: ${name}?`,
      revokePending: "Meghívás visszavonása",
      revokePendingConfirm: (name) => `Visszavonja a meghívást: ${name}?`,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
      loading: "Betöltés…",
    },
    reauthDialog: {
      title: "Személyazonosság megerősítése",
      description: "A folytatáshoz adja meg jelenlegi jelszavát.",
      password: "Jelenlegi jelszó",
      submit: "Folytatás",
      cancel: "Mégse",
    },
    serverWake: {
      slow: "Még tölt – ez a szokásosnál tovább tart.",
      // The name stays in the nominative behind "a(z) … alkalmazást", as in
      // `confirmRemove`: a Hungarian case ending on an arbitrary product name is a guess.
      waking: (appName) =>
        `A szerver elalszik, ha senki sem használja ${appName ? `a(z) ${appName} alkalmazást` : "az alkalmazást"}, ezért egy szünet utáni első kérésnek újra el kell indítania. Ez eltarthat egy ideig – semmi sem vész el, az oldal magától betöltődik.`,
    },
    // 0.28.0 — docs/legal-harmonization.md §4.3/§4.4: Kurvenschmiede's reviewed Hungarian
    // (formal "Ön"), brought into line with the kit's English; it goes back to
    // Kurvenschmiede for review.
    legal: {
      navLabel: "Jogi információk",
      links: {
        impressum: "Impresszum",
        privacy: "Adatvédelmi tájékoztató",
        terms: "Felhasználási feltételek",
        security: "Biztonság",
        accessibility: "Akadálymentesség",
      },
      titles: {
        impressum: "Impresszum",
        privacy: "Adatvédelmi tájékoztató",
        terms: "Felhasználási feltételek",
      },
      backHome: "Vissza a kezdőlapra",
      // The accusative ending is glued to the link, as Italian glues its article: "a
      // Felhasználási feltételeket és az Adatvédelmi tájékoztatót". Nothing is added around
      // a placeholder, and the articles fit these two titles (a F…, az A…).
      accept: "Elfogadom a következőket: {terms} és {privacy}",
      acceptWithAge: (minAge) => `Legalább ${minAge} éves vagyok, és elfogadom a következőket: {terms} és {privacy}`,
      changeNotice: {
        terms: (date) => `Felhasználási feltételeink módosulnak. Az új szöveg hatálybalépésének napja: ${date}`,
        privacy: (date) => `Adatvédelmi tájékoztatónk módosul. Az új szöveg hatálybalépésének napja: ${date}`,
        read: "Az új szöveg elolvasása",
      },
      notice: {
        beta: "Zárt béta. Ezeket a szövegeket ügyvéd még nem ellenőrizte; erre a nyilvános indulás előtt sor kerül.",
        privacy:
          "Zárt béta. Az alábbi jogi szövegezést ügyvéd még nem ellenőrizte; erre a nyilvános indulás előtt sor kerül. A műszaki leírások – mit tárolunk, hol és ki olvashatja – azt írják le, amit a szoftver ma ténylegesen tesz, és arra valók, hogy a szoftverrel össze lehessen vetni őket.",
      },
      translation: {
        note: (o) => `Ez a szöveg tájékoztató jellegű fordítás; az irányadó változat nyelve: ${o.bindingLanguage}.`,
        show: (o) => `Az irányadó változat megjelenítése (${o.bindingLanguage})`,
      },
      updated: (date) => `Utolsó frissítés: ${date}`,
      summary: {
        title: "Röviden",
        note: "Ez az összefoglaló tájékoztató jellegű; kizárólag a teljes szöveg az irányadó.",
      },
      sections: {
        impressum: {
          operator: {
            title: "Üzemeltető",
            body: (o) =>
              `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nA teljes postai címet kérésre megadjuk mindenkinek, akinek jogos jogi érdeke fűződik hozzá; ehhez írjon az alábbi kapcsolattartási címre.`,
          },
          contact: {
            title: "Kapcsolat",
            body: (o) => `E-mail: ${o.email}`,
          },
          disclaimer: {
            title: "Felelősség a tartalmakért és a hivatkozásokért",
            body: "Ez egy magán, nem kereskedelmi projekt, amelyet zárt béta keretében, szavatosság nélkül kínálunk. Az általunk hivatkozott külső oldalakért azok üzemeltetői felelősek; tartalmukra nincs befolyásunk.",
            // 0.32.0 — the commercial variant (docs/billing-harmonization.md §8).
            // "Csomag" and "előfizetés" as the `billing` namespace.
            commercial:
              "Ez egy kereskedelmi szolgáltatás. A fizetős csomagokat viszonteladónk értékesíti, amely Merchant of Record szerepben jár el: a saját nevében értékesíti az előfizetést, beszedi a vételárat, kiállítja a számlát és elszámolja az áfát, a vásárlásra pedig az ő értékesítési feltételei vonatkoznak. Igyekszünk gondoskodni arról, hogy a szolgáltatás tartalma pontos legyen, de nem tudjuk szavatolni, hogy teljes és naprakész legyen. Az általunk hivatkozott külső oldalakért azok üzemeltetői felelősek; tartalmukra nincs befolyásunk.",
          },
          // 0.63: the credits for the kit's default chart palette (Staunlabor's wording,
          // the charts only).
          credits: {
            title: "Köszönetnyilvánítás",
            body: "A diagramok színei az {site} „{palette}” nevű kategorikus palettájából származnak. Nyolc színárnyalatát az anyplot.ai deuteranópiára, protanópiára és tritanópiára ellenőrizte, és meleg tónusú papírhoz hangolta.",
          },
        },
        privacy: {
          controller: {
            title: "Adatkezelő",
            body: (o) =>
              `A szolgáltatásban a személyes adatok kezeléséért felelős:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nE-mail: ${o.email}\n\nA teljes postai címet kérésre megadjuk az érintetteknek és a felügyeleti hatóságoknak.`,
          },
          legal_basis: {
            title: "Jogalap",
            body: "Mivel az üzemeltető lakóhelye Svájcban van, az adatkezelésre a svájci szövetségi adatvédelmi törvény (DSG/FADP) az irányadó. Ha Önre az EU általános adatvédelmi rendelete (GDPR) vonatkozik, a szolgáltatás nyújtására irányuló szerződés teljesítésére (GDPR 6. cikk (1) b) pont) és a szolgáltatás működtetéséhez és védelméhez fűződő jogos érdekünkre (GDPR 6. cikk (1) f) pont) támaszkodunk.",
          },
          browser: {
            title: "Mit tárol az Ön böngészője",
            lead: "Az alkalmazás nem helyez el sütiket, és a következőket tárolja az Ön böngészőjének tárhelyén:",
            tail: "Egyiket sem használjuk az Ön követésére. A küldésre váró bejegyzéseket a böngésző elküldi nekünk, amint lehetséges. Mindez eltűnik, amikor törli a webhely adatait, kijelentkezéskor pedig a bejelentkezési tokenek törlődnek.",
            commercial:
              "Egyiket sem használjuk az Ön követésére. A küldésre váró bejegyzéseket a böngésző elküldi nekünk, amint lehetséges. Mindez eltűnik, amikor törli a webhely adatait, kijelentkezéskor pedig a bejelentkezési tokenek törlődnek. A fizetés a Paddle egy ablakában, a Paddle saját domainjén zajlik; amit ez az ablak ott tárol (például egy biztonsági sütit és beállításokat), arra a Paddle adatvédelmi tájékoztatója vonatkozik.",
            // 0.61 (Marcel 2026-11-12): the persisted cache and the shared-computer flag, for an app's entries.
            standardEntries: {
              recentData: (hours) =>
                `A nemrég betöltött adatok, hogy az oldalak kapcsolat nélkül is megnyíljanak; ami ${hours} óránál régebbi, azt az alkalmazás már nem használja, és a következő megnyitáskor törli. Semmi sem marad meg belőle, ha az „Ez egy közös használatú számítógép” beállítással jelentkezik be`,
              sharedComputer:
                "Hogy bejelentkezéskor az „Ez egy közös használatú számítógép” lehetőséget választotta-e, a lappal együtt tárolva",
              // 0.63 (auth §12.9): the sign-in `@eifi1/ui-kit/accounts` keeps.
              session:
                "Az Ön bejelentkezése, amíg ki nem jelentkezik: a bejelentkezési tokenek és a fiókja adatai, például a neve és az e-mail-címe. Az „Ez egy közös használatú számítógép” beállítással történt bejelentkezés után csak a lappal együtt tárolva",
            },
          },
          rights: {
            title: "Az Ön jogai",
            lead: "Önt megilleti a hozzáférés, a helyesbítés, a törlés, a korlátozás, az adathordozhatóság és a tiltakozás joga.",
            tail: "Ha Svájcban tartózkodik, a Szövetségi Adatvédelmi és Információs Biztoshoz (FDPIC) fordulhat; ha az EU-ban, panaszt nyújthat be a helyi felügyeleti hatóságnál.",
          },
          contact: {
            title: "Kapcsolat adatvédelmi ügyekben",
            body: (o) => `Bármilyen adatvédelmi kérés esetén írjon ide: ${o.email}`,
          },
        },
        terms: {
          warranty: {
            title: "Szavatosság kizárása",
            body: "A szolgáltatást a jogszabályok által megengedett mértékben „ahogy van” és „ahogy elérhető” alapon nyújtjuk, mindenféle szavatosság nélkül. Bétaváltozatként hibákat tartalmazhat, változhat vagy bármikor megszakadhat – fontos adatairól készítsen saját biztonsági másolatot.",
          },
          liability: {
            title: "Felelősségkorlátozás",
            body: "Az alkalmazandó jog által megengedett mértékben az üzemeltető nem felel a szolgáltatás használatából vagy annak lehetetlenségéből eredő közvetett vagy következményes károkért. Ez nem korlátozza azt a felelősséget, amelyet jogszabály alapján nem lehet korlátozni.",
          },
          changes: {
            title: "A feltételek módosítása",
            body: "Ezeket a feltételeket a szolgáltatás fejlődésével módosíthatjuk. A lényeges változásokat legalább 30 nappal a hatálybalépésük előtt bejelentjük e-mailben és az alkalmazásban, az új szöveggel együtt. Ha nem ért egyet, ezen időpont előtt tiltakozhat, vagy törölheti a fiókját, és addig exportálhatja az adatait. Ha ezen időpont után is használja a szolgáltatást, a módosított feltételek érvényesek. Azok a változások, amelyek kizárólag az Ön javát szolgálják, vagy amelyeket jogszabály ír elő, e bejelentés nélkül is hatályosak, és ellenük nem lehet tiltakozni. Ha tiltakozik egy változás ellen, a hatálybalépés napjával megszüntethetjük a fiókját.",
            commercial:
              "Ezeket a feltételeket a szolgáltatás fejlődésével módosíthatjuk. A lényeges változásokat legalább 30 nappal a hatálybalépésük előtt bejelentjük e-mailben és az alkalmazásban, az új szöveggel együtt. Ha nem ért egyet, ezen időpont előtt tiltakozhat, vagy törölheti a fiókját, és addig exportálhatja az adatait. Ha ezen időpont után is használja a szolgáltatást, a módosított feltételek érvényesek. Azok a változások, amelyek kizárólag az Ön javát szolgálják, vagy amelyeket jogszabály ír elő, e bejelentés nélkül is hatályosak, és ellenük nem lehet tiltakozni. Ha tiltakozik egy változás ellen, a hatálybalépés napjával megszüntethetjük a fiókját. Ha olyan időszakra fizetett, amely ezen a napon túlnyúlik, a fel nem használt részt visszatérítjük.",
          },
          language: {
            title: "Nyelv",
            body: (o) =>
              `Ezek a feltételek ${o.bindingLanguage} nyelven készültek. A más nyelvű fordítások csak tájékoztató jellegűek; eltérés esetén az eredeti, ${o.bindingLanguage} nyelvű változat az irányadó.`,
          },
          law: {
            title: "Irányadó jog",
            body: (o) =>
              `Ezekre a feltételekre a svájci jog az irányadó, a kollíziós szabályok kizárásával. A jogszabályok által megengedett mértékben az illetékes bíróság székhelye ${o.city} (${o.region}), ${o.country}.`,
          },
        },
      },
    },
    // 0.29.0 — docs/auth-harmonization.md: Kurvenschmiede's reviewed Hungarian (auth.*,
    // notfound) where it says the same, brought into line with the kit's English and this
    // catalogue's words ("hozzáférési kulcs", "kétlépcsős azonosítás"); written fresh
    // where Kurvenschmiede has no such text yet. Formal "Ön". An address or a name stays
    // after a colon, never inflected, as in `shareCard`. It goes back to Kurvenschmiede
    // for review.
    signIn: {
      email: "E-mail",
      password: "Jelszó",
      submit: "Bejelentkezés",
      passkey: "Bejelentkezés hozzáférési kulccsal",
      forgotPassword: "Elfelejtette a jelszavát?",
      noAccount: "Még nincs fiókja?",
      register: "Fiók létrehozása",
      invalidCredentials: "Az e-mail-cím vagy a jelszó helytelen.",
      failed: "A bejelentkezés sikertelen. Kérjük, próbálja újra.",
      passkeyFailed: "A bejelentkezés hozzáférési kulccsal sikertelen.",
      deactivatedHint: "Letiltották a fiókját? Írjon ide: {contact}.",
      tagHint: (taggedAddress) => `Ezzel a címmel regisztrált (${taggedAddress})? Akkor azt használja.`,
      twoFactorTitle: "Kétlépcsős azonosítás",
      twoFactorIntro: "Adja meg a hitelesítő alkalmazásban megjelenő kódot.",
      code: "Ellenőrző kód",
      verify: "Ellenőrzés",
      codeInvalid: "Érvénytelen ellenőrző kód.",
      setPasswordTitle: "Új jelszó választása",
      setPasswordIntro: "Ehhez a fiókhoz új jelszót kértek. Válasszon egyet, és máris folytathatja.",
      newPassword: "Új jelszó",
      confirmPassword: "Új jelszó ismét",
      passwordMismatch: "A jelszavak nem egyeznek.",
      setPasswordSubmit: "Jelszó beállítása és bejelentkezés",
      setPasswordFailed: "A jelszót nem sikerült beállítani.",
      expired: "Ez a bejelentkezés lejárt. Kérjük, jelentkezzen be újra.",
      backToSignIn: "Vissza a bejelentkezéshez",
      useRecoveryCode: "Tartalékkód használata",
      useAuthenticatorCode: "Hitelesítő alkalmazás használata",
      recoveryCode: "Tartalékkód",
      recoveryIntro: "Adja meg az egyik tartalékkódot, amelyet a kétlépcsős azonosítás bekapcsolásakor mentett el.",
      recoveryCodeHint: (length) => `${n(length)} betű és számjegy. A kötőjelek és a szóközök nem számítanak.`,
      recoveryCodeInvalid: "Ez a tartalékkód érvénytelen, vagy már felhasználták.",
      rateLimited,
      // 0.31.0: the same words as `landing.requestAccess`.
      requestAccess: "Hozzáférés kérése",
    },
    register: {
      firstName: "Keresztnév",
      lastName: "Vezetéknév",
      lastNameOptional: "Vezetéknév (nem kötelező)", // 0.71: RegisterForm lastNameRequired={false} (keksdose).
      email: "E-mail",
      // The address before a noun, uninflected, as `${name} törlése` in `passkeys`.
      emailTagUse: (address) => `${address} használata`,
      emailTagHint:
        "Sok szolgáltató a név+címke@… alakú címekre érkező leveleket ugyanabba a postafiókba kézbesíti, így az alkalmazás levelei könnyen szűrhetők és visszakövethetők. Mielőtt erre hagyatkozna, ellenőrizze, hogy az Öné is így működik-e: a címkés címmel kell majd bejelentkeznie.",
      invitedEmailHint: "Ez az a cím, amelyre a meghívót küldték.",
      invitedTagNote: "A címkés cím saját megerősítő e-mailt kap.",
      password: "Jelszó",
      confirmPassword: "Jelszó ismét",
      passwordMismatch: "A jelszavak nem egyeznek.",
      language: "Nyelv",
      submit: "Fiók létrehozása",
      haveAccount: "Már van fiókja?",
      signIn: "Bejelentkezés",
      emailTaken: "Ezzel az e-mail-címmel már létezik fiók.",
      registrationClosed:
        "Új fiókot csak meghívással lehet létrehozni. Kérje meg az üzemeltetőt, hogy küldjön meghívót az e-mail-címére.",
      invitationInvalid: "Ez a meghívóhivatkozás érvénytelen.",
      invitationExpired: "Ez a meghívó lejárt. Kérjen újat.",
      failed: "A regisztráció sikertelen. Kérjük, próbálja újra.",
      rateLimited,
    },
    completeName: {
      title: "Név kiegészítése",
      description:
        "A keresztnevet és a vezetéknevet mostantól külön kérjük. Ellenőrizze, mi van kitöltve, és pótolja, ami hiányzik.",
      firstName: "Keresztnév",
      lastName: "Vezetéknév",
      lastNameOptional: "Vezetéknév (nem kötelező)", // 0.71: CompleteNameDialog lastNameRequired={false}.
      save: "Mentés",
      later: "Később",
      failed: "A nevét nem sikerült menteni. Kérjük, próbálja újra.",
    },
    forgotPassword: {
      title: "Jelszó visszaállítása",
      intro: "Adja meg a fiókjához tartozó e-mail-címet. Küldünk egy hivatkozást, amellyel új jelszót választhat.",
      email: "E-mail",
      submit: "Hivatkozás küldése",
      sent: (email) => `Ha létezik fiók ezzel a címmel (${email}), a hivatkozás úton van.`,
      sentHint:
        "A hivatkozás egy órán át érvényes, és pontosan egyszer használható. Nézze meg a levélszemét mappát is.",
      backToSignIn: "Vissza a bejelentkezéshez",
      error: "A kérés sikertelen. Kérjük, próbálja újra később.",
      rateLimited,
    },
    resetPassword: {
      title: "Új jelszó választása",
      checking: "A hivatkozás ellenőrzése…",
      intro: (email) => `Új jelszót állít be ehhez a fiókhoz: ${email}.`,
      newPassword: "Új jelszó",
      confirmPassword: "Új jelszó ismét",
      mismatch: "A jelszavak nem egyeznek.",
      submit: "Jelszó mentése",
      failed: "A jelszót nem sikerült módosítani.",
      noToken: "Ez a hivatkozás hiányos.",
      invalid: "Ez a hivatkozás érvénytelen vagy lejárt.",
      invalidHint: "A hivatkozások egy órán át érvényesek, és csak egyszer használhatók. Egyszerűen kérjen újat.",
      requestNew: "Új hivatkozás kérése",
      success: "A jelszava megváltozott. Most már bejelentkezhet vele.",
      sessionsEnded: "A bejelentkezett eszközök ki lettek jelentkeztetve – ott újra be kell jelentkeznie.",
      signIn: "Tovább a bejelentkezéshez",
      rateLimited,
    },
    verifyEmail: {
      title: "E-mail-cím megerősítése",
      verifying: "Megerősítés…",
      verified: "Az e-mail-címét megerősítettük.",
      continue: "Tovább",
      invalid: "Ez a megerősítő hivatkozás érvénytelen",
      expired: "Ez a megerősítő hivatkozás lejárt",
      noToken: "Ebből a hivatkozásból hiányzik a megerősítő token.",
      invalidHint: "Lehet, hogy a hivatkozás lejárt, vagy már felhasználták.",
      requestInApp: "Újat az alkalmazásban kérhet.",
      requestHere: "Újat itt kérhet.",
      resend: "Újraküldés",
      resendIn: (seconds) => `Újraküldés ${n(seconds)} mp múlva`,
      resent: "Megerősítő e-mail elküldve",
      resendError: "Nem sikerült elküldeni a megerősítő e-mailt",
      rateLimited,
      banner: "Kérjük, erősítse meg az e-mail-címét.",
      dismiss: "Most nem",
    },
    notFound: {
      title: "Az oldal nem található",
      body: "Ez a cím nem létezik (vagy már nem). Talán elírás, vagy az oldal máshová került.",
      home: "Ugrás a kezdőlapra",
      app: "Vissza az alkalmazáshoz",
    },
    acceptInvitation: {
      title: "Meghívás elfogadása",
      accepting: "Csatlakozás…",
      accepted: "Meghívás elfogadva.",
      joined: (name) => `Sikeresen csatlakozott: ${name}.`,
      continue: "Tovább",
      invalid: "Ezzel a hivatkozással nem sikerült csatlakozni",
      expired: "Ez a meghívó lejárt",
      noToken: "Ebből a hivatkozásból hiányzik a meghívótoken.",
      askAgain: "Kérjen új meghívót attól, aki meghívta.",
      signInFirst: "A meghívás elfogadásához jelentkezzen be",
      signInHint: "Azzal a fiókkal jelentkezzen be, amelynek a címére a meghívó érkezett.",
      signIn: "Bejelentkezés",
      register: "Fiók létrehozása",
    },
    companySwitcher: {
      switchCompany: "Cég váltása",
      heading: "Cégek",
      current: (name) => `Cég: ${name}`,
      currentMark: "(jelenlegi)",
      switching: "Cég váltása folyamatban…",
    },
    // 0.30.0 — docs/user-admin-harmonization.md: Kurvenschmiede's reviewed Hungarian for
    // the admin words (inaktiválás, szerepkör, lektor), transfer, invitations and
    // sessions; written fresh where it had no sentence. "Ön", and every value the app
    // passes in stands after a colon or in brackets, never with a case ending.
    emailChange: {
      title: "E-mail-cím",
      current: "Jelenlegi cím",
      newEmail: "Új e-mail-cím",
      password: "Jelenlegi jelszó",
      passwordHint: "A címével jelentkezik be, ezért a módosításához meg kell adnia a jelszavát.",
      emailTagUse: (address) => `${address} használata`,
      emailTagHint:
        "Sok szolgáltató a név+címke@… alakú címekre érkező leveleket ugyanabba a postafiókba kézbesíti, így az alkalmazás levelei könnyen szűrhetők és visszakövethetők. Mielőtt erre hagyatkozna, ellenőrizze, hogy az Öné is így működik-e: a címkés címmel kell majd bejelentkeznie.",
      submit: "E-mail-cím módosítása",
      sameAsCurrent: "Már ez az Ön címe.",
      emailTaken: "Ezzel az e-mail-címmel már létezik fiók.",
      wrongPassword: "A jelszó helytelen.",
      pending: (newEmail) => `Erősítse meg a hivatkozást, amelyet erre a címre küldtünk: ${newEmail}.`,
      pendingHint: (currentEmail) =>
        `Addig továbbra is ezzel a címmel jelentkezik be: ${currentEmail}. Nézze meg a levélszemét mappát is.`,
      resend: "Hivatkozás újraküldése",
      resent: "Újra elküldtük a hivatkozást.",
      cancel: "Módosítás visszavonása",
      confirmed: (email) => `Az e-mail-címe mostantól: ${email}.`,
      passkeyNote:
        "A hozzáférési kulcsai továbbra is működnek. Az eszköze azonban még a régi címe alatt mutathatja őket.",
      rateLimited,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    // 0.36.0 — docs/notifications-harmonization.md §4.2: the notification cards.
    notifications: {
      typesTitle: "Értesítést kérek ezekről",
      typesDescription: "Válassza ki, miről és hogyan kapjon értesítést.",
      channelApp: "Az appban",
      channelPush: "Push",
      channelEmail: "E-mail",
      emailUnverified: "Erősítse meg a címét, hogy megkapja ezeket.",
      digestCadence: "Gyakoriság",
      digestWeekly: "Hetente",
      digestMonthly: "Havonta",
      typesLoading: "Értesítési beállítások betöltése…",
      typesEmpty: "Ehhez a fiókhoz nincsenek értesítések.",
      quietTitle: "Csendes órák",
      quietDescription: (inbox, held) =>
        held
          ? inbox
            ? "Ebben az idősávban a push-értesítések várnak, és a végén érkeznek meg. A beérkezett értesítések közé azonnal bekerülnek."
            : "Ebben az idősávban a push-értesítések várnak, és a végén érkeznek meg."
          : inbox
            ? "Ebben az idősávban nem érkeznek push-értesítések. A beérkezett értesítések közé így is bekerülnek."
            : "Ebben az idősávban nem érkeznek push-értesítések.",
      quietZone: (zone) => `Az Ön időzónájában (${zone}), amely a legutóbb használt eszközét követi.`,
      quietFrom: "Ettől",
      quietUntil: "Eddig",
      quietIncomplete:
        "Adjon meg kezdő és záró időpontot is. A csendes órák csak akkor lépnek életbe, ha mindkettő be van állítva.",
      regions: {
        Africa: "Afrika",
        America: "Amerika",
        Antarctica: "Antarktisz",
        Arctic: "Északi-sarkvidék",
        Asia: "Ázsia",
        Atlantic: "Atlanti-óceán",
        Australia: "Ausztrália",
        Europe: "Európa",
        Indian: "Indiai-óceán",
        Pacific: "Csendes-óceán",
      },
      pushTitle: "Push-értesítések",
      pushDescription: "Értesítések ezen az eszközön, akkor is, ha az alkalmazás be van zárva.",
      unsupported: "Ez a böngésző nem támogatja a push-értesítéseket.",
      iosInstall: (app) =>
        `iPhone-on vagy iPaden előbb adja hozzá a(z) ${app} alkalmazást a kezdőképernyőhöz: az iOS csak a telepített alkalmazásnak kézbesít értesítéseket.`,
      notConfigured: "A push-értesítések nincsenek beállítva ezen a szerveren.",
      blocked: "Az értesítések le vannak tiltva ennek a böngészőnek a beállításaiban.",
      on: "Az értesítések be vannak kapcsolva ezen az eszközön.",
      off: "Az értesítések ki vannak kapcsolva ezen az eszközön.",
      otherAccount:
        "Ez a böngésző egy másik fiók értesítéseit kapja. Kapcsolja be itt, hogy a bejelentkezett fiók értesítéseit kapja.",
      sharedComputer:
        "Közös használatú számítógépen nem érhető el: ez a böngésző az Ön távozása után is megkapná az értesítéseit.",
      enable: "Értesítések bekapcsolása",
      disable: "Kikapcsolás",
      sendTest: "Teszt küldése",
      enableFailed: "Az értesítéseket nem sikerült bekapcsolni.",
      noServiceWorker: "Az alkalmazás service workere nem érhető el. Töltse újra az oldalt, és próbálja újra.",
      pushTimeout: "A böngésző push-szolgáltatása nem válaszolt. Ellenőrizze a kapcsolatot, és próbálja újra.",
      testSent: (count) => `Teszt elküldve ${n(count)} eszközre`,
      testNone: "Egyik eszköz sem fogadta a tesztet. Előbb kapcsolja be az értesítéseket ezen az eszközön.",
      testFailed: "A tesztértesítést nem sikerült elküldeni.",
      explainerTitle: "Bekapcsolja az értesítéseket?",
      explainerBody: (app) =>
        `A(z) ${app} csak arról küld értesítést, amit Ön kiválaszt, és bármikor kikapcsolhatja őket.`,
      explainerHint: "Ezután a böngésző engedélyt kér.",
      explainerContinue: "Tovább",
      devicesTitle: "Értesítési eszközök",
      devicesDescription:
        "Minden eszköz, amely push-értesítéseket kap a fiókjához. Távolítsa el azokat, amelyeket már nem használ.",
      devicesLoading: "Eszközök betöltése…",
      devicesEmpty: "Még egy eszköz sem kap értesítéseket.",
      unknownDevice: "Ismeretlen eszköz",
      thisDevice: "Ez az eszköz",
      added: (date) => `Hozzáadva: ${date}`,
      lastDelivery: (date) => `Utolsó kézbesítés: ${date}`,
      noDelivery: "Még nem volt kézbesítés",
      failures: (count) => `${n(count)} sikertelen kézbesítés egymás után`,
      remove: "Eltávolítás",
      // Starts with `remove`, the button's visible text, for voice control.
      removeItem: (device) => `Eltávolítás: ${device}`,
      removePrompt: "Leállítja az értesítések küldését erre az eszközre?",
      deviceTypes: "Típusok ezen az eszközön",
      deviceTypesDescription: "Kapcsoljon ki egy típust, hogy csak ezen az eszközön némítsa.",
      deviceTypesEmpty: "Egyik típusnál sincsenek bekapcsolva a push-értesítések.",
      inboxTitle: "Beérkezett értesítések",
      inboxLoading: "Értesítések betöltése…",
      inboxEmpty: "Mindent elolvasott.",
      markAllRead: "Összes megjelölése olvasottként",
      clearAll: "Összes törlése",
      clearPrompt: "Törli az összes értesítést?",
      showMore: "Több megjelenítése",
      bellLabel: "Értesítések",
      bellUnread: (count) => `${n(count)} olvasatlan`,
      allNotifications: "Összes értesítés",
      unsubscribeTitle: "E-mail-értesítések",
      unsubscribeAbout: (type) => `E-maileket kap erről: ${type}.`,
      unsubscribeGeneric: "Értesítő e-maileket kap.",
      stopThese: "Leiratkozás ezekről az e-mailekről",
      stopAll: (app) => `Leiratkozás a(z) ${app} összes értesítő e-mailjéről`,
      stoppedThese: "Kész. Ezeket az e-maileket többé nem kapja meg.",
      stoppedAll: (app) => `Kész. A(z) ${app} értesítő e-mailjeit többé nem kapja meg.`,
      accountMail: "A fiókjával kapcsolatos e-maileket továbbra is megkapja.",
      turnBackOn: "A beállításokban bármikor újra bekapcsolhatja őket.",
      stoppedHint: (accountMail, turnBackOn) => `${accountMail} ${turnBackOn}`,
      openSettings: "Beállítások megnyitása",
      invalidLink: "Ez a link már nem működik. Az e-maileket a beállításokban is kikapcsolhatja.",
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    sessions: {
      title: "Munkamenetek",
      description:
        "Be van jelentkezve egy olyan eszközön, amelyet már nem használ, vagy amelyben nem bízik? Jelentkezzen ki mindenhol.",
      signOutEverywhere: "Kijelentkezés mindenhol…",
      signOutEverywherePrompt:
        "Ez minden munkamenetet befejez, ezt is: ezen az eszközön is kijelentkezik, és innen újra be kell jelentkeznie.",
      confirmSignOutEverywhere: "Kijelentkezés mindenhol",
      list: "Ahol be van jelentkezve",
      loading: "Munkamenetek betöltése…",
      empty: "Nincs megjeleníthető munkamenet.",
      current: "Ez az eszköz",
      unknownDevice: "Ismeretlen eszköz",
      lastActive: (when) => `Utoljára aktív: ${when}`,
      ip: (address) => `IP-cím: ${address}`,
      revoke: "Kijelentkeztetés",
      // Starts with `revoke`, the button's visible text, for voice control.
      revokeItem: (device) => `Kijelentkeztetés: ${device}`,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    deleteAccount: {
      title: "Fiók törlése",
      afterDays: (days) => `A fiókját azonnal inaktiváljuk, majd ${n(days)} nap múlva véglegesen töröljük.`,
      operator: "A fiókját azonnal inaktiváljuk, a végleges törlést pedig az üzemeltető végzi el.",
      arm: "Fiók törlése…",
      prompt: "Minden eszközön kijelentkezik, és a fiókja többé nem használható.",
      handOver: (count) => `${n(count)} elem, amelyet mások is látnak, egy adminisztrátorhoz kerül.`,
      confirm: "Fiókom törlése",
      done: "A fiókja inaktiválva. Kijelentkeztetjük.",
      requested:
        "Megkaptuk a fiókja törlésére vonatkozó kérését. A fiók inaktiválva, és minden eszközön kijelentkeztettük.",
      wrongPassword: "A jelszó helytelen.",
      confirmationMismatch: "Ez nem a fiókja címe.",
      lastAdmin: "Ön az utolsó adminisztrátor. Előbb tegyen adminisztrátorrá valaki mást.",
      lastAdminOf: (companies) =>
        `Ön az utolsó adminisztrátor itt: ${companies}. Előbb tegyen ott adminisztrátorrá valaki mást.`,
      householdHasMembers:
        "A háztartásának más tagjai is vannak, ezért a fiók itt nem törölhető. Kérjük, írjon az üzemeltetőnek.",
      rateLimited,
      failed: "A fiókját nem sikerült törölni. Kérjük, próbálja újra.",
    },
    dataExport: {
      title: "Adatai exportálása",
      description: "Töltse le a fiókja adatainak másolatát JSON-fájlként.",
      download: "Adataim letöltése",
      started: "A letöltés elkezdődött.",
      saveAgain: "Nem indult el? Fájl mentése",
      rateLimited: (seconds) =>
        seconds && seconds > 0
          ? `Az imént exportálta az adatait. Próbálja újra ${wait(seconds)} múlva.`
          : "Az imént exportálta az adatait. Kérjük, próbálja újra egy perc múlva.",
      failed: "Az exportálás sikertelen. Kérjük, próbálja újra.",
    },
    userRoster: {
      name: "Név",
      email: "E-mail",
      role: "Szerepkör",
      state: "Állapot",
      created: "Létrehozva",
      lastLogin: "Utolsó bejelentkezés",
      never: "Soha",
      actions: "Műveletek",
      // The name in brackets, never inflected — as `shareCard.roleOf`.
      actionsFor: (name) => `Műveletek (${name})`,
    },
    roleSelect: {
      label: "Szerepkör",
      rolesLegend: "Szerepkörök",
      roleOf: (name) => `Szerepkör (${name})`,
      lockedLastAdmin: "Az utolsó aktív adminisztrátor megtartja ezt a szerepkört.",
      lockedSelf: "A saját szerepkörét nem módosíthatja.",
      notForLastAdmin: "az utolsó adminisztrátornak nem",
      notForSelf: "a saját fiókjának nem",
      unavailable: (role, reason) => `${role} (${reason})`,
    },
    reviewerScope: {
      languages: "Nyelvek",
      hint: "Jelölje be a nyelveket, amelyeket ez a személy lektorál.",
      none: "Nincs nyelv: mentéskor megszűnik a lektori szerepkör.",
      areas: "Szűkítés",
      legalOnly: "Csak a jogi oldalak",
      legalOnlyHint:
        "Impresszum, adatvédelmi tájékoztató és felhasználási feltételek – inkább jogásznak, mint anyanyelvi lektornak.",
      failed: "A lektori beállítást nem sikerült menteni. Kérjük, próbálja újra.",
    },
    adminAction: {
      confirm: "Megerősítés",
      cancel: "Mégse",
      close: "Bezárás",
      lastAdmin: "Ez az utolsó aktív adminisztrátor. Előbb tegyen adminisztrátorrá valaki mást.",
      self: "Ezt a saját fiókjával nem teheti meg.",
      confirmationMismatch: "A cím nem egyezik ezzel a fiókkal. Ellenőrizze, melyik fióknál jár.",
      otherCompanies:
        "Ez a fiók más cégekhez is tartozik, ezért ezt csak a platform üzemeltetője teheti meg. Ehelyett eltávolíthatja ebből a cégből.",
      removeFromCompany: "Eltávolítás a cégből",
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    adminActionLog: {
      title: "Adminisztrátori műveletek",
      empty: "Még nincs adminisztrátori művelet.",
      loading: "Betöltés…",
      by: (actor) => `Végrehajtotta: ${actor}`,
      bySelf: "A felhasználó maga",
      automatic: "Automatikusan",
      erased: "egy törölt fiók",
      filteredTo: (target) => `Csak: ${target}`,
      showAll: "Az összes művelet megjelenítése",
      filterBy: (target) => `Csak az ezt a fiókot érintő műveletek megjelenítése: ${target}`,
      notSent: "Az e-mail nem ment el",
      reviewerNone: "Lektori szerepkör megszüntetve",
      actions: {
        deactivate: "Inaktiválva",
        reactivate: "Újraaktiválva",
        role: "Szerepkör módosítva",
        password_change_require: "Új jelszó előírva",
        password_change_withdraw: "Jelszócsere-előírás visszavonva",
        two_factor_reset: "Kétlépcsős azonosítás visszaállítva",
        mail_verification: "Megerősítő e-mail elküldve",
        mail_reset: "Jelszó-visszaállító e-mail elküldve",
        reviewer: "Lektori beállítás módosítva",
        invite: "Meghívva",
        invite_resend: "Meghívó újraküldve",
        invite_revoke: "Meghívó visszavonva",
        transfer: "Munka továbbadva",
        deletion_request: "Törlés kérelmezve",
        deletion_cancel: "Törlés visszavonva",
        erase: "Fiók véglegesen törölve",
        plan: "Csomag módosítva",
      },
      // 0.34 (§11.5): whole phrases per noun, each noun with its own suffix ("a
      // csapatból", "a cégből"). `team` is Kurvenschmiede's "csapat"; `company` keeps
      // `actions.membership_remove`'s string.
      renamedFromTo: (from, to) => `${from} → ${to}`,
      groupActions: {
        group: {
          group_create: "Csoport létrehozva",
          group_rename: "Csoport átnevezve",
          group_delete: "Csoport törölve",
          group_deactivate: "Csoport inaktiválva",
          group_reactivate: "Csoport újraaktiválva",
          membership_add: "Hozzáadva a csoporthoz",
          membership_role: "Szerepkör a csoportban módosítva",
          membership_remove: "Eltávolítva a csoportból",
          deleted: "egy törölt csoport",
        },
        team: {
          group_create: "Csapat létrehozva",
          group_rename: "Csapat átnevezve",
          group_delete: "Csapat törölve",
          group_deactivate: "Csapat inaktiválva",
          group_reactivate: "Csapat újraaktiválva",
          membership_add: "Hozzáadva a csapathoz",
          membership_role: "Szerepkör a csapatban módosítva",
          membership_remove: "Eltávolítva a csapatból",
          deleted: "egy törölt csapat",
        },
        company: {
          group_create: "Cég létrehozva",
          group_rename: "Cég átnevezve",
          group_delete: "Cég törölve",
          group_deactivate: "Cég inaktiválva",
          group_reactivate: "Cég újraaktiválva",
          membership_add: "Hozzáadva a céghez",
          membership_role: "Szerepkör a cégben módosítva",
          membership_remove: "Eltávolítva a cégből",
          deleted: "egy törölt cég",
        },
        budget: {
          group_create: "Költségvetés létrehozva",
          group_rename: "Költségvetés átnevezve",
          group_delete: "Költségvetés törölve",
          group_deactivate: "Költségvetés inaktiválva",
          group_reactivate: "Költségvetés újraaktiválva",
          membership_add: "Hozzáadva a költségvetéshez",
          membership_role: "Szerepkör a költségvetésben módosítva",
          membership_remove: "Eltávolítva a költségvetésből",
          deleted: "egy törölt költségvetés",
        },
      },
    },
    transferOwnership: {
      title: (name) => `Munka továbbadása: ${name}`,
      body: "Minden, ami ennek a fióknak a tulajdona, egy lépésben átkerül a kiválasztott fiókhoz.",
      recipient: "Kinek adja",
      choose: "Válasszon egy fiókot…",
      chooseFirst: "Válassza ki, ki kapja meg a munkát",
      confirm: "Továbbadás",
      deactivated: "inaktivált",
      self: "ugyanaz a fiók",
      unavailable: (account, reason) => `${account} (${reason})`,
      noCandidates: "Más fiók nem kaphatja meg.",
    },
    invitations: {
      email: "E-mail-cím",
      invalidEmail: "Adjon meg egy teljes e-mail-címet.",
      role: "Szerepkör",
      scope: "Hatókör",
      scopeNone: "Nincs",
      language: "A meghívó nyelve",
      note: "Megjegyzés",
      invite: "Meghívás",
      listTitle: "Meghívók",
      empty: "Még senkit sem hívtak meg.",
      loading: "Betöltés…",
      status: { open: "Függőben", accepted: "Elfogadva", expired: "Lejárt", revoked: "Visszavonva" },
      sent: (date) => `Elküldve: ${date}`,
      expires: (date) => `Lejár: ${date}`,
      invitedBy: (name) => `Meghívta: ${name}`,
      resend: (email) => `Új hivatkozás küldése ide: ${email}`,
      copyLink: "Meghívóhivatkozás másolása",
      revoke: (email) => `Meghívó visszavonása: ${email}`,
      consoleHint:
        "Ez a szerver nem küld leveleket – a szervernaplóba írja őket. Innen másolja ki az egyes meghívóhivatkozásokat, és adja tovább maga: mindegyik csak egyszer jelenik meg.",
      linkReady: (email) => `Meghívóhivatkozás ehhez a címhez: ${email}. Csak most jelenik meg:`,
      notSent: (email) => `${email} meghívást kapott, de az e-mailt nem sikerült elküldeni. Küldje el újra.`,
      sentAgain: (email) => `${email} már kapott meghívót. Új hivatkozással újra elküldtük.`,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    characterCount: {
      // A noun after a numeral stays singular: "80 karakter".
      count: (used, max) => `${n(used)} / ${n(max)} karakter`,
      remaining: (left) => `Még ${n(left)} karakter írható`,
      limitReached: "Elérte a karakterkorlátot",
    },
    countrySelect: {
      country: "Ország",
      search: "Ország keresése",
      others: "További országok",
    },
    inlineEdit: {
      edit: (label) => `${label} szerkesztése`,
      failed: "A módosítást nem sikerült menteni.",
      empty: "Üres",
    },
    ibanInput: {
      format: "Az IBAN kétbetűs országkóddal és két ellenőrző számjeggyel kezdődik.",
      country: (code) => `„${code}” nem IBAN-országkód.`,
      length: (actual, expected) =>
        `Ebben az országban az IBAN ${n(expected)} karakterből áll, ez ${n(actual)} karakterből.`,
      checksum: "Az ellenőrző számjegyek nem egyeznek – valószínűleg elgépelt egy karaktert.",
      qrRequired: "Ez egy normál IBAN. QR-számlához a bankszámla QR-IBAN-ja kell.",
      qrNotAllowed:
        "Ez egy QR-IBAN, amelyre csak QR-számlás befizetés érkezhet. Adja meg a bankszámla normál IBAN-ját.",
    },
    phoneInput: {
      countryCode: "Országhívó szám",
      other: "Egyéb",
    },
    columnMapper: {
      paste: "Táblázat beillesztése",
      pasteHint:
        "Másolja ki a sorokat egy táblázatkezelőből, és illessze be ide, vagy húzzon ide egy CSV- vagy szövegfájlt.",
      chooseFile: "Fájl kiválasztása",
      readError: (name) => `„${name}”: a fájl nem olvasható`,
      headerRow: "Az első sor az oszlopok nevét tartalmazza",
      // No plural after a numeral (convention 2).
      summary: (columns, rows) => `${n(columns)} oszlop, ${n(rows)} sor`,
      separatorSemicolon: "pontosvesszővel elválasztva",
      separatorComma: "vesszővel elválasztva",
      separatorTab: "tabulátorral elválasztva",
      separatorSpace: "szóközzel elválasztva",
      // The examples stay as written: they show the convention, not the reader's locale.
      decimalComma: "tizedesvessző (1,5)",
      decimalPoint: "tizedespont (1.5)",
      unreadCount: (count) => `${n(count)} sor nem olvasható`,
      unreadLine: (line) => `A(z) ${line}. sor nem olvasható`,
      unreadMore: (count) => `…és még ${n(count)}`,
      noRows: "A szöveg egyetlen sora sem olvasható a táblázat soraként.",
      table: "Oszlopok és szerepük",
      columnN: (column) => `${column}. oszlop`,
      // The name after a colon, so no article or case ending has to agree with it.
      roleOf: (column) => `Mit tartalmaz ez az oszlop: „${column}”?`,
      ignore: "Kihagyás",
      requiredRole: (role) => `${role} (kötelező)`,
      requiredRoleShort: (role) => `${role} *`,
      // "(összesen N)", as `dataTable.pageChanged`: both numerals stay bare (convention 3).
      previewOf: (shown, total) => `Az első ${n(shown)} sor (összesen ${n(total)})`,
      // `roles` arrives joined with "vagy" ("Tartozik vagy Követel").
      oneOf: (roles) => `${roles} (valamelyik)`,
      missing: (roles) => `Még hiányzik: ${roles}.`,
    },
    translationReview: {
      statusMissing: "Hiányzik",
      statusUnreviewed: "Nincs ellenőrizve",
      statusChanged: "Ellenőrzés óta módosult",
      statusNeedsChange: "Módosítandó",
      statusApproved: "Jóváhagyva",
      statusFilter: "Állapot",
      all: "Mind",
      filterCount: (label, count) => `${label} · ${n(count)}`,
      source: "Szövegek",
      allSources: "Minden szöveg",
      namespace: "Terület",
      allNamespaces: "Minden terület",
      search: "Keresés kulcsokban és szövegekben",
      placeholdersOnly: (count) => `Csak a helyőrző-problémák (${n(count)})`,
      placeholderChip: "Helyőrzők",
      key: "Kulcs",
      statusColumn: "Állapot",
      empty: "Egy szöveg sem felel meg ezeknek a szűrőknek.",
      missingText: "Ezen a nyelven hiányzik",
      progress: (approved, total) => `${n(approved)} / ${n(total)} jóváhagyva`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      locales: "Nyelvek",
      approve: "Jóváhagyás",
      flag: "Módosítandó",
      suggest: "Fordítás javaslata",
      flagRow: "Módosításra jelölés…",
      suggestRow: "Fordítás hozzáadása…",
      reset: "Megjelölés ellenőrizetlenként",
      cancel: "Mégse",
      approveSelected: "Kijelöltek jóváhagyása",
      resetSelected: "Kijelöltek megjelölése ellenőrizetlenként",
      selectShown: "Az összes megjelenített kijelölése",
      changedSince: "Ez a szöveg az ellenőrzés után megváltozott. Kérjük, olvassa el újra.",
      reviewedWording: "Megfogalmazás az ellenőrzéskor",
      reviewedReference: "Referencia az ellenőrzéskor",
      placeholderMismatch: (reference, text) =>
        `A helyőrzők eltérnek a referenciától – referencia: ${reference}; ez a szöveg: ${text}. Ezekbe az alkalmazás értékeket illeszt be, ezért pontosan így kell maradniuk.`,
      // The name after a colon, never inflected — as `shareCard.removeConfirm`.
      lastApproved: (name, date) => `Jóváhagyta: ${name}, ${date}`,
      lastFlagged: (name, date) => `Módosításra jelölte: ${name}, ${date}`,
      erasedReviewer: "egy törölt fiók",
      suggestion: "Jobb megfogalmazás",
      translation: "Fordítás",
      note: "Megjegyzés (nem kötelező)",
      notePlaceholder: "Mi a hiba, vagy mire kell figyelni",
      readOnly: "Ezt a nyelvet olvashatja, de nem ellenőrizheti.",
      scope: (areas) => `Az Ön ellenőrzése a következőkre korlátozódik: ${areas}.`,
      exportCorrections: (count) => `Javítások exportálása (${n(count)})`,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
      // No plural after a numeral (convention 2).
      approvedToast: (count) => (count === 1 ? "Szöveg jóváhagyva" : `${n(count)} szöveg jóváhagyva`),
      clearedToast: (count) =>
        count === 1 ? "Szöveg ellenőrizetlenként megjelölve" : `${n(count)} szöveg ellenőrizetlenként megjelölve`,
      groupCount: (unreviewed, total) => `${n(unreviewed)} ellenőrizetlen / ${n(total)}`,
      approveGroup: (count) => `Ellenőrizetlenek jóváhagyása (${n(count)})`,
      // Opens with the quoted name, as `filePicker`'s refusals: no case ending ("-ban/-ben")
      // has to agree with it. "a(z)" before the count, as `filePicker.rejectedPick`.
      confirmGroup: (count, group) =>
        count === 1
          ? `„${group}”: jóváhagyja az ellenőrizetlen szöveget?`
          : `„${group}”: jóváhagyja mind a(z) ${n(count)} ellenőrizetlen szöveget, a képernyőn nem láthatókat is?`,
    },
    // 0.31.0 — docs/settings-harmonization.md §4.3 and docs/landing-demo-harmonization.md
    // §4–§5: the settings shell, the landing page's generic words and the demo. The help
    // lines name things as `accountSettings`, `sessions` and `dataExport` do. "Ön"; the
    // buttons are nouns, as "Fiók létrehozása"; the numeral stays bare before its noun
    // ("3 találat", "50 perc"); every value the app passes in stands after a colon.
    settings: {
      title: "Beállítások",
      search: "Keresés a beállításokban",
      searchPlaceholder: "Keresés a beállításokban…",
      results: "Megfelelő beállítások",
      noMatches: (query) => `Nincs a keresésnek megfelelő beállítás: „${query}”.`,
      // As `commandPalette.clear`.
      clearSearch: "Keresés törlése",
      back: "Vissza a beállításokhoz",
      sections: "Beállításcsoportok",
      matchCount: (count) => `${n(count)} találat`,
      groups: {
        appearance: {
          title: "Megjelenés",
          help: "Nyelv, téma és az alkalmazás megjelenése ezen az eszközön.",
        },
        account: {
          title: "Fiók",
          help: "Az Ön profilja és e-mail-címe.",
        },
        security: {
          title: "Biztonság",
          help: "Hogyan jelentkezik be, és hol van bejelentkezve.",
        },
        notifications: {
          title: "Értesítések",
          help: "Miről, mikor és mely eszközökön kap értesítést.",
        },
        data: {
          title: "Adatok",
          help: "Exportálja a saját adatait, vagy törölje őket a fiókjával együtt.",
        },
      },
    },
    landing: {
      signIn: "Bejelentkezés",
      requestAccess: "Hozzáférés kérése",
      getStarted: "Kezdés",
      tryDemo: "Demó kipróbálása",
      openApp: "Alkalmazás megnyitása",
      continueDemo: "Demó folytatása",
      beta: "Béta",
      // Plain text: a mail's subject and body lines, never HTML. The app's name after a
      // colon, so it needs no case ending ("Hozzáférés a Kastlanhoz").
      accessSubject: (app) => (app ? `Hozzáférési kérelem: ${app}` : "Hozzáférési kérelem"),
      accessName: "Név:",
      accessCompany: "Cég:",
      accessUse: "Mire használná:",
      siteNavLabel: "További oldalak",
    },
    demo: {
      starting: "A demó indítása…",
      rateLimited: (minutes) =>
        minutes
          ? `Túl sok demó indult erről a hálózatról. Próbálja újra ${n(minutes)} perc múlva.`
          : "Túl sok demó indult erről a hálózatról. Próbálja újra később.",
      capacity: "A demó jelenleg megtelt. Kérjük, próbálja újra később.",
      unavailable: "A demó jelenleg nem érhető el.",
      failed: "A demót nem sikerült elindítani. Kérjük, próbálja újra.",
      // As `legal.backHome`.
      backToStart: "Vissza a kezdőlapra",
      hoursLeft: (hours, minutes) => `Demó · még ${n(hours)} óra ${n(minutes)} perc`,
      minutesLeft: (minutes) => `Demó · még ${n(minutes)} perc`,
      badge: "Demó",
      readOnly: "Mintaadatokat lát. Módosításra nincs lehetőség.",
      sandbox: "Amit Ön hoz létre, az a demó végén törlődik.",
      details: "A demó részletei",
      writeLocked: "A demóban ez nem lehetséges.",
      endedTitle: "A demó véget ért",
      endedReadOnly: "A mintaadatokat rendszeresen visszaállítjuk.",
      endedSandbox: "A mintaadatokat rendszeresen visszaállítjuk, a demóban létrehozott saját munkáját pedig töröljük.",
      restart: "Új demó indítása",
    },
    // 0.32.0 — docs/billing-harmonization.md §7, §10 and §12.24: "csomag" is what is bought
    // (Free, Pro), "előfizetés" the standing arrangement and the settings group. The plan's
    // name takes no case ending: it follows a colon or a possessive ("Pro választása").
    billing: {
      group: "Előfizetés",
      plans: "Csomagok",
      interval: "Számlázási időszak",
      yearly: "Éves",
      monthly: "Havi",
      // As `currency.currency`.
      currency: "Pénznem",
      perYear: "évente",
      perMonth: "havonta",
      vatIncluded: "Áfával együtt",
      free: "Ingyenes",
      notOffered: "Ebben a számlázási időszakban nem érhető el",
      // As `progressBar.unlimited`.
      unlimited: "Korlátlan",
      limits: "Korlátok",
      features: "A csomag tartalma",
      current: "Jelenlegi csomag",
      choose: (plan) => `${plan} választása`,
      upgrade: (plan) => `Váltás nagyobb csomagra: ${plan}`,
      downgrade: (plan) => `Váltás erre a csomagra: ${plan}`,
      isCurrent: "Ez az Ön jelenlegi csomagja.",
      pickFirst: "Előbb válasszon egy csomagot.",
      // "Lejárt", as `invitations.status.expired`.
      status: {
        trialing: "Próbaidőszak",
        active: "Aktív",
        past_due: "Fizetés késésben",
        canceled: "Lemondva",
        expired: "Lejárt",
        comped: "Ingyenesen biztosítva",
      },
      // 0.55 (§7, Marcel 2026-11-04): the standing line; `ended` is the first sentence of
      // `planEnded`. The date after a colon takes no case ending, as `cancelConfirmBody`.
      standing: {
        ended: "A csomagja lejárt.",
        pastDue: "A fizetés sikertelen volt, de újrapróbáljuk. A csomagja addig is aktív marad.",
        trialUntil: (date) => `Próbaidőszak vége: ${date}`,
        freeUntil: (date) => `Ingyenes eddig: ${date}`,
        free: "Ingyenes, lejárati dátum nélkül",
        endsOn: (date) => `Ekkor ér véget: ${date}`,
        renewsOn: (date) => `Ekkor újul meg: ${date}`,
      },
      trialEnding: (days) =>
        `A próbaidőszaka ${inDays(days)} ér véget. Utána is mindent megtekinthet, de a módosításokhoz csomagra lesz szüksége.`,
      grantEnding: (days) =>
        `Az ingyenes hozzáférése ${inDays(days)} ér véget. Utána is mindent megtekinthet, de a módosításokhoz csomagra lesz szüksége.`,
      paymentFailed: "A legutóbbi fizetése nem sikerült. A csomagja megtartásához frissítse a fizetési módját.",
      planEnded:
        "A csomagja lejárt. Továbbra is mindent megtekinthet és exportálhat; ha ismét módosítani szeretne, válasszon csomagot.",
      // Never why: the owner's payment status is the owner's personal data (§12.6).
      guestReadOnly: (item) =>
        item
          ? `„${item}” egyelőre csak olvasható; a tulajdonosa feloldhatja ezt a korlátozást.`
          : "Ez egyelőre csak olvasható; a tulajdonosa feloldhatja ezt a korlátozást.",
      processing:
        "A fizetése feldolgozás alatt áll. A csomagja a megerősítés után azonnal elindul; ez az oldal magától frissül.",
      choosePlan: "Csomag választása",
      updatePayment: "Fizetési mód frissítése",
      // 0.42 (§16.7 A): for an admin who isn't the buyer.
      paymentFailedAskBuyer: (buyer) =>
        buyer
          ? `A fizetés sikertelen volt. ${buyer} tudja frissíteni a fizetési módot.`
          : "A fizetés sikertelen volt. Az előfizetést megvásárló adminisztrátor tudja frissíteni a fizetési módot.",
      checkAgain: "Újraellenőrzés",
      lockReason: "A csomagja lejárt. Ha ismét módosítani szeretne, válasszon csomagot.",
      // As `characterCount.limitReached` ("Elérte a karakterkorlátot").
      limitReached: "Elérte a csomag korlátját",
      limitUpgrade: "Továbbiak hozzáadásához válasszon magasabb korlátú csomagot.",
      limitContact: "Továbbiak hozzáadásához kérjen tőlünk magasabb korlátot.",
      askForMore: "Bővítés kérése",
      // Both figures arrive formatted and stay bare, as `characterCount.count` (convention 3).
      usage: (used, limit) => `${used} / ${limit}`,
      contactSubject: (dimension) => `Csomagkorlát: ${dimension}`,
      // The toast's figure line (§14.11) and the plan change's over-limit lines (§14.12);
      // the figures bare, as `usage` (convention 3).
      limitUsageLine: (dimension, used, limit) => `${dimension}: ${used} / ${limit}`,
      manage: "Fizetés és számlák",
      cancel: "Előfizetés lemondása",
      // §14.5: no customer at the provider yet, so no portal to open.
      notAtProvider:
        "Egyelőre nincs mit kezelni. A fizetések és a számlák itt jelennek meg, amint fizetős csomagja lesz.",
      // §14.4: the pay page's lines, built into its bundle — in Hungarian, though Paddle's
      // checkout beside them is English (it has no Hungarian).
      payOpening: "A biztonságos fizetés megnyitása…",
      payNothing: "Itt nincs mit kifizetni. Csomag választásához térjen vissza az alkalmazásba.",
      payFailed: "A fizetést nem sikerült megnyitni. Kérjük, lépjen vissza, és próbálja újra egy kis idő múlva.",
      payBack: "A fizetés bezárult. Visszaléphet, vagy a megnyitásához töltse újra ezt az oldalt.",
      payDone: "A fizetés sikerült. Bezárhatja ezt az oldalt.",
      // 0.39 (§15.2.10): PlanSwitchConfirm.
      switchTitle: "Csomag módosítása",
      switchFromTo: (from, to) => `${from} helyett ${to}`,
      switchChargedNow: "Most terhelt összeg",
      switchCredited: "A következő terhelésekből levonva",
      switchNextCharge: (date) => `Következő terhelés: ${date}`,
      switchConfirm: "Csomag módosítása",
      // 0.42 (§16): the portal for the buyer only, the in-app cancel, the grant warning.
      buyerHolds: (buyer) =>
        buyer
          ? `A fizetési módot és a számlákat ${buyer} kezeli, aki az előfizetést megvásárolta.`
          : "A fizetési módot és a számlákat az előfizetést megvásárló adminisztrátor kezeli.",
      cancelConfirmTitle: "Előfizetés lemondása",
      cancelConfirmBody: (date) => `Az előfizetése ekkor ér véget: ${date}. Addig minden a megszokott módon működik.`,
      cancelConfirmAction: "Lemondás most",
      keepSubscription: "Előfizetés megtartása",
      portalOpensNewTab: (provider, app) =>
        `A fizetés és a számlák új lapon nyílnak meg a(z) ${provider} oldalán; ${app ? `a(z) ${app} itt nyitva marad` : "ez az oldal nyitva marad"}.`,
      grantWarningTitle: "Az ingyenes hozzáférése továbbra is él",
      grantWarningBody:
        "Az ingyenes hozzáférésének nincs lejárati dátuma. Amíg tart, a vásárlás nem változtatja meg a csomagját: olyan csomagért fizetne, amely nem érvényes.",
      grantWarningAction: "Mégis megvásárolom",
      // No plural after a numeral (convention 2).
      waitingChanges: (count) => `${n(count)} módosítás csomagra vár`,
      // "Elvetés", as `wizard.cancelConfirmLabel`.
      discardWaiting: "Várakozó módosítások elvetése",
      notConfigured: "A fizetés még nincs beállítva. Kérjük, próbálja újra később.",
      disabled: "Az előfizetés itt nem érhető el.",
      // §14.2: server-kit 0.7's refusals. "Fizetés és számlák", as `manage`.
      providerUnavailable: "A fizetési szolgáltató jelenleg nem érhető el. Kérjük, próbálja újra egy kis idő múlva.",
      alreadySubscribed: "Már van előfizetése. A csomagot fent módosíthatja.",
      planNotSold:
        "Ez a csomag ehhez a számlázási időszakhoz vagy pénznemhez nem érhető el. Kérjük, válasszon másikat.",
      // 0.39 (§15.2.10): the plan switch's refusals.
      notSubscribed: "Nincs futó előfizetés, amelyet módosítani lehetne. Előfizetéshez válasszon egy csomagot.",
      planUnchanged: "Ez már az Ön csomagja. Válasszon másik csomagot vagy számlázási időszakot.",
    },
    // 0.33.0 — docs/billing-harmonization.md §14.12: the operator's plan parts, "csomag"
    // as in `billing`. A plan's name takes no case ending: it follows a colon or an arrow.
    planChange: {
      column: "Csomag",
      title: "Csomag módosítása",
      confirm: "Csomag módosítása",
      plan: "Csomag",
      current: (plan) => `Jelenlegi csomag: ${plan}`,
      keepsItems: "A kisebb csomag csak újak létrehozását tiltja; semmi sem törlődik.",
      until: "Ingyenes eddig",
      untilHint: "Hagyja üresen, ha nincs vége. A futó béta megtartja a saját lejáratát.",
      needsChange: "Válasszon másik csomagot vagy egy záró dátumot.",
      changed: (from, to) => `Csomag módosítva: ${from} → ${to}.`,
      set: (to) => `Beállított csomag: ${to}.`,
      keptBeta: "A béta megtartja a lejáratát; csak a csomag változott.",
      untilDone: (date) => `Ingyenes eddig: ${date}.`,
      overLimit: "Az új csomag korlátja felett: semmi sem törlődik, de újak nem hozhatók létre.",
      // The figures bare, as `billing.usage` (convention 3), and the app's word after
      // them, as `dataTable.filterResults` ("1 / 5 költségvetés"): since 0.33.1 it is the
      // word as it reads after a number, which stays singular here (convention 2).
      usageOf: (used, limit, dimension) => `${used} / ${limit} ${dimension}`,
    },
    // 0.32.0 — docs/text-size-harmonization.md §6: the text-size and contrast settings in
    // the "Megjelenés" group.
    appearance: {
      textSize: "Szövegméret",
      textSizeHelp: "Nagyobb betűk, és olyan elrendezés, amely helyet ad nekik.",
      textSizes: { normal: "Normál", large: "Nagy", xlarge: "Nagyon nagy" },
      contrast: "Kontraszt",
      contrastHelp:
        "A fokozott kontraszt sötétebbé teszi a halvány szövegeket és vonalakat, a fókuszkereteket pedig vastagabbá. A „Rendszer” ennek az eszköznek a beállítását követi.",
      contrastModes: { system: "Rendszer", standard: "Normál", more: "Fokozott" },
      saveFailed: "Nem sikerült menteni a fiókjába. Ezen az eszközön ettől még érvényes.",
      // 0.46: DateFormatSetting (keksdose's words where it has them).
      dateFormat: "Dátumformátum",
      dateFormatHelp:
        "Hogyan jelennek meg a dátumok az egész alkalmazásban. Független a felület nyelvétől, így az alkalmazást olvashatja angolul, a dátumokat mégis német formában láthatja.",
      dateFormatAuto: "A nyelvet követi",
      // 0.46: AccountMenuTextSize (keksdose live #426).
      textSmaller: "Kisebb szöveg",
      textLarger: "Nagyobb szöveg",
    },
    // 0.36.0 — docs/settings-harmonization.md §11.3: resetting this device's settings, the
    // last card of "Megjelenés". "Ön", as the rest of the catalogue.
    deviceReset: {
      title: "Az eszköz visszaállítása",
      description:
        "Visszaállítja az alapértékekre ennek az eszköznek a megjelenését, és azt, ahogyan a táblázatai és panelei maradtak. Fiókját, adatait és bejelentkezését ez nem érinti.",
      action: "Az eszköz beállításainak visszaállítása",
      confirmTitle: "Visszaállítja ennek az eszköznek a beállításait?",
      confirmBody:
        "A téma, a színek, a szövegméret, a kontraszt és a nyelv itt visszaáll az alapértékre, a táblázatok és a panelek pedig úgy nyílnak meg, mint először. Ha a fiókjában van beállított nyelv, szövegméret vagy kontraszt, ez az eszköz ismét azt követi. Fiókja és többi eszköze változatlan marad.",
      confirmAction: "Visszaállítás",
      done: "Az eszköz beállításai visszaálltak az alapértékekre.",
      keywords: "visszaállítás alapértelmezett alapérték eszköz helyreállítás megjelenés táblázatok elrendezés",
    },
    // 0.71 — FeatureLevelSetting.
    featureLevel: {
      title: "Funkciók köre",
      description: "Mennyit mutat az alkalmazás. Ami már az Ön adatait tartalmazza, látható marad.",
      level: "Szint",
      areas: "Területek",
      areasHint: "Egy terület minden szinten látszik; a szint dönti el, mennyi belőle.",
      saveFailed: "A választását nem sikerült menteni. Kérjük, próbálja újra.",
      keywords: "egyszerű bővített funkciók szint területek",
    },
    // 0.71 — OnboardingChecklist (keksdose's setup checklist).
    onboarding: {
      title: "Első lépések",
      progress: (done, total) => `${n(done)}/${n(total)} kész`,
      start: "Kezdés",
      doneStep: "kész",
      openStep: "teendő",
      dismiss: "Elrejtés",
    },
    // 0.61 — SwipeSetting (keksdose's Settings → Interaction). Not reviewed by a native
    // speaker yet.
    swipeSetting: {
      title: "Csúsztatási mozdulatok",
      description: "Hogyan reagálnak a listák sorai a vízszintes húzásra – érintéssel vagy az egérrel húzva.",
      surfacePicker: "Melyik lista",
      surfaces: { feedback: "Visszajelzések", translationReview: "Fordítások" },
      right: "Csúsztatás jobbra",
      left: "Csúsztatás balra",
      primary: "Rövid csúsztatás",
      secondary: "Hosszú csúsztatás",
      none: "— nincs —",
      nextStatus: "Következő állapot",
      help: "Egy rövid húzás az első műveletet hajtja végre, egy hosszabb a másodikat. Ha egy sor egy műveletet nem tud végrehajtani, az kimarad, és a következő lép a helyére.",
      saveDefault: "Beállítás saját alapértékként",
      reset: "Visszaállítás alapértékekre",
      resetMine: "Vissza a saját alapértékeimhez",
      defaultSaved: "A visszaállítás mostantól az Ön által mentett alapértékekre áll vissza.",
      resetShipped: "Gyári alapértékek visszaállítása",
      keywords: "csúsztatás húzás mozdulat bal jobb rövid hosszú sorok listák",
    },
    rowActions: {
      actions: "Műveletek",
      actionsFor: (name) => `${name} – műveletek`,
      confirmTitle: (action, name) => (name ? `${action}: „${name}”?` : `${action}?`),
      confirmBody: "Ez nem vonható vissza.",
    },
    appShellMore: {
      more: "Továbbiak",
      moreTitle: "További oldalak",
      overview: "Áttekintés",
    },
    // 0.42.0 — docs/admin-harmonization.md §3.1: the admin area's shared words. "Ön", as
    // the rest of the catalogue.
    mailTestCard: {
      title: "Tesztlevél",
      description: "Egy levelet küld a saját címére, azon a csatornán, amelyen ez a telepítés minden levelét küldi.",
      transport: (backend) => `Küldés módja: ${backend}`,
      action: "Tesztlevél küldése magamnak",
      sent: (address) => `Elküldve ide: ${address}. Nézze meg a beérkező leveleket.`,
      console: "A konzolos küldés csak naplózza a leveleket; semmi sem lett elküldve.",
      failed: "A küldés nem sikerült. A szolgáltató válasza a szervernaplóban található.",
      rateLimited,
      keywords: "tesztlevél teszt e-mail levél küldés smtp resend konzol kézbesítés",
    },
    adminArea: {
      title: "Adminisztráció",
      waiting: (count) => `${n(count)} várakozik`,
      waitingLabel: (label, count) => `${label}, ${n(count)} várakozik`,
      forbiddenTitle: "Csak adminisztrátoroknak",
      forbiddenBody: (appName) =>
        `Itt kezelik az adminisztrátorok a(z) ${appName} alkalmazást. Az Ön fiókja nem nyithatja meg ezt az oldalt.`,
      forbiddenHome: "Ugrás a kezdőlapra",
      forbiddenReviewer: "Fordítások ellenőrzése",
      sections: {
        overview: { title: "Áttekintés", help: "Ami most várakozik, egy pillantásra." },
        users: { title: "Felhasználók", help: "Kinek van fiókja, és ki mit tehet." },
        invitations: {
          title: "Meghívások",
          help: "Hívjon meg embereket e-mailben a saját nyelvükön; küldje újra vagy vonja vissza a még nyitott meghívókat.",
        },
        billing: { title: "Számlázás", help: "A csomag, a fizetés és a számlák." },
        activity: { title: "Tevékenység", help: "Mit tettek az adminisztrátorok, a legújabb elöl." },
      },
      tiles: {
        feedbackWaiting: "Osztályozásra vár",
        deletionRequests: "Törlési kérelmek",
        invitationsPending: "Függő meghívások",
        users: "Felhasználók",
        usersNew: (count) => `${n(count)} új az elmúlt 7 napban`,
        awaitingVerdict: "Ítéletre vár",
        awaitingVerdictHint: "Megválaszolva, az Ön vagy a bejelentő megerősítésére vár",
        releasedForWork: "Munkára kész",
        releasedForWorkHint: "Kész, átdolgozás kérve vagy folyamatban",
      },
      overviewError: "Az áttekintést nem sikerült betölteni.",
      retry: "Próbálja újra",
      tools: "Eszközök",
    },
    // 0.42.0 — docs/top-bar-harmonization.md §3.1: the top bar's shared parts; "csomag" as
    // `billing`, the formal register as the rest of the catalogue.
    topBarParts: {
      tours: {
        menu: "Bemutatók",
        newDot: "Új bemutatók",
        thisPage: "Ezen az oldalon",
        newTours: "Új bemutatók",
        allTours: "Összes bemutató…",
        badgeNew: "Új",
        completed: "Elvégezve",
        badgeUpdated: "Frissítve",
        updatedDot: "Frissített bemutatók",
        newAndUpdated: "Új és frissített",
      },
      sync: {
        blocked: (count) => `${n(count)} módosítás nem küldhető el erről az eszközről`,
        offline: "Offline – a módosítások ezen az eszközön maradnak, és az újracsatlakozáskor szinkronizálódnak",
        refused: "A szerver elutasította a legutóbbi szinkronizálást",
        syncing: "Szinkronizálás…",
        pending: (count) => `${n(count)} módosítás szinkronizálásra vár`,
        syncedAt: (time) => `Szinkronizálva: ${time}`,
        idle: "Naprakész",
        syncHint: "Koppintson a szinkronizáláshoz",
        offlineHint: "offline nincs mit szinkronizálni",
        withHint: (state, hint) => `${state} – ${hint}`,
        scoped: (scope, state) => `${scope}: ${state}`,
        offlineShort: "Offline",
        syncingShort: "Szinkronizálás…",
        waitingShort: (count) => `${n(count)} várakozik`,
        refusedShort: "Nincs szinkronizálva",
        offlineUnsaved: "Offline – a módosítások az újracsatlakozásig nem menthetők",
        saving: "Mentés…",
        waitingForTab: "Várakozás, amíg egy másik lap befejezi a szinkronizálást",
        waitingForTabShort: "Másik lapra vár",
      },
      dev: {
        menu: "Fejlesztői eszközök",
        overridesOn: "Felülbírálások bekapcsolva",
        roleHeading: "Dev · szerepkör",
        plan: (value) => `Csomag: ${value}`,
        planHeading: "Dev · csomag",
        backTo: (role) => `Vissza: ${role}`,
        billingOff: "A számlázás helyben ki van kapcsolva: a csomagok semmin nem változtatnak",
      },
    },
    // 0.66: TopBarNav — the page links' landmark (no word for "navigation": a screen
    // reader adds the role) and the menu button they fold into.
    topBarNav: {
      navigation: "Oldalak",
      menu: "Menü",
    },
    // 0.45.0 — docs/local-first-harmonization.md §1.6 (`@eifi1/ui-kit/offline`): keksdose's
    // reviewed words (nav.logout_queued_*, pwa.*) where it has the language.
    signOutPending: {
      title: "Néhány módosítás még nincs elmentve a szerveren",
      lost: (count) =>
        `${n(count)} módosítás még szinkronizálásra vár. Kijelentkezéskor törlődik az eszközön lévő másolat, pedig ez az egyetlen.`,
      kept: (count) =>
        `${n(count)} módosítás még szinkronizálásra vár. Ezen az eszközön megmarad az Ön számára, és a következő itteni bejelentkezésekor szinkronizálódik.`,
      syncNow: "Szinkronizálás most",
      signOutAnyway: "Kijelentkezés mindenképp",
      discardWaiting: "Várakozó módosítások elvetése",
      cancel: "Mégse",
    },
    pwaUpdate: {
      updateAvailable: "Új verzió érhető el.",
      reload: "Újratöltés",
    },
    sharedComputer: {
      label: "Ez egy közös használatú számítógép",
      hint: "Az adatairól nem marad másolat ezen az eszközön. Az oldalak így csak kapcsolattal nyílnak meg.",
      idleWarning: "Egy ideje nem történt itt semmi. Egy perc múlva kijelentkezik.",
      staySignedIn: "Bejelentkezve maradok",
    },
    // 0.55 — docs/top-bar-harmonization.md §2.6.1: keksdose's words (sync.held_*,
    // sync.discard_held_*, sync.switch_back_held) without its budgets. A count takes the
    // singular noun, so one sentence serves every count; "a(z)" as `translationReview`.
    heldChanges: {
      message: (count) =>
        `${n(count)} módosítás innen nem küldhető el. Ezen az eszközön marad, amíg el nem lehet küldeni, vagy amíg el nem veti.`,
      switchBack: "Visszaváltás",
      discard: "Elvetés…",
      confirmTitle: (count) => `Elveti a(z) ${n(count)} módosítást, amely innen nem küldhető el?`,
      confirmBody: () => "Nem lehet visszaállítani. Ezután ez az eszköz a szerveren lévő adatokkal szinkronizálódik.",
      confirmAction: "Elvetés",
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    // 0.55 (keksdose dev #638): the "suggested from" caption under a field — the kit's
    // default when the app names no source, and the button that takes the value back out.
    // The field after a colon, as `common.aboutField`: no suffix has to agree with it.
    fieldSuggestion: {
      suggested: "Javasolt",
      clear: "Törlés",
      clearName: (field) => (field ? `Javaslat törlése: ${field}` : "Javaslat törlése"),
    },
    // 0.55: keksdose's headings (changelog.section_*), translated; it ships no Hungarian.
    releaseNotes: {
      version: (version) => `v${version}`,
      sections: {
        breaking: "Nem kompatibilis változások",
        added: "Újdonságok",
        changed: "Változások",
        fixed: "Javítások",
        deprecated: "Elavult",
        removed: "Eltávolítva",
        security: "Biztonság",
        reverted: "Visszavonva",
      },
    },
    // 0.57 (keksdose SL-10): a quantity's words — "db" (darab), the usual abbreviation
    // for pieces (g, kg, ml, cl, dl and l are SI symbols in every language), the unit
    // select's name, and the suggestion's lead and button. The field and the quantity
    // after a colon, as `fieldSuggestion.clearName`: no suffix has to agree with them.
    quantity: {
      pcs: "db",
      unit: (field) => (field ? `Mértékegység: ${field}` : "Mértékegység"),
      suggested: "Javasolt",
      takeSuggestion: (quantity) => `Átvétel: ${quantity}`,
    },
    // 0.58 (keksdose SL-10): a row moved by hand — the two actions, why one is not
    // available at an end, and the move as a screen reader hears it: the place as an
    // ordinal and the total after it, as `dataTable.pageChanged` ("3. oldal (összesen 7)"),
    // so no a/az has to agree with a number.
    reorder: {
      moveUp: "Mozgatás felfelé",
      moveDown: "Mozgatás lefelé",
      atTop: "Már a legfelső helyen van",
      atBottom: "Már a legalsó helyen van",
      moved: (position, total) => `Áthelyezve: ${n(position)}. hely (összesen ${n(total)})`,
    },
    // 0.63 (auth §12.9, server-kit 0.29): describeAccountFailure — every coded refusal of the
    // account routes; the older codes in the words the kit's forms already use for them.
    accountFailure: {
      codes: {
        invalid_credentials: "Az e-mail-cím vagy a jelszó helytelen.",
        registration_closed:
          "Új fiókot csak meghívással lehet létrehozni. Kérje meg az üzemeltetőt, hogy küldjön meghívót az e-mail-címére.",
        email_taken: "Ezzel az e-mail-címmel már létezik fiók.",
        invitation_invalid: "Ez a meghívóhivatkozás érvénytelen.",
        invitation_expired: "Ez a meghívó lejárt. Kérjen újat.",
        token_invalid: "Ez a hivatkozás érvénytelen vagy lejárt.",
        token_expired: "Ez a hivatkozás lejárt. Kérjen újat.",
        account_inactive: "Ez a fiók inaktív.",
        session_ended: "A munkamenete véget ért. Kérjük, jelentkezzen be újra.",
        not_signed_in: "Nincs bejelentkezve. Kérjük, jelentkezzen be.",
        admin_required: "Ezt csak adminisztrátor teheti meg.",
        password_unchanged: "Az új jelszó megegyezik a jelenlegivel. Válasszon másikat.",
        password_change_not_required: "Ennek a fióknak már nincs szüksége új jelszóra. Kérjük, jelentkezzen be.",
        email_unchanged: "Már ez az Ön címe.",
        email_change_not_pending: "Nincs függőben lévő címváltoztatás.",
        mail_not_sent: "Az e-mailt nem sikerült elküldeni. Kérjük, próbálja újra később.",
        passkey_refused: "A bejelentkezés hozzáférési kulccsal sikertelen.",
        passkey_registration_refused: "A hozzáférési kulcsot nem sikerült hozzáadni. Kérjük, próbálja újra.",
        passkey_not_found: "Ez a hozzáférési kulcs már nem létezik.",
        session_not_found: "Ez a munkamenet már véget ért.",
        invitation_not_found: "Ez a meghívó már nem létezik.",
        invitation_closed: "Ezt a meghívót már elfogadták vagy visszavonták.",
        invitation_scope_invalid: "A meghívóhoz választott lehetőség nem érhető el.",
        last_admin: "Ez az utolsó aktív adminisztrátor. Előbb tegyen adminisztrátorrá valaki mást.",
        self_action: "Ezt a saját fiókjával nem teheti meg.",
        other_companies:
          "Ez a fiók más cégekhez is tartozik, ezért ezt csak a platform üzemeltetője teheti meg. Ehelyett eltávolíthatja ebből a cégből.",
        household_has_members:
          "A háztartásának más tagjai is vannak, ezért a fiók itt nem törölhető. Kérjük, írjon az üzemeltetőnek.",
        confirmation_required: "Kérjük, előbb erősítse meg.",
        confirmation_mismatch: "Ez nem a fiókja címe.",
        password_incorrect: "A jelszó helytelen.",
        demo_refused: "Ez a demóban nem lehetséges.",
        user_not_found: "Ez a fiók már nem létezik.",
        role_not_grantable: "Ez a szerepkör itt nem adható meg.",
        reviewer_is_admin: "Adminisztrátori fióknak nem lehet lektori szerepköre. Először módosítsa a szerepkört.",
        email_already_verified: "Ez a cím már meg van erősítve.",
        deletion_not_requested: "Ehhez a fiókhoz nem kérték a törlést, vagy még aktív.",
        two_factor_invalid:
          "Ez a kód nem helyes, vagy már felhasználták. Adja meg azt a kódot, amelyet a hitelesítő alkalmazása most mutat.",
        two_factor_unavailable:
          "A kétlépcsős bejelentkezés jelenleg nem érhető el ezen a szerveren. A hitelesítő alkalmazása rendben van. Próbálja újra később.",
        two_factor_not_pending: "Nincs kódra váró beállítás. Kezdje újra a beállítást.",
        two_factor_not_enabled: "Ennél a fióknál ki van kapcsolva a kétlépcsős azonosítás. Először állítsa be.",
      },
      offline: "A kiszolgáló nem érhető el. Ellenőrizze a kapcsolatot, és próbálja újra.",
      timeout: "A kiszolgáló túl sokáig nem válaszolt. Kérjük, próbálja újra.",
      server: "Hiba történt a kiszolgálón. Kérjük, próbálja újra később.",
      rateLimited,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    // 0.64 (auth §12.9): AccountUserRosterSection — the roster's actions, the question each
    // asks and what it says once done.
    accountRoster: {
      search: "Fiókok keresése",
      consoleMail:
        "Ez a szerver nem küld e-mailt: mindegyik a naplójába kerül. Egy e-mail-művelet után a hivatkozása itt jelenik meg, hogy továbbadhassa.",
      mailLink: (email) => `A hivatkozás ehhez: ${email}. Továbbadhatja:`,
      onlyDeletions: "Csak azok a fiókok, amelyek a törlésüket kérték.",
      showEverybody: "Mindenki megjelenítése",
      reviews: "Lektorált nyelvek",
      sendVerification: "Megerősítő e-mail újraküldése",
      verificationSent: (email) => `Megerősítő e-mail elküldve ide: ${email}.`,
      sendReset: "Jelszó-visszaállító e-mail küldése",
      resetSent: (email) => `Jelszó-visszaállító e-mail elküldve ide: ${email}.`,
      requirePasswordChange: "Új jelszó előírása",
      requirePasswordChangeTitle: (name) => `Új jelszót ír elő ennek a fióknak: ${name}?`,
      requirePasswordChangeBody:
        "A következő bejelentkezéskor a fióknak először új jelszót kell választania. A fiók minden munkamenete azonnal véget ér.",
      passwordChangeRequired: (email) => `${email}: a következő bejelentkezéskor új jelszót kell választani.`,
      withdrawPasswordChange: "Jelszócsere-előírás visszavonása",
      passwordChangeWithdrawn: (email) => `${email}: már nem kell új jelszót választani.`,
      reviewer: "Fordítások lektorálása",
      reviewerTitle: (name) => `Mit lektorál: ${name}`,
      reviewerSet: (email, languages) => `${email} mostantól ezeket lektorálja: ${languages}.`,
      reviewerRemoved: (email) => `${email} már nem lektorál fordításokat.`,
      changeRole: "Szerepkör módosítása",
      roleTitle: (name, role) => `${name} szerepköre legyen „${role}”?`,
      roleBody: "Hogy mit tehet a fiók, az azonnal, a következő kérésétől megváltozik.",
      roleToAdminBody:
        "Adminisztrátori jogokkal a fiók minden fiókot és az alkalmazás beállításait kezelheti, azonnal, a következő kérésétől.",
      roleFromAdminBody: "A fiók azonnal, a következő kérésétől elveszíti adminisztrátori jogait.",
      // 0.64: an administrator's reset of another account's second factor.
      resetTwoFactor: "Kétlépcsős azonosítás visszaállítása",
      resetTwoFactorTitle: (name) => `Visszaállítja ${name} kétlépcsős azonosítását?`,
      resetTwoFactorBody:
        "A fiók ezután csak jelszóval vagy azonosítókulccsal jelentkezik be, és e-mailt kap erről. Később újra beállíthatja.",
      twoFactorReset: (email) => `${email} kétlépcsős azonosítása visszaállítva.`,
      roleChanged: (email, role) => `${email} szerepköre mostantól „${role}”.`,
      deactivate: "Inaktiválás",
      deactivateTitle: (name) => `Inaktiválja ezt a fiókot: ${name}?`,
      deactivateBody:
        "A fiók mindenhol kijelentkezik, és többé nem tud bejelentkezni. Semmi sem törlődik, és újraaktiválható.",
      deactivated: (email) => `${email} inaktiválva.`,
      reactivate: "Újraaktiválás",
      reactivateTitle: (name) => `Újraaktiválja ezt a fiókot: ${name}?`,
      reactivated: (email) => `${email} újra aktív.`,
      cancelDeletion: "Törlés visszavonása",
      cancelDeletionTitle: (name) => `Megtartja ezt a fiókot: ${name}?`,
      deletionCancelled: (email) => `${email} megmarad, és újra aktív.`,
      erase: "Végleges törlés most",
      eraseTitle: (name) => `Most véglegesen törli ezt a fiókot: ${name}?`,
      eraseBody: "A fiók és minden tartalma véglegesen törlődik. A napló csak a címét őrzi meg.",
      erased: (email) => `${email} véglegesen törölve.`,
    },
    // 0.64 (auth §12.9): AccountTranslationReview — the review page's heading, its empty
    // state and the source filter's words.
    accountTranslations: {
      title: "Fordítások lektorálása",
      description:
        "Olvassa el a szövegeket a saját nyelvén a referencia mellett, és hagyja jóvá őket, vagy jelezze, min kell változtatni. A javítások a fejlesztőhöz kerülnek exportálva; maguk a szövegek itt nem változnak.",
      saved: "Mentve",
      cleared: "Lektorálatlannak jelölve",
      noAccess: "Nincs lektorálandó nyelv",
      noAccessHint: "A lektorálandó nyelveket egy rendszergazda adja meg. Forduljon hozzá, ha itt nyelveket várt.",
      sourceApp: "Az alkalmazás szövegei",
      sourceKit: "Közös komponensek",
    },
    // 0.64 (server-kit 0.32's opt-in teams): AccountTeamsSection and AccountTeamsPage — the
    // admin's list and a member's page, their questions, counts and a team's refusals.
    accountTeams: {
      title: "Csapatok",
      pageHint:
        "A csapatok, amelyeknek Ön tagja. Amit egy csapattal megosztanak, az a csapat minden tagjával meg van osztva, amíg tagjai. A vezetők tagokat vesznek fel és távolítanak el, és meghívhatnak olyat, akinek még nincs fiókja; az adminisztrátorok csapatokat hoznak létre és kinevezik a vezetőket.",
      adminHelp: "Csoportok a megosztáshoz, és akik vezetik őket.",
      adminHint:
        "A csapat valaki, akivel megosztunk, nem valaki, akié valami: egy csapatnak adott jogosultság mindenkihez eljut benne, és távozik azzal, aki távozik. Ön nevezi ki a vezetőket, akik aztán maguk vesznek fel és távolítanak el tagokat.",
      none: "Ön egyetlen csapatnak sem tagja.",
      noneAdmin: "Még nincsenek csapatok.",
      youManage: "Ön vezeti ezt a csapatot.",
      youAreIn: "Ön tag.",
      name: "Csapat neve",
      create: "Csapat létrehozása",
      created: (name) => `Csapat létrehozva: ${name}.`,
      rename: "Átnevezés",
      renameTitle: (name) => `Csapat átnevezése: ${name}`,
      renamed: (name) => `A csapat új neve: ${name}.`,
      delete: "Csapat törlése",
      deleteTitle: (name) => `Törli a csapatot: ${name}?`,
      deleteBody:
        "Minden, amit a csapattal megosztottak, azonnal megszűnik megosztva lenni a tagjaival. A saját munkájuk érintetlen marad.",
      deleteGoes: (list) => `Ami vele együtt megszűnik: ${list}.`,
      deleted: (name) => `A csapat törölve: ${name}.`,
      countMembers: (count) => `${n(count)} tag`,
      countGrants: (count) => `${n(count)} megosztás`,
      countInvitations: (count) => `${n(count)} meghívó`,
      members: "Tagok",
      managers: "Vezetők",
      invitedTitle: "Meghívottak",
      nobody: "Még nincs benne senki.",
      roles: { member: "Tag", manager: "Vezető" },
      roleOf: (name) => `Szerepkör a csapatban: ${name}`,
      roleLabel: "Mint",
      remove: (name) => `Eltávolítás: ${name}`,
      removeShort: "Eltávolítás",
      removeTitle: (name, team) => `Eltávolítja a csapatból (${team}): ${name}?`,
      removeBody:
        "Amit a csapattal megosztottak, az a következő kérésénél megszűnik vele megosztva lenni. A saját munkája érintetlen marad.",
      addEmail: "Hozzáadás e-mail-cím alapján",
      add: "Hozzáadás",
      added: (email, team) => `Mostantól tagja a csapatnak (${team}): ${email}.`,
      removed: (name, team) => `Már nem tagja a csapatnak (${team}): ${name}.`,
      invited: (email, team) => `${email} még nem rendelkezik fiókkal – meghívó van úton ebbe a csapatba: ${team}.`,
      invitedNotSent: (email) =>
        `${email} még nem rendelkezik fiókkal, és a meghívót nem sikerült elküldeni – küldje el újra.`,
      withdraw: (email) => `Meghívó visszavonása: ${email}`,
      withdrawShort: "Visszavonás",
      withdrawTitle: (email) => `Visszavonja ezt a meghívót: ${email}?`,
      withdrawBody: "A hivatkozás többé nem működik. A már vele létrehozott fiók megmarad.",
      codes: {
        team_not_found: "Ez a csapat már nem létezik, vagy Ön már nem vezeti.",
        team_name_taken: (name) => `Már van ${name} nevű csapat.`,
        team_changed: (name) =>
          `A(z) ${name} csapat megváltozott, miután megnyitotta. Most már a változást mutatja; kérjük, próbálja újra.`,
        manager_named_by_admin: "Egy csapat vezetőit csak adminisztrátor nevezheti ki.",
        manager_kept_by_admin: (email) =>
          `A(z) ${email} fiók vezeti ezt a csapatot; ezt csak adminisztrátor módosíthatja.`,
        manager_removed_by_admin: "Egy csapat vezetőjét csak adminisztrátor távolíthatja el.",
      },
    },
    // 0.67: `describeApiFailure` (kit round A, A14). The words it shares with `accountFailure`
    // are that namespace's; the rest is Kurvenschmiede's reviewed `error.status`.
    apiFailure: {
      offline: "A kiszolgáló nem érhető el. Ellenőrizze a kapcsolatot, és próbálja újra.",
      timeout: "A kiszolgáló túl sokáig nem válaszolt. Kérjük, próbálja újra.",
      sessionEnded: "A munkamenete véget ért. Kérjük, jelentkezzen be újra.",
      forbidden: "Ehhez nincs jogosultsága.",
      notFound: "Ez már nem létezik — lehet, hogy valaki törölte.",
      conflict: "Valaki más előbb módosította.",
      tooLarge: "A fájl túl nagy.",
      rateLimited,
      server: "Hiba történt a kiszolgálón. Kérjük, próbálja újra később.",
      rejected: (status) => `A kiszolgáló elutasította a kérést (${status}).`,
      withId: (message, id) => `${message} (hivatkozás: ${id})`,
      andMore: (message, count) => `${message} — és még ${n(count)} probléma`,
      failed: "Ez nem sikerült. Kérjük, próbálja újra.",
    },
    // 0.67: `QueryState` and `CardPending` (kit round A, A17) — the error boundary's and the
    // feedback page's words for the same two cards.
    queryState: {
      offlineTitle: "Nincs internetkapcsolat",
      offlineHint: "Ehhez internetkapcsolat kell. Amint újra online lesz, betöltődik.",
      failed: "Nem sikerült betölteni.",
      retry: "Újrapróbálás",
    },
    // 0.68: `useLeaveGuard` (keksdose's unsaved-changes guard, kit round B) — the question
    // before a Back throws edits away.
    leaveGuard: {
      confirm: "Elveti a nem mentett módosításokat?",
    },
    // 0.68: the undo journal (keksdose's, kit round B) — its failure toasts; the buttons are
    // `toast.undo` and `toast.redo`.
    undoJournal: {
      undoFailed: "A visszavonás nem sikerült – semmi sem állt vissza.",
      redoFailed: "Az újra végrehajtás nem sikerült.",
    },
    // 0.68: `WhatsNewDialog` (keksdose's what's-new dialog, kit round B) — its heading, the line
    // under it, the switch and the two buttons.
    whatsNew: {
      title: (version) => `A v${version} újdonságai`,
      since: (version) => `Változások a v${version} óta – ez volt az utolsó verzió ezen az eszközön.`,
      latest: "A legújabb verziók.",
      dontShowAgain: "Ne jelenjen meg a következő frissítések után",
      allReleases: "Összes verzió",
      close: "Bezárás",
    },
    // 0.68: `RunPauseButton` and `RestartButton` (kit round B) — Staunlabor's reviewed
    // `experiments.play.*`; 0.68.1 `start`, the first press of an animation that starts paused.
    playControls: {
      start: "Indítás",
      run: "Tovább",
      pause: "Szünet",
      restart: "Újrakezdés",
    },
    // 0.68: `Equation` (`@eifi1/ui-kit/math`) — Staunlabor's `experiments.equation.symbols`.
    equation: {
      symbols: "Mit jelentenek a jelölések",
    },
    // 0.74: `ProcessSteps`.
    processSteps: {
      states: {
        done: "kész",
        active: "folyamatban",
        warning: "nyitott (probléma)",
        halted: "leállítva",
        skipped: "nem jutott el ide",
        pending: "még hátravan",
      },
      summary: (done, total) => `${n(total)} lépésből ${n(done)} kész`,
      stepState: (step, state) => `${step}: ${state}`,
      separator: ", ",
    },
    // 0.74: `LiveStatus`, a live stream's state.
    liveStatus: {
      live: "Élő",
      connecting: "Kapcsolódás…",
      disconnected: "Nem élő",
    },
    code: {
      region: "Kód",
      highlighted: (from, to) => (from === to ? `Kiemelt sor: ${n(from)}.` : `Kiemelt sorok: ${n(from)}–${n(to)}.`),
      removed: "törölve",
      added: "új",
      summary: (removed, added) => `${n(removed)} sor törölve, ${n(added)} új`,
      noChanges: "Nincs változás: a két változat azonos.",
      showUnchanged: (count) => `${n(count)} változatlan sor megjelenítése`,
    },
  };
}

export const UI_KIT_LABELS_HU: UiKitLabels = uiKitLabelsHu();
