// @vitest-environment node
import { describe, expect, it } from "vitest";

import { PKG, runUiKitStatus, type StatusIo } from "../../tooling/ui-kit-status";

/**
 * `eifi1-ui-kit-status` (0.67): kastlan's `ui-kit-status.cjs` and Kurvenschmiede's `.sh`.
 * Which ui-kit the app builds, whether it is a link or a local build (this machine only),
 * and what the sibling clone holds that is not released.
 */

interface Repo {
  files: Record<string, string>;
  links?: string[];
  git?: Record<string, string | null>;
  env?: Record<string, string | undefined>;
}

function run(argv: string[], repo: Repo) {
  const logs: string[] = [];
  const errors: string[] = [];
  const io: StatusIo = {
    cwd: () => "/w/app",
    env: repo.env ?? {},
    exists: (path) => path in repo.files || Object.keys(repo.files).some((file) => file.startsWith(`${path}/`)),
    read: (path) => repo.files[path]!,
    isLink: (path) => (repo.links ?? []).includes(path),
    realpath: () => "/w/ui-kit",
    git: (_cwd, args) => repo.git?.[args.join(" ")] ?? null,
    log: (line) => logs.push(line),
    error: (line) => errors.push(line),
  };
  return { code: runUiKitStatus(argv, io), logs, errors };
}

const json = (value: unknown) => JSON.stringify(value);
/** Staunlabor's layout: the frontend workspace declares the kit, npm hoists it to the root. */
const workspace = (declared: string, installed = "0.66.4"): Record<string, string> => ({
  "/w/app/package.json": json({ name: "staunlabor", workspaces: ["frontend"] }),
  "/w/app/frontend/package.json": json({ dependencies: { [PKG]: declared } }),
  [`/w/app/node_modules/${PKG}/package.json`]: json({ version: installed }),
});

describe("eifi1-ui-kit-status", () => {
  it("names what is declared and installed, found in the frontend workspace and hoisted", () => {
    const { code, logs } = run([], { files: workspace("^0.66.4") });
    expect(code).toBe(0);
    expect(logs).toEqual([`${PKG}  declared ^0.66.4  installed 0.66.4`]);
  });

  it("a local build (file:) and a link: told locally, a failure under CI", () => {
    const local = run([], { files: workspace("file:../ui-kit/eifi1-ui-kit-0.67.0.tgz", "0.67.0") });
    expect(local.code).toBe(0);
    expect(local.logs.join("\n")).toMatch(/A LOCAL BUILD \(file:\)/);

    const ci = run([], { files: workspace("file:../ui-kit/eifi1-ui-kit-0.67.0.tgz"), env: { CI: "true" } });
    expect(ci.code).toBe(1);
    expect(ci.errors[0]).toMatch(/is a local build, not the published package/);

    const linked = { files: workspace("^0.66.4"), links: [`/w/app/node_modules/${PKG}`] };
    expect(run([], linked).logs.join("\n")).toMatch(/LINKED to \/w\/ui-kit/);
    const linkedCi = run([], { ...linked, env: { CI: "1" } });
    expect(linkedCi.code).toBe(1);
    expect(linkedCi.errors[0]).toMatch(/is linked/);
  });

  it("says what the sibling clone holds that this app does not", () => {
    const files = {
      ...workspace("^0.66.4"),
      "/w/ui-kit/.git/HEAD": "ref: refs/heads/feat/0.67-round-a",
      "/w/ui-kit/package.json": json({ version: "0.67.0" }),
    };
    const busy = run([], {
      files,
      git: {
        "status --porcelain": " M src/index.ts\n?? tooling/x.ts",
        "log --oneline @{upstream}..HEAD": "abc feat: x\ndef fix: y\nghi docs: z",
        "rev-parse --abbrev-ref HEAD": "feat/0.67-round-a",
      },
    });
    expect(busy.code).toBe(0);
    expect(busy.logs.slice(1)).toEqual([
      "  /w/ui-kit has work in flight:",
      "    · the clone is at 0.67.0, this app has 0.66.4",
      "    · 2 uncommitted file(s): in no release, so in no app",
      "    · 3 unpushed commit(s) on feat/0.67-round-a: the release runs on a pushed tag",
    ]);

    const clean = run([], {
      files: { ...files, "/w/ui-kit/package.json": json({ version: "0.66.4" }) },
      git: { "status --porcelain": "", "log --oneline @{upstream}..HEAD": "" },
    });
    expect(clean.logs.slice(1)).toEqual(["  /w/ui-kit is clean and matches."]);
  });

  it("takes --app, --clone and UI_KIT_CLONE; a repo-root app with the kit beside it", () => {
    const files = {
      "/w/app/web/package.json": json({ devDependencies: { [PKG]: "0.66.4" } }),
      [`/w/app/web/node_modules/${PKG}/package.json`]: json({ version: "0.66.4" }),
      "/w/kit/.git/HEAD": "x",
      "/w/kit/package.json": json({ version: "0.66.4" }),
    };
    const byFlag = run(["--app", "web", "--clone", "../kit"], { files });
    expect(byFlag.logs).toEqual([`${PKG}  declared 0.66.4  installed 0.66.4`, "  /w/kit is clean and matches."]);
    const byEnv = run(["--app", "web"], { files, env: { UI_KIT_CLONE: "/w/kit" } });
    expect(byEnv.logs[1]).toBe("  /w/kit is clean and matches.");
  });

  it("nothing to check without the dependency; not installed yet is said, not failed", () => {
    expect(run([], { files: { "/w/app/package.json": json({ name: "x" }) } }).logs[0]).toMatch(/is not a dependency/);
    expect(run([], { files: { "/w/app/package.json": "{ not json" } }).logs[0]).toMatch(/is not a dependency/);
    const missing = run([], { files: { "/w/app/package.json": json({ dependencies: { [PKG]: "^0.66.4" } }) } });
    expect(missing.code).toBe(0);
    expect(missing.logs[0]).toMatch(/not installed; run npm install/);
  });

  it("a wrong call prints the usage with exit 2", () => {
    const wrong = run(["--clone"], { files: {} });
    expect(wrong.code).toBe(2);
    expect(wrong.errors[1]).toMatch(/^usage: eifi1-ui-kit-status/);
  });
});
