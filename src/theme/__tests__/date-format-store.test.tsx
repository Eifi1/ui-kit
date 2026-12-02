import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DATE_FORMAT_PREFERENCES } from "../../lib/date-format";
import { deviceSettings, resetDeviceSettings } from "../../lib/device-settings";
import type { KitDateFormatContext } from "../../i18n/kit-labels";
import { createDateFormatStore } from "../date-format-store";

/**
 * The date-format preference's store (0.68, keksdose's `date-format-store.ts`, feedback
 * #180): what a cold start reads back, the provider's formatter it feeds, and the device
 * reset it joins.
 */

const KEY = "test-date-format";
const { useDateFormat, useDateFormatter } = createDateFormatStore(KEY);

afterEach(() => {
  localStorage.removeItem(KEY);
  act(() => useDateFormat.setState({ preference: "auto" }));
});

async function coldStart(saved: unknown, name: "preference" | "pref" = "preference"): Promise<string> {
  localStorage.setItem(KEY, JSON.stringify({ state: { [name]: saved }, version: 1 }));
  await useDateFormat.persist.rehydrate();
  return useDateFormat.getState().preference;
}

describe("the stored preference, read back at a cold start", () => {
  it("restores every option the setting offers", async () => {
    for (const preference of DATE_FORMAT_PREFERENCES) {
      useDateFormat.setState({ preference: "auto" });
      expect(await coldStart(preference)).toBe(preference);
    }
  });

  it("reads keksdose's `pref` too, so no device's dates move when it switches", async () => {
    expect(await coldStart("sv-SE", "pref")).toBe("sv-SE");
  });

  it("falls back to 'auto' for anything else, rather than handing it to Intl as a locale", async () => {
    for (const saved of ["xx", "fr-FR", "", 42, null]) {
      useDateFormat.setState({ preference: "auto" });
      expect(await coldStart(saved)).toBe("auto");
    }
  });

  it("persists what the setter stores, under the frozen shape", () => {
    act(() => useDateFormat.getState().setPreference("de-DE"));
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null")).toEqual({ state: { preference: "de-DE" }, version: 1 });
  });
});

/** What a DatePicker's trigger hands the provider's formatter. */
const DAY: KitDateFormatContext = { unit: "day", source: "datePicker", locale: undefined, weekday: false };
const MONTH: KitDateFormatContext = { unit: "month", source: "monthPicker", locale: undefined, weekday: false };

describe("useDateFormatter — the provider's formatDate for the stored preference", () => {
  it("writes a day in the preference and leaves a month to the language", () => {
    const { result } = renderHook(() => useDateFormatter("en"));
    expect(result.current("2026-08-01", DAY)).toBe("01 Aug 2026");
    act(() => useDateFormat.getState().setPreference("sv-SE"));
    expect(result.current("2026-08-01", DAY)).toBe("2026-08-01");
    expect(result.current("2026-08", MONTH)).toBe("");
  });

  it("keeps its identity while neither the preference nor the language changes", () => {
    const { result, rerender } = renderHook(({ language }) => useDateFormatter(language), {
      initialProps: { language: "de" },
    });
    const first = result.current;
    rerender({ language: "de" });
    expect(result.current).toBe(first);
    rerender({ language: "en" });
    expect(result.current).not.toBe(first);
  });
});

describe("Reset this device's settings", () => {
  it("joins as an appearance and puts 'auto' back through the setter", () => {
    expect(deviceSettings().find((entry) => entry.key === KEY)?.kind).toBe("appearance");
    act(() => useDateFormat.getState().setPreference("en-US"));
    act(() => void resetDeviceSettings());
    expect(useDateFormat.getState().preference).toBe("auto");
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null")?.state).toEqual({ preference: "auto" });
  });
});
