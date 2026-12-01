import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { useSettledQuery } from "../settled-query";

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

describe("useSettledQuery (0.67, A19)", () => {
  it("asks once the body held still, keeps the last answer while the next loads, and asks nothing for null", async () => {
    const ask = vi.fn(async (body: { k: number }) => body.k * 10);
    const { result, rerender } = renderHook(
      ({ body }: { body: { k: number } | null }) =>
        useSettledQuery({ body, queryKey: (b) => ["calc", b], ask, settleMs: 20 }),
      { wrapper: wrapper(), initialProps: { body: null as { k: number } | null } },
    );
    rerender({ body: { k: 1 } });
    rerender({ body: { k: 2 } });
    await waitFor(() => expect(result.current.data).toBe(20));
    // The drag that settled on 2: one request, not one per step — and none for the null before it.
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0]![0]).toEqual({ k: 2 });
    rerender({ body: { k: 3 } });
    // While 3 settles and loads, 2's answer stays on screen.
    expect(result.current.data).toBe(20);
    await waitFor(() => expect(result.current.data).toBe(30));
    expect(result.current.isPlaceholderData).toBe(false);
  });
});
