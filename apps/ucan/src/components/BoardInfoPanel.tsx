"use client";

/**
 * Board Info Panel Component
 *
 * Displays connected uCAN board capabilities and features
 * Shows different information based on hardware (RP2040, SAMD51, ESP32)
 */

import React, { useState, useEffect } from "react";
import {
  Cpu,
  Flame,
  ListChecks,
  Pencil,
  Plug,
  Plus,
  Save,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  IconButton,
  Input,
  Select,
  Tooltip,
} from "@battlewithbytes/ui";
import { BoardCapabilities, SerialConfig, ActionRule } from "../types";
import CollapsiblePanel from "./CollapsiblePanel";
import {
  loadLastDevice,
  formatDeviceName,
  isMatchingDevice,
  type StoredDeviceInfo,
} from "../utils/deviceStorage";
import { isSerialSupported, getAuthorizedPorts } from "../core/serialBridge";

interface BoardInfoPanelProps {
  capabilities: BoardCapabilities | undefined;
  isConnected: boolean;
  onSendCommand?: (command: string) => Promise<void>;
  onDisconnect?: () => Promise<void>;
  onConnect?: (port?: SerialPort, config?: SerialConfig) => Promise<void>;
  rules?: ActionRule[];
  onEditRule?: (rule: ActionRule) => void;
  onDeleteRule?: (ruleId: number) => Promise<void>;
  onClearAllRules?: () => Promise<void>;
  onCreateRule?: () => void;
  recentlyFiredRules?: Map<number, number>;
}

