/**
 * Status Bar Component
 * The terminal's bottom bar: link state, counters, view controls and version.
 */

import React from "react";
import { AppFooter, Button, StatusItem } from "@battlewithbytes/ui";
import type { StatusBarProps } from "./serialTerminal.types";
import { formatBytes, formatTransferRate } from "./serialUtils";
import { formatDuration } from "./terminalUtils";
import ActivityIndicator from "./ActivityIndicator";

export default function StatusBar({
  stats,
  isConnected,
  viewMode,
  onViewModeToggle,
  rxActive = false,
  txActive = false,
  embedded = false,
  autoScroll = true,
  onAutoScrollToggle,
}: StatusBarProps) {
  return (
    <AppFooter
      hideSiteLink={embedded}
      actions={
        <>
          {isConnected ? (
            <ActivityIndicator rxActive={rxActive} txActive={txActive} />
          ) : null}
          <label className="flex cursor-pointer select-none items-center gap-1.5 text-ink-muted hover:text-ink">
            <input
              type="checkbox"
              data-ui="checkbox"
              checked={autoScroll}
              onChange={onAutoScrollToggle}
              className="size-3.5 cursor-pointer accent-accent"
            />
            Auto-scroll
          </label>
          <Button
            size="xs"
            variant="secondary"
            onClick={onViewModeToggle}
            title="Switch between ASCII and hex view"
            className="uppercase"
          >
            {viewMode}
          </Button>
        </>
      }
    >
      <StatusItem tone={isConnected ? "ok" : "idle"}>
        {isConnected ? "Connected" : "Disconnected"}
      </StatusItem>
      <StatusItem label="RX">{formatBytes(stats.bytesReceived)}</StatusItem>
      <StatusItem label="TX">{formatBytes(stats.bytesSent)}</StatusItem>
      <StatusItem label="RX rate">
        {formatTransferRate(stats.receiveRate)}
      </StatusItem>
      <StatusItem label="TX rate">
        {formatTransferRate(stats.sendRate)}
      </StatusItem>
      {isConnected ? (
        <StatusItem label="Up">
          {formatDuration(stats.connectionDuration)}
        </StatusItem>
      ) : null}
    </AppFooter>
  );
}
