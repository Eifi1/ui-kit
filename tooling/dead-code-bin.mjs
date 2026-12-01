#!/usr/bin/env node
/**
 * The `eifi1-dead-code` bin (0.67): one call that runs on import, as `npm-audit/bin.mjs`.
 * scripts/build-tooling.mjs bundles it into `dist/bin/eifi1-dead-code.mjs`; the logic and its
 * tests are `./dead-code.ts`.
 */
import process from "node:process";

import { runDeadCodeCli } from "./dead-code.ts";

process.exitCode = runDeadCodeCli(process.argv.slice(2));
