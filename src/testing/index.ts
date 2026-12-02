// `@eifi1/ui-kit/testing` — helpers an app runs from its OWN test suite (0.33).
//
// Not part of the main barrel: nothing here renders, and an app's production bundle has
// no business carrying it. Browser-safe like the rest of the kit (no `node:fs`): each
// helper takes texts, so an app collects them with `import.meta.glob` or `node:fs`, as
// its setup allows. The first content is the guard against undeclared CSS custom
// properties (docs/colour-roles-harmonization.md §8).
export {
  KIT_CSS_VARIABLES,
  declaredCustomProperties,
  undeclaredCssVariables,
  type UndeclaredCssVariablesOptions,
} from "./css-variables";
// 0.34 (refactor audit 2026-10, TST-10): the environment jsdom lacks — a `matchMedia`
// that answers from a viewport width (right at every text size) and a `ResizeObserver`
// the test drives. Framework-free: each returns its own undo. 0.35: `setViewportWidth`,
// a live resize of the stub in force — its lists flip and fire `change` (keksdose).
export {
  setViewportWidth,
  stubResizeObserver,
  stubViewportWidth,
  viewportMatchMedia,
  type ResizeObserverStub,
  type StubbedBoxSize,
  type ViewportOptions,
} from "./viewport";
// 0.50.1 (keksdose N4): a valid `TourStepContext` for a test that calls a step's
// `beforeStep` or `when` itself — `beforeStep!(tourStepContext())`.
export { tourStepContext, type TestTourStepContext, type TourStepContextOptions, type TourStepVia } from "./tour";
// 0.64 (Kurvenschmiede): the kit's full-document navigations recorded instead of made, for an
// app test that signs out (jsdom implements none).
export { stubDocumentNavigation, type DocumentNavigationCall, type DocumentNavigationStub } from "./navigation";
// 0.67 (kit round A, A16): what every app's test setup wrote for itself — React's act()
// warning as a failure, the browser APIs jsdom lacks, a route table for the app's HTTP client
// (Kurvenschmiede's and Staunlabor's, nine lines apart), and the checks on an app's own
// catalogues (kastlan's parity, placeholder and formal-address tests).
export { watchActWarnings, type ActWarningWatch } from "./act-warnings";
export { stubJsdomGaps } from "./jsdom";
export {
  configureMockApi,
  mockApi,
  MockResponse,
  type MockApi,
  type MockApiOptions,
  type MockApiRoutes,
  type MockableClient,
  type MockRoute,
  type SpyOn,
} from "./api-mock";
export {
  catalogueKeyGaps,
  cataloguePlaceholderMismatches,
  catalogueTextEntries,
  dottedCatalogueKeys,
  informalAddress,
  INFORMAL_ADDRESS,
  type Catalogue,
} from "./catalogue";
