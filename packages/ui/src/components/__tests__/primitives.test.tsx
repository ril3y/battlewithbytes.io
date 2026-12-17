import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { AppFooter, StatusItem } from "../AppFooter";
import { AppHeader } from "../AppHeader";
import { Button, IconButton, buttonClasses } from "../Button";
import { Checkbox, Field, Input, Select } from "../Field";
import { Menu, MenuItem, MenuSeparator } from "../Menu";
import { Tooltip } from "../Tooltip";
import { versionDetail } from "../../version";
import { isEditableTarget, shortcutBlocked } from "../../shortcuts";

describe("Button", () => {
  it("is a plain button by default, so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-ui")).toBe("button");
  });

  it("blocks clicks and reports busy while loading", () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Flash
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Flash" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("gives every variant and size its own classes", () => {
    const variants = ["primary", "outline", "secondary", "ghost", "danger"] as const;
    const seen = new Set(variants.map((variant) => buttonClasses({ variant })));
    expect(seen.size).toBe(variants.length);
    expect(buttonClasses({ size: "sm" })).not.toBe(buttonClasses({ size: "lg" }));
  });

  it("names an icon-only button", () => {
    render(
      <IconButton label="Clear terminal">
        <svg />
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Clear terminal" });
    expect(button.getAttribute("title")).toBe("Clear terminal");
  });
});

