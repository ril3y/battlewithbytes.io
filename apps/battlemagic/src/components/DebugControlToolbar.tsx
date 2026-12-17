"use client";

/**
 * Debug Control Toolbar Component
 *
 * Provides intuitive debug control buttons for GDB execution control.
 * Supports: Continue, Pause, Step Over, Step Into, Step Out, Restart, Reset
 * with keyboard shortcuts and visual feedback.
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  StepForward,
  type LucideIcon,
} from "lucide-react";
import { Button, shortcutBlocked } from "@battlewithbytes/ui";
import { GdbClient } from "../lib/gdb/GdbClient";

export enum ExecutionState {
  STOPPED = "stopped",
  RUNNING = "running",
  STEPPING = "stepping",
  UNKNOWN = "unknown",
}

interface DebugControlToolbarProps {
  gdbClient: GdbClient | null;
  executionState: ExecutionState;
  onCommandExecuted?: (command: string) => void;
  isAttached: boolean;
}

interface ButtonConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  tooltip: string;
  command: () => Promise<void>;
  disabled: (state: ExecutionState, isAttached: boolean) => boolean;
  variant: "ghost" | "danger";
  shortcut?: string;
}

export default function DebugControlToolbar({
  gdbClient,
  executionState,
  onCommandExecuted,
  isAttached,
}: DebugControlToolbarProps) {
  const [isExecuting, setIsExecuting] = useState(false);

  const executeCommand = useCallback(
    async (command: () => Promise<void>, commandName: string) => {
      if (isExecuting) return;

      setIsExecuting(true);
      try {
        await command();
        onCommandExecuted?.(commandName);
      } catch (error) {
        console.error(`Failed to execute ${commandName}:`, error);
      } finally {
        setIsExecuting(false);
      }
    },
    [isExecuting, onCommandExecuted],
  );

  const handleContinue = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.continue();
    }, "continue");
  }, [gdbClient, executeCommand]);

  const handlePause = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.halt();
    }, "halt");
  }, [gdbClient, executeCommand]);

  const handleStepOver = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.step();
    }, "step_over");
  }, [gdbClient, executeCommand]);

  const handleStepInto = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.step();
    }, "step_into");
  }, [gdbClient, executeCommand]);

  const handleStepOut = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.sendCommand("finish");
    }, "step_out");
  }, [gdbClient, executeCommand]);

  const handleRestart = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.sendCommand("run");
    }, "restart");
  }, [gdbClient, executeCommand]);

  const handleReset = useCallback(async () => {
    await executeCommand(async () => {
      await gdbClient?.reset();
    }, "reset");
  }, [gdbClient, executeCommand]);

  // Keyboard shortcut handler. These are function keys, which type nothing,
  // so they work while the console input has focus; they never act through
  // an open dialog, and they obey the same rules as the buttons below.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gdbClient?.isConnected() || !isAttached) return;
      if (!["F5", "F6", "F10", "F11"].includes(e.code)) return;
      if (shortcutBlocked(e, { allowEditable: true })) return;

      const running = executionState === ExecutionState.RUNNING;
      e.preventDefault();
      switch (e.code) {
        case "F5":
          if (e.ctrlKey && e.shiftKey) handleRestart();
          else if (!running) handleContinue();
          break;
        case "F6":
          if (running) handlePause();
          break;
        case "F10":
          if (!running) handleStepOver();
          break;
        case "F11":
          if (running) break;
          if (e.shiftKey) handleStepOut();
          else handleStepInto();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    gdbClient,
    isAttached,
    executionState,
    handleContinue,
    handlePause,
    handleStepOver,
    handleStepInto,
    handleStepOut,
    handleRestart,
  ]);

  const buttons: ButtonConfig[] = [
    {
      id: "continue",
      label: "Continue",
      icon: Play,
      tooltip: "Resume execution (F5)",
      command: handleContinue,
      disabled: (state) => state === ExecutionState.RUNNING,
      variant: "ghost",
      shortcut: "F5",
    },
    {
      id: "pause",
      label: "Pause",
      icon: Pause,
      tooltip: "Halt execution (F6)",
      command: handlePause,
      disabled: (state) => state !== ExecutionState.RUNNING,
      variant: "ghost",
      shortcut: "F6",
    },
    {
      id: "step-over",
      label: "Step over",
      icon: StepForward,
      tooltip: "Step over function calls (F10)",
      command: handleStepOver,
      disabled: (state) => state === ExecutionState.RUNNING,
      variant: "ghost",
      shortcut: "F10",
    },
    {
      id: "step-into",
      label: "Step into",
      icon: ArrowDownToLine,
      tooltip: "Step into functions (F11)",
      command: handleStepInto,
      disabled: (state) => state === ExecutionState.RUNNING,
      variant: "ghost",
      shortcut: "F11",
    },
    {
      id: "step-out",
      label: "Step out",
      icon: ArrowUpFromLine,
      tooltip: "Step out of current function (Shift+F11)",
      command: handleStepOut,
      disabled: (state) => state === ExecutionState.RUNNING,
      variant: "ghost",
      shortcut: "Shift+F11",
    },
    {
      id: "restart",
      label: "Restart",
      icon: RotateCcw,
      tooltip: "Restart execution (Ctrl+Shift+F5)",
      command: handleRestart,
      disabled: () => false,
      variant: "ghost",
      shortcut: "Ctrl+Shift+F5",
    },
    {
      id: "reset",
      label: "Reset",
      icon: RefreshCw,
      tooltip: "Reset target",
      command: handleReset,
      disabled: () => false,
      variant: "danger",
    },
  ];

  const stateTone =
    executionState === ExecutionState.RUNNING
      ? "text-accent"
      : executionState === ExecutionState.STEPPING
        ? "text-warn"
        : executionState === ExecutionState.STOPPED
          ? "text-danger"
          : "text-ink-muted";
  const stateDot =
    executionState === ExecutionState.RUNNING
      ? "bg-accent"
      : executionState === ExecutionState.STEPPING
        ? "bg-warn"
        : "bg-danger";

  return (
    <div className="bg-surface border-b border-line p-2 flex gap-1 flex-wrap flex-shrink-0">
      {/* Execution State Indicator */}
      <div
        className={`flex items-center gap-2 px-2 pr-3 rounded-control ${
          executionState === ExecutionState.RUNNING
            ? "border-r border-l border-accent/50 bg-accent/10"
            : "border-r border-line"
        }`}
      >
        <div className="text-xs text-ink-muted">State:</div>
        <div
          className={`text-xs font-mono font-semibold flex items-center gap-1 ${stateTone}`}
        >
          {executionState !== ExecutionState.UNKNOWN && (
            <span
              aria-hidden="true"
              className={`inline-block w-2 h-2 rounded-full ${stateDot}`}
            />
          )}
          <span>{executionState.toUpperCase()}</span>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex gap-1">
        {buttons.map((button) => {
          const isDisabled =
            button.disabled(executionState, isAttached) ||
            !isAttached ||
            isExecuting;
          const Icon = button.icon;

          return (
            <Button
              key={button.id}
              size="sm"
              variant={button.variant}
              onClick={() => button.command()}
              disabled={isDisabled}
              title={
                button.shortcut
                  ? `${button.tooltip} [${button.shortcut}]`
                  : button.tooltip
              }
              icon={<Icon aria-hidden="true" />}
            >
              <span className="hidden sm:inline">{button.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Execution Status Text */}
      {isExecuting && (
        <div className="flex items-center gap-2 ml-auto">
          <div className="text-xs text-ink-muted">Executing command...</div>
        </div>
      )}
    </div>
  );
}
