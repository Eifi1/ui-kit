// `@eifi1/ui-kit/search` — the command palette / global search. Deprecated in 0.72, removed
// in 0.73.
//
// A re-slicing of the main barrel, not a new API, with no chunk number behind it and no
// importer in any app or branch (refactor audit 2026-12-08, API-5; see data-table.ts). Every
// name is listed and tagged here, and the barrel names these modules itself.

export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  CommandPalette,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DEFAULT_COMMAND_PALETTE_LABELS,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  useCommandKey,
} from "./search/command-palette";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  CommandItem,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  CommandPaletteLabels,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  CommandPaletteDensity,
} from "./search/command-palette";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  createSearchIndex,
} from "./search/search-index";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SearchEntry,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SearchMatchField,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SearchHit,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SearchIndexOptions,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  SearchIndex,
} from "./search/search-index";
export {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearch,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  DEFAULT_GLOBAL_SEARCH_LABELS,
} from "./search/global-search";
export type {
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchLabels,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchSource,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchSourceGroup,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchTriggerProps,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchSuggestion,
  /** @deprecated 0.72 — import it from "@eifi1/ui-kit"; removed in 0.73 with this entry */
  GlobalSearchProps,
} from "./search/global-search";
