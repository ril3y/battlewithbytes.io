import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Dialog } from "../Dialog";

// jsdom does not implement showModal/close; the dialog falls back to the attribute.
function renderDialog(props: Partial<React.ComponentProps<typeof Dialog>> = {}) {
  const onClose = jest.fn();
  const utils = render(
    <Dialog open onClose={onClose} title="Port settings" {...props}>
      <button type="button">Inside</button>
    </Dialog>,
  );
  const dialog = utils.container.querySelector("dialog") as HTMLDialogElement;
  return { ...utils, dialog, onClose };
}

describe("Dialog", () => {
  it("is a labelled dialog while open", () => {
    const { dialog } = renderDialog({ description: "Applies on reconnect." });
    expect(dialog.hasAttribute("open")).toBe(true);
    const title = screen.getByRole("heading", { name: "Port settings" });
    expect(dialog.getAttribute("aria-labelledby")).toBe(title.id);
    const described = dialog.getAttribute("aria-describedby") as string;
    expect(document.getElementById(described)?.textContent).toBe(
      "Applies on reconnect.",
    );
  });

  it("renders nothing inside while closed", () => {
    const { dialog } = renderDialog({ open: false });
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(screen.queryByText("Inside")).toBeNull();
  });

  it("closes on Escape, the X and the backdrop", () => {
    const { dialog, onClose } = renderDialog();
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("does not close when a press that began inside ends on the backdrop", () => {
    const { dialog, onClose } = renderDialog();
    fireEvent.mouseDown(screen.getByText("Inside"));
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("does not close on clicks inside", () => {
    const { onClose } = renderDialog();
    fireEvent.mouseDown(screen.getByText("Inside"));
    fireEvent.click(screen.getByText("Inside"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("cannot be dismissed when dismissible is false", () => {
    const { dialog, onClose } = renderDialog({ dismissible: false });
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  describe("one dialog opened from inside another", () => {
    function renderNested(inner: Partial<React.ComponentProps<typeof Dialog>> = {}) {
      const closeOuter = jest.fn();
      const closeInner = jest.fn();
      const utils = render(
        <Dialog open onClose={closeOuter} title="Settings">
          <Dialog open onClose={closeInner} title="Discard changes?" {...inner}>
            <button type="button">Discard</button>
          </Dialog>
        </Dialog>,
      );
      const [outerEl, innerEl] = Array.from(
        utils.container.querySelectorAll("dialog"),
      ) as HTMLDialogElement[];
      return { ...utils, outerEl, innerEl, closeOuter, closeInner };
    }

    // The browser sends cancel to the top dialog only and it does not bubble
    // in the DOM, but React delivers it to every Dialog above it in the tree.
    const escape = () => new Event("cancel", { cancelable: true, bubbles: false });

    it("closes only the inner one on Escape", () => {
      const { innerEl, closeOuter, closeInner } = renderNested();
      fireEvent(innerEl, escape());
      expect(closeInner).toHaveBeenCalledTimes(1);
      expect(closeOuter).not.toHaveBeenCalled();
    });

    it("keeps both open when the inner one cannot be dismissed", () => {
      const { innerEl, closeOuter, closeInner } = renderNested({ dismissible: false });
      const event = escape();
      fireEvent(innerEl, event);
      expect(event.defaultPrevented).toBe(true);
      expect(closeInner).not.toHaveBeenCalled();
      expect(closeOuter).not.toHaveBeenCalled();
    });

    it("still closes the outer one on its own Escape", () => {
      const { outerEl, closeOuter, closeInner } = renderNested();
      fireEvent(outerEl, escape());
      expect(closeOuter).toHaveBeenCalledTimes(1);
      expect(closeInner).not.toHaveBeenCalled();
    });

    it("does not treat a click on the inner backdrop as one on the outer", () => {
      const { innerEl, closeOuter, closeInner } = renderNested();
      fireEvent.mouseDown(innerEl);
      fireEvent.click(innerEl);
      expect(closeInner).toHaveBeenCalledTimes(1);
      expect(closeOuter).not.toHaveBeenCalled();
    });

    it("shows the outer one first when both mount open, so the inner is on top", () => {
      const shown: string[] = [];
      const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
      const original = { showModal: proto.showModal, close: proto.close };
      proto.showModal = function (this: HTMLDialogElement) {
        shown.push(this.querySelector("h2")?.textContent ?? "");
        this.setAttribute("open", "");
      };
      proto.close = function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      };
      try {
        const nested = (
          <Dialog open onClose={() => {}} title="Settings">
            <Dialog open onClose={() => {}} title="Discard changes?">
              x
            </Dialog>
          </Dialog>
        );
        render(nested);
        expect(shown).toEqual(["Settings", "Discard changes?"]);

        // React's strict mode runs the effects, undoes them and runs them again.
        shown.length = 0;
        render(<React.StrictMode>{nested}</React.StrictMode>);
        expect(shown).toEqual([
          "Settings",
          "Discard changes?",
          "Settings",
          "Discard changes?",
        ]);
      } finally {
        proto.showModal = original.showModal;
        proto.close = original.close;
      }
    });
  });

  it("closes the inner dialog first when both are removed at once", () => {
    const closed: string[] = [];
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    const original = { showModal: proto.showModal, close: proto.close };
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    proto.close = function (this: HTMLDialogElement) {
      closed.push(this.getAttribute("data-name") ?? "");
      this.removeAttribute("open");
    };
    try {
      const { unmount, container } = render(
        <Dialog open onClose={() => {}} title="Settings">
          <Dialog open onClose={() => {}} title="Discard changes?">
            x
          </Dialog>
        </Dialog>,
      );
      const [outer, inner] = Array.from(container.querySelectorAll("dialog"));
      outer.setAttribute("data-name", "outer");
      inner.setAttribute("data-name", "inner");
      unmount();
      expect(closed).toEqual(["inner", "outer"]);
    } finally {
      proto.showModal = original.showModal;
      proto.close = original.close;
    }
  });

  it("uses showModal and close where the browser has them", () => {
    const showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    const close = jest.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    const original = { showModal: proto.showModal, close: proto.close };
    proto.showModal = showModal;
    proto.close = close;
    try {
      const { rerender, unmount } = render(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      );
      expect(showModal).toHaveBeenCalledTimes(1);
      rerender(
        <Dialog open={false} onClose={() => {}} title="T">
          x
        </Dialog>,
      );
      expect(close).toHaveBeenCalledTimes(1);
      rerender(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      );
      unmount();
      expect(close).toHaveBeenCalledTimes(2);
    } finally {
      proto.showModal = original.showModal;
      proto.close = original.close;
    }
  });

  it("gives focus to the control marked data-autofocus when it opens", () => {
    function Example() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Go to</button>
          <Dialog open={open} onClose={() => setOpen(false)} title="Go to address">
            <input aria-label="Address" data-autofocus />
          </Dialog>
        </>
      );
    }
    render(<Example />);
    fireEvent.click(screen.getByText("Go to"));
    expect(document.activeElement).toBe(screen.getByLabelText("Address"));
  });

  it("does not take the autofocus mark of a dialog nested inside it", () => {
    render(
      <Dialog open onClose={() => {}} title="Outer">
        <input aria-label="Outer field" />
        <Dialog open={false} onClose={() => {}} title="Inner">
          <input aria-label="Inner field" data-autofocus />
        </Dialog>
      </Dialog>,
    );
    expect(document.activeElement).not.toBe(screen.queryByLabelText("Inner field"));
  });
});
