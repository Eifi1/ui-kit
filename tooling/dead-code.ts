/**
 * `eifi1-dead-code` (0.67): dead code against a baseline — ts-prune for a frontend,
 * vulture for a Python backend.
 *
 * Staunlabor's `baseline.cjs`, `check-ts-prune.cjs` and `check-vulture.cjs`, which
 * Kurvenschmiede has with the rule written out twice. What the tool reports now is held to
 * a file of what it reported when the check became blocking, one entry a line, without
 * line numbers, so an edit above a name is not a change. Lines starting with "#" are the
 * reasons a developer wrote down: neither entries nor dropped by `--update`. It fails when
 *
 * - an entry appears that is not in the baseline (use it or delete it), or
 * - a baseline entry is no longer reported (delete the line: the baseline only shrinks).
 *
 * `--update` rewrites the baseline, after a deliberate review, never to make it pass.
 *
 *     eifi1-dead-code ts-prune [--dir frontend] [--project tsconfig.prune.json]
 *                              [--baseline .ts-prune-baseline] [--skip <file>]… [--update]
 *     eifi1-dead-code vulture  [--dir backend] [--baseline .vulture-baseline] [--update]
 *
 * ts-prune runs as `npx --yes ts-prune@0.10.3 -p <project>` in `--dir`; it checks nothing
 * on a solution tsconfig (`"files": []`), so `--project` names one that lists `src` (less
 * the tests: over them a test counts as a user). `--skip` leaves a file out of both sides —
 * Staunlabor's `export type *` barrel, which ts-prune cannot follow and reports
 * inconsistently. vulture runs as `uv run vulture` in `--dir`, with its settings in
 * `[tool.vulture]`; at 60 % confidence `unused variable` and `unused attribute` are dropped
 * (every pydantic and dataclass field scores 60 there), and only at 60.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export const TS_PRUNE = "ts-prune@0.10.3";

export interface CommandResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export interface DeadCodeIo {
  /** Runs `command args` in `cwd`; stderr goes to the terminal. */
  run?: (command: string, args: string[], cwd: string) => CommandResult;
  exists?: (path: string) => boolean;
  read?: (path: string) => string;
  write?: (path: string, text: string) => void;
  log?: (line: string) => void;
  error?: (line: string) => void;
  cwd?: () => string;
}

export interface DeadCodeOptions {
  tool: "ts-prune" | "vulture";
  dir: string;
  baseline: string;
  project: string;
  skip: string[];
  update: boolean;
}

const USAGE = [
  "usage: eifi1-dead-code ts-prune [--dir frontend] [--project tsconfig.prune.json] [--baseline .ts-prune-baseline] [--skip <file>]… [--update]",
  "       eifi1-dead-code vulture  [--dir backend] [--baseline .vulture-baseline] [--update]",
].join("\n");

export function parseDeadCodeArgs(argv: readonly string[]): DeadCodeOptions {
  const [tool, ...rest] = argv;
  if (tool !== "ts-prune" && tool !== "vulture")
    throw new Error(`name the tool: ts-prune or vulture (got ${tool ?? "nothing"})`);
  const options: DeadCodeOptions = {
    tool,
    dir: tool === "ts-prune" ? "frontend" : "backend",
    baseline: tool === "ts-prune" ? ".ts-prune-baseline" : ".vulture-baseline",
    project: "tsconfig.prune.json",
    skip: [],
    update: false,
  };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!;
    if (arg === "--update") {
      options.update = true;
      continue;
    }
    const value = rest[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`${arg} needs a value`);
    i++;
    if (arg === "--dir") options.dir = value;
    else if (arg === "--baseline") options.baseline = value;
    else if (arg === "--project" && tool === "ts-prune") options.project = value;
    else if (arg === "--skip" && tool === "ts-prune") options.skip.push(value);
    else throw new Error(`unknown argument for ${tool}: ${arg}`);
  }
  return options;
}

/** ts-prune's report as entries: "src/x.ts:12 - name" → "src/x.ts - name", less what a
 *  module uses itself and the skipped files. */
export function tsPruneEntries(raw: string, skip: readonly string[] = []): Set<string> {
  return new Set(
    raw
      .split("\n")
      .filter((line) => line.trim() && !line.includes("(used in module)"))
      .filter((line) => !skip.some((file) => line.startsWith(`${file}:`)))
      .map((line) => line.replace(/:\d+ - /, " - ").trim()),
  );
}

