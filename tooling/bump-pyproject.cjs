/**
 * commit-and-tag-version updater for `pyproject.toml`: the first `version = "…"` at the
 * start of a line, which is `[project]`'s. Shipped as
 * `@eifi1/ui-kit/dist/tooling/bump-pyproject.cjs` (0.67), byte-identical before in
 * keksdose, Kurvenschmiede and Staunlabor.
 */
module.exports.readVersion = function (contents) {
  const m = contents.match(/^version\s*=\s*"([^"]+)"/m);
  if (!m) throw new Error("version line not found in pyproject.toml");
  return m[1];
};

module.exports.writeVersion = function (contents, version) {
  return contents.replace(/^version\s*=\s*"[^"]+"/m, `version = "${version}"`);
};
