"use client";

/**
 * Configuration Modal Component
 *
 * Global application settings:
 * - Serial port configuration
 * - Message buffer limits
 * - Display options
 */

import React, { useState, useEffect } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  Input,
  Select,
} from "@battlewithbytes/ui";

// TODO: Move these to types.ts when this component is actually used
interface AppConfig {
  serial: {
    baudRate: number;
    dataBits: 7 | 8;
    stopBits: 1 | 2;
    parity: "none" | "even" | "odd";
  };
  maxMessages: number;
  autoScroll: boolean;
  showRawHex: boolean;
  showTimestamps: boolean;
}

const DEFAULT_APP_CONFIG: AppConfig = {
  serial: {
    baudRate: 115200,
    dataBits: 8,
    stopBits: 1,
    parity: "none",
  },
  maxMessages: 1000,
  autoScroll: true,
  showRawHex: false,
  showTimestamps: true,
};

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AppConfig;
  onSave: (config: AppConfig) => void;
}

export default function ConfigModal({
  isOpen,
  onClose,
  config,
  onSave,
}: ConfigModalProps) {
  const [editedConfig, setEditedConfig] = useState<AppConfig>(config);

  // Update local state when config prop changes
  useEffect(() => {
    setEditedConfig(config);
  }, [config]);

  const handleSave = () => {
    onSave(editedConfig);
    onClose();
  };

  const handleReset = () => {
    setEditedConfig(DEFAULT_APP_CONFIG);
  };

  const update = (patch: Partial<AppConfig>) =>
    setEditedConfig({ ...editedConfig, ...patch });
  const updateSerial = (patch: Partial<AppConfig["serial"]>) =>
    setEditedConfig({
      ...editedConfig,
      serial: { ...editedConfig.serial, ...patch },
    });

  const heading =
    "mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted";

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Application settings"
      size="lg"
      footer={
        <>
          <Button className="mr-auto" onClick={handleReset}>
            Reset to defaults
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>
            Save settings
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className={heading}>Serial port configuration</h3>
          <div className="space-y-4">
            <Field label="Baud rate">
              <Select
                value={editedConfig.serial.baudRate}
                onChange={(e) =>
                  updateSerial({ baudRate: parseInt(e.target.value) })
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

            <div className="grid grid-cols-2 gap-4">
              <Field label="Data bits">
                <Select
                  value={editedConfig.serial.dataBits}
                  onChange={(e) =>
                    updateSerial({
                      dataBits: parseInt(e.target.value) as 7 | 8,
                    })
                  }
                >
                  <option value={7}>7</option>
                  <option value={8}>8 (Default)</option>
                </Select>
              </Field>

              <Field label="Stop bits">
                <Select
                  value={editedConfig.serial.stopBits}
                  onChange={(e) =>
                    updateSerial({
                      stopBits: parseInt(e.target.value) as 1 | 2,
                    })
                  }
                >
                  <option value={1}>1 (Default)</option>
                  <option value={2}>2</option>
                </Select>
              </Field>
            </div>

            <Field label="Parity">
              <Select
                value={editedConfig.serial.parity}
                onChange={(e) =>
                  updateSerial({
                    parity: e.target.value as "none" | "even" | "odd",
                  })
                }
              >
                <option value="none">None (Default)</option>
                <option value="even">Even</option>
                <option value="odd">Odd</option>
              </Select>
            </Field>
          </div>
        </section>

        <section>
          <h3 className={heading}>Message buffer</h3>
          <Field
            label="Maximum messages to store"
            hint="Recommended: 2,000 messages. Higher values use more memory."
          >
            <Input
              type="number"
              min={100}
              max={50000}
              step={100}
              value={editedConfig.maxMessages}
              onChange={(e) =>
                update({ maxMessages: parseInt(e.target.value) || 2000 })
              }
            />
          </Field>
          <div className="mt-2 text-xs text-ink-muted">
            <p>Approximate history at different bus loads:</p>
            <ul className="ml-2 mt-1 list-inside list-disc space-y-1">
              <li>
                High traffic (1000 msg/s): ~
                {Math.round(editedConfig.maxMessages / 1000)} seconds
              </li>
              <li>
                Medium traffic (100 msg/s): ~
                {Math.round(editedConfig.maxMessages / 100 / 60)} minutes
              </li>
              <li>
                Low traffic (10 msg/s): ~
                {Math.round(editedConfig.maxMessages / 10 / 60)} minutes
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h3 className={heading}>Display options</h3>
          <div className="flex flex-col gap-3">
            <Checkbox
              label="Auto-scroll to new messages"
              checked={editedConfig.autoScroll}
              onChange={(e) => update({ autoScroll: e.target.checked })}
            />
            <Checkbox
              label="Show timestamps"
              checked={editedConfig.showTimestamps}
              onChange={(e) => update({ showTimestamps: e.target.checked })}
            />
            <Checkbox
              label="Show raw hex data"
              checked={editedConfig.showRawHex}
              onChange={(e) => update({ showRawHex: e.target.checked })}
            />
          </div>
        </section>
      </div>
    </Dialog>
  );
}
