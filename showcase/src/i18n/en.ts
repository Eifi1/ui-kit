import { uiKitLabelsEn } from "@eifi1/ui-kit/i18n/en";
import type { Dictionary } from "./types";

/**
 * The reference dictionary.
 *
 * English is the language every string in this repository was written in, so this file
 * is a TRANSCRIPTION, not a translation: the page titles and blurbs are copied verbatim
 * out of `routes.tsx`, the group names map to themselves, and every `kit` label repeats
 * the kit's own `DEFAULT_*` value. Switching to English therefore has to be a no-op on
 * screen — if any page moves when you pick English, this file has drifted from the
 * source it was copied from, and that is the bug, not a wording preference.
 *
 * It is also the shape the other six dictionaries are written against. `Dictionary` has
 * no optional fields on purpose (see types.ts): a translator cannot quietly omit a key
 * and ship English through a hole, because `tsc` refuses the file. Only `groups` and
 * `pages` are open records — they are keyed by data that changes (sidebar labels, route
 * slugs), so those two are looked up tolerantly at runtime and fall back to here.
 */
export const en: Dictionary = {
  // The full BCP-47 tag, not the menu code: `en` alone formats dates as 9/22/2026 and
  // the flag beside this entry is `gb`. Every `Intl` formatter on the page reads this,
  // and so does <html lang>. The menu addresses the locale by its primary subtag ("en").
  tag: "en-GB",
  name: "English",
  country: "gb",
  dir: "ltr",

  chrome: {
    // The package name is the product name here; it is not translated in any language.
    brand: "@eifi1/ui-kit",
    onThisPage: "On this page",
    previous: "Previous",
    next: "Next",
    notFoundTitle: "No such page",
    notFoundHint: "That path does not match any component in the kit.",
    // Names the first page in the sidebar, which is the Getting started overview.
    backToStart: "Back to the overview",
    toggleTheme: "Toggle theme",
    palette: "Palette",
    language: "Language",
    // The whole footer line. Kept as one sentence rather than assembled from fragments:
    // a sentence split across three props is a sentence no translator can reorder, and
    // word order is exactly what moves between these seven languages.
    renderedFrom: "@eifi1/ui-kit showcase — rendered from src/, not dist/.",
    // Accessible names for the two <nav> landmarks on a page. Never rendered as text,
    // always read aloud, which is why they are translated at all.
    breadcrumb: "Breadcrumb",
    pagination: "Pagination",
    sidebarStyle: "Sidebar style",
    sidebarFlyout: "Pages in a flyout",
    sidebarInline: "Pages listed inline",
    contentsPosition: "Contents position",
    positionStart: "Left",
    positionEnd: "Right",
    devicePreview: "Screen-size preview",
    previewHint:
      "Pick a screen size: the page is shown live at that width — scroll and click inside the frame. Theme, palette and language follow the top bar.",
    phone: "Phone",
    tablet: "Tablet",
    desktop: "Desktop",
    previewShort: "Preview",
    allDevices: "All three",
    previewExit: "Back to the page",
    searchPlaceholder: "Search components, examples, or what you need…",
    searchComponents: "Components",
    searchExamples: "Examples",
    searchNeeds: "What do you need?",
    searchPages: "Pages",
    // The "Server side" line under a kit page's title, and the search's server-kit group.
    serverSide: "Server side",
    searchServer: "Server kit",
  },

  // Keyed by the English label in routes.tsx — the key is the identity of the group, the
  // value is what the sidebar shows. So English maps each label to itself.
  groups: {
    "Getting started": "Getting started",
    Foundations: "Foundations",
    Inputs: "Inputs",
    "Pickers & entry": "Pickers & entry",
    "Data display": "Data display",
    Charts: "Charts",
    Overlays: "Overlays",
    "App chrome": "App chrome",
    API: "API",
    "Server kit": "Server kit",
  },

  // The bottom bar's short names, copied from each group's `shortLabel` in routes.tsx.
  groupShort: {
    "Getting started": "Start",
    Foundations: "Tokens",
    "Pickers & entry": "Pickers",
    "Data display": "Display",
    "App chrome": "Chrome",
    Inputs: "Inputs",
    Charts: "Charts",
    Overlays: "Popups",
    "Server kit": "Server",
  },

  // Copied verbatim from showcase/src/routes.tsx, keyed by slug. A group's overview
  // page is keyed by the GROUP's slug and carries the group's blurb; every other page
  // also carries its `short` title for the phone's row of page pills.
  pages: {
    media: {
      title: "Images & media",
      short: "Media",
      blurb:
        "Showing what was uploaded: a grid of thumbnails with actions and captions, the full-screen viewer with keys, swipe and zoom, a picture that zooms in place, and images that need a signed-in fetch.",
    },
    "pie-chart": {
      title: "Pie chart",
      short: "Pie",
      blurb:
        "A share of a whole as a donut or a pie: legend modes, slices that can be clicked and reached by keyboard, hidden amounts, the empty chart, right-to-left — and the legend on its own.",
    },
    links: {
      title: "Links",
      short: "Links",
      blurb:
        "Every kit link routed by the app's own router, set once on the provider: the text link and its tones, a button or an action card that is a link, and links that leave the app.",
    },
    "landing-demo": {
      title: "Landing & demo",
      short: "Landing",
      blurb:
        "The public start page and the try-it demo: the header in its three states, the landing's sections, the SEO checks, the resume, and the demo's start, countdown and end.",
    },
    "user-admin": {
      title: "User administration",
      short: "Users",
      blurb:
        "The admin side of accounts: the user list with its roles and states, the four admin actions with the server's confirmation, the audit log with its group actions, invitations, handing work on, and the operator's plan column and plan change.",
    },
    subscription: {
      title: "Subscription",
      short: "Billing",
      blurb:
        "Paying for an app: the plan picker in two currencies and two intervals, the subscription's status and its standing in one line, what is used of each limit, the banners from trial to lapse, the plan-limit notice and toast, the read-only lock and the kinds of lock, the provider's portal, the way back from the checkout, the pay page, and the imprint's commercial disclaimer.",
    },
    offline: {
      title: "Offline",
      short: "Offline",
      blurb:
        "Working without a connection: the persisted query cache with its scrub list, the question before signing out while changes still wait, the update prompt that waits for a tour, and the shared-computer choice.",
    },
    sync: {
      title: "Sync engine",
      short: "Sync",
      blurb:
        "Working on the device's copy: the sync engine with its queue, one request per scope, refused changes kept, the waits after an error and the guarded sign-out; its worker, its status for the indicator and the live read of the copy.",
    },
    "release-notes": {
      title: "Release notes",
      short: "Releases",
      blurb:
        "A CHANGELOG.md for a reader: the parser for the file every repository writes with commit-and-tag-version, and the card that shows one release — its version and day, its sections by key, the notes grouped by scope.",
    },
    "auth-account": {
      title: "Sign-in & account security",
      short: "Auth",
      blurb:
        "The pages before the app — a narrow sign-in and a wide legal page — and the account's security: two-factor set up from a QR code, and passkeys added, renamed and removed.",
    },
    formatting: {
      title: "Formatting & signed values",
      short: "Formatting",
      blurb:
        "Numbers, money, percentages, dates and relative times in the reader's locale — as input → output in several languages — and the signed amount and change that colour themselves.",
    },
    "url-state": {
      title: "State in the URL",
      short: "URL state",
      blurb:
        "A value, a tab and an open dialog kept in the address, so a reload keeps them and Back undoes them: the search-param hooks and the dialog that opens from a link.",
    },
    overview: {
      title: "Overview",
      short: "Overview",
      blurb: "What @eifi1/ui-kit is, the eight layers it is built in, and how to read a page of this showcase.",
    },
    foundations: {
      title: "Foundations",
      blurb:
        "The values every component paints with, and the language every component speaks. Nothing below this layer hardcodes a colour or a word.",
    },
    tokens: {
      title: "Tokens",
      short: "Tokens",
      blurb:
        "Every value in the active TokenSet, live. Flip the theme or the palette in the top bar and watch this page move — anything that does not move is hardcoded.",
    },
    "colour-roles": {
      title: "Colour roles",
      short: "Roles",
      blurb:
        "The semantic layer over the palette: which tone a status takes, every fill with the foreground it names, each tone as text, wash and line, the strong lines, the well on a card, the hover rule, the role utilities that replace text-[var(--…)], and the test that catches a variable nothing declares.",
    },
    "text-size": {
      title: "Text size & contrast",
      short: "Text size",
      blurb:
        "Normal, Large and Extra large on one root scale, with the breakpoints that move with it, the More contrast step, the account rule that carries both between devices — and what the components do at Large.",
    },
    palette: {
      title: "Palette generator",
      short: "Palette",
      blurb:
        "One brand colour in, both themes out — with every contrast ratio measured rather than asserted, and the compromises named.",
    },
    localisation: {
      title: "Localisation",
      short: "Localisation",
      blurb:
        "Every string the kit renders, as one typed tree — and the provider that hands a translation to every component at once.",
    },
    "kit-review": {
      title: "Kit review (live)",
      short: "Kit review",
      blurb:
        "The kit's own words in every language the configured app ships, reviewed against that app's review database: the same kit. rows and verdicts as its Translations page, opened from there with a review token.",
    },
    inputs: {
      title: "Inputs",
      blurb:
        "Every way to type or set a value: text, choices, numbers, dates, files, and the form adapter around them. They share one anatomy — a floating label, the value, a helper line below — so a form reads as one thing.",
    },
    fields: {
      title: "Text fields",
      short: "Text",
      blurb: "Inputs, and the class constants an app composes its own fields from.",
    },
    forms: {
      title: "Forms (react-hook-form)",
      short: "Forms",
      blurb:
        "The react-hook-form adapter at @eifi1/ui-kit/rhf: a field's label, control, description and message wired to each other and to the form's state, with the messages only where the user can see them.",
    },
    choices: {
      title: "Choices",
      short: "Choices",
      blurb: "On or off, one of a few, a value on a scale — and picking a colour, an icon or a card.",
    },
    numbers: {
      title: "Numbers & money",
      short: "Numbers",
      blurb:
        "The numeric stack: a calculator-backed number field, a field whose value is a number, the money field and its tones, and the currency picker.",
    },
    calendars: {
      title: "Calendars & date pickers",
      short: "Calendars",
      blurb:
        "Picking a day or a range of days: the calendar itself, the date and range pickers built on it, their presets, bounds and read-only lock, and the first day of the week.",
    },
    "month-view": {
      title: "Calendar month view",
      short: "Month view",
      blurb:
        "The calendar as a page: a ruled month with each day's events drawn in its cell, a header of the page's own driving it, and a panel for the day that is picked.",
    },
    "month-time": {
      title: "Month & time",
      short: "Month & time",
      blurb:
        "The coarser and the finer grain: a month picked on its own, in a field or between step buttons, and a time of day.",
    },
    files: {
      title: "Files",
      short: "Files",
      blurb:
        "Picking files: a button that opens the picker or the camera, the drop area, and refusals reported where the user is looking, never as a toast.",
    },
    pickers: {
      title: "Pickers & entry",
      blurb:
        "Choosing from a list rather than typing, and the heavier kinds of entry: a table of measurements, a field saved as you leave it, a signature, a password, a form in steps.",
    },
    comboboxes: {
      title: "Comboboxes",
      short: "Comboboxes",
      blurb:
        "Free text with suggestions: the combobox whose value is whatever was typed, and the autocomplete that searches as you type.",
    },
    "entity-pickers": {
      title: "Entity pickers",
      short: "Entities",
      blurb:
        "Picking a record by its id: inline and button-shaped pickers, static and loaded options, several at once, and the invalid, error and disabled states they share.",
    },
    "dropdown-parts": {
      title: "Dropdown parts",
      short: "Parts",
      blurb:
        "Multi-select, the grouped picker and the phone sheet — and the hooks and panel every dropdown in the kit is built from.",
    },
    "measured-grid": {
      title: "Table entry",
      short: "Table entry",
      blurb:
        "Typing a table of measurements: a keyboard grid of cells, a block pasted from a spreadsheet, and the same table as text — thousands of rows, only the visible ones mounted.",
    },
    "signature-password": {
      title: "Signature, password & confirmation",
      short: "Signature",
      blurb:
        "Capturing a signature — and showing a saved one — telling a user how strong their password is, and confirming a destructive action.",
    },
    "data-display": {
      title: "Data display",
      blurb:
        "Showing values rather than taking them: the building blocks, feedback and progress, lists, trees and the table.",
    },
    buttons: {
      title: "Buttons & surfaces",
      short: "Buttons",
      blurb:
        "Buttons, button groups, icon buttons, cards, spinners and avatars — the pieces everything else is built from.",
    },
    "chips-toggles": {
      title: "Chips & toggles",
      short: "Chips",
      blurb:
        "Chips and the chip field, the toggle group, and tabs — the small controls that pick one of a few or hold a short list.",
    },
    feedback: {
      title: "Feedback & progress",
      short: "Feedback",
      blurb:
        "How far a job has got, that content is on its way, that there is nothing here, and that something needs reading: progress bars and meters, skeletons, empty states, a getting-started checklist and banners.",
    },
    "description-list": {
      title: "Description list & table",
      short: "Lists & tables",
      blurb:
        "Facts laid out without any machinery: a list of terms and details, a plain static table, and the separator and scroll area that sit between them.",
    },
    "lists-menus": {
      title: "Lists & menus",
      short: "Lists & menus",
      blurb:
        "The row every app draws by hand — a button, a link or a record, with its actions beside it — the row of a menu, and the bar a selection of rows brings up.",
    },
    "tree-view": {
      title: "Tree view",
      short: "Tree",
      blurb:
        "A hierarchy walked with the keyboard — one Tab stop, arrows to open and close, type-ahead — with children loaded on demand, controlled from outside, right-to-left, and its row on its own.",
    },
    "data-table": {
      title: "Data table",
      short: "Table",
      blurb:
        "The largest component in the kit, whole: sorting, filtering, selection and expansion, controlled from outside, short and unpaginated, filling a pane, and right-to-left.",
    },
    "data-table-server": {
      title: "Data table: server, URL & phone",
      short: "Server & phone",
      blurb:
        "The table when it does not own everything: the view kept in the address, the rows paged by a server, and the phone layout of cards, groups and swipe actions.",
    },
    "data-table-parts": {
      title: "Data table: parts & helpers",
      short: "Table parts",
      blurb:
        "What the table is assembled from, usable on its own: the pager, the filter popover, the label tree, and the pure sort, filter and URL helpers.",
    },
    charts: {
      title: "Charts",
      blurb:
        "Values as pictures: the themed shell over Recharts, the tile chart, the zoomable series chart with its bars and areas, and the KPI tile.",
    },
    "chart-shell": {
      title: "Chart shell",
      short: "Charts",
      blurb:
        "The themed chart shell over Recharts — container, tooltip and legend — and the colour system every chart in the kit draws from.",
    },
    "tile-chart": {
      title: "Tile chart",
      short: "Tiles",
      blurb:
        "The treemap: a share of a whole as tiles, with labels that fit, tiles you can click, walk with the keyboard and hear read out, tiles grouped in labelled frames — and drilling down, through a bar chart as well as through tiles.",
    },
    "series-chart": {
      title: "Series chart",
      short: "Series",
      blurb:
        "The zoomable series chart the apps share: an axis per unit, a legend of switches, one zoom for a stack of charts, a row budget for long tables, and the helpers underneath.",
    },
    "series-chart-marks": {
      title: "Series chart: bars, areas & time",
      short: "Bars & areas",
      blurb:
        "The same chart drawing bars, areas and stacks, over categories and real time, with reference lines, markers, dots and clicks — a legend whose colours hold still, and the chart with its legend as one.",
    },
    stats: {
      title: "Stats & sparklines",
      short: "Stats",
      blurb:
        "The KPI tile every dashboard repeats — value, change, trend — and the tiny line that fits in a table cell.",
    },
    "calendar-heatmap": {
      title: "Calendar heatmap",
      short: "Heatmap",
      blurb:
        "Days as shaded squares: a year of weeks or one month, a day that can be picked, the scale's steps, top and colour, a long window cut to its latest days, and right-to-left.",
    },
    explainers: {
      title: "Formulas, motion & drawings",
      short: "Explainers",
      blurb:
        "What a page that teaches with a drawing needs: formulas typeset and explained symbol by symbol, an animation's frame loop with its Run/Pause and Restart, and a handle the reader drags in a drawing.",
    },
    layout: {
      title: "Disclosure & dialog frame",
      short: "Disclosure",
      blurb: "A section that folds away, and the header-body-actions frame every dialog repeats.",
    },
    overlays: {
      title: "Overlays",
      blurb: "Everything that floats above the page, and the one timing they all share on the way out.",
    },
    dialogs: {
      title: "Dialogs",
      short: "Dialogs",
      blurb:
        "Modal and full-bleed dialog, the backdrop press that closes them, and the close-transition timing every overlay shares.",
    },
    "confirm-floating": {
      title: "Confirm dialog & floating panel",
      short: "Confirm",
      blurb:
        "The promise that replaces window.confirm — with tones, its own words and a queue — and the non-modal panel docked in a corner behind a floating button.",
    },
    "floating-actions": {
      title: "Floating actions",
      short: "Floating",
      blurb:
        "The corner controls: an extended button that reports a status and is announced when it changes, the kit tooltip on a floating button, and a pill of corner toggles, links and counts.",
    },
    popovers: {
      title: "Popovers, menus & tooltips",
      short: "Popovers",
      blurb:
        "The overlays anchored to a trigger: popover, hover menu and tooltip — flipped and clamped against the window, mirrored right-to-left, and the pure placement behind them.",
    },
    tour: {
      title: "Guided tour",
      short: "Tour",
      blurb:
        "A spotlight tour over the real page: steps that point at any element by selector, wait for a click, run code first, and survive a missing target.",
    },
    "command-palette": {
      title: "Command palette",
      short: "Commands",
      blurb:
        "The ⌘K palette: a searchable list of places and actions, opened by the shortcut anywhere on the page, with results that can arrive late.",
    },
    "swipeable-row": {
      title: "Swipeable row",
      short: "Swipe",
      blurb:
        "A list row that reveals its actions when dragged sideways — by finger or mouse, in stages, right-to-left — with the same actions reachable by keyboard.",
    },
    "app-chrome": {
      title: "App chrome",
      blurb: "The frame an app lives in and the flows every app repeats: settings, accounts, subscriptions, feedback.",
    },
    "page-structure": {
      title: "Page header & breadcrumbs",
      short: "Page header",
      blurb:
        "The parts of a page that are not its content: the header with its trail and actions, the breadcrumbs on their own, and the section label, caption and status dot.",
    },
    shell: {
      title: "Shell",
      short: "Shell",
      blurb: "The app frame you are looking at, taken apart.",
    },
    notifications: {
      title: "Notifications",
      short: "Notifications",
      blurb:
        "The notification settings every app shares: the types the server answers with a switch per channel (in the app, push, e-mail), quiet hours and the account's time zone, the inbox and the top bar's bell, push on this device and the list of devices with the types each one mutes, and the page an e-mail's unsubscribe link opens.",
    },
    settings: {
      title: "Settings",
      short: "Settings",
      blurb:
        "The settings page and the admin page on one shell — the sidebar on a desktop, the drill-down list on a phone, a group per path, search, the card a link rings — and the account-settings rows that go on it: theme, language, profile, password, two-factor, which swipe does what and how much of the app shows.",
    },
    wizard: {
      title: "Wizard",
      short: "Wizard",
      blurb: "The multi-step engine, its chrome and its review step.",
    },
    "feedback-compose": {
      title: "Feedback — compose",
      short: "Compose",
      blurb: "The report form and its attachment field.",
    },
    "feedback-inbox": {
      title: "Feedback — inbox",
      short: "Inbox",
      blurb: "The shared status vocabulary, the transition policy, and the parts an inbox is built from.",
    },
    api: {
      title: "API",
      blurb:
        "What is left when you take the pixels away: the hooks components are built from, and the pure helpers and constants an app calls directly.",
    },
    "hooks-lib": {
      title: "Hooks & lib",
      short: "Hooks",
      blurb: "The non-visual exports: hooks read live, and the pure helpers as input → output.",
    },
    "clipboard-timing": {
      title: "Clipboard & timing",
      short: "Clipboard",
      blurb:
        "Copying that says whether it worked, and waiting until the typing stops: the copy button and its hook, and the debounced value and callback.",
    },
    helpers: {
      title: "Helpers & constants",
      short: "Helpers",
      blurb:
        "The functions and data behind the inputs, shown as input → output: date arithmetic at @eifi1/ui-kit/dates, the calculator's evaluator, the currency table, and the class constants a custom field is composed from.",
    },
    // The Server kit group (0.31): server-kit's modules, from its release's api.json.
    "server-kit": {
      title: "Server kit",
      blurb:
        "The Python package behind the apps' backends: the contracts these components speak, as code — every module's signatures and docstrings, pinned to one server-kit release.",
    },
    "server-auth": {
      title: "Sign-in & account",
      short: "Auth",
      blurb:
        "Registration, sign-in, one-time tokens, session claims and the account's wire shapes — and since 0.29 the routes themselves: one router over the app's stores, the account mails, passkeys and ready tables. The server half of the sign-in, register and account pages.",
    },
    "server-user-admin": {
      title: "User admin",
      short: "Users",
      blurb:
        "The user list's query, the four admin actions and their confirmation levels, the audit entry, two-stage deletion and the data export.",
    },
    "server-settings": {
      title: "Settings, language & tours",
      short: "Settings",
      blurb:
        "One rule for every settings body — left out keeps, null clears, unknown is refused — the account's one canonical language, and its tour progress, where the later completion wins.",
    },
    "server-demo": {
      title: "Demo",
      short: "Demo",
      blurb:
        "The throwaway demo account: its settings, the gate's checks in order, the refusals and their codes, the read-only rule and its one lifetime. And the local-only switch for role and plan.",
    },
    "server-billing": {
      title: "Billing",
      short: "Billing",
      blurb:
        "Plans and their limits, the subscription's standing with the trial's and the beta's dates, the read-only gate on lapse, and Paddle's webhooks: signatures checked, events normalised, one dispatch. And the routes themselves — the payer's, the provider's webhook, an operator's plan change — over one service, its ports, the notice job and ready tables.",
    },
    "server-mail": {
      title: "Mail & notifications",
      short: "Mail",
      blurb:
        "Account mail: the words per language, one escaped layout, two transports that never raise — and the sample mails of the release, rendered. And the legal-change announcement: the list the in-app notice reads, and its mail to every account. The app's notification types and each account's switches, the settings PATCH, who gets an inbox row, a push or a mail, quiet hours and the digest, the push payload and a push service's answer, and the signed one-click unsubscribe token.",
    },
    "server-feedback": {
      title: "Feedback, assistant & uploads",
      short: "Feedback",
      blurb:
        "The feedback contract as pure functions — schemas, statuses, the PATCH rules, rework, crash filing, erasure — its routes as one router factory, the command that reads the reports and writes back what was done, and attachments judged by their bytes. And the object store an app keeps its files in: one interface over the local disk, Cloud Storage or S3. The help assistant, too: answers from a corpus the app builds from its own screens, through a model behind a port, within daily ceilings, and its routes.",
    },
    "server-limits": {
      title: "Limits, errors, CORS & sync",
      short: "Limits",
      blurb:
        "The sliding-window rate limiter and whose address it counts, every kit refusal answered with its contract status, CORS for a few extra origins, the scheduler's token on job routes, and local-first sync: the latest edit wins, refusals per change. And the dependency audit every backend's gate runs, and the local Dependabot its pre-push hook runs.",
    },
    "server-app": {
      title: "App, database & health",
      short: "App",
      blurb:
        "The routes built once and quickly, the database with one unit of work per request and the work owed after its commit, the schema checked against the models at boot, a test database per worker and the local one set up once. And the running version with its changelog and health, one log line per request and metrics pushed over OpenTelemetry. And what a person wrote, encrypted at rest under a key ring that rotates.",
    },
    "server-translation-review": {
      title: "Translation review",
      short: "Review",
      blurb:
        "The translation review's wire shapes, who may review which keys and languages, and the review tokens a reviewer opens the kit's review page with.",
    },
  },

  // The top-bar search's "What do you need?" rows: a task in the reader's words, and the
  // page that does it. Phrased as typed into a search box — lower case, no full stop.
  needs: {
    media: [
      "show uploaded images",
      "open an image full screen",
      "image gallery with captions",
      "load an image that needs a login",
      "preview a PDF attachment",
    ],
    "pie-chart": [
      "show shares of a total",
      "donut chart",
      "click a slice",
      "legend without a chart",
      "hide amounts in a chart",
    ],
    links: [
      "link to another page of the app",
      "use my router for kit links",
      "link that opens a new tab",
      "a button that navigates",
      "highlight the current page link",
    ],
    "landing-demo": [
      "build a public start page",
      "add a request-access button",
      "check the page title and description for search engines",
      "reopen the app where the user left it",
      "start a demo session",
      "count down the demo's time",
      "show that the demo has ended",
    ],
    "user-admin": [
      "list the users with their roles",
      "deactivate an account",
      "change a user's role",
      "invite someone by email",
      "show who did what to an account",
      "hand someone's work to another user",
      "set a translation reviewer's languages",
      "change a user's plan",
    ],
    subscription: [
      "choose a plan",
      "prices in CHF and EUR",
      "monthly or yearly billing",
      "show the subscription status",
      "trial ending banner",
      "payment failed banner",
      "plan limit reached",
      "read-only when the subscription lapses",
      "open the billing portal",
      "cancel the subscription",
      "payment being processed after the checkout",
      "serve the Paddle pay page",
      "plan limit as a toast",
    ],
    offline: [
      "keep data for an offline reload",
      "persist the query cache",
      "never store IBANs on the device",
      "ask before signing out with unsynced changes",
      "a new version is available, reload",
      "this is a shared computer",
    ],
    sync: [
      "sync changes made offline",
      "queue writes on the device",
      "retry a failed sync later",
      "keep changes waiting for a plan",
      "show the sync status",
      "read the device's copy live",
    ],
    "release-notes": [
      "show what changed in a release",
      "a changelog page",
      "a what's-new dialog after an update",
      "parse CHANGELOG.md",
      "group release notes by scope",
      "translate the changelog's section headings",
    ],
    "auth-account": [
      "login page layout",
      "set up two-factor with a QR code",
      "manage passkeys",
      "terms and privacy page",
      "show the two-factor secret with a copy button",
    ],
    formatting: [
      "format money in the user's locale",
      "show a date as “3 days ago”",
      "format a percentage",
      "show a positive or negative amount in colour",
      "show a change against last month",
    ],
    "url-state": [
      "keep a filter in the URL",
      "remember the open tab on reload",
      "open a dialog from a link",
      "close a dialog with Back",
      "share a link to the current view",
    ],
    overview: [
      "get started with the kit",
      "how the kit is organised",
      "how to read a showcase page",
      "compare with MUI",
      "install and set up",
    ],
    foundations: [
      "see the design tokens",
      "colours and themes",
      "translate the whole kit",
      "brand colour palette",
      "dark mode",
      "larger text and more contrast",
    ],
    tokens: [
      "see every colour token",
      "switch between light and dark theme",
      "change the colour palette",
      "keep the theme after a reload",
      "spacing, radius and shadow values",
      "text colours and surfaces",
      "check what is hardcoded",
    ],
    "colour-roles": [
      "text colour on a coloured fill",
      "the right text colour for a warning badge",
      "an inset panel that shows on a card",
      "hover colour for a list row",
      "replace text-[var(--text-muted)] with a class",
      "a strong warning border",
      "find CSS variables nothing declares",
    ],
    "text-size": [
      "make the text bigger",
      "large text setting",
      "more contrast for low vision",
      "high contrast mode",
      "breakpoints that grow with the text",
      "check for the phone layout in code",
      "let the text size follow the account",
      "show an icon button's label as text",
      "fold row actions into a menu",
    ],
    palette: [
      "generate a palette from a brand colour",
      "check colour contrast",
      "colours for charts",
      "accessible colour ramp",
      "derive dark mode colours",
      "custom theme from one colour",
    ],
    localisation: [
      "translate the interface",
      "change the language",
      "German translation",
      "Swiss German spelling",
      "find untranslated labels",
      "set the locale for dates and numbers",
      "provide labels to every component",
    ],
    "kit-review": [
      "review the kit's translations",
      "approve a translation",
      "wake a sleeping server",
      "open the review from the app",
      "export translation corrections",
    ],
    inputs: [
      "see every input component",
      "build a form",
      "enter text, numbers or dates",
      "form field layout",
      "pick a value",
    ],
    fields: [
      "type text",
      "text field with a floating label",
      "multi-line text",
      "search box",
      "show a hint below a field",
      "show a validation error",
      "dropdown select",
      "clear a field",
      "build a custom field",
      "label above the field",
    ],
    forms: [
      "validate a form",
      "use react-hook-form",
      "show error messages under fields",
      "required fields",
      "submit a form",
      "wire a label to its input",
      "form with validation schema",
      "validate one wizard step",
    ],
    choices: [
      "turn a setting on or off",
      "tick a checkbox",
      "choose one of a few options",
      "pick a value on a slider",
      "pick a colour",
      "choose an icon",
      "choose between cards",
      "select a range with a slider",
      "card that starts an action",
    ],
    numbers: [
      "enter a money amount",
      "enter a number",
      "choose a currency",
      "calculator in a field",
      "number with step buttons",
      "number pad on a phone",
      "negative amounts in red",
      "format numbers by locale",
    ],
    calendars: [
      "pick a date",
      "pick a date range",
      "calendar",
      "date range presets like last month",
      "limit selectable dates",
      "first day of the week",
      "choose from and to dates",
      "jump to today",
    ],
    "month-view": [
      "month calendar page",
      "show events on a calendar",
      "planner month grid",
      "custom content in a calendar day",
      "calendar with its own header",
      "dots on calendar days",
    ],
    "month-time": [
      "pick a month",
      "step to the previous or next month",
      "enter a time of day",
      "choose hours and minutes",
      "billing period by month",
      "restrict time to a range",
    ],
    files: [
      "upload a file",
      "drag and drop files",
      "take a photo with the camera",
      "pick several files",
      "only allow images or PDFs",
      "reject files that are too large",
      "show why a file was refused",
    ],
    pickers: [
      "choose from a list",
      "pick a record",
      "enter a table of values",
      "save a field on blur",
      "capture a signature",
      "check password strength",
      "multi-step form",
    ],
    comboboxes: [
      "type to filter a long list",
      "suggestions while typing",
      "autocomplete from a server",
      "free text with suggestions",
      "search as you type",
      "create a new option",
      "combobox",
    ],
    "entity-pickers": [
      "pick a record by id",
      "choose a customer or contact",
      "select several records",
      "load options from an API",
      "inline picker in a table",
      "show the invalid or error state",
      "pick a related item",
    ],
    "dropdown-parts": [
      "select several options",
      "multi-select with checkboxes",
      "grouped options",
      "select all",
      "picker as a bottom sheet on phones",
      "build my own dropdown",
      "filter a dropdown by typing",
    ],
    "measured-grid": [
      "enter a table of measurements",
      "paste from a spreadsheet",
      "keyboard grid like Excel",
      "thousands of rows",
      "virtualised list",
      "parse pasted text into rows",
      "edit cells with arrow keys",
    ],
    "signature-password": [
      "sign a document",
      "capture a signature",
      "show a saved signature",
      "check password strength",
      "confirm with a password",
      "ask before deleting something important",
      "type the name to confirm a deletion",
      "confirm a dangerous action",
    ],
    "data-display": ["show data", "display values", "tables and lists", "progress and feedback", "buttons and cards"],
    buttons: [
      "a button",
      "primary and secondary buttons",
      "icon button",
      "group of buttons",
      "card container",
      "loading spinner",
      "user avatar with initials",
      "disabled button",
      "status dot on an avatar",
    ],
    "chips-toggles": [
      "choose one of a few options",
      "segmented control",
      "tabs",
      "tags or chips",
      "enter several tags",
      "filter chips",
      "toggle between views",
      "remove a tag",
    ],
    feedback: [
      "show progress",
      "progress bar",
      "loading placeholder",
      "skeleton while loading",
      "empty result",
      "nothing found message",
      "notify the user",
      "warning or error banner",
      "success message",
      "percentage meter",
      "show a short confirmation",
      "undo after delete",
      "toast",
    ],
    "description-list": [
      "show key and value pairs",
      "details of a record",
      "simple static table",
      "table with a total row",
      "divider line",
      "scrollable area",
      "right-align numbers in a table",
    ],
    "lists-menus": [
      "list of items",
      "clickable list row",
      "row with actions",
      "unread marker",
      "inbox list",
      "menu item with a check mark",
      "danger item in a menu",
      "select several rows",
      "bulk actions on selected rows",
      "selection toolbar",
      "checklist to tick off",
      "move rows up and down",
    ],
    "tree-view": [
      "show hierarchical data",
      "folder tree",
      "expand and collapse nodes",
      "load children on demand",
      "navigate a tree with the keyboard",
      "nested categories",
      "org chart as a list",
    ],
    "data-table": [
      "tabular data with sorting",
      "sort a table",
      "filter table rows",
      "select rows",
      "expand a row for details",
      "table with pagination",
      "hide or reorder columns",
      "data grid",
      "search in a table",
      "group table rows by month with totals",
      "load more rows while scrolling",
    ],
    "data-table-server": [
      "server-side pagination",
      "keep table filters in the URL",
      "table on a phone as cards",
      "swipe actions on table rows",
      "group rows",
      "load pages from an API",
      "share a filtered table link",
    ],
    "data-table-parts": [
      "pagination controls",
      "filter popover",
      "sort helpers",
      "match rows against a filter",
      "translate the table labels",
      "page size selector",
    ],
    layout: [
      "collapse a section",
      "accordion",
      "show more or less",
      "dialog layout with header and actions",
      "expandable panel",
      "animate height",
    ],
    charts: ["draw a chart", "visualise data", "chart colours", "dashboard with KPIs", "line or bar chart"],
    "chart-shell": [
      "themed chart",
      "chart tooltip",
      "chart legend",
      "colours for chart series",
      "use Recharts with the theme",
      "pie or bar chart",
      "responsive chart",
    ],
    "tile-chart": [
      "treemap",
      "show shares of a total",
      "drill down into a chart",
      "clickable tiles",
      "spending by category",
      "fit labels in tiles",
      "group tiles in frames",
    ],
    "series-chart": [
      "show a chart over time",
      "zoom into a chart",
      "line chart with two axes",
      "toggle series in the legend",
      "several charts with one zoom",
      "time series",
      "measurements over time",
    ],
    "series-chart-marks": [
      "bar chart",
      "stacked area chart",
      "reference line or threshold",
      "markers on a chart",
      "click a point in a chart",
      "chart over dates",
      "stable legend colours",
    ],
    stats: [
      "KPI tile",
      "show a number with its change",
      "trend up or down",
      "sparkline in a table cell",
      "dashboard figures",
      "tiny line chart",
    ],
    "calendar-heatmap": [
      "contribution graph",
      "activity per day",
      "spending calendar",
      "heatmap of days",
      "shade days by value",
      "year at a glance",
    ],
    explainers: [
      "typeset a formula",
      "LaTeX or KaTeX maths",
      "explain the symbols of an equation",
      "a number inside a formula",
      "animate a simulation",
      "play and pause button",
      "restart an animation",
      "requestAnimationFrame loop",
      "drag a point in an SVG",
      "pointer position in SVG units",
      "drag on a phone without blocking scroll",
    ],
    overlays: ["show something on top of the page", "open a dialog", "popup or menu", "tooltip", "command palette"],
    dialogs: [
      "open a modal dialog",
      "full-screen dialog",
      "close on backdrop click",
      "animate closing",
      "popup window",
      "dialog on a phone",
    ],
    "confirm-floating": [
      "ask before deleting",
      "confirm dialog",
      "replace window.confirm",
      "are you sure prompt",
      "floating action button",
      "panel docked in a corner",
      "chat or help panel",
    ],
    "floating-actions": [
      "floating status pill",
      "announce a status change",
      "offline indicator",
      "tooltip on a floating button",
      "toggle buttons in a corner",
      "badge with a count",
      "floating toolbar",
    ],
    popovers: [
      "show a tooltip on hover",
      "popover anchored to a button",
      "menu on hover",
      "dropdown menu",
      "position a popup near an element",
      "explain an icon",
    ],
    tour: [
      "guided tour",
      "onboarding walkthrough",
      "highlight an element",
      "step-by-step introduction",
      "wait for the user to click",
      "product tour for new users",
    ],
    "command-palette": [
      "command palette",
      "global search",
      "keyboard shortcut to search",
      "jump to a page",
      "search with typo tolerance",
      "quick actions menu",
      "search results from a server",
    ],
    "swipeable-row": [
      "swipe a row to delete",
      "reveal actions by swiping",
      "swipe on a phone",
      "archive by swiping",
      "list row actions",
    ],
    "app-chrome": [
      "app layout",
      "sidebar and top bar",
      "settings page",
      "choose a subscription plan",
      "collect user feedback",
    ],
    "page-structure": [
      "page title with actions",
      "page header",
      "breadcrumb trail",
      "breadcrumbs on a phone",
      "small uppercase section label",
      "caption text",
      "status dot",
      "online indicator",
      "unread badge on an avatar",
      "legend swatch",
      "links as wrapping pills",
    ],
    shell: [
      "app layout with sidebar",
      "top bar",
      "navigation menu",
      "bottom navigation on phones",
      "table of contents",
      "theme toggle",
      "language menu",
      "collapse the sidebar",
      "account menu with avatar",
    ],
    notifications: [
      "notification settings",
      "choose which notifications to get",
      "notify by e-mail",
      "quiet hours",
      "push notifications on this device",
      "send a test notification",
      "list the devices that get notifications",
      "remove a device",
      "unsubscribe from e-mails",
      "weekly or monthly digest",
      "notification inbox",
      "bell with unread notifications",
      "set the account's time zone automatically",
      "mute push on one device",
    ],
    settings: [
      "account settings",
      "change the password",
      "two-factor authentication",
      "edit the profile",
      "choose the theme",
      "choose the language",
      "user preferences",
      "build a settings page with a sidebar",
      "show settings as a list on a phone",
      "link straight to one setting",
      "search the settings",
      "put the admin page on the same layout",
      "let the language follow the account",
    ],
    wizard: [
      "multi-step form",
      "stepper",
      "wizard with a review step",
      "go back and forth between steps",
      "onboarding flow",
      "summary before submitting",
    ],
    "feedback-compose": [
      "collect user feedback",
      "report a bug",
      "attach a screenshot",
      "feedback form",
      "send a suggestion",
    ],
    "feedback-inbox": [
      "manage feedback reports",
      "feedback status workflow",
      "triage bug reports",
      "support inbox",
      "change a report's status",
    ],
    api: ["hooks and helpers", "functions without UI", "utility functions", "constants", "date helpers"],
    "hooks-lib": [
      "react to screen size",
      "media query hook",
      "close an overlay with the back button",
      "position a panel next to a trigger",
      "merge class names",
      "detect a phone",
    ],
    "clipboard-timing": [
      "copy to clipboard",
      "copy button with confirmation",
      "debounce typing",
      "wait until the user stops typing",
      "delay a search request",
      "throttle a callback",
    ],
    helpers: [
      "date arithmetic",
      "today's date as ISO",
      "date range presets",
      "evaluate a math expression",
      "list of currencies",
      "last full months",
      "field class names",
    ],
    "server-kit": [
      "document the backend package",
      "install the server kit",
      "which server-kit release is documented",
      "python contracts for the backend",
      "find the server side of a component",
    ],
    "server-auth": [
      "check a sign-in on the server",
      "registration by invitation only",
      "mint a password reset token",
      "session token claims",
      "normalise an email address",
      "auth error codes",
      "account routes on the server",
      "passkey sign-in on the server",
    ],
    "server-user-admin": [
      "query the user list on the server",
      "confirmation level of an admin action",
      "write an admin audit entry",
      "delete an account in two stages",
      "export a user's data",
      "never remove the last admin",
    ],
    "server-settings": [
      "patch settings without losing fields",
      "clear a setting with null",
      "refuse unknown fields in a body",
      "store the account's language",
      "read the Accept-Language header",
    ],
    "server-demo": [
      "start a demo session",
      "demo account settings",
      "make the demo read-only",
      "demo refusal codes",
      "clean up old demo users",
    ],
    "server-billing": [
      "check a plan limit on the server",
      "verify a webhook signature",
      "handle Paddle events",
      "is the subscription in good standing",
      "trial and beta end dates",
      "refuse writes when billing lapses",
      "plan catalogue with prices",
      "mount the billing routes",
      "change an account's plan as an admin",
    ],
    "server-mail": [
      "send a password reset mail",
      "preview the account mails",
      "mail texts per language",
      "send mail through Resend",
      "log mail in development",
      "reply-to support address",
      "register the app's notification types",
      "notification settings endpoint",
      "who gets a push or a mail",
      "check quiet hours on the server",
      "when the digest is due",
      "build a web push payload",
      "drop a dead push subscription",
      "sign a one-click unsubscribe link",
      "notification inbox shapes",
    ],
    "server-feedback": [
      "validate a feedback report",
      "feedback status rules",
      "file a crash report",
      "check an uploaded file's type",
      "limit the attachment size",
      "erase feedback of a deleted user",
      "mount the feedback routes",
      "store files in a cloud bucket",
      "work through feedback from the terminal",
      "answer questions about the app with AI",
    ],
    "server-limits": [
      "rate limit a route",
      "client IP behind a proxy",
      "send a Retry-After header",
      "map kit errors to HTTP statuses",
      "allow an extra CORS origin",
      "error response with a code",
    ],
    "server-app": [
      "build the routes once at startup",
      "faster cold start",
      "one database session per request",
      "commit or roll back the request's work",
      "send a mail after the commit",
      "check the schema against the models at boot",
      "a test database per pytest worker",
      "set up the local Postgres",
      "version and health route",
      "log one line per request",
      "encrypt a column at rest",
      "rotate the encryption key",
      "push metrics over OTLP",
    ],
    "server-translation-review": [
      "review translations through the API",
      "issue a review token",
      "who may review which language",
      "translation verdicts",
      "kit translation keys",
    ],
  },

  /**
   * The kit's own English, verbatim. English is the language the defaults are written
   * in, so the reference dictionary IS the defaults — passing them back through the
   * provider changes nothing on screen, which is the point: if picking English moves
   * anything, something has drifted. The other six dictionaries spell out every key.
   */
  // The shipped catalogue as an app's `loadUiKitLabels("en")` gets it: formatted in en-GB,
  // not the raw defaults (refactor audit 2026-10-30, DOC-12).
  kit: uiKitLabelsEn("en-GB"),
};
