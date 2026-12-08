/**
 * The modules of words the English catalogue may reach (0.34, KS U8): `locales/en.ts`, the
 * registry `defaults.ts`, the `*-labels.ts` modules and `auth-errors`' two English helpers.
 *
 * One list for the source check (src/i18n/__tests__/english-catalogue-graph.test.ts) and the
 * build (scripts/flatten-en.mjs), which kept a copy each with a "keep in step" comment and
 * drifted: flatten-en still admitted `wizard/types.ts`, which the test dropped in 0.34, so
 * the build would have inlined a module the source check refuses (refactor audit 2026-12-08,
 * I18N-8).
 *
 * `kit-labels.tsx`, the provider, is not on it: it holds the React context and is shared
 * rather than copied. The test allows it as the one such module; flatten-en keeps it an
 * import (`SHARED`).
 */
export const ENGLISH_WORDS = [
  /\/src\/i18n\/locales\/en\.ts$/,
  /\/src\/i18n\/defaults\.ts$/,
  /-labels\.ts$/,
  /\/src\/auth\/auth-errors\.ts$/,
];
