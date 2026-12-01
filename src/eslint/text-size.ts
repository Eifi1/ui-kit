// `@eifi1/ui-kit/text-size` — a class string that cannot follow the reader's text size
// (docs/text-size-harmonization.md §3.2, §10.4; kit round A, A15).
//
// Two patterns, each refused since 0.32 by the same `no-restricted-syntax` selectors,
// md5-identical in all four apps' eslint.config.js and the kit's own:
//
//  - a px font size, `text-[11px]`, `sm:text-[10px]`, `!text-[length:13px]`: it stays that
//    size at 150 %, beside text that grew;
//  - an arbitrary px media variant, `min-[2400px]:`, `max-[767.5px]:`: the one breakpoint
//    tokens.css cannot scale with the text size, so the layout keyed to it keeps its desktop
//    shape at 150 %.
//
// Class strings only, as the selectors read them: every string literal and template-literal
// quasi. A comment may still name one, and an SVG label sized in its viewBox's units says so
// as a `fontSize` attribute instead.
//
// Erasable TypeScript, importing nothing, like pending-not-disabled.ts: the kit's own
// eslint.config.js imports it from source under Node's type stripping.

/** `min-[2400px]:`, `max-[767.5px]:` — an arbitrary px media variant in a class string. */
const PX_MEDIA = /(^|[\s:])(min|max)-\[[0-9.]+px\]:/;
/** `text-[11px]`, `sm:text-[10px]`, `text-[length:13px]` — a px font size in a class string. */
const PX_FONT_SIZE = /(^|[\s:!])text-\[(length:)?[0-9.]+px\]/;

/** An ESTree string node, as far as the rule reads it: `type` alone in the signature, so
 *  ESLint's own node types are assignable. */
interface EstreeNode {
  type: string;
}

interface TextSizeContext {
  report(descriptor: { node: EstreeNode; messageId: "pxMedia" | "pxFontSize" }): void;
}

export interface TextSizeRule {
  meta: {
    type: "problem";
    docs: { description: string; url: string };
    schema: [];
    messages: { pxMedia: string; pxFontSize: string };
  };
  create(context: TextSizeContext): {
    Literal(node: EstreeNode): void;
    TemplateElement(node: EstreeNode): void;
  };
}

export const textSize: TextSizeRule = {
  meta: {
    type: "problem",
    docs: {
      description: "A px font size or an arbitrary px media variant does not follow the text size",
      url: "https://github.com/Eifi1/ui-kit/blob/main/docs/text-size-harmonization.md",
    },
    schema: [],
    messages: {
      pxMedia:
        "An arbitrary px media variant does not follow the text size (§10.4). Use a named breakpoint (sm … 3xl) or useBreakpoint().",
      pxFontSize:
        "A px font size does not follow the text size (§3.2). Use text-micro (0.625rem), text-caption (0.6875rem) or Tailwind's text-xs … sizes; a size between them in rem.",
    },
  },
  create(context) {
    const check = (node: EstreeNode, text: unknown) => {
      if (typeof text !== "string") return;
      if (PX_MEDIA.test(text)) context.report({ node, messageId: "pxMedia" });
      if (PX_FONT_SIZE.test(text)) context.report({ node, messageId: "pxFontSize" });
    };
    return {
      Literal(node) {
        check(node, (node as { value?: unknown }).value);
      },
      TemplateElement(node) {
        check(node, (node as { value?: { raw?: unknown } }).value?.raw);
      },
    };
  },
};
