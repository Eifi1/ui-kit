import katex from "katex";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_FR } from "../../i18n/locales/fr";
import { Equation, Tex, texNumber } from "../../math";

afterEach(() => {
  vi.restoreAllMocks();
});

/** KaTeX's own warnings (an unknown character in text mode) arrive on `console.warn`. */
function renderedQuietly(tex: string): boolean {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  katex.renderToString(tex, { throwOnError: false, output: "htmlAndMathml" });
  const quiet = warn.mock.calls.length === 0;
  warn.mockRestore();
  return quiet;
}

describe("texNumber (0.68)", () => {
  it("writes a negative's sign in math mode, so KaTeX draws its own minus and says nothing", () => {
    const tex = texNumber(-3.25, { digits: 2, locale: "en" });
    expect(tex).toBe("-\\text{3.25}");
    expect(renderedQuietly(`x = ${tex}`)).toBe(true);
  });

  it("gives a value that rounds to zero no sign, and a positive none either", () => {
    expect(texNumber(-0.004, { digits: 2, locale: "en" })).toBe("\\text{0.00}");
    expect(texNumber(1.5, { digits: 1, locale: "en" })).toBe("\\text{1.5}");
    // Significant digits keep a small figure's sign: it is not zero at four digits.
    expect(texNumber(-0.000123456, { significant: 4, locale: "en" })).toBe("-\\text{0.0001235}");
  });

  it("writes the reader's separators inside \\text{}, which KaTeX typesets without a word", () => {
    // The Swiss group mark, whichever apostrophe this runtime's CLDR writes (’ or ').
    const swiss = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 1 }).format(12345.6);
    expect(texNumber(12345.6, { digits: 1, locale: "de-CH" })).toBe(`\\text{${swiss}}`);
    expect(texNumber(-2.5, { digits: 1, locale: "de" })).toBe("-\\text{2,5}");
    // French groups with a narrow no-break space and Hungarian with a no-break space, neither
    // of which KaTeX knows in text mode: TeX's thin space and its tie.
    expect(texNumber(12345.6, { digits: 1, locale: "fr" })).toBe("\\text{12\\,345,6}");
    expect(texNumber(12345.6, { digits: 1, locale: "hu" })).toBe("\\text{12~345,6}");
    for (const locale of ["de-CH", "fr", "de", "hu", "zh", "it", "es", "en"]) {
      expect(renderedQuietly(`F = ${texNumber(-12345.6, { digits: 1, locale })}`), locale).toBe(true);
    }
  });

  it("prints the kit's dash for a value that is not a number", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(texNumber(Number.NaN, { digits: 1 })).toBe("\\text{—}");
  });
});

describe("Tex (0.68)", () => {
  it("renders HTML and MathML, inline in the running text", () => {
    const { container } = render(<Tex tex="\omega_0^2" className="me-1" />);
    const span = container.firstElementChild as HTMLElement;
    expect(span.tagName).toBe("SPAN");
    expect(span).toHaveClass("me-1");
    expect(span.querySelector("math")).not.toBeNull();
    expect(span.querySelector(".katex-html")).not.toBeNull();
  });

  it("sets a display formula on a line of its own that scrolls inside itself", () => {
    const { container } = render(<Tex block tex="x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}" />);
    const box = container.firstElementChild as HTMLElement;
    expect(box).toHaveAttribute("data-orientation", "horizontal");
    expect(box.querySelector(".katex-display")).not.toBeNull();
  });

  it("draws a formula it cannot parse as its source, never throws", () => {
    const { container } = render(<Tex tex="\frac{1}{" />);
    expect(container.querySelector(".katex-error")).not.toBeNull();
  });

  it("keeps a reader's string from making a link or a style (trust stays off)", () => {
    const { container } = render(<Tex tex="\href{javascript:alert(1)}{x} \htmlStyle{color:red}{y}" />);
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("[style*='red']")).toBeNull();
  });
});

describe("Tex without KaTeX's stylesheet (0.68.1)", () => {
  /** A fresh page load: the check runs once per module instance. */
  async function freshTex() {
    vi.resetModules();
    return (await import("../tex")).Tex;
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    document.head.querySelectorAll("style[data-katex-test]").forEach((node) => node.remove());
  });

  it("says so on the console in development, once per page load", async () => {
    vi.stubEnv("VITEST", "");
    vi.stubEnv("DEV", true);
    const FreshTex = await freshTex();
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <FreshTex tex="a^2" />
        <FreshTex tex="b^2" block />
      </>,
    );
    expect(warn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toMatch(/import "katex\/dist\/katex\.min\.css"/);
    render(<FreshTex tex="c^2" />);
    vi.advanceTimersByTime(2000);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("is quiet when the sheet is there, and under vitest whatever the sheet", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.useFakeTimers();
    // An app's suite: vitest, no stylesheet — nothing on the console.
    render(<Tex tex="x" />);
    vi.advanceTimersByTime(2000);
    expect(warn).not.toHaveBeenCalled();
    // Development with KaTeX's sheet on the page (its `.katex` font, as katex.min.css sets it).
    vi.useRealTimers();
    vi.stubEnv("VITEST", "");
    vi.stubEnv("DEV", true);
    const style = document.createElement("style");
    style.dataset.katexTest = "";
    style.textContent = ".katex { font-family: KaTeX_Main, 'Times New Roman', serif; }";
    document.head.append(style);
    const FreshTex = await freshTex();
    vi.useFakeTimers();
    render(<FreshTex tex="y" />);
    vi.advanceTimersByTime(2000);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("Equation (0.68)", () => {
  const symbols = [
    { tex: "\\omega", meaning: "angular frequency", unit: "1/s" },
    { tex: "k", meaning: "stiffness", unit: "N/m" },
    { tex: "\\zeta", meaning: "damping ratio" },
  ];

  it("sets the formula, its sentence and a named legend of every symbol with its unit", () => {
    render(<Equation tex="\omega = \sqrt{k/m}" reads="The stiffer, the faster." symbols={symbols} />);
    expect(screen.getByText("The stiffer, the faster.")).toBeInTheDocument();
    const legend = screen.getByRole("group", { name: "What the symbols mean" });
    const terms = within(legend).getAllByRole("term");
    expect(terms).toHaveLength(3);
    const meanings = within(legend).getAllByRole("definition");
    expect(meanings.map((dd) => dd.textContent)).toEqual([
      "angular frequency (1/s)",
      "stiffness (N/m)",
      "damping ratio",
    ]);
  });

  it("names its legend in the provider's language, and leaves out an empty one", () => {
    const { rerender } = render(
      <UiKitProvider labels={UI_KIT_LABELS_FR}>
        <Equation tex="E = mc^2" reads="…" symbols={symbols} />
      </UiKitProvider>,
    );
    expect(screen.getByRole("group", { name: "Ce que signifient les symboles" })).toBeInTheDocument();
    rerender(
      <UiKitProvider labels={UI_KIT_LABELS_FR}>
        <Equation tex="E = mc^2" reads="…" symbols={[]} />
      </UiKitProvider>,
    );
    expect(screen.queryByRole("group")).toBeNull();
  });
});
