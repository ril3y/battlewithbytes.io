"use client";

/**
 * StatusBar Component
 *
 * The bottom bar: probe and UART link state, target, execution state, and the
 * build version.
 */

import React from "react";
import { AppFooter, StatusItem } from "@battlewithbytes/ui";
import { ConnectionState, BmpVersion, Target } from "../lib/gdb/types";

interface StatusBarProps {
  gdbState: ConnectionState;
  uartConnected: boolean;
  bmpVersion?: BmpVersion | null;
  currentTarget?: Target | null;
  programCounter?: number;
  executionState?: "running" | "stopped" | "stepping";
  lastUpdate?: Date;
}

const EXECUTION = {
  running: { label: "Running", tone: "ok" },
  stopped: { label: "Stopped", tone: "warn" },
  stepping: { label: "Stepping", tone: "info" },
} as const;

export default function StatusBar({
  gdbState,
  uartConnected,
  bmpVersion,
  currentTarget,
  programCounter,
  executionState = "stopped",
  lastUpdate,
}: StatusBarProps) {
  const gdbConnected =
    gdbState === ConnectionState.CONNECTED ||
    gdbState === ConnectionState.ATTACHED;
  const targetAttached = gdbState === ConnectionState.ATTACHED;

  return (
    <AppFooter>
      <StatusItem label="GDB" tone={gdbConnected ? "ok" : "idle"}>
        {gdbState}
      </StatusItem>
      <StatusItem label="UART" tone={uartConnected ? "ok" : "idle"}>
        {uartConnected ? "connected" : "disconnected"}
      </StatusItem>
      {bmpVersion ? (
        <StatusItem label="BMP">{bmpVersion.firmware}</StatusItem>
      ) : null}
      {currentTarget ? (
        <StatusItem label="Target">{currentTarget.description}</StatusItem>
      ) : null}
      {targetAttached && programCounter !== undefined ? (
        <StatusItem label="PC">
          0x{programCounter.toString(16).toUpperCase().padStart(8, "0")}
        </StatusItem>
      ) : null}
      {targetAttached ? (
        <StatusItem label="State" tone={EXECUTION[executionState].tone}>
          {EXECUTION[executionState].label}
        </StatusItem>
      ) : null}
      {lastUpdate ? (
        <StatusItem label="Updated">
          {lastUpdate.toLocaleTimeString()}
        </StatusItem>
      ) : null}
    </AppFooter>
  );
}
