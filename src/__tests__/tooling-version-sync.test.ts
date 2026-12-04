// @vitest-environment node
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

import { gitTopLevel, readBumpFiles, runVersionSync, versionsOf, type VersionSyncIo } from "../../tooling/version-sync";

/**
 * `eifi1-version-sync` and the kit's version updaters (0.67, Marcel 2026-12-01: the repo
 * tooling as kit bins). The apps' `check-version-sync.cjs` listed their files by hand; this
 * reads `.versionrc`'s `bumpFiles` and each file with the updater the release uses.
 */

const require = createRequire(import.meta.url);
const TOOLING = resolve(import.meta.dirname, "../../tooling");
const initUpdater = require(join(TOOLING, "bump-init.cjs"));
const pyprojectUpdater = require(join(TOOLING, "bump-pyproject.cjs"));
const uvlockUpdater = require(join(TOOLING, "bump-uvlock.cjs"));
const lockUpdater = require(join(TOOLING, "bump-package-lock.cjs"));

const UV_LOCK = (project: string) => `version = 1
revision = 3
requires-python = ">=3.12"

[[package]]
name = "alembic"
version = "1.17.0"
source = { registry = "https://pypi.org/simple" }

[[package]]
name = "staunlabor"
version = "${project}"
source = { virtual = "." }
dependencies = [
    { name = "alembic" },
]
`;

const PACKAGE_LOCK = (top: string, root: string, frontend: string) =>
  JSON.stringify(
    {
      name: "staunlabor",
      version: top,
      lockfileVersion: 3,
      packages: {
        "": { name: "staunlabor", version: root, workspaces: ["frontend"] },
        frontend: { name: "staunlabor-frontend", version: frontend },
        "node_modules/@eifi1/ui-kit": { version: "0.66.4" },
      },
    },
    null,
    2,
  ) + "\n";

describe("the version updaters, as commit-and-tag-version calls them", () => {
  it("__init__.py and pyproject.toml: read and write their one line", () => {
    const init = '"""App."""\n\n__version__ = "0.1.18"\n';
    expect(initUpdater.readVersion(init)).toBe("0.1.18");
    expect(initUpdater.writeVersion(init, "0.2.0")).toBe('"""App."""\n\n__version__ = "0.2.0"\n');
    expect(() => initUpdater.readVersion("x = 1\n")).toThrow("__version__ not found");

    const pyproject = '[project]\nname = "staunlabor"\nversion = "0.1.18"\n\n[tool.ruff]\ntarget-version = "py312"\n';
    expect(pyprojectUpdater.readVersion(pyproject)).toBe("0.1.18");
    expect(pyprojectUpdater.writeVersion(pyproject, "0.2.0")).toContain('version = "0.2.0"\n');
    expect(pyprojectUpdater.writeVersion(pyproject, "0.2.0")).toContain('target-version = "py312"');
    expect(() => pyprojectUpdater.readVersion("[project]\n")).toThrow("version line not found");
  });

  it("uv.lock: the project's own block, found by its source, whatever the app is called", () => {
    const lock = UV_LOCK("0.1.18");
    expect(uvlockUpdater.readVersion(lock)).toBe("0.1.18");
    const bumped = uvlockUpdater.writeVersion(lock, "0.2.0");
    expect(uvlockUpdater.readVersion(bumped)).toBe("0.2.0");
    // The lockfile FORMAT version and every dependency stay as they were.
    expect(bumped.startsWith("version = 1\n")).toBe(true);
    expect(bumped).toContain('name = "alembic"\nversion = "1.17.0"');
    const packaged = lock.replace('{ virtual = "." }', '{ editable = "." }').replaceAll("staunlabor", "keksdose");
    expect(uvlockUpdater.readVersion(packaged)).toBe("0.1.18");
    const noProject = lock.replace('source = { virtual = "." }', 'source = { registry = "x" }');
    expect(() => uvlockUpdater.readVersion(noProject)).toThrow("no [[package]] block");
    expect(() => uvlockUpdater.writeVersion(noProject, "0.2.0")).toThrow("no [[package]] block");
  });

  it("package-lock.json: the top, the root package and each workspace, nothing else", () => {
    const lock = PACKAGE_LOCK("0.1.18", "0.1.18", "0.1.18");
    expect(lockUpdater.readVersion(lock)).toBe("0.1.18");
    const bumped = JSON.parse(lockUpdater.writeVersion(lock, "0.2.0"));
    expect([bumped.version, bumped.packages[""].version, bumped.packages.frontend.version]).toEqual([
      "0.2.0",
      "0.2.0",
      "0.2.0",
    ]);
    expect(bumped.packages["node_modules/@eifi1/ui-kit"].version).toBe("0.66.4");
    expect(lockUpdater.writeVersion(lock, "0.2.0").endsWith("}\n")).toBe(true);
    expect(lockUpdater.readVersions(PACKAGE_LOCK("1", "2", "3"))).toEqual([
      ["", "1"],
      ['packages[""]', "2"],
      ["packages[frontend]", "3"],
    ]);
    // No workspaces (kastlan's two separate projects): the top and the root package.
    const plain = JSON.stringify({ version: "1", packages: { "": { version: "1" } } });
    expect(lockUpdater.readVersions(plain)).toEqual([
      ["", "1"],
      ['packages[""]', "1"],
    ]);
  });
});

