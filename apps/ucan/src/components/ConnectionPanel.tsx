"use client";

/**
 * Connection Panel Component
 *
 * Serial port connection controls and status display
 */

import React, { useState, useEffect } from "react";
import {
  Circle,
  HeartPulse,
  Plug,
  Save,
  Settings,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Button, Field, Select } from "@battlewithbytes/ui";
import { SerialConfig, DEFAULT_SERIAL_CONFIG, DeviceInfo } from "../types";
import { isSerialSupported, getAuthorizedPorts } from "../core/serialBridge";
import { formatBaudRate } from "../utils/formatters";
import {
  loadLastDevice,
  formatDeviceName,
  isMatchingDevice,
  type StoredDeviceInfo,
} from "../utils/deviceStorage";

interface ConnectionPanelProps {
  isConnected: boolean;
  deviceInfo?: DeviceInfo;
  onConnect: (port?: SerialPort, config?: SerialConfig) => Promise<void>;
  onDisconnect: () => Promise<void>;
  config?: SerialConfig;
  onConfigChange?: (config: SerialConfig) => void;
  lastHeartbeat?: Date | null;
}

export default function ConnectionPanel({
  isConnected,
  deviceInfo,
  onConnect,
  onDisconnect,
  config = DEFAULT_SERIAL_CONFIG,
  onConfigChange,
  lastHeartbeat,
}: ConnectionPanelProps) {
  const [isSupported, setIsSupported] = useState(true);
  const [authorizedPorts, setAuthorizedPorts] = useState<SerialPort[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [lastDevice, setLastDevice] = useState<StoredDeviceInfo | null>(null);
  const [lastDevicePort, setLastDevicePort] = useState<SerialPort | null>(null);

  useEffect(() => {
    setIsSupported(isSerialSupported());

    // Load last device from localStorage
    const stored = loadLastDevice();
    setLastDevice(stored);

    // Load authorized ports and find the last device
    if (isSerialSupported()) {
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
  }, []);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      await onConnect(undefined, config);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await onDisconnect();
  };

  const handleQuickConnect = async (port: SerialPort) => {
    setIsConnecting(true);
    try {
      await onConnect(port, config);
    } finally {
      setIsConnecting(false);
    }
  };

  if (!isSupported) {
    return (
      <div className="rounded-panel border border-danger/40 bg-danger/10 p-4">
        <div className="flex items-center gap-2">
          <TriangleAlert
            aria-hidden="true"
            className="size-5 shrink-0 text-danger"
          />
          <div>
            <h3 className="font-mono text-sm font-semibold text-danger">
              Web Serial API Not Supported
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              Please use Chrome, Edge, or Opera browser (version 89+) to use
              this tool.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-panel border border-line bg-surface p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-mono text-sm font-semibold text-ink">
          <Circle
            aria-hidden="true"
            className={`size-3 ${isConnected ? "fill-accent text-accent" : "text-ink-faint"}`}
          />
          Connection
        </h2>

        <Button
          size="sm"
          aria-pressed={showConfig}
          icon={<Settings aria-hidden="true" />}
          onClick={() => setShowConfig(!showConfig)}
        >
          Config
        </Button>
      </div>

      <div className="mb-4">
        {isConnected ? (
          <div className="space-y-2 rounded-control border border-accent/40 bg-accent/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <p className="font-medium text-accent">Connected</p>
                {deviceInfo && (
                  <p className="mt-1 text-sm text-ink-muted">
                    {deviceInfo.productName ||
                      `VID: 0x${deviceInfo.vendorId?.toString(16)}, PID: 0x${deviceInfo.productId?.toString(16)}`}
                  </p>
                )}
              </div>
              <Button variant="danger" onClick={handleDisconnect}>
                Disconnect
              </Button>
            </div>

            {lastHeartbeat && (
              <div className="border-t border-accent/20 pt-2">
                <p className="flex items-center gap-2 text-xs text-ink-muted">
                  <HeartPulse
                    aria-hidden="true"
                    className="size-3.5 text-danger"
                  />
                  Last heartbeat:{" "}
                  {new Date().getTime() - lastHeartbeat.getTime() < 5000
                    ? "just now"
                    : `${Math.floor((new Date().getTime() - lastHeartbeat.getTime()) / 1000)}s ago`}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {lastDevice && lastDevicePort && (
              <div className="rounded-control border border-info/40 bg-info/10 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs text-info">
                  <Save aria-hidden="true" className="size-3.5" />
                  Last connected device
                </p>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {formatDeviceName(lastDevice)}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {new Date(lastDevice.lastConnected).toLocaleDateString()}{" "}
                      at{" "}
                      {new Date(lastDevice.lastConnected).toLocaleTimeString()}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Zap aria-hidden="true" />}
                    loading={isConnecting}
                    onClick={() => handleQuickConnect(lastDevicePort)}
                  >
                    Quick connect
                  </Button>
                </div>
              </div>
            )}

            {lastDevice && !lastDevicePort && (
              <div className="rounded-control border border-warn/40 bg-warn/10 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs text-warn">
                  <TriangleAlert aria-hidden="true" className="size-3.5" />
                  Last device not available
                </p>
                <p className="text-xs text-ink-muted">
                  {formatDeviceName(lastDevice)} is not currently connected.
                  Please reconnect the device or select a new one below.
                </p>
              </div>
            )}

            <Button
              block
              variant={lastDevice && lastDevicePort ? "secondary" : "primary"}
              loading={isConnecting}
              icon={<Plug aria-hidden="true" />}
              onClick={handleConnect}
            >
              {isConnecting
                ? "Connecting..."
                : `Connect to ${lastDevice ? "different" : "new"} device`}
            </Button>

            {authorizedPorts.length > 0 && (
              <div>
                <p className="mb-2 text-xs text-ink-faint">
                  {lastDevice ? "Other devices:" : "Previously connected:"}
                </p>
                <div className="space-y-1">
                  {authorizedPorts
                    .filter(
                      (port) =>
                        !lastDevice || !isMatchingDevice(port, lastDevice),
                    )
                    .map((port, index) => {
                      const info = port.getInfo();
                      return (
                        <Button
                          key={index}
                          block
                          size="sm"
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
        )}
      </div>

      {showConfig && onConfigChange && (
        <div className="mt-4 space-y-3 rounded-control border border-line bg-surface-2 p-4">
          <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Serial configuration
          </h3>

          <Field label="Baud rate">
            <Select
              controlSize="sm"
              value={config.baudRate}
              onChange={(e) =>
                onConfigChange({
                  ...config,
                  baudRate: parseInt(e.target.value),
                })
              }
            >
              <option value={9600}>9600</option>
              <option value={19200}>19200</option>
              <option value={38400}>38400</option>
              <option value={57600}>57600</option>
              <option value={115200}>115200 (Default)</option>
              <option value={230400}>230400</option>
              <option value={460800}>460800</option>
              <option value={921600}>921600</option>
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Data bits">
              <Select
                controlSize="sm"
                value={config.dataBits}
                onChange={(e) =>
                  onConfigChange({
                    ...config,
                    dataBits: parseInt(e.target.value) as 7 | 8,
                  })
                }
              >
                <option value={7}>7</option>
                <option value={8}>8</option>
              </Select>
            </Field>

            <Field label="Stop bits">
              <Select
                controlSize="sm"
                value={config.stopBits}
                onChange={(e) =>
                  onConfigChange({
                    ...config,
                    stopBits: parseInt(e.target.value) as 1 | 2,
                  })
                }
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
              </Select>
            </Field>
          </div>

          <Field label="Parity">
            <Select
              controlSize="sm"
              value={config.parity}
              onChange={(e) =>
                onConfigChange({
                  ...config,
                  parity: e.target.value as "none" | "even" | "odd",
                })
              }
            >
              <option value="none">None</option>
              <option value="even">Even</option>
              <option value="odd">Odd</option>
            </Select>
          </Field>
        </div>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <p className="text-xs text-ink-faint">
          Current config: {formatBaudRate(config.baudRate)} baud,{" "}
          {config.dataBits}N{config.stopBits}
        </p>
      </div>
    </div>
  );
}