describe("fields", () => {
  it("ties the label to its control", () => {
    render(
      <Field label="CAN ID" aside="hex" hint="Three or eight digits">
        <Input placeholder="0x123" />
      </Field>,
    );
    expect(screen.getByLabelText(/CAN ID/)).toBe(
      screen.getByPlaceholderText("0x123"),
    );
    expect(screen.getByText("Three or eight digits")).toBeTruthy();
  });

  it("shows the error instead of the hint", () => {
    render(
      <Field label="Baud" hint="Any standard rate" error="Not a number">
        <Input />
      </Field>,
    );
    expect(screen.getByRole("alert").textContent).toBe("Not a number");
    expect(screen.queryByText("Any standard rate")).toBeNull();
  });

  it("keeps the control's name the same when a hint or error appears", () => {
    const field = (error?: string) => (
      <Field label="Baud" hint="Any standard rate" error={error}>
        <Input />
      </Field>
    );
    const { rerender } = render(field());
    const input = screen.getByRole("textbox", { name: "Baud" });
    expect(input.getAttribute("aria-invalid")).toBeNull();
    const hintId = input.getAttribute("aria-describedby") as string;
    expect(document.getElementById(hintId)?.textContent).toBe("Any standard rate");

    rerender(field("Not a number"));
    expect(screen.getByRole("textbox", { name: "Baud" })).toBe(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const errorId = input.getAttribute("aria-describedby") as string;
    expect(document.getElementById(errorId)?.textContent).toBe("Not a number");
  });

  it("keeps an id and a description the caller gave the control", () => {
    render(
      <>
        <span id="units">in volts</span>
        <Field label="Vgs" hint="Gate to source">
          <Input id="vgs" aria-describedby="units" />
        </Field>
      </>,
    );
    const input = screen.getByLabelText("Vgs");
    expect(input.id).toBe("vgs");
    const described = (input.getAttribute("aria-describedby") as string).split(" ");
    expect(described[0]).toBe("units");
    expect(document.getElementById(described[1])?.textContent).toBe("Gate to source");
  });

  it("keeps select and checkbox native", () => {
    const onChange = jest.fn();
    render(
      <>
        <Select aria-label="Parity" onChange={onChange} defaultValue="none">
          <option value="none">None</option>
          <option value="even">Even</option>
        </Select>
        <Checkbox label="Auto-scroll" defaultChecked />
      </>,
    );
    fireEvent.change(screen.getByLabelText("Parity"), { target: { value: "even" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    const box = screen.getByLabelText("Auto-scroll") as HTMLInputElement;
    expect(box.checked).toBe(true);
    fireEvent.click(box);
    expect(box.checked).toBe(false);
  });
});

describe("Menu", () => {
  it("moves through its enabled items with the arrow keys", () => {
    render(
      <Menu>
        <MenuItem disabled>Copy</MenuItem>
        <MenuItem shortcut="Ctrl+V">Paste</MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger">Clear</MenuItem>
      </Menu>,
    );
    const menu = screen.getByRole("menu");
    const paste = screen.getByRole("menuitem", { name: /Paste/ });
    const clear = screen.getByRole("menuitem", { name: "Clear" });

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(paste);
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(clear);
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(paste);
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(clear);
    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(paste);
  });
});

describe("app shell", () => {
  it("puts the way back to the tools page first in the header", () => {
    render(
      <AppHeader name="uCAN Monitor" tagline="CAN bus analyzer">
        <Button>Connect</Button>
      </AppHeader>,
    );
    const links = screen.getAllByRole("link");
    expect(links[0].getAttribute("href")).toBe("/tools");
    expect(links[0].textContent).toBe("Tools");
    expect(screen.getByText("uCAN Monitor")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Connect" })).toBeTruthy();
  });

  it("shows the version and the site link in the footer", () => {
    const { container } = render(
      <AppFooter>
        <StatusItem label="GDB" tone="danger">
          disconnected
        </StatusItem>
      </AppFooter>,
    );
    const version = container.querySelector('[data-ui="version"]') as HTMLElement;
    expect(version.textContent).toBe("dev");
    expect(version.getAttribute("title")).toBe("Site release dev");
    expect(screen.getByRole("link", { name: "battlewithbytes.io" })).toBeTruthy();
    expect(screen.getByText("disconnected")).toBeTruthy();
  });

  it("describes a release build in full", () => {
    expect(
      versionDetail({ version: "v1.2.0", commit: "abc1234", built: "2026-12-17" }),
    ).toBe("Site release v1.2.0 · commit abc1234 · built 2026-12-17");
  });

  it("has no back link when the host asks for none", () => {
    render(<AppHeader name="BattleTerm" backHref={null} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("heading", { name: "BattleTerm" })).toBeTruthy();
  });
});

describe("Tooltip", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const settle = () => React.act(() => jest.runOnlyPendingTimers());

  it("is not in the page until it shows, then describes its child", () => {
    render(
      <Tooltip text="Clears the log">
        <Button>Clear</Button>
      </Tooltip>,
    );
    const button = screen.getByRole("button", { name: "Clear" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(button.getAttribute("aria-describedby")).toBeNull();
    fireEvent.focus(button);
    settle();
    const tip = screen.getByRole("tooltip");
    expect(tip.textContent).toBe("Clears the log");
    expect(button.getAttribute("aria-describedby")).toBe(tip.id);
    fireEvent.blur(button);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("goes away on Escape or typing", () => {
    render(
      <Tooltip text="In volts">
        <Input aria-label="Voltage" />
      </Tooltip>,
    );
    const input = screen.getByLabelText("Voltage");
    fireEvent.focus(input);
    settle();
    expect(screen.getByRole("tooltip")).toBeTruthy();
    fireEvent.keyDown(input, { key: "5" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(input);
    settle();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("waits before showing on hover, and a quick pass shows nothing", () => {
    render(
      <Tooltip text="Clears the log" delay={400}>
        <Button>Clear</Button>
      </Tooltip>,
    );
    const anchor = screen.getByRole("button", { name: "Clear" }).parentElement!;
    fireEvent.mouseEnter(anchor);
    React.act(() => jest.advanceTimersByTime(399));
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.mouseLeave(anchor);
    React.act(() => jest.advanceTimersByTime(1000));
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.mouseEnter(anchor);
    React.act(() => jest.advanceTimersByTime(400));
    expect(screen.getByRole("tooltip")).toBeTruthy();
  });

  it("lets a Field label the control through it", () => {
    render(
      <Field label="Gate voltage" hint="Usually 3.3 or 5">
        <Tooltip text="Voltage applied to the gate">
          <Input />
        </Tooltip>
      </Field>,
    );
    const input = screen.getByLabelText("Gate voltage");
    const hintIds = input.getAttribute("aria-describedby");
    expect(hintIds).toBeTruthy();
    fireEvent.focus(input);
    settle();
    expect(input.getAttribute("aria-describedby")).toBe(
      `${hintIds} ${screen.getByRole("tooltip").id}`,
    );
  });

  it("renders the child alone when there is no text", () => {
    render(
      <Tooltip text="">
        <Button>Clear</Button>
      </Tooltip>,
    );
    const button = screen.getByRole("button", { name: "Clear" });
    expect(button.parentElement?.getAttribute("data-ui")).not.toBe(
      "tooltip-anchor",
    );
  });
});

describe("Field through a Tooltip", () => {
  it("keeps what the control sets itself", () => {
    render(
      <Field label="Gate voltage" hint="Usually 3.3 or 5">
        <Tooltip text="Voltage applied to the gate">
          <Input id="mine" aria-invalid aria-describedby="old" />
        </Tooltip>
      </Field>,
    );
    const input = screen.getByLabelText("Gate voltage");
    expect(input.id).toBe("mine");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const described = (input.getAttribute("aria-describedby") ?? "").split(" ");
    expect(described[0]).toBe("old");
    expect(described.length).toBe(2);
  });

  it("merges the same way when the tooltip has no text", () => {
    render(
      <Field label="Gate voltage" hint="Usually 3.3 or 5">
        <Tooltip text="">
          <Input id="mine" aria-invalid aria-describedby="old" />
        </Tooltip>
      </Field>,
    );
    const input = screen.getByLabelText("Gate voltage");
    expect(input.id).toBe("mine");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toMatch(/^old \S+$/);
  });
});

describe("Menu toggles and keys", () => {
  it("includes checkbox and radio items in arrow-key order", () => {
    render(
      <Menu>
        <MenuItem>First</MenuItem>
        <MenuItem role="menuitemcheckbox" aria-checked="true">
          Second
        </MenuItem>
        <MenuItem role="menuitemradio" aria-checked="false">
          Third
        </MenuItem>
      </Menu>,
    );
    const first = screen.getByRole("menuitem", { name: "First" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      screen.getByRole("menuitemcheckbox", { name: "Second" }),
    );
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      screen.getByRole("menuitemradio", { name: "Third" }),
    );
  });

  it("leaves arrow keys to a select inside the menu", () => {
    render(
      <Menu>
        <Select aria-label="Layer">
          <option>Top</option>
          <option>Bottom</option>
        </Select>
        <MenuItem>Delete</MenuItem>
      </Menu>,
    );
    const select = screen.getByLabelText("Layer");
    select.focus();
    const unhandled = fireEvent.keyDown(select, { key: "ArrowDown" });
    expect(unhandled).toBe(true);
    expect(document.activeElement).toBe(select);
  });

  it("focuses the first item when asked, and reports Escape", () => {
    const onClose = jest.fn();
    render(
      <Menu focusFirst onClose={onClose}>
        <MenuItem disabled>Unavailable</MenuItem>
        <MenuItem>Open</MenuItem>
      </Menu>,
    );
    const open = screen.getByRole("menuitem", { name: "Open" });
    expect(document.activeElement).toBe(open);
    fireEvent.keyDown(open, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("shortcutBlocked", () => {
  const key = (target: Element, init: KeyboardEventInit = {}) => {
    let seen: KeyboardEvent | null = null;
    const listener = (event: KeyboardEvent) => {
      seen = event;
    };
    window.addEventListener("keydown", listener);
    fireEvent.keyDown(target, { key: "F5", ...init });
    window.removeEventListener("keydown", listener);
    return seen as unknown as KeyboardEvent;
  };

  it("lets a key through from the page itself", () => {
    render(<Button>Run</Button>);
    expect(shortcutBlocked(key(screen.getByRole("button")))).toBe(false);
  });

  it("blocks keys typed into fields unless the caller allows them", () => {
    render(
      <>
        <Input aria-label="Address" />
        <Select aria-label="Mode">
          <option>a</option>
        </Select>
        <div contentEditable suppressContentEditableWarning data-testid="rich" />
      </>,
    );
    const input = screen.getByLabelText("Address");
    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(screen.getByLabelText("Mode"))).toBe(true);
    expect(isEditableTarget(screen.getByTestId("rich"))).toBe(true);
    expect(shortcutBlocked(key(input))).toBe(true);
    expect(shortcutBlocked(key(input), { allowEditable: true })).toBe(false);
  });

  it("blocks every page shortcut while a dialog is open", () => {
    const { container } = render(
      <>
        <Button>Run</Button>
        <dialog open>
          <Input aria-label="Name" />
        </dialog>
      </>,
    );
    expect(shortcutBlocked(key(screen.getByRole("button", { name: "Run" })))).toBe(true);
    expect(
      shortcutBlocked(key(screen.getByLabelText("Name")), { allowEditable: true }),
    ).toBe(true);
    container.querySelector("dialog")!.removeAttribute("open");
    expect(shortcutBlocked(key(screen.getByRole("button", { name: "Run" })))).toBe(false);
  });

  it("leaves alone a key something else already handled", () => {
    render(<Button onKeyDown={(e) => e.preventDefault()}>Run</Button>);
    expect(shortcutBlocked(key(screen.getByRole("button")))).toBe(true);
  });
});