let repo: string | null = null;
afterEach(() => {
  if (repo) rmSync(repo, { recursive: true, force: true });
  repo = null;
});

/** A Staunlabor-shaped repo whose .versionrc.json names the kit's updaters by path. */
function staunlabor(versions: Partial<Record<"pyproject" | "init" | "uvlock" | "lockFrontend", string>> = {}) {
  repo = mkdtempSync(join(tmpdir(), "version-sync-"));
  const at = (path: string, text: string) => {
    mkdirSync(join(repo!, path, ".."), { recursive: true });
    writeFileSync(join(repo!, path), text);
  };
  const v = { pyproject: "0.1.18", init: "0.1.18", uvlock: "0.1.18", lockFrontend: "0.1.18", ...versions };
  at("package.json", JSON.stringify({ name: "staunlabor", version: "0.1.18" }));
  at("frontend/package.json", JSON.stringify({ name: "staunlabor-frontend", version: "0.1.18" }));
  at("backend/pyproject.toml", `[project]\nname = "staunlabor"\nversion = "${v.pyproject}"\n`);
  at("backend/staunlabor/__init__.py", `__version__ = "${v.init}"\n`);
  at("backend/uv.lock", UV_LOCK(v.uvlock));
  at("package-lock.json", PACKAGE_LOCK("0.1.18", "0.1.18", v.lockFrontend));
  at(
    ".versionrc.json",
    JSON.stringify({
      bumpFiles: [
        { filename: "package.json", type: "json" },
        { filename: "frontend/package.json", type: "json" },
        { filename: "backend/pyproject.toml", updater: join(TOOLING, "bump-pyproject.cjs") },
        { filename: "backend/staunlabor/__init__.py", updater: join(TOOLING, "bump-init.cjs") },
        { filename: "backend/uv.lock", updater: join(TOOLING, "bump-uvlock.cjs") },
        { filename: "package-lock.json", updater: join(TOOLING, "bump-package-lock.cjs") },
      ],
    }),
  );
  return repo;
}

function captured(root: string, extra: Partial<VersionSyncIo> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const io: VersionSyncIo = {
    root: () => root,
    exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    load: (path) => require(path),
    out: (line) => out.push(line),
    err: (line) => err.push(line),
    ...extra,
  };
  return { io, out, err };
}

