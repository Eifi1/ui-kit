import { useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { readStored, removeStored, writeStored } from "../lib/safe-storage";

/**
 * A page that looks the way it was left (0.68, lifted from keksdose's
 * `use-persisted-search-params.ts`, feedback #4 "page revisiting"): the last search params a
 * person left a page with are kept, and put back when they come back to it with none of
 * their own — the same filters, sort, range and page. It helps exactly where the view is in
 * the URL already ({@link useSearchParamState} and its siblings, a URL-synced DataTable).
 *
 * The rules, each from a bug keksdose had:
 *
 * - **Only an arrival with no params is restored.** Any param the person came with — a deep
 *   link, an in-app link that sets a filter — wins and is left alone.
 * - **The saved view follows every change, an empty one included** (#423/#425): clearing
 *   every filter forgets the view, so coming back shows everything. The one empty set that
 *   must NOT be saved is the arrival's own while the restore's navigation is still in
 *   flight (a StrictMode double effect, a redirect that wins the race) — writing it would
 *   wipe the very view being restored.
 * - **An arrival with only `exclude`d params keeps the saved view.** `?row=<id>` is how
 *   other pages link to one row; it is not restored over and not a person clearing their
 *   filters, so the first save pass must not compute "nothing" and delete the view — one
 *   such link once cost a whole remembered register.
 * - **`exclude` is for transient actions** — an open dialog, an expanded row, a deep-link
 *   target: never saved, never restored, so a revisit does not reopen a form.
 *
 * The storage is the app's: `localStorage` by default, or the `Storage` handed over — a
 * page-memory one ({@link createMemoryStorage}) on a shared computer, where a remembered
 * free-text search and the previous person's account ids must not outlive the session.
 * Forget them on sign-out with {@link forgetRememberedSearchParams}; register the prefix
 * with {@link registerDeviceSetting} (`kind: "view"`) to have "Reset this device's
 * settings" forget them too.
 */

export interface RememberedSearchParamsOptions {
  /** Params that are view ACTIONS, not view state (`"row"`, `"action"`): never saved, never
   *  restored. An arrival carrying only these keeps the saved view. */
  exclude?: readonly string[];
  /** Where the view is kept. Default `localStorage`. Read once a page visit, on mount. */
  storage?: Storage;
}

/**
 * Remember this page's search params under `storageKey` and restore them on a param-less
 * visit (see the module note for the rules). One key per page —
 * `"myapp.pageParams.transactions"` — so each page keeps its own view. Requires a
 * react-router Router; a restore is a `replace` navigation, so Back never lands on the bare
 * URL.
 */
export function useRememberedSearchParams(storageKey: string, options: RememberedSearchParamsOptions = {}): void {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // `exclude` and `storage` are usually inline values (a new identity each render): held in
  // refs so the effects do not churn. Seeded with the first values, which is all the
  // mount-time restore needs; mirrored in an effect, never during render.
  const excludeRef = useRef<readonly string[]>(options.exclude ?? []);
  const storageRef = useRef<Storage | undefined>(options.storage);
  useEffect(() => {
    excludeRef.current = options.exclude ?? [];
    storageRef.current = options.storage;
  });
  const restored = useRef(false);
  // True from the restore's navigate until the restored params land in `params`. An empty
  // set means two different things depending on WHY it is empty, and only this tells them
  // apart: while set, it is the arrival (not to be saved); once cleared, it is the person
  // clearing their filters (to be saved as such).
  const restoring = useRef(false);

  // Restore once, on mount. A passive effect, so the router applies the navigate reliably
  // on a fresh load; the ref makes StrictMode's second run and every later change a no-op.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const exclude = excludeRef.current;
    const arrived = [...params.keys()];
    if (arrived.length > 0) {
      // A deep link wins. One with only excluded params latches `restoring`, so the first
      // save pass does not delete the view for an empty set it was never asked to save.
      if (arrived.every((key) => exclude.includes(key))) restoring.current = true;
      return;
    }
    const saved = readStored(storageKey, storageRef.current);
    if (!saved) return;
    const next = new URLSearchParams(saved);
    for (const key of exclude) next.delete(key);
    const search = next.toString();
    if (!search) return;
    restoring.current = true;
    navigate({ pathname: location.pathname, search }, { replace: true });
    // Mount-only: the restore decides once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save on every change, once the restore has decided.
  useEffect(() => {
    if (!restored.current) return;
    const next = new URLSearchParams(params);
    for (const key of excludeRef.current) next.delete(key);
    const text = next.toString();
    if (restoring.current) {
      // The same commit as the restore (and once more under StrictMode), before its
      // navigate has landed: `params` is still the arrival's empty set. Skip until
      // something non-empty shows up — the restored params, or a filter set meanwhile.
      if (!text) return;
      restoring.current = false;
    }
    // An empty set is a real state ("show everything"): the entry goes rather than "".
    writeStored(storageKey, text || null, storageRef.current);
  }, [params, storageKey]);
}

/**
 * Forget every view {@link useRememberedSearchParams} kept under a key that starts with
 * `prefix` — on sign-out, before the next person opens a page with a bare URL. In
 * `localStorage`, or the `Storage` handed over. Never throws: blocked storage kept nothing.
 */
export function forgetRememberedSearchParams(prefix: string, storage?: Storage): void {
  const keys: string[] = [];
  try {
    const area = storage ?? window.localStorage;
    // Collect first, remove after: removing while walking shifts the indices.
    for (let i = 0; i < area.length; i++) {
      const key = area.key(i);
      if (key?.startsWith(prefix)) keys.push(key);
    }
  } catch {
    return; // no storage, or blocked: nothing was kept
  }
  for (const key of keys) removeStored(key, storage);
}
