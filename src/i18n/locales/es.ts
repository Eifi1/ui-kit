import { formatFileSize } from "../kit-labels";
import type { UiKitLabels } from "../kit-labels";

/**
 * The kit's words in Spanish: every namespace of {@link UiKitLabels}, for
 * `<UiKitProvider labels={UI_KIT_LABELS_ES}>`.
 *
 * Self-contained on purpose — nothing but the kit's own `formatFileSize` — so it works
 * as a starting point to copy and adjust. Counts and sizes are formatted with
 * `es-ES` digits; {@link uiKitLabelsEs} takes another number locale
 * (e.g. `"de-CH"` for 1’234) without touching the words.
 */
export function uiKitLabelsEs(numberLocale = "es-ES"): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);
  // 0.30.0 — a throttled request (HTTP 429), as `englishRateLimited` in
  // src/auth/auth-errors-labels.ts: no wait → "un momento", under a minute → seconds, else
  // minutes rounded up.
  const wait = (seconds: number) => (seconds < 60 ? `${n(Math.ceil(seconds))} s` : `${n(Math.ceil(seconds / 60))} min`);
  const rateLimited = (seconds?: number) =>
    !seconds || seconds <= 0
      ? "Demasiados intentos. Espere un momento e inténtelo de nuevo."
      : `Demasiados intentos. Inténtelo de nuevo en ${wait(seconds)}.`;
  // 0.32.0 — when a trial or a grant ends, as `inDays` in src/billing/billing-labels.ts:
  // 0 (or less) is today, 1 tomorrow.
  const inDays = (days: number) =>
    days <= 0 ? "hoy" : days === 1 ? "mañana" : `dentro de ${n(days)} ${plural(days, "día", "días")}`;

  return {
    feedbackAttachment: {
      attachmentAdd: "Añadir adjunto",
      attachmentCapture: "Capturar pantalla",
      attachmentPaste:
        "…o pegue una captura de pantalla directamente desde el portapapeles, para mostrar solo un detalle en lugar de toda la página.",
      attachmentRemove: "Quitar adjunto",
      attachmentList: "Adjuntos",
      attachmentScreenshot: "Captura de pantalla",
      attachmentRemoveFile: (name) => `Quitar ${name}`,
      attachmentLimit: (max) =>
        max === 1
          ? `Máximo ${n(max)} adjunto: quítelo para añadir otro.`
          : `Máximo ${n(max)} adjuntos: quite uno para añadir otro.`,
      attachmentUploading: "Subiendo…",
      attachmentUploadFailed: (name) => `No se ha podido subir «${name}»`,
    },
    feedbackDialog: {
      title: "Enviar comentarios",
      category: "Categoría",
      subject: "Asunto",
      body: "¿Qué ha pasado?",
      bodyOptional: "¿Qué ha pasado? (opcional)",
      attachment: "Adjunto",
      submitHint: (apple) => (apple ? "⌘ Intro para enviar" : "Ctrl+Intro para enviar"),
      cancel: "Cancelar",
      save: "Enviar",
      publicNotice: "Otras personas verán el título y el texto (nunca sus capturas ni sus archivos).",
    },
    feedbackThread: {
      thread: "Comentarios",
      empty: "Aún no hay comentarios",
      loading: "Cargando comentarios…",
      you: "Usted",
      staff: "Equipo",
      attachments: "Adjuntos",
    },
    feedbackComposer: {
      field: "Escriba un comentario",
      placeholder: "Escriba un comentario…",
      send: "Enviar",
      sendHint: (modifier) => `${modifier} + Intro para enviar`,
      sendHintEnter: "Intro para enviar, Mayús + Intro para una nueva línea",
    },
    // 0.27.0. "Comentarios" for feedback, as `feedbackDialog`; "corrección" for rework.
    feedbackStatus: {
      OPEN: "Abierto",
      READY: "Listo para implementar",
      REWORK: "Corrección solicitada",
      IN_PROGRESS: "En curso",
      IN_EVALUATION: "En evaluación",
      NEEDS_LIVE_TEST: "Probar en producción",
      POSTPONED: "Pospuesto",
      DONE: "Hecho",
      WONT_DO: "No se hará",
    },
    feedbackCategory: {
      CRASH: "Bloqueo",
      BUG: "Error",
      IDEA: "Idea",
      QUESTION: "Pregunta",
      OTHER: "Otro",
    },
    feedbackToast: {
      submitted: "¡Gracias por sus comentarios!",
      submitFailed: "No se han podido enviar los comentarios",
      attachmentUnsupported: "Solo se admiten imágenes, PDF o archivos de texto",
      attachmentTooLarge: "El archivo supera los 10 MB",
      attachmentTooMany: (count) =>
        count === 1
          ? "Solo cabe 1 adjunto: el resto se ha omitido."
          : `Solo caben ${n(count)} adjuntos: el resto se ha omitido.`,
      captureFailed: "No se ha podido capturar la pantalla",
      updateFailed: "No se ha podido guardar el cambio.",
      statusChanged: (status, title) => `Cambiado a «${status}»: ${title}`,
      statusUndo: "Deshacer",
      statusRestored: (status, title) => `De vuelta a «${status}»: ${title}`,
      commentFailed: "No se ha podido publicar el comentario.",
      voteFailed: "No se ha podido guardar su voto.",
      replyFailed: "No se ha podido enviar la respuesta.",
      legacyReworkAppend: "Esta página está desactualizada. Recárguela y vuelva a intentarlo.",
    },
    feedbackMenu: {
      trigger: "Enviar comentarios",
      myFeedback: "Mis comentarios",
      discussion: "Debate de comentarios",
      inbox: "Comentarios recibidos",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9: the public pages and the two feedback
    // notification types. "Informe" for one report, so it never reads as "comentario".
    feedbackPublic: {
      title: "Debate de comentarios",
      sort: "Ordenar",
      sortNewest: "Más recientes",
      sortVotes: "Más deseados",
      sortUpdated: "Actualizados recientemente",
      search: "Buscar en los títulos",
      columnVotes: "Votos",
      total: (count) => `${n(count)} ${plural(count, "informe", "informes")}`,
      comments: (count) => `${n(count)} ${plural(count, "comentario", "comentarios")}`,
      votes: (count) => `${n(count)} ${plural(count, "voto", "votos")}`,
      anonymous: "Una persona",
      filedBy: (name) => `De ${name}`,
      body: "Descripción",
      conversation: "Respuestas y comentarios",
      loading: "Cargando…",
      empty: "Todavía no hay informes",
      visibleToOthers: "Visible para otras personas",
      visibleHint: "Otras personas ven el título y el texto, nunca sus capturas ni sus archivos.",
      visibleLocked: "Solo mientras el informe siga abierto.",
      page: (page) => `Página ${n(page)}`,
      // 0.61: FeedbackPublicPage's read states and its toast, "informe" as above.
      loadFailed: "No se pudo cargar.",
      offlineHint: "Se necesita conexión. Se cargará en cuanto vuelva a estar en línea.",
      rowUnavailable: (id) =>
        `No se pudo abrir el informe #${id}. Puede que se haya eliminado o que se haya ocultado a otras personas.`,
    },
    feedbackNotificationTypes: {
      answered: "Respuestas a sus informes",
      answeredDescription: "Cuando un informe que usted escribió o comentó recibe una respuesta.",
      comment: "Comentarios en informes que sigue",
      commentDescription: "Cuando alguien comenta un informe que usted escribió o comentó.",
      received: "Nuevos informes y revisiones",
      receivedDescription: "Cuando alguien envía un informe o devuelve uno.",
      adminGroup: "Admin",
    },
    feedbackContext: {
      user: "Usuario",
      attachUrl: "Adjuntar la URL de la página actual",
      diagnostics: "Diagnóstico enviado con el informe",
    },
    feedbackPage: {
      title: "Comentarios recibidos",
      myTitle: "Mis comentarios",
      columnId: "#",
      columnDate: "Fecha",
      columnCategory: "Categoría",
      columnSubject: "Asunto",
      columnUser: "Usuario",
      columnEmail: "Correo electrónico",
      columnUrl: "URL",
      columnStatus: "Estado",
      columnResolved: "Resuelto el",
      openPage: "Abrir página",
      empty: "Ninguno",
      deletedUser: "<usuario eliminado>",
      // An id, not a count: printed as it is, like the "#" column.
      userFallback: (id) => `usuario #${id}`,
      environment: (environment) => String(environment ?? "").toUpperCase(),
      reworkChip: (count) => (count === 1 ? "Corrección" : `Corrección ×${n(count)}`),
      awaitingFilter: "Solo lo que está pendiente de usted",
      phoneActions: "Acciones de comentarios",
      // 0.57 (keksdose dev #663): the inbox's bulk bar. "Informe" as in `feedbackPublic.total`.
      bulkStatus: "Cambiar estado",
      bulkCategory: "Cambiar categoría",
      bulkVisibility: "Visibilidad",
      bulkPublicOn: "Visible para otras personas",
      bulkPublicOff: "No visible para otras personas",
      bulkChanged: (count, value) =>
        `${n(count)} ${plural(count, "informe cambiado", "informes cambiados")} a «${value}»`,
      bulkFailed: (count) =>
        count === 1
          ? "1 informe no se ha podido cambiar y sigue seleccionado."
          : `${n(count)} informes no se han podido cambiar y siguen seleccionados.`,
      bulkRestored: (count) => `${n(count)} ${plural(count, "informe restaurado", "informes restaurados")}`,
      focusIds: (count) => (count === 1 ? "Solo este informe" : `Solo estos ${n(count)} informes`),
      bulkRestoreFailed: (count) =>
        count === 1 ? "1 informe no se ha podido restaurar." : `${n(count)} informes no se han podido restaurar.`,
    },
    feedbackDetail: {
      subject: "Asunto",
      body: "Descripción",
      edit: "Editar",
      editDescription: "Editar descripción",
      save: "Guardar",
      cancel: "Cancelar",
      url: "URL",
      copyUrl: "Copiar URL",
      diagnostics: "Diagnóstico",
      attachment: "Adjunto",
      download: (name) => `Descargar ${name}`,
      downloadFailed: "No se ha podido descargar el adjunto.",
      outcome: "Resultado",
      replies: "Respuestas",
      resolvedAt: (date) => `Resuelto el ${date}`,
      rework: "Corrección",
      reworkTitle: "Devolver para corrección",
      reworkSend: "Solicitar corrección",
      reworkPlaceholder: "¿Qué falta por pulir? Nuevos requisitos o cambios de rumbo.",
      reworkUploadFailed: "No se ha podido subir el archivo. La solicitud de corrección no se ha enviado.",
      status: "Estado",
      note: "Nota",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9.15: the vote, the comment thread, the replies.
    feedbackVote: {
      vote: "Yo también lo quiero",
      own: "Su informe",
    },
    feedbackComments: {
      comments: "Comentarios",
      empty: "Aún no hay comentarios",
      hidden: "Ocultado por un administrador",
      hide: "Ocultar",
      unhide: "Mostrar",
      delete: "Eliminar",
      deleteTitle: "¿Eliminar este comentario?",
      deleteBody: "Se eliminará para todos. No se puede deshacer.",
      field: "Escribir un comentario",
      placeholder: "Escriba un comentario…",
      send: "Comentar",
    },
    feedbackReplies: {
      replies: "Respuestas",
      empty: "Aún no hay respuesta",
      admin: "Admin",
      statusChanged: "Estado cambiado a",
      field: "Escribir una respuesta",
      placeholder: "Escriba una respuesta…",
      reply: "Responder",
      status: "Estado con la respuesta",
      noChange: "Sin cambios",
      nudge: "No se ha avisado a quien lo informó. Añada una respuesta.",
    },
    accountSettings: {
      profile: {
        title: "Perfil",
        email: "Correo electrónico",
        role: "Rol",
        memberSince: "Miembro desde",
        displayName: "Nombre visible",
        save: "Guardar",
        firstName: "Nombre",
        lastName: "Apellidos",
        lastNameOptional: "Apellidos (opcional)", // 0.71: ProfileSetting lastNameRequired={false}.
        nameRequired: "Introduzca el nombre y los apellidos.",
        firstNameRequired: "Introduzca el nombre.", // 0.71: ProfileSetting lastNameRequired={false}.
      },
      password: {
        title: "Cambiar contraseña",
        current: "Contraseña actual",
        next: "Nueva contraseña",
        confirm: "Confirmar nueva contraseña",
        submit: "Cambiar contraseña",
        tooShort: "La nueva contraseña es demasiado corta.",
        mismatch: "Las contraseñas no coinciden.",
        wrongPassword: "La contraseña no es correcta.",
      },
      twoFactor: {
        status: "Verificación en dos pasos",
        enabledText: "Activada",
        disabledText: "Desactivada",
        enable: "Configurar la verificación en dos pasos",
        scanHint: "Escanee este código con su app de autenticación e introduzca el código que muestra.",
        codeLabel: "Código de verificación",
        verify: "Verificar y activar",
        disableSection: "Desactivar la verificación en dos pasos",
        password: "Contraseña actual",
        disable: "Desactivar",
        qrAlt: "Código QR para su app de autenticación",
        secretHint: "¿No puede escanearlo? Introduzca esta clave en la app:",
        copySecret: "Copiar clave",
        // 0.31.0: the card's title; the state ("Activada") stands beside it.
        title: "Verificación en dos pasos",
        // 0.64 (keksdose): a lost authenticator's way back, and the accounts section's words.
        replaceTitle: "¿Ha perdido su autenticador?",
        replaceHint:
          "Introduzca la contraseña de su cuenta para configurar un nuevo autenticador. El actual sigue funcionando hasta que confirme el nuevo código.",
        replace: "Sustituir el autenticador",
        setupReauth:
          "La verificación en dos pasos cambia cómo inicia sesión, por eso configurarla pide primero la contraseña de su cuenta. Después escaneará un código con su app de autenticación.",
        turnedOn: "Verificación en dos pasos activada.",
        turnedOff: "Verificación en dos pasos desactivada.",
        // 0.64: the backup codes, shown once, and how many are left.
        backupTitle: "Códigos de respaldo",
        backupHint:
          "Cada código permite iniciar sesión una vez en lugar del código de la app de autenticación. Guárdelos en un lugar seguro: solo se muestran ahora.",
        backupLeft: (count) => (count === 1 ? "Queda 1 código de respaldo." : `Quedan ${count} códigos de respaldo.`),
        backupRenew: "Crear nuevos códigos de respaldo",
        backupRenewHint: "Los nuevos códigos sustituyen a los anteriores, que dejan de funcionar de inmediato.",
        backupCopy: "Copiar los códigos",
        backupDownload: "Descargar",
        backupDone: "Ya los he guardado",
      },
      passkeys: {
        title: "Llaves de acceso",
        description: "Inicie sesión con su huella, su cara o el PIN del dispositivo en lugar de una contraseña.",
        descriptionAlongside:
          "Inicie sesión con su huella, su cara o el PIN del dispositivo. Su contraseña sigue funcionando.",
        empty: "Aún no hay llaves de acceso",
        loading: "Cargando llaves de acceso…",
        list: "Sus llaves de acceso",
        nameLabel: "Nombre (opcional)",
        namePlaceholder: "p. ej. Portátil, Móvil",
        add: "Añadir llave de acceso",
        adding: "Esperando al dispositivo…",
        rename: "Cambiar nombre",
        renameItem: (name) => `Cambiar nombre de ${name}`,
        renameField: (name) => `Nuevo nombre para ${name}`,
        save: "Guardar",
        cancel: "Cancelar",
        delete: "Eliminar",
        deleteItem: (name) => `Eliminar ${name}`,
        deleteConfirm: (name) => `¿Eliminar «${name}»? Ya no podrá iniciar sesión con ella.`,
        confirmDelete: "Eliminar llave de acceso",
        created: (date) => `Añadida el ${date}`,
        lastUsed: (date) => `Último uso: ${date}`,
        neverUsed: "Nunca usada",
      },
    },
    measuredGrid: {
      view: "Vista de tabla",
      cellsView: "Celdas",
      textView: "Texto",
      addRow: "Añadir fila",
      removeRow: (row) => `Quitar la fila ${row}`,
      clear: "Vaciar tabla",
      pasteHint: "Pegue un bloque de una hoja de cálculo en cualquier celda",
      cell: (column, row) => `${column}, fila ${row}`,
      rowNumber: "Fila",
      rowActions: "Acciones de fila",
      keyboardHint:
        "Las flechas mueven entre celdas. Escriba para reemplazar una celda, F2 para editarla, Escape para deshacer la edición. Intro baja y añade una fila al final.",
      lineError: (line) => `No se pudo leer la línea ${line}`,
      points: (count) => (count === 1 ? "1 punto" : `${n(count)} puntos`),
      problems: (count) => (count === 1 ? "1 celda no es un número" : `${n(count)} celdas no son números`),
    },
    pageContents: { title: "En esta página" },
    common: {
      dismiss: "Cerrar",
      close: "Cerrar",
      clear: "Borrar",
      search: "Buscar",
      done: "Listo",
      cancel: "Cancelar",
      save: "Guardar",
      back: "Atrás",
      next: "Siguiente",
      remove: "Quitar",
      loading: "Cargando…",
      noResults: "Sin resultados",
      fieldValue: (field, value) => `${field}: ${value}`,
      opensInNewTab: "se abre en una pestaña nueva",
      aboutField: (field) => `Acerca de «${field}»`,
      help: "Ayuda",
      showMore: "Más",
      showLess: "Menos",
    },
    dataTable: {
      columns: "Columnas",
      selectAllRows: "Seleccionar todas las filas",
      sortHint: "Haga clic para ordenar · Mayús+clic para añadir un criterio",
      filter: "Filtrar",
      close: "Cerrar",
      selectRow: "Seleccionar fila",
      selectRows: "Seleccionar filas",
      cancelSelection: "Cancelar",
      rowDetails: "Detalles",
      autoSize: "Ajustar ancho de columnas",
      hiddenForWidth: "oculta por falta de espacio",
      loading: "Cargando…",
      filters: "Filtros",
      clearAll: "Borrar todo",
      done: "Listo",
      pageSize: "Filas por página",
      pageSizeAll: "Todas",
      prevPage: "Página anterior",
      nextPage: "Página siguiente",
      clearFilter: "Borrar filtro",
      filterPlaceholder: "Filtrar…",
      selectFilter: "Seleccionar",
      selectAll: "Todos",
      selectNone: "Ninguno",
      dateFrom: "Desde",
      dateTo: "Hasta",
      numberMin: "Mín.",
      numberMax: "Máx.",
      numberAbs: "Valor absoluto",
      presets: {
        today: "Hoy",
        yesterday: "Ayer",
        this_week: "Esta semana",
        last_week: "Semana pasada",
        last_7_days: "Últimos 7 días",
        last_30_days: "Últimos 30 días",
        this_month: "Este mes",
        last_month: "Mes pasado",
        last_3_months: "Últimos 3 meses",
        ytd: "En lo que va de año",
        last_year: "Año pasado",
      },
      table: "Tabla de datos",
      filterResults: (shown, total) => `${n(shown)} de ${n(total)} ${plural(total, "fila", "filas")}`,
      sortedAscending: (column) => `Ordenado por ${column}, ascendente`,
      sortedDescending: (column) => `Ordenado por ${column}, descendente`,
      sortCleared: (column) => `Orden por ${column} eliminado`,
      pageChanged: (page, totalPages) => `Página ${n(page)} de ${n(totalPages)}`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Columnas (${n(visible)}/${n(total)})`,
      filterColumn: (column, active) => (active ? `Filtrar ${column} (activo)` : `Filtrar ${column}`),
      keyFilter: (count) => (count === 1 ? "Solo esta fila" : `Solo estas ${n(count)} filas`),
      empty: "No hay entradas",
      actions: "Acciones",
      edit: "Editar",
      delete: "Eliminar",
      booleanTrue: "Sí",
      booleanFalse: "No",
      booleanUnset: "Sin definir",
      loadMore: "Cargar más",
      allLoaded: "Todas las filas cargadas",
      sortBy: "Ordenar por",
      sortDefault: "Orden predeterminado",
      sortAscending: "Ascendente",
      sortDescending: "Descendente",
    },
    miniCalendar: {
      previousMonth: "Mes anterior",
      nextMonth: "Mes siguiente",
      // Already formatted in the provider's locale ("lunes, 14 de septiembre de 2026").
      day: (date) => date,
      chooseStart: "Elija una fecha de inicio",
      chooseEnd: "Elija una fecha de fin",
      // "Fecha" is feminine; the date follows a label rather than being the subject of
      // a participle it cannot agree with.
      startSelected: (date) => `Fecha de inicio: ${date}. Elija una fecha de fin.`,
      rangeSelected: (from, to) =>
        `Periodo seleccionado: del ${from} al ${to}. Elija una fecha de inicio para empezar de nuevo.`,
    },
    monthPicker: {
      previousYear: "Año anterior",
      nextYear: "Año siguiente",
      panel: "Elegir un mes",
      month: (monthYear) => monthYear,
      previousMonth: "Mes anterior",
      nextMonth: "Mes siguiente",
      today: "Hoy",
      yearPanel: "Elegir un año",
      earlierYears: "Años anteriores",
      laterYears: "Años posteriores",
      thisYear: "Este año",
    },
    calendarHeatmap: {
      grid: "Valores diarios",
      day: (date, value) => `${date}: ${value}`,
      less: "Menos",
      more: "Más",
      truncated: (count) =>
        `Se muestran los días más recientes; ${count === 1 ? "no se muestra 1 día anterior" : `no se muestran ${n(count)} días anteriores`}.`,
    },
    datePicker: {
      apply: "Aplicar",
      cancel: "Cancelar",
      presets: "Rangos rápidos",
      panel: "Elegir una fecha",
      rangePanel: "Elegir un intervalo de fechas",
      clear: "Borrar",
      previousDay: "Día anterior",
      nextDay: "Día siguiente",
      today: "Hoy",
    },
    popover: {
      panel: "Ventana emergente",
    },
    combobox: {
      search: "Buscar",
      noResults: "Sin resultados",
      clear: "Borrar",
      loading: "Cargando…",
      create: (query) => `Crear «${query}»`,
      selectedCount: (count) => `${n(count)} ${plural(count, "seleccionado", "seleccionados")}`,
      loadError: "No se han podido cargar los resultados",
      resultCount: (count) => `${n(count)} ${plural(count, "resultado", "resultados")}`,
      minChars: (count) => `Escriba al menos ${n(count)} ${plural(count, "carácter", "caracteres")}`,
    },
    multiSelect: {
      search: "Buscar",
      selectAll: "Seleccionar todo",
      clear: "Borrar",
      all: "Todos",
      // The bare count, as in English: the trigger has always shown just the number.
      selectedCount: (count) => n(count),
    },
    calculator: {
      open: "Abrir calculadora",
      panel: "Calculadora",
      calculation: "Cálculo",
      backspace: "Retroceso",
      clear: "Borrar",
      equals: "Igual",
      done: "Listo",
      plus: "Más",
      minus: "Menos",
      times: "Por",
      divide: "Entre",
      decimal: "Separador decimal",
    },
    currency: {
      currency: "Moneda",
      search: "Buscar moneda",
    },
    chipInput: {
      added: (value) => `«${value}» añadido`,
      removed: (value) => `«${value}» quitado`,
      remove: "Quitar",
      atLimit: (max) => `Límite de ${n(max)} ${plural(max, "elemento", "elementos")} alcanzado`,
      duplicate: (value) => `«${value}» ya está en la lista`,
    },
    swatchPicker: {
      none: "Sin color",
      mixed: "Mixto: los elementos seleccionados tienen colores distintos",
    },
    iconPicker: {
      none: "Sin icono",
      mixed: "Mixto: los elementos seleccionados tienen iconos distintos",
      search: "Buscar iconos",
      noResults: "Ningún icono coincide",
      resultCount: (count) => `${n(count)} ${plural(count, "icono", "iconos")}`,
    },
    passwordReveal: {
      show: "Mostrar contraseña",
      hide: "Ocultar contraseña",
    },
    dangerConfirm: {
      arm: "Eliminar…",
      confirm: "Eliminar",
      cancel: "Cancelar",
      prompt: "Esta acción no se puede deshacer.",
      password: "Contraseña",
      phrase: (phrase) => `Escriba «${phrase}» para confirmar`,
      acknowledge: "He leído lo que hace esta acción y deseo continuar.",
      needsPhrase: (phrase) => `Escriba «${phrase}» para confirmar`,
      needsAcknowledge: "Marque la casilla para confirmar",
      needsPassword: "Introduzca su contraseña para confirmar",
    },
    tabs: {
      add: "Añadir pestaña",
      remove: (tab) => `Quitar ${tab}`,
      more: "Más pestañas",
      previous: "Pestañas anteriores",
    },
    appShell: {
      collapse: "Contraer barra lateral",
      expand: "Expandir barra lateral",
      toggleGroup: (groupLabel) => `${groupLabel}: páginas`,
      navigation: "Navegación",
      openNavigation: "Abrir la navegación",
      closeNavigation: "Cerrar la navegación",
    },
    topBar: {
      theme: "Cambiar de tema",
      language: "Idioma",
      languageCurrent: (name) => `Elegir idioma, actual: ${name}`,
      role: (value) => `Rol: ${value}`,
    },
    pickerSheet: {
      close: "Cerrar",
      done: "Listo",
    },
    dialogFrame: {
      close: "Cerrar",
    },
    bulkActionBar: {
      selected: (count) => `${n(count)} ${count === 1 ? "seleccionado" : "seleccionados"}`,
      clear: "Borrar selección",
      cleared: "Selección borrada",
    },
    swipeableRow: {
      actions: "Acciones de la fila",
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3,4 MB").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      dropzone: "Carga de archivos",
      browse: "Examinar",
      empty: "Suelte un archivo aquí",
      emptyMultiple: "Suelte archivos aquí",
      hint: (accept) => (accept ? `Aceptados: ${accept}` : "Cualquier tipo de archivo"),
      busy: "Subiendo…",
      rejectedPick: (count) =>
        count === 1 ? "El archivo no se añadió" : `No se añadió ninguno de los ${n(count)} archivos`,
      rejectedType: (name) => `El tipo de archivo de «${name}» no es compatible`,
      rejectedTypeOnly: (accept) => `Solo archivos ${accept}`,
      rejectedSize: (name, maxSize) => `«${name}» supera ${maxSize}`,
      rejectedCount: (name, maxFiles) =>
        `«${name}» no se ha añadido: como máximo ${n(maxFiles)} ${plural(maxFiles, "archivo", "archivos")}`,
      rejectedInvalid: (name) => `«${name}» no se puede usar aquí`,
      rejectedMany: (count) => (count === 1 ? "1 archivo no se ha añadido" : `${n(count)} archivos no se han añadido`),
      selected: (count, firstName) =>
        count === 1 ? `«${firstName}» seleccionado` : `${n(count)} archivos seleccionados`,
      remove: (name) => `Quitar «${name}»`,
      clearAll: "Quitar todos los archivos",
      removed: (name) => `«${name}» quitado`,
      cleared: "Se han quitado todos los archivos",
    },
    camera: {
      takePhoto: "Hacer foto",
      choosePhoto: "Añadir foto",
      title: "Cámara",
      hint: "Encuadre el motivo y pulse el disparador.",
      starting: "Iniciando la cámara…",
      shutter: "Hacer la foto",
      taken: (count) => `${n(count)} ${plural(count, "foto hecha", "fotos hechas")}.`,
      done: (count) => `Usar ${n(count)} ${plural(count, "foto", "fotos")}`,
    },
    // 0.66: AttachButton (es wants a native read, as the draft says).
    attach: {
      trigger: "Adjuntar",
      title: "Añadir archivo adjunto",
      camera: "Cámara",
      photos: "Fotos",
      files: "Archivos",
      screenshot: "Captura de pantalla",
      close: "Cerrar",
      anotherPage: "Otra página",
    },
    wizard: {
      done: "Listo",
      cancel: "Cancelar",
      back: "Atrás",
      next: "Siguiente",
      skip: "Omitir",
      finish: "Finalizar",
      submitting: "Creando…",
      steps: "Pasos",
      step: (current, total) => `Paso ${n(current)} de ${n(total)}`,
      cancelTitle: "¿Descartar este formulario?",
      confirmCancel: "Se perderán los datos introducidos.",
      cancelConfirmLabel: "Descartar",
      cancelDismissLabel: "Seguir editando",
      reviewTitle: "Revisión",
      edit: "Editar",
      missingRequired: "Rellene todos los campos obligatorios.",
      genericError: "Se ha producido un error",
    },
    tour: {
      next: "Siguiente",
      back: "Atrás",
      skip: "Omitir",
      done: "Listo",
      awaitClickHint: "Haga clic en el elemento resaltado para continuar",
      awaitInputHint: "Introduzca un valor en el campo resaltado para continuar", // 0.46: TourStep.awaitInput (keksdose live #436).
      step: (current, total) => `${n(current)} / ${n(total)}`,
      // 0.50: guided form tours (docs/tours-harmonization.md §11).
      leaveEmpty: "Dejar vacío",
      optional: "Opcional",
      gateHint: "Rellene el campo resaltado para continuar",
      gateReady: "Listo. Pulse Siguiente o Intro para continuar.",
      awaitGateHint: "Guarde para continuar",
      awaitGateRefused: "Todavía no se ha guardado. Revise el formulario e inténtelo de nuevo.",
      backToStep: (title) => `Volver a «${title}»`,
    },
    // 0.50: the form's "Guide me" (TourGuideButton, docs/tours-harmonization.md §11).
    tourGuide: {
      label: "Guíeme",
      description: "Le guía por este formulario, campo a campo",
    },
    // 0.43.0 — docs/tours-harmonization.md §3, §8: the tours page.
    tourCatalogue: {
      searchLabel: "Buscar visitas",
      searchPlaceholder: "Buscar visitas…",
      groupLabel: "Tema",
      groupAll: (count) => `Todos los temas (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateLabel: "Filtrar visitas",
      stateAll: (count) => `Todas (${n(count)})`,
      stateTodo: (count) => `Pendientes (${n(count)})`,
      stateDone: (count) => `Completadas (${n(count)})`,
      showing: (shown, total) => `Mostrando ${n(shown)} de ${n(total)} visitas`,
      noMatches: "Ninguna visita coincide",
      noMatchesHint: "Pruebe con otra palabra o borre los filtros.",
      clearFilters: "Borrar filtros",
      badgeNew: "Nuevo",
      badgeUpdated: "Actualizado",
      resetOn: (date, reason) => (reason ? `Restablecida el ${date}: ${reason}` : `Restablecida el ${date}`),
      points: (count) => `+${n(count)} pts`,
      steps: (count) => (count === 1 ? `${n(count)} paso` : `${n(count)} pasos`),
      duration: (minutes) => `Unos ${n(minutes)} min`,
      completedOn: (date) => `Completada el ${date}`,
      completed: "Completada",
      notCompleted: "No completada",
      markUndone: "Marcar como no completada",
      start: "Empezar",
      replay: "Repetir",
    },
    commandPalette: {
      clear: "Borrar búsqueda",
      submit: "Buscar",
      close: "Cerrar",
      placeholder: "Buscar…",
      empty: "Sin resultados",
      loading: "Buscando…",
      dialog: "Búsqueda",
      error: "La búsqueda ha fallado. Inténtelo de nuevo.",
    },
    globalSearch: {
      trigger: "Buscar",
      placeholder: "Buscar o ir a…",
      shortcut: (keys) => `Buscar (${keys})`,
      suggestions: "Pruebe",
      results: "Resultados",
    },
    sparkline: {
      rising: (first, last) => `Sube de ${first} a ${last}`,
      falling: (first, last) => `Baja de ${first} a ${last}`,
      flat: (value) => `Estable en ${value}`,
      single: (value) => `Un único valor: ${value}`,
      noData: "Sin datos",
      named: (name, summary) => `${name}: ${summary}`,
    },
    statTile: {
      increase: (amount) => `Sube ${amount}`,
      decrease: (amount) => `Baja ${amount}`,
      unchanged: "Sin cambios",
      better: (change) => `${change} (favorable)`,
      worse: (change) => `${change} (desfavorable)`,
      noValue: "Sin datos",
      loading: "Cargando…",
    },
    signaturePad: {
      label: "Firma",
      instructions: "Firme en el recuadro con el ratón, el dedo o un lápiz.",
      typedFallbackHint: "Si no puede dibujar, escriba su nombre.",
      empty: "Aún no hay nada dibujado",
      signed: "Firma dibujada",
      undo: "Deshacer el último trazo",
      clear: "Borrar",
      save: "Guardar firma",
      useTyped: "Escribir el nombre",
      useDrawn: "Dibujar la firma",
      typedName: "Nombre completo",
      cleared: "Firma borrada",
      undone: "Último trazo eliminado",
      viewEmpty: "Sin firmar",
      viewDrawn: "Firma manuscrita",
      viewTyped: (name) => `Firmado con el nombre escrito ${name}`,
    },
    passwordStrength: {
      // Agrees with "contraseña" (feminine).
      tooShort: "Demasiado corta",
      weak: "Débil",
      fair: "Aceptable",
      good: "Buena",
      strong: "Fuerte",
      announcement: (level) => `Seguridad de la contraseña: ${level}`,
      // Unformatted, as in the English default.
      ruleLength: (minLength) => `Al menos ${n(minLength)} ${plural(minLength, "carácter", "caracteres")}`,
      ruleCase: "Mayúsculas y minúsculas",
      ruleDigit: "Un número",
      ruleSymbol: "Un símbolo",
      optional: (rule) => `${rule} (opcional)`,
      met: "Cumplido:",
      notMet: "No cumplido:",
      tooLong: (maxBytes) =>
        `Como máximo ${n(maxBytes)} ${plural(maxBytes, "carácter", "caracteres")} (las letras con tilde y los emojis cuentan como más de uno).`,
    },
    seriesChart: {
      resetZoom: "Restablecer zoom",
      zoomBack: "Atrás",
      zoomWindow: "Rango visible",
      zoomWindowRange: (from, to) => `de ${from} a ${to}`,
      zoomHint:
        "Arrastre para ampliar: una selección más o menos cuadrada amplía ambos ejes; una larga y estrecha, solo el suyo. En una pantalla táctil, un dedo lee los valores y dos dedos amplían y desplazan. Para ampliar pellizcando en un panel táctil, o con el ratón manteniendo pulsada la tecla Ctrl y girando la rueda, haga clic primero en el gráfico. «Atrás» deshace un paso de zoom; un doble clic o «Restablecer zoom» muestra de nuevo todo el rango.",
      empty: "Sin datos",
      legend: "Series",
      points: "Valores del gráfico",
      nameFromAxes: (ordinates, abscissa) => (abscissa ? `${ordinates} frente a ${abscissa}` : ordinates),
      stackPart: (total, part) => `${total}, de los cuales ${part}`,
    },
    pieChart: {
      slices: "Sectores del gráfico",
      slice: (label, value, percent) => `${label}: ${value} (${percent})`,
      sliceShare: (label, percent) => `${label}: ${percent}`,
      total: "Total",
      empty: "Sin datos",
      legend: "Categorías",
    },
    treemap: {
      tile: (name, value, share) => `${name}: ${value}${share ? ` (${share})` : ""}`,
      group: (name, value, share) => `${name}, grupo: ${value}${share ? ` (${share})` : ""}`,
      inGroup: (name, group) => `${name}, en ${group}`,
    },
    confirmDialog: {
      confirm: "Confirmar",
      cancel: "Cancelar",
      typed: (text) => `Escriba «${text}» para confirmar`,
    },
    floatingPanel: {
      close: "Cerrar",
      badge: (count) => `${n(count)} ${plural(count, "nuevo", "nuevos")}`,
    },
    copyButton: {
      copy: "Copiar",
      copyNamed: (name) => `Copiar ${name}`,
      copied: "Copiado",
      failed: "No se pudo copiar",
      copiedAnnouncement: "Copiado al portapapeles",
      failedAnnouncement: "No se pudo copiar al portapapeles",
    },
    list: {
      unread: "No leído",
      opensInNewTab: "se abre en una pestaña nueva",
      showAll: (count) => `Mostrar todo (${n(count)})`,
      showFewer: "Mostrar menos",
    },
    breadcrumbs: {
      label: "Ruta de navegación",
      showAll: "Mostrar la ruta completa",
    },
    toast: {
      close: "Cerrar notificación",
      notifications: "Notificaciones",
      undo: "Deshacer",
      redo: "Rehacer",
    },
    form: {
      save: "Guardar",
      cancel: "Cancelar",
      submitShortcut: (apple) => (apple ? "⌘ Intro" : "Ctrl+Intro"),
    },
    descriptionList: {
      empty: "—",
    },
    lineItems: {
      add: "Añadir fila",
      remove: (row) => `Eliminar fila ${row}`,
      confirmRemove: (row) => `¿Eliminar fila ${row}? Pulse de nuevo para confirmar`,
      row: (row) => `Fila ${row}`,
      cell: (column, row) => `${column}, fila ${row}`,
      totals: "Total",
    },
    progressBar: {
      unlimited: "Ilimitado",
      overLimit: (amount) => `${amount} por encima del límite`,
    },
    signedAmount: {
      positive: (amount) => `más ${amount}`,
      negative: (amount) => `menos ${amount}`,
    },
    errorBoundary: {
      title: "Algo salió mal",
      message: "No se pudo mostrar esta parte de la página. Inténtelo de nuevo o recargue la página.",
      retry: "Reintentar",
      details: "Detalles del error",
      reload: "Recargar",
      updateTitle: "Hay una nueva versión disponible",
      updateMessage:
        "Una parte de la aplicación ha cambiado desde que se cargó esta página. Recárguela para obtener la nueva versión.",
      offlineTitle: "Sin conexión",
      offlineMessage: "No se pudo cargar esta página sin conexión. Vuelva a conectarse y recargue la página.",
      copyReport: "Copiar informe de error",
      reported: "El error se ha notificado automáticamente.",
      reportedAs: (reference) => `Notificado con la referencia ${reference}`,
    },
    authedImage: {
      loading: "Cargando imagen…",
      loadError: "No se pudo cargar la imagen",
      failedImage: (alt) => `${alt}: no se pudo cargar la imagen`,
    },
    imageGrid: {
      list: "Imágenes",
      item: (index, count) => `Imagen ${n(index)} de ${n(count)}`,
      actions: (name) => `Acciones para ${name}`,
    },
    lightbox: {
      dialog: "Visor de imágenes",
      close: "Cerrar",
      previous: "Imagen anterior",
      next: "Imagen siguiente",
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `Imagen ${n(index)} de ${n(count)}`,
      download: "Descargar",
      zoom: "Ampliar",
      noPreview: "No hay vista previa disponible para este archivo",
      openInNewTab: "Abrir en una pestaña nueva",
    },
    zoomableImage: {
      viewer: (alt) => (alt ? `Imagen ampliable: ${alt}` : "Imagen ampliable"),
      hint: "Pulse + o − para ampliar o reducir y 0 para ajustar al ancho.",
      controls: "Zoom",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      fit: "Ajustar al ancho",
      level: (percent) => `Zoom ${n(percent)}\u00a0%`,
      fitted: "Ajustada al ancho",
    },
    writeLock: {
      reason: "Puede verlo, pero no modificarlo.",
      offline: "Requiere conexión.",
    },
    accountState: {
      // Agreeing with "cuenta" (feminine): the chip is the state of an account.
      active: "Activa",
      inactive: "Inactiva",
      invited: "Invitación enviada",
      registered: "Registrada",
      unverified: "Sin verificar",
      passwordChange: "Debe cambiar la contraseña",
      deletion: "Eliminación solicitada",
      deletionOn: (date) => `Eliminación el ${date}`,
    },
    shareCard: {
      dialogTitle: "Compartir",
      close: "Cerrar",
      email: "Correo electrónico",
      emailOptional: "Correo electrónico (opcional)",
      // example.com is reserved for examples (RFC 2606); a localised domain is real.
      emailPlaceholder: "nombre@example.com",
      invalidEmail: "Introduzca una dirección de correo completa.",
      role: "Rol",
      roleOf: (name) => `Rol de ${name}`,
      add: "Compartir",
      whoHasAccess: "Quién tiene acceso",
      nobodyYet: "Nadie más tiene acceso todavía.",
      pending: "Pendiente",
      openInvite: "Enlace de invitación abierto",
      copyLink: "Copiar enlace",
      team: "Equipo",
      teamHint: (name) => `Todos los miembros de ${name} tendrán acceso.`,
      remove: "Quitar acceso",
      removeConfirm: (name) => `¿Quitar el acceso a ${name}?`,
      revokePending: "Retirar invitación",
      revokePendingConfirm: (name) => `¿Retirar la invitación para ${name}?`,
      failed: "No ha funcionado. Inténtelo de nuevo.",
      loading: "Cargando…",
    },
    reauthDialog: {
      title: "Confirme que es usted",
      description: "Introduzca su contraseña actual para continuar.",
      password: "Contraseña actual",
      submit: "Continuar",
      cancel: "Cancelar",
    },
    serverWake: {
      slow: "Sigue cargando: está tardando más de lo habitual.",
      waking: (appName) =>
        `El servidor se duerme cuando nadie usa ${appName ?? "la aplicación"}, así que la primera solicitud tras una pausa tiene que volver a arrancarlo. Puede tardar un momento; no se pierde nada y la página se completará sola.`,
    },
    // 0.28.0 — docs/legal-harmonization.md §4.3/§4.4: Kurvenschmiede's reviewed Spanish
    // (formal "usted"), brought into line with the kit's English; it goes back to
    // Kurvenschmiede for review.
    legal: {
      navLabel: "Información legal",
      links: {
        impressum: "Aviso legal",
        privacy: "Política de privacidad",
        terms: "Condiciones de uso",
        security: "Seguridad",
        accessibility: "Accesibilidad",
      },
      titles: {
        impressum: "Aviso legal",
        privacy: "Política de privacidad",
        terms: "Condiciones de uso",
      },
      backHome: "Volver al inicio",
      accept: "Acepto las {terms} y la {privacy}",
      acceptWithAge: (minAge) => `Tengo al menos ${minAge} años y acepto las {terms} y la {privacy}`,
      changeNotice: {
        terms: (date) => `Nuestras Condiciones de uso cambian el ${date}.`,
        privacy: (date) => `Nuestra Política de privacidad cambia el ${date}.`,
        read: "Leer el nuevo texto",
      },
      notice: {
        beta: "Beta cerrada. Estos textos aún no han sido revisados por un abogado y lo serán antes de un lanzamiento público.",
        privacy:
          "Beta cerrada. La redacción jurídica que sigue aún no ha sido revisada por un abogado y lo será antes de un lanzamiento público. Las descripciones técnicas —qué se guarda, dónde y quién puede leerlo— describen lo que el software hace realmente hoy y deben poder contrastarse con él.",
      },
      translation: {
        note: (o) =>
          `Esta es una traducción ofrecida para su comodidad; solo la versión en ${o.bindingLanguage} es vinculante.`,
        show: (o) => `Ver la versión en ${o.bindingLanguage}`,
      },
      updated: (date) => `Última actualización: ${date}`,
      summary: {
        title: "En resumen",
        note: "Este resumen es solo orientativo; únicamente el texto completo es vinculante.",
      },
      sections: {
        impressum: {
          operator: {
            title: "Responsable del sitio",
            body: (o) =>
              `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nLa dirección postal completa se facilita, previa solicitud, a quien tenga un interés jurídico legítimo; escriba a la dirección de contacto indicada abajo.`,
          },
          contact: {
            title: "Contacto",
            body: (o) => `Correo electrónico: ${o.email}`,
          },
          disclaimer: {
            title: "Responsabilidad por contenidos y enlaces",
            body: "Este es un proyecto privado y sin fines comerciales, que se ofrece sin garantía durante una beta cerrada. Los sitios externos que enlazamos son responsabilidad de sus respectivos operadores; no tenemos control sobre su contenido.",
            // 0.32.0 — the commercial variant (docs/billing-harmonization.md §8). "Plan"
            // and "suscripción" as the `billing` namespace.
            commercial:
              "Este es un servicio comercial. Los planes de pago los vende nuestro revendedor, que actúa como Merchant of Record: vende la suscripción en su propio nombre, cobra el pago, emite la factura y gestiona el IVA, y sus condiciones de venta se aplican a la compra. Procuramos que el contenido de este servicio sea correcto, pero no podemos garantizar que esté completo ni actualizado. Los sitios externos que enlazamos son responsabilidad de sus respectivos operadores; no tenemos control sobre su contenido.",
          },
          // 0.63: the credits for the kit's default chart palette (Staunlabor's wording,
          // the charts only).
          credits: {
            title: "Créditos",
            body: "Los colores de los gráficos proceden de «{palette}», la paleta categórica de {site}. anyplot.ai validó sus ocho tonos frente a la deuteranopía, la protanopía y la tritanopía y los ajustó para papel cálido.",
          },
        },
        privacy: {
          controller: {
            title: "Responsable del tratamiento",
            body: (o) =>
              `El responsable del tratamiento de los datos personales en este servicio es:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nCorreo electrónico: ${o.email}\n\nLa dirección postal completa se facilita, previa solicitud, a los interesados y a las autoridades de control.`,
          },
          legal_basis: {
            title: "Base jurídica",
            body: "Como el responsable reside en Suiza, el tratamiento se rige por la Ley Federal suiza de Protección de Datos (LPD). Cuando le sea aplicable el Reglamento General de Protección de Datos de la UE (RGPD), nos basamos en la ejecución de un contrato para prestar el servicio (art. 6.1.b RGPD) y en nuestro interés legítimo en operarlo y protegerlo (art. 6.1.f RGPD).",
          },
          browser: {
            title: "Qué guarda su navegador",
            lead: "La aplicación no instala cookies y guarda lo siguiente en el almacenamiento de su navegador:",
            tail: "Nada de ello se usa para rastrearle. Las entradas pendientes de envío se nos envían en cuanto sea posible. Todo ello desaparece cuando borra los datos del sitio, y al cerrar sesión se eliminan los tokens de inicio de sesión.",
            commercial:
              "Nada de ello se usa para rastrearle. Las entradas pendientes de envío se nos envían en cuanto sea posible. Todo ello desaparece cuando borra los datos del sitio, y al cerrar sesión se eliminan los tokens de inicio de sesión. El pago se realiza en una ventana de Paddle, en el propio dominio de Paddle; lo que esa ventana guarda allí (por ejemplo, una cookie de seguridad y ajustes) se rige por la política de privacidad de Paddle.",
            // 0.61 (Marcel 2026-11-12): the persisted cache and the shared-computer flag, for an app's entries.
            standardEntries: {
              recentData: (hours) =>
                `Los datos cargados recientemente, para que las páginas se abran también sin conexión; lo que tenga más de ${hours === 1 ? "1 hora" : `${hours} horas`} la app ya no lo usa y lo elimina la próxima vez que se abra. No se conserva nada de ello si inicia sesión con «Este es un ordenador compartido»`,
              sharedComputer:
                "Si eligió «Este es un ordenador compartido» al iniciar sesión, guardado junto con la pestaña",
              // 0.63 (auth §12.9): the sign-in `@eifi1/ui-kit/accounts` keeps.
              session:
                "Su inicio de sesión, hasta que cierre sesión: los tokens de inicio de sesión y los datos de su cuenta, como su nombre y su dirección de correo electrónico. Tras iniciar sesión con «Este es un ordenador compartido», guardado solo junto con la pestaña",
            },
          },
          rights: {
            title: "Sus derechos",
            lead: "Tiene derecho de acceso, rectificación, supresión, limitación, portabilidad y oposición.",
            tail: "Si se encuentra en Suiza, puede dirigirse al Comisionado Federal de Protección de Datos e Información (FDPIC); si se encuentra en la UE, puede presentar una reclamación ante su autoridad de control local.",
          },
          contact: {
            title: "Contacto para la protección de datos",
            body: (o) => `Para cualquier solicitud sobre privacidad, escriba a: ${o.email}`,
          },
        },
        terms: {
          warranty: {
            title: "Sin garantía",
            body: "El servicio se ofrece «tal cual» y «según disponibilidad», sin garantías de ningún tipo, en la medida en que lo permita la ley. Al ser una beta, puede contener errores, cambiar o interrumpirse en cualquier momento; conserve usted mismo copias de seguridad de los datos importantes.",
          },
          liability: {
            title: "Limitación de responsabilidad",
            body: "En la medida en que lo permita la legislación aplicable, el operador no responde de los daños indirectos o consecuentes derivados del uso o de la imposibilidad de uso del servicio. Nada de lo aquí dispuesto limita la responsabilidad que la ley no permite limitar.",
          },
          changes: {
            title: "Cambios en estas condiciones",
            body: "Podemos actualizar estas condiciones a medida que evolucione el servicio. Anunciamos cualquier cambio importante al menos 30 días antes de que entre en vigor, por correo electrónico y en la aplicación, junto con el nuevo texto. Si no está de acuerdo, puede oponerse o eliminar su cuenta antes de esa fecha, y puede exportar sus datos hasta entonces. Si sigue usando el servicio después de esa fecha, se aplican las condiciones modificadas. Los cambios que solo le benefician, o que exige la ley, se aplican sin este preaviso y no admiten oposición. Si se opone a un cambio, podemos cerrar su cuenta en la fecha en que entre en vigor.",
            commercial:
              "Podemos actualizar estas condiciones a medida que evolucione el servicio. Anunciamos cualquier cambio importante al menos 30 días antes de que entre en vigor, por correo electrónico y en la aplicación, junto con el nuevo texto. Si no está de acuerdo, puede oponerse o eliminar su cuenta antes de esa fecha, y puede exportar sus datos hasta entonces. Si sigue usando el servicio después de esa fecha, se aplican las condiciones modificadas. Los cambios que solo le benefician, o que exige la ley, se aplican sin este preaviso y no admiten oposición. Si se opone a un cambio, podemos cerrar su cuenta en la fecha en que entre en vigor. Si ha pagado un periodo que va más allá de esa fecha, le reembolsamos la parte no utilizada.",
          },
          language: {
            title: "Idioma",
            body: (o) =>
              `Estas condiciones están redactadas en ${o.bindingLanguage}. Las traducciones a otros idiomas se ofrecen solo por comodidad; en caso de discrepancia, prevalece la versión en ${o.bindingLanguage}.`,
          },
          law: {
            title: "Legislación aplicable",
            body: (o) =>
              `Estas condiciones se rigen por el derecho suizo, con exclusión de sus normas de conflicto de leyes. En la medida en que lo permita la ley, el fuero competente es ${o.city} (${o.region}), ${o.country}.`,
          },
        },
      },
    },
    // 0.29.0 — docs/auth-harmonization.md: Kurvenschmiede's reviewed Spanish (auth.*,
    // notfound) where it says the same, brought into line with the kit's English and this
    // catalogue's words ("Nueva contraseña", "verificación en dos pasos"); written fresh
    // where Kurvenschmiede has no such text yet. Formal "usted". It goes back to
    // Kurvenschmiede for review.
    signIn: {
      email: "Correo electrónico",
      password: "Contraseña",
      submit: "Iniciar sesión",
      passkey: "Iniciar sesión con una llave de acceso",
      forgotPassword: "¿Ha olvidado su contraseña?",
      noAccount: "¿Aún no tiene cuenta?",
      register: "Crear cuenta",
      invalidCredentials: "El correo electrónico o la contraseña no son correctos.",
      failed: "No se pudo iniciar sesión. Inténtelo de nuevo.",
      passkeyFailed: "No se pudo iniciar sesión con la llave de acceso.",
      deactivatedHint: "¿Cuenta desactivada? Escriba a {contact}.",
      tagHint: (taggedAddress) => `¿Se registró con ${taggedAddress}? Use esa dirección.`,
      twoFactorTitle: "Verificación en dos pasos",
      twoFactorIntro: "Introduzca el código que muestra su app de autenticación.",
      code: "Código de verificación",
      verify: "Verificar",
      codeInvalid: "El código de verificación no es válido.",
      setPasswordTitle: "Elija una nueva contraseña",
      setPasswordIntro:
        "Se ha solicitado una nueva contraseña para esta cuenta. Elija una y podrá continuar enseguida.",
      newPassword: "Nueva contraseña",
      confirmPassword: "Repita la nueva contraseña",
      passwordMismatch: "Las contraseñas no coinciden.",
      setPasswordSubmit: "Establecer la contraseña e iniciar sesión",
      setPasswordFailed: "No se pudo establecer la contraseña.",
      expired: "Este inicio de sesión ha caducado. Inicie sesión de nuevo.",
      backToSignIn: "Volver a iniciar sesión",
      useRecoveryCode: "Usar un código de respaldo",
      useAuthenticatorCode: "Usar su app de autenticación",
      recoveryCode: "Código de respaldo",
      recoveryIntro: "Introduzca uno de los códigos de respaldo que guardó al activar la verificación en dos pasos.",
      recoveryCodeHint: (length) => `${n(length)} letras y dígitos. Los guiones y los espacios no importan.`,
      recoveryCodeInvalid: "Este código de respaldo no es válido o ya se ha usado.",
      rateLimited,
      // 0.31.0: the same words as `landing.requestAccess`.
      requestAccess: "Solicitar acceso",
    },
    register: {
      firstName: "Nombre",
      lastName: "Apellidos",
      lastNameOptional: "Apellidos (opcional)", // 0.71: RegisterForm lastNameRequired={false} (keksdose).
      email: "Correo electrónico",
      emailTagUse: (address) => `Usar ${address}`,
      emailTagHint:
        "Muchos proveedores entregan nombre+etiqueta@… en el mismo buzón, así que el correo de esta aplicación es fácil de filtrar y rastrear. Compruebe que el suyo lo hace antes de confiar en ello: tendría que iniciar sesión con la dirección etiquetada.",
      invitedEmailHint: "La dirección a la que se envió su invitación.",
      invitedTagNote: "La dirección etiquetada recibe su propio correo de confirmación.",
      password: "Contraseña",
      confirmPassword: "Repita la contraseña",
      passwordMismatch: "Las contraseñas no coinciden.",
      language: "Idioma",
      submit: "Crear cuenta",
      haveAccount: "¿Ya tiene una cuenta?",
      signIn: "Iniciar sesión",
      emailTaken: "Ya existe una cuenta con esta dirección de correo electrónico.",
      registrationClosed:
        "Solo se pueden crear cuentas nuevas por invitación. Pida al operador que envíe una invitación a su dirección de correo electrónico.",
      invitationInvalid: "Este enlace de invitación no es válido.",
      invitationExpired: "Esta invitación ha caducado. Pida una nueva.",
      failed: "No se pudo completar el registro. Inténtelo de nuevo.",
      rateLimited,
    },
    completeName: {
      title: "Complete su nombre",
      description:
        "El nombre y los apellidos ahora se piden por separado. Compruebe lo que ya está rellenado y añada lo que falte.",
      firstName: "Nombre",
      lastName: "Apellidos",
      lastNameOptional: "Apellidos (opcional)", // 0.71: CompleteNameDialog lastNameRequired={false}.
      save: "Guardar",
      later: "Más tarde",
      failed: "No se pudo guardar su nombre. Inténtelo de nuevo.",
    },
    forgotPassword: {
      title: "Restablecer la contraseña",
      intro:
        "Introduzca la dirección de correo electrónico de su cuenta. Le enviaremos un enlace para elegir una nueva contraseña.",
      email: "Correo electrónico",
      submit: "Enviar el enlace",
      sent: (email) => `Si existe una cuenta para ${email}, el enlace está en camino.`,
      sentHint:
        "El enlace es válido durante una hora y funciona una sola vez. Revise también la carpeta de correo no deseado.",
      backToSignIn: "Volver a iniciar sesión",
      error: "La solicitud ha fallado. Inténtelo de nuevo más tarde.",
      rateLimited,
    },
    resetPassword: {
      title: "Elija una nueva contraseña",
      checking: "Comprobando el enlace…",
      intro: (email) => `Está estableciendo una nueva contraseña para ${email}.`,
      newPassword: "Nueva contraseña",
      confirmPassword: "Repita la nueva contraseña",
      mismatch: "Las contraseñas no coinciden.",
      submit: "Guardar la contraseña",
      failed: "No se pudo cambiar la contraseña.",
      noToken: "Este enlace está incompleto.",
      invalid: "Este enlace no es válido o ha caducado.",
      invalidHint: "Los enlaces son válidos durante una hora y funcionan una sola vez. Solicite uno nuevo.",
      requestNew: "Solicitar un enlace nuevo",
      success: "Su contraseña se ha cambiado. Ya puede iniciar sesión con ella.",
      sessionsEnded: "Se ha cerrado la sesión en los dispositivos conectados; tendrá que volver a iniciarla en ellos.",
      signIn: "Ir a iniciar sesión",
      rateLimited,
    },
    verifyEmail: {
      title: "Confirme su dirección de correo electrónico",
      verifying: "Confirmando…",
      verified: "Su dirección de correo electrónico está confirmada.",
      continue: "Continuar",
      invalid: "Este enlace de confirmación no es válido",
      expired: "Este enlace de confirmación ha caducado",
      noToken: "A este enlace le falta el token de confirmación.",
      invalidHint: "Es posible que el enlace haya caducado o que ya se haya usado.",
      requestInApp: "Puede solicitar uno nuevo desde la aplicación.",
      requestHere: "Puede solicitar uno nuevo aquí.",
      resend: "Enviar de nuevo",
      resendIn: (seconds) => `Enviar de nuevo en ${n(seconds)} s`,
      resent: "Correo de confirmación enviado",
      resendError: "No se pudo enviar el correo de confirmación",
      rateLimited,
      banner: "Confirme su dirección de correo electrónico.",
      dismiss: "Ahora no",
    },
    notFound: {
      title: "Página no encontrada",
      body: "Esta dirección no existe (o ya no existe). Quizá sea una errata o la página se haya movido.",
      home: "Ir a la página de inicio",
      app: "Volver a la aplicación",
    },
    acceptInvitation: {
      title: "Aceptar la invitación",
      accepting: "Aceptando la invitación…",
      accepted: "Invitación aceptada.",
      joined: (name) => `Se ha unido a ${name}.`,
      continue: "Continuar",
      invalid: "No es posible unirse con este enlace",
      expired: "Esta invitación ha caducado",
      noToken: "A este enlace le falta el token de invitación.",
      askAgain: "Pida a quien le invitó que le envíe una nueva invitación.",
      signInFirst: "Inicie sesión para aceptar esta invitación",
      signInHint: "Use la cuenta a la que se envió la invitación.",
      signIn: "Iniciar sesión",
      register: "Crear cuenta",
    },
    companySwitcher: {
      switchCompany: "Cambiar de empresa",
      heading: "Empresas",
      current: (name) => `Empresa: ${name}`,
      currentMark: "(actual)",
      switching: "Cambiando de empresa…",
    },
    // 0.30.0 — docs/user-admin-harmonization.md: Kurvenschmiede's reviewed Spanish for the
    // admin words, transfer, invitations and sessions; written fresh where it had no
    // sentence. "Usted", as the rest of this catalogue.
    emailChange: {
      title: "Dirección de correo electrónico",
      current: "Dirección actual",
      newEmail: "Nueva dirección de correo electrónico",
      password: "Contraseña actual",
      passwordHint: "Inicia sesión con su dirección, así que cambiarla requiere su contraseña.",
      emailTagUse: (address) => `Usar ${address}`,
      emailTagHint:
        "Muchos proveedores entregan nombre+etiqueta@… en el mismo buzón, así que el correo de esta aplicación es fácil de filtrar y rastrear. Compruebe que el suyo lo hace antes de confiar en ello: tendría que iniciar sesión con la dirección etiquetada.",
      submit: "Cambiar la dirección de correo electrónico",
      sameAsCurrent: "Esta ya es su dirección.",
      emailTaken: "Ya existe una cuenta con esta dirección de correo electrónico.",
      wrongPassword: "La contraseña no es correcta.",
      pending: (newEmail) => `Confirme el enlace que hemos enviado a ${newEmail}.`,
      pendingHint: (currentEmail) =>
        `Hasta entonces, seguirá iniciando sesión con ${currentEmail}. Revise también la carpeta de correo no deseado.`,
      resend: "Enviar el enlace de nuevo",
      resent: "Hemos vuelto a enviar el enlace.",
      cancel: "Cancelar el cambio",
      confirmed: (email) => `Su dirección de correo electrónico es ahora ${email}.`,
      passkeyNote:
        "Sus llaves de acceso siguen funcionando. Puede que su dispositivo aún las muestre con su dirección anterior.",
      rateLimited,
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    // 0.36.0 — docs/notifications-harmonization.md §4.2: the notification cards.
    notifications: {
      typesTitle: "Avisarme de",
      typesDescription: "Elija de qué se entera y cómo.",
      channelApp: "En la app",
      channelPush: "Push",
      channelEmail: "Correo",
      emailUnverified: "Confirme su dirección para recibirlos.",
      digestCadence: "Frecuencia",
      digestWeekly: "Semanal",
      digestMonthly: "Mensual",
      typesLoading: "Cargando los ajustes de notificaciones…",
      typesEmpty: "No hay notificaciones para esta cuenta.",
      quietTitle: "Horas de silencio",
      quietDescription: (inbox, held) =>
        held
          ? inbox
            ? "Las notificaciones push esperan durante este intervalo y llegan cuando termina. A su bandeja de entrada llegan enseguida."
            : "Las notificaciones push esperan durante este intervalo y llegan cuando termina."
          : inbox
            ? "Sin notificaciones push durante este intervalo. Aun así, llegan a su bandeja de entrada."
            : "Sin notificaciones push durante este intervalo.",
      quietZone: (zone) => `En su zona horaria (${zone}), que sigue al último dispositivo que usó.`,
      quietFrom: "Desde",
      quietUntil: "Hasta",
      quietIncomplete:
        "Indique una hora de inicio y una de fin. Las horas de silencio se aplican cuando ambas están definidas.",
      regions: {
        Africa: "África",
        America: "América",
        Antarctica: "Antártida",
        Arctic: "Ártico",
        Asia: "Asia",
        Atlantic: "Atlántico",
        Australia: "Australia",
        Europe: "Europa",
        Indian: "Océano Índico",
        Pacific: "Pacífico",
      },
      pushTitle: "Notificaciones push",
      pushDescription: "Notificaciones en este dispositivo, también con la app cerrada.",
      unsupported: "Este navegador no admite notificaciones push.",
      iosInstall: (app) =>
        `En iPhone o iPad, añada primero ${app} a la pantalla de inicio: iOS solo entrega notificaciones a la app instalada.`,
      notConfigured: "Las notificaciones push no están configuradas en este servidor.",
      blocked: "Las notificaciones están bloqueadas en los ajustes de este navegador.",
      on: "Las notificaciones están activadas en este dispositivo.",
      off: "Las notificaciones están desactivadas en este dispositivo.",
      otherAccount:
        "Este navegador recibe notificaciones de otra cuenta. Actívelas aquí para recibirlas en la cuenta con la que ha iniciado sesión.",
      sharedComputer:
        "No disponible en un ordenador compartido: este navegador seguiría recibiendo sus notificaciones cuando usted ya no esté.",
      enable: "Activar notificaciones",
      disable: "Desactivar",
      sendTest: "Enviar una prueba",
      enableFailed: "No se pudieron activar las notificaciones.",
      noServiceWorker: "No se pudo contactar con el service worker de la app. Recargue la página e inténtelo de nuevo.",
      pushTimeout: "El servicio push del navegador no respondió. Compruebe su conexión e inténtelo de nuevo.",
      testSent: (count) => `Prueba enviada a ${n(count)} ${plural(count, "dispositivo", "dispositivos")}`,
      testNone: "Ningún dispositivo aceptó la prueba. Active primero las notificaciones en este dispositivo.",
      testFailed: "No se pudo enviar la notificación de prueba.",
      explainerTitle: "¿Activar las notificaciones?",
      explainerBody: (app) =>
        `${app} solo envía notificaciones de lo que usted elija, y puede desactivarlas en cualquier momento.`,
      explainerHint: "A continuación, su navegador le pedirá permiso.",
      explainerContinue: "Continuar",
      devicesTitle: "Dispositivos de notificación",
      devicesDescription:
        "Todos los dispositivos que reciben notificaciones push de su cuenta. Quite los que ya no use.",
      devicesLoading: "Cargando dispositivos…",
      devicesEmpty: "Aún no hay ningún dispositivo que reciba notificaciones.",
      unknownDevice: "Dispositivo desconocido",
      thisDevice: "Este dispositivo",
      added: (date) => `Añadido el ${date}`,
      lastDelivery: (date) => `Última entrega el ${date}`,
      noDelivery: "Aún sin entregas",
      failures: (count) =>
        `${n(count)} ${plural(count, "entrega fallida consecutiva", "entregas fallidas consecutivas")}`,
      remove: "Quitar",
      // Starts with `remove`, the button's visible text, for voice control.
      removeItem: (device) => `Quitar ${device}`,
      removePrompt: "¿Dejar de enviar notificaciones a este dispositivo?",
      deviceTypes: "Tipos en este dispositivo",
      deviceTypesDescription: "Desactive un tipo para silenciarlo solo en este dispositivo.",
      deviceTypesEmpty: "Ningún tipo tiene las notificaciones push activadas.",
      inboxTitle: "Bandeja de entrada",
      inboxLoading: "Cargando notificaciones…",
      inboxEmpty: "Está al día.",
      markAllRead: "Marcar todo como leído",
      clearAll: "Borrar todo",
      clearPrompt: "¿Eliminar todas las notificaciones de su bandeja de entrada?",
      showMore: "Mostrar más",
      bellLabel: "Notificaciones",
      bellUnread: (count) => `${n(count)} sin leer`,
      allNotifications: "Todas las notificaciones",
      unsubscribeTitle: "Notificaciones por correo electrónico",
      unsubscribeAbout: (type) => `Recibe correos sobre: ${type}.`,
      unsubscribeGeneric: "Recibe correos de notificación.",
      stopThese: "Dejar de recibir estos correos",
      stopAll: (app) => `Dejar de recibir todos los correos de notificación de ${app}`,
      stoppedThese: "Hecho. Ya no recibirá estos correos.",
      stoppedAll: (app) => `Hecho. Ya no recibirá correos de notificación de ${app}.`,
      accountMail: "Los correos sobre su cuenta seguirán llegando.",
      turnBackOn: "Puede volver a activarlos en cualquier momento en los ajustes.",
      stoppedHint: (accountMail, turnBackOn) => `${accountMail} ${turnBackOn}`,
      openSettings: "Abrir los ajustes",
      invalidLink: "Este enlace ya no funciona. Puede desactivar los correos en los ajustes.",
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    sessions: {
      title: "Sesiones",
      description:
        "¿Ha iniciado sesión en un dispositivo que ya no usa o en el que no confía? Cierre sesión en todas partes.",
      signOutEverywhere: "Cerrar sesión en todas partes…",
      signOutEverywherePrompt:
        "Esto termina todas las sesiones, también esta: se cerrará la sesión en este dispositivo y tendrá que volver a iniciarla aquí.",
      confirmSignOutEverywhere: "Cerrar sesión en todas partes",
      list: "Dónde ha iniciado sesión",
      loading: "Cargando sesiones…",
      empty: "No hay sesiones que mostrar.",
      current: "Este dispositivo",
      unknownDevice: "Dispositivo desconocido",
      // A colon: `when` is either "hace 3 horas" or a date.
      lastActive: (when) => `Última actividad: ${when}`,
      ip: (address) => `IP ${address}`,
      revoke: "Cerrar sesión",
      // Starts with `revoke`, the button's visible text, for voice control.
      revokeItem: (device) => `Cerrar sesión en ${device}`,
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    deleteAccount: {
      title: "Eliminar la cuenta",
      afterDays: (days) =>
        `Su cuenta se desactiva de inmediato y se borra definitivamente ${n(days)} ${plural(days, "día", "días")} después.`,
      operator: "Su cuenta se desactiva de inmediato, y el operador la borrará definitivamente.",
      arm: "Eliminar la cuenta…",
      prompt: "Se cerrará su sesión en todos los dispositivos y ya no podrá usar su cuenta.",
      handOver: (count) =>
        count === 1
          ? "1 elemento que otros pueden ver pasará a un administrador."
          : `${n(count)} elementos que otros pueden ver pasarán a un administrador.`,
      confirm: "Eliminar mi cuenta",
      done: "Su cuenta está desactivada. Se está cerrando su sesión.",
      requested:
        "Hemos recibido su solicitud de eliminar la cuenta. La cuenta está desactivada y su sesión se ha cerrado en todos los dispositivos.",
      wrongPassword: "La contraseña no es correcta.",
      confirmationMismatch: "Esta no es la dirección de su cuenta.",
      lastAdmin: "Su cuenta es la última con rol de administrador. Primero haga administrador a otra persona.",
      lastAdminOf: (companies) =>
        `Su cuenta es la última con rol de administrador en ${companies}. Primero haga administrador allí a otra persona.`,
      householdHasMembers:
        "Su hogar tiene otros miembros, así que la cuenta no se puede eliminar aquí. Escriba al operador.",
      rateLimited,
      failed: "No se pudo eliminar su cuenta. Inténtelo de nuevo.",
    },
    dataExport: {
      title: "Exportar sus datos",
      description: "Descargue una copia de los datos de su cuenta como archivo JSON.",
      download: "Descargar mis datos",
      started: "La descarga ha comenzado.",
      saveAgain: "¿No ha empezado? Guardar el archivo",
      rateLimited: (seconds) =>
        seconds && seconds > 0
          ? `Acaba de exportar sus datos. Inténtelo de nuevo en ${wait(seconds)}.`
          : "Acaba de exportar sus datos. Inténtelo de nuevo dentro de un minuto.",
      failed: "La exportación ha fallado. Inténtelo de nuevo.",
    },
    userRoster: {
      name: "Nombre",
      email: "Correo electrónico",
      role: "Rol",
      state: "Estado",
      // Agreeing with "cuenta" (feminine), like `accountState`.
      created: "Creada",
      lastLogin: "Último inicio de sesión",
      never: "Nunca",
      actions: "Acciones",
      actionsFor: (name) => `Acciones para ${name}`,
    },
    roleSelect: {
      label: "Rol",
      rolesLegend: "Roles",
      roleOf: (name) => `Rol de ${name}`,
      lockedLastAdmin: "La última cuenta de administrador activa conserva este rol.",
      lockedSelf: "No puede cambiar su propio rol.",
      notForLastAdmin: "no para el último administrador",
      notForSelf: "no para su propia cuenta",
      unavailable: (role, reason) => `${role} (${reason})`,
    },
    reviewerScope: {
      languages: "Idiomas",
      hint: "Marque los idiomas que revisa esta persona.",
      none: "Ningún idioma: al guardar se retira el rol de revisor.",
      areas: "Limitar a",
      legalOnly: "Solo las páginas legales",
      legalOnlyHint:
        "Aviso legal, política de privacidad y condiciones de uso: para un abogado más que para un hablante nativo.",
      failed: "No se pudo guardar el ámbito de revisión. Inténtelo de nuevo.",
    },
    adminAction: {
      confirm: "Confirmar",
      cancel: "Cancelar",
      close: "Cerrar",
      lastAdmin: "Esta es la última cuenta de administrador activa. Primero haga administrador a otra persona.",
      self: "No puede hacer esto con su propia cuenta.",
      confirmationMismatch: "La dirección no coincide con esta cuenta. Compruebe en qué cuenta está.",
      otherCompanies:
        "Esta cuenta también pertenece a otras empresas, así que solo el operador de la plataforma puede hacer esto. En su lugar, puede quitarla de esta empresa.",
      removeFromCompany: "Quitar de la empresa",
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    adminActionLog: {
      title: "Acciones de administración",
      empty: "Aún no hay acciones de administración.",
      loading: "Cargando…",
      by: (actor) => `por ${actor}`,
      bySelf: "por la propia persona",
      automatic: "automáticamente",
      erased: "una cuenta borrada",
      filteredTo: (target) => `Solo ${target}`,
      showAll: "Mostrar todas las acciones",
      filterBy: (target) => `Mostrar solo las acciones sobre ${target}`,
      notSent: "Correo no enviado",
      reviewerNone: "Rol de revisor retirado",
      // Agreeing with "cuenta" (feminine), like `accountState`.
      actions: {
        deactivate: "Desactivada",
        reactivate: "Reactivada",
        role: "Rol cambiado",
        password_change_require: "Nueva contraseña exigida",
        password_change_withdraw: "Exigencia de contraseña retirada",
        two_factor_reset: "Verificación en dos pasos restablecida",
        mail_verification: "Correo de confirmación enviado",
        mail_reset: "Correo de restablecimiento de contraseña enviado",
        reviewer: "Ámbito de revisión cambiado",
        invite: "Invitación enviada",
        invite_resend: "Invitación reenviada",
        invite_revoke: "Invitación retirada",
        transfer: "Trabajo traspasado",
        deletion_request: "Eliminación solicitada",
        deletion_cancel: "Eliminación cancelada",
        erase: "Cuenta borrada",
        plan: "Plan cambiado",
      },
      // 0.34 (§11.5): whole phrases per noun. The group's own agree with the noun
      // ("Empresa creada"), a member's with "cuenta", as `actions` do. `team` is
      // Kurvenschmiede's "equipo"; `company` keeps `actions.membership_remove`'s string.
      renamedFromTo: (from, to) => `de ${from} a ${to}`,
      groupActions: {
        group: {
          group_create: "Grupo creado",
          group_rename: "Grupo renombrado",
          group_delete: "Grupo eliminado",
          group_deactivate: "Grupo desactivado",
          group_reactivate: "Grupo reactivado",
          membership_add: "Añadida al grupo",
          membership_role: "Rol en el grupo cambiado",
          membership_remove: "Quitada del grupo",
          deleted: "un grupo eliminado",
        },
        team: {
          group_create: "Equipo creado",
          group_rename: "Equipo renombrado",
          group_delete: "Equipo eliminado",
          group_deactivate: "Equipo desactivado",
          group_reactivate: "Equipo reactivado",
          membership_add: "Añadida al equipo",
          membership_role: "Rol en el equipo cambiado",
          membership_remove: "Quitada del equipo",
          deleted: "un equipo eliminado",
        },
        company: {
          group_create: "Empresa creada",
          group_rename: "Empresa renombrada",
          group_delete: "Empresa eliminada",
          group_deactivate: "Empresa desactivada",
          group_reactivate: "Empresa reactivada",
          membership_add: "Añadida a la empresa",
          membership_role: "Rol en la empresa cambiado",
          membership_remove: "Quitada de la empresa",
          deleted: "una empresa eliminada",
        },
        budget: {
          group_create: "Presupuesto creado",
          group_rename: "Presupuesto renombrado",
          group_delete: "Presupuesto eliminado",
          group_deactivate: "Presupuesto desactivado",
          group_reactivate: "Presupuesto reactivado",
          membership_add: "Añadida al presupuesto",
          membership_role: "Rol en el presupuesto cambiado",
          membership_remove: "Quitada del presupuesto",
          deleted: "un presupuesto eliminado",
        },
      },
    },
    transferOwnership: {
      title: (name) => `Traspasar el trabajo de ${name}`,
      body: "Todo lo que posee esta cuenta pasa a la cuenta elegida, en un solo paso.",
      recipient: "Traspasar a",
      choose: "Elija una cuenta…",
      chooseFirst: "Elija quién recibe el trabajo",
      confirm: "Traspasar",
      deactivated: "desactivada",
      self: "la misma cuenta",
      unavailable: (account, reason) => `${account} (${reason})`,
      noCandidates: "Ninguna otra cuenta puede recibirlo.",
    },
    invitations: {
      email: "Dirección de correo electrónico",
      invalidEmail: "Introduzca una dirección de correo completa.",
      role: "Rol",
      scope: "Ámbito",
      scopeNone: "Ninguno",
      language: "Idioma de la invitación",
      note: "Nota",
      invite: "Invitar",
      listTitle: "Invitaciones",
      empty: "Todavía no se ha invitado a nadie.",
      loading: "Cargando…",
      // Agreeing with "invitación" (feminine).
      status: { open: "Pendiente", accepted: "Aceptada", expired: "Caducada", revoked: "Retirada" },
      sent: (date) => `Enviada el ${date}`,
      expires: (date) => `Válida hasta el ${date}`,
      invitedBy: (name) => `por ${name}`,
      resend: (email) => `Enviar a ${email} un enlace nuevo`,
      copyLink: "Copiar enlace de invitación",
      revoke: (email) => `Retirar la invitación de ${email}`,
      consoleHint:
        "Este servidor no envía correos: se escriben en el registro del servidor. Copie aquí cada enlace de invitación y transmítalo usted mismo: solo se muestra una vez.",
      linkReady: (email) => `El enlace de invitación para ${email}, que solo se muestra esta vez:`,
      notSent: (email) => `${email} está invitado, pero no se pudo enviar el correo. Reenvíelo.`,
      sentAgain: (email) => `${email} ya tenía una invitación. Se ha reenviado con un enlace nuevo.`,
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    characterCount: {
      count: (used, max) => `${n(used)} de ${n(max)} ${plural(max, "carácter", "caracteres")}`,
      remaining: (left) => (left === 1 ? "Queda 1 carácter" : `Quedan ${n(left)} caracteres`),
      limitReached: "Límite de caracteres alcanzado",
    },
    countrySelect: {
      country: "País",
      search: "Buscar país",
      others: "Otros países",
    },
    inlineEdit: {
      edit: (label) => `Editar ${label}`,
      failed: "No se ha podido guardar el cambio.",
      empty: "Vacío",
    },
    ibanInput: {
      format: "Un IBAN empieza por un código de país de dos letras y dos dígitos de control.",
      country: (code) => `«${code}» no es el código de país de un IBAN.`,
      length: (actual, expected) => `Un IBAN de este país tiene ${n(expected)} caracteres; este tiene ${n(actual)}.`,
      checksum: "Los dígitos de control no coinciden: probablemente hay un carácter mal escrito.",
      qrRequired: "Este es un IBAN normal. Una factura QR requiere el QR-IBAN de la cuenta.",
      qrNotAllowed: "Este es un QR-IBAN, que solo recibe pagos de facturas QR. Introduzca el IBAN normal de la cuenta.",
    },
    phoneInput: {
      countryCode: "Prefijo del país",
      other: "Otro",
    },
    columnMapper: {
      paste: "Pegar una tabla",
      pasteHint: "Copie las filas de una hoja de cálculo y péguelas aquí, o suelte un archivo CSV o de texto.",
      chooseFile: "Elegir un archivo",
      readError: (name) => `No se ha podido leer «${name}»`,
      headerRow: "La primera línea contiene los nombres de las columnas",
      summary: (columns, rows) =>
        `${n(columns)} ${plural(columns, "columna", "columnas")}, ${n(rows)} ${plural(rows, "fila", "filas")}`,
      // Fragments of the summary line. "Separado por…" would have to agree with a noun the
      // line does not name, so the separator is stated as a value.
      separatorSemicolon: "separador: punto y coma",
      separatorComma: "separador: coma",
      separatorTab: "separador: tabulación",
      separatorSpace: "separador: espacio",
      // The examples stay as written: they show the convention, not the reader's locale.
      decimalComma: "coma decimal (1,5)",
      decimalPoint: "punto decimal (1.5)",
      unreadCount: (count) =>
        count === 1 ? "No se ha podido leer 1 línea" : `No se han podido leer ${n(count)} líneas`,
      unreadLine: (line) => `No se pudo leer la línea ${line}`,
      unreadMore: (count) => `…y ${n(count)} más`,
      noRows: "Ninguna línea de este texto se puede leer como una fila de la tabla.",
      table: "Columnas y sus funciones",
      columnN: (column) => `Columna ${column}`,
      roleOf: (column) => `¿Qué contiene la columna «${column}»?`,
      ignore: "Ignorar",
      requiredRole: (role) => `${role} (obligatorio)`,
      requiredRoleShort: (role) => `${role} *`,
      previewOf: (shown, total) =>
        shown === 1 ? `La primera de ${n(total)} filas` : `Las primeras ${n(shown)} de ${n(total)} filas`,
      // `roles` arrives joined with "o" ("Debe o Haber").
      oneOf: (roles) => `${roles} (a elegir)`,
      // "Falta" + infinitive: no verb to agree with however many roles follow.
      missing: (roles) => `Falta asignar: ${roles}.`,
    },
    translationReview: {
      statusMissing: "Falta",
      statusUnreviewed: "Sin revisar",
      statusChanged: "Cambiado desde la revisión",
      statusNeedsChange: "Requiere cambios",
      statusApproved: "Aprobado",
      statusFilter: "Estado",
      all: "Todos",
      filterCount: (label, count) => `${label} · ${n(count)}`,
      source: "Textos",
      allSources: "Todos los textos",
      namespace: "Área",
      allNamespaces: "Todas las áreas",
      search: "Buscar en claves y textos",
      placeholdersOnly: (count) => `Solo problemas de marcadores (${n(count)})`,
      placeholderChip: "Marcadores",
      key: "Clave",
      statusColumn: "Estado",
      empty: "Ningún texto coincide con estos filtros.",
      missingText: "Falta en este idioma",
      progress: (approved, total) => `${n(approved)} de ${n(total)} ${plural(approved, "aprobado", "aprobados")}`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      locales: "Idiomas",
      approve: "Aprobar",
      flag: "Requiere cambios",
      suggest: "Proponer traducción",
      flagRow: "Marcar para cambiar…",
      suggestRow: "Añadir una traducción…",
      reset: "Marcar como sin revisar",
      cancel: "Cancelar",
      approveSelected: "Aprobar la selección",
      resetSelected: "Marcar la selección como sin revisar",
      selectShown: "Seleccionar todo lo mostrado",
      changedSince: "Este texto cambió después de revisarse. Vuelva a leerlo, por favor.",
      reviewedWording: "Redacción al revisarse",
      reviewedReference: "Referencia al revisarse",
      placeholderMismatch: (reference, text) =>
        `Los marcadores no coinciden con la referencia — referencia: ${reference}; este texto: ${text}. La aplicación los rellena, así que deben quedar exactamente como están.`,
      lastApproved: (name, date) => `Aprobado por ${name} el ${date}`,
      lastFlagged: (name, date) => `Marcado para cambiar por ${name} el ${date}`,
      erasedReviewer: "una cuenta eliminada",
      suggestion: "Mejor redacción",
      translation: "Traducción",
      note: "Nota (opcional)",
      notePlaceholder: "Qué está mal o qué hay que tener en cuenta",
      readOnly: "Puede leer este idioma, pero no revisarlo.",
      scope: (areas) => `Su revisión se limita a: ${areas}.`,
      exportCorrections: (count) => `Exportar correcciones (${n(count)})`,
      failed: "No ha funcionado. Inténtelo de nuevo.",
      approvedToast: (count) => (count === 1 ? "Texto aprobado" : `${n(count)} textos aprobados`),
      clearedToast: (count) =>
        count === 1 ? "Texto marcado como sin revisar" : `${n(count)} textos marcados como sin revisar`,
      // "sin revisar" does not agree with the count, so one form serves both.
      groupCount: (unreviewed, total) => `${n(unreviewed)} sin revisar / ${n(total)}`,
      approveGroup: (count) => `Aprobar los sin revisar (${n(count)})`,
      confirmGroup: (count, group) =>
        count === 1
          ? `¿Aprobar el texto sin revisar de «${group}»?`
          : `¿Aprobar los ${n(count)} textos sin revisar de «${group}», incluidos los que no están en pantalla?`,
    },
    // 0.31.0 — docs/settings-harmonization.md §4.3 and docs/landing-demo-harmonization.md
    // §4–§5: the settings shell, the landing page's generic words and the demo. The help
    // lines name things as `accountSettings`, `sessions` and `dataExport` do. "Usted".
    // "Ajustes" (es-ES), a countable noun: "Ningún ajuste coincide…".
    settings: {
      title: "Ajustes",
      search: "Buscar en los ajustes",
      searchPlaceholder: "Buscar en los ajustes…",
      results: "Ajustes coincidentes",
      noMatches: (query) => `Ningún ajuste coincide con «${query}».`,
      // As `commandPalette.clear`.
      clearSearch: "Borrar búsqueda",
      back: "Volver a los ajustes",
      sections: "Secciones de los ajustes",
      matchCount: (count) => `${n(count)} ${plural(count, "resultado", "resultados")}`,
      groups: {
        appearance: {
          title: "Apariencia",
          help: "Idioma, tema y aspecto de la aplicación en este dispositivo.",
        },
        account: {
          title: "Cuenta",
          help: "Su perfil y su dirección de correo electrónico.",
        },
        security: {
          title: "Seguridad",
          help: "Cómo inicia sesión, y en qué dispositivos tiene la sesión abierta.",
        },
        notifications: {
          title: "Notificaciones",
          help: "Qué notificaciones recibe, cuándo y en qué dispositivos.",
        },
        data: {
          title: "Datos",
          help: "Exporte lo que es suyo o elimínelo junto con su cuenta.",
        },
      },
    },
    landing: {
      signIn: "Iniciar sesión",
      requestAccess: "Solicitar acceso",
      getStarted: "Empezar",
      tryDemo: "Probar la demo",
      openApp: "Abrir la aplicación",
      continueDemo: "Continuar la demo",
      beta: "Beta",
      // Plain text: a mail's subject and body lines, never HTML.
      accessSubject: (app) => (app ? `Acceso a ${app}` : "Solicitud de acceso"),
      accessName: "Nombre:",
      accessCompany: "Empresa:",
      accessUse: "Uso previsto:",
      siteNavLabel: "Más páginas",
    },
    demo: {
      starting: "Iniciando la demo…",
      rateLimited: (minutes) =>
        minutes
          ? `Demasiadas demos desde esta red. Inténtelo de nuevo en ${n(minutes)} min.`
          : "Demasiadas demos desde esta red. Inténtelo de nuevo más tarde.",
      capacity: "La demo está completa en este momento. Inténtelo de nuevo más tarde.",
      unavailable: "La demo no está disponible en este momento.",
      failed: "No se pudo iniciar la demo. Inténtelo de nuevo.",
      // As `legal.backHome`.
      backToStart: "Volver al inicio",
      // Hours and minutes together are plural; minutes alone agree with the count.
      hoursLeft: (hours, minutes) => `Demo · quedan ${n(hours)} h ${n(minutes)} min`,
      minutesLeft: (minutes) => `Demo · ${plural(minutes, "queda", "quedan")} ${n(minutes)} min`,
      badge: "Demo",
      readOnly: "Está viendo datos de ejemplo. No es posible hacer cambios.",
      sandbox: "Su propio trabajo se elimina cuando termina la demo.",
      details: "Detalles de la demo",
      writeLocked: "No es posible en la demo.",
      endedTitle: "La demo ha terminado",
      endedReadOnly: "Los datos de ejemplo se restablecen con regularidad.",
      endedSandbox: "Los datos de ejemplo se restablecen con regularidad; su propio trabajo en la demo se elimina.",
      restart: "Iniciar una nueva demo",
    },
    // 0.32.0 — docs/billing-harmonization.md §7, §10 and §12.24: "plan" is what is bought
    // (Free, Pro), "suscripción" the standing arrangement and the settings group. "Usted".
    billing: {
      group: "Suscripción",
      plans: "Planes",
      interval: "Periodo de facturación",
      yearly: "Anual",
      monthly: "Mensual",
      // As `currency.currency`.
      currency: "Moneda",
      perYear: "al año",
      perMonth: "al mes",
      vatIncluded: "IVA incluido",
      free: "Gratis",
      notOffered: "No disponible para este periodo de facturación",
      // As `progressBar.unlimited`.
      unlimited: "Ilimitado",
      limits: "Límites",
      features: "Incluido",
      current: "Plan actual",
      choose: (plan) => `Elegir ${plan}`,
      upgrade: (plan) => `Mejorar a ${plan}`,
      downgrade: (plan) => `Cambiar a ${plan}`,
      isCurrent: "Este es su plan actual.",
      pickFirst: "Elija primero un plan.",
      // Agreeing with "suscripción"; "caducada", as `invitations.status.expired`.
      status: {
        trialing: "Prueba",
        active: "Activa",
        past_due: "Pago vencido",
        canceled: "Cancelada",
        expired: "Caducada",
        comped: "De cortesía",
      },
      // 0.55 (§7, Marcel 2026-11-04): the standing line; `ended` is the first sentence of
      // `planEnded`, "no se ha completado" as `paymentFailedAskBuyer`.
      standing: {
        ended: "Su plan ha terminado.",
        pastDue: "El pago no se ha completado y lo estamos reintentando. Mientras tanto, su plan sigue activo.",
        trialUntil: (date) => `Prueba hasta el ${date}`,
        freeUntil: (date) => `Gratis hasta el ${date}`,
        free: "Gratis, sin fecha de finalización",
        endsOn: (date) => `Termina el ${date}`,
        renewsOn: (date) => `Se renueva el ${date}`,
      },
      trialEnding: (days) =>
        `Su periodo de prueba termina ${inDays(days)}. Después podrá seguir viéndolo todo, pero necesitará un plan para hacer cambios.`,
      grantEnding: (days) =>
        `Su acceso gratuito termina ${inDays(days)}. Después podrá seguir viéndolo todo, pero necesitará un plan para hacer cambios.`,
      paymentFailed: "Su último pago no se ha completado. Actualice su método de pago para conservar su plan.",
      planEnded:
        "Su plan ha terminado. Puede seguir viendo y exportando todo; elija un plan para volver a hacer cambios.",
      // Never why: the owner's payment status is the owner's personal data (§12.6).
      guestReadOnly: (item) =>
        item
          ? `«${item}» es de solo lectura por ahora; su propietario puede levantar esa restricción.`
          : "Esto es de solo lectura por ahora; su propietario puede levantar esa restricción.",
      processing: "Su pago se está procesando. Su plan empieza en cuanto se confirme; esta página se actualiza sola.",
      choosePlan: "Elegir un plan",
      updatePayment: "Actualizar el método de pago",
      // 0.42 (§16.7 A): for an admin who isn't the buyer.
      paymentFailedAskBuyer: (buyer) =>
        buyer
          ? `El pago no se ha completado. ${buyer} puede actualizar el método de pago.`
          : "El pago no se ha completado. El administrador que contrató la suscripción puede actualizar el método de pago.",
      checkAgain: "Volver a comprobar",
      lockReason: "Su plan ha terminado. Elija un plan para volver a hacer cambios.",
      // As `characterCount.limitReached` ("Límite de caracteres alcanzado").
      limitReached: "Límite del plan alcanzado",
      limitUpgrade: "Para añadir más, elija un plan con un límite mayor.",
      limitContact: "Para añadir más, pídanos un límite mayor.",
      askForMore: "Pedir más",
      // Both figures arrive formatted; "de", as `characterCount.count`.
      usage: (used, limit) => `${used} de ${limit}`,
      contactSubject: (dimension) => `Límite del plan: ${dimension}`,
      // The toast's figure line (§14.11) and the plan change's over-limit lines (§14.12).
      limitUsageLine: (dimension, used, limit) => `${dimension}: ${used} de ${limit}`,
      manage: "Pagos y facturas",
      cancel: "Cancelar la suscripción",
      // §14.5: no customer at the provider yet, so no portal to open.
      notAtProvider:
        "Todavía no hay nada que gestionar. Los pagos y las facturas aparecerán aquí cuando tenga un plan de pago.",
      // §14.4: the pay page's lines, built into its bundle. "Usted".
      payOpening: "Abriendo el pago seguro…",
      payNothing: "Aquí no hay nada que pagar. Para elegir un plan, vuelva a la aplicación.",
      payFailed: "No se ha podido abrir el pago. Vuelva atrás e inténtelo de nuevo en un momento.",
      payBack: "El pago se ha cerrado. Puede volver atrás o recargar esta página para abrirlo de nuevo.",
      payDone: "Pago completado. Puede cerrar esta página.",
      // 0.39 (§15.2.10): PlanSwitchConfirm.
      switchTitle: "Cambiar de plan",
      switchFromTo: (from, to) => `De ${from} a ${to}`,
      switchChargedNow: "Cargo ahora",
      switchCredited: "Abonado a sus próximos cargos",
      switchNextCharge: (date) => `Próximo cargo el ${date}`,
      switchConfirm: "Cambiar de plan",
      // 0.42 (§16): the portal for the buyer only, the in-app cancel, the grant warning.
      buyerHolds: (buyer) =>
        buyer
          ? `El método de pago y las facturas los gestiona ${buyer}, que contrató la suscripción.`
          : "El método de pago y las facturas los gestiona el administrador que contrató la suscripción.",
      cancelConfirmTitle: "Cancelar la suscripción",
      cancelConfirmBody: (date) => `Su suscripción termina el ${date}. Hasta entonces, todo funciona como antes.`,
      cancelConfirmAction: "Cancelar ahora la suscripción",
      keepSubscription: "Mantener la suscripción",
      portalOpensNewTab: (provider, app) =>
        `Los pagos y las facturas se abren en ${provider} en una pestaña nueva; ${app ? `${app} sigue abierto aquí` : "esta página sigue abierta"}.`,
      grantWarningTitle: "Su acceso gratuito continúa",
      grantWarningBody:
        "Su acceso gratuito no tiene fecha de fin. Mientras dure, una compra no cambia su plan: pagaría por un plan que no se aplica.",
      grantWarningAction: "Comprar de todos modos",
      waitingChanges: (count) => `${n(count)} ${plural(count, "cambio", "cambios")} a la espera de un plan`,
      // "Descartar", as `wizard.cancelConfirmLabel`.
      discardWaiting: "Descartar los cambios en espera",
      notConfigured: "Los pagos aún no están configurados. Inténtelo de nuevo más tarde.",
      disabled: "Las suscripciones no están disponibles aquí.",
      // §14.2: server-kit 0.7's refusals. "Pagos y facturas", as `manage`. "Usted".
      providerUnavailable:
        "El proveedor de pagos no está disponible en este momento. Inténtelo de nuevo en un momento.",
      alreadySubscribed: "Ya tiene una suscripción. Cambie de plan más arriba.",
      planNotSold: "Este plan no está disponible para ese periodo de facturación o esa moneda. Elija otro.",
      // 0.39 (§15.2.10): the plan switch's refusals.
      notSubscribed: "No hay ninguna suscripción activa que cambiar. Elija un plan para suscribirse.",
      planUnchanged: "Ese ya es su plan. Elija otro plan u otro periodo de facturación.",
    },
    // 0.33.0 — docs/billing-harmonization.md §14.12: the operator's plan parts, "plan" as
    // in `billing`. "Usted".
    planChange: {
      column: "Plan",
      title: "Cambiar de plan",
      confirm: "Cambiar de plan",
      plan: "Plan",
      current: (plan) => `Plan actual: ${plan}`,
      keepsItems: "Un plan más pequeño solo impide crear más; no se elimina nada.",
      until: "Gratis hasta el",
      untilHint: "Déjelo vacío para que no tenga fin. Una beta en curso conserva su propio fin.",
      needsChange: "Elija otro plan o una fecha de fin.",
      changed: (from, to) => `Plan cambiado de ${from} a ${to}.`,
      set: (to) => `Plan establecido en ${to}.`,
      keptBeta: "La beta conserva su fin; solo ha cambiado el plan.",
      untilDone: (date) => `Gratis hasta el ${date}.`,
      overLimit: "Por encima del límite del nuevo plan: no se elimina nada, los elementos nuevos quedan bloqueados.",
      // Figures formatted; "de", as `billing.usage`. The app's word follows the limit,
      // in its form (0.33.1): "1 de 1 presupuesto", "1 de 5 presupuestos".
      usageOf: (used, limit, dimension) => `${used} de ${limit} ${dimension}`,
    },
    // 0.32.0 — docs/text-size-harmonization.md §6: the text-size and contrast settings in
    // the "Apariencia" group.
    appearance: {
      textSize: "Tamaño del texto",
      textSizeHelp: "Letras más grandes y un diseño que les hace sitio.",
      textSizes: { normal: "Normal", large: "Grande", xlarge: "Muy grande" },
      contrast: "Contraste",
      contrastHelp:
        "El contraste aumentado oscurece los textos tenues y las líneas, y engrosa los marcos de foco. «Sistema» sigue el ajuste de este dispositivo.",
      contrastModes: { system: "Sistema", standard: "Estándar", more: "Aumentado" },
      saveFailed: "No se ha podido guardar en su cuenta. En este dispositivo se aplica igualmente.",
      // 0.46: DateFormatSetting (keksdose's words where it has them).
      dateFormat: "Formato de fecha",
      dateFormatHelp:
        "Cómo se escriben las fechas en toda la app. Independiente del idioma de la interfaz: puede leer la app en inglés y ver igualmente las fechas en formato alemán.",
      dateFormatAuto: "Seguir el idioma",
      // 0.46: AccountMenuTextSize (keksdose live #426).
      textSmaller: "Texto más pequeño",
      textLarger: "Texto más grande",
    },
    // 0.36.0 — docs/settings-harmonization.md §11.3: resetting this device's settings, the
    // last card of "Apariencia". "Restablecer", as a phone's own settings say it.
    deviceReset: {
      title: "Restablecer este dispositivo",
      description:
        "Devuelve a sus valores predeterminados el aspecto de este dispositivo y la vista en que quedaron sus tablas y paneles. Su cuenta, sus datos y su inicio de sesión no se tocan.",
      action: "Restablecer los ajustes de este dispositivo",
      confirmTitle: "¿Restablecer los ajustes de este dispositivo?",
      confirmBody:
        "El tema, los colores, el tamaño del texto, el contraste y el idioma vuelven aquí a sus valores predeterminados, y las tablas y los paneles se abren como la primera vez. Si su cuenta tiene un idioma, un tamaño de texto o un contraste, este dispositivo vuelve a seguirlo. Su cuenta y sus otros dispositivos quedan como están.",
      confirmAction: "Restablecer",
      done: "Los ajustes de este dispositivo han vuelto a sus valores predeterminados.",
      keywords: "restablecer predeterminado valores dispositivo restaurar apariencia tablas diseño",
    },
    // 0.71 — FeatureLevelSetting.
    featureLevel: {
      title: "Funciones",
      description: "Cuánto muestra la aplicación. Lo que ya contiene sus datos sigue visible.",
      level: "Nivel",
      areas: "Áreas",
      areasHint: "Un área se muestra en todos los niveles; el nivel decide cuánto de ella.",
      saveFailed: "No se ha podido guardar su elección. Inténtelo de nuevo.",
      keywords: "sencillo avanzado funciones nivel áreas",
    },
    // 0.71 — OnboardingChecklist (keksdose's setup checklist).
    onboarding: {
      title: "Primeros pasos",
      progress: (done, total) => `${n(done)} de ${n(total)} hecho${done === 1 ? "" : "s"}`,
      start: "Empezar",
      doneStep: "hecho",
      openStep: "pendiente",
      dismiss: "Ocultar",
    },
    // 0.61 — SwipeSetting (keksdose's Settings → Interaction). Not reviewed by a native
    // speaker yet.
    swipeSetting: {
      title: "Gestos de deslizamiento",
      description:
        "Cómo responden las filas de las listas a un arrastre horizontal: con el dedo o arrastrando con el ratón.",
      surfacePicker: "Qué lista",
      surfaces: { feedback: "Comentarios", translationReview: "Traducciones" },
      right: "Deslizar a la derecha",
      left: "Deslizar a la izquierda",
      primary: "Deslizamiento corto",
      secondary: "Deslizamiento largo",
      none: "— ninguna —",
      nextStatus: "Siguiente estado",
      help: "Un arrastre corto ejecuta la primera acción; arrastrar más lejos ejecuta la segunda. Si una fila no puede realizar una acción, esta se omite y la siguiente ocupa su lugar.",
      saveDefault: "Establecer como mis valores predeterminados",
      reset: "Restablecer los valores predeterminados",
      resetMine: "Volver a mis valores predeterminados",
      defaultSaved: "Restablecer vuelve ahora a los valores predeterminados que guardó.",
      resetShipped: "Restaurar los valores de fábrica",
      keywords: "deslizar deslizamiento gesto arrastrar izquierda derecha corto largo filas listas",
    },
    rowActions: {
      actions: "Acciones",
      actionsFor: (name) => `Acciones de ${name}`,
      confirmTitle: (action, name) => (name ? `¿${action} «${name}»?` : `¿${action}?`),
      confirmBody: "Esta acción no se puede deshacer.",
    },
    appShellMore: {
      more: "Más",
      moreTitle: "Más páginas",
      overview: "Resumen",
    },
    // 0.42.0 — docs/admin-harmonization.md §3.1: the admin area's shared words. "Usted",
    // as the rest of the catalogue.
    mailTestCard: {
      title: "Correo de prueba",
      description:
        "Envía un correo a su propia dirección, por el mismo transporte con el que esta instalación envía todo su correo.",
      transport: (backend) => `Transporte: ${backend}`,
      action: "Enviarme un correo de prueba",
      sent: (address) => `Enviado a ${address}. Revise la bandeja de entrada.`,
      console: "El transporte de consola solo registra el correo; no se ha enviado nada.",
      failed: "No se pudo enviar. El registro del servidor tiene la respuesta del proveedor.",
      rateLimited,
      keywords: "correo prueba email e-mail transporte smtp resend consola enviar entrega",
    },
    adminArea: {
      title: "Administración",
      waiting: (count) => `${n(count)} ${plural(count, "pendiente", "pendientes")}`,
      waitingLabel: (label, count) => `${label}, ${n(count)} ${plural(count, "pendiente", "pendientes")}`,
      forbiddenTitle: "Solo para administradores",
      forbiddenBody: (appName) =>
        `Aquí es donde los administradores gestionan ${appName}. Su cuenta no puede abrir esta página.`,
      forbiddenHome: "Ir a la página de inicio",
      forbiddenReviewer: "Revisar traducciones",
      sections: {
        overview: { title: "Resumen", help: "Lo que está pendiente, de un vistazo." },
        users: { title: "Usuarios", help: "Quién tiene una cuenta y qué puede hacer cada uno." },
        invitations: {
          title: "Invitaciones",
          help: "Invite a personas por correo electrónico en su idioma; reenvíe o revoque las invitaciones aún pendientes.",
        },
        billing: { title: "Facturación", help: "El plan, el pago y las facturas." },
        activity: { title: "Actividad", help: "Lo que hicieron los administradores, lo más reciente primero." },
      },
      tiles: {
        feedbackWaiting: "Por clasificar",
        deletionRequests: "Solicitudes de eliminación",
        invitationsPending: "Invitaciones pendientes",
        users: "Usuarios",
        usersNew: (count) => `${n(count)} ${plural(count, "nuevo", "nuevos")} en 7 días`,
        awaitingVerdict: "Pendientes de veredicto",
        awaitingVerdictHint: "Respondidos, a la espera de que usted o quien lo informó confirme la solución",
        releasedForWork: "Listos para trabajar",
        releasedForWorkHint: "Listos, con revisión solicitada o en curso",
      },
      overviewError: "No se pudo cargar el resumen.",
      retry: "Reintentar",
      tools: "Herramientas",
    },
    // 0.42.0 — docs/top-bar-harmonization.md §3.1: the top bar's shared parts; "plan" as
    // `billing`, "usted" as the rest of the catalogue.
    topBarParts: {
      tours: {
        menu: "Visitas guiadas",
        newDot: "Visitas nuevas",
        thisPage: "En esta página",
        newTours: "Visitas nuevas",
        allTours: "Todas las visitas…",
        badgeNew: "Nuevo",
        completed: "Completada",
        badgeUpdated: "Actualizado",
        updatedDot: "Visitas actualizadas",
        newAndUpdated: "Nuevas y actualizadas",
      },
      sync: {
        blocked: (count) =>
          `${n(count)} ${plural(count, "cambio no se puede enviar", "cambios no se pueden enviar")} desde este dispositivo`,
        offline: "Sin conexión: los cambios se guardan en este dispositivo y se sincronizarán al volver a conectarse",
        refused: "El servidor rechazó la última sincronización",
        syncing: "Sincronizando…",
        pending: (count) => `${n(count)} ${plural(count, "cambio", "cambios")} a la espera de sincronizarse`,
        syncedAt: (time) => `Sincronizado a las ${time}`,
        idle: "Al día",
        syncHint: "Toque para sincronizar ahora",
        offlineHint: "no hay nada que sincronizar sin conexión",
        withHint: (state, hint) => `${state} — ${hint}`,
        scoped: (scope, state) => `${scope}: ${state}`,
        offlineShort: "Sin conexión",
        syncingShort: "Sincronizando…",
        waitingShort: (count) => `${n(count)} en espera`,
        refusedShort: "Sin sincronizar",
        offlineUnsaved: "Sin conexión: los cambios no se pueden guardar hasta que vuelva a conectarse",
        saving: "Guardando…",
        waitingForTab: "Esperando a que otra pestaña termine de sincronizar",
        waitingForTabShort: "Esperando pestaña",
      },
      dev: {
        menu: "Herramientas de desarrollo",
        overridesOn: "Anulaciones activas",
        roleHeading: "Dev · rol",
        plan: (value) => `Plan: ${value}`,
        planHeading: "Dev · plan",
        backTo: (role) => `Volver a ${role}`,
        billingOff: "La facturación está desactivada en local: los planes no cambian nada",
      },
    },
    // 0.66: TopBarNav — the page links' landmark (no word for "navigation": a screen
    // reader adds the role) and the menu button they fold into.
    topBarNav: {
      navigation: "Páginas",
      menu: "Menú",
    },
    // 0.45.0 — docs/local-first-harmonization.md §1.6 (`@eifi1/ui-kit/offline`): keksdose's
    // reviewed words (nav.logout_queued_*, pwa.*) where it has the language.
    signOutPending: {
      title: "Algunos cambios aún no se han guardado en el servidor",
      lost: (count) =>
        count === 1
          ? `${n(count)} cambio sigue pendiente de sincronizar. Al cerrar sesión se borra la copia de este dispositivo, y es la única.`
          : `${n(count)} cambios siguen pendientes de sincronizar. Al cerrar sesión se borra la copia de este dispositivo, y es la única.`,
      kept: (count) =>
        count === 1
          ? `${n(count)} cambio sigue pendiente de sincronizar. Se queda en este dispositivo para usted y se sincronizará la próxima vez que inicie sesión aquí.`
          : `${n(count)} cambios siguen pendientes de sincronizar. Se quedan en este dispositivo para usted y se sincronizarán la próxima vez que inicie sesión aquí.`,
      syncNow: "Sincronizar ahora",
      signOutAnyway: "Cerrar sesión de todos modos",
      discardWaiting: "Descartar los cambios en espera",
      cancel: "Cancelar",
    },
    pwaUpdate: {
      updateAvailable: "Hay una nueva versión disponible.",
      reload: "Recargar",
    },
    sharedComputer: {
      label: "Este es un ordenador compartido",
      hint: "No queda ninguna copia de sus datos en este dispositivo. Las páginas solo se abren entonces con conexión.",
      idleWarning: "No ha pasado nada aquí desde hace un rato. La sesión se cerrará dentro de un minuto.",
      staySignedIn: "Mantener la sesión",
    },
    // 0.55 — docs/top-bar-harmonization.md §2.6.1: keksdose's words (sync.held_*,
    // sync.discard_held_*, sync.switch_back_held) without its budgets.
    heldChanges: {
      message: (count) =>
        count === 1
          ? `${n(count)} cambio no se puede enviar desde aquí. Se queda en este dispositivo hasta que se pueda enviar o hasta que lo descarte.`
          : `${n(count)} cambios no se pueden enviar desde aquí. Se quedan en este dispositivo hasta que se puedan enviar o hasta que los descarte.`,
      switchBack: "Volver",
      discard: "Descartar…",
      confirmTitle: (count) =>
        `¿Descartar ${n(count)} ${plural(count, "cambio que no se puede enviar", "cambios que no se pueden enviar")} desde aquí?`,
      confirmBody: (count) =>
        count === 1
          ? "No se podrá recuperar. Después, este dispositivo se sincroniza con los datos del servidor."
          : "No se podrán recuperar. Después, este dispositivo se sincroniza con los datos del servidor.",
      confirmAction: "Descartar",
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    // 0.55 (keksdose dev #638): the "suggested from" caption under a field — the kit's
    // default when the app names no source, and the button that takes the value back out.
    fieldSuggestion: {
      suggested: "Sugerido",
      clear: "Borrar",
      clearName: (field) => (field ? `Borrar la sugerencia para «${field}»` : "Borrar la sugerencia"),
    },
    // 0.55: keksdose's headings (changelog.section_*), translated; it ships no Spanish.
    releaseNotes: {
      version: (version) => `v${version}`,
      sections: {
        breaking: "Cambios incompatibles",
        added: "Novedades",
        changed: "Cambios",
        fixed: "Corregido",
        deprecated: "Obsoleto",
        removed: "Eliminado",
        security: "Seguridad",
        reverted: "Revertido",
      },
    },
    // 0.57 (keksdose SL-10): a quantity's words — "ud." (unidad), the usual abbreviation
    // for pieces (g, kg, ml, cl, dl and l are SI symbols in every language), the unit select's
    // name, and the suggestion's lead and button.
    quantity: {
      pcs: "ud.",
      unit: (field) => (field ? `Unidad para «${field}»` : "Unidad"),
      suggested: "Sugerido",
      takeSuggestion: (quantity) => `Usar ${quantity}`,
    },
    // 0.58 (keksdose SL-10): a row moved by hand — the two actions, why one is not
    // available at an end, and the move as a screen reader hears it.
    reorder: {
      moveUp: "Mover arriba",
      moveDown: "Mover abajo",
      atTop: "Ya está arriba del todo",
      atBottom: "Ya está abajo del todo",
      moved: (position, total) => `Movido a la posición ${n(position)} de ${n(total)}`,
    },
    // 0.63 (auth §12.9, server-kit 0.29): describeAccountFailure — every coded refusal of the
    // account routes; the older codes in the words the kit's forms already use for them.
    accountFailure: {
      codes: {
        invalid_credentials: "El correo electrónico o la contraseña no son correctos.",
        registration_closed:
          "Solo se pueden crear cuentas nuevas por invitación. Pida al operador que envíe una invitación a su dirección de correo electrónico.",
        email_taken: "Ya existe una cuenta con esta dirección de correo electrónico.",
        invitation_invalid: "Este enlace de invitación no es válido.",
        invitation_expired: "Esta invitación ha caducado. Pida una nueva.",
        token_invalid: "Este enlace no es válido o ha caducado.",
        token_expired: "Este enlace ha caducado. Pida uno nuevo.",
        account_inactive: "Esta cuenta está desactivada.",
        session_ended: "Su sesión ha terminado. Inicie sesión de nuevo.",
        not_signed_in: "No ha iniciado sesión. Inicie sesión, por favor.",
        admin_required: "Solo un administrador puede hacer esto.",
        password_unchanged: "La nueva contraseña es igual a la actual. Elija otra.",
        password_change_not_required: "Esta cuenta ya no necesita una nueva contraseña. Inicie sesión, por favor.",
        email_unchanged: "Esta ya es su dirección.",
        email_change_not_pending: "No hay ningún cambio de dirección pendiente.",
        mail_not_sent: "No se pudo enviar el correo. Inténtelo de nuevo más tarde.",
        passkey_refused: "No se pudo iniciar sesión con la llave de acceso.",
        passkey_registration_refused: "No se pudo añadir la llave de acceso. Inténtelo de nuevo.",
        passkey_not_found: "Esta llave de acceso ya no existe.",
        session_not_found: "Esta sesión ya ha terminado.",
        invitation_not_found: "Esta invitación ya no existe.",
        invitation_closed: "Esta invitación ya se ha aceptado o revocado.",
        invitation_scope_invalid: "La selección para esta invitación no está disponible.",
        last_admin: "Esta es la última cuenta de administrador activa. Primero haga administrador a otra persona.",
        self_action: "No puede hacer esto con su propia cuenta.",
        other_companies:
          "Esta cuenta también pertenece a otras empresas, así que solo el operador de la plataforma puede hacer esto. En su lugar, puede quitarla de esta empresa.",
        household_has_members:
          "Su hogar tiene otros miembros, así que la cuenta no se puede eliminar aquí. Escriba al operador.",
        confirmation_required: "Confírmelo primero, por favor.",
        confirmation_mismatch: "Esta no es la dirección de su cuenta.",
        password_incorrect: "La contraseña no es correcta.",
        demo_refused: "La demo no permite hacer esto.",
        user_not_found: "Esta cuenta ya no existe.",
        role_not_grantable: "Este rol no se puede asignar aquí.",
        reviewer_is_admin: "Una cuenta de administrador no puede tener el rol de revisor. Cambie primero el rol.",
        email_already_verified: "Esta dirección ya está confirmada.",
        deletion_not_requested: "Esta cuenta no ha pedido su eliminación, o sigue activa.",
        two_factor_invalid:
          "Este código no es correcto o ya se ha usado. Introduzca el código que muestra ahora su app de autenticación.",
        two_factor_unavailable:
          "El inicio de sesión en dos pasos no está disponible en este servidor ahora mismo. Su app de autenticación funciona bien. Vuelva a intentarlo más tarde.",
        two_factor_not_pending: "Ninguna configuración espera un código. Vuelva a iniciar la configuración.",
        two_factor_not_enabled: "La verificación en dos pasos está desactivada para esta cuenta. Configúrela primero.",
      },
      offline: "No se puede conectar con el servidor. Compruebe su conexión e inténtelo de nuevo.",
      timeout: "El servidor ha tardado demasiado en responder. Inténtelo de nuevo.",
      server: "Algo ha fallado en el servidor. Inténtelo de nuevo más tarde.",
      rateLimited,
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    // 0.64 (auth §12.9): AccountUserRosterSection — the roster's actions, the question each
    // asks and what it says once done.
    accountRoster: {
      search: "Buscar cuentas",
      consoleMail:
        "Este servidor no envía correos: cada uno va a su registro. Tras una acción de correo, su enlace aparece aquí para que lo haga llegar.",
      mailLink: (email) => `El enlace para ${email}, para hacerlo llegar:`,
      onlyDeletions: "Solo las cuentas que han pedido su eliminación.",
      showEverybody: "Mostrar todas",
      reviews: "Idiomas que revisa",
      sendVerification: "Reenviar el correo de confirmación",
      verificationSent: (email) => `Correo de confirmación enviado a ${email}.`,
      sendReset: "Enviar un correo de restablecimiento de contraseña",
      resetSent: (email) => `Correo de restablecimiento de contraseña enviado a ${email}.`,
      requirePasswordChange: "Exigir una nueva contraseña",
      requirePasswordChangeTitle: (name) => `¿Exigir una nueva contraseña a ${name}?`,
      requirePasswordChangeBody:
        "En el próximo inicio de sesión, la cuenta deberá elegir primero una nueva contraseña. Todas las sesiones de la cuenta terminan de inmediato.",
      passwordChangeRequired: (email) => `${email} deberá elegir una nueva contraseña en el próximo inicio de sesión.`,
      withdrawPasswordChange: "Retirar la exigencia de nueva contraseña",
      passwordChangeWithdrawn: (email) => `${email} ya no tiene que elegir una nueva contraseña.`,
      reviewer: "Revisión de traducciones",
      reviewerTitle: (name) => `Qué revisa ${name}`,
      reviewerSet: (email, languages) => `${email} revisa ahora: ${languages}.`,
      reviewerRemoved: (email) => `${email} ya no revisa traducciones.`,
      changeRole: "Cambiar el rol",
      roleTitle: (name, role) => `¿Cambiar el rol de ${name} a «${role}»?`,
      roleBody: "Lo que la cuenta puede hacer cambia de inmediato, desde su próxima solicitud.",
      roleToAdminBody:
        "Con derechos de administrador, la cuenta puede gestionar todas las cuentas y la configuración de la aplicación, de inmediato, desde su próxima solicitud.",
      roleFromAdminBody: "La cuenta pierde sus derechos de administrador de inmediato, desde su próxima solicitud.",
      // 0.64: an administrator's reset of another account's second factor.
      resetTwoFactor: "Restablecer la verificación en dos pasos",
      resetTwoFactorTitle: (name) => `¿Restablecer la verificación en dos pasos de ${name}?`,
      resetTwoFactorBody:
        "La cuenta iniciará sesión solo con su contraseña o una clave de acceso y recibirá un correo. Podrá configurarla de nuevo.",
      twoFactorReset: (email) => `Se ha restablecido la verificación en dos pasos de ${email}.`,
      roleChanged: (email, role) => `${email} tiene ahora el rol «${role}».`,
      deactivate: "Desactivar",
      deactivateTitle: (name) => `¿Desactivar a ${name}?`,
      deactivateBody:
        "La cuenta se cierra en todas partes y ya no puede iniciar sesión. No se elimina nada, y se puede reactivar.",
      deactivated: (email) => `${email} está desactivada.`,
      reactivate: "Reactivar",
      reactivateTitle: (name) => `¿Reactivar a ${name}?`,
      reactivated: (email) => `${email} vuelve a estar activa.`,
      cancelDeletion: "Cancelar la eliminación",
      cancelDeletionTitle: (name) => `¿Conservar la cuenta de ${name}?`,
      deletionCancelled: (email) => `${email} se conserva y vuelve a estar activa.`,
      erase: "Borrar ahora",
      eraseTitle: (name) => `¿Borrar ahora la cuenta de ${name}?`,
      eraseBody: "La cuenta y lo que contiene se borran para siempre. El registro solo conserva su dirección.",
      erased: (email) => `${email} está borrada.`,
    },
    // 0.64 (auth §12.9): AccountTranslationReview — the review page's heading, its empty
    // state and the source filter's words.
    accountTranslations: {
      title: "Revisar traducciones",
      description:
        "Lea cada texto en su idioma junto a la referencia y apruébelo o indique qué debe cambiar. Las correcciones se exportan para un desarrollador; aquí los textos no cambian.",
      saved: "Guardado",
      cleared: "Marcado como no revisado",
      noAccess: "No hay idiomas que revisar",
      noAccessHint: "Un administrador asigna los idiomas que usted revisa. Pregúntele si esperaba ver alguno aquí.",
      sourceApp: "Textos de esta aplicación",
      sourceKit: "Componentes compartidos",
    },
    // 0.64 (server-kit 0.32's opt-in teams): AccountTeamsSection and AccountTeamsPage — the
    // admin's list and a member's page, their questions, counts and a team's refusals.
    accountTeams: {
      title: "Equipos",
      pageHint:
        "Los equipos a los que pertenece. Todo lo que se comparte con un equipo se comparte con todos sus miembros mientras formen parte de él. Los responsables añaden y quitan miembros e invitan a quien aún no tiene cuenta; los administradores crean equipos y nombran a los responsables.",
      adminHelp: "Grupos con los que compartir y quién los gestiona.",
      adminHint:
        "Un equipo es alguien con quien compartir, no alguien que posee: una concesión a un equipo llega a todos sus miembros y se va con quien se marcha. Usted nombra a los responsables, que después añaden y quitan miembros por sí mismos.",
      none: "No pertenece a ningún equipo.",
      noneAdmin: "Aún no hay equipos.",
      youManage: "Usted gestiona este equipo.",
      youAreIn: "Usted es miembro.",
      name: "Nombre del equipo",
      create: "Crear equipo",
      created: (name) => `Equipo ${name} creado.`,
      rename: "Cambiar nombre",
      renameTitle: (name) => `Cambiar el nombre del equipo ${name}`,
      renamed: (name) => `El equipo se llama ahora ${name}.`,
      delete: "Eliminar equipo",
      deleteTitle: (name) => `¿Eliminar el equipo ${name}?`,
      deleteBody:
        "Todo lo que se compartía con el equipo deja de compartirse con sus miembros de inmediato. Su propio trabajo no se ve afectado.",
      deleteGoes: (list) => `Lo que se va con él: ${list}.`,
      deleted: (name) => `El equipo ${name} se ha eliminado.`,
      countMembers: (count) => `${n(count)} ${plural(count, "miembro", "miembros")}`,
      countGrants: (count) => `${n(count)} ${plural(count, "elemento compartido", "elementos compartidos")}`,
      countInvitations: (count) => `${n(count)} ${plural(count, "invitación", "invitaciones")}`,
      members: "Miembros",
      managers: "Responsables",
      invitedTitle: "Invitados",
      nobody: "Todavía no hay nadie.",
      roles: { member: "Miembro", manager: "Responsable" },
      roleOf: (name) => `Rol de ${name} en el equipo`,
      roleLabel: "Como",
      remove: (name) => `Quitar a ${name}`,
      removeShort: "Quitar",
      removeTitle: (name, team) => `¿Quitar a ${name} de ${team}?`,
      removeBody:
        "Todo lo que se compartía con el equipo deja de compartirse con esa persona en su próxima solicitud. Su propio trabajo no se ve afectado.",
      addEmail: "Añadir por dirección de correo",
      add: "Añadir",
      added: (email, team) => `${email} está ahora en ${team}.`,
      removed: (name, team) => `${name} ya no está en ${team}.`,
      invited: (email, team) => `${email} aún no tiene cuenta: va de camino una invitación al equipo ${team}.`,
      invitedNotSent: (email) => `${email} aún no tiene cuenta y no se pudo enviar la invitación: reenvíela.`,
      withdraw: (email) => `Retirar la invitación de ${email}`,
      withdrawShort: "Retirar",
      withdrawTitle: (email) => `¿Retirar la invitación de ${email}?`,
      withdrawBody: "El enlace deja de funcionar. Una cuenta ya creada con él se conserva.",
      codes: {
        team_not_found: "Este equipo ya no existe, o usted ya no lo gestiona.",
        team_name_taken: (name) => `Ya existe un equipo llamado ${name}.`,
        team_changed: (name) =>
          `El equipo ${name} se modificó después de que usted lo abriera. Ahora muestra el cambio; inténtelo de nuevo.`,
        manager_named_by_admin: "Solo un administrador nombra a los responsables de un equipo.",
        manager_kept_by_admin: (email) =>
          `${email} es responsable de este equipo; solo un administrador puede cambiarlo.`,
        manager_removed_by_admin: "Solo un administrador quita al responsable de un equipo.",
      },
    },
    // 0.67: `describeApiFailure` (kit round A, A14). The words it shares with `accountFailure`
    // are that namespace's; the rest is Kurvenschmiede's reviewed `error.status`.
    apiFailure: {
      offline: "No se puede conectar con el servidor. Compruebe su conexión e inténtelo de nuevo.",
      timeout: "El servidor ha tardado demasiado en responder. Inténtelo de nuevo.",
      sessionEnded: "Su sesión ha terminado. Inicie sesión de nuevo.",
      forbidden: "No tiene permiso para hacer eso.",
      notFound: "Eso ya no existe; puede que alguien lo haya eliminado.",
      conflict: "Otra persona lo modificó antes.",
      tooLarge: "El archivo es demasiado grande.",
      rateLimited,
      server: "Algo ha fallado en el servidor. Inténtelo de nuevo más tarde.",
      rejected: (status) => `El servidor lo rechazó (${status}).`,
      withId: (message, id) => `${message} (referencia ${id})`,
      andMore: (message, count) => `${message} — y ${n(count)} ${plural(count, "problema más", "problemas más")}`,
      failed: "No ha funcionado. Inténtelo de nuevo.",
    },
    // 0.67: `QueryState` and `CardPending` (kit round A, A17) — the error boundary's and the
    // feedback page's words for the same two cards.
    queryState: {
      offlineTitle: "Sin conexión",
      offlineHint: "Se necesita conexión. Se cargará en cuanto vuelva a estar en línea.",
      failed: "No se pudo cargar.",
      retry: "Reintentar",
    },
    // 0.68: `useLeaveGuard` (keksdose's unsaved-changes guard, kit round B) — the question
    // before a Back throws edits away.
    leaveGuard: {
      confirm: "¿Descartar los cambios sin guardar?",
    },
    // 0.68: the undo journal (keksdose's, kit round B) — its failure toasts; the buttons are
    // `toast.undo` and `toast.redo`.
    undoJournal: {
      undoFailed: "No se pudo deshacer: no se ha restaurado nada.",
      redoFailed: "No se pudo rehacer.",
    },
    // 0.68: `WhatsNewDialog` (keksdose's what's-new dialog, kit round B) — its heading, the line
    // under it, the switch and the two buttons.
    whatsNew: {
      title: (version) => `Novedades de la v${version}`,
      since: (version) => `Cambios desde la v${version}, la última versión que usó este dispositivo.`,
      latest: "Las versiones más recientes.",
      dontShowAgain: "No mostrar tras las próximas actualizaciones",
      allReleases: "Todas las versiones",
      close: "Cerrar",
    },
    // 0.68: `RunPauseButton` and `RestartButton` (kit round B) — Staunlabor's reviewed
    // `experiments.play.*`; 0.68.1 `start`, the first press of an animation that starts paused.
    playControls: {
      start: "Empezar",
      run: "Seguir",
      pause: "Pausa",
      restart: "Empezar de nuevo",
    },
    // 0.68: `Equation` (`@eifi1/ui-kit/math`) — Staunlabor's `experiments.equation.symbols`.
    equation: {
      symbols: "Qué significan los símbolos",
    },
    // 0.74: `ProcessSteps`.
    processSteps: {
      states: {
        done: "hecho",
        active: "en curso",
        warning: "abierto con un problema",
        halted: "detenido",
        skipped: "no alcanzado",
        pending: "pendiente",
      },
      summary: (done, total) => `${n(done)} de ${n(total)} hechos`,
      stepState: (step, state) => `${step}: ${state}`,
      separator: ", ",
    },
    // 0.74: `LiveStatus`, a live stream's state.
    liveStatus: {
      live: "En directo",
      connecting: "Conectando…",
      disconnected: "Sin conexión en directo",
    },
    code: {
      region: "Código",
      highlighted: (from, to) =>
        from === to ? `Línea ${n(from)} resaltada` : `Líneas ${n(from)} a ${n(to)} resaltadas`,
      removed: "eliminada",
      added: "añadida",
      summary: (removed, added) =>
        `${n(removed)} ${plural(removed, "línea eliminada", "líneas eliminadas")}, ${n(added)} ${plural(added, "añadida", "añadidas")}`,
      noChanges: "Sin cambios: las dos versiones son iguales.",
      showUnchanged: (count) => `Mostrar ${n(count)} ${plural(count, "línea sin cambios", "líneas sin cambios")}`,
    },
  };
}

export const UI_KIT_LABELS_ES: UiKitLabels = uiKitLabelsEs();
