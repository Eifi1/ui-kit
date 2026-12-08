/**
 * @vitest-environment node
 *
 * The local gates: `npm run check` (scripts/check.mjs), the pre-push hook that runs it
 * (.husky/pre-push) and the pre-commit hook that runs check:i18n (.husky/pre-commit). Node,
 * not jsdom: this spawns git and a shell.
 */
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import {
  GROUPS,
  I18N_TESTS,
  RELEASE_TESTS,
  isKeepGoing,
  isParallel,
  runGroups,
  testWorkers,
  writeStamp,
} from "../../scripts/check.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const scripts = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> })
  .scripts;

/**
 * TST-1 (refactor audit 2026-10): side by side was the default, and the only mode that
 * failed — 30 minutes, an OOM kill, 25 timeouts on the 0.33.1 push — while serial passed
 * three times that day. Serial is the default now, and it stops at the first failure.
 */
describe("npm run check (TST-1)", () => {
  it("runs serially unless CHECK_PARALLEL asks otherwise; CHECK_SERIAL is still accepted", () => {
    expect(isParallel({})).toBe(false);
    expect(isParallel({ CHECK_SERIAL: "1" })).toBe(false);
    expect(isParallel({ CHECK_PARALLEL: "0" })).toBe(false);
    expect(isParallel({ CHECK_PARALLEL: "1" })).toBe(true);
  });

  it("runs the quickest to fail first, and every group is a package.json script CI runs too", () => {
    expect(GROUPS).toEqual(["check:static", "check:build", "check:test"]);
    for (const group of GROUPS) expect(scripts[group], group).toBeDefined();
  });

  it("stops at the first failing group and names the ones it did not run", async () => {
    const ran: string[] = [];
    const outcome = await runGroups(
      GROUPS,
      async (group) => {
        ran.push(group);
        return group !== "check:build";
      },
      { parallel: false },
    );
    expect(ran).toEqual(["check:static", "check:build"]);
    expect(outcome.results).toEqual([
      { group: "check:static", ok: true },
      { group: "check:build", ok: false },
    ]);
    expect(outcome.skipped).toEqual(["check:test"]);
  });

  it("runs every group when they all pass, and all of them side by side when parallel", async () => {
    const all = await runGroups(GROUPS, async () => true, { parallel: false });
    expect(all.results.map((r) => r.ok)).toEqual([true, true, true]);
    const ran: string[] = [];
    const parallel = await runGroups(
      GROUPS,
      async (group) => {
        ran.push(group);
        return true;
      },
      { parallel: true },
    );
    expect(ran).toEqual(GROUPS);
    expect(parallel.results.map((r) => r.ok)).toEqual([true, true, true]);
    expect(parallel.stopped).toEqual([]);
  });

  /**
   * I18N-1 (refactor audit 2026-12-08): side by side waited for all three groups, so a
   * check:static failure after a minute was reported after check:test's six and a half.
   * The fakes here settle only when told to stop, as a killed group's npm does.
   */
  function pendingGroups(failing: string) {
    const told: string[] = [];
    const settle = new Map<string, (ok: boolean) => void>();
    const run = (group: string) =>
      group === failing ? Promise.resolve(false) : new Promise<boolean>((done) => settle.set(group, done));
    const stop = (group: string) => {
      told.push(group);
      settle.get(group)?.(false);
    };
    return { told, settle, run, stop };
  }

  it("side by side, stops the groups still running at the first failure and reports them as stopped", async () => {
    const { told, run, stop } = pendingGroups("check:static");
    const outcome = await runGroups(GROUPS, run, { parallel: true, stop });
    expect(told).toEqual(["check:build", "check:test"]);
    expect(outcome.results).toEqual([{ group: "check:static", ok: false }]);
    expect(outcome.stopped).toEqual(["check:build", "check:test"]);
    expect(outcome.skipped).toEqual([]);
  });

  it("side by side, stops only what is still running: a group that passed stays passed", async () => {
    const { told, settle, run, stop } = pendingGroups("never");
    const outcome = runGroups(GROUPS, run, { parallel: true, stop });
    settle.get("check:static")!(true);
    await new Promise((done) => setTimeout(done, 0));
    settle.get("check:build")!(false);
    const { results, stopped } = await outcome;
    expect(told).toEqual(["check:test"]);
    expect(results).toEqual([
      { group: "check:static", ok: true },
      { group: "check:build", ok: false },
    ]);
    expect(stopped).toEqual(["check:test"]);
  });

  it("side by side with CHECK_KEEP_GOING, lets every group finish", async () => {
    expect(isKeepGoing({})).toBe(false);
    expect(isKeepGoing({ CHECK_KEEP_GOING: "0" })).toBe(false);
    expect(isKeepGoing({ CHECK_KEEP_GOING: "1" })).toBe(true);
    const { told, settle, run, stop } = pendingGroups("check:static");
    const outcome = runGroups(GROUPS, run, { parallel: true, keepGoing: true, stop });
    await new Promise((done) => setTimeout(done, 0));
    expect(told).toEqual([]);
    settle.get("check:build")!(true);
    settle.get("check:test")!(false);
    const { results, stopped } = await outcome;
    expect(results.map((r) => r.ok)).toEqual([false, true, false]);
    expect(stopped).toEqual([]);
  });

  it("caps the test workers at 6, never raises vitest's default, and leaves a set value alone", () => {
    expect(testWorkers({}, 8)).toBe("6");
    expect(testWorkers({}, 4)).toBe("3");
    expect(testWorkers({}, 1)).toBe("1");
    expect(testWorkers({ VITEST_MAX_WORKERS: "2" }, 8)).toBe("2");
  });
});

