/**
 * A route table for the app's HTTP client (kit round A, A16) — Kurvenschmiede's and
 * Staunlabor's `test/api-mock.ts`, nine lines apart.
 *
 * It stubs the client's `get/post/put/patch/delete` — and `request(config)` where the client
 * has it (0.67.1, Kurvenschmiede: the kit's own accounts client sends everything through it) —
 * rather than the app's endpoint module, so
 * a test still runs the real endpoint functions — the paths they build and the shapes they
 * unwrap. A page test that mocked the endpoint module passes with a typo in a URL.
 *
 * Keys are `"<METHOD> <path>"`, matched exactly first, then as a prefix that ends where a path
 * segment (or the query) does — the longest such key wins — so a route mocked at
 * `/sessions/1` answers what is beneath it as well. The boundary is the point: a bare
 * `startsWith` let `/transmissions/1` answer `/transmissions/12` with id 1's body, a page
 * under test showing the wrong row and passing. A route whose value is an Error rejects with
 * it ("this one endpoint fails"); a function answers from the request; anything unmatched
 * rejects loudly — a page quietly rendering an empty state because a request was never
 * mocked proves nothing.
 *
 * Framework-free: pass the runner's `spyOn` (`{ spyOn: vi.spyOn }`) and the runner restores
 * the methods with its other mocks; without it the methods are replaced and `restore()` puts
 * them back — vitest's `restoreMocks` does not, so a test that forgets `restore()` leaves the
 * client stubbed for the next. Say it once in the app's test setup instead of at every call
 * (0.68.1, Staunlabor's seven): `configureMockApi({ spyOn: vi.spyOn })`.
 */

/** An answer with headers as well as a body. A marked class rather than a `{data, headers}`
 *  shape, because a real payload is free to have keys called `data` and `headers`. */
export class MockResponse {
  constructor(
    readonly data: unknown,
    readonly headers: Record<string, string> = {},
  ) {}
}

/** A route's answer: a body, a {@link MockResponse}, an Error to reject with, or a function
 *  of the request answering one of those. */
export type MockRoute =
  unknown | ((request: { method: string; url: string; body?: unknown; config?: unknown }) => unknown);

/** `"<METHOD> <path>"` → its answer. */
export type MockApiRoutes = Record<string, MockRoute>;

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
type Method = (typeof METHODS)[number];

/** The client, structurally: axios's instance fits as is. `request(config)` is stubbed when
 *  the client has one. */
export type MockableClient = { [M in Method]: (...args: never[]) => unknown } & {
  request?: (...args: never[]) => unknown;
};

/** A runner's `spyOn`, structurally — vitest's and jest's fit. */
export type SpyOn = (object: never, method: never) => { mockImplementation(implementation: never): unknown };

export interface MockApiOptions {
  /** The runner's `spyOn`, so it restores the methods with its other mocks. */
  spyOn?: SpyOn;
}

export interface MockApi {
  /** Every request the client was asked for, in order. */
  calls: Array<{ method: string; url: string; body?: unknown }>;
  /** Puts the client's methods back (a no-op under the runner's `spyOn`, which restores them). */
  restore(): void;
}

/** What every {@link mockApi} call takes unless it says otherwise ({@link configureMockApi}). */
let defaults: MockApiOptions = {};

/**
 * The options every later {@link mockApi} call takes unless it passes its own — once, in the
 * app's test setup file (0.68.1, Staunlabor):
 *
 *     import { vi } from "vitest";
 *     import { configureMockApi } from "@eifi1/ui-kit/testing";
 *     configureMockApi({ spyOn: vi.spyOn });
 *
 * so every `mockApi(api, routes)` stubs through the runner's `spyOn`, and the runner's
 * `restoreMocks` puts the client back after each test. Replaces what an earlier call set;
 * `configureMockApi({})` goes back to stubbing directly.
 */
export function configureMockApi(options: MockApiOptions): void {
  defaults = { ...options };
}

/** `mockApi(api, routes)` — see the module. */
export function mockApi(client: MockableClient, routes: MockApiRoutes, own: MockApiOptions = {}): MockApi {
  const options: MockApiOptions = { ...defaults, ...own };
  const calls: MockApi["calls"] = [];
  const lookup = (method: string, url: string): unknown => {
    const key = `${method} ${url}`;
    if (Object.prototype.hasOwnProperty.call(routes, key)) return routes[key];
    const prefix = Object.keys(routes)
      .filter((candidate) => key.startsWith(`${candidate}/`) || key.startsWith(`${candidate}?`))
      .sort((a, b) => b.length - a.length)[0];
    return prefix === undefined ? undefined : routes[prefix];
  };
  const respond = async (method: string, url: string, body: unknown, config: unknown) => {
    calls.push(body === undefined ? { method, url } : { method, url, body });
    let answer = lookup(method, url);
    if (typeof answer === "function") answer = (answer as (r: object) => unknown)({ method, url, body, config });
    if (answer === undefined) throw new Error(`No mock for ${method} ${url}`);
    if (answer instanceof Error) throw answer;
    // Headers always, even empty: axios callers read them, and an undefined
    // `response.headers` throws somewhere far from the cause.
    if (answer instanceof MockResponse) return { data: answer.data, headers: answer.headers, status: 200 };
    return { data: answer, headers: {}, status: 200 };
  };
  const handler = (method: string) => {
    const withBody = method === "POST" || method === "PUT" || method === "PATCH";
    return async (url: string, ...rest: unknown[]) =>
      respond(method, url, withBody ? rest[0] : undefined, withBody ? rest[1] : rest[0]);
  };
  // axios's `request(config)`: the method (GET by default), the URL and the body from the config.
  const request = async (config: { method?: string; url?: string; data?: unknown } = {}) =>
    respond((config.method ?? "get").toUpperCase(), config.url ?? "", config.data, config);
  const stubbed: Array<[name: Method | "request", implementation: unknown]> = METHODS.map((name) => [
    name,
    handler(name.toUpperCase()),
  ]);
  if (typeof client.request === "function") stubbed.push(["request", request]);
  const undo: Array<() => void> = [];
  for (const [name, implementation] of stubbed) {
    if (options.spyOn) {
      options.spyOn(client as never, name as never).mockImplementation(implementation as never);
    } else {
      const previous = (client as Record<string, unknown>)[name];
      (client as Record<string, unknown>)[name] = implementation;
      undo.push(() => {
        (client as Record<string, unknown>)[name] = previous;
      });
    }
  }
  return {
    calls,
    restore() {
      for (const step of undo.splice(0)) step();
    },
  };
}
