import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { IntegerField, NumberField } from "../number-field";

/**
 * `onCommit` typed by `nullable` (0.67, kit round A, A18): a field that is not `nullable`
 * never commits `null`, so a `(next: number) => void` fits it — Kurvenschmiede and
 * Staunlabor wrapped every field in `if (next !== null)` for the type alone. The
 * `@ts-expect-error` lines are checked by `tsc` (npm run typecheck).
 */
describe("NumberField onCommit's type", () => {
  it("takes a number handler without nullable, and wants null handled with it", () => {
    const committed: number[] = [];
    const onNumber = (next: number) => void committed.push(next);
    render(
      <>
        <NumberField label="Speed" value={1} onCommit={onNumber} />
        <IntegerField label="Teeth" value={1} onCommit={onNumber} />
        <NumberField label="Limit" value={1} nullable onCommit={(next: number | null) => void next} />
        {/* @ts-expect-error — a nullable field commits null, which a number handler cannot take */}
        <NumberField label="Wrong" value={1} nullable onCommit={onNumber} />
      </>,
    );
    const speed = screen.getByRole("textbox", { name: "Speed" });
    fireEvent.change(speed, { target: { value: "42" } });
    fireEvent.blur(speed);
    expect(committed).toEqual([42]);
  });
});
