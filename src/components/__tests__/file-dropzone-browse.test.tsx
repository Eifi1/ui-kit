import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { FileDropzone } from "../file-dropzone";
import type { FileDropzoneProps } from "../file-dropzone";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

/**
 * `browse={false}` (0.69, keksdose): a body that brings its own trigger — an
 * `<AttachButton layout="sheet">` in `renderBody` — drops the zone's Browse, which on a
 * desktop was a second button opening a file dialog beside it. The zone keeps the rest.
 */
const pdf = (name = "receipt.pdf") => new File(["x"], name, { type: "application/pdf" });
const png = (name = "plan.png") => new File(["x"], name, { type: "image/png" });
const drop = (el: Element, ...files: File[]) =>
  fireEvent.drop(el, { dataTransfer: { files, types: ["Files"], dropEffect: "none" } });

const body = () => (
  <button type="button" onClick={() => {}}>
    Attach
  </button>
);

function zone(props: Partial<FileDropzoneProps> = {}) {
  return render(<FileDropzone accept=".pdf" dropLabel="Receipt" onReject={() => {}} {...props} />);
}
const root = () => screen.getByRole("group", { name: "Receipt" });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("FileDropzone browse={false}", () => {
  it("draws no Browse: the body's control is the zone's one button", () => {
    zone({ browse: false, renderBody: body });
    expect(within(root()).queryByRole("button", { name: "Browse" })).toBeNull();
    expect(
      within(root())
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Attach"]);
  });

  it("keeps the drop and the click anywhere on the zone", () => {
    const onFileSelected = vi.fn();
    const { container } = zone({ browse: false, renderBody: body, onFileSelected });
    const click = vi.spyOn(container.querySelector<HTMLInputElement>('input[type="file"]')!, "click");
    fireEvent.click(root());
    expect(click).toHaveBeenCalledTimes(1);
    // A click on the body's own control is that control's.
    fireEvent.click(screen.getByRole("button", { name: "Attach" }));
    expect(click).toHaveBeenCalledTimes(1);
    const file = pdf();
    drop(root(), file);
    expect(onFileSelected).toHaveBeenCalledWith(file);
  });

  it("keeps busy, the lock's reason and the inline error", async () => {
    const onFileSelected = vi.fn();
    const { rerender } = zone({ browse: false, renderBody: body, busy: true, onFileSelected });
    expect(root()).toHaveAttribute("aria-busy", "true");
    drop(root(), pdf());
    expect(onFileSelected).not.toHaveBeenCalled();

    rerender(
      <FileDropzone
        accept=".pdf"
        dropLabel="Receipt"
        onReject={() => {}}
        browse={false}
        renderBody={body}
        disabledReason="Shared with you to read."
      />,
    );
    expect(root()).toHaveAttribute("aria-disabled", "true");
    expect(root()).toHaveAccessibleDescription("Shared with you to read.");

    rerender(
      <FileDropzone
        accept=".pdf"
        dropLabel="Receipt"
        onReject={() => {}}
        browse={false}
        renderBody={body}
        rejectionFeedback="inline"
      />,
    );
    drop(root(), png());
    expect(root()).toHaveAttribute("data-invalid", "true");
    expect(root()).toHaveAccessibleDescription("Only .pdf files");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Only .pdf files"));
  });

  it("is ignored without renderBody: the default body keeps Browse", () => {
    zone({ browse: false });
    expect(within(root()).getByRole("button", { name: "Browse" })).toBeInTheDocument();
  });

  it("keeps multiple mode's remove-all button, and after it the focus goes to the body's first control", () => {
    function Host() {
      const [files, setFiles] = useState<File[]>([pdf("a.pdf"), pdf("b.pdf")]);
      return (
        <FileDropzone
          accept=".pdf"
          dropLabel="Receipt"
          onReject={() => {}}
          multiple
          files={files}
          onFilesSelected={setFiles}
          onClear={() => setFiles([])}
          browse={false}
          // The body changes with the removal: its first control while files are listed
          // (a row's own button) is gone after it, so the focus is placed once it rendered.
          renderBody={({ files: chosen }) => (
            <>
              {chosen.map((f) => (
                <button key={f.name} type="button">
                  Open {f.name}
                </button>
              ))}
              <button type="button">Attach</button>
            </>
          )}
        />
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByRole("button", { name: "Remove all files" }));
    expect(screen.queryByRole("button", { name: "Open a.pdf" })).toBeNull();
    expect(screen.getByRole("button", { name: "Attach" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Remove all files" })).toBeNull();
  });

  it("skips a disabled control when it places the focus", () => {
    function Host() {
      const [files, setFiles] = useState<File[]>([pdf("a.pdf")]);
      return (
        <FileDropzone
          accept=".pdf"
          dropLabel="Receipt"
          onReject={() => {}}
          multiple
          files={files}
          onClear={() => setFiles([])}
          browse={false}
          renderBody={() => (
            <>
              <button type="button" disabled>
                Camera
              </button>
              <button type="button">Files</button>
            </>
          )}
        />
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByRole("button", { name: "Remove all files" }));
    expect(screen.getByRole("button", { name: "Files" })).toHaveFocus();
  });

  it("lays the body out in the zone as before: its wrapper is display: contents", () => {
    zone({ browse: false, renderBody: body });
    const wrapper = root().querySelector("[data-slot='file-dropzone-body']");
    expect(wrapper).toHaveClass("contents");
    expect(wrapper).toContainElement(screen.getByRole("button", { name: "Attach" }));
  });
});

describe("FileDropzone browse={false} — the development build's notes", () => {
  /** Off under vitest, as the kit's logger is; this turns the dev build on. */
  function devBuild() {
    vi.stubEnv("VITEST", "");
    vi.stubEnv("DEV", true);
    return vi.spyOn(console, "warn").mockImplementation(() => {});
  }

  it("warns once when the body has no focusable control", () => {
    const warn = devBuild();
    const { rerender } = zone({ browse: false, renderBody: () => <p>Drop a receipt</p> });
    rerender(
      <FileDropzone
        accept=".pdf"
        dropLabel="Receipt"
        onReject={() => {}}
        browse={false}
        renderBody={() => <p>Drop another</p>}
      />,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/browse=\{false\}, and renderBody rendered no focusable control/);
  });

  it("counts a disabled control, and not a hidden file input", () => {
    const warn = devBuild();
    zone({
      browse: false,
      renderBody: () => (
        <button type="button" disabled>
          Attach
        </button>
      ),
    });
    expect(warn).not.toHaveBeenCalled();
    zone({ browse: false, renderBody: () => <input type="file" tabIndex={-1} aria-hidden className="hidden" /> });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("says that browse={false} without renderBody is ignored", () => {
    const warn = devBuild();
    zone({ browse: false });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/ignored without renderBody/);
  });

  it("is silent under vitest, so consumer suites stay readable", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    zone({ browse: false, renderBody: () => <p>Drop a receipt</p> });
    zone({ browse: false });
    expect(warn).not.toHaveBeenCalled();
  });
});
