"use client";

/**
 * GDB Panel Component
 *
 * Provides GDB debugging interface for Black Magic Probe
 * Terminal-style interface for GDB commands and output with debug controls
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button, Input, Menu, MenuItem } from "@battlewithbytes/ui";
import { GdbClient } from "../lib/gdb/GdbClient";
import { Target, ConnectionState } from "../lib/gdb/types";
import DebugControlToolbar, { ExecutionState } from "./DebugControlToolbar";
import { useLogStore } from "../lib/stores/LogStore";

interface GdbPanelProps {
  gdbClient: GdbClient | null;
  output?: string[];
  targets: Target[];
  onAttachTarget: (targetId: number) => void;
  onScanSwd?: () => void;
  onClearOutput?: () => void;
  onOutput?: (text: string) => void;
  onClearAllBreakpoints?: () => void;
  breakpoints?: Array<{
    id: string;
    address: string;
    type: string;
    enabled: boolean;
  }>;
  registers?: Array<{ name: string; value: number; size: number }>;
  programCounter?: number;
}

export default function GdbPanel({
  gdbClient,
  output,
  targets,
  onAttachTarget,
  onScanSwd,
  onClearOutput,
  onOutput,
  onClearAllBreakpoints,
  breakpoints,
  registers,
  programCounter,
}: GdbPanelProps) {
  const [command, setCommand] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [executionState, setExecutionState] = useState<ExecutionState>(
    ExecutionState.STOPPED,
  );
  const [currentPC, setCurrentPC] = useState<number | undefined>();
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState("");
  const outputRef = useRef<HTMLDivElement>(null);

  // Subscribe to logs from store
  const gdbLogs = useLogStore((state) => state.gdbLogs);
  // Use props output if provided (legacy), otherwise use store logs
  const displayLogs = output || gdbLogs.map((l) => l.text);

  const isConnected = gdbClient?.isConnected() || false;
  const isAttached = gdbClient?.getState() === ConnectionState.ATTACHED;

  // Track execution state based on output
  useEffect(() => {
    if (displayLogs.length === 0) return;

    const lastLine = displayLogs[displayLogs.length - 1].toLowerCase();

    // Detect execution state changes from output
    if (
      lastLine.includes("[target stopped]") ||
      lastLine.includes("stopped at") ||
      lastLine.includes("signal")
    ) {
      setExecutionState(ExecutionState.STOPPED);

      // Extract PC from stop reply if available
      try {
        const pcMatch = lastLine.match(/pc[:\s]+0x([0-9a-f]+)/i);
        if (pcMatch) {
          setCurrentPC(parseInt(pcMatch[1], 16));
        }
      } catch {
        // Ignore parsing errors
      }
    } else if (
      lastLine.includes("[state] running") ||
      lastLine.includes("continuing")
    ) {
      setExecutionState(ExecutionState.RUNNING);
    }
  }, [displayLogs]);

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [displayLogs]); // Update scroll when logs change

  const handleCommandExecuted = useCallback((command: string) => {
    // Map command execution to state changes
    switch (command) {
      case "continue":
        setExecutionState(ExecutionState.RUNNING);
        break;
      case "halt":
        setExecutionState(ExecutionState.STOPPED);
        break;
      case "step_over":
      case "step_into":
        setExecutionState(ExecutionState.STEPPING);
        break;
    }
  }, []);

  // Handle custom commands before sending to GDB
  const handleCustomCommand = async (cmd: string): Promise<boolean> => {
    if (!onOutput) return false;

    const lowerCmd = cmd.toLowerCase();

    // Help command
    if (lowerCmd === "help" || lowerCmd === "?") {
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      onOutput("📖 BattleMagic Custom Commands:");
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      onOutput("  bp, breakpoints    - List all breakpoints");
      onOutput("  bpclear            - Clear all breakpoints (GDB + UI)");
      onOutput("  regs, registers    - Show all registers");
      onOutput("  pc                 - Show program counter");
      onOutput("  clear              - Clear console output");
      onOutput("  help, ?            - Show this help message");
      onOutput("");
      onOutput("💡 GDB RSP Commands:");
      onOutput("  g                  - Read all registers");
      onOutput("  c                  - Continue execution");
      onOutput("  s                  - Single step");
      onOutput("  m<addr>,<len>      - Read memory");
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      return true;
    }

    // List breakpoints
    if (lowerCmd === "bp" || lowerCmd === "breakpoints") {
      if (!breakpoints || breakpoints.length === 0) {
        onOutput("No breakpoints set");
        onOutput("💡 Tip: ARM Cortex-M supports ~4-6 hardware breakpoints");
        return true;
      }

      const hwBpCount = breakpoints.filter(
        (bp) => bp.type === "hardware",
      ).length;
      const swBpCount = breakpoints.filter(
        (bp) => bp.type === "software",
      ).length;

      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      onOutput("🔴 Breakpoints:");
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      breakpoints.forEach((bp, index) => {
        const status = bp.enabled ? "✓" : "✗";
        const type = bp.type === "hardware" ? "HW" : "SW";
        onOutput(`  ${status} #${index + 1}: ${bp.address} (${type})`);
      });
      onOutput("");
      onOutput(`Total: ${breakpoints.length} breakpoint(s)`);
      onOutput(`  Hardware: ${hwBpCount}/~6 (ARM Cortex-M limit)`);
      if (swBpCount > 0) {
        onOutput(`  Software: ${swBpCount} (⚠️ may not work with Flash)`);
      }
      if (hwBpCount >= 4) {
        onOutput("");
        onOutput("⚠️  Warning: Approaching hardware breakpoint limit!");
      }
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      return true;
    }

    // Show registers
    if (lowerCmd === "regs" || lowerCmd === "registers") {
      if (!registers || registers.length === 0) {
        onOutput("No register data available - attach to target first");
        return true;
      }

      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      onOutput("📊 Registers:");
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

      // Display in columns (4 per row)
      for (let i = 0; i < registers.length; i += 4) {
        const row = registers.slice(i, i + 4);
        const line = row
          .map(
            (r) =>
              `${r.name.padEnd(8)} 0x${r.value.toString(16).toUpperCase().padStart(8, "0")}`,
          )
          .join("  ");
        onOutput(`  ${line}`);
      }
      onOutput("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      return true;
    }

    // Show PC
    if (lowerCmd === "pc") {
      if (programCounter === undefined) {
        onOutput("PC not available - attach to target first");
        return true;
      }
      onOutput(
        `Program Counter: 0x${programCounter.toString(16).toUpperCase().padStart(8, "0")}`,
      );
      return true;
    }

    // Clear all breakpoints
    if (lowerCmd === "bpclear") {
      if (!onClearAllBreakpoints) {
        onOutput("Command not available");
        return true;
      }
      if (!breakpoints || breakpoints.length === 0) {
        onOutput("No breakpoints to clear");
        return true;
      }
      await onClearAllBreakpoints();
      return true;
    }

    // Clear console
    if (lowerCmd === "clear" || lowerCmd === "cls") {
      onClearOutput?.();
      return true;
    }

    return false;
  };

  const handleSendCommand = async () => {
    if (!gdbClient || !command.trim()) return;

    const cmd = command.trim();

    try {
      // Add to history
      setCommandHistory((prev) => [...prev, cmd]);
      setHistoryIndex(-1);

      // Echo the command to output
      if (onOutput) {
        onOutput(`> ${cmd}`);
      }

      // Check if this is a custom command first
      if (await handleCustomCommand(cmd)) {
        setCommand("");
        return;
      }

      // Send command and get response
      const response = await gdbClient.sendCommand(cmd);
      setCommand("");

      // Display response based on type
      if (onOutput) {
        switch (response.type) {
          case "ok":
            onOutput("OK");
            break;
          case "error":
            onOutput(`ERROR: ${response.code || "Unknown error"}`);
            break;
          case "data":
            // Note: For monitor commands (O packets), output is also shown via onTargetOutput callback with [Target] prefix.
            // This raw output helps users see the exact GDB response for debugging.
            // For other commands (memory/register reads), this is the only output shown.
            if (response.data && response.data.trim()) {
              onOutput(response.data);
            } else {
              // Empty data - show OK
              onOutput("(no data)");
            }
            break;
          case "signal":
            onOutput(`Signal: ${response.signal}`);
            break;
          case "empty":
            // Empty response - GDB commands like 'i r' may return empty on RSP protocol
            onOutput("(empty response - command not supported in RSP mode)");
            if (cmd.startsWith("i ") || cmd.startsWith("info ")) {
              onOutput(
                'Tip: Use RSP commands instead, or try "help" for custom commands',
              );
            }
            break;
          default:
            onOutput(JSON.stringify(response));
        }
      }
    } catch (error) {
      // Show error to user
      if (onOutput) {
        onOutput(
          `Command failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSendCommand();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex =
          historyIndex === -1
            ? commandHistory.length - 1
            : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCommand(commandHistory[newIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setCommand("");
        } else {
          setHistoryIndex(newIndex);
          setCommand(commandHistory[newIndex]);
        }
      }
    }
  };

  return (
    <div className="h-full flex flex-col bg-ground">
      {/* Panel Header */}
      <div className="bg-surface border-b border-line p-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-accent font-mono font-semibold">GDB</span>
          <span className="text-ink-faint">|</span>
          <span
            className={`text-xs font-mono ${isConnected ? "text-accent" : "text-danger"}`}
          >
            {isConnected ? "Connected" : "Disconnected"}
          </span>
          {isAttached && (
            <>
              <span className="text-ink-faint">|</span>
              <span className="text-xs font-mono text-info">Attached</span>
            </>
          )}
          {currentPC !== undefined && (
            <>
              <span className="text-ink-faint">|</span>
              <span className="text-xs font-mono text-violet">
                PC: 0x{currentPC.toString(16).toUpperCase().padStart(8, "0")}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Debug Control Toolbar - Show when connected */}
      {isConnected && (
        <DebugControlToolbar
          gdbClient={gdbClient}
          executionState={executionState}
          onCommandExecuted={handleCommandExecuted}
          isAttached={isAttached}
        />
      )}

      {/* Quick Actions - Show when connected */}
      {isConnected && (
        <div className="bg-surface border-b border-line p-2 flex gap-2 flex-wrap flex-shrink-0">
          <Button
            size="xs"
            onClick={() => gdbClient?.sendCommand("qRcmd,76657273696f6e")}
            title="Get probe version"
          >
            Version
          </Button>
          <Button
            size="xs"
            onClick={() => onScanSwd?.()}
            disabled={!isConnected}
            title="Scan for SWD targets"
          >
            Scan SWD
          </Button>
          <Button
            size="xs"
            onClick={() => gdbClient?.sendCommand("qRcmd,6a7461675f7363616e")}
            title="Scan for JTAG targets"
          >
            Scan JTAG
          </Button>
          <Button
            size="xs"
            onClick={() => gdbClient?.sendCommand("g")}
            title="Read all registers"
          >
            Read regs
          </Button>
        </div>
      )}

      {/* Target List - Show when targets are available */}
      {targets.length > 0 && (
        <div className="bg-surface border-b border-line p-3 flex-shrink-0">
          <div className="text-xs text-ink-muted mb-2">Available targets:</div>
          <div className="space-y-1">
            {targets.map((target) => (
              <Button
                key={target.id}
                block
                size="sm"
                variant="outline"
                className="justify-start"
                onClick={() => onAttachTarget(target.id)}
              >
                <span>{target.id}:</span> {target.description}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Terminal Output */}
      <div
        ref={outputRef}
        className="flex-1 overflow-auto p-4 font-mono text-sm bg-ground relative"
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();

          // Get selected text BEFORE showing menu
          const selection = window.getSelection();
          const selected = selection?.toString() || "";
          setSelectedText(selected);

          setContextMenuPos({ x: e.clientX, y: e.clientY });
          setShowContextMenu(true);
        }}
        onClick={(e) => {
          // Only close menu if clicking outside, not on text
          if (!e.defaultPrevented) {
            setShowContextMenu(false);
          }
        }}
      >
        {displayLogs.length === 0 ? (
          <div className="text-ink-muted">
            <div className="mb-4">
              <span className="text-accent">BattleMagic GDB Interface</span>
            </div>
            <div className="mb-2 text-ink-faint">
              # Connect using the connection bar above
            </div>
            <div className="mb-2 text-ink-faint">
              # Use quick action buttons or enter raw GDB commands
            </div>
          </div>
        ) : (
          <div className="text-ink space-y-1">
            {displayLogs.map((line, index) => (
              <div key={index} className="whitespace-pre-wrap break-words">
                {line}
              </div>
            ))}
          </div>
        )}

        {/* Context Menu */}
        {showContextMenu && (
          <Menu
            aria-label="Console actions"
            className="fixed z-50"
            style={{ left: contextMenuPos.x, top: contextMenuPos.y }}
            onClick={(e) => e.stopPropagation()}
          >
            {selectedText && (
              <MenuItem
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    await navigator.clipboard.writeText(selectedText);
                    setShowContextMenu(false);
                  } catch (err) {
                    console.error("Failed to copy:", err);
                    // Fallback: try using execCommand
                    try {
                      const textArea = document.createElement("textarea");
                      textArea.value = selectedText;
                      textArea.style.position = "fixed";
                      textArea.style.opacity = "0";
                      document.body.appendChild(textArea);
                      textArea.select();
                      document.execCommand("copy");
                      document.body.removeChild(textArea);
                      setShowContextMenu(false);
                    } catch (fallbackErr) {
                      console.error("Fallback copy also failed:", fallbackErr);
                    }
                  }
                }}
              >
                Copy ({selectedText.length} chars)
              </MenuItem>
            )}
            <MenuItem
              onClick={async () => {
                try {
                  const allText = displayLogs.join("\n");
                  await navigator.clipboard.writeText(allText);
                  setShowContextMenu(false);
                } catch (err) {
                  console.error("Failed to copy all:", err);
                }
              }}
            >
              Copy all
            </MenuItem>
            <MenuItem
              onClick={() => {
                onClearOutput?.();
                setShowContextMenu(false);
              }}
            >
              Clear console
            </MenuItem>
          </Menu>
        )}
      </div>

      {/* Command Input */}
      <div className="bg-surface border-t border-line p-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-accent font-mono">(gdb)</span>
          <Input
            type="text"
            aria-label="GDB command"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter GDB command..."
            disabled={!isConnected}
            className="flex-1"
          />
          <Button
            onClick={handleSendCommand}
            disabled={!isConnected || !command.trim()}
          >
            Send
          </Button>
        </div>
        <div className="text-xs text-ink-faint mt-2">
          Use up/down arrows for command history
        </div>
      </div>
    </div>
  );
}
