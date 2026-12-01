/**
 * commit-and-tag-version updater for `uv.lock`: the project's own version.
 *
 * `uv.lock` embeds the project as a package like any other —
 *
 *     [[package]]
 *     name = "staunlabor"
 *     version = "0.1.18"
 *     source = { virtual = "." }
 *
 * — and CI runs `uv sync --locked` (or `--frozen`), so a release that bumped
 * pyproject.toml and left this behind ships a lock that disagrees with it: keksdose
 * counted sixteen "sync lockfiles to vX" catch-up commits before an updater did it.
 *
 * Anchored to the block whose source is the project itself (`virtual = "."`, or
 * `editable = "."` for a packaged project), not to the first `version =` in the file — a
 * uv lock opens with `version = 1`, the lockfile FORMAT version, which must never move —
 * and not to the app's name, which every app's copy spelt out until the kit's (0.67).
 */
const BLOCK =
  /(\[\[package\]\]\s*\nname = "[^"]+"\s*\nversion = ")([^"]+)("\s*\nsource = \{ (?:virtual|editable) = "\." \})/;

module.exports.readVersion = function (contents) {
  const m = contents.match(BLOCK);
  if (!m) throw new Error('uv.lock: no [[package]] block with source = { virtual = "." } (the project itself)');
  return m[2];
};

module.exports.writeVersion = function (contents, version) {
  if (!BLOCK.test(contents)) {
    throw new Error('uv.lock: no [[package]] block with source = { virtual = "." } (the project itself)');
  }
  return contents.replace(BLOCK, `$1${version}$3`);
};
