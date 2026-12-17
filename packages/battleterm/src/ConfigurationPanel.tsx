/**
 * Configuration Panel Component
 * Serial port configuration and terminal display settings
 */

import React, { useState } from "react";
import { Check, X } from "lucide-react";
import {
  Checkbox,
  Field,
  IconButton,
  Input,
  Select,
} from "@battlewithbytes/ui";
import type {
  ConfigurationPanelProps,
  LineEnding,
} from "./serialTerminal.types";
import { BAUD_RATES } from "./serialTerminal.types";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 font-mono text-sm font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

export default function ConfigurationPanel({
  config,
  onChange,
  disabled,
  sendOptions,
  onSendOptionsChange,
  showTimestamps,
  onToggleTimestamps,
  showLineNumbers,
  onToggleLineNumbers,
}: ConfigurationPanelProps) {
  const [customBaudRate, setCustomBaudRate] = useState("");
  const [showCustomBaud, setShowCustomBaud] = useState(false);

  const handleBaudRateChange = (value: string) => {
    if (value === "custom") {
      setShowCustomBaud(true);
    } else {
      setShowCustomBaud(false);
      onChange({ ...config, baudRate: parseInt(value, 10) });
    }
  };

  const handleCustomBaudRate = () => {
    const rate = parseInt(customBaudRate, 10);
    if (!isNaN(rate) && rate > 0) {
      onChange({ ...config, baudRate: rate });
      setShowCustomBaud(false);
      setCustomBaudRate("");
    }
  };

  const currentBaudInPresets = (BAUD_RATES as readonly number[]).includes(
    config.baudRate,
  );

  return (
    <div className="space-y-5">
      <Section title="Serial port">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {showCustomBaud ? (
            <div className="flex items-end gap-1.5">
              <Field label="Baud rate" className="min-w-0 flex-1">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={customBaudRate}
                  onChange={(e) => setCustomBaudRate(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCustomBaudRate();
                  }}
                  placeholder="115200"
                  disabled={disabled}
                  autoFocus
                />
              </Field>
              <IconButton
                label="Use this baud rate"
                variant="primary"
                onClick={handleCustomBaudRate}
                disabled={disabled}
              >
                <Check aria-hidden="true" />
              </IconButton>
              <IconButton
                label="Back to the preset rates"
                variant="secondary"
                onClick={() => setShowCustomBaud(false)}
                disabled={disabled}
              >
                <X aria-hidden="true" />
              </IconButton>
            </div>
          ) : (
            <Field label="Baud rate">
              <Select
                value={currentBaudInPresets ? config.baudRate : "custom"}
                onChange={(e) => handleBaudRateChange(e.target.value)}
                disabled={disabled}
              >
                {BAUD_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}
                  </option>
                ))}
                <option value="custom">
                  {currentBaudInPresets
                    ? "Custom…"
                    : `${config.baudRate} (custom)`}
                </option>
              </Select>
            </Field>
          )}

          <Field label="Data bits">
            <Select
              value={config.dataBits}
              onChange={(e) =>
                onChange({
                  ...config,
                  dataBits: parseInt(e.target.value) as 7 | 8,
                })
              }
              disabled={disabled}
            >
              <option value={7}>7</option>
              <option value={8}>8</option>
            </Select>
          </Field>

          <Field label="Parity">
            <Select
              value={config.parity}
              onChange={(e) =>
                onChange({
                  ...config,
                  parity: e.target.value as "none" | "even" | "odd",
                })
              }
              disabled={disabled}
            >
              <option value="none">None</option>
              <option value="even">Even</option>
              <option value="odd">Odd</option>
            </Select>
          </Field>

          <Field label="Stop bits">
            <Select
              value={config.stopBits}
              onChange={(e) =>
                onChange({
                  ...config,
                  stopBits: parseInt(e.target.value) as 1 | 2,
                })
              }
              disabled={disabled}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
            </Select>
          </Field>

          <Field label="Flow control">
            <Select
              value={config.flowControl}
              onChange={(e) =>
                onChange({
                  ...config,
                  flowControl: e.target.value as
                    | "none"
                    | "hardware"
                    | "xon-xoff",
                })
              }
              disabled={disabled}
            >
              <option value="none">None</option>
              <option value="hardware">Hardware (RTS/CTS)</option>
              <option value="xon-xoff">Software (XON/XOFF)</option>
            </Select>
          </Field>

          <Field label="Buffer size" aside="bytes">
            <Input
              type="number"
              inputMode="numeric"
              value={config.bufferSize}
              onChange={(e) =>
                onChange({
                  ...config,
                  bufferSize: parseInt(e.target.value) || 8192,
                })
              }
              disabled={disabled}
              min={256}
              step={256}
            />
          </Field>
        </div>
      </Section>

      <Section title="Sending">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
          <Field label="Line ending">
            <Select
              value={sendOptions.lineEnding}
              onChange={(e) =>
                onSendOptionsChange({
                  ...sendOptions,
                  lineEnding: e.target.value as LineEnding,
                })
              }
            >
              <option value="none">None</option>
              <option value="cr">CR (\r)</option>
              <option value="lf">LF (\n)</option>
              <option value="crlf">CR+LF (\r\n)</option>
            </Select>
          </Field>
          <Checkbox
            label="Local echo"
            className="h-9"
            checked={sendOptions.localEcho}
            onChange={(e) =>
              onSendOptionsChange({
                ...sendOptions,
                localEcho: e.target.checked,
              })
            }
          />
          <Checkbox
            label="Send as hex"
            className="h-9"
            checked={sendOptions.sendAsHex}
            onChange={(e) =>
              onSendOptionsChange({
                ...sendOptions,
                sendAsHex: e.target.checked,
              })
            }
          />
        </div>
      </Section>

      <Section title="Display">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Checkbox
            label="Show timestamps"
            checked={showTimestamps}
            onChange={onToggleTimestamps}
          />
          <Checkbox
            label="Show line numbers"
            checked={showLineNumbers}
            onChange={onToggleLineNumbers}
          />
        </div>
      </Section>
    </div>
  );
}
