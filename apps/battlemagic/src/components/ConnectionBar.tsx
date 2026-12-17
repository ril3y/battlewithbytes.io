"use client";

/**
 * Connection Bar Component
 *
 * Provides connection controls for both GDB and UART serial ports
 * Plus target control buttons for debugging operations
 */

import React from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { Button, Select } from "@battlewithbytes/ui";
import { ConnectionState, BmpVersion } from "../lib/gdb/types";
import { versionManager } from "../lib/version/VersionManager";

interface ConnectionBarProps {
  gdbState: ConnectionState;
  uartConnected: boolean;
  targetAttached: boolean;
  baudRate: number;
  bmpVersion?: BmpVersion | null;
  onBaudRateChange: (rate: number) => void;
  onConnectGdb: (event?: React.MouseEvent) => void;
  onDisconnectGdb: () => void;
  onConnectUart: () => void;
  onDisconnectUart: () => void;
  onScanTargets: () => void;
  onHalt: () => void;
  onRun: () => void;
  onReset: () => void;
  onStep: () => void;
  hasStoredGdbPort: boolean;
  hasStoredUartPort: boolean;
  onClearSavedPorts?: () => void;
  onCheckVersion?: () => void;
}

// Common baudrates for serial communication
// Note: Black Magic Probe over USB CDC ignores baudrate (runs at USB speed)
// These settings only matter for hardware UART connections
const BAUD_RATES = [
  115200, // Standard - always works
  230400, // 2x - widely supported
  460800, // 4x - good performance
  921600, // 8x - may not work on all hardware
  1000000, // 1M - requires good signal quality
  2000000, // 2M - rarely supported
];

export default function ConnectionBar({
  gdbState,
  uartConnected,
  targetAttached,
  baudRate,
  bmpVersion,
  onBaudRateChange,
  onConnectGdb,
  onDisconnectGdb,
  onConnectUart,
  onDisconnectUart,
  onScanTargets,
  onHalt,
  onRun,
  onReset,
  onStep,
  hasStoredGdbPort,
  hasStoredUartPort,
  onClearSavedPorts,
  onCheckVersion,
}: ConnectionBarProps) {
  const gdbConnected =
    gdbState === ConnectionState.CONNECTED ||
    gdbState === ConnectionState.ATTACHED;
  const isConnecting = gdbState === ConnectionState.CONNECTING;

  // Update version manager when version changes
  React.useEffect(() => {
    if (bmpVersion) {
      versionManager.setVersion(bmpVersion);
    }
  }, [bmpVersion]);

  const getVersionBadge = () => {
    if (!bmpVersion) return null;

    const color = versionManager.getVersionBadgeColor();
    const display = versionManager.getDisplayVersion();

    const colorClasses = {
      green: "bg-accent/10 border-accent/40 text-accent",
      yellow: "bg-warn/10 border-warn/40 text-warn",
      red: "bg-danger/10 border-danger/40 text-danger",
    };

    return (
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-ink-muted">BMP:</span>
        <span
          className={`px-2 py-0.5 text-xs font-mono rounded-control border ${colorClasses[color]}`}
        >
          {display}
        </span>
        {color !== "green" && onCheckVersion && (
          <Button variant="ghost" size="xs" onClick={onCheckVersion}>
            Check
          </Button>
        )}
      </div>
    );
  };

  const sep = <span aria-hidden="true" className="h-4 w-px bg-line" />;

  return (
    <div className="bg-surface border-b border-line p-3 flex items-center justify-between flex-shrink-0">
      {/* Connection Controls */}
      <div className="flex items-center gap-4">
        {/* GDB Connection */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-ink-muted">GDB:</span>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                gdbState === ConnectionState.CONNECTED
                  ? "bg-accent"
                  : gdbState === ConnectionState.ATTACHED
                    ? "bg-info"
                    : gdbState === ConnectionState.CONNECTING
                      ? // Pulses because something is in progress.
                        "bg-warn motion-safe:animate-pulse"
                      : gdbState === ConnectionState.ERROR
                        ? "bg-danger"
                        : "bg-line-strong"
              }`}
              title={gdbState}
            />
            <Button
              size="sm"
              variant={
                gdbConnected
                  ? "danger"
                  : hasStoredGdbPort
                    ? "secondary"
                    : "outline"
              }
              onClick={gdbConnected ? onDisconnectGdb : onConnectGdb}
              disabled={isConnecting}
              title={
                hasStoredGdbPort
                  ? "Quick connect to last used port (hold Shift to select new port)"
                  : "Select GDB port"
              }
            >
              {isConnecting
                ? "Connecting..."
                : gdbConnected
                  ? "Disconnect"
                  : hasStoredGdbPort
                    ? "Quick connect"
                    : "Connect"}
            </Button>
          </div>
        </div>

        {sep}

        {/* UART Connection */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-ink-muted">UART:</span>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                uartConnected ? "bg-accent" : "bg-line-strong"
              }`}
            />
            <Button
              size="sm"
              variant={
                uartConnected
                  ? "danger"
                  : hasStoredUartPort
                    ? "secondary"
                    : "outline"
              }
              onClick={uartConnected ? onDisconnectUart : onConnectUart}
              title={
                hasStoredUartPort
                  ? "Quick connect to last used port"
                  : "Select UART port"
              }
            >
              {uartConnected
                ? "Disconnect"
                : hasStoredUartPort
                  ? "Quick connect"
                  : "Connect"}
            </Button>
          </div>
        </div>

        {sep}

        {/* Baudrate Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-ink-muted">Baud:</span>
          <Select
            controlSize="sm"
            aria-label="Baud rate"
            wrapperClassName="w-auto"
            value={baudRate}
            onChange={(e) => onBaudRateChange(Number(e.target.value))}
          >
            {BAUD_RATES.map((rate) => (
              <option key={rate} value={rate}>
                {rate.toLocaleString()} {rate === 230400 ? "(USB CDC)" : ""}
              </option>
            ))}
          </Select>
        </div>

        {/* Clear Saved Ports Button */}
        {(hasStoredGdbPort || hasStoredUartPort) && onClearSavedPorts && (
          <>
            {sep}
            <Button
              size="sm"
              variant="ghost"
              onClick={onClearSavedPorts}
              title="Clear saved port connections"
            >
              Clear saved
            </Button>
          </>
        )}

        {/* Version Badge */}
        {gdbConnected && (
          <>
            {sep}
            {getVersionBadge()}
          </>
        )}

        {/* Scan Targets Button */}
        {gdbConnected && !targetAttached && (
          <>
            {sep}
            <Button size="sm" variant="outline" onClick={onScanTargets}>
              Scan targets
            </Button>
          </>
        )}
      </div>

      {/* Target Control Buttons */}
      {targetAttached && (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={onHalt}
            icon={<Pause aria-hidden="true" />}
            title="Halt target execution (Ctrl+C)"
          >
            Halt
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onRun}
            icon={<Play aria-hidden="true" />}
            title="Resume target execution"
          >
            Run
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onStep}
            icon={<StepForward aria-hidden="true" />}
            title="Step one instruction"
          >
            Step
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={onReset}
            icon={<RotateCcw aria-hidden="true" />}
            title="Reset target device"
          >
            Reset
          </Button>
        </div>
      )}
    </div>
  );
}
