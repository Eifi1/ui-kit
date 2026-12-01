#!/usr/bin/env node
/**
 * The repo tooling every app copied (0.67, Marcel 2026-12-01: "Ja zu Hilfsskripten" — the
 * Node scripts as kit bins), after the library's own build:
 *
 * - `eifi1-version-sync`, `eifi1-dead-code`, `eifi1-ui-kit-status`: `tooling/<name>-bin.mjs`
 *   over `<name>.ts`, bundled for Node into `dist/bin/eifi1-<name>.mjs`, standard library
 *   only (checked below), as `eifi1-npm-audit`.
 * - The commit checks, `eifi1-commit-msg`, `eifi1-pushed-commits`, `eifi1-commit-range`:
 *   `scripts/check-commit-msg.cjs` and `check-pushed-commits.cjs` (shared-workflows' files at
 *   the pin in scripts/shared-commit-rules.json, held to it by check:commit-rules) and the
 *   kit's `check-commit-range.cjs`, copied byte for byte into `dist/bin` — under their own
 *   names, since the latter two `require("./check-commit-msg.cjs")`.
 * - The commit-and-tag-version updaters, `tooling/bump-*.cjs`, copied into `dist/tooling`
 *   for an app's .versionrc.json to name by path.
 */
import { chmodSync, copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { join, resolve } from "node:path";
import { build } from "tsup";

const ROOT = resolve(import.meta.dirname, "..");
const BIN = join(ROOT, "dist", "bin");
const TOOLING = join(ROOT, "dist", "tooling");

const BUNDLED = ["version-sync", "dead-code", "ui-kit-status"];
const COMMIT_CHECKS = ["check-commit-msg.cjs", "check-pushed-commits.cjs", "check-commit-range.cjs"];
const UPDATERS = ["bump-init.cjs", "bump-pyproject.cjs", "bump-uvlock.cjs", "bump-package-lock.cjs"];

await build({
  config: false,
  bundle: true,
  splitting: false,
  sourcemap: false,
  dts: false,
  clean: false,
  minify: false,
  silent: true,
  tsconfig: join(ROOT, "tsconfig.json"),
  entry: Object.fromEntries(BUNDLED.map((name) => [`eifi1-${name}`, join(ROOT, "tooling", `${name}-bin.mjs`)])),
  outDir: BIN,
  format: ["esm"],
  platform: "node",
  target: "node20",
  outExtension: () => ({ js: ".mjs" }),
});

const foreign = [];
for (const name of BUNDLED) {
  const file = join(BIN, `eifi1-${name}.mjs`);
  chmodSync(file, 0o755);
  const imports = [...readFileSync(file, "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  // tsup writes builtins without their `node:` prefix.
  for (const spec of imports) {
    if (!spec.startsWith("node:") && !builtinModules.includes(spec)) foreign.push(`eifi1-${name} imports ${spec}`);
  }
}
if (foreign.length > 0) {
  console.error(`✖ tooling bins must use the standard library only:\n  ${foreign.join("\n  ")}`);
  process.exit(1);
}

for (const file of COMMIT_CHECKS) {
  copyFileSync(join(ROOT, "scripts", file), join(BIN, file));
  chmodSync(join(BIN, file), 0o755);
}
mkdirSync(TOOLING, { recursive: true });
for (const file of UPDATERS) copyFileSync(join(ROOT, "tooling", file), join(TOOLING, file));

console.log(
  `✓ tooling: ${BUNDLED.length + COMMIT_CHECKS.length} bins in dist/bin, ${UPDATERS.length} version updaters in dist/tooling`,
);