describe("eifi1-version-sync", () => {
  it("passes when every bump file, and every copy in the lock, says one version", () => {
    const { io, out, err } = captured(staunlabor());
    expect(runVersionSync([], io)).toBe(0);
    expect(err).toEqual([]);
    expect(out.join("\n")).toContain("✓ version 0.1.18 is in sync across .versionrc.json's bumpFiles");
    expect(out.join("\n").split("\n").slice(1)).toEqual([
      "  0.1.18       package.json",
      "  0.1.18       frontend/package.json",
      "  0.1.18       backend/pyproject.toml",
      "  0.1.18       backend/staunlabor/__init__.py",
      "  0.1.18       backend/uv.lock",
      "  0.1.18       package-lock.json",
      '  0.1.18       package-lock.json packages[""]',
      "  0.1.18       package-lock.json packages[frontend]",
    ]);
  });

  it("fails on one file out of step — the uv.lock a release left behind, a workspace's lock copy", () => {
    for (const drift of [{ uvlock: "0.1.17" }, { lockFrontend: "0.1.17" }, { init: "0.1.19" }]) {
      const { io, err } = captured(staunlabor(drift));
      expect(runVersionSync([], io)).toBe(1);
      expect(err.join("\n")).toMatch(/✖ version mismatch across \.versionrc\.json's bumpFiles/);
      expect(err.join("\n")).toMatch(/0\.1\.1[79] /);
      rmSync(repo!, { recursive: true, force: true });
    }
  });

  it("takes --root, a .versionrc.cjs or .js with updater modules, and plain-text files", () => {
    const root = mkdtempSync(join(tmpdir(), "version-sync-"));
    repo = root;
    writeFileSync(join(root, "VERSION"), "2.0.0\n");
    writeFileSync(join(root, "package.json"), JSON.stringify({ version: "2.0.0" }));
    writeFileSync(join(root, "app.txt"), "v=2.0.0");
    writeFileSync(
      join(root, ".versionrc.cjs"),
      `module.exports = { bumpFiles: [
        { filename: "VERSION", type: "plain-text" },
        { filename: "package.json" },
        { filename: "app.txt", updater: { readVersion: (c) => c.slice(2), writeVersion: (c, v) => "v=" + v } },
      ] };`,
    );
    const { io, out } = captured("/nowhere");
    expect(runVersionSync(["--root", root], io)).toBe(0);
    expect(out[0]).toContain("in sync across .versionrc.cjs's bumpFiles");
  });

  it("says what it cannot read, with exit 2: no config, no bumpFiles, a missing file, a bad flag", () => {
    const root = mkdtempSync(join(tmpdir(), "version-sync-"));
    repo = root;
    let run = captured(root);
    expect(runVersionSync([], run.io)).toBe(2);
    expect(run.err[0]).toMatch(/no \.versionrc\.json, \.versionrc\.cjs or \.versionrc\.js/);

    writeFileSync(join(root, ".versionrc.json"), JSON.stringify({ types: [] }));
    run = captured(root);
    expect(runVersionSync([], run.io)).toBe(2);
    expect(run.err[0]).toMatch(/lists no bumpFiles/);

    writeFileSync(join(root, ".versionrc.json"), JSON.stringify({ bumpFiles: [{ filename: "gone.json" }] }));
    run = captured(root);
    expect(runVersionSync([], run.io)).toBe(2);
    expect(run.err[0]).toMatch(/gone\.json/);

    run = captured(root);
    expect(runVersionSync(["--bogus"], run.io)).toBe(2);
    expect(run.err[0]).toMatch(/usage: eifi1-version-sync/);
  });

  it("names nothing it was not given: readBumpFiles and versionsOf on their own", () => {
    const root = staunlabor();
    const { io } = captured(root);
    const { source, bumpFiles } = readBumpFiles(root, io);
    expect(source).toBe(".versionrc.json");
    expect(bumpFiles).toHaveLength(6);
    expect(versionsOf(root, bumpFiles[4]!, io)).toEqual([{ file: "backend/uv.lock", version: "0.1.18" }]);
  });
});

describe("the top level from a hook (0.68.2)", () => {
  it("a GIT_DIR without GIT_WORK_TREE is discovered with the git place variables unset", () => {
    const asked: NodeJS.ProcessEnv[] = [];
    const ask = (env: NodeJS.ProcessEnv) => (asked.push(env), env.GIT_DIR ? "/repo/frontend" : "/repo");
    expect(gitTopLevel({ GIT_DIR: "/repo/.git/worktrees/x", GIT_INDEX_FILE: "i", HOME: "/h" }, ask)).toBe("/repo");
    expect(asked).toEqual([{ HOME: "/h" }]);
  });

  it("a set GIT_WORK_TREE, or no GIT_DIR, asks git as it is; a failed discovery falls back", () => {
    const seen: Array<string | undefined> = [];
    const ask = (env: NodeJS.ProcessEnv) => (seen.push(env.GIT_DIR), "/t");
    gitTopLevel({ GIT_DIR: "/r/.git", GIT_WORK_TREE: "/r" }, ask);
    gitTopLevel({}, ask);
    expect(seen).toEqual(["/r/.git", undefined]);
    const failing = (env: NodeJS.ProcessEnv) => (env.GIT_DIR ? "/plain" : null);
    expect(gitTopLevel({ GIT_DIR: ".git" }, failing)).toBe("/plain");
  });

  it("finds a real worktree's top from its subdirectory under the hook's GIT_DIR", () => {
    const base = mkdtempSync(join(tmpdir(), "version-sync-git-"));
    try {
      const git = (cwd: string, ...args: string[]) =>
        execFileSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_DIR: undefined } }).trim();
      const main = join(base, "main");
      mkdirSync(join(main, "frontend"), { recursive: true });
      git(base, "init", "-q", "-b", "main", main);
      writeFileSync(join(main, "frontend", "package.json"), "{}");
      git(main, "add", "-A");
      git(main, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "init");
      const tree = join(base, "wt");
      git(main, "worktree", "add", "-q", tree, "-b", "feature");
      const env: NodeJS.ProcessEnv = { ...process.env, GIT_DIR: git(tree, "rev-parse", "--absolute-git-dir") };
      delete env.GIT_WORK_TREE;
      const frontend = join(tree, "frontend");
      const ask = (e: NodeJS.ProcessEnv) => {
        try {
          return execFileSync("git", ["rev-parse", "--show-toplevel"], {
            cwd: frontend,
            env: e,
            encoding: "utf8",
          }).trim();
        } catch {
          return null;
        }
      };
      expect(realpathSync(ask(env) ?? "")).toBe(realpathSync(frontend)); // the bug, as git answers it
      expect(realpathSync(gitTopLevel(env, ask) ?? "")).toBe(realpathSync(tree));
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
});
