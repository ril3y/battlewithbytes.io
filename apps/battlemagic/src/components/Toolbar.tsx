"use client";

/**
 * Toolbar Component
 *
 * Icon-based quick action toolbar for common debugging operations
 * IDA Pro-inspired design with tooltips
 */

import React from "react";
import {
  HardDrive,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  StepForward,
} from "lucide-react";
import { Button } from "@battlewithbytes/ui";
import { ConnectionState } from "../lib/gdb/types";

interface ToolbarProps {
  gdbState: ConnectionState;
  targetAttached: boolean;
  uartConnected?: boolean;
  onConnectGdb?: () => void;
  onDisconnectGdb?: () => void;
  onConnectUart?: () => void;
  onDisconnectUart?: () => void;
  onScanTargets?: () => void;
  onHalt?: () => void;
  onRun?: () => void;
  onStep?: () => void;
  onReset?: () => void;
  onRefreshRegisters?: () => void;
  onRefreshMemory?: () => void;
}

// Note: uartConnected / onConnectGdb / onDisconnectGdb / onConnectUart /
// onDisconnectUart remain part of ToolbarProps (callers still pass them) but
// the toolbar itself no longer renders connection buttons, so they are not
// destructured here.
export default function Toolbar({
  gdbState,
  targetAttached,
  onScanTargets,
  onHalt,
  onRun,
  onStep,
  onReset,
  onRefreshRegisters,
  onRefreshMemory,
}: ToolbarProps) {
  const gdbConnected =
    gdbState === ConnectionState.CONNECTED ||
    gdbState === ConnectionState.ATTACHED;

  const Separator = () => <div className="mx-1 h-6 w-px bg-line" />;

  const ToolbarButton = ({
    icon,
    label,
    onClick,
    tone,
  }: {
    icon: React.ReactNode;
    label: string;
    onClick?: () => void;
    tone?: string;
  }) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      title={label}
      icon={icon}
      className={tone}
    >
      {label.split(" ")[0]}
    </Button>
  );

  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-line bg-surface px-2 py-1">
      {/* Target Scan */}
      {gdbConnected && !targetAttached && (
        <>
          <ToolbarButton
            icon={<Search aria-hidden="true" />}
            label="Scan targets"
            onClick={onScanTargets}
          />
          <Separator />
        </>
      )}

      {/* Debug Controls */}
      {targetAttached && (
        <>
          <ToolbarButton
            icon={<Play aria-hidden="true" />}
            label="Continue (F5)"
            onClick={onRun}
            tone="text-accent"
          />
          <ToolbarButton
            icon={<Pause aria-hidden="true" />}
            label="Pause (F6)"
            onClick={onHalt}
            tone="text-warn"
          />
          <ToolbarButton
            icon={<StepForward aria-hidden="true" />}
            label="Step Into (F7)"
            onClick={onStep}
            tone="text-info"
          />
          <ToolbarButton
            icon={<RotateCcw aria-hidden="true" />}
            label="Reset"
            onClick={onReset}
            tone="text-danger"
          />

          <Separator />

          <ToolbarButton
            icon={<RefreshCw aria-hidden="true" />}
            label="Refresh registers"
            onClick={onRefreshRegisters}
          />
          <ToolbarButton
            icon={<HardDrive aria-hidden="true" />}
            label="Refresh memory"
            onClick={onRefreshMemory}
          />
        </>
      )}
    </div>
  );
}
