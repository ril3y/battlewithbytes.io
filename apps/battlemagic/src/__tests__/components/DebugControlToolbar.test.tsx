/**
 * DebugControlToolbar keyboard shortcuts.
 *
 * The toolbar listens on window, so it also hears keys pressed inside a
 * modal dialog. These tests pin down when a function key may drive the
 * target and when it must not.
 */

import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import DebugControlToolbar from "../../components/DebugControlToolbar";
import { ExecutionState } from "../../lib/gdb/types";
import type { GdbClient } from "../../lib/gdb/GdbClient";

function mockClient() {
  return {
    isConnected: jest.fn(() => true),
    continue: jest.fn(() => Promise.resolve()),
    halt: jest.fn(() => Promise.resolve()),
    step: jest.fn(() => Promise.resolve()),
    reset: jest.fn(() => Promise.resolve()),
    sendCommand: jest.fn(() => Promise.resolve()),
  };
}

function setup(
  executionState = ExecutionState.STOPPED,
  extra: React.ReactNode = null,
) {
  const client = mockClient();
  render(
    <>
      <DebugControlToolbar
        gdbClient={client as unknown as GdbClient}
        executionState={executionState}
        isAttached
      />
      {extra}
    </>,
  );
  return client;
}

const press = async (target: Element | Window, init: KeyboardEventInit) => {
  await act(async () => {
    fireEvent.keyDown(target, init);
  });
};

describe("DebugControlToolbar shortcuts", () => {
  it("continues on F5 from the page", async () => {
    const client = setup();
    await press(document.body, { code: "F5" });
    expect(client.continue).toHaveBeenCalledTimes(1);
  });

  it("still works while the console input has focus", async () => {
    const client = setup(
      ExecutionState.STOPPED,
      <input aria-label="GDB command" />,
    );
    await press(screen.getByLabelText("GDB command"), { code: "F10" });
    expect(client.step).toHaveBeenCalledTimes(1);
  });

  it("does nothing through an open dialog", async () => {
    const client = setup(
      ExecutionState.STOPPED,
      <dialog open>
        <input aria-label="Address" />
      </dialog>,
    );
    const field = screen.getByLabelText("Address");
    await press(field, { code: "F5" });
    await press(field, { code: "F6" });
    await press(field, { code: "F10" });
    await press(field, { code: "F11" });
    await press(field, { code: "F11", shiftKey: true });
    await press(field, { code: "F5", ctrlKey: true, shiftKey: true });
    await press(document.body, { code: "F5" });
    expect(client.continue).not.toHaveBeenCalled();
    expect(client.halt).not.toHaveBeenCalled();
    expect(client.step).not.toHaveBeenCalled();
    expect(client.sendCommand).not.toHaveBeenCalled();
  });

  it("follows the same rules as the buttons while the target runs", async () => {
    const client = setup(ExecutionState.RUNNING);
    await press(document.body, { code: "F5" });
    await press(document.body, { code: "F10" });
    await press(document.body, { code: "F11" });
    expect(client.continue).not.toHaveBeenCalled();
    expect(client.step).not.toHaveBeenCalled();
    await press(document.body, { code: "F6" });
    expect(client.halt).toHaveBeenCalledTimes(1);
  });

  it("does not pause a target that is already stopped", async () => {
    const client = setup(ExecutionState.STOPPED);
    await press(document.body, { code: "F6" });
    expect(client.halt).not.toHaveBeenCalled();
  });
});