const temps: string[] = [];
const temp = (prefix: string) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  temps.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("the check's tree stamp (TST-2)", () => {
  it("is a file named by the tree, and only the newest 20 are kept", () => {
    const dir = temp("uikit-stamps-");
    for (let i = 0; i < 22; i++) {
      writeStamp(`tree${i}`, dir);
      // mtimes one second apart, oldest first, so the pruning order is not a race.
      utimesSync(join(dir, `tree${i}`), 1_000_000 + i, 1_000_000 + i);
    }
    writeStamp("latest", dir);
    const kept = readdirSync(dir);
    expect(kept).toHaveLength(20);
    expect(kept).toContain("latest");
    expect(kept).not.toContain("tree0");
    expect(readFileSync(join(dir, "latest"), "utf8")).toMatch(/npm run check passed/);
  });
});

/** I18N-1 (refactor audit 2026-12-08): scripts/check.mjs itself, with `npm` replaced. */
describe("scripts/check.mjs (I18N-1)", () => {
  it("side by side, stops a group's whole process tree when another fails", async () => {
    const dir = temp("uikit-stop-");
    const pids = join(dir, "pids");
    // check:static fails once the other two have started; they are a shell in a shell, as
    // an `&&` chain under npm is, and record the inner one's pid.
    writeFileSync(
      join(dir, "npm"),
      [
        "#!/bin/sh",
        'if [ "$3" = check:static ]; then',
        '  until [ "$(cat "$PIDS" 2>/dev/null | wc -l)" -ge 2 ]; do sleep 0.05; done',
        "  exit 1",
        "fi",
        "sh -c 'echo $$ >> \"$PIDS\"; sleep 30'",
        "",
      ].join("\n"),
    );
    chmodSync(join(dir, "npm"), 0o755);
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/check.mjs")], {
      cwd: ROOT,
      encoding: "utf8",
      timeout: 20_000,
      env: {
        ...process.env,
        PATH: `${dir}:${process.env.PATH}`,
        PIDS: pids,
        CHECK_PARALLEL: "1",
        CHECK_KEEP_GOING: "",
      },
    });
    expect(r.status, r.stdout + r.stderr).toBe(1);
    expect(Date.now() - t0).toBeLessThan(15_000);
    expect(r.stdout).toMatch(/✗ check:static/);
    expect(r.stdout).toMatch(/■ check:build stopped/);
    expect(r.stdout).toMatch(/■ check:test stopped/);
    expect(r.stdout).toMatch(/check:build, check:test did not finish.*CHECK_KEEP_GOING=1/);
    // Without the process group, the inner shell outlived npm and held the output pipe open:
    // the check waited out its sleep. A killed one may stay a zombie for a moment.
    const isAlive = (pid: string) => {
      try {
        process.kill(Number(pid), 0);
        return true;
      } catch {
        return false;
      }
    };
    const started = readFileSync(pids, "utf8").trim().split("\n");
    expect(started).toHaveLength(2);
    for (let i = 0; i < 20 && started.some(isAlive); i++) {
      // eslint-disable-next-line no-restricted-syntax -- the system reaps the zombie, in real time
      await new Promise((done) => setTimeout(done, 100));
    }
    expect(started.filter(isAlive)).toEqual([]);
  });

  it("check:i18n runs the label rules alone, without coverage", () => {
    const dir = temp("uikit-i18n-");
    const log = join(dir, "npm.log");
    writeFileSync(join(dir, "npm"), '#!/bin/sh\necho "npm $*" >> "$NPM_LOG"\n');
    chmodSync(join(dir, "npm"), 0o755);
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/check.mjs"), "--i18n"], {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, NPM_LOG: log },
    });
    expect(r.status, r.stderr).toBe(0);
    expect(readFileSync(log, "utf8").trim()).toBe(`npm exec --no -- vitest run ${I18N_TESTS.join(" ")}`);
  });
});

