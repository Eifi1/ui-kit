import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReleaseNotesRelease } from "../release-notes";
import { WhatsNewDialog, whatsNewNeedsReleases, type WhatsNewDialogProps } from "../whats-new-dialog";

/**
 * The what's-new dialog (0.68, keksdose's whats-new.tsx, feedback #171 and live #422): once
 * per update, the range since the last visit, a release with nothing to say recorded
 * silently, the history that may arrive after the version, and the dialog opened by hand.
 */

const note = (version: string, text = `Note of ${version}`): ReleaseNotesRelease => ({
  version,
  date: null,
  sections: [{ title: "Features", items: [text] }],
});
const empty = (version: string): ReleaseNotesRelease => ({ version, date: null, sections: [] });

/** The app's half: the version seen and the switch, kept in state here. */
function Host(props: Partial<WhatsNewDialogProps> & { initialSeen?: string | null; onSeenSpy?: (v: string) => void }) {
  const { initialSeen = "1.3.0", onSeenSpy, ...rest } = props;
  const [lastSeen, setLastSeen] = useState<string | null>(initialSeen);
  const [enabled, setEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>What&apos;s new</button>
      <span data-testid="seen">{lastSeen ?? "none"}</span>
      <WhatsNewDialog
        current="1.4.0"
        releases={[note("1.4.0", "Something visible")]}
        lastSeen={lastSeen}
        onSeen={(version) => {
          onSeenSpy?.(version);
          setLastSeen(version);
        }}
        enabled={enabled}
        onEnabledChange={setEnabled}
        open={open}
        onOpenChange={setOpen}
        allReleasesHref="/changelog"
        {...rest}
      />
    </>
  );
}

const seen = () => screen.getByTestId("seen").textContent;

describe("WhatsNewDialog", () => {
  it("opens after an update with news, and records the version only when dismissed", async () => {
    render(<Host />);
    expect(screen.getByRole("dialog")).toHaveTextContent("What’s new in v1.4.0");
    expect(screen.getByText("Something visible")).toBeInTheDocument();
    expect(screen.getByText("Changes since v1.3.0, the version this device last ran.")).toBeInTheDocument();
    expect(seen()).toBe("1.3.0");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(seen()).toBe("1.4.0");
  });

  it("lists every release the device skipped, newest first, and none past the running build", () => {
    render(
      <Host
        initialSeen="1.2.0"
        releases={[note("1.2.0"), note("1.3.0"), note("1.5.0"), note("1.4.0"), empty("1.3.5")]}
      />,
    );
    const versions = [...document.querySelectorAll("[data-release]")].map((el) => el.getAttribute("data-release"));
    expect(versions).toEqual(["1.4.0", "1.3.0"]);
  });

  it("shows nothing on a first run, and records the running version", () => {
    render(<Host initialSeen={null} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(seen()).toBe("1.4.0");
  });

  it("records an update with nothing user-facing silently", () => {
    render(<Host releases={[empty("1.4.0")]} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(seen()).toBe("1.4.0");
  });

  it("waits for a history that arrives after the version, rather than recording past it", () => {
    const onSeenSpy = vi.fn();
    const view = render(<Host releases={undefined} onSeenSpy={onSeenSpy} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onSeenSpy).not.toHaveBeenCalled();
    view.rerender(<Host releases={[note("1.4.0", "Something visible")]} onSeenSpy={onSeenSpy} />);
    expect(screen.getByText("Something visible")).toBeInTheDocument();
    expect(onSeenSpy).not.toHaveBeenCalled();
  });

  it("settles on a history that could not be loaded", () => {
    render(<Host releases={null} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(seen()).toBe("1.4.0");
  });

  it("records the update but stays shut while switched off, and the box switches it off", async () => {
    const view = render(<Host />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Don’t show this after future updates" }));
    // Still open: ticking the box does not take the notes away mid-read.
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByText("Something visible")).toBeInTheDocument();
    expect(seen()).toBe("1.3.0");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(seen()).toBe("1.4.0");
    view.unmount();
    render(<Host enabled={false} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(seen()).toBe("1.4.0");
  });

  it("is as wide as a changelog page (live #422)", () => {
    render(<Host />);
    expect(screen.getByRole("dialog").className).toContain("max-w-3xl");
  });

  describe("opened by hand (live #422)", () => {
    const RELEASES = [empty("1.4.1"), note("1.4.0"), note("1.3.0"), note("1.2.0"), note("1.1.0")];

    it("lists the latest three that have notes when nothing is unseen, and leads on", async () => {
      render(<Host current="1.4.1" initialSeen="1.4.1" releases={RELEASES} />);
      expect(screen.queryByRole("dialog")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "What's new" }));
      expect(screen.getByText("Note of 1.4.0")).toBeInTheDocument();
      expect(screen.getByText("Note of 1.2.0")).toBeInTheDocument();
      expect(screen.queryByText("Note of 1.1.0")).toBeNull();
      expect(screen.getByText("The latest releases.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "All releases" })).toHaveAttribute("href", "/changelog");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("waits for the notes rather than drawing an empty dialog", () => {
      render(<Host current="1.4.1" initialSeen="1.4.1" releases={undefined} />);
      fireEvent.click(screen.getByRole("button", { name: "What's new" }));
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("speaks the provider's words through `labels`", () => {
    render(<Host labels={{ title: (version) => `Neu in v${version}` }} />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Neu in v1.4.0");
  });
});

describe("whatsNewNeedsReleases", () => {
  it("asks for the history after an update or when opened by hand, and never otherwise", () => {
    expect(whatsNewNeedsReleases({ current: "1.4.0", lastSeen: "1.3.0" })).toBe(true);
    expect(whatsNewNeedsReleases({ current: "1.4.0", lastSeen: "1.4.0" })).toBe(false);
    expect(whatsNewNeedsReleases({ current: "1.4.0", lastSeen: null })).toBe(false);
    expect(whatsNewNeedsReleases({ current: undefined, lastSeen: "1.3.0" })).toBe(false);
    expect(whatsNewNeedsReleases({ current: "1.4.0", lastSeen: "1.4.0", open: true })).toBe(true);
  });
});
