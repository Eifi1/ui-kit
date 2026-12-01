/**
 * React's "not wrapped in act()" warning as a test failure (kit round A, A16) — Kurvenschmiede's
 * and Staunlabor's `test/setup.ts`, the same guard in both.
 *
 * React's warning is only a line on the console, and a passing test's console is printed on
 * CI alone: Kurvenschmiede found 1083 of them in 212 passing tests (2026-11-12). Each is a
 * test reading a page that had not finished updating — harmless after its last assertion,
 * a race before one. So the warning is collected, and the test fails on it, naming the
 * component.
 *
 * Framework-free, like the rest of `@eifi1/ui-kit/testing`: the app wires it to its runner.
 *
 * ```ts
 * // test/setup.ts
 * const act = watchActWarnings();
 * afterEach(() => act.assertNone()); // after the teardown that settles the page
 * ```
 *
 * The fix is in the test, never in the guard: wait for what the update shows (`findBy*`,
 * `waitFor`), click through Testing Library, call `settled()` (`/testing/react`) before
 * checking that something is absent.
 */

export interface ActWarningWatch {
  /** The components React warned about since the last call, emptied. */
  take(): string[];
  /** Throws, naming the components, when React warned since the last call. */
  assertNone(): void;
  /** Puts `console.error` back. */
  restore(): void;
}

/** Collect React's act() warnings from `console.error` (which still prints them). */
export function watchActWarnings(): ActWarningWatch {
  const warnings: string[] = [];
  const original = console.error;
  const patched = (...args: unknown[]) => {
    // React passes the component's name as the format's first argument.
    if (typeof args[0] === "string" && args[0].includes("not wrapped in act(")) warnings.push(String(args[1]));
    original(...args);
  };
  console.error = patched;
  return {
    take: () => warnings.splice(0),
    assertNone() {
      const components = warnings.splice(0);
      if (components.length === 0) return;
      throw new Error(
        `React updated ${[...new Set(components)].join(", ")} outside act() in this test: the test read the page ` +
          "before it had finished updating. Wait for what the update shows (findBy*, waitFor), or call settled() " +
          "(@eifi1/ui-kit/testing/react) before checking that something is absent.",
      );
    },
    restore() {
      if (console.error === patched) console.error = original;
    },
  };
}
