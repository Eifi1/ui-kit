import { useState, type ReactNode } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { defineFeatureCatalog } from "../feature-catalog";
import {
  FeatureGate,
  FeatureProvider,
  useFeature,
  useFeatureSettings,
  useOptionalFeatureSettings,
  type FeaturePatch,
} from "../feature-provider";
import { FeatureLevelSetting } from "../feature-level-setting";
import { UiKitProvider } from "../../i18n/kit-labels";
import { UI_KIT_LABELS_DE_CH } from "../../i18n/locales/de-CH";

const FEATURES = defineFeatureCatalog({
  levels: ["simple", "enhanced"],
  areas: ["shopping", "assets"],
  defaultLevel: "simple",
  features: {
    "nav.budget": { level: "simple" },
    "nav.rules": { level: "enhanced" },
    "nav.prices": { level: "simple", area: "shopping" },
    "nav.depots": { level: "enhanced", area: "assets" },
  },
});

function Shown() {
  const rules = useFeature("nav.rules");
  const prices = useFeature("nav.prices");
  const depots = useFeature("nav.depots", false);
  const { level, areas } = useFeatureSettings();
  return (
    <p data-testid="shown">
      {[level, areas.join("+") || "-", rules && "rules", prices && "prices", depots && "depots"]
        .filter(Boolean)
        .join(",")}
    </p>
  );
}

/** An app's `/auth/me` in state, written by the PATCH's answer as a real one would be. */
function App({
  save,
  initial = {},
  children,
}: {
  save?: (patch: FeaturePatch) => Promise<unknown>;
  initial?: { level?: string | null; areas?: string[] | null };
  children?: ReactNode;
}) {
  const [me, setMe] = useState(initial);
  return (
    <>
      {/* What the account holds: the last answer that came back. */}
      <p data-testid="stored">{`${me.level ?? "-"}:${me.areas?.join("+") ?? "-"}`}</p>
      <FeatureProvider
        catalog={FEATURES}
        level={me.level}
        areas={me.areas}
        onChange={
          save &&
          (async (patch) => {
            await save(patch);
            setMe((current) => ({
              level: "feature_level" in patch ? patch.feature_level : current.level,
              areas: "feature_areas" in patch ? patch.feature_areas : current.areas,
            }));
          })
        }
      >
        <Shown />
        <FeatureGate id="nav.rules" fallback={<span>no rules</span>}>
          <span>Rules page</span>
        </FeatureGate>
        <FeatureLevelSetting
          levels={{
            simple: { label: "Simple", description: "The essentials." },
            enhanced: { label: "Enhanced", description: "Rules, reports and more." },
          }}
          areas={{
            shopping: { label: "Shopping & prices" },
            assets: { label: "Assets & net worth" },
          }}
        />
        {children}
      </FeatureProvider>
    </>
  );
}

const shown = () => screen.getByTestId("shown").textContent;
const stored = () => screen.getByTestId("stored").textContent;

/** Lets every promise the test has settled run on, and React render what they set. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

/** A server that answers when the test says: `answers[i]()` answers the i-th request,
 *  `answers[i](error)` fails it. */
function heldServer() {
  const answers: Array<(error?: Error) => void> = [];
  const save = vi.fn(
    (_patch: FeaturePatch) =>
      new Promise<void>((resolve, reject) => answers.push((error) => (error ? reject(error) : resolve()))),
  );
  return { save, answers };
}

