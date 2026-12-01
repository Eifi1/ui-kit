#!/usr/bin/env node
/**
 * The `eifi1-version-sync` bin (0.67): one call that runs on import, as `npm-audit/bin.mjs`.
 * scripts/build-tooling.mjs bundles it into `dist/bin/eifi1-version-sync.mjs`; the logic and its
 * tests are `./version-sync.ts`.
 */
import process from "node:process";

import { runVersionSync } from "./version-sync.ts";

process.exitCode = runVersionSync(process.argv.slice(2));