export default function BoardInfoPanel({
  capabilities,
  isConnected,
  onSendCommand,
  onDisconnect,
  onConnect,
  rules,
  onEditRule,
  onDeleteRule,
  onClearAllRules,
  onCreateRule,
  recentlyFiredRules,
}: BoardInfoPanelProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [deviceName, setDeviceName] = useState("");
  const [filterCanId, setFilterCanId] = useState("");
  const [filterMask, setFilterMask] = useState("");
  const [lastDevice, setLastDevice] = useState<StoredDeviceInfo | null>(null);
  const [lastDevicePort, setLastDevicePort] = useState<SerialPort | null>(null);
  const [authorizedPorts, setAuthorizedPorts] = useState<SerialPort[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);

  // Helper to check if a rule was recently fired (blink effect - 600ms)
  const isRuleRecentlyFired = (ruleId: number): boolean => {
    if (!recentlyFiredRules) return false;
    const timestamp = recentlyFiredRules.get(ruleId);
    if (!timestamp) return false;
    return Date.now() - timestamp < 600; // 600ms blink window
  };

  // Force re-render every 50ms to update the blink animation state
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!recentlyFiredRules || recentlyFiredRules.size === 0) return;

    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 50); // Faster updates for snappier animation

    return () => clearInterval(interval);
  }, [recentlyFiredRules]);

  useEffect(() => {
    if (!isConnected && isSerialSupported()) {
      // Load last device from localStorage
      const stored = loadLastDevice();
      setLastDevice(stored);

      // Load authorized ports
      getAuthorizedPorts().then((ports) => {
        setAuthorizedPorts(ports);

        // Find the port that matches the last device
        if (stored) {
          const matchingPort = ports.find((port) =>
            isMatchingDevice(port, stored),
          );
          setLastDevicePort(matchingPort || null);
        }
      });
    }
  }, [isConnected]);

  const handleQuickConnect = async (port: SerialPort) => {
    if (!onConnect) return;
    setIsConnecting(true);
    try {
      await onConnect(port);
    } finally {
      setIsConnecting(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="bg-surface border border-line rounded-panel p-4 space-y-3">
        <div>
          <p className="text-ink-faint text-sm font-medium">
            No board connected
          </p>
          <p className="text-ink-faint text-xs mt-1">
            Connect to a uCAN device to view capabilities
          </p>
        </div>

        {/* Last Connected Device - Quick Connect */}
        {onConnect && lastDevice && lastDevicePort && (
          <div className="p-3 bg-info/10 border border-info/30 rounded-control">
            <p className="mb-2 flex items-center gap-1.5 text-xs text-info">
              <Save aria-hidden="true" className="size-3.5" />
              Last connected
            </p>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-ink font-medium truncate">
                  {formatDeviceName(lastDevice)}
                </p>
                <p className="text-xs text-ink-faint">
                  {new Date(lastDevice.lastConnected).toLocaleDateString()}
                </p>
              </div>
              <Button
                block
                variant="primary"
                size="sm"
                loading={isConnecting}
                icon={isConnecting ? undefined : <Zap aria-hidden="true" />}
                onClick={() => handleQuickConnect(lastDevicePort)}
              >
                {isConnecting ? "Connecting..." : "Quick connect"}
              </Button>
            </div>
          </div>
        )}

        {/* Other authorized ports */}
        {onConnect && authorizedPorts.length > 0 && (
          <div>
            <p className="text-xs text-ink-faint mb-2">
              {lastDevice && lastDevicePort
                ? "Other devices:"
                : "Previously connected:"}
            </p>
            <div className="space-y-1">
              {authorizedPorts
                .filter(
                  (port) => !lastDevice || !isMatchingDevice(port, lastDevice),
                )
                .map((port, index) => {
                  const info = port.getInfo();
                  return (
                    <Button
                      key={index}
                      block
                      size="xs"
                      className="justify-start"
                      onClick={() => handleQuickConnect(port)}
                      disabled={isConnecting}
                    >
                      VID: 0x
                      {info.usbVendorId
                        ?.toString(16)
                        .toUpperCase()
                        .padStart(4, "0")}
                      , PID: 0x
                      {info.usbProductId
                        ?.toString(16)
                        .toUpperCase()
                        .padStart(4, "0")}
                    </Button>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!capabilities) {
    return (
      <div className="bg-surface border border-line rounded-panel p-4">
        <div className="flex items-center gap-2">
          <Plug aria-hidden="true" className="size-4 text-accent" />
          <div>
            <p className="text-accent text-sm font-medium">Connected</p>
            <p className="text-ink-faint text-xs mt-1">
              Loading board capabilities...
            </p>
          </div>
        </div>
        {onDisconnect && (
          <Button
            block
            variant="danger"
            className="mt-3"
            onClick={onDisconnect}
          >
            Disconnect
          </Button>
        )}
      </div>
    );
  }

  const handleEditName = () => {
    setDeviceName(capabilities.board || "");
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (onSendCommand && deviceName.trim()) {
      try {
        await onSendCommand(`set:name:${deviceName.trim()}`);
        // Wait a bit for firmware to process, then refresh capabilities
        setTimeout(async () => {
          await onSendCommand("get:capabilities");
        }, 100);
        setIsEditingName(false);
      } catch (error) {
        console.error("Failed to set device name:", error);
      }
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setDeviceName("");
  };

  return (
    <CollapsiblePanel
      title="Board information"
      icon={<Cpu aria-hidden="true" className="size-4 text-ink-muted" />}
      defaultCollapsed={false}
    >
      <div className="space-y-4">
        {/* Device Name with Edit */}
        <div className="bg-ground border border-line rounded-control p-3">
          <div className="text-xs text-ink-faint mb-2">Device Name</div>
          {isEditingName ? (
            <div className="flex items-center gap-2">
              <Input
                type="text"
                aria-label="Device name"
                controlSize="sm"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                className="flex-1"
                placeholder="Enter device name"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveName();
                  if (e.key === "Escape") handleCancelEdit();
                }}
                autoFocus
              />
              <Button size="sm" variant="primary" onClick={handleSaveName}>
                Save
              </Button>
              <Button size="sm" onClick={handleCancelEdit}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-semibold text-ink">
                  {capabilities.board}
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  {capabilities.chip}
                </p>
              </div>
              {onSendCommand && (
                <Button
                  size="sm"
                  icon={<Pencil aria-hidden="true" />}
                  onClick={handleEditName}
                >
                  Edit
                </Button>
              )}
            </div>
          )}
        </div>

        {/* CAN Controller */}
        {capabilities.can && (
          <Tooltip
            block
            className="whitespace-pre-line"
            text={`CAN Controller Info
Controllers: ${capabilities.can.controllers || 1}
Max Bitrate: ${capabilities.can.max_bitrate ? `${capabilities.can.max_bitrate} bps` : "Unknown"}
FD Capable: ${capabilities.can.fd_capable ? "Yes" : "No"}
Filters: ${capabilities.can.filters || "N/A"}`}
            position="left"
          >
            {/* Focusable so the details are reachable from the keyboard. */}
            <div
              tabIndex={0}
              className="bg-ground border border-line rounded-control p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="text-xs text-ink-faint mb-1">CAN Controller</div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-accent">
                  {capabilities.can.controllers || 1} Controller
                  {(capabilities.can.controllers || 1) > 1 ? "s" : ""}
                </span>
                {capabilities.can.fd_capable && <Badge tone="info">FD</Badge>}
              </div>
            </div>
          </Tooltip>
        )}

        {/* CAN Configuration */}
        {onSendCommand && (
          <div className="space-y-3">
            {/* Bitrate */}
            <div className="bg-ground border border-line rounded-control p-3">
              <div className="text-xs text-ink-faint mb-2">CAN Bitrate</div>
              <Select
                aria-label="CAN bitrate"
                onChange={async (e) => {
                  if (e.target.value && onSendCommand) {
                    await onSendCommand(`config:baudrate:${e.target.value}`);
                  }
                }}
                defaultValue=""
              >
                <option value="">Change bitrate...</option>
                <option value="125000">125 kbps</option>
                <option value="250000">250 kbps</option>
                <option value="500000">500 kbps (Default)</option>
                <option value="1000000">1000 kbps (1 Mbps)</option>
              </Select>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
                <TriangleAlert
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
                Changing bitrate will restart CAN bus
              </p>
            </div>

            {/* Hardware Filter */}
            <div className="bg-ground border border-line rounded-control p-3">
              <div className="text-xs text-ink-faint mb-2">
                Hardware CAN ID Filter
              </div>
              <div className="space-y-2">
                <div>
                  <Input
                    type="text"
                    aria-label="Filter ID"
                    value={filterCanId}
                    onChange={(e) => setFilterCanId(e.target.value)}
                    placeholder="Filter ID (e.g., 0x500)"
                  />
                </div>
                <div>
                  <Input
                    type="text"
                    aria-label="Filter mask"
                    value={filterMask}
                    onChange={(e) => setFilterMask(e.target.value)}
                    placeholder="Mask (e.g., 0x700)"
                  />
                </div>
                <Button
                  block
                  onClick={async () => {
                    if (filterCanId && filterMask && onSendCommand) {
                      await onSendCommand(
                        `config:filter:${filterCanId}:${filterMask}`,
                      );
                      setFilterCanId("");
                      setFilterMask("");
                    }
                  }}
                  disabled={!filterCanId || !filterMask}
                >
                  Apply filter
                </Button>
              </div>
              <p className="text-xs text-ink-faint mt-2">
                Reduces CPU load by filtering in hardware
              </p>
            </div>
          </div>
        )}

        {/* Hardware Resources */}
        <div>
          <div className="text-xs text-ink-faint mb-2">Hardware Resources</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-ground border border-line rounded-control p-2">
              <div className="text-xs text-ink-faint">GPIO Pins</div>
              <div className="text-lg font-bold text-ink">
                {capabilities.gpio?.total || capabilities.gpioCount || 0}
              </div>
            </div>
            <div className="bg-ground border border-line rounded-control p-2">
              <div className="text-xs text-ink-faint">PWM Channels</div>
              <div className="text-lg font-bold text-ink">
                {capabilities.gpio?.pwm || capabilities.pwmCount || 0}
              </div>
            </div>
            <div className="bg-ground border border-line rounded-control p-2">
              <div className="text-xs text-ink-faint">ADC Channels</div>
              <div className="text-lg font-bold text-ink">
                {capabilities.gpio?.adc || capabilities.adcCount || 0}
              </div>
            </div>
            <div className="bg-ground border border-line rounded-control p-2">
              <div className="text-xs text-ink-faint">DAC Channels</div>
              <div className="text-lg font-bold text-ink">
                {capabilities.gpio?.dac || capabilities.dacCount || 0}
              </div>
            </div>
          </div>
        </div>

        {/* Memory */}
        {(capabilities.flash_kb || capabilities.ram_kb) && (
          <div>
            <div className="text-xs text-ink-faint mb-2">Memory</div>
            <div className="space-y-1">
              {capabilities.flash_kb && (
                <div className="flex justify-between text-sm">
                  <span className="text-ink-muted">Flash:</span>
                  <span className="text-ink font-mono">
                    {capabilities.flash_kb} KB
                  </span>
                </div>
              )}
              {capabilities.ram_kb && (
                <div className="flex justify-between text-sm">
                  <span className="text-ink-muted">RAM:</span>
                  <span className="text-ink font-mono">
                    {capabilities.ram_kb} KB
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* NeoPixel (if available) */}
        {capabilities.neopixel && capabilities.neopixelPin !== undefined && (
          <div className="bg-violet/10 border border-violet/30 rounded-control p-3">
            <div className="text-xs text-violet mb-1">Built-in NeoPixel</div>
            <div className="text-sm text-ink">
              Data Pin: {capabilities.neopixelPin}
            </div>
          </div>
        )}

        {/* Active Rules List */}
        {((rules && rules.length > 0) || onCreateRule) && (
          <CollapsiblePanel
            title={`Active rules (${rules?.length || 0} / ${capabilities.max_rules || "?"})`}
            icon={
              <ListChecks
                aria-hidden="true"
                className="size-4 text-ink-muted"
              />
            }
            defaultCollapsed={false}
            headerActions={
              <div className="flex items-center gap-2">
                {onCreateRule && (
                  <Button
                    size="xs"
                    icon={<Plus aria-hidden="true" />}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCreateRule();
                    }}
                    disabled={!isConnected}
                    title="Create new rule"
                  >
                    New
                  </Button>
                )}
                {onClearAllRules && rules && rules.length > 0 && (
                  <Button
                    size="xs"
                    variant="danger"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (window.confirm(`Clear all ${rules.length} rules?`)) {
                        await onClearAllRules();
                      }
                    }}
                    title="Clear all rules"
                  >
                    Clear all
                  </Button>
                )}
              </div>
            }
          >
            <div className="space-y-1">
              {!rules || rules.length === 0 ? (
                <div className="text-center py-4 text-ink-faint text-sm">
                  No active rules. Click &quot;New&quot; to create one.
                </div>
              ) : (
                rules.map((rule) => {
                  const isFiring = isRuleRecentlyFired(rule.id);
                  const tooltipText = [
                    `Rule #${rule.id}: ${rule.actionType}`,
                    `Trigger: CAN ID 0x${rule.canId.toString(16).toUpperCase()}`,
                    `Mask: 0x${rule.canMask.toString(16).toUpperCase()}`,
                    rule.dataPattern ? `Data: ${rule.dataPattern}` : "",
                    rule.dataLength > 0
                      ? `Length: ${rule.dataLength} bytes`
                      : "",
                    `Status: ${isFiring ? "Firing now" : "Armed and ready"}`,
                    `Mode: ${rule.paramSource}`,
                    rule.params ? `Params: ${rule.params.join(", ")}` : "",
                  ]
                    .filter(Boolean)
                    .join("\n");

                  return (
                    <Tooltip
                      key={rule.id}
                      block
                      className="whitespace-pre-line"
                      text={tooltipText}
                      position="left"
                    >
                      <div
                        className={`w-full px-3 py-2 text-sm rounded-control border flex items-center justify-between group transition-all duration-100 ${
                          isFiring
                            ? "bg-warn/10 border-warn/50"
                            : "bg-surface-2 border-line-strong"
                        }`}
                      >
                        <button
                          type="button"
                          data-ui="button"
                          onClick={() => onEditRule?.(rule)}
                          className="min-w-0 flex-1 cursor-pointer text-left hover:text-violet"
                        >
                          <div
                            className={`font-medium truncate transition-colors duration-100 ${isFiring ? "text-warn" : "text-ink"}`}
                          >
                            {rule.name}
                          </div>
                          <div
                            className={`text-xs truncate mt-0.5 transition-colors duration-100 ${isFiring ? "text-warn" : "text-ink-faint"}`}
                          >
                            CAN ID: 0x
                            {rule.canId
                              .toString(16)
                              .toUpperCase()
                              .padStart(3, "0")}{" "}
                            → {rule.actionType}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                          {/* Always show flame, dimmed when not firing */}
                          <Flame
                            aria-hidden="true"
                            className={`size-4 ${
                              isFiring
                                ? "text-warn"
                                : "text-ink-faint opacity-40"
                            }`}
                          />
                          <IconButton
                            label="Edit rule"
                            size="xs"
                            onClick={() => onEditRule?.(rule)}
                          >
                            <Pencil aria-hidden="true" />
                          </IconButton>
                          {onDeleteRule && (
                            <IconButton
                              label="Delete rule"
                              size="xs"
                              className="hover:text-danger"
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (
                                  window.confirm(`Delete rule "${rule.name}"?`)
                                ) {
                                  await onDeleteRule(rule.id);
                                }
                              }}
                            >
                              <Trash2 aria-hidden="true" />
                            </IconButton>
                          )}
                        </div>
                      </div>
                    </Tooltip>
                  );
                })
              )}
            </div>
          </CollapsiblePanel>
        )}

        {/* Features */}
        {capabilities.features && capabilities.features.length > 0 && (
          <div>
            <div className="text-xs text-ink-faint mb-2">Features</div>
            <div className="flex flex-wrap gap-1.5">
              {capabilities.features.map((feature) => (
                <span
                  key={feature}
                  className="text-xs bg-surface-2 text-ink px-2 py-1 rounded-control border border-line"
                >
                  {feature}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Disconnect Button */}
        {onDisconnect && (
          <Button
            block
            variant="danger"
            icon={<Plug aria-hidden="true" />}
            onClick={onDisconnect}
          >
            Disconnect
          </Button>
        )}
      </div>
    </CollapsiblePanel>
  );
}
