import { afterEach, describe, expect, it, vi } from "vitest";

import { holdTouch, svgPoint } from "../svg-pointer";

const SVG = "http://www.w3.org/2000/svg";

function drawing(viewBox: string | null, box = { left: 10, top: 20, width: 200, height: 100 }): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  if (viewBox !== null) svg.setAttribute("viewBox", viewBox);
  svg.getBoundingClientRect = () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }) as DOMRect;
  return svg;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("svgPoint (0.68)", () => {
  it("lays the view box over the drawing's box where the browser gives no matrix (jsdom)", () => {
    const svg = drawing("-100 0 400 200");
    // The box's middle is the view box's middle; its top-left corner the view box's origin.
    expect(svgPoint(svg, 110, 70)).toEqual([100, 100]);
    expect(svgPoint(svg, 10, 20)).toEqual([-100, 0]);
  });

  it("reads a comma-separated view box too", () => {
    expect(svgPoint(drawing("0,0,20,10"), 210, 120)).toEqual([20, 10]);
  });

  it("is null where neither way can say: no view box, or a box of no size", () => {
    expect(svgPoint(drawing(null), 50, 50)).toBeNull();
    expect(svgPoint(drawing("0 0 0 10"), 50, 50)).toBeNull();
    expect(svgPoint(drawing("0 0 10 10", { left: 0, top: 0, width: 0, height: 0 }), 5, 5)).toBeNull();
  });

  it("takes the screen matrix where the browser has one", () => {
    // A drawing at twice its units, shifted by (10, 20): the inverse matrix undoes both.
    class Point {
      constructor(
        public x: number,
        public y: number,
      ) {}
      matrixTransform(m: { a: number; d: number; e: number; f: number }) {
        return new Point(this.x * m.a + m.e, this.y * m.d + m.f);
      }
    }
    vi.stubGlobal("DOMPoint", Point);
    const svg = drawing("0 0 10 10");
    svg.getScreenCTM = () => ({ inverse: () => ({ a: 0.5, d: 0.5, e: -5, f: -10 }) }) as unknown as DOMMatrix;
    expect(svgPoint(svg, 30, 40)).toEqual([10, 10]);
  });
});

describe("holdTouch (0.68)", () => {
  it("keeps a touch on the handle from scrolling, and lets go on cleanup", () => {
    const handle = document.createElementNS(SVG, "circle");
    const cleanup = holdTouch(handle);
    const first = new Event("touchstart", { cancelable: true });
    handle.dispatchEvent(first);
    expect(first.defaultPrevented).toBe(true);
    cleanup?.();
    const second = new Event("touchstart", { cancelable: true });
    handle.dispatchEvent(second);
    expect(second.defaultPrevented).toBe(false);
  });

  it("does nothing for a handle that is gone (a ref's null)", () => {
    expect(holdTouch(null)).toBeUndefined();
  });
});
