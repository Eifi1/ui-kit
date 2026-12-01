#!/usr/bin/env node
/**
 * The `eifi1-ui-kit-status` bin (0.67): one call that runs on import, as `npm-audit/bin.mjs`.
 * scripts/build-tooling.mjs bundles it into `dist/bin/eifi1-ui-kit-status.mjs`; the logic and its
 * tests are `./ui-kit-status.ts`.
 */
import process from "node:process";

import { runUiKitStatus } from "./ui-kit-status.ts";

process.exitCode = runUiKitStatus(process.argv.slice(2));
