// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { rawShapeClasses } from "../../scripts/check-token-discipline.mjs";
import { cn } from "../lib/cn";

/**
 * The shape and type roles of a corporate design (0.73, docs/corporate-design.md): each
 * role's default is the Tailwind step the components used before, so an app that sets
 * none sees the kit it saw in 0.72, to the pixel; and the kit spells no step any more
 * (`check:tokens`).
 */

const TOKENS = readFileSync(new URL("../../tokens.css", import.meta.url), "utf8");
const THEME = readFileSync(
  createRequire(import.meta.url).resolve("tailwindcss/theme.css", { paths: [process.cwd()] }),
  "utf8",
);

function declared(css: string, name: string): string {
  const match = new RegExp(`^\\s*${name}:\\s*([^;]+);`, "m").exec(css);
  if (!match) throw new Error(`${name} is not declared`);
  return match[1].trim();
}

const REM = /^([\d.]+)rem$/;
/** A radius in rem: a literal, or `calc(var(--radius-surface) * k)` as tokens.css derives one. */
function rem(name: string): number {
  const value = declared(TOKENS, name);
  const literal = REM.exec(value);
  if (literal) return Number(literal[1]);
  const derived = /^calc\(var\((--[a-z-]+)\) \* ([\d.]+)\)$/.exec(value);
  if (!derived) throw new Error(`${name}: ${value}`);
  return rem(derived[1]) * Number(derived[2]);
}
function tailwindRem(name: string): number {
  return Number(REM.exec(declared(THEME, name))![1]);
}

describe("each role's default is the step it replaced", () => {
  it.each([
    ["--radius-control", "--radius-md"],
    ["--radius-popover", "--radius-md"],
    ["--radius-surface", "--radius-lg"],
    ["--radius-box", "--radius-md"],
    ["--radius-panel", "--radius-xl"],
    ["--radius-sheet", "--radius-2xl"],
  ])("%s is %s", (role, step) => {
    expect(rem(role)).toBeCloseTo(tailwindRem(step), 6);
  });

  it.each([
    ["--shadow-raised", "--shadow-sm"],
    ["--shadow-float", "--shadow-md"],
    ["--shadow-overlay", "--shadow-lg"],
    ["--shadow-dialog", "--shadow-xl"],
    ["--shadow-panel", "--shadow-2xl"],
  ])("%s is %s", (role, step) => {
    expect(declared(TOKENS, role)).toBe(declared(THEME, step));
  });

  it("a shadow role's utility reads its variable, which Tailwind's theme shadows would not", () => {
    for (const role of ["raised", "float", "overlay", "dialog", "panel"]) {
      expect(TOKENS).toMatch(new RegExp(`@utility shadow-${role} \\{\\s*--tw-shadow: var\\(--shadow-${role}\\);`));
    }
    // Not a theme value: there it would be written into the utility, out of an app's reach.
    expect(TOKENS.slice(TOKENS.indexOf("@theme {"), TOKENS.indexOf("}", TOKENS.indexOf("@theme {")))).not.toMatch(
      /--shadow-/,
    );
  });

  it("a control's padding is px-3 py-2, a button's weight medium, the capitals' tracking wide and wider", () => {
    expect(declared(TOKENS, "--spacing-control-x")).toBe("0.75rem");
    expect(declared(TOKENS, "--spacing-control-y")).toBe("0.5rem");
    expect(declared(TOKENS, "--font-weight-button")).toBe(declared(THEME, "--font-weight-medium"));
    expect(declared(TOKENS, "--tracking-caps")).toBe(declared(THEME, "--tracking-wide"));
    expect(declared(TOKENS, "--tracking-caps-wide")).toBe(declared(THEME, "--tracking-wider"));
  });

  it("the focus ink is the brand, and `caps` is uppercase, until an app says otherwise", () => {
    expect(declared(TOKENS, "--focus-ink")).toBe("var(--brand)");
    expect(TOKENS).toMatch(/@utility caps \{\s*text-transform: var\(--caps-case, uppercase\);\s*\}/);
    // Unset, a button inherits both, as before 0.73.
    expect(TOKENS).toMatch(
      /@utility button-case \{\s*text-transform: var\(--button-case, inherit\);\s*letter-spacing: var\(--button-tracking, inherit\);\s*\}/,
    );
  });
});

describe("check:tokens finds a step where a role belongs", () => {
  it("counts the steps of a corner, a shadow and a capital, with any variant or side", () => {
    expect(
      rawShapeClasses(
        [
          '"rounded-md border shadow-lg"',
          "`md:rounded-lg after:rounded-xl [&>:first-child]:rounded-s-md rounded-t-2xl`",
          '"text-xs uppercase tracking-wide shadow-sm hover:shadow-md"',
        ].join("\n"),
      ),
    ).toEqual([
      "rounded-md",
      "shadow-lg",
      "rounded-lg",
      "rounded-xl",
      "rounded-s-md",
      "rounded-t-2xl",
      "uppercase",
      "shadow-sm",
      "shadow-md",
    ]);
  });

  it("leaves the roles, a pill, a small corner and no corner or shadow alone", () => {
    expect(
      rawShapeClasses(
        [
          '"rounded-control rounded-s-popover md:rounded-surface rounded-t-sheet shadow-raised shadow-overlay"',
          '"rounded-full rounded-sm rounded rounded-none shadow-none caps tracking-caps"',
          '"rounded-[calc(var(--radius-control)*4/3)] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"',
          // Only a whole class: `rounded-mdx` is none. A string of prose that says "uppercase" counts.
          '"the uppercase line" "rounded-mdx"',
        ].join("\n"),
      ),
    ).toEqual(["uppercase"]);
  });
});

describe("cn merges the roles like the steps they replaced", () => {
  it.each([
    [["rounded-control", "rounded-none"], "rounded-none"],
    [["rounded-surface md:rounded-surface", "rounded-none"], "md:rounded-surface rounded-none"],
    [["shadow-raised", "shadow-none"], "shadow-none"],
    [["shadow-overlay", "shadow-raised"], "shadow-raised"],
    [["px-control-x py-control-y", "pt-4 pb-1"], "px-control-x py-control-y pt-4 pb-1"],
    [["py-control-y", "py-0"], "py-0"],
    [["font-button", "font-semibold"], "font-semibold"],
    [["caps tracking-caps", "normal-case tracking-normal"], "normal-case tracking-normal"],
    [["ring-focus ring-focus-ink", "ring-strong"], "ring-focus ring-strong"],
    [["text-caption caps tracking-caps text-muted"], "text-caption caps tracking-caps text-muted"],
  ])("cn(%j) is %j", (input, want) => {
    expect(cn(...input)).toBe(want);
  });
});
