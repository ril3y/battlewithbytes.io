"use client";

/**
 * Breakpoints Manager Component
 *
 * Manages hardware and software breakpoints for debugging
 */

import React, { useState, useCallback, useRef } from "react";
import { Pause, Play, Plus, X } from "lucide-react";
import {
  Badge,
  Button,
  IconButton,
  Input,
  Select,
  buttonClasses,
} from "@battlewithbytes/ui";
import { GdbClient } from "../lib/gdb/GdbClient";

export interface Breakpoint {
  id: string;
  address: string;
  type: "hardware" | "software";
  enabled: boolean;
  condition?: string;
  hitCount?: number;
  symbol?: string;
  description?: string;
}

interface BreakpointsManagerProps {
  gdbClient: GdbClient | null;
  isConnected: boolean;
  onOutput?: (message: string) => void;
  breakpoints?: Breakpoint[];
  setBreakpoints?: React.Dispatch<React.SetStateAction<Breakpoint[]>>;
}

export default function BreakpointsManager({
  gdbClient,
  isConnected,
  onOutput,
  breakpoints: breakpointsProp,
  setBreakpoints: setBreakpointsProp,
}: BreakpointsManagerProps) {
  // Use local state if props not provided (fallback for standalone use)
  const [localBreakpoints, setLocalBreakpoints] = useState<Breakpoint[]>([]);

  const breakpoints = breakpointsProp ?? localBreakpoints;
  const setBreakpoints = setBreakpointsProp ?? setLocalBreakpoints;
  const [newAddress, setNewAddress] = useState("");
  const [newSymbol, setNewSymbol] = useState("");
  const [newCondition, setNewCondition] = useState("");
  const [breakpointType, setBreakpointType] = useState<"hardware" | "software">(
    "software",
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate unique ID for breakpoints
  const generateId = () =>
    `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Add a new breakpoint
  const handleAddBreakpoint = useCallback(async () => {
    if (!gdbClient || !isConnected) {
      onOutput?.("[Error] Not connected to target");
      return;
    }

    const addressOrSymbol = newAddress || newSymbol;
    if (!addressOrSymbol) {
      onOutput?.("[Error] Address or symbol required");
      return;
    }

    try {
      // For addresses, convert to number; for symbols, keep as string
      let gdbAddress: number | string = addressOrSymbol;
      if (newAddress) {
        // User entered an address
        const addressNum =
          addressOrSymbol.startsWith("0x") || addressOrSymbol.startsWith("0X")
            ? parseInt(addressOrSymbol, 16)
            : parseInt(addressOrSymbol, 10);

        if (isNaN(addressNum)) {
          onOutput?.(`[Error] Invalid address format: ${addressOrSymbol}`);
          return;
        }
        gdbAddress = addressNum;
      }

      // Insert breakpoint via GDB
      await gdbClient.insertBreakpoint(
        gdbAddress,
        breakpointType === "hardware",
      );

      // Add to local state (store as string for display)
      const displayAddress =
        typeof gdbAddress === "number"
          ? `0x${gdbAddress.toString(16).toUpperCase()}`
          : gdbAddress;

      const newBreakpoint: Breakpoint = {
        id: generateId(),
        address: displayAddress,
        type: breakpointType,
        enabled: true,
        condition: newCondition || undefined,
        symbol: newSymbol || undefined,
        description: newSymbol
          ? `Symbol: ${newSymbol}`
          : `Address: ${displayAddress}`,
        hitCount: 0,
      };

      setBreakpoints((prev) => [...prev, newBreakpoint]);
      onOutput?.(
        `[Breakpoint] Added ${breakpointType} breakpoint at ${displayAddress}`,
      );

      // Clear form
      setNewAddress("");
      setNewSymbol("");
      setNewCondition("");
      setShowAddForm(false);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      onOutput?.(`[Error] Failed to add breakpoint: ${errorMsg}`);
    }
  }, [
    gdbClient,
    isConnected,
    newAddress,
    newSymbol,
    newCondition,
    breakpointType,
    onOutput,
    setBreakpoints,
  ]);

  // Remove a breakpoint
  const handleRemoveBreakpoint = useCallback(
    async (bp: Breakpoint) => {
      if (!gdbClient || !isConnected) {
        onOutput?.("[Error] Not connected to target");
        return;
      }

      try {
        // Convert address string to number for GDB command
        const addressNum =
          bp.address.startsWith("0x") || bp.address.startsWith("0X")
            ? parseInt(bp.address, 16)
            : parseInt(bp.address, 10);

        if (isNaN(addressNum)) {
          onOutput?.(`[Error] Invalid breakpoint address: ${bp.address}`);
          return;
        }

        // Remove from GDB
        await gdbClient.removeBreakpoint(addressNum, bp.type === "hardware");

        // Remove from local state
        setBreakpoints((prev) => prev.filter((b) => b.id !== bp.id));
        onOutput?.(`[Breakpoint] Removed breakpoint at ${bp.address}`);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        onOutput?.(
          `[Error] Failed to remove breakpoint at ${bp.address}: ${errorMsg}`,
        );
      }
    },
    [gdbClient, isConnected, onOutput, setBreakpoints],
  );

  // Toggle breakpoint enabled/disabled
  const handleToggleBreakpoint = useCallback(
    async (bp: Breakpoint) => {
      if (!gdbClient || !isConnected) {
        onOutput?.("[Error] Not connected to target");
        return;
      }

      try {
        // Convert address string to number for GDB command
        const addressNum =
          bp.address.startsWith("0x") || bp.address.startsWith("0X")
            ? parseInt(bp.address, 16)
            : parseInt(bp.address, 10);

        if (isNaN(addressNum)) {
          onOutput?.(`[Error] Invalid breakpoint address: ${bp.address}`);
          return;
        }

        if (bp.enabled) {
          // Disable by removing from GDB but keep in list
          await gdbClient.removeBreakpoint(addressNum, bp.type === "hardware");
        } else {
          // Re-enable by adding back to GDB
          await gdbClient.insertBreakpoint(addressNum, bp.type === "hardware");
        }

        // Update local state
        setBreakpoints((prev) =>
          prev.map((b) => (b.id === bp.id ? { ...b, enabled: !b.enabled } : b)),
        );

        onOutput?.(
          `[Breakpoint] ${bp.enabled ? "Disabled" : "Enabled"} breakpoint at ${bp.address}`,
        );
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        onOutput?.(
          `[Error] Failed to toggle breakpoint at ${bp.address}: ${errorMsg}`,
        );
      }
    },
    [gdbClient, isConnected, onOutput, setBreakpoints],
  );

  // Clear all breakpoints
  const handleClearAll = useCallback(async () => {
    if (!gdbClient || !isConnected) {
      onOutput?.("[Error] Not connected to target");
      return;
    }

    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    // Remove all breakpoints from GDB
    for (const bp of breakpoints) {
      if (bp.enabled) {
        try {
          // Convert address string to number for GDB command
          const addressNum =
            bp.address.startsWith("0x") || bp.address.startsWith("0X")
              ? parseInt(bp.address, 16)
              : parseInt(bp.address, 10);

          if (isNaN(addressNum)) {
            failCount++;
            errors.push(`Invalid address: ${bp.address}`);
            continue;
          }

          await gdbClient.removeBreakpoint(addressNum, bp.type === "hardware");
          successCount++;
        } catch (error) {
          failCount++;
          const errorMsg =
            error instanceof Error ? error.message : String(error);
          errors.push(`${bp.address}: ${errorMsg}`);
        }
      }
    }

    // Clear local state regardless of GDB errors
    setBreakpoints([]);

    // Report results
    if (failCount === 0) {
      onOutput?.(
        `[Breakpoint] Cleared all breakpoints (${successCount} removed)`,
      );
    } else {
      onOutput?.(
        `[Breakpoint] Cleared breakpoints: ${successCount} removed, ${failCount} failed`,
      );
      errors.forEach((err) => onOutput?.(`[Error] ${err}`));
    }
  }, [gdbClient, isConnected, breakpoints, onOutput, setBreakpoints]);

  // Export breakpoints to JSON
  const handleExport = useCallback(() => {
    const data = JSON.stringify(breakpoints, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `breakpoints_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onOutput?.("[Breakpoint] Exported breakpoints to file");
  }, [breakpoints, onOutput]);

  // Import breakpoints from JSON
  const handleImport = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const imported = JSON.parse(text) as Breakpoint[];

        if (!Array.isArray(imported)) {
          throw new Error("Invalid breakpoint file format");
        }

        // Add imported breakpoints to GDB if connected
        if (gdbClient && isConnected) {
          for (const bp of imported) {
            if (bp.enabled) {
              try {
                // Convert address string to number for GDB command
                const addressNum =
                  bp.address.startsWith("0x") || bp.address.startsWith("0X")
                    ? parseInt(bp.address, 16)
                    : parseInt(bp.address, 10);

                if (isNaN(addressNum)) {
                  onOutput?.(`[Warning] Invalid address format: ${bp.address}`);
                  bp.enabled = false;
                  continue;
                }

                await gdbClient.insertBreakpoint(
                  addressNum,
                  bp.type === "hardware",
                );
              } catch (error) {
                const errorMsg =
                  error instanceof Error ? error.message : String(error);
                onOutput?.(
                  `[Warning] Failed to set breakpoint at ${bp.address}: ${errorMsg}`,
                );
                bp.enabled = false;
              }
            }
          }
        }

        setBreakpoints(imported);
        onOutput?.(`[Breakpoint] Imported ${imported.length} breakpoints`);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        onOutput?.(`[Error] Failed to import breakpoints: ${errorMsg}`);
      }

      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [gdbClient, isConnected, onOutput, setBreakpoints],
  );

  return (
    <div className="h-full flex flex-col bg-ground text-ink">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-line">
        <h2 className="text-sm font-bold text-accent">BREAKPOINTS</h2>
        <div className="flex items-center gap-2">
          <Button
            size="xs"
            onClick={() => setShowAddForm(!showAddForm)}
            disabled={!isConnected}
            icon={<Plus aria-hidden="true" />}
          >
            Add
          </Button>
          <Button
            size="xs"
            variant="danger"
            onClick={handleClearAll}
            disabled={!isConnected || breakpoints.length === 0}
          >
            Clear all
          </Button>
          <Button
            size="xs"
            onClick={handleExport}
            disabled={breakpoints.length === 0}
          >
            Export
          </Button>
          <label className={buttonClasses({ size: "xs" })}>
            Import
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Add Breakpoint Form */}
      {showAddForm && (
        <div className="p-3 border-b border-line bg-surface">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                type="text"
                controlSize="sm"
                aria-label="Address"
                placeholder="Address (e.g., 0x08000000)"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                disabled={!!newSymbol}
                className="flex-1"
              />
              <span className="text-xs text-ink-muted self-center">OR</span>
              <Input
                type="text"
                controlSize="sm"
                aria-label="Symbol"
                placeholder="Symbol (e.g., main)"
                value={newSymbol}
                onChange={(e) => setNewSymbol(e.target.value)}
                disabled={!!newAddress}
                className="flex-1"
              />
            </div>

            <div className="flex gap-2">
              <Input
                type="text"
                controlSize="sm"
                aria-label="Condition"
                placeholder="Condition (optional)"
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                className="flex-1"
              />
              <Select
                controlSize="sm"
                aria-label="Breakpoint type"
                wrapperClassName="w-auto"
                value={breakpointType}
                onChange={(e) =>
                  setBreakpointType(e.target.value as "hardware" | "software")
                }
              >
                <option value="software">Software</option>
                <option value="hardware">Hardware</option>
              </Select>
              <Button size="sm" variant="primary" onClick={handleAddBreakpoint}>
                Add
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowAddForm(false);
                  setNewAddress("");
                  setNewSymbol("");
                  setNewCondition("");
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Breakpoints List */}
      <div className="flex-1 overflow-auto p-3">
        {!isConnected ? (
          <div className="text-center text-ink-muted text-sm mt-8">
            Connect to target to manage breakpoints
          </div>
        ) : breakpoints.length === 0 ? (
          <div className="text-center text-ink-muted text-sm mt-8">
            No breakpoints set
          </div>
        ) : (
          <div className="space-y-2">
            {breakpoints.map((bp) => (
              <div
                key={bp.id}
                className={`p-3 rounded border ${
                  bp.enabled
                    ? "bg-surface border-line"
                    : "bg-surface border-line opacity-60"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          bp.enabled ? "bg-red-500" : "bg-line-strong"
                        }`}
                      />
                      <span className="font-mono text-sm text-accent">
                        {bp.address}
                      </span>
                      <Badge tone={bp.type === "hardware" ? "violet" : "info"}>
                        {bp.type}
                      </Badge>
                    </div>

                    {bp.description && (
                      <div className="text-xs text-ink-muted ml-4">
                        {bp.description}
                      </div>
                    )}

                    {bp.condition && (
                      <div className="text-xs text-warn ml-4 mt-1">
                        Condition: {bp.condition}
                      </div>
                    )}

                    {bp.hitCount !== undefined && bp.hitCount > 0 && (
                      <div className="text-xs text-ink-faint ml-4 mt-1">
                        Hit count: {bp.hitCount}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 ml-2">
                    <IconButton
                      size="xs"
                      label={bp.enabled ? "Disable" : "Enable"}
                      onClick={() => handleToggleBreakpoint(bp)}
                    >
                      {bp.enabled ? (
                        <Pause aria-hidden="true" />
                      ) : (
                        <Play aria-hidden="true" />
                      )}
                    </IconButton>
                    <IconButton
                      size="xs"
                      variant="danger"
                      label="Remove"
                      onClick={() => handleRemoveBreakpoint(bp)}
                    >
                      <X aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="px-3 py-2 border-t border-line bg-surface">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            {breakpoints.length} breakpoint{breakpoints.length !== 1 ? "s" : ""}
            ({breakpoints.filter((bp) => bp.enabled).length} enabled)
          </span>
          <span>
            HW: {breakpoints.filter((bp) => bp.type === "hardware").length} |
            SW: {breakpoints.filter((bp) => bp.type === "software").length}
          </span>
        </div>
      </div>
    </div>
  );
}
