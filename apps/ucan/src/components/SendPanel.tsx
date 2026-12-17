"use client";

/**
 * Send Panel Component
 *
 * UI for transmitting CAN messages to the bus
 */

import React, { useState } from "react";
import { Check, Lightbulb, Send, TriangleAlert } from "lucide-react";
import { Button, Field, Input, Textarea } from "@battlewithbytes/ui";
import {
  parseHexString,
  isValidCANId,
  isValidDataLength,
  formatSendCommand,
} from "../core/canProtocol";

interface SendPanelProps {
  isConnected: boolean;
  onSend: (command: string) => Promise<void>;
}

export default function SendPanel({ isConnected, onSend }: SendPanelProps) {
  const [canId, setCanId] = useState("");
  const [dataInput, setDataInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [lastSent, setLastSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick data presets
  const presets = [
    { label: "Empty", data: "" },
    { label: "All Zeros", data: "00 00 00 00 00 00 00 00" },
    { label: "All FFs", data: "FF FF FF FF FF FF FF FF" },
    { label: "Counter", data: "00 01 02 03 04 05 06 07" },
    { label: "Deadbeef", data: "DE AD BE EF" },
  ];

  const handleSend = async () => {
    setError(null);

    // Validate CAN ID
    if (!canId.trim()) {
      setError("CAN ID is required");
      return;
    }

    let parsedId: number;
    try {
      const idStr = canId.trim();
      parsedId = idStr.startsWith("0x")
        ? parseInt(idStr.substring(2), 16)
        : parseInt(idStr, 16);

      if (isNaN(parsedId)) {
        setError("Invalid CAN ID format");
        return;
      }

      if (!isValidCANId(parsedId)) {
        setError("CAN ID out of range (max 0x1FFFFFFF)");
        return;
      }
    } catch {
      setError("Invalid CAN ID");
      return;
    }

    // Parse data bytes
    let data: Uint8Array;
    try {
      const parsed = parseHexString(dataInput.trim());
      if (parsed === null) {
        setError("Invalid data format (use hex: 01 02 03 or 010203)");
        return;
      }
      data = parsed;
    } catch {
      setError("Invalid data bytes");
      return;
    }

    // Validate data length
    if (!isValidDataLength(data.length)) {
      setError("Data length must be 0-8 bytes");
      return;
    }

    // Format and send command
    try {
      setIsSending(true);
      const command = formatSendCommand(parsedId, data);
      await onSend(command);
      setLastSent(command);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setIsSending(false);
    }
  };

  const handlePreset = (presetData: string) => {
    setDataInput(presetData);
  };

  const handleClear = () => {
    setCanId("");
    setDataInput("");
    setError(null);
  };

  return (
    <div className="space-y-4 bg-surface p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-mono text-sm font-semibold text-ink">
          <Send aria-hidden="true" className="size-4 text-violet" />
          Send message
        </h2>
        {!isConnected && (
          <span className="flex items-center gap-1 text-xs text-danger">
            <TriangleAlert aria-hidden="true" className="size-3.5" />
            Not connected
          </span>
        )}
      </div>

      <Field label="CAN ID" aside="(hex)">
        <Input
          type="text"
          value={canId}
          onChange={(e) => setCanId(e.target.value)}
          placeholder="0x123 or 123"
          disabled={!isConnected}
        />
      </Field>

      <Field
        label="Data bytes"
        aside="(0-8 bytes, hex)"
        hint={`Current: ${parseHexString(dataInput.trim())?.length || 0} bytes`}
      >
        <Textarea
          value={dataInput}
          onChange={(e) => setDataInput(e.target.value)}
          placeholder="01 02 03 04&#10;or&#10;01020304"
          rows={3}
          disabled={!isConnected}
          className="resize-none"
        />
      </Field>

      <div>
        <div className="mb-2 text-xs font-medium text-ink-muted">
          Quick presets
        </div>
        <div className="flex flex-wrap gap-1">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              size="xs"
              onClick={() => handlePreset(preset.data)}
              disabled={!isConnected}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-control border border-danger/40 bg-danger/10 p-2 text-sm text-danger"
        >
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </div>
      )}

      {lastSent && !error && (
        <div className="flex items-center gap-2 rounded-control border border-accent/40 bg-accent/10 p-2 font-mono text-sm text-accent">
          <Check aria-hidden="true" className="size-4 shrink-0" />
          Sent: {lastSent}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          onClick={handleSend}
          disabled={!isConnected}
          loading={isSending}
          icon={isSending ? undefined : <Send aria-hidden="true" />}
        >
          {isSending ? "Sending..." : "Send message"}
        </Button>
        <Button onClick={handleClear} disabled={!isConnected}>
          Clear
        </Button>
      </div>

      <div className="border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-xs text-ink-faint">
          <Lightbulb aria-hidden="true" className="size-3.5 shrink-0" />
          Tip: Hex bytes can be separated by spaces, commas, or colons
        </p>
      </div>
    </div>
  );
}
