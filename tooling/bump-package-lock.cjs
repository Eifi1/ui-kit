/**
 * commit-and-tag-version updater for `package-lock.json`: every copy of the root's
 * version.
 *
 * npm writes the root's version at the top (`version`), at `packages[""].version`, and —
 * in a workspace repo whose workspaces are bumped with it (keksdose's, Kurvenschmiede's
 * and Staunlabor's `frontend`) — at `packages["<workspace>"].version`. A release bumped
 * none of them. The workspaces are the ones the lock's root lists
 * (`packages[""].workspaces`); nothing else is touched: dependencies such as
 * `@eifi1/ui-kit` keep their own versions. Each app named `frontend` by hand until the
 * kit's (0.67).
 *
 * `readVersions` names every copy for `eifi1-version-sync`, which holds them to the rest.
 */
function places(lock) {
  const workspaces = lock.packages?.[""]?.workspaces;
  const names = Array.isArray(workspaces) ? workspaces : [];
  return ["", ...names].filter((name) => lock.packages?.[name]);
}

module.exports.readVersion = function (contents) {
  return JSON.parse(contents).version;
};

module.exports.readVersions = function (contents) {
  const lock = JSON.parse(contents);
  return [
    ["", lock.version],
    ...places(lock).map((name) => [`packages[${name === "" ? '""' : name}]`, lock.packages[name].version]),
  ];
};

module.exports.writeVersion = function (contents, version) {
  const lock = JSON.parse(contents);
  lock.version = version;
  for (const name of places(lock)) lock.packages[name].version = version;
  // npm writes the file with two-space indent and a trailing newline.
  return `${JSON.stringify(lock, null, 2)}\n`;
};
