import { describe, expect, it } from "vitest";

import { formatNumber, formatPowerOfTen, splitPowerOfTen, superscriptNumber } from "../format";

describe("formatNumber significant (0.67, A18)", () => {
  it("writes a figure as a reader would: at most n significant digits, no trailing zeros", () => {
    expect(formatNumber(0.000123456, { significant: 4, locale: "en" })).toBe("0.0001235");
    expect(formatNumber(123456, { significant: 4, locale: "en" })).toBe("123,500");
    expect(formatNumber(2.5, { significant: 4, locale: "en" })).toBe("2.5");
    expect(formatNumber(-3.14159, { significant: 3, locale: "de-CH" })).toBe("−3.14");
  });

  it("takes over from digits, and keeps the unit and the empty value", () => {
    expect(formatNumber(1.23456, { significant: 2, digits: 4, locale: "en" })).toBe("1.2");
    expect(formatNumber(9.81, { significant: 2, unit: "m/s²", locale: "en" })).toBe("9.8 m/s²");
    expect(formatNumber(null, { significant: 2 })).toBe("—");
  });
});

describe("formatPowerOfTen and superscriptNumber", () => {
  it("writes the mantissa in the locale and the exponent in superscript", () => {
    expect(formatPowerOfTen(3.2e-9, { locale: "en" })).toBe("3.2·10⁻⁹");
    expect(formatPowerOfTen(3.2e-9, { locale: "de-CH" })).toBe("3.2·10⁻⁹");
    expect(formatPowerOfTen(4.5e12, { locale: "fr", digits: 2 })).toBe("4,50·10¹²");
  });

  it("a plain power reads as one, zero as zero, and 9.96 rounds into the next power", () => {
    expect(formatPowerOfTen(1e-4)).toBe("10⁻⁴");
    expect(formatPowerOfTen(-1e3)).toBe("−10³");
    expect(formatPowerOfTen(0, { locale: "en" })).toBe("0");
    expect(formatPowerOfTen(9.96e5, { locale: "en" })).toBe("10⁶");
    expect(formatPowerOfTen(-2.5e-3, { locale: "en" })).toBe("−2.5·10⁻³");
    expect(formatPowerOfTen(undefined)).toBe("—");
  });

  it("rounds the mantissa to significant digits, trailing zeros dropped (0.68.1, Staunlabor)", () => {
    expect(formatPowerOfTen(6.2347e-17, { significant: 2, locale: "en" })).toBe("6.2·10⁻¹⁷");
    expect(formatPowerOfTen(6.0e-17, { significant: 2, locale: "en" })).toBe("6·10⁻¹⁷");
    expect(formatPowerOfTen(-4.56e12, { significant: 2, digits: 4, locale: "fr" })).toBe("−4,6·10¹²");
    expect(formatPowerOfTen(9.96e5, { significant: 2, locale: "en" })).toBe("10⁶");
    expect(formatPowerOfTen(1.04e-4, { significant: 2, locale: "en" })).toBe("10⁻⁴");
  });

  it("splitPowerOfTen gives the two halves, rounded as formatPowerOfTen rounds them", () => {
    expect(splitPowerOfTen(6.2347e-17, { significant: 2 })).toEqual({ mantissa: 6.2, exponent: -17 });
    expect(splitPowerOfTen(3.25e-9)).toEqual({ mantissa: 3.3, exponent: -9 });
    expect(splitPowerOfTen(4.5e12, { digits: 2 })).toEqual({ mantissa: 4.5, exponent: 12 });
    expect(splitPowerOfTen(-9.96e5)).toEqual({ mantissa: -1, exponent: 6 });
    expect(splitPowerOfTen(0)).toEqual({ mantissa: 0, exponent: 0 });
    expect(splitPowerOfTen(-0)).toEqual({ mantissa: 0, exponent: 0 });
    // Staunlabor's checks, spaced: its own layout from the kit's halves.
    const { mantissa, exponent } = splitPowerOfTen(6.2347e-17, { significant: 2 });
    expect(`${formatNumber(mantissa, { significant: 2, locale: "de-CH" })} · 10${superscriptNumber(exponent)}`).toBe(
      "6.2 · 10⁻¹⁷",
    );
  });

  it("superscripts a whole number", () => {
    expect(superscriptNumber(-17)).toBe("⁻¹⁷");
    expect(superscriptNumber(0)).toBe("⁰");
    expect(superscriptNumber(305)).toBe("³⁰⁵");
  });
});
