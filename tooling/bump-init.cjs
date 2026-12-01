/**
 * commit-and-tag-version updater for a Python package's `__init__.py`: its
 * `__version__ = "…"` line. Shipped as `@eifi1/ui-kit/dist/tooling/bump-init.cjs` (0.67),
 * byte-identical before in keksdose, Kurvenschmiede and Staunlabor. In .versionrc.json:
 *
 *     { "filename": "backend/app/__init__.py",
 *       "updater": "node_modules/@eifi1/ui-kit/dist/tooling/bump-init.cjs" }
 */
module.exports.readVersion = function (contents) {
  const m = contents.match(/__version__\s*=\s*"([^"]+)"/);
  if (!m) throw new Error("__version__ not found in __init__.py");
  return m[1];
};

module.exports.writeVersion = function (contents, version) {
  return contents.replace(/__version__\s*=\s*"[^"]+"/, `__version__ = "${version}"`);
};
