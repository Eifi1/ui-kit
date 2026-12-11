// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SERVER_KIT_API } from "../server-kit/api";
import { brandedMailHtml, escapeHtml, pickEntry } from "../server-kit/branded-mail";

/**
 * The designer's copy of server-kit's branded mail layout, held to the release's own
 * samples byte for byte (server-kit/branded-mail.ts). When a sync brings a release whose
 * layout moved, this fails, and the copy moves with it.
 */

const samples = SERVER_KIT_API.branded_mails ?? [];

describe("the branded mail, as server-kit lays it out", () => {
  it("has the release's samples to be held to, with and without a logo, an address and links", () => {
    expect(samples.length).toBeGreaterThanOrEqual(2);
    expect(samples.some((s) => s.brand.logo && s.brand.address.length && Object.keys(s.brand.links).length)).toBe(true);
    expect(samples.some((s) => s.brand.logo === null && s.brand.address.length === 0)).toBe(true);
  });

  it.each(samples.map((s) => [`${s.id} ${s.locale} (${s.brand.logo ? "logo" : "name"})`, s] as const))(
    "lays out %s byte for byte",
    (_name, sample) => {
      const mail = SERVER_KIT_API.mails.find((m) => m.id === sample.id && m.locale === sample.locale);
      expect(mail?.parts, `${sample.id} ${sample.locale} has its parts`).toBeDefined();
      expect(brandedMailHtml(sample.brand, mail!.subject, mail!.parts!)).toBe(sample.html);
    },
  );

  it("escapes as Python's html.escape does, quotes too", () => {
    expect(escapeHtml(`<a href="x">Ada's & co</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;Ada&#x27;s &amp; co&lt;/a&gt;");
  });

  it("picks a table's row as pick_entry does: the tag, its language, then de-CH, de, en", () => {
    const table = { de: "de", en: "en" };
    expect(pickEntry("de-CH", table)).toEqual(["de", "de"]);
    expect(pickEntry("en-GB", table)).toEqual(["en", "en"]);
    expect(pickEntry("fr", table)).toEqual(["de", "de"]);
    expect(pickEntry("fr", { en: "en" })).toEqual(["en", "en"]);
    expect(() => pickEntry("fr", { it: "it" })).toThrow(/no row/);
  });
});