/**
 * TST-2: the hook ran the full 6-minute check for ANY push — a release tag included
 * (v0.33.1: 355 s) — and checked the working tree, not the pushed commits, without saying
 * so. It runs here against a scratch repository, with `npm` replaced by a recorder.
 */
describe(".husky/pre-push (TST-2)", () => {
  const HOOK = join(ROOT, ".husky/pre-push");
  const ZERO = "0".repeat(40);
  // Run from inside a real `git push` (this very hook running the suite), git exports
  // GIT_DIR, GIT_INDEX_FILE and the like; inherited, they would point the scratch repo's git
  // at the pushing repository. Every git here, the hook's included, runs without them.
  // HEAD_SHA too: CI exports it for check:commits, and the recorder below echoes it.
  const ENV = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "HEAD_SHA"),
  );
  const git = (cwd: string, ...args: string[]) => {
    const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], {
      cwd,
      encoding: "utf8",
      env: ENV,
    });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };

  function repo() {
    const dir = temp("uikit-prepush-");
    git(dir, "init", "-q");
    writeFileSync(join(dir, "a.txt"), "one\n");
    git(dir, "add", "a.txt");
    git(dir, "commit", "-q", "-m", "chore: one");
    const bin = join(dir, ".bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "npm"), '#!/bin/sh\necho "npm $* HEAD_SHA=${HEAD_SHA:-}" >> "$NPM_LOG"\n');
    chmodSync(join(bin, "npm"), 0o755);
    // The dependency check (scripts/check-dependencies.mjs, 0.40.1) is the hook's first
    // step; here a stand-in that records its run and exits with DEPS_EXIT.
    mkdirSync(join(dir, "scripts"));
    writeFileSync(
      join(dir, "scripts", "check-dependencies.mjs"),
      'import { appendFileSync } from "node:fs";\nappendFileSync(process.env.DEPS_LOG, "deps\\n");\nprocess.exit(Number(process.env.DEPS_EXIT ?? 0));\n',
    );
    // The shared commit rules the hook runs for a stamped tree, and check.mjs, whose
    // --release runs a release commit's tests: the files themselves.
    for (const name of ["check-pushed-commits.cjs", "check-commit-msg.cjs", "check.mjs"]) {
      writeFileSync(join(dir, "scripts", name), readFileSync(join(ROOT, "scripts", name)));
    }
    return { dir, head: git(dir, "rev-parse", "HEAD"), tree: git(dir, "rev-parse", "HEAD^{tree}") };
  }

  function push(dir: string, stdin: string, depsExit = 0) {
    const log = join(dir, ".npm.log");
    const depsLog = join(dir, ".deps.log");
    rmSync(log, { force: true });
    rmSync(depsLog, { force: true });
    const r = spawnSync("sh", ["-e", HOOK], {
      cwd: dir,
      input: stdin,
      encoding: "utf8",
      env: {
        ...ENV,
        PATH: `${join(dir, ".bin")}:${process.env.PATH}`,
        NPM_LOG: log,
        DEPS_LOG: depsLog,
        DEPS_EXIT: String(depsExit),
      },
    });
    return {
      status: r.status,
      out: r.stdout + r.stderr,
      npm: existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [],
      deps: existsSync(depsLog),
    };
  }

  it("runs the dependency check first for a branch, and a failing one blocks the push (0.40.1)", () => {
    const { dir, head } = repo();
    const line = `refs/heads/main ${head} refs/heads/main ${ZERO}\n`;
    const passed = push(dir, line);
    expect(passed.deps).toBe(true);
    expect(passed.npm).toEqual(["npm run check HEAD_SHA="]);
    const blocked = push(dir, line, 1);
    expect(blocked.deps).toBe(true);
    expect(blocked.status).not.toBe(0);
    expect(blocked.npm).toEqual([]);
    // A push of tags only runs nothing, the dependency check included.
    expect(push(dir, `refs/tags/v1.0.0 ${head} refs/tags/v1.0.0 ${ZERO}\n`).deps).toBe(false);
  });

  it("checks nothing for a push of tags or deletes, and says so in one line", () => {
    const { dir, head } = repo();
    const result = push(
      dir,
      `refs/tags/v1.0.0 ${head} refs/tags/v1.0.0 ${ZERO}\n(delete) ${ZERO} refs/heads/old ${head}\n`,
    );
    expect(result.status).toBe(0);
    expect(result.npm).toEqual([]);
    expect(result.out.trim().split("\n")).toHaveLength(1);
    expect(result.out).toMatch(/only tags or deletes/);
  });

  it("runs the full check for a branch, warning when tracked files are modified", () => {
    const { dir, head } = repo();
    const line = `refs/heads/main ${head} refs/heads/main ${ZERO}\n`;
    const clean = push(dir, line);
    expect(clean.npm).toEqual(["npm run check HEAD_SHA="]);
    expect(clean.out).not.toMatch(/warning/);

    writeFileSync(join(dir, "a.txt"), "edited\n");
    const dirty = push(dir, line);
    expect(dirty.npm).toEqual(["npm run check HEAD_SHA="]);
    expect(dirty.out).toMatch(/warning: tracked files are modified/);
  });

  it("checks only the commit messages when the pushed tree already passed", () => {
    const { dir, head, tree } = repo();
    mkdirSync(join(dir, "node_modules/.cache/check"), { recursive: true });
    writeFileSync(join(dir, "node_modules/.cache/check", tree), "stamp\n");
    // A reworded commit: a new id, the same tree.
    git(dir, "commit", "-q", "--amend", "-m", "chore: one, reworded");
    const reworded = git(dir, "rev-parse", "HEAD");
    expect(reworded).not.toBe(head);
    const result = push(dir, `refs/heads/main ${reworded} refs/heads/main ${head}\n`);
    expect(result.status).toBe(0);
    // The shared scripts/check-pushed-commits.cjs checks every commit the push sends (0.46),
    // not npm's check:commits per tip (the range to origin/main, which a scratch repo lacks).
    expect(result.npm).toEqual([]);
    expect(result.out).toMatch(/already passed/);
  });

  it("refuses a stamped push whose reworded message breaks the shared rules, naming the commit (0.46)", () => {
    const { dir, head, tree } = repo();
    mkdirSync(join(dir, "node_modules/.cache/check"), { recursive: true });
    writeFileSync(join(dir, "node_modules/.cache/check", tree), "stamp\n");
    git(dir, "commit", "-q", "--amend", "--no-verify", "-m", "reworded without a type");
    const reworded = git(dir, "rev-parse", "HEAD");
    const result = push(dir, `refs/heads/main ${reworded} refs/heads/main ${head}\n`);
    expect(result.status).not.toBe(0);
    expect(result.npm).toEqual([]);
    expect(result.out).toContain(reworded.slice(0, 8));
    expect(result.out).toMatch(/reworded without a type/);
  });

  it("runs the full check when any pushed tip's tree has no stamp", () => {
    const { dir, head, tree } = repo();
    mkdirSync(join(dir, "node_modules/.cache/check"), { recursive: true });
    writeFileSync(join(dir, "node_modules/.cache/check", tree), "stamp\n");
    writeFileSync(join(dir, "b.txt"), "two\n");
    git(dir, "add", "b.txt");
    git(dir, "commit", "-q", "-m", "chore: two");
    const second = git(dir, "rev-parse", "HEAD");
    const result = push(
      dir,
      `refs/heads/old ${head} refs/heads/old ${ZERO}\nrefs/heads/main ${second} refs/heads/main ${head}\n`,
    );
    expect(result.npm).toEqual(["npm run check HEAD_SHA="]);
    // `old` is not the checked-out commit, and the check runs on the checked-out tree.
    expect(result.out).toMatch(/is not the checked-out one/);
  });

  // TST-1 (refactor audit 2026-10-30): `npm run release` commits CHANGELOG.md and the
  // "version" lines on a tree that has just passed, and the hook ran the whole check again
  // for that: 6–10 minutes per release, 41 releases between 0.34 and 0.51.6.
  // The tests that read what a release commit writes (scripts/check.mjs RELEASE_TESTS;
  // changelog.test.ts joined deprecations.test.ts in refactor audit 2026-11-22, TST-1).
  const RELEASE = `npm exec --no -- vitest run ${RELEASE_TESTS.join(" ")} HEAD_SHA=`;

  /** A repo whose manifests' tree passed (unless `stampParent` is false), ready for `bump`. */
  function released({ stampParent = true } = {}) {
    const { dir } = repo();
    const manifest = (version: string, extra = "") =>
      `{\n  "name": "kit",\n  "version": "${version}",${extra}\n  "type": "module"\n}\n`;
    const lock = (version: string) =>
      `{\n  "name": "kit",\n  "version": "${version}",\n  "packages": {\n    "": {\n      "name": "kit",\n      "version": "${version}"\n    }\n  }\n}\n`;
    writeFileSync(join(dir, "package.json"), manifest("1.0.0"));
    writeFileSync(join(dir, "package-lock.json"), lock("1.0.0"));
    writeFileSync(join(dir, "CHANGELOG.md"), "# Changelog\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "chore: manifests");
    const parent = git(dir, "rev-parse", "HEAD");
    if (stampParent) {
      mkdirSync(join(dir, "node_modules/.cache/check"), { recursive: true });
      writeFileSync(join(dir, "node_modules/.cache/check", git(dir, "rev-parse", "HEAD^{tree}")), "stamp\n");
    }
    // As `npm run release` writes them: the two manifests' version lines and the entry.
    const bump = (extra = "") => {
      writeFileSync(join(dir, "package.json"), manifest("1.0.1", extra));
      writeFileSync(join(dir, "package-lock.json"), lock("1.0.1"));
      writeFileSync(join(dir, "CHANGELOG.md"), "# Changelog\n\n## 1.0.1\n\n- a fix\n");
    };
    return { dir, parent, bump, line: (tip: string) => `refs/heads/main ${tip} refs/heads/main ${parent}\n` };
  }

  // Only the named files: the stamp under node_modules is untracked in a real checkout.
  function commitRelease(dir: string, ...others: string[]) {
    git(dir, "add", "CHANGELOG.md", "package.json", "package-lock.json", ...others);
    git(dir, "commit", "-q", "-m", "chore(release): 1.0.1");
    return git(dir, "rev-parse", "HEAD");
  }

  it("runs only the commit messages and the release tests for a release commit on a tree that passed", () => {
    const { dir, bump, line } = released();
    bump();
    const result = push(dir, line(commitRelease(dir)));
    expect(result.status).toBe(0);
    // The version is what deprecations.test reads (a MINOR bump can make a removal due), and
    // CHANGELOG.md what changelog.test reads.
    expect(RELEASE_TESTS).toContain("src/lib/__tests__/changelog.test.ts");
    expect(result.npm).toEqual([RELEASE]);
    expect(result.out).toMatch(/release commit/);
  });

  it("runs the full check for a release commit whose parent tree never passed", () => {
    const { dir, bump, line } = released({ stampParent: false });
    bump();
    const result = push(dir, line(commitRelease(dir)));
    expect(result.npm).toEqual(["npm run check HEAD_SHA="]);
  });

  it("runs the full check when the release commit changes more than CHANGELOG and the version", () => {
    // A manifest line beside the version (a dependency, a script) …
    const extra = released();
    extra.bump(`\n  "private": true,`);
    expect(push(extra.dir, extra.line(commitRelease(extra.dir))).npm).toEqual(["npm run check HEAD_SHA="]);
    // … or any other file.
    const other = released();
    other.bump();
    writeFileSync(join(other.dir, "a.txt"), "edited\n");
    expect(push(other.dir, other.line(commitRelease(other.dir, "a.txt"))).npm).toEqual(["npm run check HEAD_SHA="]);
  });
});

