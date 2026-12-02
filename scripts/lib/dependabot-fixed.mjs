/**
 * Whether this checkout already fixes an open Dependabot alert (0.68.1) — server-kit
 * 0.33.1's rule (`dependency_check.fixed_here`), for the kit's own pre-push check.
 *
 * GitHub files an alert against the default branch's lockfile, so it stays open until the
 * fix is merged — and the check refused the very push carrying the fix (0.68.1: minimatch,
 * GHSA-c859-jr93-m5j4, fixed in the lock, the push refused). An alert counts as fixed here
 * when no copy of the package in this checkout's package-lock.json lies in the alert's
 * vulnerable range (GitHub's comma-separated comparators, `>= 7.4.0, <= 11.0.7`), or the
 * package is gone from the lock. A range it cannot read falls back to the first patched
 * version; an unreadable lock is never fixed.
 */

const COMPARATOR = /^\s*(>=|<=|>|<|=)\s*(\S+)\s*$/;

/** A version's release numbers, trailing zeros dropped, a suffix ignored. */
export function versionKey(text) {
  const match = /v?(\d+(?:\.\d+)*)/.exec(String(text).trim());
  const parts = match ? match[1].split(".").map(Number) : [];
  while (parts.length > 0 && parts[parts.length - 1] === 0) parts.pop();
  return parts;
}

function compare(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return Math.sign(d);
  }
  return 0;
}

/** Whether `version` lies in `range`; `null` when the range cannot be read. */
export function inVulnerableRange(version, range) {
  const clauses = String(range)
    .split(",")
    .map((clause) => COMPARATOR.exec(clause));
  if (clauses.length === 0 || clauses.some((clause) => clause === null)) return null;
  const have = versionKey(version);
  return clauses.every(([, op, bound]) => {
    const c = compare(have, versionKey(bound));
    return op === ">=" ? c >= 0 : op === "<=" ? c <= 0 : op === ">" ? c > 0 : op === "<" ? c < 0 : c === 0;
  });
}

/** Every version of `name` package-lock.json resolves, nested copies included; `null`
 *  when the lock cannot be read. */
export function lockVersions(lockText, name) {
  try {
    const packages = JSON.parse(lockText).packages ?? {};
    return Object.entries(packages)
      .filter(([key]) => key === `node_modules/${name}` || key.endsWith(`/node_modules/${name}`))
      .map(([, info]) => info?.version)
      .filter((version) => typeof version === "string");
  } catch {
    return null;
  }
}

/** Whether the alert is fixed by this lock (npm alerts only; any other ecosystem is not). */
export function fixedHere(alert, lockText) {
  const pkg = alert?.dependency?.package ?? {};
  if (pkg.ecosystem !== "npm" || typeof pkg.name !== "string" || !pkg.name) return false;
  const versions = lockText === null ? null : lockVersions(lockText, pkg.name);
  if (versions === null) return false;
  const vulnerability = alert.security_vulnerability ?? {};
  const range = vulnerability.vulnerable_version_range;
  if (typeof range === "string" && range.trim()) {
    const inside = versions.map((version) => inVulnerableRange(version, range));
    if (!inside.includes(null)) return !inside.includes(true);
  }
  const patched = vulnerability.first_patched_version?.identifier;
  if (typeof patched === "string" && patched) {
    return versions.every((version) => compare(versionKey(version), versionKey(patched)) >= 0);
  }
  return false;
}
