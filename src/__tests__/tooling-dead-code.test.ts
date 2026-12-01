// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  compareWithBaseline,
  parseDeadCodeArgs,
  runDeadCodeCli,
  TS_PRUNE,
  tsPruneEntries,
  vultureEntries,
  type CommandResult,
  type DeadCodeIo,
} from "../../tooling/dead-code";

/**
 * `eifi1-dead-code` (0.67): Staunlabor's `baseline.cjs` with its two checks, which
 * Kurvenschmiede had with the rule written out twice. New entries and gone ones both fail;
 * "#" lines are reasons; `--update` keeps them.
 */

const TS_PRUNE_OUT = [
  "src/shared/lib/format.ts:12 - formatSig",
  "src/features/a/page.tsx:3 - helper (used in module)",
  "src/shared/types/index.ts:1 - Team",
  "src/app/router.tsx:40 - routes",
  "",
].join("\n");

const VULTURE_OUT = [
  "staunlabor/domain/x.py:12: unused method 'y' (60% confidence)",
  "staunlabor/settings.py:30: unused variable 'database_url' (60% confidence)",
  "staunlabor/models.py:8: unused attribute 'created_at' (60% confidence)",
  "staunlabor/domain/z.py:4: unused variable 'tmp' (100% confidence)",
  "",
].join("\n");

/** A run over an in-memory file system and a scripted tool. */
function harness(files: Record<string, string>, result: CommandResult) {
  const calls: Array<{ command: string; args: string[]; cwd: string }> = [];
  const logs: string[] = [];
  const errors: string[] = [];
  const io: DeadCodeIo = {
    run: (command, args, cwd) => {
      calls.push({ command, args, cwd });
      return result;
    },
    exists: (path) => path in files,
    read: (path) => files[path]!,
    write: (path, text) => {
      files[path] = text;
    },
    log: (line) => logs.push(line),
    error: (line) => errors.push(line),
    cwd: () => "/repo",
  };
  return { io, calls, logs, errors, files };
}

const ok = (stdout: string, status = 0): CommandResult => ({ status, stdout, stderr: "" });

describe("eifi1-dead-code: reading the tools", () => {
  it("ts-prune: no line numbers, nothing a module uses itself, nothing skipped", () => {
    expect([...tsPruneEntries(TS_PRUNE_OUT, ["src/shared/types/index.ts"])]).toEqual([
      "src/shared/lib/format.ts - formatSig",
      "src/app/router.tsx - routes",
    ]);
  });

  it("vulture: no line numbers or confidence; field noise dropped at 60 and only at 60", () => {
    expect([...vultureEntries(VULTURE_OUT)]).toEqual([
      "staunlabor/domain/x.py: unused method 'y'",
      "staunlabor/domain/z.py: unused variable 'tmp'",
    ]);
    expect(() => vultureEntries("something else\n")).toThrow("cannot read: something else");
  });

  it("the baseline: reasons apart, added and gone sorted", () => {
    const diff = compareWithBaseline("# kept for the CLI\nb\nc\n\n", new Set(["a", "b"]));
    expect(diff).toEqual({ added: ["a"], gone: ["c"], reasons: ["# kept for the CLI"], size: 2 });
    expect(compareWithBaseline(null, new Set(["a"])).added).toEqual(["a"]);
  });

  it("parses each tool's options, with Staunlabor's layout as the defaults", () => {
    expect(parseDeadCodeArgs(["ts-prune"])).toEqual({
      tool: "ts-prune",
      dir: "frontend",
      baseline: ".ts-prune-baseline",
      project: "tsconfig.prune.json",
      skip: [],
      update: false,
    });
    expect(parseDeadCodeArgs(["vulture", "--dir", "api", "--baseline", "dead.txt", "--update"])).toMatchObject({
      tool: "vulture",
      dir: "api",
      baseline: "dead.txt",
      update: true,
    });
    expect(parseDeadCodeArgs(["ts-prune", "--skip", "a.ts", "--skip", "b.ts"]).skip).toEqual(["a.ts", "b.ts"]);
    expect(() => parseDeadCodeArgs([])).toThrow("name the tool");
    expect(() => parseDeadCodeArgs(["vulture", "--skip", "a.py"])).toThrow("unknown argument for vulture: --skip");
    expect(() => parseDeadCodeArgs(["ts-prune", "--dir"])).toThrow("--dir needs a value");
    expect(() => parseDeadCodeArgs(["ts-prune", "--dir", "--update"])).toThrow("--dir needs a value");
  });
});