// "staunlabor/x.py:12: unused method 'y' (60% confidence)"
const VULTURE_LINE = /^(.+?):\d+: (.+) \((\d+)% confidence\)$/;
const FIELD_NOISE = /^unused (variable|attribute) /;

/** vulture's report as entries ("path: message"), less the field noise at 60 %. */
export function vultureEntries(raw: string): Set<string> {
  return new Set(
    raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = VULTURE_LINE.exec(line);
        if (!match) throw new Error(`vulture printed a line this check cannot read: ${line}`);
        return { entry: `${match[1]}: ${match[2]}`, message: match[2]!, confidence: Number(match[3]) };
      })
      .filter(({ message, confidence }) => !(confidence === 60 && FIELD_NOISE.test(message)))
      .map(({ entry }) => entry),
  );
}

export interface BaselineDiff {
  /** Reported now, not in the baseline. */
  added: string[];
  /** In the baseline, no longer reported. */
  gone: string[];
  /** The "#" lines, kept by `--update`. */
  reasons: string[];
  size: number;
}

/** The report against the baseline file's text (null: no file yet). */
export function compareWithBaseline(text: string | null, current: ReadonlySet<string>): BaselineDiff {
  const lines = (text ?? "").split("\n").map((line) => line.trim());
  const reasons = lines.filter((line) => line.startsWith("#"));
  const baseline = new Set(lines.filter((line) => line && !line.startsWith("#")));
  return {
    added: [...current].filter((entry) => !baseline.has(entry)).sort(),
    gone: [...baseline].filter((entry) => !current.has(entry)).sort(),
    reasons,
    size: baseline.size,
  };
}

function command(name: string, args: string[], cwd: string): CommandResult {
  const r = spawnSync(name, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "inherit"],
    shell: process.platform === "win32",
  });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** `eifi1-dead-code <tool> [options]` → its exit code: 0 clean, 1 a difference, 2 usage or a
 *  tool that failed. */
export function runDeadCodeCli(argv: readonly string[], io: DeadCodeIo = {}): 0 | 1 | 2 {
  const {
    run = command,
    exists = existsSync,
    read = (path) => readFileSync(path, "utf8"),
    write = (path, text) => writeFileSync(path, text),
    log = (line) => console.log(line),
    error = (line) => console.error(line),
    cwd = () => process.cwd(),
  } = io;
  let options: DeadCodeOptions;
  try {
    options = parseDeadCodeArgs(argv);
  } catch (e) {
    error(`eifi1-dead-code: ${(e as Error).message}`);
    error(USAGE);
    return 2;
  }
  const dir = resolve(cwd(), options.dir);
  const baselineFile = join(dir, options.baseline);
  let current: Set<string>;
  try {
    if (options.tool === "ts-prune") {
      const r = run("npx", ["--yes", TS_PRUNE, "-p", options.project], dir);
      if (r.status !== 0) throw new Error(`${TS_PRUNE} exited ${r.status}`);
      current = tsPruneEntries(r.stdout, options.skip);
    } else {
      // vulture exits 3 when it found something, the normal case: the baseline decides.
      // Anything else non-zero (1 invalid input, 2 invalid arguments) is the tool failing.
      const r = run("uv", ["run", "vulture"], dir);
      if (r.status !== 0 && r.status !== 3) throw new Error(`vulture exited ${r.status}`);
      current = vultureEntries(r.stdout);
    }
  } catch (e) {
    error(`✖ eifi1-dead-code: ${(e as Error).message}`);
    return 2;
  }

  const diff = compareWithBaseline(exists(baselineFile) ? read(baselineFile) : null, current);
  const noun = options.tool === "ts-prune" ? "unused export" : "unused name";
  const shown = relative(cwd(), baselineFile);
  if (options.update) {
    write(baselineFile, [...diff.reasons, ...[...current].sort()].join("\n") + "\n");
    log(`${shown} rewritten: ${current.size} entries`);
    return 0;
  }
  if (diff.added.length) {
    error(`✖ ${diff.added.length} new ${noun}(s) — use or delete them:`);
    for (const entry of diff.added) error(`  ${entry}`);
  }
  if (diff.gone.length) {
    error(`✖ ${diff.gone.length} baseline entr(y/ies) no longer reported — delete them from ${shown}:`);
    for (const entry of diff.gone) error(`  ${entry}`);
  }
  if (diff.added.length || diff.gone.length) return 1;
  log(`${options.tool}: no new ${noun}s (${diff.size} baselined)`);
  return 0;
}
