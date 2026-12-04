/**
 * The browser APIs jsdom does not have and a page reaches on mount (kit round A, A16):
 * Kurvenschmiede's and Staunlabor's `test/setup.ts`, the same four stubs, and keksdose's own.
 *
 *  - `Element.prototype.scrollIntoView` — jsdom implements no scrolling, so a component that
 *    scrolls something into view on mount threw rather than failed an assertion;
 *  - `HTMLCanvasElement.prototype.getContext` → `null`, quietly — jsdom says "not
 *    implemented" on the console for every call, and a chart or three.js takes the `null`
 *    as the "no canvas" branch it is;
 *  - `URL.createObjectURL` / `revokeObjectURL` — a counter stands in for the URL: jsdom ≥ 30.1
 *    reads its own Blob storage and throws on a `File` a test builds with Node's;
 *  - a passive `ResizeObserver` where there is none (recharts' ResponsiveContainer before 3.11
 *    needs one to mount). It reports nothing, so a chart under it draws nothing; a test that
 *    wants one drawn sizes it with `stubResizeObserver().resize`.
 *
 * Framework-free: returns its undo. Call it once in the app's test setup.
 */
export function stubJsdomGaps(): () => void {
  const undo: Array<() => void> = [];
  const replace = <T extends object, K extends keyof T>(target: T, key: K, value: T[K]) => {
    const had = Object.prototype.hasOwnProperty.call(target, key);
    const previous = target[key];
    target[key] = value;
    undo.push(() => {
      if (had) target[key] = previous;
      else delete target[key];
    });
  };
  if (typeof Element !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
    replace(Element.prototype, "scrollIntoView", () => undefined);
  }
  if (typeof HTMLCanvasElement !== "undefined") {
    replace(HTMLCanvasElement.prototype, "getContext", (() => null) as unknown as HTMLCanvasElement["getContext"]);
  }
  let urls = 0;
  replace(URL, "createObjectURL", () => `blob:test/${++urls}`);
  replace(URL, "revokeObjectURL", () => undefined);
  if (typeof globalThis.ResizeObserver !== "function") {
    class PassiveResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    replace(globalThis, "ResizeObserver", PassiveResizeObserver as unknown as typeof ResizeObserver);
  }
  return () => {
    for (const step of undo.splice(0).reverse()) step();
  };
}