describe("FeatureProvider and useFeature (0.71)", () => {
  it("a new account (never chosen) is the catalogue's defaults", () => {
    render(<App />);
    expect(shown()).toBe("simple,-");
    expect(screen.getByText("no rules")).toBeInTheDocument();
  });

  it("follows the account's stored values", () => {
    render(<App initial={{ level: "enhanced", areas: ["assets", "shopping"] }} />);
    expect(shown()).toBe("enhanced,shopping+assets,rules,prices,depots");
    expect(screen.getByText("Rules page")).toBeInTheDocument();
  });

  it("without a provider everything shows, and the settings hook says what is missing", () => {
    function Bare() {
      return <p>{String(useFeature("anything"))}</p>;
    }
    render(<Bare />);
    expect(screen.getByText("true")).toBeInTheDocument();
    function Writer() {
      useFeatureSettings();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Writer />)).toThrow(/needs a <FeatureProvider>/);
    vi.mocked(console.error).mockRestore();
  });

  it("useOptionalFeatureSettings reads the settings in force, and is null without a provider", () => {
    function Reader() {
      const settings = useOptionalFeatureSettings();
      return <p data-testid="reader">{settings === null ? "none" : `${settings.level}:${settings.areas.join("+")}`}</p>;
    }
    const { unmount } = render(<Reader />);
    expect(screen.getByTestId("reader")).toHaveTextContent("none");
    unmount();
    render(
      <FeatureProvider catalog={FEATURES} level="enhanced" areas={["assets"]}>
        <Reader />
      </FeatureProvider>,
    );
    expect(screen.getByTestId("reader")).toHaveTextContent("enhanced:assets");
  });

  it("FeatureGate's usedWhen shows a feature whatever the settings say", () => {
    render(
      <FeatureProvider catalog={FEATURES}>
        <FeatureGate id="nav.depots" usedWhen>
          <span>Depots</span>
        </FeatureGate>
      </FeatureProvider>,
    );
    expect(screen.getByText("Depots")).toBeInTheDocument();
  });
});

