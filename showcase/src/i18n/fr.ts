import { UI_KIT_LABELS_FR } from "@eifi1/ui-kit/i18n/fr";
import type { Dictionary } from "./types";

/**
 * French (France).
 *
 * Written against en.ts and the kit's `DEFAULT_*` labels key for key. Conventions a
 * reviewer should know:
 *
 *  1. TYPOGRAPHY. French spaces before high punctuation, and the space must not break:
 *     - before `:` a no-break space, written `\u00a0`;
 *     - before `;` `!` `?` and inside « guillemets » a NARROW no-break space, `\u202f`.
 *     Both are written as escapes rather than pasted raw: pasted, they are invisible
 *     characters a reviewer cannot tell from an ordinary space, and ESLint's
 *     `no-irregular-whitespace` rejects them inside template literals. The apostrophe is
 *     the typographic ’ throughout.
 *  2. APIs STAY ENGLISH. `TokenSet`, `PickerSheet`, `Recharts`, `hooks`, `tokens`.
 *  3. BUTTONS ARE INFINITIVES. Enregistrer, Annuler, Fermer, Réessayer — never
 *     "Enregistrez". Prose and announcements address the reader as "vous".
 *  4. PLURALS. French treats 0 and 1 as singular ("0 ligne", "1 ligne", "2 lignes"),
 *     hence `n < 2` rather than `n === 1` in the counted messages. Numbers go through
 *     `Intl.NumberFormat("fr-FR")`, which groups with a narrow no-break space.
 */

