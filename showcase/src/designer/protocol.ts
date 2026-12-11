import type { TextSize, ThemeMode } from "@eifi1/ui-kit";
import type { Design, LogoFile } from "./design";

/**
 * What the designer page and its preview frame say to each other. The frame is this same
 * showcase loaded with `?design-frame` (main.tsx), so both sides are one origin, and each
 * side takes a message only from the other: `origin` is this page's and `source` the
 * window it expects.
 */

export type DesignScreen = "app" | "sign-in";

export interface FrameState {
  design: Design;
  logo: LogoFile | null;
  mode: ThemeMode;
  contrast: "standard" | "more";
  textSize: TextSize;
  screen: DesignScreen;
}

export type ToFrame =
  | { type: "design-state"; state: FrameState }
  /** A typeface file, read in the browser, for `FontFace`; sent once per file, not per change. */
  | { type: "design-font"; family: string; data: ArrayBuffer | null };

export type FromFrame = { type: "design-frame-ready" };

export const FRAME_PARAM = "design-frame";

/** The frame's URL: this page, with the parameter main.tsx looks for. */
export function frameUrl(): string {
  return `${window.location.pathname}?${FRAME_PARAM}=1#/`;
}

export function isDesignFrame(): boolean {
  try {
    return new URLSearchParams(window.location.search).has(FRAME_PARAM);
  } catch {
    return false;
  }
}

export function isToFrame(data: unknown): data is ToFrame {
  const type = (data as { type?: unknown } | null)?.type;
  return type === "design-state" || type === "design-font";
}

export function isFromFrame(data: unknown): data is FromFrame {
  return (data as { type?: unknown } | null)?.type === "design-frame-ready";
}