/**
 * I18N-1 (refactor audit 2026-12-08; Marcel, 2026-12-08): the label rules ran only in the
 * test group, so a broken label cost a full check round. The hook runs check:i18n at the
 * commit, and only for one that stages a label module, a catalogue or the showcase's
 * dictionaries or routes. It runs here against a scratch repository, `npm` a recorder.
 */
describe(".husky/pre-commit (I18N-1)", () => {
  const HOOK = join(ROOT, ".husky/pre-commit");
  // As for the pre-push hook: a parent git's GIT_* would point the scratch repo elsewhere.
  const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  const git = (cwd: string, ...args: string[]) => {
    const r = spawnSync("git", args, { cwd, encoding: "utf8", env: ENV });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  };

  /** Stage `paths` (and write, unstaged, `unstaged`) in a new repo; run the hook. */
  function commit(paths: string[], { unstaged = [] as string[], npmExit = 0 } = {}) {
    const dir = temp("uikit-precommit-");
    git(dir, "init", "-q");
    for (const path of [...paths, ...unstaged]) {
      mkdirSync(join(dir, dirname(path)), { recursive: true });
      writeFileSync(join(dir, path), "x\n");
    }
    if (paths.length) git(dir, "add", ...paths);
    const bin = join(dir, ".bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "npm"), `#!/bin/sh\necho "npm $*" >> "$NPM_LOG"\nexit ${npmExit}\n`);
    chmodSync(join(bin, "npm"), 0o755);
    const log = join(dir, ".npm.log");
    const r = spawnSync("sh", ["-e", HOOK], {
      cwd: dir,
      encoding: "utf8",
      env: { ...ENV, PATH: `${bin}:${process.env.PATH}`, NPM_LOG: log },
    });
    return { status: r.status, npm: existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [] };
  }

  it.each([
    "src/i18n/locales/fr.ts",
    "src/i18n/__tests__/locales.test.ts",
    "src/components/legal-labels.ts",
    "src/billing/billing-labels.ts",
    "showcase/src/i18n/hu.ts",
    "showcase/src/routes.tsx",
  ])("runs check:i18n when %s is staged", (path) => {
    const result = commit(["README.md", path]);
    expect(result.status).toBe(0);
    expect(result.npm).toEqual(["npm run -s check:i18n"]);
  });

  it.each([
    "src/components/legal.tsx",
    "src/components/legal-labels.test.ts",
    "showcase/src/routes.test.tsx",
    "showcase/src/pages/i18n.tsx",
    "docs/i18n.md",
  ])("runs nothing when only %s is staged", (path) => {
    expect(commit([path]).npm).toEqual([]);
  });

  it("looks at what is staged, not at what is edited", () => {
    expect(commit(["README.md"], { unstaged: ["src/i18n/german.ts"] }).npm).toEqual([]);
  });

  it("blocks the commit when check:i18n fails", () => {
    const result = commit(["src/i18n/german.ts"], { npmExit: 1 });
    expect(result.npm).toEqual(["npm run -s check:i18n"]);
    expect(result.status).not.toBe(0);
  });
});

/**
 * TST-7 (refactor audit 2026-10-30): `check:commit-rules` passed on ANY failure as
 * "offline", in CI too — an HTTP 404 from a wrong pin or a moved upstream path included —
 * although it is the only guard of the vendored copies the pre-push hook runs. `fetch` is
 * replaced before the script loads; nothing here reaches the network.
 */
describe("check:commit-rules (TST-7)", () => {
  const SCRIPT = join(ROOT, "scripts/check-commit-rules.mjs");
  const LOCAL = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "CI" && k !== "GITHUB_ACTIONS"));
  /** Runs the script with `fetch` answering `body` (a function body; `url` in scope). */
  const rules = (body: string, env: Record<string, string | undefined> = LOCAL) => {
    const stub = `globalThis.fetch = async (url) => { ${body} };`;
    const r = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(stub)}`, SCRIPT], {
      cwd: ROOT,
      encoding: "utf8",
      env,
    });
    return { status: r.status, out: r.stdout + r.stderr };
  };

  it("fails on an HTTP answer: a 404 is a wrong pin or a moved file, not a missing network", () => {
    const answer = rules('return new Response("Not Found", { status: 404 });');
    expect(answer.status, answer.out).toBe(1);
    expect(answer.out).toMatch(/HTTP 404/);
    expect(rules('return new Response("", { status: 503 });').status).toBe(1);
  });

  it("passes offline only on a network error, and says so", () => {
    for (const thrown of ['new TypeError("fetch failed")', 'new DOMException("timed out", "TimeoutError")']) {
      const offline = rules(`throw ${thrown};`);
      expect(offline.status, offline.out).toBe(0);
      expect(offline.out).toMatch(/not verified \(offline/);
    }
  });

  it("never passes offline under CI, which always has a network", () => {
    const ci = rules('throw new TypeError("fetch failed");', { ...LOCAL, CI: "true" });
    expect(ci.status, ci.out).toBe(1);
  });

  // 0.52 code review (scripts/check-commit-rules.mjs): only `fetch()` was inside the try,
  // and the body read is bound by the same 8 s timeout. Headers in time and a body that
  // was not crashed the script with an unhandled TimeoutError: the pre-push hook blocked,
  // and CI printed a stack instead of the line that names the URL.
  const SLOW_BODY =
    'return new Response(new ReadableStream({ start(c) { c.error(new DOMException("The operation was aborted due to timeout", "TimeoutError")); } }), { status: 200 });';

  it("passes offline when the body times out after the headers, as for no answer at all", () => {
    const slow = rules(SLOW_BODY);
    expect(slow.status, slow.out).toBe(0);
    expect(slow.out).toMatch(/not verified \(offline/);
  });

  it("fails under CI on a body that times out, naming the URL rather than a stack", () => {
    const ci = rules(SLOW_BODY, { ...LOCAL, CI: "true" });
    expect(ci.status, ci.out).toBe(1);
    expect(ci.out).toMatch(/✖ shared commit rules not verified: https:\/\/raw\.githubusercontent\.com\//);
  });
});

/**
 * 0.52 code review (scripts/check-tailwind-scan.mjs): `process.exit` does not run a
 * `finally`. The scan exited inside the `try` whose `finally` deletes its scratch app, so
 * every failing run left a `uikit-tailwind-app-*` in the temp dir with a symlink to the
 * repository inside. No script may exit from inside a `try` that has a `finally`.
 */
describe("the scripts' cleanup", () => {
  it("never calls process.exit inside a try whose finally would clean up", () => {
    const dir = join(ROOT, "scripts");
    const found: string[] = [];
    for (const file of readdirSync(dir).filter((f) => /\.(?:mjs|cjs|js)$/.test(f))) {
      const source = ts.createSourceFile(file, readFileSync(join(dir, file), "utf8"), ts.ScriptTarget.Latest, true);
      const visit = (node: ts.Node, inTry: boolean): void => {
        if (ts.isTryStatement(node) && node.finallyBlock) {
          visit(node.tryBlock, true);
          if (node.catchClause) visit(node.catchClause, true);
          visit(node.finallyBlock, inTry);
          return;
        }
        // A function declared in the try runs on its own terms (a callback, a handler).
        const inside = inTry && !ts.isFunctionLike(node);
        if (inside && ts.isCallExpression(node) && node.expression.getText(source) === "process.exit")
          found.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`);
        ts.forEachChild(node, (child) => visit(child, inside));
      };
      visit(source, false);
    }
    expect(found).toEqual([]);
  });
});