export const fr: Dictionary = {
  tag: "fr-FR",
  name: "Français",
  country: "fr",
  dir: "ltr",

  chrome: {
    brand: "@eifi1/ui-kit",
    onThisPage: "Sur cette page",
    previous: "Précédent",
    next: "Suivant",
    notFoundTitle: "Page introuvable",
    notFoundHint: "Ce chemin ne correspond à aucun composant du kit.",
    backToStart: "Retour à la présentation",
    toggleTheme: "Changer de thème",
    palette: "Palette",
    language: "Langue",
    renderedFrom: "Vitrine @eifi1/ui-kit — rendue depuis src/, pas depuis dist/.",
    breadcrumb: "Fil d’Ariane",
    pagination: "Pagination",
    sidebarStyle: "Style de la barre latérale",
    sidebarFlyout: "Pages dans un menu déroulant",
    sidebarInline: "Pages listées dans la barre",
    contentsPosition: "Position du sommaire",
    positionStart: "À gauche",
    positionEnd: "À droite",
    devicePreview: "Aperçu par taille d\u2019écran",
    previewHint:
      "Choisissez une taille d\u2019écran\u00a0: la page s\u2019affiche en direct à cette largeur — faites défiler et cliquez dans le cadre. Thème, palette et langue suivent la barre du haut.",
    phone: "Téléphone",
    tablet: "Tablette",
    desktop: "Ordinateur",
    previewShort: "Aperçu",
    allDevices: "Les trois",
    previewExit: "Retour à la page",
    searchPlaceholder: "Rechercher un composant, un exemple ou un besoin…",
    searchComponents: "Composants",
    searchExamples: "Exemples",
    searchNeeds: "De quoi avez-vous besoin\u202f?",
    searchPages: "Pages",
    // The "Server side" line under a kit page's title, and the search's server-kit group.
    serverSide: "Côté serveur",
    searchServer: "Kit serveur",
  },

  groups: {
    "Getting started": "Premiers pas",
    Foundations: "Fondations",
    Inputs: "Saisie",
    "Pickers & entry": "Sélecteurs et saisie",
    "Data display": "Affichage des données",
    Charts: "Graphiques",
    Overlays: "Superpositions",
    // "Chrome" in the UI sense: the frame around the content, not the browser.
    "App chrome": "Cadre de l’application",
    API: "API",
    "Server kit": "Kit serveur",
  },

  groupShort: {
    "Getting started": "Début",
    Foundations: "Tokens",
    "Pickers & entry": "Choix",
    "Data display": "Listes",
    "App chrome": "Cadre",
    Inputs: "Saisie",
    Charts: "Tracés",
    Overlays: "Pop-up",
    // Seven letters, two of them a narrow "r": no wider than the seven-letter labels that
    // already fit the cell in other languages ("Entrada", "Cornice").
    "Server kit": "Serveur",
  },

  pages: {
    media: {
      title: "Images et médias",
      short: "Médias",
      blurb:
        "Afficher ce qui a été téléversé\u00a0: une grille de vignettes avec actions et légendes, la visionneuse plein écran avec clavier, balayage et zoom, une image qui s’agrandit sur place, et des images qui exigent une récupération authentifiée.",
    },
    "pie-chart": {
      title: "Graphique circulaire",
      short: "Secteurs",
      blurb:
        "La part d'un tout en anneau ou en camembert\u00a0: modes de légende, secteurs cliquables et atteignables au clavier, montants masqués, le graphique vide, de droite à gauche — et la légende seule.",
    },
    links: {
      title: "Liens",
      short: "Liens",
      blurb:
        "Chaque lien du kit routé par le routeur de l'application, défini une fois sur le provider\u00a0: le lien texte et ses tons, un bouton ou une carte d'action qui est un lien, et les liens qui quittent l'application.",
    },
    "landing-demo": {
      title: "Accueil et démo",
      short: "Accueil",
      blurb:
        "La page d’accueil publique et la démo à essayer\u00a0: l’en-tête dans ses trois états, les sections de l’accueil, les vérifications SEO, le retour à la dernière page visitée, et le démarrage, le compte à rebours et la fin de la démo.",
    },
    "user-admin": {
      title: "Administration des utilisateurs",
      short: "Utilisateurs",
      blurb:
        "Le côté administration des comptes\u00a0: la liste des utilisateurs avec leurs rôles et leurs états, les quatre actions d’administration avec la confirmation demandée par le serveur, le journal d’audit avec ses actions de groupe, les invitations, la transmission du travail, ainsi que la colonne de formule et le changement de formule par l’opérateur.",
    },
    subscription: {
      title: "Abonnement",
      short: "Facturation",
      blurb:
        "Payer une application\u00a0: le choix de la formule en deux devises et sur deux périodes, l’état de l’abonnement et sa situation en une ligne, la part utilisée de chaque limite, les bandeaux de l’essai à l’expiration, l’avis et le toast de limite de formule, le verrou de lecture seule et les sortes de verrous, le portail du prestataire, le retour depuis le paiement, la page de paiement et l’avertissement commercial des mentions légales.",
    },
    offline: {
      title: "Hors ligne",
      short: "Hors ligne",
      blurb:
        "Travailler sans connexion\u00a0: le cache de requêtes conservé avec sa liste d’effacement, la question avant de se déconnecter tant que des modifications attendent, l’invite de mise à jour qui attend la fin d’une visite, le choix «\u202fordinateur partagé\u202f» et les mises à jour en direct par server-sent events.",
    },
    sync: {
      title: "Moteur de synchronisation",
      short: "Sync",
      blurb:
        "Travailler sur la copie de l’appareil\u00a0: le moteur de synchronisation et sa file d’attente, une requête par périmètre, les modifications refusées conservées, les délais après une erreur et la déconnexion protégée\u202f; son worker, son état pour l’indicateur et la lecture en direct de la copie.",
    },
    "release-notes": {
      title: "Notes de version",
      short: "Versions",
      blurb:
        "Un CHANGELOG.md pour un lecteur\u00a0: l’analyseur du fichier que chaque dépôt écrit avec commit-and-tag-version, et la carte qui montre une version — son numéro et son jour, ses sections par clé, les notes regroupées par périmètre.",
    },
    "auth-account": {
      title: "Connexion et sécurité du compte",
      short: "Connexion",
      blurb:
        "Les pages avant l'application — une connexion étroite et une page juridique large — et la sécurité du compte\u00a0: la double authentification configurée par QR code, et des clés d'accès ajoutées, renommées et supprimées.",
    },
    formatting: {
      title: "Formatage et valeurs signées",
      short: "Formatage",
      blurb:
        "Nombres, montants, pourcentages, dates et temps relatifs dans la langue du lecteur — en entrée → sortie dans plusieurs langues — et le montant signé et la variation qui se colorent d'eux-mêmes.",
    },
    "url-state": {
      title: "État dans l'URL",
      short: "État URL",
      blurb:
        "Une valeur, un onglet et une boîte de dialogue ouverte gardés dans l'adresse, pour qu'un rechargement les conserve et que Retour les annule\u00a0: les hooks de paramètres de recherche et la boîte de dialogue qui s'ouvre depuis un lien.",
    },
    overview: {
      title: "Présentation",
      short: "Présentation",
      blurb: "Ce qu’est @eifi1/ui-kit, les huit couches qui le composent et comment lire une page de cette vitrine.",
    },
    foundations: {
      title: "Fondations",
      blurb:
        "Les valeurs avec lesquelles chaque composant peint, et la langue que chaque composant parle. Rien en dessous de cette couche ne code en dur une couleur ou un mot.",
    },
    tokens: {
      title: "Tokens",
      short: "Tokens",
      blurb:
        "Toutes les valeurs du TokenSet actif, en direct. Changez de thème ou de palette dans la barre du haut et regardez cette page bouger — ce qui ne bouge pas est codé en dur.",
    },
    "colour-roles": {
      title: "Rôles de couleur",
      short: "Rôles",
      blurb:
        "La couche sémantique au-dessus de la palette\u00a0: le ton que prend un statut, chaque aplat avec la couleur de premier plan qu’il nomme, chaque ton en texte, en fond doux et en trait, les traits forts, le panneau en creux sur une carte, la règle du survol, les utilitaires de rôle qui remplacent text-[var(--…)], et le test qui repère une variable que rien ne déclare.",
    },
    "text-size": {
      title: "Taille du texte et contraste",
      short: "Texte",
      blurb:
        "Normale, Grande et Très grande sur une seule échelle à la racine, avec les points de rupture qui la suivent, le palier Renforcé du contraste, la règle du compte qui porte les deux d’un appareil à l’autre — et ce que font les composants en taille Grande.",
    },
    palette: {
      title: "Générateur de palette",
      short: "Palette",
      blurb:
        "Une couleur de marque en entrée, les deux thèmes en sortie — chaque rapport de contraste mesuré plutôt qu’affirmé, et chaque compromis nommé.",
    },
    "corporate-design": {
      title: "Charte graphique",
      short: "Charte graphique",
      blurb:
        "Concevoir l’apparence d’une application dans le navigateur : les couleurs, le logo et la police de l’entreprise, ses angles, ses ombres, ses contrôles et sa couleur de focus — visibles aussitôt sur une application exemple, sa page de connexion et son e-mail, mesurés pour le contraste, et remis sous forme des fichiers que l’application colle.",
    },
    localisation: {
      title: "Localisation",
      short: "Localisation",
      blurb:
        "Chaque texte affiché par le kit, sous la forme d’un seul arbre typé — et le provider qui transmet une traduction à tous les composants à la fois.",
    },
    "kit-review": {
      title: "Revue du kit (en direct)",
      short: "Revue du kit",
      blurb:
        "Les textes du kit dans chaque langue que livre l’app configurée, relus contre la base de relecture de cette app\u00a0: les mêmes lignes kit. et les mêmes verdicts que sa page Traductions, ouverte depuis là avec un jeton de relecture.",
    },
    inputs: {
      title: "Saisie",
      blurb:
        "Toutes les manières de taper ou de régler une valeur\u00a0: texte, choix, nombres, dates, fichiers, et l’adaptateur de formulaire qui les entoure. Elles partagent une même anatomie — un libellé flottant, la valeur, une ligne d’aide en dessous — pour qu’un formulaire se lise d’un seul tenant.",
    },
    fields: {
      title: "Champs de texte",
      short: "Texte",
      blurb:
        "Les champs de saisie, et les constantes de classes avec lesquelles une application compose ses propres champs.",
    },
    forms: {
      title: "Formulaires (react-hook-form)",
      short: "Formulaires",
      blurb:
        "L’adaptateur react-hook-form de @eifi1/ui-kit/rhf\u00a0: le libellé, le contrôle, la description et le message d’un champ reliés entre eux et à l’état du formulaire, avec des messages uniquement là où l’utilisateur peut les voir.",
    },
    choices: {
      title: "Choix",
      short: "Choix",
      blurb:
        "Activé ou désactivé, une option parmi quelques-unes, une valeur sur une échelle — et le choix d’une couleur, d’une icône ou d’une carte.",
    },
    numbers: {
      title: "Nombres et montants",
      short: "Nombres",
      blurb:
        "La pile numérique\u00a0: un champ numérique avec calculatrice, un champ dont la valeur est un nombre, le champ monétaire et ses tons, et le sélecteur de devise.",
    },
    calendars: {
      title: "Calendriers et sélecteurs de date",
      short: "Calendriers",
      blurb:
        "Choisir un jour ou une période\u00a0: le calendrier lui-même, les sélecteurs de date et de période construits dessus, leurs préréglages, leurs bornes et leur verrou de lecture seule, et le premier jour de la semaine.",
    },
    "month-view": {
      title: "Vue mensuelle du calendrier",
      short: "Vue mois",
      blurb:
        "Le calendrier comme page\u00a0: un mois quadrillé avec les événements de chaque jour dans sa case, un en-tête propre à la page qui le pilote, et un panneau pour le jour choisi.",
    },
    "month-time": {
      title: "Mois et heure",
      short: "Mois et heure",
      blurb:
        "L’échelle la plus large et la plus fine\u00a0: un mois choisi seul, dans un champ ou entre des boutons de pas, et une heure de la journée.",
    },
    files: {
      title: "Fichiers",
      short: "Fichiers",
      blurb:
        "Choisir des fichiers\u00a0: un bouton qui ouvre le sélecteur ou l’appareil photo, la zone de dépôt, et des refus signalés là où l’utilisateur regarde, jamais dans une notification éphémère.",
    },
    pickers: {
      title: "Sélecteurs et saisie",
      blurb:
        "Choisir dans une liste plutôt que taper, et les saisies plus lourdes\u00a0: un tableau de mesures, un champ enregistré quand on le quitte, une signature, un mot de passe, un formulaire en étapes.",
    },
    comboboxes: {
      title: "Combobox",
      short: "Combobox",
      blurb:
        "Du texte libre avec des suggestions\u00a0: la combobox dont la valeur est ce qui a été tapé, et l’autocomplétion qui cherche pendant la frappe.",
    },
    "entity-pickers": {
      title: "Sélecteurs d’entités",
      short: "Entités",
      blurb:
        "Choisir un enregistrement par son identifiant\u00a0: des sélecteurs en forme de champ ou de bouton, des options fixes ou chargées, plusieurs à la fois, et les états invalide, erreur et désactivé qu’ils partagent.",
    },
    "dropdown-parts": {
      title: "Briques de liste déroulante",
      short: "Briques",
      blurb:
        "La sélection multiple, le sélecteur groupé et la feuille mobile — et les hooks et le panneau à partir desquels chaque liste déroulante du kit est construite.",
    },
    "measured-grid": {
      title: "Saisie de tableau",
      short: "Saisie de tableau",
      blurb:
        "Saisir un tableau de mesures\u00a0: une grille de cellules au clavier, un bloc collé depuis un tableur et le même tableau en texte — des milliers de lignes, seules les visibles sont rendues.",
    },
    "signature-password": {
      title: "Signature, mot de passe et confirmation",
      short: "Signature",
      blurb:
        "Recueillir une signature — et afficher une signature enregistrée —, indiquer à l’utilisateur la robustesse de son mot de passe, et faire confirmer une action destructrice.",
    },
    "data-display": {
      title: "Affichage des données",
      blurb:
        "Montrer des valeurs plutôt que les saisir\u00a0: les briques de base, le retour et la progression, les listes, les arbres et le tableau.",
    },
    buttons: {
      title: "Boutons et surfaces",
      short: "Boutons",
      blurb:
        "Boutons, groupes de boutons, boutons-icônes, cartes, indicateurs de chargement et avatars — les pièces à partir desquelles tout le reste est construit.",
    },
    "chips-toggles": {
      title: "Puces et bascules",
      short: "Puces",
      blurb:
        "Les puces et le champ à puces, le groupe de bascules et les onglets — les petits contrôles qui choisissent une option parmi quelques-unes ou tiennent une courte liste.",
    },
    feedback: {
      title: "Retour et progression",
      short: "Progression",
      blurb:
        "Où en est une tâche, qu’un contenu arrive, qu’il n’y a rien ici et que quelque chose mérite d’être lu\u00a0: barres de progression et jauges, squelettes, états vides, une liste des premiers pas, les étapes d’un processus et bannières.",
    },
    "description-list": {
      title: "Liste de descriptions et tableau",
      short: "Listes et tableaux",
      blurb:
        "Des faits présentés sans aucune mécanique\u00a0: une liste de termes et de détails, un simple tableau statique, et le séparateur et la zone de défilement qui se placent entre les deux.",
    },
    "lists-menus": {
      title: "Listes et menus",
      short: "Listes et menus",
      blurb:
        "La ligne que chaque application dessine à la main — un bouton, un lien ou un enregistrement, avec ses actions à côté —, la ligne d’un menu, et la barre qu’une sélection de lignes fait apparaître.",
    },
    "tree-view": {
      title: "Arborescence",
      short: "Arbre",
      blurb:
        "Une hiérarchie parcourue au clavier — un seul arrêt de tabulation, les flèches pour ouvrir et fermer, la recherche à la frappe — avec des enfants chargés à la demande, pilotée de l’extérieur, de droite à gauche, et sa ligne employée seule.",
    },
    code: {
      title: "Code",
      short: "Code",
      blurb:
        "Du code source à lire : des numéros de ligne qui restent en place quand une longue ligne défile, les couleurs de Python, un bouton pour copier, les lignes vers lesquelles mène un lien, et deux versions comparées sur une seule colonne.",
    },
    "data-table": {
      title: "Tableau de données",
      short: "Tableau",
      blurb:
        "Le plus grand composant du kit, en entier\u00a0: tri, filtres, sélection et dépliage, pilotage depuis l’extérieur, tableau court sans pagination, remplissage d’un panneau, et sens de droite à gauche.",
    },
    "data-table-server": {
      title: "Tableau de données\u00a0: serveur, URL et mobile",
      short: "Serveur et mobile",
      blurb:
        "Le tableau quand tout ne lui appartient pas\u00a0: la vue conservée dans l’adresse, les lignes paginées par un serveur, et la mise en page mobile en cartes, groupes et actions de balayage.",
    },
    "data-table-parts": {
      title: "Tableau de données\u00a0: briques et utilitaires",
      short: "Briques du tableau",
      blurb:
        "Ce dont le tableau est fait, utilisable seul\u00a0: la pagination, le popover de filtre, l’arbre des libellés, et les utilitaires purs de tri, de filtre et d’URL.",
    },
    charts: {
      title: "Graphiques",
      blurb:
        "Des valeurs en images\u00a0: l’enveloppe thémée au-dessus de Recharts, le graphique en tuiles, le graphique de séries zoomable avec ses barres et ses aires, et la tuile d’indicateur.",
    },
    "chart-shell": {
      title: "Enveloppe de graphique",
      short: "Graphiques",
      blurb:
        "L’enveloppe de graphique thématisée au-dessus de Recharts — conteneur, info-bulle et légende — et le système de couleurs dans lequel puise chaque graphique du kit.",
    },
    "tile-chart": {
      title: "Graphique en tuiles",
      short: "Tuiles",
      blurb:
        "La treemap\u00a0: la part d’un tout en tuiles, avec des libellés qui tiennent et des tuiles cliquables, que l’on parcourt au clavier et qu’un lecteur d’écran énonce, regroupées au besoin dans des cadres titrés — et l’exploration en profondeur, par un histogramme comme par les tuiles.",
    },
    "series-chart": {
      title: "Graphique de séries",
      short: "Séries",
      blurb:
        "Le graphique de séries zoomable que partagent les applications\u00a0: un axe par unité, une légende d’interrupteurs, un seul zoom pour une pile de graphiques, un budget de lignes pour les longues tables, et les utilitaires en dessous.",
    },
    "series-chart-marks": {
      title: "Graphique de séries\u00a0: barres, aires et temps",
      short: "Barres et aires",
      blurb:
        "Le même graphique qui dessine des barres, des aires et des empilements, sur des catégories et sur le temps réel, avec des lignes de référence, des repères, des points et des clics — une légende dont les couleurs ne bougent pas, et le graphique avec sa légende d’un seul tenant.",
    },
    stats: {
      title: "Indicateurs et sparklines",
      short: "Indicateurs",
      blurb:
        "La tuile d’indicateur (KPI) que répète chaque tableau de bord — valeur, variation, tendance — et la minuscule courbe qui tient dans une cellule de tableau.",
    },
    "calendar-heatmap": {
      title: "Carte de chaleur calendaire",
      short: "Heatmap",
      blurb:
        "Les jours en carrés ombrés\u00a0: une année en semaines ou un mois, un jour que l'on peut choisir, les paliers, le plafond et la couleur de l'échelle, une longue période réduite à ses derniers jours, et de droite à gauche.",
    },
    explainers: {
      title: "Formules, mouvement et dessins",
      short: "Explications",
      blurb:
        "Ce dont a besoin une page qui explique avec un dessin\u00a0: des formules composées et expliquées symbole par symbole, la boucle d'images d'une animation avec Reprendre/Pause et Recommencer, et une poignée que le lecteur fait glisser dans un dessin.",
    },
    layout: {
      title: "Section repliable et cadre de dialogue",
      short: "Repliable",
      blurb: "Une section qui se replie, et le cadre en-tête, corps, actions que répète chaque boîte de dialogue.",
    },
    overlays: {
      title: "Superpositions",
      blurb: "Tout ce qui flotte au-dessus de la page, et la temporisation unique qu’ils partagent tous en se fermant.",
    },
    dialogs: {
      title: "Dialogues",
      short: "Dialogues",
      blurb:
        "La modale et le dialogue plein écran, l’appui sur le fond qui les ferme, et la temporisation de fermeture que partagent toutes les superpositions.",
    },
    "confirm-floating": {
      title: "Dialogue de confirmation et panneau flottant",
      short: "Confirmation",
      blurb:
        "La promesse qui remplace window.confirm — avec ses tons, ses propres mots et une file d’attente — et le panneau non modal ancré dans un coin derrière un bouton flottant.",
    },
    "floating-actions": {
      title: "Actions flottantes",
      short: "Flottant",
      blurb:
        "Les commandes d'angle\u00a0: un bouton étendu qui signale un état et est annoncé quand il change, l'infobulle du kit sur un bouton flottant, et une pilule de bascules, de liens et de compteurs.",
    },
    popovers: {
      title: "Popovers, menus et info-bulles",
      short: "Popovers",
      blurb:
        "Les superpositions ancrées à un déclencheur\u00a0: popover, menu au survol et info-bulle — retournés et contenus dans la fenêtre, mis en miroir de droite à gauche — et le placement pur qui les sous-tend.",
    },
    tour: {
      title: "Visite guidée",
      short: "Visite",
      blurb:
        "Une visite en projecteur sur la vraie page\u00a0: des étapes qui désignent n’importe quel élément par sélecteur, attendent un clic, exécutent du code avant, et survivent à une cible absente.",
    },
    "command-palette": {
      title: "Palette de commandes",
      short: "Commandes",
      blurb:
        "La palette ⌘K\u00a0: une liste de lieux et d’actions où chercher, ouverte par le raccourci n’importe où sur la page, avec des résultats qui peuvent arriver en retard.",
    },
    "swipeable-row": {
      title: "Ligne balayable",
      short: "Balayage",
      blurb:
        "Une ligne de liste qui dévoile ses actions quand on la fait glisser de côté — au doigt ou à la souris, par paliers, de droite à gauche — avec les mêmes actions accessibles au clavier.",
    },
    "app-chrome": {
      title: "Cadre de l’application",
      blurb:
        "Le cadre dans lequel vit une application, et les parcours que toute application répète\u00a0: paramètres, comptes, abonnements, retours.",
    },
    "page-structure": {
      title: "En-tête de page et fil d’Ariane",
      short: "En-tête",
      blurb:
        "Les parties d’une page qui ne sont pas son contenu\u00a0: l’en-tête avec son fil et ses actions, le fil d’Ariane seul, et le libellé de section, la légende et la pastille d’état.",
    },
    shell: {
      title: "Structure",
      short: "Structure",
      blurb: "Le cadre d’application que vous avez sous les yeux, démonté pièce par pièce.",
    },
    notifications: {
      title: "Notifications",
      short: "Notifications",
      blurb:
        "Les réglages de notification que toutes les apps partagent\u00a0: les types que le serveur renvoie, avec un interrupteur par canal (dans l’app, push, e-mail), les heures calmes et le fuseau horaire du compte, la boîte de réception et la cloche de la barre du haut, le push sur cet appareil et la liste des appareils avec les types que chacun met en sourdine, et la page qu’ouvre le lien de désabonnement d’un e-mail.",
    },
    settings: {
      title: "Paramètres",
      short: "Paramètres",
      blurb:
        "La page des paramètres et la page d’administration sur une même structure\u00a0: la barre latérale sur ordinateur, la liste à explorer en profondeur sur téléphone, un groupe par chemin, la recherche, et la carte qu’un lien met en évidence. Les lignes des paramètres du compte\u00a0: thème, langue, profil, mot de passe, authentification à deux facteurs, ce que fait chaque balayage et ce que l’app affiche.",
    },
    wizard: {
      title: "Assistant",
      short: "Assistant",
      blurb: "Le moteur en plusieurs étapes, son habillage et son étape de vérification.",
    },
    "feedback-compose": {
      title: "Retours — rédaction",
      short: "Rédaction",
      blurb: "Le formulaire de signalement et son champ de pièces jointes.",
    },
    "feedback-inbox": {
      title: "Retours — boîte de réception",
      short: "Réception",
      blurb:
        "Le vocabulaire de statuts partagé, la politique de transition, et les éléments dont est faite une boîte de réception.",
    },
    api: {
      title: "API",
      blurb:
        "Ce qui reste quand on retire les pixels\u00a0: les hooks dont les composants sont faits, et les fonctions pures et constantes qu\u2019une application appelle directement.",
    },
    "hooks-lib": {
      title: "Hooks et lib",
      short: "Hooks",
      blurb:
        "Les exports non visuels\u00a0: les hooks observés en direct, et les utilitaires purs sous forme entrée → sortie.",
    },
    "clipboard-timing": {
      title: "Presse-papiers et temporisation",
      short: "Presse-papiers",
      blurb:
        "Une copie qui dit si elle a réussi, et l’attente jusqu’à la fin de la frappe\u00a0: le bouton de copie et son hook, et la valeur et le callback temporisés.",
    },
    helpers: {
      title: "Fonctions et constantes",
      short: "Fonctions",
      blurb:
        "Les fonctions et données derrière les champs, en entrée → résultat\u00a0: le calcul de dates de @eifi1/ui-kit/dates, l\u2019évaluateur de la calculatrice, la table des devises et les constantes de classes dont on compose un champ sur mesure.",
    },
    // The Server kit group (0.31): server-kit's modules, from its release's api.json.
    "server-kit": {
      title: "Kit serveur",
      blurb:
        "Le paquet Python derrière les backends des applications\u00a0: les contrats que suivent ces composants, sous forme de code — les signatures et les docstrings de chaque module, figées sur une version de server-kit.",
    },
    "server-auth": {
      title: "Connexion et compte",
      short: "Connexion",
      blurb:
        "Inscription, connexion, jetons à usage unique, claims de session et formats d’échange du compte — et depuis la 0.29 les routes elles-mêmes\u00a0: un routeur sur les stockages de l’app, les e-mails du compte, les passkeys et des tables prêtes. La moitié serveur des pages de connexion, d’inscription et de compte.",
    },
    "server-user-admin": {
      title: "Administration des utilisateurs",
      short: "Utilisateurs",
      blurb:
        "La requête de la liste des utilisateurs, les quatre actions d’administration et leurs niveaux de confirmation, l’entrée d’audit, la suppression en deux temps et l’export des données.",
    },
    "server-settings": {
      title: "Paramètres, langue et visites",
      short: "Paramètres",
      blurb:
        "Une seule règle pour tout corps de requête de paramètres — un champ omis est conservé, null l’efface, un champ inconnu est refusé — l’unique langue canonique du compte, et sa progression dans les visites guidées, où la dernière complétion l’emporte.",
    },
    "server-demo": {
      title: "Démo",
      short: "Démo",
      blurb:
        "Le compte de démo jetable\u00a0: ses paramètres, les vérifications d’accès dans leur ordre, les refus et leurs codes, la règle de lecture seule et son unique durée de vie. Et le sélecteur de rôle et de formule, en local seulement.",
    },
    "server-billing": {
      title: "Facturation",
      short: "Facturation",
      blurb:
        "Les formules et leurs limites, la situation de l’abonnement avec les dates de l’essai et de la bêta, le verrou de lecture seule à l’expiration, et les webhooks de Paddle\u00a0: signatures vérifiées, événements normalisés, un seul dispatch. Et les routes elles-mêmes — celles du payeur, le webhook du prestataire, le changement de formule par un opérateur — sur un seul service, ses ports, la tâche des avis et des tables prêtes à l’emploi.",
    },
    "server-mail": {
      title: "E-mails et Notifications",
      short: "E-mails",
      blurb:
        "Les e-mails du compte : les textes par langue, une seule mise en page qui échappe chaque valeur, deux transports qui ne lèvent jamais d’exception — et les e-mails d’exemple de la version, rendus. Et l’annonce d’un changement juridique : la liste que lit l’avis dans l’app, et son e-mail à chaque compte. Les types de notification de l’app et les interrupteurs de chaque compte, le PATCH des réglages, qui reçoit une entrée dans la boîte de réception, un push ou un e-mail, les heures calmes et le résumé, la charge utile du push et la réponse d’un service push, et le jeton signé de désabonnement en un clic.",
    },
    "server-feedback": {
      title: "Retours, assistant et téléversements",
      short: "Retours",
      blurb:
        "Le contrat des retours en fonctions pures — schémas, statuts, règles du PATCH, reprise, signalement des plantages, effacement — ses routes en une fabrique de routeurs, la commande qui lit les retours et y inscrit ce qui a été fait, et des pièces jointes jugées sur leurs octets. Et le stockage d’objets où une application garde ses fichiers : une seule interface pour le disque local, Cloud Storage ou S3. L’assistant d’aide aussi : des réponses tirées d’un corpus que l’application construit à partir de ses propres écrans, par un modèle derrière un port, dans des plafonds quotidiens, et ses routes.",
    },
    "server-limits": {
      title: "Limites, erreurs, CORS et synchronisation",
      short: "Limites",
      blurb:
        "Le limiteur de débit à fenêtre glissante et à qui appartient l’adresse qu’il compte, chaque refus du kit renvoyé avec le statut de son contrat, CORS pour quelques origines supplémentaires, le jeton du planificateur sur les routes de tâches, et la synchronisation local-first\u00a0: la modification la plus récente l’emporte, refus par modification. Et l’audit des dépendances que lance la vérification de chaque backend, et le Dependabot local que lance son hook pre-push.",
    },
    "server-app": {
      title: "App, base de données et santé",
      short: "App",
      blurb:
        "Les routes construites une fois et vite, la base de données avec une unité de travail par requête et le travail dû après son commit, le schéma vérifié contre les modèles au démarrage, une base de test par worker et la base locale configurée une fois. Et la version en cours avec son journal des modifications et son état de santé, une ligne de log par requête et des métriques envoyées par OpenTelemetry. Et ce qu’une personne a écrit, chiffré au repos sous un trousseau de clés qui tourne.",
    },
    "server-translation-review": {
      title: "Relecture des traductions",
      short: "Relecture",
      blurb:
        "Les formats d’échange de la relecture des traductions, qui peut relire quelles clés et quelles langues, et les jetons de relecture avec lesquels un relecteur ouvre la page de relecture du kit.",
    },
  },

  // The top-bar search's « De quoi avez-vous besoin ? » rows, as a French reader types
  // them: infinitives and plain nouns, lower case, no full stop.
  needs: {
    media: [
      "afficher les images téléversées",
      "ouvrir une image en plein écran",
      "galerie d'images avec légendes",
      "charger une image qui exige une connexion",
      "aperçu d'une pièce jointe PDF",
    ],
    "pie-chart": [
      "montrer des parts d'un total",
      "graphique en anneau",
      "cliquer sur un secteur",
      "légende sans graphique",
      "masquer les montants d'un graphique",
    ],
    links: [
      "lier vers une autre page de l'application",
      "utiliser mon routeur pour les liens du kit",
      "lien qui ouvre un nouvel onglet",
      "un bouton qui navigue",
      "mettre en évidence le lien de la page actuelle",
    ],
    "landing-demo": [
      "créer une page d’accueil publique",
      "ajouter un bouton «\u202fDemander l’accès\u202f»",
      "vérifier le titre et la description pour les moteurs de recherche",
      "rouvrir l’application là où l’utilisateur l’a laissée",
      "démarrer une session de démo",
      "compte à rebours de la démo",
      "indiquer que la démo est terminée",
    ],
    "user-admin": [
      "lister les utilisateurs avec leurs rôles",
      "désactiver un compte",
      "changer le rôle d’un utilisateur",
      "inviter quelqu’un par e-mail",
      "montrer qui a fait quoi sur un compte",
      "transmettre le travail de quelqu’un à un autre utilisateur",
      "définir les langues d’un relecteur de traductions",
      "changer la formule d’un utilisateur",
    ],
    subscription: [
      "choisir une formule",
      "prix en CHF et en EUR",
      "facturation mensuelle ou annuelle",
      "afficher l’état de l’abonnement",
      "bandeau de fin d’essai",
      "bandeau de paiement échoué",
      "limite de la formule atteinte",
      "lecture seule à l’expiration de l’abonnement",
      "ouvrir le portail de facturation",
      "résilier l’abonnement",
      "paiement en cours de traitement au retour du paiement",
      "servir la page de paiement Paddle",
      "limite de formule sous forme de toast",
    ],
    offline: [
      "garder les données pour un rechargement hors ligne",
      "conserver le cache des requêtes",
      "ne jamais stocker d’IBAN sur l’appareil",
      "demander avant de se déconnecter avec des modifications non synchronisées",
      "une nouvelle version est disponible, recharger",
      "c’est un ordinateur partagé",
    ],
    sync: [
      "synchroniser les modifications faites hors ligne",
      "mettre des écritures en file sur l’appareil",
      "réessayer plus tard une synchronisation échouée",
      "garder des modifications en attente d’un forfait",
      "afficher l’état de la synchronisation",
      "lire en direct la copie de l’appareil",
    ],
    "release-notes": [
      "montrer ce qui a changé dans une version",
      "une page de journal des modifications",
      "une fenêtre des nouveautés après une mise à jour",
      "lire le fichier CHANGELOG.md",
      "regrouper les notes de version par périmètre",
      "traduire les titres de section du journal",
    ],
    "auth-account": [
      "mise en page de la connexion",
      "configurer la double authentification par QR code",
      "gérer les clés d'accès",
      "page des conditions et de confidentialité",
      "afficher le secret de double authentification avec un bouton copier",
    ],
    formatting: [
      "formater un montant selon la langue",
      "afficher une date comme « il y a 3 jours »",
      "formater un pourcentage",
      "montant positif ou négatif en couleur",
      "afficher la variation par rapport au mois dernier",
    ],
    "url-state": [
      "garder un filtre dans l'URL",
      "retenir l'onglet ouvert au rechargement",
      "ouvrir une boîte de dialogue depuis un lien",
      "fermer une boîte de dialogue avec Retour",
      "partager un lien vers la vue actuelle",
    ],
    overview: [
      "débuter avec le kit",
      "organisation du kit",
      "lire une page du showcase",
      "comparer avec MUI",
      "installer et configurer",
    ],
    foundations: [
      "voir les design tokens",
      "couleurs et thèmes",
      "traduire tout le kit",
      "palette de la marque",
      "mode sombre",
      "texte plus grand et plus de contraste",
    ],
    tokens: [
      "voir tous les tokens de couleur",
      "passer du thème clair au thème sombre",
      "changer la palette de couleurs",
      "garder le thème après un rechargement",
      "espacements, arrondis et ombres",
      "couleurs de texte et surfaces",
      "repérer les valeurs codées en dur",
    ],
    "colour-roles": [
      "couleur du texte sur un aplat coloré",
      "la bonne couleur de texte pour un badge d’avertissement",
      "un panneau en creux visible sur une carte",
      "couleur de survol d’une ligne de liste",
      "remplacer text-[var(--text-muted)] par une classe",
      "une bordure d’avertissement forte",
      "trouver les variables CSS que rien ne déclare",
    ],
    "text-size": [
      "agrandir le texte",
      "réglage du texte en grande taille",
      "plus de contraste pour la basse vision",
      "mode contraste élevé",
      "points de rupture qui grandissent avec le texte",
      "détecter la mise en page mobile dans le code",
      "faire suivre la taille du texte au compte",
      "afficher le libellé d’un bouton icône en texte",
      "replier les actions d’une ligne dans un menu",
    ],
    palette: [
      "générer une palette depuis une couleur de marque",
      "vérifier le contraste des couleurs",
      "couleurs pour les graphiques",
      "dégradé de couleurs accessible",
      "dériver les couleurs du mode sombre",
      "thème personnalisé à partir d’une couleur",
    ],
    "corporate-design": [
      "appliquer une charte graphique",
      "rendre les boutons carrés",
      "changer le rayon des angles",
      "supprimer les ombres pour un style plat",
      "boutons en majuscules",
      "désactiver les majuscules des libellés",
      "changer la couleur du focus",
      "boutons et champs plus hauts",
      "concevoir sa propre interface",
      "couleurs et logo de l’entreprise",
      "voir la marque dans l’application",
      "e-mails aux couleurs de la marque",
    ],
    localisation: [
      "traduire l’interface",
      "changer de langue",
      "traduction allemande",
      "orthographe suisse allemande",
      "trouver les libellés non traduits",
      "régler la locale des dates et des nombres",
      "fournir les libellés à tous les composants",
    ],
    "kit-review": [
      "relire les traductions du kit",
      "approuver une traduction",
      "réveiller un serveur endormi",
      "ouvrir la relecture depuis l’app",
      "exporter les corrections",
    ],
    inputs: [
      "voir tous les composants de saisie",
      "créer un formulaire",
      "saisir du texte, des nombres ou des dates",
      "mise en page des champs de formulaire",
      "choisir une valeur",
    ],
    fields: [
      "saisir du texte",
      "champ texte avec libellé flottant",
      "texte sur plusieurs lignes",
      "champ de recherche",
      "aide sous un champ",
      "afficher une erreur de validation",
      "liste déroulante",
      "vider un champ",
      "créer un champ sur mesure",
      "libellé au-dessus du champ",
    ],
    forms: [
      "valider un formulaire",
      "utiliser react-hook-form",
      "messages d’erreur sous les champs",
      "champs obligatoires",
      "envoyer un formulaire",
      "relier un libellé à son champ",
      "formulaire avec schéma de validation",
      "valider une étape d'assistant",
    ],
    choices: [
      "activer ou désactiver un réglage",
      "cocher une case",
      "choisir parmi quelques options",
      "choisir une valeur avec un curseur",
      "choisir une couleur",
      "choisir une icône",
      "choisir entre des cartes",
      "sélectionner une plage avec un curseur",
      "carte qui lance une action",
    ],
    numbers: [
      "saisir un montant",
      "saisir un nombre",
      "choisir une devise",
      "calculatrice dans un champ",
      "nombre avec boutons plus et moins",
      "pavé numérique sur téléphone",
      "montants négatifs en rouge",
      "formater les nombres selon la locale",
    ],
    calendars: [
      "choisir une date",
      "choisir une période",
      "calendrier",
      "périodes prédéfinies comme le mois dernier",
      "limiter les dates sélectionnables",
      "premier jour de la semaine",
      "choisir une date de début et de fin",
      "revenir à aujourd’hui",
    ],
    "month-view": [
      "page de calendrier mensuel",
      "afficher des événements dans un calendrier",
      "grille mensuelle de planning",
      "contenu personnalisé dans un jour",
      "calendrier avec son propre en-tête",
      "points sur les jours du calendrier",
    ],
    "month-time": [
      "choisir un mois",
      "passer au mois précédent ou suivant",
      "saisir une heure",
      "choisir les heures et les minutes",
      "période de facturation mensuelle",
      "limiter l’heure à une plage",
    ],
    files: [
      "téléverser un fichier",
      "glisser-déposer des fichiers",
      "prendre une photo avec l’appareil",
      "choisir plusieurs fichiers",
      "n’accepter que les images ou les PDF",
      "refuser les fichiers trop lourds",
      "expliquer pourquoi un fichier est refusé",
    ],
    pickers: [
      "choisir dans une liste",
      "choisir un enregistrement",
      "saisir un tableau de valeurs",
      "enregistrer un champ en le quittant",
      "recueillir une signature",
      "vérifier la robustesse d’un mot de passe",
      "formulaire en plusieurs étapes",
    ],
    comboboxes: [
      "filtrer une longue liste en tapant",
      "suggestions pendant la saisie",
      "autocomplétion depuis un serveur",
      "texte libre avec suggestions",
      "recherche pendant la saisie",
      "créer une nouvelle option",
      "combobox",
    ],
    "entity-pickers": [
      "choisir un enregistrement par identifiant",
      "choisir un client ou un contact",
      "sélectionner plusieurs enregistrements",
      "charger les options depuis une API",
      "sélecteur dans une cellule de tableau",
      "afficher l’état invalide ou en erreur",
      "choisir un élément lié",
    ],
    "dropdown-parts": [
      "sélectionner plusieurs options",
      "sélection multiple avec cases à cocher",
      "options groupées",
      "tout sélectionner",
      "sélecteur en panneau bas sur téléphone",
      "créer sa propre liste déroulante",
      "filtrer une liste déroulante en tapant",
    ],
    "measured-grid": [
      "saisir un tableau de mesures",
      "coller depuis un tableur",
      "grille au clavier comme Excel",
      "des milliers de lignes",
      "liste virtualisée",
      "découper un texte collé en lignes",
      "modifier les cellules avec les flèches",
    ],
    "signature-password": [
      "signer un document",
      "recueillir une signature",
      "afficher une signature enregistrée",
      "vérifier la robustesse d’un mot de passe",
      "confirmer avec un mot de passe",
      "demander avant de supprimer",
      "taper le nom pour confirmer une suppression",
      "confirmer une action dangereuse",
    ],
    "data-display": [
      "afficher des données",
      "présenter des valeurs",
      "tableaux et listes",
      "progression et retours",
      "boutons et cartes",
    ],
    buttons: [
      "un bouton",
      "boutons principal et secondaire",
      "bouton icône",
      "groupe de boutons",
      "carte conteneur",
      "indicateur de chargement",
      "avatar avec initiales",
      "bouton désactivé",
      "pastille d'état sur un avatar",
    ],
    "chips-toggles": [
      "choisir parmi quelques options",
      "contrôle segmenté",
      "onglets",
      "étiquettes ou chips",
      "saisir plusieurs étiquettes",
      "chips de filtre",
      "basculer entre des vues",
      "retirer une étiquette",
    ],
    feedback: [
      "afficher une progression",
      "barre de progression",
      "espace réservé pendant le chargement",
      "squelette de chargement",
      "résultat vide",
      "message «\u202faucun résultat\u202f»",
      "notifier l’utilisateur",
      "bannière d’avertissement ou d’erreur",
      "message de réussite",
      "jauge en pourcentage",
      "afficher une brève confirmation",
      "annuler après suppression",
      "toast",
    ],
    "description-list": [
      "afficher des paires clé-valeur",
      "détails d’un enregistrement",
      "tableau statique simple",
      "tableau avec ligne de total",
      "ligne de séparation",
      "zone défilante",
      "aligner les nombres à droite dans un tableau",
    ],
    "lists-menus": [
      "liste d’éléments",
      "ligne de liste cliquable",
      "ligne avec actions",
      "marqueur non lu",
      "liste de boîte de réception",
      "élément de menu coché",
      "élément de menu dangereux",
      "sélectionner plusieurs lignes",
      "actions groupées sur la sélection",
      "barre d’outils de sélection",
      "liste à cocher",
      "monter et descendre des lignes",
    ],
    "tree-view": [
      "afficher des données hiérarchiques",
      "arborescence de dossiers",
      "déplier et replier des nœuds",
      "charger les enfants à la demande",
      "parcourir un arbre au clavier",
      "catégories imbriquées",
      "organigramme sous forme de liste",
    ],
    code: [
      "afficher du code source",
      "coloration syntaxique Python",
      "code avec numéros de ligne",
      "copier du code",
      "aller à une fonction dans un fichier",
      "comparer deux versions d’un fichier",
      "montrer les modifications (diff)",
    ],
    "data-table": [
      "données tabulaires triables",
      "trier un tableau",
      "filtrer les lignes d’un tableau",
      "sélectionner des lignes",
      "déplier une ligne pour les détails",
      "tableau avec pagination",
      "masquer ou réordonner les colonnes",
      "grille de données",
      "rechercher dans un tableau",
      "regrouper les lignes d’un tableau par mois avec totaux",
      "charger plus de lignes en faisant défiler",
    ],
    "data-table-server": [
      "pagination côté serveur",
      "garder les filtres du tableau dans l’URL",
      "tableau en cartes sur téléphone",
      "actions par balayage sur les lignes",
      "grouper des lignes",
      "charger les pages depuis une API",
      "partager le lien d’un tableau filtré",
    ],
    "data-table-parts": [
      "contrôles de pagination",
      "popover de filtre",
      "fonctions de tri",
      "tester des lignes contre un filtre",
      "traduire les libellés du tableau",
      "choix du nombre de lignes par page",
    ],
    layout: [
      "replier une section",
      "accordéon",
      "afficher plus ou moins",
      "mise en page de dialogue avec en-tête et actions",
      "panneau dépliable",
      "animer la hauteur",
    ],
    charts: [
      "tracer un graphique",
      "visualiser des données",
      "couleurs des graphiques",
      "tableau de bord avec KPI",
      "graphique en courbes ou en barres",
    ],
    "chart-shell": [
      "graphique aux couleurs du thème",
      "infobulle de graphique",
      "légende de graphique",
      "couleurs des séries",
      "utiliser Recharts avec le thème",
      "camembert ou histogramme",
      "graphique responsive",
    ],
    "tile-chart": [
      "treemap",
      "montrer les parts d’un total",
      "explorer un graphique en profondeur",
      "tuiles cliquables",
      "dépenses par catégorie",
      "faire tenir les libellés dans les tuiles",
      "regrouper des tuiles dans des cadres",
    ],
    "series-chart": [
      "graphique dans le temps",
      "zoomer dans un graphique",
      "courbe à deux axes",
      "masquer des séries depuis la légende",
      "plusieurs graphiques avec un zoom commun",
      "série temporelle",
      "mesures dans le temps",
    ],
    "series-chart-marks": [
      "graphique en barres",
      "aires empilées",
      "ligne de référence ou seuil",
      "repères sur un graphique",
      "cliquer sur un point du graphique",
      "graphique sur des dates",
      "couleurs de légende stables",
    ],
    stats: [
      "tuile KPI",
      "afficher un nombre et son évolution",
      "tendance à la hausse ou à la baisse",
      "sparkline dans une cellule",
      "chiffres du tableau de bord",
      "mini courbe",
    ],
    "calendar-heatmap": [
      "graphe de contributions",
      "activité par jour",
      "calendrier des dépenses",
      "carte de chaleur des jours",
      "colorer les jours selon la valeur",
      "l'année d'un coup d'œil",
    ],
    explainers: [
      "composer une formule",
      "mathématiques LaTeX ou KaTeX",
      "expliquer les symboles d'une équation",
      "un nombre dans une formule",
      "animer une simulation",
      "bouton lecture et pause",
      "relancer une animation",
      "boucle requestAnimationFrame",
      "faire glisser un point dans un SVG",
      "position du pointeur en unités SVG",
      "glisser sur mobile sans bloquer le défilement",
    ],
    overlays: [
      "afficher quelque chose par-dessus la page",
      "ouvrir une boîte de dialogue",
      "fenêtre surgissante ou menu",
      "infobulle",
      "palette de commandes",
    ],
    dialogs: [
      "ouvrir une boîte de dialogue modale",
      "dialogue plein écran",
      "fermer au clic sur l’arrière-plan",
      "animer la fermeture",
      "fenêtre surgissante",
      "dialogue sur téléphone",
    ],
    "confirm-floating": [
      "demander avant de supprimer",
      "boîte de confirmation",
      "remplacer window.confirm",
      "demande «\u202fêtes-vous sûr\u202f?\u202f»",
      "bouton d’action flottant",
      "panneau ancré dans un coin",
      "panneau de chat ou d’aide",
    ],
    "floating-actions": [
      "pastille d'état flottante",
      "annoncer un changement d'état",
      "indicateur hors ligne",
      "infobulle sur un bouton flottant",
      "boutons bascule dans un coin",
      "badge avec un compteur",
      "barre d'outils flottante",
    ],
    popovers: [
      "infobulle au survol",
      "popover ancré à un bouton",
      "menu au survol",
      "menu déroulant",
      "placer une fenêtre près d’un élément",
      "expliquer une icône",
    ],
    tour: [
      "visite guidée",
      "parcours d’accueil",
      "mettre un élément en évidence",
      "présentation étape par étape",
      "attendre le clic de l’utilisateur",
      "visite du produit pour les nouveaux",
    ],
    "command-palette": [
      "palette de commandes",
      "recherche globale",
      "raccourci clavier pour rechercher",
      "aller à une page",
      "recherche tolérante aux fautes de frappe",
      "menu d’actions rapides",
      "résultats de recherche depuis un serveur",
    ],
    "swipeable-row": [
      "balayer une ligne pour la supprimer",
      "révéler des actions par balayage",
      "balayer sur téléphone",
      "archiver par balayage",
      "actions sur les lignes d’une liste",
    ],
    "app-chrome": [
      "mise en page d’application",
      "barre latérale et barre du haut",
      "page de paramètres",
      "choisir une formule d’abonnement",
      "recueillir les avis des utilisateurs",
    ],
    "page-structure": [
      "titre de page avec actions",
      "en-tête de page",
      "fil d’Ariane",
      "fil d’Ariane sur mobile",
      "petit libellé de section en majuscules",
      "texte d’aide sous un champ",
      "pastille d’état",
      "indicateur en ligne",
      "pastille non lu sur un avatar",
      "couleur de légende",
      "liens en pastilles qui passent à la ligne",
    ],
    shell: [
      "mise en page avec barre latérale",
      "barre du haut",
      "menu de navigation",
      "navigation en bas sur téléphone",
      "table des matières",
      "changer de thème",
      "menu des langues",
      "replier la barre latérale",
      "menu de compte avec avatar",
    ],
    notifications: [
      "paramètres de notification",
      "choisir les notifications à recevoir",
      "notifier par e-mail",
      "heures calmes",
      "notifications push sur cet appareil",
      "envoyer une notification de test",
      "lister les appareils qui reçoivent des notifications",
      "retirer un appareil",
      "se désabonner des e-mails",
      "résumé hebdomadaire ou mensuel",
      "boîte de réception des notifications",
      "cloche des notifications non lues",
      "fuseau horaire du compte automatique",
      "couper le push sur un appareil",
    ],
    settings: [
      "paramètres du compte",
      "changer le mot de passe",
      "authentification à deux facteurs",
      "modifier le profil",
      "choisir le thème",
      "choisir la langue",
      "préférences de l’utilisateur",
      "créer une page de paramètres avec barre latérale",
      "afficher les paramètres en liste sur téléphone",
      "lien direct vers un paramètre",
      "rechercher dans les paramètres",
      "même mise en page pour la page d’administration",
      "faire suivre la langue du compte",
    ],
    wizard: [
      "formulaire en plusieurs étapes",
      "stepper",
      "assistant avec étape de vérification",
      "revenir en arrière entre les étapes",
      "parcours d’inscription",
      "récapitulatif avant envoi",
    ],
    "feedback-compose": [
      "recueillir les avis des utilisateurs",
      "signaler un bug",
      "joindre une capture d’écran",
      "formulaire de retour",
      "envoyer une suggestion",
    ],
    "feedback-inbox": [
      "gérer les retours",
      "workflow de statut des retours",
      "trier les rapports de bug",
      "boîte de réception du support",
      "changer le statut d’un rapport",
    ],
    api: [
      "hooks et utilitaires",
      "fonctions sans interface",
      "fonctions utilitaires",
      "constantes",
      "utilitaires de dates",
    ],
    "hooks-lib": [
      "réagir à la taille de l’écran",
      "hook de media query",
      "fermer un overlay avec le bouton retour",
      "placer un panneau à côté de son déclencheur",
      "fusionner des noms de classes",
      "détecter un téléphone",
    ],
    "clipboard-timing": [
      "copier dans le presse-papiers",
      "bouton copier avec confirmation",
      "debounce de la saisie",
      "attendre la fin de la frappe",
      "retarder une requête de recherche",
      "limiter la fréquence d’un callback",
    ],
    helpers: [
      "calcul sur les dates",
      "date du jour au format ISO",
      "périodes prédéfinies",
      "évaluer une expression mathématique",
      "liste des devises",
      "derniers mois complets",
      "classes CSS des champs",
    ],
    // The Server kit group (0.31).
    "server-kit": [
      "documentation du paquet backend",
      "installer server-kit",
      "quelle version de server-kit est documentée",
      "contrats Python pour le backend",
      "trouver le côté serveur d’un composant",
    ],
    "server-auth": [
      "vérifier une connexion côté serveur",
      "inscription sur invitation uniquement",
      "créer un jeton de réinitialisation du mot de passe",
      "claims du jeton de session",
      "normaliser une adresse e-mail",
      "codes d’erreur d’authentification",
      "routes du compte côté serveur",
      "connexion par passkey côté serveur",
    ],
    "server-user-admin": [
      "interroger la liste des utilisateurs côté serveur",
      "niveau de confirmation d’une action d’administration",
      "écrire une entrée d’audit d’administration",
      "supprimer un compte en deux temps",
      "exporter les données d’un utilisateur",
      "ne jamais retirer le dernier administrateur",
    ],
    "server-settings": [
      "modifier des paramètres sans perdre de champs",
      "effacer un paramètre avec null",
      "refuser les champs inconnus d’un corps de requête",
      "enregistrer la langue du compte",
      "lire l’en-tête Accept-Language",
    ],
    "server-demo": [
      "démarrer une session de démo",
      "paramètres du compte de démo",
      "mettre la démo en lecture seule",
      "codes de refus de la démo",
      "nettoyer les anciens utilisateurs de démo",
    ],
    "server-billing": [
      "vérifier une limite de formule sur le serveur",
      "vérifier la signature d’un webhook",
      "traiter les événements Paddle",
      "l’abonnement est-il à jour",
      "dates de fin de l’essai et de la bêta",
      "refuser les écritures quand l’abonnement expire",
      "catalogue des formules avec les prix",
      "monter les routes de facturation",
      "changer la formule d’un compte en tant qu’admin",
    ],
    "server-mail": [
      "envoyer un e-mail de réinitialisation du mot de passe",
      "aperçu des e-mails du compte",
      "textes des e-mails par langue",
      "envoyer des e-mails via Resend",
      "journaliser les e-mails en développement",
      "adresse de réponse du support",
      "enregistrer les types de notification de l’app",
      "point d’accès des réglages de notification",
      "qui reçoit un push ou un e-mail",
      "vérifier les heures calmes côté serveur",
      "quand le résumé est dû",
      "construire la charge utile d’un web push",
      "supprimer un abonnement push expiré",
      "signer un lien de désabonnement en un clic",
      "structure de la boîte de réception des notifications",
    ],
    "server-feedback": [
      "valider un retour",
      "règles de statut des retours",
      "enregistrer un rapport de plantage",
      "vérifier le type d’un fichier téléversé",
      "limiter la taille des pièces jointes",
      "effacer les retours d’un utilisateur supprimé",
      "monter les routes des retours",
      "stocker des fichiers dans un bucket cloud",
      "traiter les retours depuis le terminal",
      "répondre aux questions sur l’application avec l’IA",
    ],
    "server-limits": [
      "limiter le débit d’une route",
      "IP du client derrière un proxy",
      "envoyer un en-tête Retry-After",
      "associer les erreurs du kit aux statuts HTTP",
      "autoriser une origine CORS supplémentaire",
      "réponse d’erreur avec un code",
    ],
    "server-app": [
      "construire les routes une fois au démarrage",
      "démarrage à froid plus rapide",
      "une session de base de données par requête",
      "valider ou annuler le travail de la requête",
      "envoyer un e-mail après le commit",
      "vérifier le schéma contre les modèles au démarrage",
      "une base de test par worker pytest",
      "configurer le Postgres local",
      "route de version et de santé",
      "une ligne de log par requête",
      "chiffrer une colonne au repos",
      "faire tourner la clé de chiffrement",
      "envoyer des métriques par OTLP",
    ],
    "server-translation-review": [
      "relire les traductions via l’API",
      "émettre un jeton de relecture",
      "qui peut relire quelle langue",
      "verdicts de traduction",
      "clés de traduction du kit",
    ],
  },

  // The kit's own words ship with the package — the same import an app writes.
  kit: UI_KIT_LABELS_FR,
};
