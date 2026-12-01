// @vitest-environment node
/* eslint-disable no-restricted-syntax -- the rule's own fixtures name the px media variants it refuses */
import { Linter, RuleTester, type Rule } from "eslint";
import tseslint from "typescript-eslint";
import plugin from "../index";

/**
 * `@eifi1/ui-kit/text-size` (kit round A, A15): the `no-restricted-syntax` selectors all four
 * apps copied since 0.32 (text-size contract §3.2, §10.4), as one rule in `recommended` — the
 * same strings refused, the same ones left alone.
 */

const rule: Rule.RuleModule = plugin.rules["text-size"];
const font = { messageId: "pxFontSize" };
const media = { messageId: "pxMedia" };

new RuleTester({
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
}).run("text-size", rule, {
  valid: [
    `const a = "text-micro text-caption text-xs";`,
    `const a = "text-[0.6875rem] text-[length:0.8rem]";`,
    `const a = "3xl:grid-cols-4 sm:text-sm";`,
    // Not a class: a word that merely contains the pattern's letters.
    `const a = "context-[11px]";`,
    // A comment may name one.
    `// text-[11px] stays 11 px at 150 %
     const a = "text-xs";`,
    // An SVG label in its viewBox's units.
    `const a = <text fontSize={11}>x</text>;`,
    `const n = 11;`,
  ],
  invalid: [
    { code: `const a = "text-[11px]";`, errors: [font] },
    { code: `const a = <p className="sm:text-[10px] font-bold">x</p>;`, errors: [font] },
    { code: `const a = "!text-[length:13px]";`, errors: [font] },
    { code: "const a = `p-2 ${b} text-[12.5px]`;", errors: [font] },
    { code: `const a = "min-[2400px]:grid-cols-4";`, errors: [media] },
    { code: `const a = cn("block", "max-[767.5px]:hidden");`, errors: [media] },
    { code: `const a = "min-[600px]:text-[11px]";`, errors: [media, font] },
  ],
});

describe("in recommended", () => {
  it("refuses both in an app file through configs.recommended alone, and leaves the tests", () => {
    const linter = new Linter({ configType: "flat" });
    const config = [{ files: ["**/*.ts"] }, plugin.configs.recommended];
    const messages = linter.verify(`const a = "text-[11px] min-[600px]:flex";`, config, "src/a.ts");
    expect(messages.map((m) => m.ruleId)).toEqual(["@eifi1/ui-kit/text-size", "@eifi1/ui-kit/text-size"]);
    expect(linter.verify(`const a = "text-[11px]";`, config, "src/__tests__/a.test.ts")).toEqual([]);
  });
});
