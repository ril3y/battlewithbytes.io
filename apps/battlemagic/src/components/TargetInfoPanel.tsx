"use client";

import React, { useEffect, useState } from "react";
import { Button, Checkbox } from "@battlewithbytes/ui";
import { TargetInfo, type TargetInformation } from "../lib/gdb/TargetInfo";
import type { GdbClient } from "../lib/gdb/GdbClient";

interface TargetInfoPanelProps {
  client: GdbClient | null;
  className?: string;
}

export function TargetInfoPanel({
  client,
  className = "",
}: TargetInfoPanelProps) {
  const [targetInfo, setTargetInfo] = useState<TargetInformation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Refresh target information
  const refreshInfo = React.useCallback(
    async (force = false) => {
      if (!client || loading) return;

      setLoading(true);
      setError(null);

      try {
        const targetInfoManager = new TargetInfo(client);
        const info = await targetInfoManager.getTargetInfo(force);
        setTargetInfo(info);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to get target info",
        );
        console.error("Target info error:", err);
      } finally {
        setLoading(false);
      }
    },
    [client, loading],
  );

  // Auto-refresh when client changes or connects
  useEffect(() => {
    if (client && client.isConnected()) {
      refreshInfo(true);
    } else {
      setTargetInfo(null);
    }
  }, [client, refreshInfo]);

  // Periodic refresh if enabled
  useEffect(() => {
    if (!autoRefresh || !client || !client.isConnected()) return;

    const interval = setInterval(() => {
      refreshInfo(false);
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [client, autoRefresh, refreshInfo]);

  // Format voltage display
  const formatVoltage = (voltage: number | null): string => {
    if (voltage === null) return "N/A";
    return `${voltage.toFixed(1)}V`;
  };

  // Format memory display
  const formatMemory = (bytes: number): string => {
    return TargetInfo.formatMemorySize(bytes);
  };

  // Format address display
  const formatAddress = (addr: number): string => {
    return TargetInfo.formatAddress(addr);
  };

  // Get connection status color
  const getStatusColor = (state: string): string => {
    switch (state) {
      case "target_attached":
        return "text-accent";
      case "probe_connected":
        return "text-warn";
      default:
        return "text-danger";
    }
  };

  // Get connection status text
  const getStatusText = (state: string): string => {
    switch (state) {
      case "target_attached":
        return "Target Attached";
      case "probe_connected":
        return "Probe Connected (No Target)";
      default:
        return "Disconnected";
    }
  };

  if (!client) {
    return (
      <div className={`bg-surface-2 rounded-panel p-4 ${className}`}>
        <h3 className="text-lg font-bold mb-3">Target Information</h3>
        <p className="text-ink-muted">No debugger connected</p>
      </div>
    );
  }

  return (
    <div className={`bg-surface-2 rounded-panel p-4 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold">Target Information</h3>
        <div className="flex items-center gap-2">
          <Checkbox
            label="Auto"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
          />
          <Button
            size="sm"
            onClick={() => refreshInfo(true)}
            disabled={loading || !client.isConnected()}
          >
            {loading ? "Loading..." : "Refresh"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-3 p-2 bg-danger/10 border border-danger/50 rounded-control text-sm text-danger">
          {error}
        </div>
      )}

      {targetInfo ? (
        <div className="space-y-3">
          {/* Connection Status */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <div className="text-ink-muted">Status:</div>
            <div
              className={`font-mono ${getStatusColor(targetInfo.connectionState)}`}
            >
              {getStatusText(targetInfo.connectionState)}
            </div>

            <div className="text-ink-muted">Interface:</div>
            <div className="font-mono">
              {targetInfo.interface
                ? targetInfo.interface.toUpperCase()
                : "N/A"}
            </div>

            <div className="text-ink-muted">Target Voltage:</div>
            <div className="font-mono">
              {formatVoltage(targetInfo.voltage)}
              {targetInfo.voltage && targetInfo.voltage < 1.8 && (
                <span className="text-warn ml-1">(Low)</span>
              )}
            </div>
          </div>

          {/* Chip Information */}
          {targetInfo.chip && (
            <>
              <div className="border-t border-line pt-2">
                <h4 className="text-sm font-semibold mb-1 text-ink">
                  Target Chip
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <div className="text-ink-muted">Description:</div>
                  <div className="font-mono text-xs">
                    {targetInfo.chip.description}
                  </div>

                  {targetInfo.chip.id && (
                    <>
                      <div className="text-ink-muted">Chip ID:</div>
                      <div className="font-mono text-xs">
                        {targetInfo.chip.id}
                      </div>
                    </>
                  )}

                  {targetInfo.chip.manufacturer && (
                    <>
                      <div className="text-ink-muted">Manufacturer:</div>
                      <div className="font-mono text-xs">
                        {targetInfo.chip.manufacturer}
                      </div>
                    </>
                  )}

                  {targetInfo.chip.family && (
                    <>
                      <div className="text-ink-muted">Family:</div>
                      <div className="font-mono text-xs">
                        {targetInfo.chip.family}
                      </div>
                    </>
                  )}

                  {targetInfo.chip.core && (
                    <>
                      <div className="text-ink-muted">Core:</div>
                      <div className="font-mono text-xs">
                        {targetInfo.chip.core}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Memory Information */}
          {(targetInfo.memory.flash.length > 0 ||
            targetInfo.memory.ram.length > 0) && (
            <div className="border-t border-line pt-2">
              <h4 className="text-sm font-semibold mb-1 text-ink">
                Memory Regions
              </h4>
              <div className="space-y-1">
                {targetInfo.memory.flash.map((region, idx) => (
                  <div key={`flash-${idx}`} className="text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">Flash:</span>
                      <span className="font-mono text-xs">
                        {formatAddress(region.start)} (
                        {formatMemory(region.size)})
                      </span>
                    </div>
                  </div>
                ))}
                {targetInfo.memory.ram.map((region, idx) => (
                  <div key={`ram-${idx}`} className="text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">RAM:</span>
                      <span className="font-mono text-xs">
                        {formatAddress(region.start)} (
                        {formatMemory(region.size)})
                      </span>
                    </div>
                  </div>
                ))}
                {targetInfo.memory.other.map((region, idx) => (
                  <div key={`other-${idx}`} className="text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">{region.name}:</span>
                      <span className="font-mono text-xs">
                        {formatAddress(region.start)} (
                        {formatMemory(region.size)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Probe Information */}
          {targetInfo.probeVersion && (
            <div className="border-t border-line pt-2">
              <h4 className="text-sm font-semibold mb-1 text-ink">
                Black Magic Probe
              </h4>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <div className="text-ink-muted">Firmware:</div>
                <div className="font-mono text-xs">
                  {targetInfo.probeVersion.firmware}
                </div>

                {targetInfo.probeVersion.hardware && (
                  <>
                    <div className="text-ink-muted">Hardware:</div>
                    <div className="font-mono text-xs">
                      {targetInfo.probeVersion.hardware}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Supported Features */}
          {targetInfo.features.length > 0 && (
            <div className="border-t border-line pt-2">
              <h4 className="text-sm font-semibold mb-1 text-ink">Features</h4>
              <div className="flex flex-wrap gap-1">
                {targetInfo.features.map((feature) => (
                  <span
                    key={feature}
                    className="px-2 py-0.5 bg-surface-3 rounded-control text-xs font-mono"
                  >
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-ink-muted text-sm">
          {loading
            ? "Loading target information..."
            : "No target information available"}
        </div>
      )}
    </div>
  );
}
