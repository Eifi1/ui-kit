/**
 * A pointer on a drawing the reader drags in (0.68): where it is in the drawing's own units,
 * and a handle a finger can take on a phone. Staunlabor's `svg-point.ts` and `grab.ts`, used by
 * 25 of its drawings; Kurvenschmiede's pole plane and keksdose's image cropper measure the
 * bounding box by hand instead, which is wrong wherever the drawing's aspect differs from its
 * box.
 */

/**
 * A pointer in a drawing's own units: where a finger or the mouse is, in the SVG's user space
 * (its view box, y down).
 *
 * Every browser gives the screen-to-drawing matrix (`getScreenCTM`), and that is the answer
 * wherever the drawing's aspect differs from its box (`preserveAspectRatio` letterboxing it).
 * Where there is none (jsdom, so the tests), the view box is laid over the drawing's bounding
 * box, which is right for a drawing that keeps its aspect across its box. Nine of
 * Staunlabor's drawings wrote this out by hand, each with its view box spelt a second time in
 * the fallback, and one had no fallback at all, so its drag did nothing under test.
 *
 * It returns the point as the SVG has it; a drawing whose y points up flips it itself. Null
 * where neither way can say: no matrix and a box of no size, or no usable view box.
 */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): [x: number, y: number] | null {
  const matrix = svg.getScreenCTM?.();
  if (matrix) {
    const p = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return [p.x, p.y];
  }
  const view = viewBoxOf(svg);
  const box = svg.getBoundingClientRect();
  if (!view || !box.width || !box.height) return null;
  return [
    view.x + ((clientX - box.left) / box.width) * view.width,
    view.y + ((clientY - box.top) / box.height) * view.height,
  ];
}

/** The view box, from the DOM where it has one, else from the attribute (jsdom does not
 *  parse it). */
function viewBoxOf(svg: SVGSVGElement): { x: number; y: number; width: number; height: number } | null {
  const parsed = svg.viewBox?.baseVal;
  if (parsed && parsed.width && parsed.height) return parsed;
  const numbers = (svg.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (numbers.length !== 4 || numbers.some((n) => !Number.isFinite(n))) return null;
  const [x, y, width, height] = numbers;
  return width && height ? { x, y, width, height } : null;
}

const stay = (event: Event) => event.preventDefault();

/**
 * A handle in a drawing that a finger can take on a phone, while a swipe anywhere else on the
 * drawing still scrolls the page. Use it as the handle's `ref` (`<circle ref={holdTouch} …>`);
 * React 19 runs the cleanup it returns.
 *
 * `touch-action: none` on the whole drawing would catch every swipe that starts on it, and on
 * a phone a drawing is most of the screen. On the handle alone it does nothing: Chrome ignores
 * `touch-action` on an SVG element inside the drawing (Staunlabor, tested 2026-11-20: the page
 * scrolled under the finger). So the handle stops its own touches from scrolling, in a
 * `touchstart` listener that must not be passive, which React's own are. Pointer events still
 * arrive, and do the dragging.
 */
export function holdTouch(handle: Element | null): (() => void) | undefined {
  if (!handle) return undefined;
  handle.addEventListener("touchstart", stay, { passive: false });
  return () => handle.removeEventListener("touchstart", stay);
}
