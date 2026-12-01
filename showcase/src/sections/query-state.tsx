import { useState } from "react";
import {
  Card,
  CardPending,
  DEFAULT_API_FAILURE_LABELS,
  QueryState,
  ToggleGroup,
  UnreadyCard,
  describeApiFailure,
  isQueryUnready,
  useDescribeApiFailure,
} from "@eifi1/ui-kit";
import { Example, Note, OutTable, code } from "../lib/section";

/**
 * 0.67 (kit round A, A17): a read with nothing to draw — offline, failed with a Try again,
 * loading — never the empty state. keksdose's QueryState and CardPending, kastlan's query gate.
 */

type Read = "pending" | "paused" | "error" | "ready";

const READS: { value: Read; label: string }[] = [
  { value: "pending", label: "Loading" },
  { value: "paused", label: "Offline" },
  { value: "error", label: "Failed" },
  { value: "ready", label: "Ready" },
];

export function QueryState067Demo() {
  const [read, setRead] = useState<Read>("error");
  const [retries, setRetries] = useState(0);
  const query = {
    isPending: read === "pending" || read === "paused",
    isPaused: read === "paused",
    isError: read === "error",
    refetch: () => setRetries((n) => n + 1),
  };
  return (
    <Example
      label="QueryState, CardPending — a read with nothing to draw"
      hint="offline (paused), failed with Try again, or loading — never the empty state, which would say there is nothing"
    >
      <ToggleGroup<Read> aria-label="The read" value={read} onChange={setRead} options={READS} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          {isQueryUnready(query) ? (
            <QueryState query={query} />
          ) : (
            <p className="text-sm text-secondary">Three rules: Groceries, Rent, Savings.</p>
          )}
        </div>
        <Card className="p-4">
          <p className="mb-2 text-sm font-medium">Food pyramid</p>
          {read === "ready" ? (
            <p className="text-sm text-secondary">Vegetables 42 %, grains 31 %, …</p>
          ) : (
            <CardPending query={query} failed="The pyramid did not load." />
          )}
        </Card>
      </div>
      <div className="mt-3 rounded-md border border-subtle px-3">
        <UnreadyCard state="offline" variant="inline" onRetry={() => undefined} />
      </div>
      <Note>
        Try again asked {retries} {retries === 1 ? "time" : "times"}. Gate the screen on {code("isQueryUnready(q)")} and
        draw {code("<QueryState query={q} />")} there; a card keeps its title around {code("<CardPending>")}.{" "}
        {code("UnreadyCard")} is the same card for a read that is not a TanStack query.
      </Note>
    </Example>
  );
}

/** What axios rejects with for an answer. */
const answer = (status: number, data?: unknown, url = "/api/rules") =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    config: { url },
    response: { status, data, headers: {} },
  });

const field = (name: string) => ({ loc: ["body", "rules", 0, name], msg: "Field required" });

export function ApiFailure067Demo() {
  // The provider's words — this page's language — as an app's toast would say them.
  const describe = useDescribeApiFailure();
  const L = DEFAULT_API_FAILURE_LABELS;
  return (
    <Example
      label="describeApiFailure — a failed API request as one sentence"
      hint="offline vs a timeout, the session's end, the server's fault with its reference, a 422's fields, the server's own words"
    >
      <OutTable
        rows={[
          [
            "no answer (axios ERR_NETWORK)",
            describe(Object.assign(new Error("Network Error"), { isAxiosError: true })),
          ],
          ["ECONNABORTED", describe(Object.assign(new Error("timeout"), { isAxiosError: true, code: "ECONNABORTED" }))],
          ["401 on /api/rules", describe(answer(401, { detail: "Invalid token" }))],
          ["401 on /auth/login", describe(answer(401, { detail: "Wrong password" }, "/auth/login"))],
          ['500 {error_id: "e-7f3a"}', describe(answer(500, { detail: "Internal Server Error", error_id: "e-7f3a" }))],
          ["422, five fields missing", describe(answer(422, { detail: ["a", "b", "c", "d", "e"].map(field) }))],
          ['400 {detail: "Too fast to stop here."}', describe(answer(400, { detail: "Too fast to stop here." }))],
          ["409", describe(answer(409))],
          [
            '409 {code: "share_invite_self"} with appCode',
            describeApiFailure(answer(409, { code: "share_invite_self" }), L, {
              appCode: () => "You can’t invite yourself.",
            }),
          ],
          ['new Error("locked"), fallback', describe(new Error("locked"), "Could not save the rule.")],
        ]}
      />
      <Note>
        {code("useDescribeApiFailure()")} reads the provider&apos;s {code("apiFailure")} and {code("billing")} words;{" "}
        {code("describeApiFailure(error, labels, options)")} is the same outside a component. Account refusals stay{" "}
        {code("describeAccountFailure")}&apos;s.
      </Note>
    </Example>
  );
}
