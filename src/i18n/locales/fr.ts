import { formatFileSize } from "../kit-labels";
import type { UiKitLabels } from "../kit-labels";

/**
 * The kit's words in French: every namespace of {@link UiKitLabels}, for
 * `<UiKitProvider labels={UI_KIT_LABELS_FR}>`.
 *
 * Self-contained on purpose — nothing but the kit's own `formatFileSize` — so it works
 * as a starting point to copy and adjust. Counts and sizes are formatted with
 * `fr-FR` digits; {@link uiKitLabelsFr} takes another number locale
 * (e.g. `"de-CH"` for 1’234) without touching the words.
 */
export function uiKitLabelsFr(numberLocale = "fr-FR"): UiKitLabels {
  const num = new Intl.NumberFormat(numberLocale);
  const n = (value: number) => num.format(value);
  const plural = (count: number, one: string, many: string) => (count < 2 ? one : many);
  // 0.30.0 — a throttled request (HTTP 429), as `englishRateLimited` in
  // src/auth/auth-errors-labels.ts: no wait → "un instant", under a minute → seconds, else
  // minutes rounded up. kastlan's reviewed "auth.throttled" is the sentence without one.
  const wait = (seconds: number) =>
    seconds < 60 ? `${n(Math.ceil(seconds))}\u00a0s` : `${n(Math.ceil(seconds / 60))}\u00a0min`;
  const rateLimited = (seconds?: number) =>
    !seconds || seconds <= 0
      ? "Trop de tentatives. Veuillez patienter un instant, puis réessayer."
      : `Trop de tentatives. Réessayez dans ${wait(seconds)}.`;
  // 0.32.0 — when a trial or a grant ends, as `inDays` in src/billing/billing-labels.ts:
  // 0 (or less) is today, 1 tomorrow.
  const inDays = (days: number) =>
    days <= 0 ? "aujourd’hui" : days === 1 ? "demain" : `dans ${n(days)} ${plural(days, "jour", "jours")}`;

  return {
    feedbackAttachment: {
      attachmentAdd: "Ajouter une pièce jointe",
      attachmentCapture: "Capturer l’écran",
      attachmentPaste:
        "…ou collez une capture d’écran directement depuis le presse-papiers, pour ne montrer qu’un détail plutôt que toute la page.",
      attachmentRemove: "Retirer la pièce jointe",
      attachmentList: "Pièces jointes",
      attachmentScreenshot: "Capture d’écran",
      attachmentRemoveFile: (name) => `Retirer ${name}`,
      attachmentLimit: (max) =>
        plural(
          max,
          `${n(max)} pièce jointe au maximum — retirez-la pour en ajouter une autre.`,
          `${n(max)} pièces jointes au maximum — retirez-en une pour en ajouter une autre.`,
        ),
      attachmentUploading: "Envoi en cours…",
      attachmentUploadFailed: (name) => `«\u202f${name}\u202f» n’a pas pu être envoyé`,
    },
    feedbackDialog: {
      title: "Envoyer un retour",
      category: "Catégorie",
      subject: "Objet",
      body: "Que s’est-il passé\u202f?",
      bodyOptional: "Que s’est-il passé\u202f? (facultatif)",
      attachment: "Pièce jointe",
      submitHint: (apple) => (apple ? "⌘ Entrée pour envoyer" : "Ctrl+Entrée pour envoyer"),
      cancel: "Annuler",
      save: "Envoyer",
      publicNotice: "Les autres personnes verront le titre et le texte (jamais vos captures d’écran ni vos fichiers).",
    },
    feedbackThread: {
      thread: "Commentaires",
      empty: "Aucun commentaire pour l’instant",
      loading: "Chargement des commentaires…",
      you: "Vous",
      staff: "Équipe",
      attachments: "Pièces jointes",
    },
    feedbackComposer: {
      field: "Écrire un commentaire",
      placeholder: "Écrire un commentaire…",
      send: "Envoyer",
      sendHint: (modifier) => `${modifier} + Entrée pour envoyer`,
      sendHintEnter: "Entrée pour envoyer, Maj + Entrée pour aller à la ligne",
    },
    // 0.27.0. "Retour" for feedback, as `feedbackDialog`; "reprise" for rework.
    feedbackStatus: {
      OPEN: "Ouvert",
      READY: "Prêt à implémenter",
      REWORK: "Reprise demandée",
      IN_PROGRESS: "En cours",
      IN_EVALUATION: "En évaluation",
      NEEDS_LIVE_TEST: "À tester en production",
      POSTPONED: "Reporté",
      DONE: "Terminé",
      WONT_DO: "Ne sera pas traité",
    },
    feedbackCategory: {
      CRASH: "Plantage",
      BUG: "Bug",
      IDEA: "Idée",
      QUESTION: "Question",
      OTHER: "Autre",
    },
    feedbackToast: {
      submitted: "Merci pour votre retour\u202f!",
      submitFailed: "Impossible d’envoyer le retour",
      attachmentUnsupported: "Seuls les images, les PDF et les fichiers texte sont acceptés",
      attachmentTooLarge: "Le fichier dépasse 10\u00a0Mo",
      attachmentTooMany: (count) =>
        `Il n’y a de place que pour ${n(count)} ${plural(count, "pièce jointe", "pièces jointes")} — les autres ont été écartées.`,
      captureFailed: "Impossible de capturer l’écran",
      updateFailed: "La modification n’a pas pu être enregistrée.",
      statusChanged: (status, title) => `Passé à «\u202f${status}\u202f»\u00a0: ${title}`,
      statusUndo: "Annuler",
      statusRestored: (status, title) => `Revenu à «\u202f${status}\u202f»\u00a0: ${title}`,
      commentFailed: "Le commentaire n’a pas pu être publié.",
      voteFailed: "Votre vote n’a pas pu être enregistré.",
      replyFailed: "La réponse n’a pas pu être envoyée.",
      legacyReworkAppend: "Cette page n’est plus à jour. Rechargez-la et réessayez.",
    },
    feedbackMenu: {
      trigger: "Envoyer un retour",
      myFeedback: "Mes retours",
      discussion: "Discussion des retours",
      inbox: "Retours reçus",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9: the public pages and the two feedback
    // notification types. "Retour" for a report, as `feedbackMenu`.
    feedbackPublic: {
      title: "Discussion des retours",
      sort: "Trier",
      sortNewest: "Plus récents",
      sortVotes: "Plus demandés",
      sortUpdated: "Mis à jour récemment",
      search: "Rechercher dans les titres",
      columnVotes: "Votes",
      total: (count) => `${n(count)} ${plural(count, "retour", "retours")}`,
      comments: (count) => `${n(count)} ${plural(count, "commentaire", "commentaires")}`,
      votes: (count) => `${n(count)} ${plural(count, "vote", "votes")}`,
      anonymous: "Une personne",
      filedBy: (name) => `De ${name}`,
      body: "Description",
      conversation: "Réponses et commentaires",
      loading: "Chargement…",
      empty: "Aucun retour pour l’instant",
      visibleToOthers: "Visible par les autres",
      visibleHint: "Les autres personnes voient le titre et le texte, jamais vos captures d’écran ni vos fichiers.",
      visibleLocked: "Seulement tant que le retour est encore ouvert.",
      page: (page) => `Page ${n(page)}`,
      // 0.61: FeedbackPublicPage — keksdose's reviewed wording, "retour" as above.
      loadFailed: "Le chargement a échoué.",
      offlineHint: "Une connexion est nécessaire. Le chargement reprendra dès que vous serez de retour en ligne.",
      rowUnavailable: (id) =>
        `Le retour #${id} n’a pas pu être ouvert. Il a peut-être été supprimé ou masqué pour les autres.`,
    },
    feedbackNotificationTypes: {
      answered: "Réponses à vos retours",
      answeredDescription: "Quand un retour que vous avez écrit ou commenté reçoit une réponse.",
      comment: "Commentaires sur les retours que vous suivez",
      commentDescription: "Quand quelqu’un commente un retour que vous avez écrit ou commenté.",
      received: "Nouveaux retours et reprises",
      receivedDescription: "Quand quelqu’un dépose un retour ou en renvoie un.",
      adminGroup: "Admin",
    },
    feedbackContext: {
      user: "Utilisateur",
      attachUrl: "Joindre l’URL de la page actuelle",
      diagnostics: "Diagnostic envoyé avec le retour",
    },
    feedbackPage: {
      title: "Retours reçus",
      myTitle: "Mes retours",
      columnId: "#",
      columnDate: "Date",
      columnCategory: "Catégorie",
      columnSubject: "Objet",
      columnUser: "Utilisateur",
      columnEmail: "E-mail",
      columnUrl: "URL",
      columnStatus: "Statut",
      columnResolved: "Résolu le",
      openPage: "Ouvrir la page",
      empty: "Aucun",
      deletedUser: "<utilisateur supprimé>",
      // An id, not a count: printed as it is, like the "#" column.
      userFallback: (id) => `utilisateur #${id}`,
      environment: (environment) => String(environment ?? "").toUpperCase(),
      reworkChip: (count) => plural(count, "Reprise", `Reprise ×${n(count)}`),
      awaitingFilter: "Seulement ce qui vous attend",
      phoneActions: "Actions sur les retours",
      // 0.57 (keksdose dev #663): the inbox's bulk bar. "Retour" as in `feedbackPublic.total`;
      // `plural` keeps 0 singular, as French does.
      bulkStatus: "Définir le statut",
      bulkCategory: "Définir la catégorie",
      bulkVisibility: "Visibilité",
      bulkPublicOn: "Visible par les autres",
      bulkPublicOff: "Non visible par les autres",
      bulkChanged: (count, value) =>
        `${n(count)} ${plural(count, "retour passé", "retours passés")} à «\u202f${value}\u202f»`,
      bulkFailed: (count) =>
        `${n(count)} ${plural(
          count,
          "retour n’a pas pu être modifié et reste sélectionné.",
          "retours n’ont pas pu être modifiés et restent sélectionnés.",
        )}`,
      bulkRestored: (count) => `${n(count)} ${plural(count, "retour rétabli", "retours rétablis")}`,
      focusIds: (count) => (count === 1 ? "Seulement ce retour" : `Seulement ces ${n(count)} retours`),
      bulkRestoreFailed: (count) =>
        `${n(count)} ${plural(count, "retour n’a pas pu être rétabli.", "retours n’ont pas pu être rétablis.")}`,
    },
    feedbackDetail: {
      subject: "Objet",
      body: "Description",
      edit: "Modifier",
      editDescription: "Modifier la description",
      save: "Enregistrer",
      cancel: "Annuler",
      url: "URL",
      copyUrl: "Copier l’URL",
      diagnostics: "Diagnostic",
      attachment: "Pièce jointe",
      download: (name) => `Télécharger ${name}`,
      downloadFailed: "La pièce jointe n’a pas pu être téléchargée.",
      outcome: "Résultat",
      replies: "Réponses",
      resolvedAt: (date) => `Résolu le ${date}`,
      rework: "Reprise",
      reworkTitle: "Renvoyer pour reprise",
      reworkSend: "Demander la reprise",
      reworkPlaceholder: "Que faut-il encore affiner\u202f? Nouvelles contraintes ou changement de cap éventuels.",
      reworkUploadFailed: "Le fichier n’a pas pu être envoyé. La demande de reprise n’a pas été transmise.",
      status: "Statut",
      note: "Note",
    },
    // 0.38.0 — docs/feedback-harmonization.md §9.15: the vote, the comment thread, the replies.
    feedbackVote: {
      vote: "Moi aussi",
      own: "Votre retour",
    },
    feedbackComments: {
      comments: "Commentaires",
      empty: "Pas encore de commentaire",
      hidden: "Masqué par un administrateur",
      hide: "Masquer",
      unhide: "Afficher",
      delete: "Supprimer",
      deleteTitle: "Supprimer ce commentaire\u202f?",
      deleteBody: "Il sera retiré pour tout le monde. Cette action est irréversible.",
      field: "Écrire un commentaire",
      placeholder: "Écrire un commentaire…",
      send: "Commenter",
    },
    feedbackReplies: {
      replies: "Réponses",
      empty: "Pas encore de réponse",
      admin: "Admin",
      statusChanged: "Statut changé en",
      field: "Écrire une réponse",
      placeholder: "Écrire une réponse…",
      reply: "Répondre",
      status: "Statut avec la réponse",
      noChange: "Aucun changement",
      nudge: "La personne qui l’a signalé n’a pas été prévenue. Ajoutez une réponse.",
    },
    accountSettings: {
      profile: {
        title: "Profil",
        email: "E-mail",
        role: "Rôle",
        memberSince: "Membre depuis",
        displayName: "Nom affiché",
        save: "Enregistrer",
        firstName: "Prénom",
        lastName: "Nom",
        lastNameOptional: "Nom (facultatif)", // 0.71: ProfileSetting lastNameRequired={false}.
        nameRequired: "Saisissez un prénom et un nom.",
        firstNameRequired: "Saisissez un prénom.", // 0.71: ProfileSetting lastNameRequired={false}.
      },
      password: {
        title: "Changer le mot de passe",
        current: "Mot de passe actuel",
        next: "Nouveau mot de passe",
        confirm: "Confirmer le nouveau mot de passe",
        submit: "Changer le mot de passe",
        tooShort: "Le nouveau mot de passe est trop court.",
        mismatch: "Les mots de passe ne correspondent pas.",
        wrongPassword: "Le mot de passe est incorrect.",
      },
      twoFactor: {
        status: "Authentification à deux facteurs",
        enabledText: "Activée",
        disabledText: "Désactivée",
        enable: "Configurer l’authentification à deux facteurs",
        scanHint: "Scannez ce code avec votre application d’authentification, puis saisissez le code affiché.",
        codeLabel: "Code de vérification",
        verify: "Vérifier et activer",
        disableSection: "Désactiver l’authentification à deux facteurs",
        password: "Mot de passe actuel",
        disable: "Désactiver",
        qrAlt: "Code QR pour votre application d’authentification",
        secretHint: "Impossible de le scanner\u202f? Saisissez plutôt cette clé dans l’application\u00a0:",
        copySecret: "Copier la clé",
        // 0.31.0: the card's title; the state ("Activée") stands beside it.
        title: "Authentification à deux facteurs",
        // 0.64 (keksdose): a lost authenticator's way back, and the accounts section's words.
        replaceTitle: "Authentificateur perdu\u202f?",
        replaceHint:
          "Saisissez le mot de passe de votre compte pour configurer un nouvel authentificateur. L’actuel continue de fonctionner jusqu’à ce que vous confirmiez le nouveau code.",
        replace: "Remplacer l’authentificateur",
        setupReauth:
          "L’authentification à deux facteurs change votre façon de vous connecter. Pour la configurer, il faut donc d’abord le mot de passe de votre compte. Vous scannez ensuite un code avec votre application d’authentification.",
        turnedOn: "Authentification à deux facteurs activée.",
        turnedOff: "Authentification à deux facteurs désactivée.",
        // 0.64: the backup codes, shown once, and how many are left.
        backupTitle: "Codes de secours",
        backupHint:
          "Chaque code permet de se connecter une fois à la place du code de l’application d’authentification. Conservez-les en lieu sûr\u00a0: ils ne s’affichent que maintenant.",
        backupLeft: (count) => `Il reste ${count} ${plural(count, "code de secours", "codes de secours")}.`,
        backupRenew: "Créer de nouveaux codes de secours",
        backupRenewHint: "Les nouveaux codes remplacent les anciens, qui cessent aussitôt de fonctionner.",
        backupCopy: "Copier les codes",
        backupDownload: "Télécharger",
        backupDone: "Je les ai enregistrés",
      },
      passkeys: {
        title: "Clés d’accès",
        description:
          "Connectez-vous avec votre empreinte, votre visage ou le code PIN de l’appareil plutôt qu’avec un mot de passe.",
        descriptionAlongside:
          "Connectez-vous avec votre empreinte, votre visage ou le code PIN de l’appareil. Votre mot de passe reste valable.",
        empty: "Aucune clé d’accès pour l’instant",
        loading: "Chargement des clés d’accès…",
        list: "Vos clés d’accès",
        nameLabel: "Nom (facultatif)",
        namePlaceholder: "p. ex. Portable, Téléphone",
        add: "Ajouter une clé d’accès",
        adding: "En attente de l’appareil…",
        rename: "Renommer",
        renameItem: (name) => `Renommer ${name}`,
        renameField: (name) => `Nouveau nom pour ${name}`,
        save: "Enregistrer",
        cancel: "Annuler",
        delete: "Supprimer",
        deleteItem: (name) => `Supprimer ${name}`,
        deleteConfirm: (name) => `Supprimer «\u202f${name}\u202f»\u202f? Elle ne permettra plus de se connecter.`,
        confirmDelete: "Supprimer la clé d’accès",
        created: (date) => `Ajoutée le ${date}`,
        lastUsed: (date) => `Dernière utilisation le ${date}`,
        neverUsed: "Jamais utilisée",
      },
    },
    measuredGrid: {
      view: "Vue du tableau",
      cellsView: "Cellules",
      textView: "Texte",
      addRow: "Ajouter une ligne",
      removeRow: (row) => `Supprimer la ligne ${row}`,
      clear: "Vider le tableau",
      pasteHint: "Collez un bloc copié d\u2019un tableur dans n\u2019importe quelle cellule",
      cell: (column, row) => `${column}, ligne ${row}`,
      rowNumber: "Ligne",
      rowActions: "Actions de ligne",
      keyboardHint:
        "Les flèches passent d\u2019une cellule à l\u2019autre. Tapez pour remplacer une cellule, F2 pour la modifier, Échap pour annuler la modification. Entrée descend et ajoute une ligne à la fin.",
      lineError: (line) => `La ligne ${line} n\u2019a pas pu être lue`,
      points: (count) => (count < 2 ? `${n(count)} point` : `${n(count)} points`),
      problems: (count) =>
        count < 2 ? `${n(count)} cellule n\u2019est pas un nombre` : `${n(count)} cellules ne sont pas des nombres`,
    },
    pageContents: { title: "Sur cette page" },
    common: {
      dismiss: "Fermer",
      close: "Fermer",
      clear: "Effacer",
      search: "Rechercher",
      done: "Terminé",
      cancel: "Annuler",
      save: "Enregistrer",
      back: "Retour",
      next: "Suivant",
      remove: "Supprimer",
      loading: "Chargement…",
      noResults: "Aucun résultat",
      // No-break space before the colon, per French typography.
      fieldValue: (field, value) => `${field}\u00a0: ${value}`,
      opensInNewTab: "s’ouvre dans un nouvel onglet",
      aboutField: (field) => `À propos de «\u202f${field}\u202f»`,
      help: "Aide",
      showMore: "Plus",
      showLess: "Moins",
    },
    dataTable: {
      columns: "Colonnes",
      selectAllRows: "Sélectionner toutes les lignes",
      sortHint: "Cliquer pour trier · Maj+clic pour ajouter un tri",
      filter: "Filtrer",
      close: "Fermer",
      selectRow: "Sélectionner la ligne",
      selectRows: "Sélectionner des lignes",
      cancelSelection: "Annuler",
      rowDetails: "Détails",
      autoSize: "Ajuster la largeur des colonnes",
      hiddenForWidth: "masquée faute de place",
      loading: "Chargement…",
      filters: "Filtres",
      clearAll: "Tout effacer",
      done: "Terminé",
      pageSize: "Lignes par page",
      pageSizeAll: "Toutes",
      prevPage: "Page précédente",
      nextPage: "Page suivante",
      clearFilter: "Effacer le filtre",
      filterPlaceholder: "Filtrer…",
      selectFilter: "Sélectionner",
      selectAll: "Tout",
      selectNone: "Aucun",
      dateFrom: "Du",
      dateTo: "Au",
      numberMin: "Min.",
      numberMax: "Max.",
      numberAbs: "Valeur absolue",
      presets: {
        today: "Aujourd’hui",
        yesterday: "Hier",
        this_week: "Cette semaine",
        last_week: "Semaine dernière",
        last_7_days: "7 derniers jours",
        last_30_days: "30 derniers jours",
        this_month: "Ce mois-ci",
        last_month: "Mois dernier",
        last_3_months: "3 derniers mois",
        ytd: "Depuis le début de l’année",
        last_year: "Année dernière",
      },
      table: "Tableau de données",
      filterResults: (shown, total) => `${n(shown)} ${plural(shown, "ligne", "lignes")} sur ${n(total)}`,
      sortedAscending: (column) => `Trié par ${column}, ordre croissant`,
      sortedDescending: (column) => `Trié par ${column}, ordre décroissant`,
      sortCleared: (column) => `Tri retiré sur ${column}`,
      pageChanged: (page, totalPages) => `Page ${n(page)} sur ${n(totalPages)}`,
      pageRange: (from, to, total) => `${n(from)}–${n(to)} / ${n(total)}`,
      rowCount: (total) => n(total),
      columnsCount: (visible, total) => `Colonnes (${n(visible)}/${n(total)})`,
      filterColumn: (column, active) => (active ? `Filtrer ${column} (actif)` : `Filtrer ${column}`),
      keyFilter: (count) => (count === 1 ? "Seulement cette ligne" : `Seulement ces ${n(count)} lignes`),
      empty: "Aucune entrée",
      actions: "Actions",
      edit: "Modifier",
      delete: "Supprimer",
      booleanTrue: "Oui",
      booleanFalse: "Non",
      booleanUnset: "Non défini",
      loadMore: "Charger plus",
      allLoaded: "Toutes les lignes sont chargées",
      sortBy: "Trier par",
      sortDefault: "Ordre par défaut",
      sortAscending: "Croissant",
      sortDescending: "Décroissant",
    },
    miniCalendar: {
      previousMonth: "Mois précédent",
      nextMonth: "Mois suivant",
      // Already formatted in the provider's locale ("lundi 14 septembre 2026").
      day: (date) => date,
      chooseStart: "Choisissez une date de début",
      chooseEnd: "Choisissez une date de fin",
      // "Date" is feminine and the formatted day is not a noun French can agree with,
      // so the date is set after a label rather than made the subject.
      startSelected: (date) => `Date de début\u00a0: ${date}. Choisissez une date de fin.`,
      rangeSelected: (from, to) =>
        `Période du ${from} au ${to} sélectionnée. Choisissez une date de début pour recommencer.`,
    },
    calendarHeatmap: {
      grid: "Valeurs quotidiennes",
      day: (date, value) => `${date}\u00a0: ${value}`,
      less: "Moins",
      more: "Plus",
      truncated: (count) =>
        `Affichage des jours les plus récents\u00a0; ${n(count)} ${plural(count, "jour antérieur n’est pas affiché", "jours antérieurs ne sont pas affichés")}.`,
    },
    datePicker: {
      apply: "Appliquer",
      cancel: "Annuler",
      presets: "Plages rapides",
      panel: "Choisir une date",
      rangePanel: "Choisir une période",
      clear: "Effacer",
      previousDay: "Jour précédent",
      nextDay: "Jour suivant",
      today: "Aujourd’hui",
    },
    monthPicker: {
      previousYear: "Année précédente",
      nextYear: "Année suivante",
      panel: "Choisir un mois",
      month: (monthYear) => monthYear,
      previousMonth: "Mois précédent",
      nextMonth: "Mois suivant",
      today: "Aujourd’hui",
      yearPanel: "Choisir une année",
      earlierYears: "Années précédentes",
      laterYears: "Années suivantes",
      thisYear: "Cette année",
    },
    popover: {
      panel: "Fenêtre contextuelle",
    },
    combobox: {
      search: "Rechercher",
      noResults: "Aucun résultat",
      clear: "Effacer",
      loading: "Chargement…",
      create: (query) => `Créer «\u202f${query}\u202f»`,
      selectedCount: (count) => `${n(count)} ${plural(count, "sélectionné", "sélectionnés")}`,
      loadError: "Impossible de charger les résultats",
      resultCount: (count) => `${n(count)} ${plural(count, "résultat", "résultats")}`,
      minChars: (count) => `Saisissez au moins ${n(count)} ${plural(count, "caractère", "caractères")}`,
    },
    multiSelect: {
      search: "Rechercher",
      selectAll: "Tout sélectionner",
      clear: "Effacer",
      all: "Tous",
      // The bare count, as in English: the trigger has always shown just the number.
      selectedCount: (count) => n(count),
    },
    calculator: {
      open: "Ouvrir la calculatrice",
      panel: "Calculatrice",
      calculation: "Calcul",
      backspace: "Retour arrière",
      clear: "Effacer",
      equals: "Égal",
      done: "Terminé",
      plus: "Plus",
      minus: "Moins",
      times: "Multiplié par",
      divide: "Divisé par",
      decimal: "Séparateur décimal",
    },
    currency: {
      currency: "Devise",
      search: "Rechercher une devise",
    },
    chipInput: {
      // The quoted value is a citation; the participle agrees with the implied
      // "élément" whatever the chip says.
      added: (value) => `«\u202f${value}\u202f» ajouté`,
      removed: (value) => `«\u202f${value}\u202f» supprimé`,
      remove: "Supprimer",
      atLimit: (max) => `Limite de ${n(max)} ${plural(max, "élément", "éléments")} atteinte`,
      duplicate: (value) => `«\u202f${value}\u202f» figure déjà dans la liste`,
    },
    swatchPicker: {
      none: "Aucune couleur",
      mixed: "Mixte\u00a0: les éléments sélectionnés ont des couleurs différentes",
    },
    iconPicker: {
      none: "Aucune icône",
      mixed: "Mixte\u00a0: les éléments sélectionnés ont des icônes différentes",
      search: "Rechercher des icônes",
      noResults: "Aucune icône ne correspond",
      resultCount: (count) => `${n(count)} ${plural(count, "icône", "icônes")}`,
    },
    passwordReveal: {
      show: "Afficher le mot de passe",
      hide: "Masquer le mot de passe",
    },
    dangerConfirm: {
      arm: "Supprimer…",
      confirm: "Supprimer",
      cancel: "Annuler",
      prompt: "Cette action est irréversible.",
      password: "Mot de passe",
      phrase: (phrase) => `Saisissez «\u202f${phrase}\u202f» pour confirmer`,
      acknowledge: "J’ai lu ce que fait cette action et je souhaite continuer.",
      needsPhrase: (phrase) => `Saisissez «\u202f${phrase}\u202f» pour confirmer`,
      needsAcknowledge: "Cochez la case pour confirmer",
      needsPassword: "Saisissez votre mot de passe pour confirmer",
    },
    tabs: {
      add: "Ajouter un onglet",
      remove: (tab) => `Supprimer ${tab}`,
      more: "Autres onglets",
      previous: "Onglets précédents",
    },
    appShell: {
      collapse: "Réduire la barre latérale",
      expand: "Développer la barre latérale",
      toggleGroup: (groupLabel) => `${groupLabel}\u00a0: pages`,
      navigation: "Navigation",
      openNavigation: "Ouvrir la navigation",
      closeNavigation: "Fermer la navigation",
    },
    topBar: {
      theme: "Changer de thème",
      language: "Langue",
      languageCurrent: (name) => `Choisir la langue, actuelle\u00a0: ${name}`,
      role: (value) => `Rôle\u00a0: ${value}`,
    },
    pickerSheet: {
      close: "Fermer",
      done: "Terminé",
    },
    dialogFrame: {
      close: "Fermer",
    },
    bulkActionBar: {
      selected: (count) => `${n(count)} ${plural(count, "sélectionné", "sélectionnés")}`,
      clear: "Effacer la sélection",
      cleared: "Sélection effacée",
    },
    swipeableRow: {
      actions: "Actions de la ligne",
    },
    file: {
      // The kit's own `Intl` unit formatting, pinned to this locale ("3,4 Mo").
      size: (bytes) => formatFileSize(bytes, numberLocale),
    },
    filePicker: {
      dropzone: "Envoi de fichier",
      browse: "Parcourir",
      empty: "Déposez un fichier ici",
      emptyMultiple: "Déposez des fichiers ici",
      hint: (accept) => (accept ? `Acceptés\u00a0: ${accept}` : "Tout type de fichier"),
      busy: "Envoi en cours…",
      rejectedPick: (count) =>
        count < 2 ? "Le fichier n\u2019a pas été ajouté" : `Aucun des ${n(count)} fichiers n\u2019a été ajouté`,
      rejectedType: (name) => `Le type du fichier «\u202f${name}\u202f» n’est pas pris en charge`,
      rejectedTypeOnly: (accept) => `Uniquement des fichiers ${accept}`,
      rejectedSize: (name, maxSize) => `«\u202f${name}\u202f» dépasse ${maxSize}`,
      rejectedCount: (name, maxFiles) =>
        `«\u202f${name}\u202f» n’a pas été ajouté\u00a0: ${n(maxFiles)} ${plural(maxFiles, "fichier", "fichiers")} au maximum`,
      rejectedInvalid: (name) => `«\u202f${name}\u202f» ne peut pas être utilisé ici`,
      rejectedMany: (count) =>
        count < 2 ? `${n(count)} fichier n’a pas été ajouté` : `${n(count)} fichiers n’ont pas été ajoutés`,
      // The name branch is for exactly one file, as in English; 0 falls to the count.
      selected: (count, firstName) =>
        count === 1
          ? `«\u202f${firstName}\u202f» sélectionné`
          : `${n(count)} ${plural(count, "fichier sélectionné", "fichiers sélectionnés")}`,
      remove: (name) => `Supprimer «\u202f${name}\u202f»`,
      clearAll: "Supprimer tous les fichiers",
      removed: (name) => `«\u202f${name}\u202f» supprimé`,
      cleared: "Tous les fichiers ont été supprimés",
    },
    // keksdose's fr invoices.take_photo, camera_starting, camera_shutter and
    // shots_captured; kastlan's handover.takePhoto ("Caméra") and wizard addPhoto.
    camera: {
      takePhoto: "Prendre une photo",
      choosePhoto: "Ajouter une photo",
      title: "Caméra",
      hint: "Cadrez le sujet, puis déclenchez.",
      starting: "Démarrage de la caméra…",
      shutter: "Prendre la photo",
      taken: (count) => `${n(count)} ${plural(count, "photo prise", "photos prises")}.`,
      done: (count) => `Utiliser ${n(count)} ${plural(count, "photo", "photos")}`,
    },
    // 0.66: AttachButton. "Ajouter une pièce jointe" is the feedback field's attachmentAdd.
    attach: {
      trigger: "Joindre",
      title: "Ajouter une pièce jointe",
      camera: "Appareil photo",
      photos: "Photos",
      files: "Fichiers",
      screenshot: "Capture d’écran",
      close: "Fermer",
      anotherPage: "Autre page",
    },
    wizard: {
      done: "Terminé",
      cancel: "Annuler",
      back: "Retour",
      next: "Suivant",
      skip: "Passer",
      finish: "Terminer",
      submitting: "Création…",
      steps: "Étapes",
      step: (current, total) => `Étape ${n(current)} sur ${n(total)}`,
      cancelTitle: "Abandonner ce formulaire\u202f?",
      confirmCancel: "Vos saisies seront perdues.",
      cancelConfirmLabel: "Abandonner",
      cancelDismissLabel: "Continuer la saisie",
      reviewTitle: "Vérification",
      edit: "Modifier",
      missingRequired: "Veuillez remplir tous les champs obligatoires.",
      genericError: "Une erreur est survenue",
    },
    tour: {
      next: "Suivant",
      back: "Retour",
      skip: "Passer",
      done: "Terminé",
      awaitClickHint: "Cliquez sur l’élément mis en évidence pour continuer",
      awaitInputHint: "Saisissez une valeur dans le champ mis en évidence pour continuer", // 0.46: TourStep.awaitInput (keksdose live #436).
      step: (current, total) => `${n(current)} / ${n(total)}`,
      // 0.50: guided form tours (docs/tours-harmonization.md §11).
      leaveEmpty: "Laisser vide",
      optional: "Facultatif",
      gateHint: "Remplissez le champ mis en évidence pour continuer",
      gateReady: "Prêt. Appuyez sur Suivant ou sur Entrée pour continuer.",
      awaitGateHint: "Enregistrez pour continuer",
      awaitGateRefused: "Ce n’est pas encore enregistré. Vérifiez le formulaire et réessayez.",
      backToStep: (title) => `Retour à «\u202f${title}\u202f»`,
    },
    // 0.50: the form's "Guide me" (TourGuideButton, docs/tours-harmonization.md §11).
    tourGuide: {
      label: "Me guider",
      description: "Vous guide dans ce formulaire, champ par champ",
    },
    // 0.43.0 — docs/tours-harmonization.md §3, §8: the tours page. keksdose's reviewed words.
    tourCatalogue: {
      searchLabel: "Rechercher une visite",
      searchPlaceholder: "Rechercher une visite…",
      groupLabel: "Thème",
      groupAll: (count) => `Tous les thèmes (${n(count)})`,
      groupOption: (group, count) => `${group} (${n(count)})`,
      stateLabel: "Filtrer les visites",
      stateAll: (count) => `Toutes (${n(count)})`,
      stateTodo: (count) => `Non suivies (${n(count)})`,
      stateDone: (count) => `Terminées (${n(count)})`,
      showing: (shown, total) => `${n(shown)} visites sur ${n(total)}`,
      noMatches: "Aucune visite ne correspond",
      noMatchesHint: "Essayez un autre mot, ou effacez le filtre.",
      clearFilters: "Effacer les filtres",
      badgeNew: "Nouveau",
      badgeUpdated: "Mise à jour",
      resetOn: (date, reason) => (reason ? `Réinitialisée le ${date}\u202f: ${reason}` : `Réinitialisée le ${date}`),
      points: (count) => `+${n(count)} pts`,
      steps: (count) => `${n(count)} ${plural(count, "étape", "étapes")}`,
      duration: (minutes) => `Environ ${n(minutes)} min`,
      completedOn: (date) => `Terminée le ${date}`,
      completed: "Terminée",
      notCompleted: "Non terminée",
      markUndone: "Marquer comme non terminée",
      start: "Démarrer",
      replay: "Rejouer",
    },
    commandPalette: {
      clear: "Effacer la recherche",
      submit: "Rechercher",
      close: "Fermer",
      placeholder: "Rechercher…",
      empty: "Aucun résultat",
      loading: "Recherche…",
      dialog: "Recherche",
      error: "La recherche a échoué. Réessayez.",
    },
    globalSearch: {
      trigger: "Rechercher",
      placeholder: "Rechercher ou aller à…",
      shortcut: (keys) => `Rechercher (${keys})`,
      suggestions: "Essayez",
      results: "Résultats",
    },
    sparkline: {
      // "En hausse de 12 à 40" would read as "up BY 12", hence the colon.
      rising: (first, last) => `En hausse\u00a0: de ${first} à ${last}`,
      falling: (first, last) => `En baisse\u00a0: de ${first} à ${last}`,
      flat: (value) => `Stable à ${value}`,
      single: (value) => `Une seule valeur\u00a0: ${value}`,
      noData: "Aucune donnée",
      named: (name, summary) => `${name}\u00a0: ${summary}`,
    },
    statTile: {
      increase: (amount) => `En hausse de ${amount}`,
      decrease: (amount) => `En baisse de ${amount}`,
      unchanged: "Sans changement",
      better: (change) => `${change} (favorable)`,
      worse: (change) => `${change} (défavorable)`,
      noValue: "Aucune donnée",
      loading: "Chargement…",
    },
    signaturePad: {
      label: "Signature",
      instructions: "Signez dans le cadre avec une souris, votre doigt ou un stylet.",
      typedFallbackHint: "Si vous ne pouvez pas dessiner, saisissez plutôt votre nom.",
      empty: "Aucun tracé pour l’instant",
      signed: "Signature tracée",
      undo: "Annuler le dernier trait",
      clear: "Effacer",
      save: "Enregistrer la signature",
      useTyped: "Saisir le nom à la place",
      useDrawn: "Dessiner à la place",
      typedName: "Nom complet",
      cleared: "Signature effacée",
      undone: "Dernier trait supprimé",
      viewEmpty: "Non signé",
      viewDrawn: "Signature manuscrite",
      viewTyped: (name) => `Signé avec le nom saisi ${name}`,
    },
    passwordStrength: {
      // Agrees with "mot de passe" (masculine).
      tooShort: "Trop court",
      weak: "Faible",
      fair: "Moyen",
      good: "Bon",
      strong: "Fort",
      announcement: (level) => `Robustesse du mot de passe\u00a0: ${level}`,
      // Unformatted, as in the English default.
      ruleLength: (minLength) => `Au moins ${n(minLength)} ${plural(minLength, "caractère", "caractères")}`,
      ruleCase: "Majuscules et minuscules",
      ruleDigit: "Un chiffre",
      ruleSymbol: "Un caractère spécial",
      optional: (rule) => `${rule} (facultatif)`,
      met: "Respecté\u00a0:",
      notMet: "Non respecté\u00a0:",
      tooLong: (maxBytes) =>
        `Au plus ${n(maxBytes)} ${plural(maxBytes, "caractère", "caractères")} (les lettres accentuées et les emoji comptent pour plus d’un).`,
    },
    seriesChart: {
      resetZoom: "Réinitialiser le zoom",
      zoomBack: "Retour",
      zoomWindow: "Plage visible",
      zoomWindowRange: (from, to) => `de ${from} à ${to}`,
      zoomHint:
        "Faites glisser pour zoomer\u00a0: une sélection à peu près carrée zoome sur les deux axes, une sélection longue et étroite sur son seul axe. Sur un écran tactile, un doigt lit les valeurs et deux doigts zooment et déplacent. Pour zoomer en pinçant sur un pavé tactile, ou avec Ctrl et la molette de la souris, cliquez d’abord sur le graphique. «\u00a0Retour\u00a0» annule un pas de zoom\u00a0; un double-clic ou «\u00a0Réinitialiser le zoom\u00a0» affiche à nouveau toute la plage.",
      empty: "Aucune donnée",
      legend: "Séries",
      points: "Valeurs du graphique",
      nameFromAxes: (ordinates, abscissa) => (abscissa ? `${ordinates} en fonction de ${abscissa}` : ordinates),
      stackPart: (total, part) => `${total}, dont ${part}`,
    },
    pieChart: {
      slices: "Secteurs du graphique",
      slice: (label, value, percent) => `${label}\u00a0: ${value} (${percent})`,
      sliceShare: (label, percent) => `${label}\u00a0: ${percent}`,
      total: "Total",
      empty: "Aucune donnée",
      legend: "Catégories",
    },
    treemap: {
      tile: (name, value, share) => `${name}\u00a0: ${value}${share ? ` (${share})` : ""}`,
      group: (name, value, share) => `${name}, groupe\u00a0: ${value}${share ? ` (${share})` : ""}`,
      inGroup: (name, group) => `${name}, dans ${group}`,
    },
    confirmDialog: {
      confirm: "Confirmer",
      cancel: "Annuler",
      typed: (text) => `Saisissez «\u202f${text}\u202f» pour confirmer`,
    },
    floatingPanel: {
      close: "Fermer",
      badge: (count) => `${n(count)} ${plural(count, "nouveau", "nouveaux")}`,
    },
    copyButton: {
      copy: "Copier",
      copyNamed: (name) => `Copier ${name}`,
      copied: "Copié",
      failed: "Échec de la copie",
      copiedAnnouncement: "Copié dans le presse-papiers",
      failedAnnouncement: "Impossible de copier dans le presse-papiers",
    },
    list: {
      unread: "Non lu",
      opensInNewTab: "s’ouvre dans un nouvel onglet",
      showAll: (count) => `Tout afficher (${n(count)})`,
      showFewer: "Afficher moins",
    },
    breadcrumbs: {
      label: "Fil d’Ariane",
      showAll: "Afficher le chemin complet",
    },
    toast: {
      close: "Fermer la notification",
      notifications: "Notifications",
      undo: "Annuler",
      redo: "Rétablir",
    },
    form: {
      save: "Enregistrer",
      cancel: "Annuler",
      submitShortcut: (apple) => (apple ? "⌘ Entrée" : "Ctrl+Entrée"),
    },
    descriptionList: {
      empty: "—",
    },
    lineItems: {
      add: "Ajouter une ligne",
      remove: (row) => `Supprimer la ligne ${row}`,
      confirmRemove: (row) => `Supprimer la ligne ${row}\u202f? Appuyez de nouveau pour confirmer`,
      row: (row) => `Ligne ${row}`,
      cell: (column, row) => `${column}, ligne ${row}`,
      totals: "Total",
    },
    progressBar: {
      unlimited: "Illimité",
      overLimit: (amount) => `${amount} au-delà de la limite`,
    },
    signedAmount: {
      positive: (amount) => `plus ${amount}`,
      negative: (amount) => `moins ${amount}`,
    },
    errorBoundary: {
      title: "Une erreur s’est produite",
      message: "Cette partie de la page n’a pas pu s’afficher. Réessayez ou rechargez la page.",
      retry: "Réessayer",
      details: "Détails de l’erreur",
      reload: "Recharger",
      updateTitle: "Une nouvelle version est disponible",
      updateMessage:
        "Une partie de l’application a changé depuis le chargement de cette page. Rechargez-la pour obtenir la nouvelle version.",
      offlineTitle: "Vous êtes hors ligne",
      offlineMessage: "Cette page n’a pas pu être chargée sans connexion. Reconnectez-vous, puis rechargez la page.",
      copyReport: "Copier le rapport d’erreur",
      reported: "L’erreur a été signalée automatiquement.",
      reportedAs: (reference) => `Signalée sous la référence ${reference}`,
    },
    authedImage: {
      loading: "Chargement de l’image…",
      loadError: "Impossible de charger l’image",
      failedImage: (alt) => `${alt}\u00a0: impossible de charger l’image`,
    },
    imageGrid: {
      list: "Images",
      item: (index, count) => `Image ${n(index)} sur ${n(count)}`,
      actions: (name) => `Actions pour ${name}`,
    },
    lightbox: {
      dialog: "Visionneuse d’images",
      close: "Fermer",
      previous: "Image précédente",
      next: "Image suivante",
      counter: (index, count) => `${n(index)} / ${n(count)}`,
      position: (index, count) => `Image ${n(index)} sur ${n(count)}`,
      download: "Télécharger",
      zoom: "Agrandir",
      noPreview: "Aucun aperçu disponible pour ce fichier",
      openInNewTab: "Ouvrir dans un nouvel onglet",
    },
    zoomableImage: {
      viewer: (alt) => (alt ? `Image zoomable\u00a0: ${alt}` : "Image zoomable"),
      hint: "Appuyez sur + ou − pour zoomer et sur 0 pour ajuster à la largeur.",
      controls: "Zoom",
      zoomIn: "Zoom avant",
      zoomOut: "Zoom arrière",
      fit: "Ajuster à la largeur",
      level: (percent) => `Zoom ${n(percent)}\u00a0%`,
      fitted: "Ajustée à la largeur",
    },
    writeLock: {
      reason: "Vous pouvez consulter ceci, mais pas le modifier.",
      offline: "Nécessite une connexion.",
    },
    accountState: {
      // Agreeing with "compte" (masculine): the chip is the state of an account.
      active: "Actif",
      inactive: "Inactif",
      invited: "Invité",
      registered: "Inscrit",
      unverified: "Non vérifié",
      passwordChange: "Doit changer de mot de passe",
      deletion: "Suppression demandée",
      deletionOn: (date) => `Suppression le ${date}`,
    },
    shareCard: {
      dialogTitle: "Partager",
      close: "Fermer",
      email: "Adresse e-mail",
      emailOptional: "Adresse e-mail (facultatif)",
      // example.com is reserved for examples (RFC 2606); a localised domain is real.
      emailPlaceholder: "nom@example.com",
      invalidEmail: "Saisissez une adresse e-mail complète.",
      role: "Rôle",
      roleOf: (name) => `Rôle de ${name}`,
      add: "Partager",
      whoHasAccess: "Qui a accès",
      nobodyYet: "Personne d’autre n’y a encore accès.",
      pending: "En attente",
      openInvite: "Lien d’invitation ouvert",
      copyLink: "Copier le lien",
      team: "Équipe",
      teamHint: (name) => `Tous les membres de ${name} y auront accès.`,
      remove: "Retirer l’accès",
      removeConfirm: (name) => `Retirer l’accès de ${name}\u202f?`,
      revokePending: "Révoquer l’invitation",
      revokePendingConfirm: (name) => `Révoquer l’invitation de ${name}\u202f?`,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
      loading: "Chargement…",
    },
    reauthDialog: {
      title: "Confirmez votre identité",
      description: "Saisissez votre mot de passe actuel pour continuer.",
      password: "Mot de passe actuel",
      submit: "Continuer",
      cancel: "Annuler",
    },
    // 0.35: keksdose's reviewed French (its `boot.slow` / `boot.waking`), which is canon.
    serverWake: {
      slow: "Chargement en cours — c’est plus long que d’habitude.",
      waking: (appName) =>
        `Le serveur se met en veille quand personne n’utilise ${appName ?? "l’application"}\u202f; la première requête après une pause doit donc le réveiller. Cela peut prendre un instant — rien n’est perdu, la page se remplit toute seule.`,
    },
    // 0.28.0 — docs/legal-harmonization.md §4.3/§4.4: keksdose's reviewed French, and
    // Kurvenschmiede's for the browser section and the beta notice; spaced as this
    // catalogue writes it (\u00a0 before ":", \u202f before ";" and inside « »).
    legal: {
      // Not keksdose's "Mentions légales": that is the Imprint link's label, and a screen
      // reader would read it twice (§4.4).
      navLabel: "Informations légales",
      links: {
        impressum: "Mentions légales",
        privacy: "Confidentialité",
        terms: "Conditions d’utilisation",
        security: "Sécurité",
        accessibility: "Accessibilité",
      },
      titles: {
        impressum: "Mentions légales",
        privacy: "Politique de confidentialité",
        terms: "Conditions d’utilisation",
      },
      backHome: "Retour à l’accueil",
      accept: "J’accepte les {terms} et la {privacy}",
      acceptWithAge: (minAge) => `J’ai au moins ${minAge} ans et j’accepte les {terms} et la {privacy}`,
      changeNotice: {
        terms: (date) => `Nos conditions d’utilisation changent le ${date}.`,
        privacy: (date) => `Notre politique de confidentialité change le ${date}.`,
        read: "Lire le nouveau texte",
      },
      notice: {
        beta: "Bêta fermée. Ces textes n’ont pas encore été relus par un avocat et le seront avant un lancement public.",
        privacy:
          "Bêta fermée. Les formulations juridiques ci-dessous n’ont pas encore été relues par un avocat\u202f; cela sera fait avant un lancement public. Les descriptions techniques — ce qui est stocké, où, et qui peut le lire — décrivent ce que fait réellement le logiciel aujourd’hui et sont faites pour être vérifiées par rapport à lui.",
      },
      translation: {
        note: (o) =>
          `Ceci est une traduction fournie pour votre commodité. Seule la version en ${o.bindingLanguage} fait foi.`,
        show: (o) => `Afficher la version en ${o.bindingLanguage}`,
      },
      updated: (date) => `Dernière mise à jour\u00a0: ${date}`,
      summary: {
        title: "En bref",
        note: "Ce résumé sert d’orientation\u202f; seul le texte complet fait foi.",
      },
      sections: {
        impressum: {
          operator: {
            title: "Exploitant",
            body: (o) =>
              `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nL’adresse postale complète est communiquée sur demande à toute personne ayant un intérêt juridique légitime\u202f; écrivez à l’adresse de contact ci-dessous.`,
          },
          contact: {
            title: "Contact",
            body: (o) => `E-mail\u00a0: ${o.email}`,
          },
          disclaimer: {
            title: "Responsabilité pour les contenus et les liens",
            body: "Il s’agit d’un projet privé et non commercial, proposé dans le cadre d’une bêta fermée, sans garantie. Les sites externes vers lesquels nous renvoyons relèvent de la responsabilité de leurs exploitants respectifs\u202f; nous n’avons aucun contrôle sur leur contenu.",
            // 0.32.0 — the commercial variant (docs/billing-harmonization.md §8).
            // "Formule" and "abonnement" as the `billing` namespace.
            commercial:
              "Il s’agit d’un service commercial. Les formules payantes sont vendues par notre revendeur, qui agit en qualité de Merchant of Record\u00a0: il vend l’abonnement en son nom propre, encaisse le paiement, émet la facture et se charge de la TVA, et ses conditions de vente s’appliquent à l’achat. Nous veillons à l’exactitude du contenu de ce service, mais ne pouvons pas garantir qu’il soit complet ou à jour. Les sites externes vers lesquels nous renvoyons relèvent de la responsabilité de leurs exploitants respectifs\u202f; nous n’avons aucun contrôle sur leur contenu.",
          },
          // 0.63: the credits for the kit's default chart palette (Staunlabor's wording,
          // the charts only).
          credits: {
            title: "Crédits",
            body: "Les couleurs des graphiques proviennent de «\u00a0{palette}\u00a0», la palette catégorielle de {site}. Ses huit teintes ont été validées par anyplot.ai contre la deutéranopie, la protanopie et la tritanopie et ajustées pour un papier chaud.",
          },
        },
        privacy: {
          controller: {
            title: "Responsable du traitement",
            body: (o) =>
              `Le responsable du traitement des données personnelles dans ce service est\u00a0:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nE-mail\u00a0: ${o.email}\n\nL’adresse postale complète est communiquée sur demande aux personnes concernées et aux autorités de surveillance.`,
          },
          legal_basis: {
            title: "Base légale",
            body: "L’exploitant étant établi en Suisse, le traitement est régi par la loi fédérale suisse sur la protection des données (LPD). Lorsque le Règlement général sur la protection des données de l’UE (RGPD) vous est applicable, nous nous fondons sur l’exécution d’un contrat pour fournir le service (art. 6, par. 1, let. b RGPD) et sur notre intérêt légitime à l’exploiter et à le sécuriser (art. 6, par. 1, let. f RGPD).",
          },
          browser: {
            title: "Ce que votre navigateur enregistre",
            lead: "L’app ne dépose aucun cookie et enregistre les éléments suivants dans le stockage de votre navigateur\u00a0:",
            tail: "Rien de tout cela ne sert à vous suivre. Les éléments en attente d’envoi nous sont transmis dès que possible. Tout cela disparaît lorsque vous effacez les données du site, et la déconnexion supprime les jetons de connexion.",
            commercial:
              "Rien de tout cela ne sert à vous suivre. Les éléments en attente d’envoi nous sont transmis dès que possible. Tout cela disparaît lorsque vous effacez les données du site, et la déconnexion supprime les jetons de connexion. Le paiement se déroule dans une fenêtre de Paddle, sur le propre domaine de Paddle\u202f; ce que cette fenêtre y enregistre (par exemple un cookie de sécurité et des paramètres) relève de la politique de confidentialité de Paddle.",
            // 0.61 (Marcel 2026-11-12): the persisted cache and the shared-computer flag, for an app's entries.
            standardEntries: {
              recentData: (hours) =>
                `Les données chargées récemment, pour que les pages s’ouvrent aussi sans connexion\u00a0; ce qui date de plus de ${hours} ${hours < 2 ? "heure" : "heures"} n’est plus utilisé et est supprimé à la prochaine ouverture de l’app. Rien n’en est conservé si vous vous connectez avec «\u202fC’est un ordinateur partagé\u202f»`,
              sharedComputer:
                "Si vous avez choisi «\u202fC’est un ordinateur partagé\u202f» à la connexion, conservé avec l’onglet",
              // 0.63 (auth §12.9): the sign-in `@eifi1/ui-kit/accounts` keeps.
              session:
                "Votre connexion, jusqu’à ce que vous vous déconnectiez\u00a0: les jetons de connexion et les informations de votre compte, comme votre nom et votre adresse e-mail. Après une connexion avec «\u202fC’est un ordinateur partagé\u202f», conservée uniquement avec l’onglet",
            },
          },
          rights: {
            title: "Vos droits",
            lead: "Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, de portabilité des données et d’opposition.",
            tail: "Si vous êtes en Suisse, vous pouvez vous adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT)\u202f; si vous êtes dans l’UE, vous pouvez déposer une plainte auprès de votre autorité de surveillance locale.",
          },
          contact: {
            title: "Contact pour la protection des données",
            body: (o) => `Pour toute demande relative à la confidentialité, contactez\u00a0: ${o.email}`,
          },
        },
        terms: {
          warranty: {
            title: "Absence de garantie",
            body: "Le service est fourni «\u202ftel quel\u202f» et «\u202fselon disponibilité\u202f», sans garantie d’aucune sorte dans la mesure permise par la loi. En tant que bêta, il peut contenir des erreurs, changer ou être interrompu à tout moment — conservez vos propres sauvegardes des données importantes.",
          },
          liability: {
            title: "Limitation de responsabilité",
            body: "Dans la mesure permise par le droit applicable, l’exploitant n’est pas responsable des dommages indirects ou consécutifs résultant de l’utilisation ou de l’impossibilité d’utiliser le service. Rien ici ne limite une responsabilité qui ne peut pas être limitée par la loi.",
          },
          changes: {
            title: "Modifications des présentes conditions",
            body: "Nous pouvons mettre à jour ces conditions au fil de l’évolution du service. Nous annonçons toute modification importante au moins 30 jours avant son entrée en vigueur, par e-mail et dans l’app, avec le nouveau texte. Si vous n’êtes pas d’accord, vous pouvez vous y opposer ou supprimer votre compte avant cette date, et exporter vos données jusque-là. Si vous continuez à utiliser le service après cette date, les conditions modifiées s’appliquent. Les modifications qui sont uniquement à votre avantage, ou que la loi impose, s’appliquent sans ce préavis et ne peuvent pas faire l’objet d’une opposition. Si vous vous opposez à une modification, nous pouvons fermer votre compte à la date de son entrée en vigueur.",
            commercial:
              "Nous pouvons mettre à jour ces conditions au fil de l’évolution du service. Nous annonçons toute modification importante au moins 30 jours avant son entrée en vigueur, par e-mail et dans l’app, avec le nouveau texte. Si vous n’êtes pas d’accord, vous pouvez vous y opposer ou supprimer votre compte avant cette date, et exporter vos données jusque-là. Si vous continuez à utiliser le service après cette date, les conditions modifiées s’appliquent. Les modifications qui sont uniquement à votre avantage, ou que la loi impose, s’appliquent sans ce préavis et ne peuvent pas faire l’objet d’une opposition. Si vous vous opposez à une modification, nous pouvons fermer votre compte à la date de son entrée en vigueur. Si vous avez payé une période qui s’étend au-delà de cette date, nous remboursons la part non utilisée.",
          },
          language: {
            title: "Langue",
            body: (o) =>
              `Les présentes conditions sont rédigées en ${o.bindingLanguage}. Les traductions dans d’autres langues sont fournies à titre indicatif uniquement\u202f; en cas de divergence, la version en ${o.bindingLanguage} prévaut.`,
          },
          law: {
            title: "Droit applicable",
            body: (o) =>
              `Les présentes conditions sont régies par le droit suisse, à l’exclusion de ses règles de conflit de lois. Dans la mesure où la loi le permet, le for est ${o.city} (${o.region}), ${o.country}.`,
          },
        },
      },
    },
    // 0.29.0 — docs/auth-harmonization.md: keksdose's reviewed French (auth.*,
    // verify_email, error.not_found_*, budget_share.join_*), kastlan's for the names and
    // the 2FA prompt; written fresh where neither app had the sentence. Spaced as this
    // catalogue writes it (\u00a0 before ":", \u202f before "?" and ";"), "l’application"
    // where keksdose writes "l’app".
    signIn: {
      email: "E-mail",
      password: "Mot de passe",
      submit: "Se connecter",
      passkey: "Se connecter avec une clé d’accès",
      forgotPassword: "Mot de passe oublié\u202f?",
      noAccount: "Pas encore de compte\u202f?",
      register: "Créer un compte",
      invalidCredentials: "L’adresse e-mail ou le mot de passe est incorrect.",
      failed: "Échec de la connexion. Veuillez réessayer.",
      passkeyFailed: "Échec de la connexion par clé d’accès.",
      deactivatedHint: "Compte désactivé\u202f? Écrivez à {contact}.",
      // "Compte créé avec…" rather than "Inscrit avec…", which would need a gender.
      tagHint: (taggedAddress) => `Compte créé avec ${taggedAddress}\u202f? Utilisez cette adresse.`,
      twoFactorTitle: "Authentification à deux facteurs",
      twoFactorIntro: "Saisissez le code affiché par votre application d’authentification.",
      code: "Code 2FA",
      verify: "Vérifier",
      codeInvalid: "Code 2FA invalide.",
      setPasswordTitle: "Choisir un nouveau mot de passe",
      setPasswordIntro:
        "Un nouveau mot de passe a été demandé pour ce compte. Choisissez-en un et vous êtes aussitôt de retour.",
      newPassword: "Nouveau mot de passe",
      confirmPassword: "Répéter le nouveau mot de passe",
      passwordMismatch: "Les mots de passe ne correspondent pas.",
      setPasswordSubmit: "Définir le mot de passe et se connecter",
      setPasswordFailed: "Le mot de passe n’a pas pu être défini.",
      expired: "Cette connexion a expiré. Veuillez vous reconnecter.",
      backToSignIn: "Retour à la connexion",
      // kastlan's backup-code words ("code de secours" — not keksdose's "code de
      // récupération", which is the key of its end-to-end encryption).
      useRecoveryCode: "Utiliser un code de secours",
      useAuthenticatorCode: "Utiliser votre application d’authentification",
      recoveryCode: "Code de secours",
      recoveryIntro:
        "Saisissez l’un des codes de secours que vous avez enregistrés en activant l’authentification à deux facteurs.",
      recoveryCodeHint: (length) => `${n(length)} lettres et chiffres. Les tirets et les espaces ne comptent pas.`,
      recoveryCodeInvalid: "Ce code de secours n’est pas valable ou a déjà été utilisé.",
      rateLimited,
      // 0.31.0: the same words as `landing.requestAccess`.
      requestAccess: "Demander l’accès",
    },
    register: {
      firstName: "Prénom",
      lastName: "Nom",
      lastNameOptional: "Nom (facultatif)", // 0.71: RegisterForm lastNameRequired={false} (keksdose).
      email: "E-mail",
      emailTagUse: (address) => `Utiliser ${address}`,
      emailTagHint:
        "Beaucoup de fournisseurs livrent nom+tag@… dans la même boîte, ce qui rend le courrier de cette application filtrable et traçable. Vérifiez que le vôtre le fait avant de vous y fier\u00a0: vous vous connecteriez avec l’adresse marquée.",
      invitedEmailHint: "L’adresse à laquelle votre invitation a été envoyée.",
      invitedTagNote: "L’adresse marquée reçoit son propre e-mail de confirmation.",
      password: "Mot de passe",
      confirmPassword: "Répéter le mot de passe",
      passwordMismatch: "Les mots de passe ne correspondent pas.",
      language: "Langue",
      submit: "Créer un compte",
      haveAccount: "Déjà un compte\u202f?",
      signIn: "Se connecter",
      emailTaken: "Un compte existe déjà avec cette adresse e-mail.",
      registrationClosed:
        "Les nouveaux comptes ne sont créés que sur invitation. Demandez à l’exploitant d’inviter votre adresse e-mail.",
      invitationInvalid: "Ce lien d’invitation n’est pas valide.",
      invitationExpired: "Cette invitation a expiré. Demandez-en une nouvelle.",
      failed: "Échec de l’inscription. Veuillez réessayer.",
      rateLimited,
    },
    completeName: {
      title: "Complétez votre nom",
      description:
        "Le prénom et le nom sont désormais demandés séparément. Vérifiez ce qui est déjà rempli et ajoutez ce qui manque.",
      firstName: "Prénom",
      lastName: "Nom",
      lastNameOptional: "Nom (facultatif)", // 0.71: CompleteNameDialog lastNameRequired={false}.
      save: "Enregistrer",
      later: "Plus tard",
      failed: "Votre nom n’a pas pu être enregistré. Veuillez réessayer.",
    },
    forgotPassword: {
      title: "Mot de passe oublié",
      intro:
        "Saisissez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.",
      email: "E-mail",
      submit: "Envoyer le lien",
      sent: (email) => `S’il existe un compte pour ${email}, le lien est en route.`,
      sentHint:
        "Le lien est valable une heure et ne fonctionne qu’une seule fois. Vérifiez aussi votre dossier de courrier indésirable.",
      backToSignIn: "Retour à la connexion",
      error: "La demande a échoué. Veuillez réessayer plus tard.",
      rateLimited,
    },
    resetPassword: {
      title: "Choisir un nouveau mot de passe",
      checking: "Vérification du lien…",
      intro: (email) => `Vous définissez un nouveau mot de passe pour ${email}.`,
      newPassword: "Nouveau mot de passe",
      confirmPassword: "Répéter le nouveau mot de passe",
      mismatch: "Les mots de passe ne correspondent pas.",
      submit: "Enregistrer le mot de passe",
      failed: "Le mot de passe n’a pas pu être changé.",
      noToken: "Ce lien est incomplet.",
      invalid: "Ce lien est invalide ou a expiré.",
      invalidHint:
        "Les liens sont valables une heure et ne fonctionnent qu’une fois. Demandez simplement un nouveau lien.",
      requestNew: "Demander un nouveau lien",
      success: "Votre mot de passe a été changé. Vous pouvez vous connecter avec dès maintenant.",
      sessionsEnded: "Les appareils connectés ont été déconnectés — vous devrez vous y reconnecter.",
      signIn: "Aller à la connexion",
      rateLimited,
    },
    verifyEmail: {
      title: "Confirmez votre adresse e-mail",
      verifying: "Confirmation…",
      verified: "Votre adresse e-mail est confirmée.",
      continue: "Continuer",
      invalid: "Ce lien de confirmation n’est pas valide",
      expired: "Ce lien de confirmation a expiré",
      noToken: "Ce lien n’a pas de jeton de confirmation.",
      invalidHint: "Le lien a peut-être expiré ou déjà été utilisé.",
      requestInApp: "Vous pouvez en demander un nouveau depuis l’application.",
      requestHere: "Vous pouvez en demander un nouveau ici.",
      resend: "Envoyer à nouveau",
      resendIn: (seconds) => `Envoyer à nouveau dans ${n(seconds)}\u00a0s`,
      resent: "E-mail de confirmation envoyé",
      resendError: "Impossible d’envoyer l’e-mail de confirmation",
      rateLimited,
      banner: "Veuillez confirmer votre adresse e-mail.",
      dismiss: "Pas maintenant",
    },
    notFound: {
      title: "Page introuvable",
      body: "Cette adresse n’existe pas (ou plus). Peut-être une faute de frappe, ou la page a été déplacée.",
      home: "Aller à la page d’accueil",
      app: "Retour à l’application",
    },
    acceptInvitation: {
      title: "Accepter l’invitation",
      accepting: "Acceptation de l’invitation…",
      accepted: "Invitation acceptée.",
      joined: (name) => `Vous avez rejoint ${name}.`,
      continue: "Continuer",
      invalid: "Impossible de rejoindre avec ce lien",
      expired: "Cette invitation a expiré",
      noToken: "Ce lien n’a pas de jeton d’invitation.",
      // Without "qui vous a invité(e)", which would need a gender.
      askAgain: "Demandez une nouvelle invitation à la personne qui vous l’a envoyée.",
      signInFirst: "Connectez-vous pour accepter cette invitation",
      signInHint: "Utilisez le compte auquel l’invitation a été envoyée.",
      signIn: "Se connecter",
      register: "Créer un compte",
    },
    companySwitcher: {
      switchCompany: "Changer d’entreprise",
      heading: "Entreprises",
      current: (name) => `Entreprise\u00a0: ${name}`,
      // Agreeing with "entreprise" (feminine).
      currentMark: "(actuelle)",
      switching: "Changement d’entreprise…",
    },
    // 0.30.0 — docs/user-admin-harmonization.md: keksdose's reviewed French for the admin
    // words (admin.users.*), Kurvenschmiede's for transfer, invitations and sessions,
    // kastlan's for the company, the throttle and "Se déconnecter partout"; written fresh
    // where no app had the sentence. Phrased so that no sentence about the reader needs
    // a gender ("déconnecté·e").
    emailChange: {
      title: "Adresse e-mail",
      current: "Adresse actuelle",
      newEmail: "Nouvelle adresse e-mail",
      password: "Mot de passe actuel",
      passwordHint: "Votre adresse sert à vous connecter, c’est pourquoi la changer demande votre mot de passe.",
      emailTagUse: (address) => `Utiliser ${address}`,
      emailTagHint:
        "Beaucoup de fournisseurs livrent nom+tag@… dans la même boîte, ce qui rend le courrier de cette application filtrable et traçable. Vérifiez que le vôtre le fait avant de vous y fier\u00a0: vous vous connecteriez avec l’adresse marquée.",
      submit: "Changer d’adresse e-mail",
      sameAsCurrent: "C’est déjà votre adresse.",
      emailTaken: "Un compte existe déjà avec cette adresse e-mail.",
      wrongPassword: "Le mot de passe est incorrect.",
      pending: (newEmail) => `Confirmez le lien que nous avons envoyé à ${newEmail}.`,
      pendingHint: (currentEmail) =>
        `D’ici là, vous continuez à vous connecter avec ${currentEmail}. Vérifiez aussi votre dossier de courrier indésirable.`,
      resend: "Renvoyer le lien",
      resent: "Nous avons renvoyé le lien.",
      cancel: "Annuler le changement",
      confirmed: (email) => `Votre adresse e-mail est désormais ${email}.`,
      passkeyNote:
        "Vos clés d’accès continuent de fonctionner. Votre appareil peut encore les afficher sous votre ancienne adresse.",
      rateLimited,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    // 0.36.0 — docs/notifications-harmonization.md §4.2: the notification cards. The push
    // and device words follow keksdose's reviewed French.
    notifications: {
      typesTitle: "Me notifier pour",
      typesDescription: "Choisissez ce dont vous êtes averti, et comment.",
      channelApp: "Dans l’app",
      channelPush: "Push",
      channelEmail: "E-mail",
      emailUnverified: "Confirmez votre adresse pour les recevoir.",
      digestCadence: "Fréquence",
      digestWeekly: "Hebdomadaire",
      digestMonthly: "Mensuelle",
      typesLoading: "Chargement des paramètres de notification…",
      typesEmpty: "Il n’y a aucune notification pour ce compte.",
      quietTitle: "Heures calmes",
      quietDescription: (inbox, held) =>
        held
          ? inbox
            ? "Les notifications push attendent pendant cette plage et arrivent à sa fin. Elles arrivent tout de suite dans votre boîte de réception."
            : "Les notifications push attendent pendant cette plage et arrivent à sa fin."
          : inbox
            ? "Aucune notification push pendant cette plage. Elles arrivent quand même dans votre boîte de réception."
            : "Aucune notification push pendant cette plage.",
      quietZone: (zone) => `Dans votre fuseau horaire (${zone}), qui suit le dernier appareil utilisé.`,
      quietFrom: "De",
      quietUntil: "Jusqu’à",
      quietIncomplete:
        "Définissez une heure de début et une heure de fin. Les heures calmes s’appliquent une fois les deux renseignées.",
      regions: {
        Africa: "Afrique",
        America: "Amériques",
        Antarctica: "Antarctique",
        Arctic: "Arctique",
        Asia: "Asie",
        Atlantic: "Atlantique",
        Australia: "Australie",
        Europe: "Europe",
        Indian: "Océan Indien",
        Pacific: "Pacifique",
      },
      pushTitle: "Notifications push",
      pushDescription: "Les notifications sur cet appareil, même quand l’app est fermée.",
      unsupported: "Ce navigateur ne prend pas en charge les notifications push.",
      iosInstall: (app) =>
        `Sur iPhone ou iPad, ajoutez d’abord ${app} à votre écran d’accueil\u00a0: iOS ne délivre les notifications qu’à l’app installée.`,
      notConfigured: "Les notifications push ne sont pas configurées sur ce serveur.",
      blocked: "Les notifications sont bloquées dans les réglages de ce navigateur.",
      on: "Les notifications sont activées pour cet appareil.",
      off: "Les notifications sont désactivées pour cet appareil.",
      otherAccount:
        "Ce navigateur reçoit les notifications d’un autre compte. Activez-les ici pour les recevoir sur le compte avec lequel vous êtes connecté.",
      sharedComputer:
        "Indisponible sur un ordinateur partagé\u00a0: ce navigateur continuerait à recevoir vos notifications après votre départ.",
      enable: "Activer les notifications",
      disable: "Désactiver",
      sendTest: "Envoyer un test",
      enableFailed: "Impossible d’activer les notifications.",
      noServiceWorker: "Impossible de joindre le service worker de l’app. Rechargez la page et réessayez.",
      pushTimeout: "Le service push du navigateur n’a pas répondu. Vérifiez votre connexion et réessayez.",
      testSent: (count) => `Test envoyé à ${n(count)} ${plural(count, "appareil", "appareils")}`,
      testNone: "Aucun appareil n’a accepté le test. Activez d’abord les notifications pour cet appareil.",
      testFailed: "Impossible d’envoyer la notification de test.",
      explainerTitle: "Activer les notifications\u202f?",
      explainerBody: (app) =>
        `${app} n’envoie de notifications que pour ce que vous choisissez, et vous pouvez les désactiver à tout moment.`,
      explainerHint: "Votre navigateur va ensuite demander l’autorisation.",
      explainerContinue: "Continuer",
      devicesTitle: "Appareils de notification",
      devicesDescription:
        "Tous les appareils qui reçoivent des notifications push pour votre compte. Retirez ceux que vous n’utilisez plus.",
      devicesLoading: "Chargement des appareils…",
      devicesEmpty: "Aucun appareil ne reçoit encore de notifications.",
      unknownDevice: "Appareil inconnu",
      thisDevice: "Cet appareil",
      added: (date) => `Ajouté le ${date}`,
      lastDelivery: (date) => `Dernière remise le ${date}`,
      noDelivery: "Aucune remise pour l’instant",
      failures: (count) => `${n(count)} ${plural(count, "remise échouée", "remises échouées")} d’affilée`,
      remove: "Retirer",
      // Starts with `remove`, the button's visible text, for voice control.
      removeItem: (device) => `Retirer ${device}`,
      removePrompt: "Ne plus envoyer de notifications à cet appareil\u202f?",
      deviceTypes: "Types sur cet appareil",
      deviceTypesDescription: "Désactivez un type pour le mettre en sourdine sur cet appareil seulement.",
      deviceTypesEmpty: "Aucun type n’a les notifications push activées.",
      inboxTitle: "Boîte de réception",
      inboxLoading: "Chargement des notifications…",
      inboxEmpty: "Vous êtes à jour.",
      markAllRead: "Tout marquer comme lu",
      clearAll: "Tout effacer",
      clearPrompt: "Supprimer toutes les notifications de votre boîte de réception\u202f?",
      showMore: "Afficher plus",
      bellLabel: "Notifications",
      bellUnread: (count) => `${n(count)} ${plural(count, "non lue", "non lues")}`,
      allNotifications: "Toutes les notifications",
      unsubscribeTitle: "Notifications par e-mail",
      unsubscribeAbout: (type) => `Vous recevez des e-mails concernant\u00a0: ${type}.`,
      unsubscribeGeneric: "Vous recevez des e-mails de notification.",
      stopThese: "Ne plus recevoir ces e-mails",
      stopAll: (app) => `Ne plus recevoir aucun e-mail de notification de ${app}`,
      stoppedThese: "C’est fait. Vous ne recevrez plus ces e-mails.",
      stoppedAll: (app) => `C’est fait. Vous ne recevrez plus d’e-mails de notification de ${app}.`,
      accountMail: "Les e-mails concernant votre compte continuent d’arriver.",
      turnBackOn: "Vous pouvez les réactiver à tout moment dans les paramètres.",
      stoppedHint: (accountMail, turnBackOn) => `${accountMail} ${turnBackOn}`,
      openSettings: "Ouvrir les paramètres",
      invalidLink: "Ce lien ne fonctionne plus. Vous pouvez désactiver les e-mails dans les paramètres.",
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    sessions: {
      title: "Sessions",
      description:
        "Une session ouverte sur un appareil que vous n’utilisez plus, ou auquel vous ne vous fiez pas\u202f? Déconnectez-vous partout.",
      signOutEverywhere: "Se déconnecter partout…",
      signOutEverywherePrompt:
        "Toutes les sessions prennent fin, y compris celle-ci\u00a0: cet appareil sera déconnecté lui aussi, et il faudra vous reconnecter ici.",
      confirmSignOutEverywhere: "Se déconnecter partout",
      list: "Vos sessions ouvertes",
      loading: "Chargement des sessions…",
      empty: "Aucune session à afficher.",
      current: "Cet appareil",
      unknownDevice: "Appareil inconnu",
      // A colon: `when` is either "il y a 3 heures" or a date.
      lastActive: (when) => `Dernière activité\u00a0: ${when}`,
      ip: (address) => `IP ${address}`,
      revoke: "Déconnecter",
      // Starts with `revoke`, the button's visible text, for voice control.
      revokeItem: (device) => `Déconnecter ${device}`,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    deleteAccount: {
      title: "Supprimer le compte",
      afterDays: (days) =>
        `Votre compte est désactivé immédiatement et effacé définitivement ${n(days)} ${plural(days, "jour", "jours")} plus tard.`,
      operator: "Votre compte est désactivé immédiatement, puis l’exploitant l’effacera définitivement.",
      arm: "Supprimer le compte…",
      prompt: "Toutes vos sessions prendront fin, sur tous les appareils, et votre compte ne pourra plus être utilisé.",
      handOver: (count) =>
        count < 2
          ? `${n(count)} élément visible par d’autres passera à un administrateur.`
          : `${n(count)} éléments visibles par d’autres passeront à un administrateur.`,
      confirm: "Supprimer mon compte",
      done: "Votre compte est désactivé. Déconnexion en cours.",
      requested:
        "Votre demande de suppression du compte a bien été reçue. Le compte est désactivé, et vos sessions sont fermées sur tous les appareils.",
      wrongPassword: "Le mot de passe est incorrect.",
      confirmationMismatch: "Ce n’est pas l’adresse de votre compte.",
      lastAdmin: "Votre compte est le dernier compte administrateur. Nommez d’abord quelqu’un d’autre administrateur.",
      lastAdminOf: (companies) =>
        `Votre compte est le dernier compte administrateur de ${companies}. Nommez-y d’abord quelqu’un d’autre administrateur.`,
      // keksdose's "ménage".
      householdHasMembers:
        "Votre ménage a d’autres membres, le compte ne peut donc pas être supprimé ici. Veuillez écrire à l’exploitant.",
      rateLimited,
      failed: "Votre compte n’a pas pu être supprimé. Veuillez réessayer.",
    },
    dataExport: {
      title: "Exporter vos données",
      description: "Téléchargez une copie des données de votre compte sous forme de fichier JSON.",
      download: "Télécharger mes données",
      started: "Votre téléchargement a commencé.",
      saveAgain: "Rien ne s’est passé\u202f? Enregistrer le fichier",
      rateLimited: (seconds) =>
        seconds && seconds > 0
          ? `Vous venez d’exporter vos données. Réessayez dans ${wait(seconds)}.`
          : "Vous venez d’exporter vos données. Veuillez réessayer dans une minute.",
      failed: "L’export a échoué. Veuillez réessayer.",
    },
    userRoster: {
      name: "Nom",
      email: "E-mail",
      role: "Rôle",
      state: "État",
      created: "Créé le",
      lastLogin: "Dernière connexion",
      never: "Jamais",
      actions: "Actions",
      actionsFor: (name) => `Actions pour ${name}`,
    },
    roleSelect: {
      label: "Rôle",
      rolesLegend: "Rôles",
      roleOf: (name) => `Rôle de ${name}`,
      lockedLastAdmin: "Le dernier compte administrateur actif garde ce rôle.",
      lockedSelf: "Vous ne pouvez pas changer votre propre rôle.",
      notForLastAdmin: "pas pour le dernier administrateur",
      notForSelf: "pas pour votre propre compte",
      unavailable: (role, reason) => `${role} (${reason})`,
    },
    reviewerScope: {
      languages: "Langues",
      hint: "Cochez les langues que cette personne relit.",
      none: "Aucune langue\u00a0: enregistrer retire le rôle de relecteur.",
      areas: "Limiter à",
      legalOnly: "Uniquement les pages légales",
      legalOnlyHint:
        "Mentions légales, politique de confidentialité et conditions d’utilisation\u00a0: pour un juriste plutôt que pour un locuteur natif.",
      failed: "Le rôle de relecteur n’a pas pu être enregistré. Veuillez réessayer.",
    },
    adminAction: {
      confirm: "Confirmer",
      cancel: "Annuler",
      close: "Fermer",
      lastAdmin: "C’est le dernier compte administrateur actif. Nommez d’abord quelqu’un d’autre administrateur.",
      self: "Vous ne pouvez pas faire cela sur votre propre compte.",
      confirmationMismatch: "L’adresse ne correspond pas à ce compte. Vérifiez sur quel compte vous êtes.",
      otherCompanies:
        "Ce compte appartient aussi à d’autres entreprises, seul l’exploitant de la plateforme peut donc faire cela. Vous pouvez plutôt le retirer de cette entreprise.",
      removeFromCompany: "Retirer de l’entreprise",
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    adminActionLog: {
      title: "Actions d’administration",
      empty: "Aucune action d’administration pour l’instant.",
      loading: "Chargement…",
      by: (actor) => `par ${actor}`,
      bySelf: "par la personne elle-même",
      automatic: "automatiquement",
      erased: "un compte effacé",
      filteredTo: (target) => `Uniquement ${target}`,
      showAll: "Afficher toutes les actions",
      filterBy: (target) => `Afficher uniquement les actions concernant ${target}`,
      notSent: "E-mail non envoyé",
      reviewerNone: "Rôle de relecteur retiré",
      // Agreeing with "compte" (masculine), like `accountState`.
      actions: {
        deactivate: "Désactivé",
        reactivate: "Réactivé",
        role: "Rôle modifié",
        password_change_require: "Nouveau mot de passe exigé",
        password_change_withdraw: "Exigence de mot de passe retirée",
        two_factor_reset: "Connexion à deux facteurs réinitialisée",
        mail_verification: "E-mail de confirmation envoyé",
        mail_reset: "E-mail de réinitialisation du mot de passe envoyé",
        reviewer: "Périmètre de relecture modifié",
        invite: "Invité",
        invite_resend: "Invitation renvoyée",
        invite_revoke: "Invitation révoquée",
        transfer: "Travail transmis",
        deletion_request: "Suppression demandée",
        deletion_cancel: "Suppression annulée",
        erase: "Compte effacé",
        plan: "Formule modifiée",
      },
      // 0.34 (§11.5): whole phrases per noun. The group's own agree with the noun
      // ("Équipe créée", Kurvenschmiede's feminine "équipe"), a member's with "compte",
      // as `actions` do. `budget` is keksdose's; `company` keeps
      // `actions.membership_remove`'s string.
      renamedFromTo: (from, to) => `de ${from} en ${to}`,
      groupActions: {
        group: {
          group_create: "Groupe créé",
          group_rename: "Groupe renommé",
          group_delete: "Groupe supprimé",
          group_deactivate: "Groupe désactivé",
          group_reactivate: "Groupe réactivé",
          membership_add: "Ajouté au groupe",
          membership_role: "Rôle dans le groupe modifié",
          membership_remove: "Retiré du groupe",
          deleted: "un groupe supprimé",
        },
        team: {
          group_create: "Équipe créée",
          group_rename: "Équipe renommée",
          group_delete: "Équipe supprimée",
          group_deactivate: "Équipe désactivée",
          group_reactivate: "Équipe réactivée",
          membership_add: "Ajouté à l’équipe",
          membership_role: "Rôle dans l’équipe modifié",
          membership_remove: "Retiré de l’équipe",
          deleted: "une équipe supprimée",
        },
        company: {
          group_create: "Entreprise créée",
          group_rename: "Entreprise renommée",
          group_delete: "Entreprise supprimée",
          group_deactivate: "Entreprise désactivée",
          group_reactivate: "Entreprise réactivée",
          membership_add: "Ajouté à l’entreprise",
          membership_role: "Rôle dans l’entreprise modifié",
          membership_remove: "Retiré de l’entreprise",
          deleted: "une entreprise supprimée",
        },
        budget: {
          group_create: "Budget créé",
          group_rename: "Budget renommé",
          group_delete: "Budget supprimé",
          group_deactivate: "Budget désactivé",
          group_reactivate: "Budget réactivé",
          membership_add: "Ajouté au budget",
          membership_role: "Rôle dans le budget modifié",
          membership_remove: "Retiré du budget",
          deleted: "un budget supprimé",
        },
      },
    },
    transferOwnership: {
      title: (name) => `Transmettre le travail de ${name}`,
      body: "Tout ce que possède ce compte passe au compte choisi, en une seule étape.",
      recipient: "Le transmettre à",
      choose: "Choisissez un compte…",
      chooseFirst: "Choisissez qui reçoit le travail",
      confirm: "Transmettre",
      deactivated: "désactivé",
      self: "le même compte",
      unavailable: (account, reason) => `${account} (${reason})`,
      noCandidates: "Aucun autre compte ne peut le recevoir.",
    },
    invitations: {
      email: "Adresse e-mail",
      invalidEmail: "Saisissez une adresse e-mail complète.",
      role: "Rôle",
      scope: "Portée",
      scopeNone: "Aucune",
      language: "Langue de l’invitation",
      note: "Note",
      invite: "Inviter",
      listTitle: "Invitations",
      empty: "Personne n’a encore été invité.",
      loading: "Chargement…",
      // Agreeing with "invitation" (feminine).
      status: { open: "Ouverte", accepted: "Acceptée", expired: "Expirée", revoked: "Révoquée" },
      sent: (date) => `Envoyée le ${date}`,
      // kastlan's "Valable jusqu’au".
      expires: (date) => `Valable jusqu’au ${date}`,
      invitedBy: (name) => `par ${name}`,
      resend: (email) => `Envoyer un nouveau lien à ${email}`,
      copyLink: "Copier le lien d’invitation",
      revoke: (email) => `Révoquer l’invitation de ${email}`,
      consoleHint:
        "Ce serveur n’envoie pas d’e-mails — ils sont écrits dans le journal du serveur. Copiez ici chaque lien d’invitation et transmettez-le vous-même\u00a0: il n’est affiché qu’une seule fois.",
      linkReady: (email) => `Le lien d’invitation pour ${email}, affiché cette seule fois\u00a0:`,
      notSent: (email) => `${email} est invité, mais l’e-mail n’a pas pu être envoyé. Renvoyez-le.`,
      sentAgain: (email) => `${email} avait déjà une invitation. Elle a été renvoyée avec un nouveau lien.`,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    characterCount: {
      count: (used, max) => `${n(used)} sur ${n(max)} ${plural(max, "caractère", "caractères")}`,
      remaining: (left) => `${n(left)} ${plural(left, "caractère restant", "caractères restants")}`,
      limitReached: "Limite de caractères atteinte",
    },
    countrySelect: {
      country: "Pays",
      search: "Rechercher un pays",
      others: "Autres pays",
    },
    inlineEdit: {
      edit: (label) => `Modifier ${label}`,
      failed: "La modification n’a pas pu être enregistrée.",
      empty: "Vide",
    },
    ibanInput: {
      format: "Un IBAN commence par un code pays de deux lettres et deux chiffres de contrôle.",
      country: (code) => `«\u202f${code}\u202f» n’est pas le code pays d’un IBAN.`,
      length: (actual, expected) =>
        `Un IBAN de ce pays compte ${n(expected)} caractères — celui-ci en compte ${n(actual)}.`,
      checksum: "Les chiffres de contrôle ne correspondent pas — un caractère est sans doute mal saisi.",
      qrRequired: "Ceci est un IBAN ordinaire. Une QR-facture exige le QR-IBAN du compte.",
      qrNotAllowed:
        "Ceci est un QR-IBAN, qui ne reçoit que des paiements par QR-facture. Saisissez l’IBAN ordinaire du compte.",
    },
    phoneInput: {
      countryCode: "Indicatif du pays",
      other: "Autre",
    },
    columnMapper: {
      paste: "Coller un tableau",
      pasteHint: "Copiez les lignes d’un tableur et collez-les ici, ou déposez un fichier CSV ou texte.",
      chooseFile: "Choisir un fichier",
      readError: (name) => `«\u202f${name}\u202f» n’a pas pu être lu`,
      headerRow: "La première ligne contient les noms des colonnes",
      summary: (columns, rows) =>
        `${n(columns)} ${plural(columns, "colonne", "colonnes")}, ${n(rows)} ${plural(rows, "ligne", "lignes")}`,
      // Fragments of the summary line. "Séparé par…" would have to agree with a noun the
      // line does not name, so the separator is stated as a value.
      separatorSemicolon: "séparateur\u00a0: point-virgule",
      separatorComma: "séparateur\u00a0: virgule",
      separatorTab: "séparateur\u00a0: tabulation",
      separatorSpace: "séparateur\u00a0: espace",
      // The examples stay as written: they show the convention, not the reader's locale.
      decimalComma: "virgule décimale (1,5)",
      decimalPoint: "point décimal (1.5)",
      unreadCount: (count) =>
        count < 2 ? `${n(count)} ligne n’a pas pu être lue` : `${n(count)} lignes n’ont pas pu être lues`,
      unreadLine: (line) => `La ligne ${line} n\u2019a pas pu être lue`,
      unreadMore: (count) => `…et ${n(count)} ${plural(count, "autre", "autres")}`,
      noRows: "Aucune ligne de ce texte ne se lit comme une ligne du tableau.",
      table: "Colonnes et leurs rôles",
      columnN: (column) => `Colonne ${column}`,
      roleOf: (column) => `Que contient la colonne «\u202f${column}\u202f»\u202f?`,
      ignore: "Ignorer",
      requiredRole: (role) => `${role} (obligatoire)`,
      requiredRoleShort: (role) => `${role} *`,
      previewOf: (shown, total) =>
        shown < 2 ? `La première ligne sur ${n(total)}` : `Les ${n(shown)} premières lignes sur ${n(total)}`,
      // `roles` arrives joined with "ou" ("Débit ou Crédit").
      oneOf: (roles) => `${roles} (au choix)`,
      missing: (roles) => `Il manque encore\u00a0: ${roles}.`,
    },
    translationReview: {
      statusMissing: "Manquant",
      statusUnreviewed: "Non relu",
      statusChanged: "Modifié depuis la relecture",
      statusNeedsChange: "À modifier",
      statusApproved: "Approuvé",
      statusFilter: "Statut",
      all: "Tous",
      filterCount: (label, count) => `${label} · ${n(count)}`,
      source: "Textes",
      allSources: "Tous les textes",
      namespace: "Domaine",
      allNamespaces: "Tous les domaines",
      search: "Rechercher dans les clés et les textes",
      placeholdersOnly: (count) => `Seulement les problèmes d’espaces réservés (${n(count)})`,
      placeholderChip: "Espaces réservés",
      key: "Clé",
      statusColumn: "Statut",
      empty: "Aucun texte ne correspond à ces filtres.",
      missingText: "Manquant dans cette langue",
      progress: (approved, total) => `${n(approved)} sur ${n(total)} ${plural(approved, "approuvé", "approuvés")}`,
      localeProgress: (approved, total) => `${n(approved)}/${n(total)}`,
      locales: "Langues",
      approve: "Approuver",
      flag: "À modifier",
      suggest: "Proposer une traduction",
      flagRow: "Signaler une modification…",
      suggestRow: "Ajouter une traduction…",
      reset: "Marquer comme non relu",
      cancel: "Annuler",
      approveSelected: "Approuver la sélection",
      resetSelected: "Marquer la sélection comme non relue",
      selectShown: "Sélectionner tout ce qui est affiché",
      changedSince: "Ce texte a été modifié après la relecture. Veuillez le relire.",
      reviewedWording: "Formulation lors de la relecture",
      reviewedReference: "Référence lors de la relecture",
      placeholderMismatch: (reference, text) =>
        `Les espaces réservés diffèrent de la référence — référence\u00a0: ${reference}\u202f; ce texte\u00a0: ${text}. L’application y insère des valeurs, ils doivent donc rester exactement tels quels.`,
      lastApproved: (name, date) => `Approuvé par ${name} le ${date}`,
      lastFlagged: (name, date) => `Signalé à modifier par ${name} le ${date}`,
      erasedReviewer: "un compte supprimé",
      suggestion: "Meilleure formulation",
      translation: "Traduction",
      note: "Remarque (facultatif)",
      notePlaceholder: "Ce qui ne va pas, ou ce qu’il faut garder en tête",
      readOnly: "Vous pouvez consulter cette langue, mais pas la relire.",
      scope: (areas) => `Votre relecture se limite à\u00a0: ${areas}.`,
      exportCorrections: (count) => `Exporter les corrections (${n(count)})`,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
      approvedToast: (count) => (count < 2 ? "Texte approuvé" : `${n(count)} textes approuvés`),
      clearedToast: (count) =>
        count < 2 ? "Texte marqué comme non relu" : `${n(count)} textes marqués comme non relus`,
      groupCount: (unreviewed, total) => `${n(unreviewed)} non ${plural(unreviewed, "relu", "relus")} / ${n(total)}`,
      approveGroup: (count) => `Approuver les non relus (${n(count)})`,
      confirmGroup: (count, group) =>
        count < 2
          ? `Approuver le texte non relu de «\u202f${group}\u202f»\u202f?`
          : `Approuver les ${n(count)} textes non relus de «\u202f${group}\u202f», y compris ceux qui ne sont pas à l’écran\u202f?`,
    },
    // 0.31.0 — docs/settings-harmonization.md §4.3 and docs/landing-demo-harmonization.md
    // §4–§5: the settings shell, the landing page's generic words and the demo. The help
    // lines name things as `accountSettings`, `sessions` and `dataExport` do, and no
    // sentence about the reader needs a gender ("informé·e").
    settings: {
      title: "Paramètres",
      search: "Rechercher dans les paramètres",
      searchPlaceholder: "Rechercher dans les paramètres…",
      results: "Paramètres correspondants",
      noMatches: (query) => `Aucun paramètre ne correspond à «\u202f${query}\u202f».`,
      // As `commandPalette.clear`.
      clearSearch: "Effacer la recherche",
      back: "Retour aux paramètres",
      sections: "Sections des paramètres",
      matchCount: (count) => `${n(count)} ${plural(count, "résultat", "résultats")}`,
      groups: {
        appearance: {
          title: "Apparence",
          help: "Langue, thème et apparence de l’application sur cet appareil.",
        },
        account: {
          title: "Compte",
          help: "Votre profil et votre adresse e-mail.",
        },
        security: {
          title: "Sécurité",
          help: "Votre connexion, et les appareils où elle est ouverte.",
        },
        notifications: {
          title: "Notifications",
          help: "Quelles notifications vous recevez, quand et sur quels appareils.",
        },
        data: {
          title: "Données",
          help: "Exportez ce qui vous appartient, ou supprimez-le avec votre compte.",
        },
      },
    },
    landing: {
      signIn: "Se connecter",
      requestAccess: "Demander l’accès",
      getStarted: "Commencer",
      tryDemo: "Essayer la démo",
      openApp: "Ouvrir l’application",
      continueDemo: "Continuer la démo",
      siteNavLabel: "Autres pages",
      // As `legal.notice` ("Bêta fermée").
      beta: "Bêta",
      // Plain text: a mail's subject and body lines, never HTML. The no-break space
      // before the colon, as everywhere in this catalogue.
      accessSubject: (app) => (app ? `Accès à ${app}` : "Demande d’accès"),
      accessName: "Nom\u00a0:",
      accessCompany: "Entreprise\u00a0:",
      accessUse: "Utilisation prévue\u00a0:",
    },
    demo: {
      starting: "Démarrage de la démo…",
      rateLimited: (minutes) =>
        minutes
          ? `Trop de démos depuis ce réseau. Réessayez dans ${n(minutes)}\u00a0min.`
          : "Trop de démos depuis ce réseau. Réessayez plus tard.",
      capacity: "La démo est complète pour le moment. Réessayez plus tard.",
      unavailable: "La démo n’est pas disponible pour le moment.",
      failed: "La démo n’a pas pu être lancée. Veuillez réessayer.",
      // As `legal.backHome`.
      backToStart: "Retour à l’accueil",
      hoursLeft: (hours, minutes) => `Démo · il reste ${n(hours)}\u00a0h ${n(minutes)}\u00a0min`,
      minutesLeft: (minutes) => `Démo · il reste ${n(minutes)}\u00a0min`,
      badge: "Démo",
      readOnly: "Vous consultez des données d’exemple. Aucune modification n’est possible.",
      sandbox: "Ce que vous créez vous-même est supprimé à la fin de la démo.",
      details: "Détails de la démo",
      writeLocked: "Impossible dans la démo.",
      endedTitle: "La démo est terminée",
      endedReadOnly: "Les données d’exemple sont réinitialisées régulièrement.",
      endedSandbox:
        "Les données d’exemple sont réinitialisées régulièrement\u202f; ce que vous avez créé dans la démo est supprimé.",
      restart: "Lancer une nouvelle démo",
    },
    // 0.32.0 — docs/billing-harmonization.md §7, §10 and §12.24: "formule" is what is
    // bought (Free, Pro), "abonnement" the standing arrangement and the settings group;
    // "résilier", the word for ending a contract. "Vous".
    billing: {
      group: "Abonnement",
      plans: "Formules",
      interval: "Période de facturation",
      // Agreeing with "période".
      yearly: "Annuelle",
      monthly: "Mensuelle",
      // As `currency.currency`.
      currency: "Devise",
      perYear: "par an",
      perMonth: "par mois",
      vatIncluded: "TVA incluse",
      free: "Gratuit",
      notOffered: "Non proposée pour cette période de facturation",
      // As `progressBar.unlimited`.
      unlimited: "Illimité",
      limits: "Limites",
      features: "Inclus",
      current: "Formule actuelle",
      choose: (plan) => `Choisir ${plan}`,
      upgrade: (plan) => `Passer à ${plan}`,
      downgrade: (plan) => `Changer pour ${plan}`,
      isCurrent: "C’est votre formule actuelle.",
      pickFirst: "Choisissez d’abord une formule.",
      // Agreeing with "abonnement".
      status: {
        trialing: "Essai",
        active: "Actif",
        past_due: "Paiement en retard",
        canceled: "Résilié",
        expired: "Expiré",
        comped: "Offert",
      },
      // 0.55 (§7, Marcel 2026-11-04): the standing line. keksdose's reviewed French
      // (`billing.trial_until`, …); `ended` is the first sentence of `planEnded`.
      standing: {
        ended: "Votre formule a pris fin.",
        pastDue: "Le paiement a échoué — nous réessayons. Votre formule reste active entre-temps.",
        trialUntil: (date) => `Essai jusqu’au ${date}`,
        freeUntil: (date) => `Gratuit jusqu’au ${date}`,
        free: "Gratuit, sans date de fin",
        endsOn: (date) => `Prend fin le ${date}`,
        renewsOn: (date) => `Se renouvelle le ${date}`,
      },
      trialEnding: (days) =>
        `Votre période d’essai se termine ${inDays(days)}. Vous pourrez ensuite continuer à tout consulter, mais il vous faudra une formule pour apporter des modifications.`,
      grantEnding: (days) =>
        `Votre accès gratuit se termine ${inDays(days)}. Vous pourrez ensuite continuer à tout consulter, mais il vous faudra une formule pour apporter des modifications.`,
      paymentFailed:
        "Votre dernier paiement n’a pas abouti. Mettez à jour votre moyen de paiement pour conserver votre formule.",
      planEnded:
        "Votre formule a pris fin. Vous pouvez encore tout consulter et exporter\u202f; choisissez une formule pour pouvoir de nouveau apporter des modifications.",
      // Never why: the owner's payment status is the owner's personal data (§12.6).
      guestReadOnly: (item) =>
        item
          ? `«\u202f${item}\u202f» est en lecture seule pour le moment\u202f; son propriétaire peut lever cette restriction.`
          : "Ceci est en lecture seule pour le moment\u202f; son propriétaire peut lever cette restriction.",
      processing:
        "Votre paiement est en cours de traitement. Votre formule démarre dès qu’il est confirmé\u202f; cette page se met à jour d’elle-même.",
      choosePlan: "Choisir une formule",
      updatePayment: "Mettre à jour le moyen de paiement",
      // 0.42 (§16.7 A): for an admin who isn't the buyer.
      paymentFailedAskBuyer: (buyer) =>
        buyer
          ? `Le paiement a échoué. ${buyer} peut mettre à jour le moyen de paiement.`
          : "Le paiement a échoué. L’administrateur qui a souscrit l’abonnement peut mettre à jour le moyen de paiement.",
      checkAgain: "Vérifier à nouveau",
      lockReason:
        "Votre formule a pris fin. Choisissez une formule pour pouvoir de nouveau apporter des modifications.",
      // As `characterCount.limitReached` ("Limite de caractères atteinte").
      limitReached: "Limite de la formule atteinte",
      limitUpgrade: "Pour en ajouter davantage, choisissez une formule avec une limite plus élevée.",
      limitContact: "Pour en ajouter davantage, demandez-nous une limite plus élevée.",
      askForMore: "Demander plus",
      // Both figures arrive formatted; "sur", as `characterCount.count`.
      usage: (used, limit) => `${used} sur ${limit}`,
      contactSubject: (dimension) => `Limite de la formule\u00a0: ${dimension}`,
      // The toast's figure line (§14.11) and the plan change's over-limit lines (§14.12):
      // a key of its own for the space before the colon.
      limitUsageLine: (dimension, used, limit) => `${dimension}\u00a0: ${used} sur ${limit}`,
      manage: "Paiement et factures",
      cancel: "Résilier l’abonnement",
      // §14.5: no customer at the provider yet, so no portal to open.
      notAtProvider:
        "Rien à gérer pour l’instant. Les paiements et les factures apparaîtront ici dès que vous aurez une formule payante.",
      // §14.4: the pay page's lines, built into its bundle.
      payOpening: "Ouverture du paiement sécurisé…",
      payNothing: "Il n’y a rien à payer ici. Pour choisir une formule, revenez à l’application.",
      payFailed: "Le paiement n’a pas pu s’ouvrir. Veuillez revenir en arrière et réessayer dans un instant.",
      payBack: "Le paiement a été fermé. Vous pouvez revenir en arrière, ou recharger cette page pour le rouvrir.",
      payDone: "Paiement effectué. Vous pouvez fermer cette page.",
      // 0.39 (§15.2.10): PlanSwitchConfirm.
      switchTitle: "Changer de formule",
      switchFromTo: (from, to) => `De ${from} à ${to}`,
      switchChargedNow: "Débité maintenant",
      switchCredited: "Crédité sur vos prochains paiements",
      switchNextCharge: (date) => `Prochain prélèvement le ${date}`,
      switchConfirm: "Changer de formule",
      // 0.42 (§16): the portal for the buyer only, the in-app cancel, the grant warning.
      buyerHolds: (buyer) =>
        buyer
          ? `Le moyen de paiement et les factures sont gérés par ${buyer}, qui a souscrit l’abonnement.`
          : "Le moyen de paiement et les factures sont gérés par l’administrateur qui a souscrit l’abonnement.",
      cancelConfirmTitle: "Résilier l’abonnement",
      cancelConfirmBody: (date) => `Votre abonnement prendra fin le ${date}. D’ici là, tout fonctionne comme avant.`,
      cancelConfirmAction: "Résilier maintenant",
      keepSubscription: "Conserver l’abonnement",
      portalOpensNewTab: (provider, app) =>
        `Le paiement et les factures s’ouvrent chez ${provider} dans un nouvel onglet\u202f; ${app ? `${app} reste ouvert ici` : "cette page reste ouverte"}.`,
      grantWarningTitle: "Votre accès gratuit continue",
      grantWarningBody:
        "Votre accès gratuit n’a pas de date de fin. Tant qu’il dure, un achat ne change pas votre formule\u00a0: vous paieriez pour une formule qui ne s’applique pas.",
      grantWarningAction: "Acheter quand même",
      waitingChanges: (count) =>
        `${n(count)} ${plural(count, "modification en attente", "modifications en attente")} d’une formule`,
      // "Abandonner", as `wizard.cancelConfirmLabel`.
      discardWaiting: "Abandonner les modifications en attente",
      notConfigured: "Les paiements ne sont pas encore configurés. Veuillez réessayer plus tard.",
      disabled: "Les abonnements ne sont pas disponibles ici.",
      // §14.2: server-kit 0.7's refusals. "Paiement et factures", as `manage`.
      providerUnavailable:
        "Le prestataire de paiement est injoignable pour le moment. Veuillez réessayer dans un instant.",
      alreadySubscribed: "Vous avez déjà un abonnement. Changez de formule ci-dessus.",
      planNotSold:
        "Cette formule n’est pas proposée pour cette période de facturation ou cette devise. Veuillez en choisir une autre.",
      // 0.39 (§15.2.10): the plan switch's refusals.
      notSubscribed: "Aucun abonnement en cours à modifier. Choisissez une formule pour vous abonner.",
      planUnchanged: "C’est déjà votre formule. Choisissez une autre formule ou une autre période de facturation.",
    },
    // 0.33.0 — docs/billing-harmonization.md §14.12: the operator's plan parts, "formule"
    // as in `billing`. "Vous".
    planChange: {
      column: "Formule",
      title: "Changer de formule",
      confirm: "Changer de formule",
      plan: "Formule",
      current: (plan) => `Formule actuelle\u00a0: ${plan}`,
      keepsItems: "Une formule plus petite bloque seulement les nouvelles créations\u202f; rien n’est supprimé.",
      until: "Gratuit jusqu’au",
      untilHint: "Laissez vide pour aucune fin. Une bêta en cours garde sa propre fin.",
      needsChange: "Choisissez une autre formule ou une date de fin.",
      changed: (from, to) => `Formule changée de ${from} à ${to}.`,
      set: (to) => `Formule définie sur ${to}.`,
      keptBeta: "La bêta garde sa fin\u202f; seule la formule a changé.",
      untilDone: (date) => `Gratuit jusqu’au ${date}.`,
      overLimit:
        "Au-delà de la limite de la nouvelle formule\u00a0: rien n’est supprimé, les nouveaux éléments sont bloqués.",
      // Figures formatted; "sur", as `billing.usage`. The app's word follows the limit,
      // in its form (0.33.1): "1 sur 1 budget", "1 sur 5 budgets" — and French reads 0
      // as singular, which the forms' `one` covers.
      usageOf: (used, limit, dimension) => `${used} sur ${limit} ${dimension}`,
    },
    // 0.32.0 — docs/text-size-harmonization.md §6: the text-size and contrast settings in
    // the "Apparence" group. The steps agree with "taille", the modes with "contraste".
    appearance: {
      textSize: "Taille du texte",
      textSizeHelp: "Des lettres plus grandes, et une mise en page qui leur fait de la place.",
      textSizes: { normal: "Normale", large: "Grande", xlarge: "Très grande" },
      contrast: "Contraste",
      contrastHelp:
        "Le contraste renforcé assombrit les textes discrets et les lignes, et épaissit les contours de focus. «\u202fSystème\u202f» suit le réglage de cet appareil.",
      contrastModes: { system: "Système", standard: "Standard", more: "Renforcé" },
      saveFailed: "Impossible de l’enregistrer dans votre compte. Le réglage s’applique tout de même sur cet appareil.",
      // 0.46: DateFormatSetting (keksdose's words where it has them).
      dateFormat: "Format de date",
      dateFormatHelp:
        "Comment les dates sont écrites dans toute l’app. Indépendant de la langue de l’interface, vous pouvez donc lire l’app en anglais et voir quand même des dates à la française.",
      dateFormatAuto: "Suivre la langue",
      // 0.46: AccountMenuTextSize (keksdose live #426).
      textSmaller: "Texte plus petit",
      textLarger: "Texte plus grand",
    },
    // 0.36.0 — docs/settings-harmonization.md §11.3: resetting this device's settings, the
    // last card of "Apparence". "Réglages", as `contrastHelp` says "réglage".
    deviceReset: {
      title: "Réinitialiser cet appareil",
      description:
        "Rétablit les valeurs par défaut de l’apparence de cet appareil et de l’état dans lequel ses tableaux et ses panneaux ont été laissés. Votre compte, vos données et votre connexion ne sont pas touchés.",
      action: "Réinitialiser les réglages de cet appareil",
      confirmTitle: "Réinitialiser les réglages de cet appareil ?",
      confirmBody:
        "Le thème, les couleurs, la taille du texte, le contraste et la langue reprennent ici leurs valeurs par défaut, et les tableaux et les panneaux s’ouvrent comme la première fois. Si votre compte définit une langue, une taille de texte ou un contraste, cet appareil s’y conforme de nouveau. Votre compte et vos autres appareils restent tels quels.",
      confirmAction: "Réinitialiser",
      done: "Les réglages de cet appareil ont retrouvé leurs valeurs par défaut.",
      keywords: "réinitialiser défaut appareil restaurer rétablir apparence tableaux disposition",
    },
    // 0.71 — FeatureLevelSetting.
    featureLevel: {
      title: "Fonctionnalités",
      description: "Ce que l’application affiche. Ce qui contient déjà vos données reste visible.",
      level: "Niveau",
      areas: "Domaines",
      areasHint: "Un domaine s’affiche à chaque niveau ; le niveau décide de son étendue.",
      saveFailed: "Votre choix n’a pas pu être enregistré. Veuillez réessayer.",
      keywords: "simple avancé fonctionnalités niveau domaines",
    },
    // 0.71 — OnboardingChecklist (keksdose's setup checklist).
    onboarding: {
      title: "Premiers pas",
      progress: (done, total) => `${n(done)} sur ${n(total)} terminé${done > 1 ? "s" : ""}`,
      start: "Commencer",
      doneStep: "terminé",
      openStep: "à faire",
      dismiss: "Masquer",
    },
    // 0.61 — SwipeSetting: keksdose's `settings.swipe_*`, its French wording.
    swipeSetting: {
      title: "Gestes de balayage",
      description:
        "Comment les lignes de liste réagissent à un glissement horizontal — au toucher, ou en faisant glisser avec la souris.",
      surfacePicker: "Quelle liste",
      surfaces: { feedback: "Retours", translationReview: "Traductions" },
      right: "Balayer vers la droite",
      left: "Balayer vers la gauche",
      primary: "Balayage court",
      secondary: "Balayage long",
      none: "— aucune —",
      nextStatus: "Statut suivant",
      help: "Un glissement court déclenche la première action\u00a0; glisser plus loin déclenche la seconde. Une action qu’une ligne donnée ne peut pas effectuer est sautée, la suivante prend sa place.",
      saveDefault: "Définir comme mes valeurs par défaut",
      reset: "Rétablir les valeurs par défaut",
      resetMine: "Revenir à mes valeurs par défaut",
      defaultSaved: "Rétablir revient désormais aux valeurs par défaut que vous avez enregistrées.",
      resetShipped: "Restaurer les valeurs d’origine",
      keywords: "balayer balayage geste glisser gauche droite court long lignes listes",
    },
    rowActions: {
      actions: "Actions",
      actionsFor: (name) => `Actions pour ${name}`,
      confirmTitle: (action, name) => (name ? `${action} «\u00a0${name}\u00a0»\u00a0?` : `${action}\u00a0?`),
      confirmBody: "Cette action est irréversible.",
    },
    appShellMore: {
      more: "Plus",
      moreTitle: "Autres pages",
      overview: "Vue d’ensemble",
    },
    // 0.42.0 — docs/admin-harmonization.md §3.1: the admin area's shared words.
    mailTestCard: {
      title: "E-mail de test",
      description:
        "Envoie un e-mail à votre propre adresse, par le transport avec lequel cette installation envoie tous ses e-mails.",
      transport: (backend) => `Transport\u00a0: ${backend}`,
      action: "M’envoyer un e-mail de test",
      sent: (address) => `Envoyé à ${address}. Vérifiez la boîte de réception.`,
      console: "Le transport console ne fait que journaliser les e-mails\u00a0; rien n’a été envoyé.",
      failed: "Envoi impossible. Le journal du serveur contient la réponse du fournisseur.",
      rateLimited,
      keywords: "e-mail test courriel transport smtp resend console envoyer distribution",
    },
    adminArea: {
      title: "Administration",
      waiting: (count) => `${n(count)} en attente`,
      waitingLabel: (label, count) => `${label}, ${n(count)} en attente`,
      forbiddenTitle: "Réservé aux administrateurs",
      forbiddenBody: (appName) =>
        `C’est ici que les administrateurs gèrent ${appName}. Votre compte ne peut pas ouvrir cette page.`,
      forbiddenHome: "Aller à la page d’accueil",
      forbiddenReviewer: "Relire les traductions",
      sections: {
        overview: { title: "Vue d’ensemble", help: "Ce qui est en attente, en un coup d’œil." },
        users: { title: "Utilisateurs", help: "Qui a un compte, et ce que chacun peut faire." },
        invitations: {
          title: "Invitations",
          help: "Invitez des personnes par e-mail dans leur langue\u202f; renvoyez ou révoquez les invitations encore ouvertes.",
        },
        billing: { title: "Facturation", help: "L’offre, le paiement et les factures." },
        activity: { title: "Activité", help: "Ce que les administrateurs ont fait, du plus récent au plus ancien." },
      },
      tiles: {
        feedbackWaiting: "À trier",
        deletionRequests: "Demandes de suppression",
        invitationsPending: "Invitations en attente",
        users: "Utilisateurs",
        usersNew: (count) => `${n(count)} ${plural(count, "nouveau", "nouveaux")} en 7 jours`,
        awaitingVerdict: "En attente d’un verdict",
        awaitingVerdictHint: "Traités, en attente de votre confirmation ou de celle de la personne qui les a signalés",
        releasedForWork: "Prêts à traiter",
        releasedForWorkHint: "Prêts, reprise demandée ou en cours",
      },
      overviewError: "La vue d’ensemble n’a pas pu être chargée.",
      retry: "Réessayer",
      tools: "Outils",
    },
    // 0.42.0 — docs/top-bar-harmonization.md §3.1: the top bar's shared parts, keksdose's
    // reviewed sync words where they are not about its budgets; "formule" as `billing`.
    topBarParts: {
      tours: {
        menu: "Visites guidées",
        newDot: "Nouvelles visites",
        thisPage: "Sur cette page",
        newTours: "Nouvelles visites",
        allTours: "Toutes les visites…",
        badgeNew: "Nouveau",
        completed: "Terminée",
        badgeUpdated: "Mise à jour",
        updatedDot: "Visites mises à jour",
        newAndUpdated: "Nouvelles et mises à jour",
      },
      sync: {
        blocked: (count) =>
          `${n(count)} ${plural(count, "modification ne peut pas être envoyée", "modifications ne peuvent pas être envoyées")} depuis cet appareil`,
        offline:
          "Hors ligne — les modifications sont enregistrées sur cet appareil et seront synchronisées à la reconnexion",
        refused: "Le serveur a refusé la dernière synchronisation",
        syncing: "Synchronisation…",
        pending: (count) =>
          `${n(count)} ${plural(count, "modification", "modifications")} en attente de synchronisation`,
        syncedAt: (time) => `Synchronisé à ${time}`,
        idle: "À jour",
        syncHint: "Touchez pour synchroniser maintenant",
        offlineHint: "rien à synchroniser hors ligne",
        withHint: (state, hint) => `${state} — ${hint}`,
        scoped: (scope, state) => `${scope}\u00a0: ${state}`,
        offlineShort: "Hors ligne",
        syncingShort: "Synchronisation…",
        waitingShort: (count) => `${n(count)} en attente`,
        refusedShort: "Non synchronisé",
        offlineUnsaved: "Hors ligne — les modifications ne peuvent pas être enregistrées avant la reconnexion",
        saving: "Enregistrement…",
        waitingForTab: "En attente de la fin de la synchronisation dans un autre onglet",
        waitingForTabShort: "Attente d’un onglet",
      },
      dev: {
        menu: "Outils de dev",
        overridesOn: "Forçages actifs",
        roleHeading: "Dev · rôle",
        plan: (value) => `Formule\u00a0: ${value}`,
        planHeading: "Dev · formule",
        backTo: (role) => `Revenir à ${role}`,
        billingOff: "La facturation est désactivée en local\u00a0: les formules ne changent rien",
      },
    },
    // 0.66: TopBarNav — the page links' landmark (no word for "navigation": a screen
    // reader adds the role) and the menu button they fold into.
    topBarNav: {
      navigation: "Pages",
      menu: "Menu",
    },
    // 0.45.0 — docs/local-first-harmonization.md §1.6 (`@eifi1/ui-kit/offline`): keksdose's
    // reviewed words (nav.logout_queued_*, pwa.*) where it has the language.
    signOutPending: {
      title: "Certaines modifications ne sont pas encore enregistrées sur le serveur",
      lost: (count) =>
        count < 2
          ? `${n(count)} modification attend encore la synchronisation. La déconnexion efface la copie de cet appareil, et c’est la seule.`
          : `${n(count)} modifications attendent encore la synchronisation. La déconnexion efface la copie de cet appareil, et c’est la seule.`,
      kept: (count) =>
        count < 2
          ? `${n(count)} modification attend encore la synchronisation. Elle reste sur cet appareil pour vous et sera synchronisée à votre prochaine connexion ici.`
          : `${n(count)} modifications attendent encore la synchronisation. Elles restent sur cet appareil pour vous et seront synchronisées à votre prochaine connexion ici.`,
      syncNow: "Synchroniser maintenant",
      signOutAnyway: "Se déconnecter quand même",
      discardWaiting: "Abandonner les modifications en attente",
      cancel: "Annuler",
    },
    pwaUpdate: {
      updateAvailable: "Une nouvelle version est disponible.",
      reload: "Recharger",
    },
    sharedComputer: {
      label: "C’est un ordinateur partagé",
      hint: "Aucune copie de vos données ne reste sur cet appareil. Les pages ne s’ouvrent alors qu’avec une connexion.",
      idleWarning: "Rien ne s’est passé ici depuis un moment. La session prendra fin dans une minute.",
      staySignedIn: "Continuer la session",
    },
    // 0.55 — docs/top-bar-harmonization.md §2.6.1: keksdose's reviewed words (sync.held_*,
    // sync.discard_held_*, sync.switch_back_held) without its budgets.
    heldChanges: {
      message: (count) =>
        count < 2
          ? `${n(count)} modification ne peut pas être envoyée d’ici. Elle reste sur cet appareil jusqu’à ce qu’elle puisse être envoyée, ou jusqu’à ce que vous l’abandonniez.`
          : `${n(count)} modifications ne peuvent pas être envoyées d’ici. Elles restent sur cet appareil jusqu’à ce qu’elles puissent être envoyées, ou jusqu’à ce que vous les abandonniez.`,
      switchBack: "Revenir",
      discard: "Abandonner…",
      confirmTitle: (count) =>
        `Abandonner ${n(count)} ${plural(count, "modification qui ne peut pas être envoyée", "modifications qui ne peuvent pas être envoyées")} d’ici\u202f?`,
      confirmBody: (count) =>
        count < 2
          ? "Elle ne pourra pas être récupérée. Cet appareil se synchronise ensuite avec les données du serveur."
          : "Elles ne pourront pas être récupérées. Cet appareil se synchronise ensuite avec les données du serveur.",
      confirmAction: "Abandonner",
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    // 0.55 (keksdose dev #638): the "suggested from" caption under a field — the kit's
    // default when the app names no source, and the button that takes the value back out.
    fieldSuggestion: {
      suggested: "Suggéré",
      clear: "Effacer",
      clearName: (field) => (field ? `Effacer la suggestion pour «\u202f${field}\u202f»` : "Effacer la suggestion"),
    },
    // 0.55: keksdose's reviewed headings (changelog.section_*) where it had one.
    releaseNotes: {
      version: (version) => `v${version}`,
      sections: {
        breaking: "Changements incompatibles",
        added: "Nouveau",
        changed: "Modifié",
        fixed: "Corrigé",
        deprecated: "Obsolète",
        removed: "Supprimé",
        security: "Sécurité",
        reverted: "Annulé",
      },
    },
    // 0.57 (keksdose SL-10): a quantity's words — "pce" (pièce), the usual abbreviation
    // for pieces (g, kg, ml, cl, dl and l are SI symbols in every language), the unit select's
    // name, and the suggestion's lead and button.
    quantity: {
      pcs: "pce",
      unit: (field) => (field ? `Unité pour «\u202f${field}\u202f»` : "Unité"),
      suggested: "Suggéré",
      takeSuggestion: (quantity) => `Utiliser ${quantity}`,
    },
    // 0.58 (keksdose SL-10): a row moved by hand — the two actions, why one is not
    // available at an end, and the move as a screen reader hears it ("sur", as
    // `dataTable.pageChanged`).
    reorder: {
      moveUp: "Monter",
      moveDown: "Descendre",
      atTop: "Déjà tout en haut",
      atBottom: "Déjà tout en bas",
      moved: (position, total) => `Déplacé en position ${n(position)} sur ${n(total)}`,
    },
    // 0.63 (auth §12.9, server-kit 0.29): describeAccountFailure — every coded refusal of the
    // account routes; the older codes in the words the kit's forms already use for them.
    accountFailure: {
      codes: {
        invalid_credentials: "L’adresse e-mail ou le mot de passe est incorrect.",
        registration_closed:
          "Les nouveaux comptes ne sont créés que sur invitation. Demandez à l’exploitant d’inviter votre adresse e-mail.",
        email_taken: "Un compte existe déjà avec cette adresse e-mail.",
        invitation_invalid: "Ce lien d’invitation n’est pas valide.",
        invitation_expired: "Cette invitation a expiré. Demandez-en une nouvelle.",
        token_invalid: "Ce lien est invalide ou a expiré.",
        token_expired: "Ce lien a expiré. Demandez-en un nouveau.",
        account_inactive: "Ce compte est désactivé.",
        session_ended: "Votre session a pris fin. Veuillez vous reconnecter.",
        not_signed_in: "Vous n’êtes pas connecté. Veuillez vous connecter.",
        admin_required: "Seul un administrateur peut faire cela.",
        password_unchanged: "Le nouveau mot de passe est identique à l’actuel. Choisissez-en un autre.",
        password_change_not_required: "Ce compte n’a plus besoin d’un nouveau mot de passe. Veuillez vous connecter.",
        email_unchanged: "C’est déjà votre adresse.",
        email_change_not_pending: "Aucun changement d’adresse n’est en attente.",
        mail_not_sent: "L’e-mail n’a pas pu être envoyé. Veuillez réessayer plus tard.",
        passkey_refused: "Échec de la connexion par clé d’accès.",
        passkey_registration_refused: "La clé d’accès n’a pas pu être ajoutée. Veuillez réessayer.",
        passkey_not_found: "Cette clé d’accès n’existe plus.",
        session_not_found: "Cette session a déjà pris fin.",
        invitation_not_found: "Cette invitation n’existe plus.",
        invitation_closed: "Cette invitation a déjà été acceptée ou révoquée.",
        invitation_scope_invalid: "La sélection pour cette invitation n’est pas disponible.",
        last_admin: "C’est le dernier compte administrateur actif. Nommez d’abord quelqu’un d’autre administrateur.",
        self_action: "Vous ne pouvez pas faire cela sur votre propre compte.",
        other_companies:
          "Ce compte appartient aussi à d’autres entreprises, seul l’exploitant de la plateforme peut donc faire cela. Vous pouvez plutôt le retirer de cette entreprise.",
        household_has_members:
          "Votre ménage a d’autres membres, le compte ne peut donc pas être supprimé ici. Veuillez écrire à l’exploitant.",
        confirmation_required: "Veuillez d’abord confirmer.",
        confirmation_mismatch: "Ce n’est pas l’adresse de votre compte.",
        password_incorrect: "Le mot de passe est incorrect.",
        demo_refused: "La démo ne permet pas cela.",
        user_not_found: "Ce compte n’existe plus.",
        role_not_grantable: "Ce rôle ne peut pas être attribué ici.",
        reviewer_is_admin: "Un compte administrateur ne peut pas avoir le rôle de relecteur. Changez d’abord le rôle.",
        email_already_verified: "Cette adresse est déjà confirmée.",
        deletion_not_requested: "Ce compte n’a pas demandé sa suppression, ou il est encore actif.",
        two_factor_invalid:
          "Ce code n’est pas correct ou a déjà été utilisé. Saisissez le code que votre application d’authentification affiche maintenant.",
        two_factor_unavailable:
          "La connexion à deux facteurs est indisponible sur ce serveur pour le moment. Votre application d’authentification fonctionne. Veuillez réessayer plus tard.",
        two_factor_not_pending: "Aucune configuration n’attend de code. Recommencez la configuration.",
        two_factor_not_enabled: "La connexion à deux facteurs est désactivée pour ce compte. Configurez-la d’abord.",
      },
      offline: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
      timeout: "Le serveur a mis trop de temps à répondre. Veuillez réessayer.",
      server: "Une erreur s’est produite sur le serveur. Veuillez réessayer plus tard.",
      rateLimited,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    // 0.64 (auth §12.9): AccountUserRosterSection — the roster's actions, the question each
    // asks and what it says once done.
    accountRoster: {
      search: "Rechercher des comptes",
      consoleMail:
        "Ce serveur n’envoie aucun e-mail\u202f: chacun va dans son journal. Après une action d’e-mail, son lien s’affiche ici, à transmettre.",
      mailLink: (email) => `Le lien pour ${email}, à transmettre\u202f:`,
      onlyDeletions: "Seulement les comptes qui ont demandé leur suppression.",
      showEverybody: "Afficher tout le monde",
      reviews: "Langues relues",
      sendVerification: "Renvoyer l’e-mail de confirmation",
      verificationSent: (email) => `E-mail de confirmation envoyé à ${email}.`,
      sendReset: "Envoyer un e-mail de réinitialisation du mot de passe",
      resetSent: (email) => `E-mail de réinitialisation du mot de passe envoyé à ${email}.`,
      requirePasswordChange: "Exiger un nouveau mot de passe",
      requirePasswordChangeTitle: (name) => `Exiger un nouveau mot de passe de ${name}\u202f?`,
      requirePasswordChangeBody:
        "À la prochaine connexion, le compte devra d’abord choisir un nouveau mot de passe. Toutes les sessions du compte prennent fin aussitôt.",
      passwordChangeRequired: (email) => `${email} devra choisir un nouveau mot de passe à la prochaine connexion.`,
      withdrawPasswordChange: "Retirer l’exigence de nouveau mot de passe",
      passwordChangeWithdrawn: (email) => `${email} n’a plus à choisir de nouveau mot de passe.`,
      reviewer: "Relecture des traductions",
      reviewerTitle: (name) => `Ce que relit ${name}`,
      reviewerSet: (email, languages) => `${email} relit désormais\u202f: ${languages}.`,
      reviewerRemoved: (email) => `${email} ne relit plus de traductions.`,
      changeRole: "Changer le rôle",
      roleTitle: (name, role) => `Changer le rôle de ${name} en «\u202f${role}\u202f»\u202f?`,
      roleBody: "Ce que le compte peut faire change aussitôt, dès sa prochaine requête.",
      roleToAdminBody:
        "Avec les droits d’administrateur, le compte peut gérer tous les comptes et les réglages de l’application, aussitôt, dès sa prochaine requête.",
      roleFromAdminBody: "Le compte perd ses droits d’administrateur aussitôt, dès sa prochaine requête.",
      // 0.64: an administrator's reset of another account's second factor.
      resetTwoFactor: "Réinitialiser la connexion à deux facteurs",
      resetTwoFactorTitle: (name) => `Réinitialiser la connexion à deux facteurs de ${name}\u202f?`,
      resetTwoFactorBody:
        "Le compte se connectera ensuite avec son seul mot de passe ou une clé d’accès et en sera informé par e-mail. Il pourra la configurer à nouveau.",
      twoFactorReset: (email) => `La connexion à deux facteurs de ${email} est réinitialisée.`,
      roleChanged: (email, role) => `${email} a désormais le rôle «\u202f${role}\u202f».`,
      deactivate: "Désactiver",
      deactivateTitle: (name) => `Désactiver ${name}\u202f?`,
      deactivateBody:
        "Le compte est déconnecté partout et ne peut plus se connecter. Rien n’est supprimé, et il peut être réactivé.",
      deactivated: (email) => `${email} est désactivé.`,
      reactivate: "Réactiver",
      reactivateTitle: (name) => `Réactiver ${name}\u202f?`,
      reactivated: (email) => `${email} est de nouveau actif.`,
      cancelDeletion: "Annuler la suppression",
      cancelDeletionTitle: (name) => `Conserver le compte de ${name}\u202f?`,
      deletionCancelled: (email) => `${email} est conservé et de nouveau actif.`,
      erase: "Effacer maintenant",
      eraseTitle: (name) => `Effacer maintenant le compte de ${name}\u202f?`,
      eraseBody: "Le compte et ce qu’il contient sont effacés définitivement. Le journal ne garde que son adresse.",
      erased: (email) => `${email} est effacé.`,
    },
    // 0.64 (auth §12.9): AccountTranslationReview — the review page's heading, its empty
    // state and the source filter's words.
    accountTranslations: {
      title: "Relire les traductions",
      description:
        "Lisez chaque texte dans votre langue à côté de la référence, puis approuvez-le ou indiquez ce qui doit changer. Les corrections sont exportées pour un développeur\u202f; les textes eux-mêmes ne changent pas ici.",
      saved: "Enregistré",
      cleared: "Marqué comme non relu",
      noAccess: "Aucune langue à relire",
      noAccessHint: "Un administrateur attribue les langues que vous relisez. Demandez-lui si vous en attendiez ici.",
      sourceApp: "Textes de cette application",
      sourceKit: "Composants partagés",
    },
    // 0.64 (server-kit 0.32's opt-in teams): AccountTeamsSection and AccountTeamsPage — the
    // admin's list and a member's page, their questions, counts and a team's refusals.
    accountTeams: {
      title: "Équipes",
      pageHint:
        "Les équipes dont vous faites partie. Tout ce qui est partagé avec une équipe l’est avec chacun de ses membres, aussi longtemps qu’il en fait partie. Les responsables ajoutent et retirent des membres et invitent quelqu’un qui n’a pas encore de compte\u202f; les administrateurs créent les équipes et nomment les responsables.",
      adminHelp: "Les groupes avec qui partager, et qui les gère.",
      adminHint:
        "Une équipe est un destinataire de partage, pas un propriétaire\u202f: une autorisation accordée à une équipe atteint chacun de ses membres et disparaît avec quiconque la quitte. Vous nommez les responsables, qui ajoutent et retirent ensuite eux-mêmes les membres.",
      none: "Vous ne faites partie d’aucune équipe.",
      noneAdmin: "Aucune équipe pour l’instant.",
      youManage: "Vous gérez cette équipe.",
      youAreIn: "Vous êtes membre.",
      name: "Nom de l’équipe",
      create: "Créer l’équipe",
      created: (name) => `Équipe ${name} créée.`,
      rename: "Renommer",
      renameTitle: (name) => `Renommer l’équipe ${name}`,
      renamed: (name) => `L’équipe s’appelle désormais ${name}.`,
      delete: "Supprimer l’équipe",
      deleteTitle: (name) => `Supprimer l’équipe ${name}\u202f?`,
      deleteBody:
        "Tout ce qui était partagé avec l’équipe cesse immédiatement d’être partagé avec ses membres. Leurs propres travaux ne sont pas touchés.",
      deleteGoes: (list) => `Ce qui part avec elle\u202f: ${list}.`,
      deleted: (name) => `L’équipe ${name} est supprimée.`,
      countMembers: (count) => `${n(count)} ${plural(count, "membre", "membres")}`,
      countGrants: (count) => `${n(count)} ${plural(count, "partage", "partages")}`,
      countInvitations: (count) => `${n(count)} ${plural(count, "invitation", "invitations")}`,
      members: "Membres",
      managers: "Responsables",
      invitedTitle: "Invités",
      nobody: "Personne pour l’instant.",
      roles: { member: "Membre", manager: "Responsable" },
      roleOf: (name) => `Rôle de ${name} dans l’équipe`,
      roleLabel: "En tant que",
      remove: (name) => `Retirer ${name}`,
      removeShort: "Retirer",
      removeTitle: (name, team) => `Retirer ${name} de ${team}\u202f?`,
      removeBody:
        "Tout ce qui était partagé avec l’équipe cesse d’être partagé avec cette personne dès sa prochaine requête. Ses propres travaux ne sont pas touchés.",
      addEmail: "Ajouter par adresse e-mail",
      add: "Ajouter",
      added: (email, team) => `${email} fait désormais partie de ${team}.`,
      removed: (name, team) => `${name} ne fait plus partie de ${team}.`,
      invited: (email, team) =>
        `${email} n’a pas encore de compte — une invitation dans l’équipe ${team} est en route.`,
      invitedNotSent: (email) =>
        `${email} n’a pas encore de compte, et l’invitation n’a pas pu être envoyée — renvoyez-la.`,
      withdraw: (email) => `Retirer l’invitation de ${email}`,
      withdrawShort: "Retirer",
      withdrawTitle: (email) => `Retirer l’invitation de ${email}\u202f?`,
      withdrawBody: "Le lien ne fonctionne plus. Un compte déjà créé grâce à lui est conservé.",
      codes: {
        team_not_found: "Cette équipe n’existe plus, ou vous ne la gérez plus.",
        team_name_taken: (name) => `Une équipe s’appelle déjà ${name}.`,
        team_changed: (name) =>
          `L’équipe ${name} a été modifiée après que vous l’avez ouverte. Elle affiche maintenant la modification\u202f; veuillez réessayer.`,
        manager_named_by_admin: "Seul un administrateur nomme les responsables d’une équipe.",
        manager_kept_by_admin: (email) =>
          `${email} est responsable de cette équipe\u202f; seul un administrateur peut changer cela.`,
        manager_removed_by_admin: "Seul un administrateur retire le responsable d’une équipe.",
      },
    },
    // 0.67: `describeApiFailure` (kit round A, A14). The words it shares with `accountFailure`
    // are that namespace's; the rest is Kurvenschmiede's reviewed `error.status`.
    apiFailure: {
      offline: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
      timeout: "Le serveur a mis trop de temps à répondre. Veuillez réessayer.",
      sessionEnded: "Votre session a pris fin. Veuillez vous reconnecter.",
      forbidden: "Vous n’êtes pas autorisé à effectuer cette action.",
      notFound: "Cet élément n’existe plus — quelqu’un l’a peut-être supprimé.",
      conflict: "Quelqu’un d’autre l’a modifié avant vous.",
      tooLarge: "Ce fichier est trop volumineux.",
      rateLimited,
      server: "Une erreur s’est produite sur le serveur. Veuillez réessayer plus tard.",
      rejected: (status) => `Le serveur a refusé la requête (${status}).`,
      withId: (message, id) => `${message} (référence ${id})`,
      andMore: (message, count) => `${message} — et ${n(count)} ${plural(count, "autre problème", "autres problèmes")}`,
      failed: "Cela n’a pas fonctionné. Veuillez réessayer.",
    },
    // 0.67: `QueryState` and `CardPending` (kit round A, A17) — the error boundary's and the
    // feedback page's words for the same two cards.
    queryState: {
      offlineTitle: "Vous êtes hors ligne",
      offlineHint: "Une connexion est nécessaire. Le chargement reprendra dès que vous serez de retour en ligne.",
      failed: "Le chargement a échoué.",
      retry: "Réessayer",
    },
    // 0.68: `useLeaveGuard` (keksdose's unsaved-changes guard, kit round B) — the question
    // before a Back throws edits away.
    leaveGuard: {
      confirm: "Abandonner les modifications non enregistrées\u202f?",
    },
    // 0.68: the undo journal (keksdose's, kit round B) — its failure toasts; the buttons are
    // `toast.undo` and `toast.redo`.
    undoJournal: {
      undoFailed: "Impossible d’annuler – rien n’a été rétabli.",
      redoFailed: "Impossible de rétablir.",
    },
    // 0.68: `WhatsNewDialog` (keksdose's what's-new dialog, kit round B) — its heading, the line
    // under it, the switch and the two buttons.
    whatsNew: {
      title: (version) => `Nouveautés de la v${version}`,
      since: (version) => `Changements depuis la v${version}, la dernière version exécutée sur cet appareil.`,
      latest: "Les dernières versions.",
      dontShowAgain: "Ne plus afficher après les prochaines mises à jour",
      allReleases: "Toutes les versions",
      close: "Fermer",
    },
    // 0.68: `RunPauseButton` and `RestartButton` (kit round B) — Staunlabor's reviewed
    // `experiments.play.*`; 0.68.1 `start`, the first press of an animation that starts paused.
    playControls: {
      start: "Lancer",
      run: "Reprendre",
      pause: "Pause",
      restart: "Recommencer",
    },
    // 0.68: `Equation` (`@eifi1/ui-kit/math`) — Staunlabor's `experiments.equation.symbols`.
    equation: {
      symbols: "Ce que signifient les symboles",
    },
    // 0.74: `ProcessSteps` (une étape : féminin).
    processSteps: {
      states: {
        done: "terminée",
        active: "en cours",
        warning: "ouverte avec un problème",
        halted: "arrêtée",
        skipped: "non atteinte",
        pending: "à venir",
      },
      summary: (done, total) => `Étapes terminées\u00a0: ${n(done)} sur ${n(total)}`,
      stepState: (step, state) => `${step}\u00a0: ${state}`,
      separator: ", ",
    },
    // 0.74: `LiveStatus`, a live stream's state.
    liveStatus: {
      live: "En direct",
      connecting: "Connexion…",
      disconnected: "Pas en direct",
    },
    code: {
      region: "Code",
      highlighted: (from, to) =>
        from === to ? `Ligne ${n(from)} mise en évidence` : `Lignes ${n(from)} à ${n(to)} mises en évidence`,
      removed: "supprimée",
      added: "ajoutée",
      summary: (removed, added) =>
        `${n(removed)} ${plural(removed, "ligne supprimée", "lignes supprimées")}, ${n(added)} ${plural(added, "ajoutée", "ajoutées")}`,
      noChanges: "Aucune modification\u00a0: les deux versions sont identiques.",
      showUnchanged: (count) => `Afficher ${n(count)} ${plural(count, "ligne inchangée", "lignes inchangées")}`,
    },
  };
}

export const UI_KIT_LABELS_FR: UiKitLabels = uiKitLabelsFr();