describe("FeatureLevelSetting (0.71)", () => {
  it("a level is in force at once and written as feature_level", async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => undefined);
    render(<App save={save} />);
    const level = screen.getByRole("group", { name: "Level" });
    expect(level).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    expect(shown()).toBe("enhanced,-,rules");
    expect(save).toHaveBeenCalledWith({ feature_level: "enhanced" });
    await waitFor(() => expect(screen.getByRole("radio", { name: /Enhanced/ })).toBeChecked());
  });

  it("areas are written as the whole list, in the catalogue's order", async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => undefined);
    render(<App save={save} />);
    expect(screen.getByText(/An area shows at every level/)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /Assets/ }));
    await user.click(screen.getByRole("checkbox", { name: /Shopping/ }));
    expect(save).toHaveBeenLastCalledWith({ feature_areas: ["shopping", "assets"] });
    expect(shown()).toBe("simple,shopping+assets,prices");
  });

  it("a failed write takes the choice back and says so", async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => {
      throw new Error("offline");
    });
    render(<App save={save} />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your choice could not be saved. Please try again.");
    expect(shown()).toBe("simple,-");
    expect(screen.getByRole("radio", { name: /Simple/ })).toBeChecked();
  });

  it("describeError has the app's words first", async () => {
    const user = userEvent.setup();
    render(
      <FeatureProvider catalog={FEATURES} onChange={async () => Promise.reject(new Error("x"))}>
        <FeatureLevelSetting
          levels={{ simple: { label: "Simple" }, enhanced: { label: "Enhanced" } }}
          describeError={() => "The server is asleep."}
        />
      </FeatureProvider>,
    );
    // No `areas`: no areas group.
    expect(screen.queryByRole("group", { name: "Areas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The server is asleep.");
  });

  it("the app's own lines go inside the card, under the choices", () => {
    const { container } = render(
      <FeatureProvider catalog={FEATURES}>
        <FeatureLevelSetting levels={{ simple: { label: "Simple" }, enhanced: { label: "Enhanced" } }}>
          <details>
            <summary>What Simple leaves out</summary>
            <p>Rules, reports</p>
          </details>
        </FeatureLevelSetting>
      </FeatureProvider>,
    );
    const card = container.querySelector("#features")!;
    const summary = screen.getByText("What Simple leaves out");
    expect(card).toContainElement(summary);
    const level = screen.getByRole("group", { name: "Level" });
    expect(level.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("without onChange (signed out) a choice holds for the page's life", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    expect(shown()).toBe("enhanced,-,rules");
    await user.click(screen.getByRole("checkbox", { name: /Shopping/ }));
    expect(shown()).toBe("enhanced,shopping,rules,prices");
  });

  it("the account moving under it (another tab) wins over a choice made here", async () => {
    const user = userEvent.setup();
    function Moving() {
      const [level, setLevel] = useState<string | null>(null);
      return (
        <>
          <button type="button" onClick={() => setLevel("simple")}>
            other tab
          </button>
          <FeatureProvider catalog={FEATURES} level={level}>
            <Shown />
            <FeatureLevelSetting levels={{ simple: { label: "Simple" }, enhanced: { label: "Enhanced" } }} />
          </FeatureProvider>
        </>
      );
    }
    render(<Moving />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    expect(shown()).toBe("enhanced,-,rules");
    await user.click(screen.getByRole("button", { name: "other tab" }));
    expect(shown()).toBe("simple,-");
  });

  it("an older write settling does not undo a newer pick", async () => {
    const user = userEvent.setup();
    const { save, answers } = heldServer();
    render(
      <FeatureProvider catalog={FEATURES} onChange={save}>
        <Shown />
        <FeatureLevelSetting levels={{ simple: { label: "Simple" }, enhanced: { label: "Enhanced" } }} />
      </FeatureProvider>,
    );
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    await user.click(screen.getByRole("radio", { name: /Simple/ }));
    answers[0]!();
    await settle();
    // 0.72: the second write went once the first had settled (one at a time, below).
    expect(save).toHaveBeenCalledTimes(2);
    answers[1]!();
    await settle();
    expect(shown()).toBe("simple,-");
  });

  it("speaks the provider's language", () => {
    render(
      <UiKitProvider labels={UI_KIT_LABELS_DE_CH} locale="de-CH">
        <FeatureProvider catalog={FEATURES}>
          <FeatureLevelSetting
            levels={{ simple: { label: "Einfach" }, enhanced: { label: "Erweitert" } }}
            areas={{ shopping: { label: "Einkaufen" }, assets: { label: "Anlagen" } }}
          />
        </FeatureProvider>
      </UiKitProvider>,
    );
    expect(screen.getByText("Funktionsumfang")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Stufe" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Bereiche" })).toBeInTheDocument();
  });
});

describe("FeatureProvider's writes (0.72, keksdose's audit 2026-12-08)", () => {
  it("a stored change to one field leaves the choice in the other alone", async () => {
    const user = userEvent.setup();
    function Moving() {
      const [me, setMe] = useState<{ level: string | null; areas: string[] | null }>({ level: null, areas: null });
      return (
        <>
          <button type="button" onClick={() => setMe((current) => ({ ...current, areas: ["assets"] }))}>
            areas elsewhere
          </button>
          <button type="button" onClick={() => setMe((current) => ({ ...current, level: "simple" }))}>
            level elsewhere
          </button>
          <FeatureProvider catalog={FEATURES} level={me.level} areas={me.areas}>
            <Shown />
            <FeatureLevelSetting
              levels={{ simple: { label: "Simple" }, enhanced: { label: "Enhanced" } }}
              areas={{ shopping: { label: "Shopping" }, assets: { label: "Assets" } }}
            />
          </FeatureProvider>
        </>
      );
    }
    render(<Moving />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    await user.click(screen.getByRole("checkbox", { name: /Shopping/ }));
    expect(shown()).toBe("enhanced,shopping,rules,prices");
    // Another tab changed the areas: they are the account's now, and the level chosen here stays.
    await user.click(screen.getByRole("button", { name: "areas elsewhere" }));
    expect(shown()).toBe("enhanced,assets,rules,depots");
    // Then the level: it goes too.
    await user.click(screen.getByRole("button", { name: "level elsewhere" }));
    expect(shown()).toBe("simple,assets");
  });

  it("the answer to an older pick does not put it back while a newer one is being written", async () => {
    const user = userEvent.setup();
    const { save, answers } = heldServer();
    render(<App save={save} />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    await user.click(screen.getByRole("radio", { name: /Simple/ }));
    answers[0]!();
    await settle();
    // The account holds the first pick for now; the second, on its way, stays in force.
    expect(stored()).toBe("enhanced:-");
    expect(shown()).toBe("simple,-");
    expect(screen.getByRole("radio", { name: /Simple/ })).toBeChecked();
    answers[1]!();
    await settle();
    expect(stored()).toBe("simple:-");
    expect(shown()).toBe("simple,-");
  });

  it("writes one at a time, so the account ends at the last choice whatever order the answers come in", async () => {
    const user = userEvent.setup();
    const { save, answers } = heldServer();
    render(<App save={save} />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    await user.click(screen.getByRole("radio", { name: /Simple/ }));
    // The second waits for the first.
    expect(save).toHaveBeenCalledTimes(1);
    // The server answers what it owes newest first, as a slow first request would.
    for (let answered = 0, round = 0; round < 3; round++) {
      const owed = answers.slice(answered).reverse();
      answered = answers.length;
      for (const answer of owed) answer();
      await settle();
    }
    expect(save.mock.calls.map(([patch]) => patch)).toEqual([
      { feature_level: "enhanced" },
      { feature_level: "simple" },
    ]);
    expect(stored()).toBe("simple:-");
    expect(shown()).toBe("simple,-");
  });

  it("a write that fails does not hold the next one back", async () => {
    const user = userEvent.setup();
    const { save, answers } = heldServer();
    render(<App save={save} />);
    await user.click(screen.getByRole("radio", { name: /Enhanced/ }));
    await user.click(screen.getByRole("checkbox", { name: /Shopping/ }));
    expect(save).toHaveBeenCalledTimes(1);
    answers[0]!(new Error("offline"));
    await settle();
    expect(save).toHaveBeenLastCalledWith({ feature_areas: ["shopping"] });
    answers[1]!();
    await settle();
    // The level went back; the areas, written after it, hold.
    expect(stored()).toBe("-:shopping");
    expect(shown()).toBe("simple,shopping,prices");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  function Chooser({ level, areas }: { level?: string; areas?: string[] }) {
    const { setChoice, pending } = useFeatureSettings();
    const [failed, setFailed] = useState(false);
    return (
      <>
        <button type="button" onClick={() => void setChoice({ level, areas }).catch(() => setFailed(true))}>
          turn on
        </button>
        <p data-testid="pending">{`${pending.level}:${pending.areas}`}</p>
        {failed && <p>the choice failed</p>}
      </>
    );
  }

  it("setChoice writes the level and the areas in one patch, in force at once", async () => {
    const user = userEvent.setup();
    const { save, answers } = heldServer();
    render(
      <App save={save}>
        <Chooser level="enhanced" areas={["assets", "shopping"]} />
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "turn on" }));
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ feature_level: "enhanced", feature_areas: ["shopping", "assets"] });
    expect(shown()).toBe("enhanced,shopping+assets,rules,prices,depots");
    expect(screen.getByTestId("pending")).toHaveTextContent("true:true");
    answers[0]!();
    await settle();
    expect(stored()).toBe("enhanced:shopping+assets");
    expect(shown()).toBe("enhanced,shopping+assets,rules,prices,depots");
    expect(screen.getByTestId("pending")).toHaveTextContent("false:false");
  });

  it("setChoice sends only what it is given, and nothing given writes nothing", async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => undefined);
    const { unmount } = render(
      <App save={save}>
        <Chooser areas={["assets"]} />
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "turn on" }));
    expect(save).toHaveBeenLastCalledWith({ feature_areas: ["assets"] });
    unmount();
    render(
      <App save={save}>
        <Chooser />
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "turn on" }));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("a failed setChoice takes both back and rejects", async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => {
      throw new Error("offline");
    });
    render(
      <App save={save} initial={{ level: "simple", areas: ["shopping"] }}>
        <Chooser level="enhanced" areas={["assets"]} />
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "turn on" }));
    expect(await screen.findByText("the choice failed")).toBeInTheDocument();
    expect(shown()).toBe("simple,shopping,prices");
    expect(screen.getByTestId("pending")).toHaveTextContent("false:false");
  });
});