describe("eifi1-dead-code: the check", () => {
  it("passes when the report is the baseline, running the pinned ts-prune in the frontend", () => {
    const run = harness(
      {
        "/repo/frontend/.ts-prune-baseline":
          "# why\nsrc/app/router.tsx - routes\nsrc/shared/lib/format.ts - formatSig\n",
      },
      ok(TS_PRUNE_OUT),
    );
    expect(runDeadCodeCli(["ts-prune", "--skip", "src/shared/types/index.ts"], run.io)).toBe(0);
    expect(run.calls).toEqual([
      { command: "npx", args: ["--yes", TS_PRUNE, "-p", "tsconfig.prune.json"], cwd: "/repo/frontend" },
    ]);
    expect(run.logs).toEqual(["ts-prune: no new unused exports (2 baselined)"]);
    expect(run.errors).toEqual([]);
  });

  it("fails on a new entry and on a gone one, naming the baseline to edit", () => {
    const run = harness(
      { "/repo/backend/.vulture-baseline": "staunlabor/old.py: unused function 'f'\n" },
      ok(VULTURE_OUT, 3),
    );
    expect(runDeadCodeCli(["vulture"], run.io)).toBe(1);
    expect(run.calls[0]).toEqual({ command: "uv", args: ["run", "vulture"], cwd: "/repo/backend" });
    expect(run.errors).toEqual([
      "✖ 2 new unused name(s) — use or delete them:",
      "  staunlabor/domain/x.py: unused method 'y'",
      "  staunlabor/domain/z.py: unused variable 'tmp'",
      "✖ 1 baseline entr(y/ies) no longer reported — delete them from backend/.vulture-baseline:",
      "  staunlabor/old.py: unused function 'f'",
    ]);
  });

  it("--update rewrites the baseline sorted, keeping the reasons", () => {
    const run = harness({ "/repo/backend/.vulture-baseline": "# a reason\nstale\n" }, ok(VULTURE_OUT, 3));
    expect(runDeadCodeCli(["vulture", "--update"], run.io)).toBe(0);
    expect(run.files["/repo/backend/.vulture-baseline"]).toBe(
      "# a reason\nstaunlabor/domain/x.py: unused method 'y'\nstaunlabor/domain/z.py: unused variable 'tmp'\n",
    );
    expect(run.logs).toEqual(["backend/.vulture-baseline rewritten: 2 entries"]);
  });

  it("a tool that fails is exit 2, not a pass: ts-prune non-zero, vulture's 1 or 2", () => {
    for (const [argv, status] of [
      [["ts-prune"], 1],
      [["vulture"], 2],
    ] as const) {
      const run = harness({}, ok("", status));
      expect(runDeadCodeCli(argv, run.io)).toBe(2);
      expect(run.errors[0]).toMatch(/exited/);
    }
    const run = harness({}, ok("garbage\n", 3));
    expect(runDeadCodeCli(["vulture"], run.io)).toBe(2);
    expect(run.errors[0]).toMatch(/cannot read: garbage/);
  });

  it("a wrong call prints the usage with exit 2", () => {
    const run = harness({}, ok(""));
    expect(runDeadCodeCli(["eslint"], run.io)).toBe(2);
    expect(run.errors[1]).toMatch(/^usage: eifi1-dead-code ts-prune/);
    expect(run.calls).toEqual([]);
  });
});
