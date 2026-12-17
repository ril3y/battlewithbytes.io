"use client";

/**
 * Settings Modal Component
 *
 * Consolidated settings for serial connection configuration
 */

import React, { useState, useEffect } from "react";
import { Plug, TriangleAlert } from "lucide-react";
import { Button, Dialog, Field, Select } from "@battlewithbytes/ui";
import { SerialConfig } from "../types";
import { isSerialSupported, getAuthorizedPorts } from "../core/serialBridge";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SerialConfig;
  onConfigChange: (config: SerialConfig) => void;
  isConnected: boolean;
  onConnect: (port?: SerialPort, config?: SerialConfig) => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export default function SettingsModal({
  isOpen,
  onClose,
  config,
  onConfigChange,
  isConnected,
  onConnect,
  onDisconnect,
}: SettingsModalProps) {
  const [authorizedPorts, setAuthorizedPorts] = useState<SerialPort[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    if (isOpen && isSerialSupported()) {
      getAuthorizedPorts().then(setAuthorizedPorts);
    }
  }, [isOpen]);

  const handleBaudRateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onConfigChange({ ...config, baudRate: parseInt(e.target.value) });
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      await onConnect(undefined, config);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleQuickConnect = async (port: SerialPort) => {
    setIsConnecting(true);
    try {
      await onConnect(port, config);
      onClose();
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Settings"
      size="sm"
      footer={
        <>
          {isConnected && (
            <Button
              variant="danger"
              onClick={async () => {
                await onDisconnect();
              }}
            >
              Disconnect
            </Button>
          )}
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      <section className="mb-6">
        <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Serial configuration
        </h3>
        <Field label="Baud rate">
          <Select
            value={config.baudRate}
            onChange={handleBaudRateChange}
            disabled={isConnected}
          >
            {[9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600].map(
              (rate) => (
                <option key={rate} value={rate}>
                  {rate}
                </option>
              ),
            )}
          </Select>
        </Field>
        {isConnected && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-warn">
            <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
            Disconnect to change serial settings
          </p>
        )}
      </section>

      {!isConnected && (
        <section>
          <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Select port
          </h3>
          <div className="space-y-2">
            <Button
              variant="primary"
              block
              loading={isConnecting}
              icon={<Plug aria-hidden="true" />}
              onClick={handleConnect}
            >
              {isConnecting ? "Connecting..." : "Connect to new device"}
            </Button>

            {authorizedPorts.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-xs text-ink-faint">
                  Previously connected:
                </p>
                <div className="space-y-2">
                  {authorizedPorts.map((port, index) => {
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
                        Device {index + 1}: VID 0x
                        {info.usbVendorId?.toString(16)}, PID 0x
                        {info.usbProductId?.toString(16)}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </Dialog>
  );
}
