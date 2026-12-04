/**
 * `eifi1-version-sync` (0.67): every file the release bumps carries the same version.
 *
 * keksdose, Kurvenschmiede, Staunlabor and kastlan each had a `check-version-sync.cjs`
 * that listed its files by hand and drifted from its own `.versionrc.json`. This one reads
 * the list from that file — `bumpFiles`, the very list commit-and-tag-version rewrites —
 * and each file's version with the updater the release uses for it, so the two cannot
 * disagree about what is bumped. An updater that keeps more than one copy of the version
 * (the kit's `bump-package-lock.cjs`: the top, the root package, each workspace) names
 * them all with `readVersions`, and each copy is held to the rest.
 *
 * The config is looked up as the commit check looks for it: at the git top level, in
 * whichever flavour the repo uses (.versionrc.json, .versionrc.cjs, .versionrc.js). Run
 * it in CI and before a release. Exit 0 in step, 1 out of step, 2 when it cannot read the
 * config or a file.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

/** One `bumpFiles` entry, as commit-and-tag-version takes it. */
export interface BumpFile {
  filename: string;
  type?: string;
  /** A path relative to the repo root, or (from a .versionrc.js) the module itself. */
  updater?: string | Updater;
}

/** What a commit-and-tag-version updater exports; `readVersions` is the kit's addition. */
export interface Updater {
  readVersion: (contents: string) => string;
  readVersions?: (contents: string) => Array<[label: string, version: string | undefined]>;
}

export interface VersionRow {
  file: string;
  version: string | undefined;
}

export interface VersionSyncIo {
  /** The repo root: git's top level, else the working directory. */
  root: () => string;
  exists: (path: string) => boolean;
  read: (path: string) => string;
  /** `require` a module by absolute path. */
  load: (path: string) => unknown;
  out: (line: string) => void;
  err: (line: string) => void;
}

const CONFIGS = [".versionrc.json", ".versionrc.cjs", ".versionrc.js"] as const;

/** The repo's `bumpFiles` and the file they came from; an Error says what is wrong. */
export function readBumpFiles(
  root: string,
  io: Pick<VersionSyncIo, "exists" | "read" | "load">,
): {
  source: string;
  bumpFiles: BumpFile[];
} {
  const source = CONFIGS.find((name) => io.exists(join(root, name)));
  if (!source) throw new Error(`no .versionrc.json, .versionrc.cjs or .versionrc.js in ${root}`);
  const path = join(root, source);
  const config = (source.endsWith(".json") ? JSON.parse(io.read(path)) : io.load(path)) as {
    bumpFiles?: unknown;
  };
  const bumpFiles = config?.bumpFiles;
  if (!Array.isArray(bumpFiles) || bumpFiles.length === 0) throw new Error(`${source} lists no bumpFiles`);
  return { source, bumpFiles: bumpFiles as BumpFile[] };
}

/** The version(s) one bump file carries, each named for the table. */
export function versionsOf(root: string, file: BumpFile, io: Pick<VersionSyncIo, "read" | "load">): VersionRow[] {
  const contents = io.read(resolve(root, file.filename));
  if (file.updater === undefined) {
    // commit-and-tag-version's own types: `json` (and a bare .json file), `plain-text`.
    if (file.type === "plain-text") return [{ file: file.filename, version: contents.trim() }];
    return [{ file: file.filename, version: (JSON.parse(contents) as { version?: string }).version }];
  }
  const updater = (typeof file.updater === "string" ? io.load(resolve(root, file.updater)) : file.updater) as Updater;
  if (typeof updater.readVersions === "function") {
    return updater
      .readVersions(contents)
      .map(([label, version]) => ({ file: label ? `${file.filename} ${label}` : file.filename, version }));
  }
  return [{ file: file.filename, version: updater.readVersion(contents) }];
}

/** The table both outcomes print: the version, then the file. */
export function versionTable(rows: VersionRow[]): string {
  return rows.map(({ file, version }) => `  ${(version ?? "—").padEnd(12)} ${file}`).join("\n");
}

const USAGE = "usage: eifi1-version-sync [--root <dir>]";

export function runVersionSync(argv: string[], io: VersionSyncIo = nodeIo()): number {
  let root: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root" && argv[i + 1]) root = resolve(argv[++i]!);
    else {
      io.err(`${USAGE}\n✖ unknown argument: ${arg}`);
      return 2;
    }
  }
  root ??= io.root();
  let rows: VersionRow[];
  let source: string;
  try {
    const config = readBumpFiles(root, io);
    source = config.source;
    rows = config.bumpFiles.flatMap((file) => versionsOf(root, file, io));
  } catch (error) {
    io.err(`✖ eifi1-version-sync: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  const distinct = new Set(rows.map((row) => row.version));
  const [only] = distinct;
  if (distinct.size === 1 && only) {
    io.out(`✓ version ${only} is in sync across ${source}'s bumpFiles:\n${versionTable(rows)}`);
    return 0;
  }
  io.err(`✖ version mismatch across ${source}'s bumpFiles:\n${versionTable(rows)}`);
  return 1;
}

function askTopLevel(env: NodeJS.ProcessEnv): string | null {
  try {
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      env,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return top || null;
  } catch {
    return null;
  }
}

/**
 * The git top level (0.68.2). git runs a hook with GIT_DIR exported, and a GIT_DIR without
 * GIT_WORK_TREE makes git answer the directory it is asked in — a pre-push that runs this from
 * `frontend/` read no `.versionrc` (server-kit 0.34.2's `dependency_check`, Kurvenschmiede's
 * worktree push). With GIT_DIR set and no GIT_WORK_TREE the top level is first discovered
 * with the git place variables unset, the rule the commit check follows.
 */
export function gitTopLevel(
  env: NodeJS.ProcessEnv = process.env,
  ask: (env: NodeJS.ProcessEnv) => string | null = askTopLevel,
): string | null {
  if (env.GIT_DIR && !env.GIT_WORK_TREE) {
    const discover = { ...env };
    delete discover.GIT_DIR;
    delete discover.GIT_WORK_TREE;
    delete discover.GIT_INDEX_FILE;
    const found = ask(discover);
    if (found) return found;
  }
  return ask(env);
}

/** The real process: what the bin hands runVersionSync. */
function nodeIo(): VersionSyncIo {
  const require = createRequire(import.meta.url);
  return {
    root: () => gitTopLevel() ?? process.cwd(),
    exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    load: (path) => require(path) as unknown,
    out: (line) => console.log(line),
    err: (line) => console.error(line),
  };
}
