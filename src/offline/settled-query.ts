import { keepPreviousData, useQuery, type QueryKey } from "@tanstack/react-query";

import { useDebounce } from "../hooks/use-debounce";

/**
 * A server's answer to a page's inputs, once they have held still (0.67, kit round A, A19) —
 * Staunlabor's `useSettledQuery`, which Kurvenschmiede writes inline three times.
 *
 * For a page whose every number comes from the server while the browser holds the inputs and
 * draws: a request per pause rather than per slider step, and the last answer stays on screen
 * while the next is in flight (`keepPreviousData`), so a reader drags a slider against the
 * curve it is changing. A `null` body asks for nothing.
 *
 * In `@eifi1/ui-kit/offline`, the entry that holds TanStack Query as an optional peer.
 */
export interface SettledQueryOptions<Body, Answer> {
  /** The inputs; `null` asks for nothing. */
  body: Body | null;
  /** The answer's key for a body — the settled one. */
  queryKey: (body: Body | null) => QueryKey;
  /** The request. */
  ask: (body: Body, signal: AbortSignal) => Promise<Answer>;
  /** How long the inputs hold still before it asks, in ms. Default 150. */
  settleMs?: number;
}

export function useSettledQuery<Body, Answer>({
  body,
  queryKey,
  ask,
  settleMs = 150,
}: SettledQueryOptions<Body, Answer>) {
  // Keyed by the body's JSON, so an equal body built anew on every render does not restart
  // the wait.
  const settled = useDebounce(body, settleMs, { key: JSON.stringify(body) });
  return useQuery({
    queryKey: queryKey(settled),
    queryFn: ({ signal }) => ask(settled as Body, signal),
    enabled: settled !== null,
    placeholderData: keepPreviousData,
  });
}
