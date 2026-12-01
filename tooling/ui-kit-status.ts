/**
 * `eifi1-ui-kit-status` (0.67): which `@eifi1/ui-kit` this app builds, and whether that
 * holds anywhere but here.
 *
 * kastlan's `ui-kit-status.cjs` and Kurvenschmiede's `ui-kit-status.sh`. A published
 * package buys pinned, reproducible versions and costs the view a submodule gave: an edit
 * in the sibling clone shows in the app once it is linked or packed, and reaches nothing
 * else until it is released and the range here is bumped. It answers:
 *
 * 1. Which version is declared, and which is installed?
 * 2. Is it a link to a working copy, or a `file:` tarball (the round's dev builds)? Both
 *    work on this machine only.
 * 3. Does the sibling clone (`../ui-kit`, or `UI_KIT_CLONE`) hold work not released yet:
 *    another version, uncommitted files, unpushed commits?
 *
 *     eifi1-ui-kit-status [--app frontend] [--clone ../ui-kit]
 *
 * Exit 1 only under CI (`CI` set) with a link or a `file:` dependency — that build would
 * not be reproducible; otherwise 0: locally it informs.
 */
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";

export const PKG = "@eifi1/ui-kit";

export interface StatusIo {
  cwd?: () => string;
  env?: Record<string, string | undefined>;
  exists?: (path: string) => boolean;
  read?: (path: string) => string;
  isLink?: (path: string) => boolean;
  realpath?: (path: string) => string;
  /** `git <args>` in `cwd`, trimmed, or null when it fails. */
  git?: (cwd: string, args: string[]) => string | null;
  log?: (line: string) => void;
  error?: (line: string) => void;
}

interface Manifest {
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const USAGE = "usage: eifi1-ui-kit-status [--app <dir>] [--clone <dir>]";

function git(cwd: string, args: string[]): string | null {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

const count = (text: string | null) => (text ? text.split("\n").filter(Boolean).length : 0);

/** `eifi1-ui-kit-status [--app dir] [--clone dir]` → its exit code. */
export function runUiKitStatus(argv: readonly string[], io: StatusIo = {}): 0 | 1 | 2 {
  const {
    cwd = () => process.cwd(),
    env = process.env,
    exists = existsSync,
    read = (path) => readFileSync(path, "utf8"),
    isLink = (path) => lstatSync(path).isSymbolicLink(),
    realpath = realpathSync,
    git: runGit = git,
    log = (line) => console.log(line),
    error = (line) => console.error(line),
  } = io;
  let appArg: string | undefined;
  let cloneArg: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = argv[i + 1];
    if ((arg === "--app" || arg === "--clone") && value && !value.startsWith("--")) {
      if (arg === "--app") appArg = value;
      else cloneArg = value;
      i++;
    } else {
      error(`eifi1-ui-kit-status: unknown argument: ${arg}`);
      error(USAGE);
      return 2;
    }
  }

  const root = cwd();
  const manifest = (dir: string): Manifest | null => {
    const file = join(dir, "package.json");
    if (!exists(file)) return null;
    try {
      return JSON.parse(read(file)) as Manifest;
    } catch {
      return null;
    }
  };
  const declaredIn = (dir: string) => {
    const m = manifest(dir);
    return m?.dependencies?.[PKG] ?? m?.devDependencies?.[PKG];
  };
  // The app: the one named, else the frontend workspace, else the repo root.
  const appDir = resolve(root, appArg ?? (declaredIn(resolve(root, "frontend")) ? "frontend" : "."));
  const declared = declaredIn(appDir);
  if (!declared) {
    log(`${PKG} is not a dependency of ${appDir}. Nothing to check.`);
    return 0;
  }
  // Installed beside the app, or hoisted to the root by npm workspaces.
  const installed = [join(appDir, "node_modules", PKG), join(root, "node_modules", PKG)].find((dir) => exists(dir));
  if (!installed) {
    log(`${PKG}  declared ${declared}  — not installed; run npm install.`);
    return 0;
  }
  const installedVersion = manifest(installed)?.version ?? "unknown";
  const linked = isLink(installed);
  const tarball = declared.startsWith("file:");
  log(`${PKG}  declared ${declared}  installed ${installedVersion}`);
  if (linked) {
    log(`  LINKED to ${realpath(installed)}: this copy exists on this machine only. CI and the`);
    log("  deploy image install the published version; nothing here reaches them until it is");
    log("  released and the range is bumped.");
  }
  if (tarball) {
    log("  A LOCAL BUILD (file:): on this machine only, for a local branch. Put the published");
    log("  range back before the branch is pushed.");
  }

  const clone = resolve(root, cloneArg ?? env.UI_KIT_CLONE ?? "../ui-kit");
  if (exists(join(clone, ".git"))) {
    const cloneVersion = manifest(clone)?.version;
    const dirty = count(runGit(clone, ["status", "--porcelain"]));
    const unpushed = count(runGit(clone, ["log", "--oneline", "@{upstream}..HEAD"]));
    const branch = runGit(clone, ["rev-parse", "--abbrev-ref", "HEAD"]) ?? "?";
    const notes: string[] = [];
    if (cloneVersion && cloneVersion !== installedVersion) {
      notes.push(`the clone is at ${cloneVersion}, this app has ${installedVersion}`);
    }
    if (dirty) notes.push(`${dirty} uncommitted file(s): in no release, so in no app`);
    if (unpushed) notes.push(`${unpushed} unpushed commit(s) on ${branch}: the release runs on a pushed tag`);
    if (notes.length) {
      log(`  ${clone} has work in flight:`);
      for (const note of notes) log(`    · ${note}`);
    } else {
      log(`  ${clone} is clean and matches.`);
    }
  }

  if ((linked || tarball) && env.CI) {
    error(`✖ ${PKG} is ${linked ? "linked" : "a local build"}, not the published package: a CI build must not use it.`);
    return 1;
  }
  return 0;
}
