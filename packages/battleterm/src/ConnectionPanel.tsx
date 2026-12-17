/**
 * Connection Panel Component
 * The terminal's top bar: identity, connect/disconnect, and the toolbar.
 */

import React from "react";
import { CircleHelp, Download, Eraser, Settings } from "lucide-react";
import { AppHeader, Button, IconButton } from "@battlewithbytes/ui";
import type { ConnectionPanelProps } from "./serialTerminal.types";

export default function ConnectionPanel({
  isConnected,
  onConnect,
  onDisconnect,
  error,
  onConfigClick,
  onHelpClick,
  onClear,
  onDownloadLog,
  logo,
  embedded = false,
}: ConnectionPanelProps) {
  const handleConnect = async () => {
    try {
      await onConnect();
    } catch (err) {
      console.error("Connection error:", err);
    }
  };

  const handleDisconnect = async () => {
    try {
      await onDisconnect();
    } catch (err) {
      console.error("Disconnection error:", err);
    }
  };

  return (
    <>
      <AppHeader
        name="BattleTerm"
        tagline="Browser serial terminal"
        logoSrc={logo}
        backHref={embedded ? null : undefined}
      >
        {isConnected ? (
          <Button variant="danger" size="sm" onClick={handleDisconnect}>
            Disconnect
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={handleConnect}
            title="Opens your browser's serial port picker"
          >
            Connect
          </Button>
        )}
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
        <IconButton label="Clear terminal" size="sm" onClick={onClear}>
          <Eraser aria-hidden="true" />
        </IconButton>
        <IconButton label="Download log" size="sm" onClick={onDownloadLog}>
          <Download aria-hidden="true" />
        </IconButton>
        <IconButton
          label={
            isConnected ? "Settings (disconnect to change them)" : "Settings"
          }
          size="sm"
          onClick={onConfigClick}
          disabled={isConnected}
        >
          <Settings aria-hidden="true" />
        </IconButton>
        <IconButton label="Help and shortcuts" size="sm" onClick={onHelpClick}>
          <CircleHelp aria-hidden="true" />
        </IconButton>
      </AppHeader>
      {error ? (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2 border-b border-danger/40 bg-danger/10 px-3 py-1.5 font-mono text-xs text-danger"
        >
          {error}
        </div>
      ) : null}
    </>
  );
}
