import type { HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CloudOff, RefreshCw } from "lucide-react";

import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { LoadingState } from "./loading-state";
import { DEFAULT_QUERY_STATE_LABELS } from "./query-state-labels";
import { Skeleton } from "./skeleton";

/**
 * What a screen shows while its read is not answering and it has nothing to draw (kit round A,
 * A17) — keksdose's `QueryState` and `CardPending`, kastlan's `useQueryGate`, and the kit's own
 * feedback page, which had re-implemented it.
 *
 * Every screen that wrote its own branch collapsed three situations into two renders, a
 * spinner or the empty state. So a server that was down told the reader their rules did not
 * exist, inviting them to make again what they had; and a device on a train watched a spinner
 * that could not end, because `networkMode: "offlineFirst"` PAUSES a retry rather than failing
 * it. Three branches, deliberately apart:
 *
 *  - **paused** — the read waits for the network: the only case where "You're offline" is
 *    true. No button: it loads by itself once the connection is back.
 *  - **error** — the server refused or failed: its own card, with a Try again that asks again.
 *  - **pending** — an ordinary first load: the spinner (a skeleton in a card).
 *
 * A paused read is also pending; offline is the more useful of the two, so it goes first.
 */

/** The words of `QueryState` and `CardPending` — the `queryState` namespace. */
export interface QueryStateLabels {
  /** The offline card's title. */
  offlineTitle: string;
  /** Under it: the read waits for the network and loads by itself. */
  offlineHint: string;
  /** The server answered with a failure. */
  failed: string;
  /** The button that asks again. */
  retry: string;
}

export { DEFAULT_QUERY_STATE_LABELS };

/** What the components read of a query — TanStack Query's result fits as is. */
export interface QueryStateQuery {
  isPending: boolean;
  /** Waiting for the network (TanStack's `isPaused`). */
  isPaused?: boolean;
  isError: boolean;
  refetch: () => unknown;
}

/**
 * Whether a read is not ready to be drawn: pending, paused or failed — the exact question
 * {@link QueryState} answers with a card, so a screen's early return and the card cannot
 * drift: `if (isQueryUnready(q)) return <QueryState query={q} />`. A screen that keeps what it
 * has on a failed refetch gates on its data instead (`q.data === undefined`).
 */
export function isQueryUnready(query: Pick<QueryStateQuery, "isPending" | "isPaused" | "isError">): boolean {
  return query.isPending || query.isPaused === true || query.isError;
}

export interface UnreadyCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Which card. */
  state: "offline" | "failed";
  /** The failed card's Try again. */
  onRetry: () => void;
  /** `box` stands in for a section; `inline` sits inside a frame of its own (a table's empty
   *  row, a conversation). */
  variant?: "box" | "inline";
  labels?: LabelOverride<QueryStateLabels>;
}

/**
 * The offline card or the failed one, for a read that is not a TanStack query (the kit's
 * feedback page's thread, a store of the app's own). {@link QueryState} draws it.
 */
export function UnreadyCard({ state, onRetry, variant = "box", labels: overrides, ...rest }: UnreadyCardProps) {
  const labels = useKitLabels("queryState", DEFAULT_QUERY_STATE_LABELS, overrides);
  if (state === "offline") {
    return (
      <EmptyState
        {...rest}
        variant={variant}
        icon={<CloudOff />}
        title={labels.offlineTitle}
        hint={labels.offlineHint}
        data-query-state="offline"
      />
    );
  }
  return (
    <EmptyState
      {...rest}
      variant={variant}
      icon={<AlertTriangle />}
      title={labels.failed}
      data-query-state="failed"
      action={
        <Button type="button" variant="secondary" size={variant === "inline" ? "sm" : undefined} onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden />
          {labels.retry}
        </Button>
      }
    />
  );
}

export interface QueryStateProps {
  query: QueryStateQuery;
  /** `box` (default) stands in for a section; `inline` sits inside a frame of its own. */
  variant?: "box" | "inline";
  labels?: LabelOverride<QueryStateLabels>;
  /** Drawn when the read is ready. Optional, and usually left out: wrapping does not narrow
   *  `query.data`, so a screen keeps its own early return ({@link isQueryUnready}). */
  children?: ReactNode;
}

/**
 * A page-sized read with nothing to draw: offline, failed with a Try again, or the spinner
 * (`LoadingState`, its words for a screen reader only). `children` when it is ready.
 */
export function QueryState({ query, variant = "box", labels, children = null }: QueryStateProps) {
  if (query.isPaused)
    return <UnreadyCard state="offline" onRetry={() => void query.refetch()} variant={variant} labels={labels} />;
  if (query.isError)
    return <UnreadyCard state="failed" onRetry={() => void query.refetch()} variant={variant} labels={labels} />;
  if (query.isPending) return <LoadingState compact labelVisibility="sr-only" />;
  return <>{children}</>;
}

export interface CardPendingProps {
  query: Omit<QueryStateQuery, "isPending">;
  /** The card's own offline sentence (its subject: "The pyramid needs a connection."). Default
   *  the kit's hint. */
  offline?: ReactNode;
  /** The card's own failure sentence. Default the kit's. */
  failed?: ReactNode;
  /** The skeleton's lines while it loads. Default 4. */
  lines?: number;
  labels?: LabelOverride<QueryStateLabels>;
}

/**
 * A card's body while its read has nothing to draw — the card's frame (its title and intro)
 * stays standing around it: one quiet line offline, a line and a small Try again on a failure,
 * else a skeleton. keksdose's `CardPending` (its food pyramid, a list's breakdown).
 */
export function CardPending({ query, offline, failed, lines = 4, labels: overrides }: CardPendingProps) {
  const labels = useKitLabels("queryState", DEFAULT_QUERY_STATE_LABELS, overrides);
  if (query.isPaused) {
    return (
      <p className="text-sm text-secondary" data-query-state="offline">
        {offline ?? labels.offlineHint}
      </p>
    );
  }
  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center gap-3" data-query-state="failed">
        <p className="text-sm text-secondary">{failed ?? labels.failed}</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void query.refetch()}>
          <RefreshCw className="size-4" aria-hidden />
          {labels.retry}
        </Button>
      </div>
    );
  }
  return <Skeleton lines={lines} />;
}
