import { afterEach, describe, expect, it } from "vitest";
import { deviceSettings } from "../../lib/device-settings";
import { createPresentationModeStore } from "../presentation-mode";

/**
 * Presentation mode (0.68, keksdose's ui-prefs-store and app.css, feedback #286): the class
 * on <html> before the first paint and on every change, the persisted value, the old value
 * an app moves from, and the device reset it stays out of.
 */

const html = () => document.documentElement;

afterEach(() => {
  localStorage.clear();
  html().classList.remove("demo-mode");
});

describe("createPresentationModeStore", () => {
  it("puts the class on <html> on every change, and takes it off", () => {
    const { usePresentationMode } = createPresentationModeStore("test-presentation-a");
    expect(usePresentationMode.getState().on).toBe(false);
    usePresentationMode.getState().setOn(true);
    expect(html().classList.contains("demo-mode")).toBe(true);
    usePresentationMode.getState().toggle();
    expect(html().classList.contains("demo-mode")).toBe(false);
    usePresentationMode.setState({ on: true });
    expect(html().classList.contains("demo-mode")).toBe(true);
  });

  it("persists the switch, and applies the stored value before the first paint", () => {
    localStorage.setItem("test-presentation-b", JSON.stringify({ state: { on: true }, version: 1 }));
    const { usePresentationMode, applyPersistedPresentationMode } = createPresentationModeStore("test-presentation-b");
    // Created: read synchronously, nothing on <html> yet — the entry point applies it.
    expect(usePresentationMode.getState().on).toBe(true);
    expect(html().classList.contains("demo-mode")).toBe(false);
    expect(applyPersistedPresentationMode()).toBe(true);
    expect(html().classList.contains("demo-mode")).toBe(true);

    usePresentationMode.getState().setOn(false);
    expect(JSON.parse(localStorage.getItem("test-presentation-b") ?? "null")).toEqual({
      state: { on: false },
      version: 1,
    });
  });

  it("reads an app's old value for a device with nothing stored yet, and only then", () => {
    const fresh = createPresentationModeStore("test-presentation-c", { initial: () => true });
    expect(fresh.usePresentationMode.getState().on).toBe(true);

    localStorage.setItem("test-presentation-d", JSON.stringify({ state: { on: false }, version: 1 }));
    const stored = createPresentationModeStore("test-presentation-d", { initial: () => true });
    expect(stored.usePresentationMode.getState().on).toBe(false);

    const throwing = createPresentationModeStore("test-presentation-e", {
      initial: () => {
        throw new Error("blocked storage");
      },
    });
    expect(throwing.usePresentationMode.getState().on).toBe(false);
  });

  it("reads a stored value that is not a boolean as the default", () => {
    localStorage.setItem("test-presentation-f", JSON.stringify({ state: { on: "yes" }, version: 1 }));
    expect(createPresentationModeStore("test-presentation-f").usePresentationMode.getState().on).toBe(false);
  });

  it("stays out of the device reset: a mask, not a look (§11.6 decision 6)", () => {
    createPresentationModeStore("test-presentation-g");
    expect(deviceSettings().some((entry) => entry.key === "test-presentation-g")).toBe(false);
  });
});
