#!/usr/bin/env node
/**
 * Private apps stay unnamed (CONTRIBUTING → Documentation). This repository and its npm
 * package are public; most of the apps that build on the kit are not. A document, comment,
 * test, commit message or changelog line calls such an app App A, App B or App C, and never
 * points into its files.
 *
 * The names are held as SHA-256 hashes of their lowercase spelling, so this file does not
 * name them either. A text is split into words (letters and digits); a word, or two words
 * joined by `-` or `_`, whose hash is on the list is a mention.
 *
 *   node scripts/private-names.mjs --message <file>   the commit-msg hook: refuse a mention
 *   node scripts/private-names.mjs --baseline         rewrite the per-file baseline from the tree
 *   node scripts/private-names.mjs --staged           pre-commit: name staged files that still hold one (warns only)
 *
 * The tree is held by src/__tests__/private-names.test.ts against
 * scripts/private-names-baseline.json: a file may not gain a mention, and the docs, the
 * README, the changelog and the showcase hold none. The code's comments lose theirs when a
 * change touches them (Marcel, 2026-12-12).
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const BASELINE = join(ROOT, "scripts", "private-names-baseline.json");

/** sha256(lowercase name), one per private app and former name. */
export const NAME_HASHES = new Set([
  "8dfb6c49c2e167f1e539fecc7e8012961f29426f3827526f9622b3a38a0cfa3d",
  "81668b0582657545e068785ef63c04234ad2531f25d4b20a362c3ebfcc6eade1",
  "02cea66a8bb9f90045876f358cabe27d7798c7bb13720707112810f6c37b8c8f",
  "3c0e040f15e7e58464e4d743921d105719226f077dbbd7b5b3c74415122cfac4",
  "33a6d3650f3589cac3bccdf18119e349b17101b1ac1522609fe7874d477d33c6",
  "2de56ff52de5bd92354b742dc0da285bae76480341f0ddcd05dfc2b09cd7f232",
  "1c18af054048fdf9fdafe24ec396cd00324ec2f1c8c942fe968df0d7a3d1c27e",
]);

const hash = (word) => createHash("sha256").update(word).digest("hex");

/**
 * The mentions of a private app in `text`: each with its 1-based line. `hashes` is for the
 * tests, which hold the word splitting to made-up names.
 */
export function findPrivateNames(text, hashes = NAME_HASHES) {
  const found = [];
  const words = [...text.matchAll(/[A-Za-z0-9]+/g)];
  const lineOf = (index) => text.slice(0, index).split("\n").length;
  for (let i = 0; i < words.length; i++) {
    const word = words[i][0].toLowerCase();
    if (hashes.has(hash(word))) {
      found.push({ line: lineOf(words[i].index) });
      continue;
    }
    const next = words[i + 1];
    if (!next) continue;
    const between = text.slice(words[i].index + words[i][0].length, next.index);
    if ((between === "-" || between === "_") && hashes.has(hash(`${word}-${next[0].toLowerCase()}`))) {
      found.push({ line: lineOf(words[i].index) });
      i++;
    }
  }
  return found;
}

/** Files git tracks that are text: what the test and the baseline read. */
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip|gz|mp4|webm)$/i;
export function trackedTextFiles(root = ROOT) {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\0")
    .filter((path) => path && !BINARY.test(path));
}

/** path → number of mentions, for every tracked file that has one. */
export function countTree(root = ROOT) {
  const counts = {};
  for (const path of trackedTextFiles(root)) {
    if (path === "scripts/private-names-baseline.json") continue; // file paths only
    let text;
    try {
      text = readFileSync(join(root, path), "utf8");
    } catch {
      continue; // deleted in the working tree, not yet staged
    }
    const n = findPrivateNames(text).length;
    if (n) counts[path] = n;
  }
  return counts;
}

function main(argv) {
  const [flag, arg] = argv;
  if (flag === "--message") {
    const text = readFileSync(arg, "utf8")
      .split("\n")
      .filter((line) => !line.startsWith("#"))
      .join("\n");
    const found = findPrivateNames(text);
    if (found.length) {
      console.error(
        `commit-msg: the message names a private app (line ${found.map((f) => f.line).join(", ")}). ` +
          "Call it App A, App B or App C (CONTRIBUTING → Documentation).",
      );
      process.exit(1);
    }
    return;
  }
  if (flag === "--baseline") {
    const counts = countTree();
    const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(BASELINE, `${JSON.stringify(sorted, null, 2)}\n`);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    console.log(`private-names: ${Object.keys(counts).length} files, ${total} mentions in the baseline.`);
    return;
  }
  if (flag === "--staged") {
    const staged = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=AM", "-z"], {
      cwd: ROOT,
      encoding: "utf8",
    })
      .split("\0")
      .filter((path) => path && !BINARY.test(path));
    for (const path of staged) {
      let text;
      try {
        text = readFileSync(join(ROOT, path), "utf8");
      } catch {
        continue;
      }
      const n = findPrivateNames(text).length;
      if (n) console.warn(`pre-commit: ${path} still names a private app ${n}× — App A/B/C while you are in it.`);
    }
    return;
  }
  console.error("usage: private-names.mjs --message <file> | --baseline | --staged");
  process.exit(2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
