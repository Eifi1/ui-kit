import type { ApiMailBrand, ApiMailParts } from "./api";

/**
 * server-kit's branded mail layout (`eifi1_server_kit.mail._branded_document`, 0.39), in
 * TypeScript, for the designer's live mail: the brand a reader is designing, laid out
 * around a sample mail's words.
 *
 * A COPY, held to the original byte for byte: the release's export carries samples under
 * two brands (`branded_mails` in api.json), and branded-mail.test.ts lays each one out here
 * and compares. A server-kit release that changes the layout fails that test at its sync,
 * which is where this file is brought along. The notification mail's unsubscribe line is
 * left out: the samples have none, so nothing could hold it.
 */

/** Python's `html.escape(s, quote=True)`, the one escape the layout uses. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/** `FALLBACK_LOCALES`: the chain a table is read through when the language has no row. */
export const FALLBACK_LOCALES = ["de-CH", "de", "en"] as const;

const language = (tag: string) => tag.split("-")[0];
const normalise = (tag: string) => tag.trim().toLowerCase().replace(/_/g, "-");

/** `pick_entry`: the row for `locale` and its key, falling back to the language, then the chain. */
export function pickEntry<T>(
  locale: string | null,
  table: Record<string, T>,
  fallback: readonly string[] = FALLBACK_LOCALES,
): [string, T] {
  const byTag = new Map<string, [string, T]>();
  for (const [key, value] of Object.entries(table)) byTag.set(normalise(key), [key, value]);
  const byLanguage = new Map<string, [string, T]>();
  for (const [tag, entry] of byTag) if (!byLanguage.has(language(tag))) byLanguage.set(language(tag), entry);
  const requested = normalise(locale ?? "");
  const chain = requested ? [requested, language(requested)] : [];
  chain.push(...fallback.map((tag) => tag.toLowerCase()));
  for (const tag of chain) {
    const exact = byTag.get(tag);
    if (exact) return exact;
    const byLang = !tag.includes("-") ? byLanguage.get(tag) : undefined;
    if (byLang) return byLang;
  }
  throw new Error(`no row for ${locale} nor any of ${fallback.join(", ")}`);
}

const INK = "#1f2937";
const MUTED = "#64748b";
const CANVAS = "#f4f4f5";
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/** The whole mail document under `brand`, as server-kit sends it. */
export function brandedMailHtml(brand: ApiMailBrand, subject: string, parts: ApiMailParts): string {
  const tag = parts.lang.trim().replace(/_/g, "-");
  const font = escapeHtml(brand.font);
  const head = brand.logo
    ? `<img src="${escapeHtml(brand.logo.url)}" width="${brand.logo.width}"` +
      ` height="${brand.logo.height}" alt="${escapeHtml(brand.name)}"` +
      ' style="display:block;border:0;outline:none;text-decoration:none">'
    : `<span style="font-family:${font};font-size:20px;font-weight:700;color:${INK}">${escapeHtml(brand.name)}</span>`;
  const corners = `border-radius:${brand.button_radius}px`;
  const button =
    `<table ${TABLE}><tr>` +
    `<td style="background:${brand.colour};${corners}">` +
    `<a href="${escapeHtml(parts.link)}" style="display:inline-block;padding:12px 24px;` +
    `font-family:${font};font-size:16px;font-weight:600;line-height:1.25;` +
    `color:${brand.on_colour};text-decoration:none;${corners}">${escapeHtml(parts.cta)}</a>` +
    "</td></tr></table>";
  const small = `margin:0 0 8px;font-family:${font};font-size:12px;line-height:1.5;color:${MUTED}`;
  const linkStyle = `color:${MUTED}`;
  let footer = `<p style="${small}">${escapeHtml(parts.outro)}</p>`;
  if (brand.address.length > 0) {
    footer += `<p style="${small}">` + brand.address.map(escapeHtml).join("<br>") + "</p>";
  }
  const links = Object.keys(brand.links).length > 0 ? pickEntry(tag, brand.links)[1] : [];
  if (links.length > 0) {
    footer +=
      `<p style="${small}">` +
      links
        .map((item) => `<a href="${escapeHtml(item.url)}" style="${linkStyle}">${escapeHtml(item.label)}</a>`)
        .join(" · ") +
      "</p>";
  }
  return (
    `<!doctype html><html lang="${escapeHtml(tag)}"><head><meta charset="utf-8">` +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    `<title>${escapeHtml(subject)}</title></head>` +
    `<body style="margin:0;padding:0;background:${CANVAS}">` +
    `<table ${TABLE} width="100%" style="background:${CANVAS}"><tr>` +
    '<td align="center" style="padding:24px 12px">' +
    `<table ${TABLE} width="600" style="width:100%;max-width:600px;background:#ffffff;` +
    `border-top:4px solid ${brand.colour}">` +
    `<tr><td style="padding:24px 32px 0">${head}</td></tr>` +
    `<tr><td style="padding:24px 32px 8px;font-family:${font};font-size:16px;line-height:1.5;` +
    `color:${INK}"><p style="margin:0 0 16px">${escapeHtml(parts.intro)}</p>` +
    `<p style="margin:0 0 24px">${escapeHtml(parts.body)}</p>${button}</td></tr>` +
    `<tr><td style="padding:24px 32px">${footer}</td></tr>` +
    "</table></td></tr></table></body></html>"
  );
}
